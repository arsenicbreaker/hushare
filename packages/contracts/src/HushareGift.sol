// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {FHE, ebool, euint8, euint64, euint128, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {IERC7984Receiver} from "@openzeppelin/confidential-contracts/interfaces/IERC7984Receiver.sol";

/// @title HushareGift
/// @notice Friends pool confidential dollars into a gift of one stock. Each contribution, the total
///         and the stock that was picked stay encrypted.
/// @dev Testnet demo, unaudited. Prices are fixed mock prices and the stock comes from inventory
///      this contract holds. If inventory runs out, ERC-7984 transfers silently move zero, so the
///      deployer must fund far more stock than demo dollars can buy.
contract HushareGift is ZamaMultiChainConfig, IERC7984Receiver {
    enum Status {
        None,
        Open,
        Claimed,
        Cancelled
    }

    struct Gift {
        address creator;
        uint64 deadline;
        Status status;
        uint24 givers;
        address claimKey;
        euint8 pick;
        euint64 total;
    }

    /// @notice Most one gift can hold: 10,000 dollars (6 decimals).
    uint64 public constant CAP = 10_000e6;
    uint64 public constant MIN_DURATION = 10 minutes;
    uint64 public constant MAX_DURATION = 30 days;
    /// @dev One whole share or dollar; every token here has 6 confidential decimals.
    uint64 private constant UNIT = 1e6;

    IERC7984 public immutable usd;
    IERC7984[] private _stocks;
    uint64[] private _prices;

    uint256 public giftCount;
    mapping(uint256 id => Gift) private _gifts;
    mapping(uint256 id => mapping(address giver => euint64)) private _paid;

    event GiftCreated(uint256 indexed id, address indexed creator, address claimKey, uint64 deadline);
    event GiftContributed(uint256 indexed id, address indexed giver);
    event GiftClaimed(uint256 indexed id, address indexed to);
    event GiftCancelled(uint256 indexed id);
    event GiftRefunded(uint256 indexed id, address indexed giver);

    error InvalidConfig();
    error InvalidClaimKey();
    error InvalidDeadline();
    error InvalidRecipient();
    error InvalidSignature();
    error GiftNotOpen();
    error GiftEmpty();
    error NotCreator();
    error NotRefundable();
    error NothingToRefund();
    error OnlyUsd();

    constructor(IERC7984 usd_, IERC7984[] memory stocks_, uint64[] memory prices_) {
        require(stocks_.length > 0 && stocks_.length <= 8 && stocks_.length == prices_.length, InvalidConfig());
        for (uint256 i; i < prices_.length; ++i) {
            // A price of at least one dollar keeps shares <= dollars, so uint64 cannot overflow.
            require(prices_[i] >= UNIT, InvalidConfig());
        }
        usd = usd_;
        _stocks = stocks_;
        _prices = prices_;
    }

    /// @notice Open a gift.
    /// @param claimKey Address of the key that can open the gift. It must never hold funds itself.
    /// @param pick Encrypted index into the stock list. An index off the list counts as the first stock.
    function create(
        address claimKey,
        uint64 deadline,
        externalEuint8 pick,
        bytes calldata inputProof
    ) external returns (uint256 id) {
        require(claimKey != address(0), InvalidClaimKey());
        require(
            deadline >= block.timestamp + MIN_DURATION && deadline <= block.timestamp + MAX_DURATION,
            InvalidDeadline()
        );

        euint8 raw = FHE.fromExternal(pick, inputProof);
        euint8 index = FHE.select(FHE.lt(raw, uint8(_stocks.length)), raw, FHE.asEuint8(0));
        FHE.allowThis(index);
        FHE.allow(index, msg.sender);
        euint64 total = FHE.asEuint64(0);
        FHE.allowThis(total);

        id = ++giftCount;
        _gifts[id] = Gift({
            creator: msg.sender,
            deadline: deadline,
            status: Status.Open,
            givers: 0,
            claimKey: claimKey,
            pick: index,
            total: total
        });
        emit GiftCreated(id, msg.sender, claimKey, deadline);
    }

    /// @notice Contribute by calling `confidentialTransferAndCall(gift, amount, proof, abi.encode(id))`
    ///         on the dollar token.
    /// @dev Money over the cap is sent back by the token. A transfer above the giver's balance moves
    ///      zero, so apps must read back `paidBy` to learn what was really credited.
    function onConfidentialTransferReceived(
        address,
        address from,
        euint64 amount,
        bytes calldata data
    ) external returns (ebool accepted) {
        require(msg.sender == address(usd), OnlyUsd());
        uint256 id = abi.decode(data, (uint256));
        Gift storage gift = _gifts[id];
        require(_isLive(gift), GiftNotOpen());

        // Compared with the room left, never with a sum that could wrap around.
        accepted = FHE.le(amount, FHE.sub(CAP, gift.total));
        euint64 credit = FHE.select(accepted, amount, FHE.asEuint64(0));

        euint64 paid = _paid[id][from];
        if (FHE.isInitialized(paid)) {
            paid = FHE.add(paid, credit);
        } else {
            paid = credit;
            ++gift.givers;
        }
        FHE.allowThis(paid);
        FHE.allow(paid, from);
        _paid[id][from] = paid;

        gift.total = FHE.add(gift.total, credit);
        FHE.allowThis(gift.total);

        FHE.allowTransient(accepted, msg.sender);
        emit GiftContributed(id, from);
    }

    /// @notice Open the gift. Anyone can pay the gas; the claim key's signature fixes the recipient.
    /// @dev Every stock is transferred. All but the picked one carry an encrypted zero, so the
    ///      transfers look alike from outside.
    function claim(uint256 id, address to, bytes calldata signature) external {
        Gift storage gift = _gifts[id];
        require(_isLive(gift), GiftNotOpen());
        require(gift.givers > 0, GiftEmpty());
        require(to != address(0) && to != address(this), InvalidRecipient());
        require(ECDSA.recover(claimDigest(id, to), signature) == gift.claimKey, InvalidSignature());
        gift.status = Status.Claimed;

        euint128 scaled = FHE.mul(FHE.asEuint128(gift.total), uint128(UNIT));
        euint64 zero = FHE.asEuint64(0);
        for (uint256 i; i < _stocks.length; ++i) {
            euint64 shares = FHE.asEuint64(FHE.div(scaled, uint128(_prices[i])));
            euint64 amount = FHE.select(FHE.eq(gift.pick, uint8(i)), shares, zero);
            FHE.allowTransient(amount, address(_stocks[i]));
            _stocks[i].confidentialTransfer(to, amount);
        }
        emit GiftClaimed(id, to);
    }

    /// @notice The creator can close an unopened gift, which opens refunds at once.
    function cancel(uint256 id) external {
        Gift storage gift = _gifts[id];
        require(msg.sender == gift.creator, NotCreator());
        require(_isLive(gift), GiftNotOpen());
        gift.status = Status.Cancelled;
        emit GiftCancelled(id);
    }

    /// @notice Return a giver's exact dollars after the deadline or a cancel.
    /// @dev Anyone can call it, but the money only ever goes back to the giver.
    function refund(uint256 id, address giver) external {
        Gift storage gift = _gifts[id];
        require(
            gift.status == Status.Cancelled ||
                (gift.status == Status.Open && block.timestamp >= gift.deadline),
            NotRefundable()
        );
        euint64 amount = _paid[id][giver];
        require(FHE.isInitialized(amount), NothingToRefund());
        _paid[id][giver] = euint64.wrap(0);
        FHE.allowTransient(amount, address(usd));
        usd.confidentialTransfer(giver, amount);
        emit GiftRefunded(id, giver);
    }

    function gifts(uint256 id) external view returns (Gift memory) {
        return _gifts[id];
    }

    function paidBy(uint256 id, address giver) external view returns (euint64) {
        return _paid[id][giver];
    }

    function stocks() external view returns (IERC7984[] memory tokens, uint64[] memory prices) {
        return (_stocks, _prices);
    }

    function claimDigest(uint256 id, address to) public view returns (bytes32) {
        return
            MessageHashUtils.toEthSignedMessageHash(keccak256(abi.encode(block.chainid, address(this), id, to)));
    }

    function _isLive(Gift storage gift) private view returns (bool) {
        return gift.status == Status.Open && block.timestamp < gift.deadline;
    }
}
