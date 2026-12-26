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
        /// Prefix of the compressed ephemeral point, 2 or 3.
        uint8 ephemeralPrefix;
        /// With the prefix, the public key a recipient needs to find the gift and derive its claim key.
        bytes32 ephemeralX;
        euint8 pick;
        euint64 total;
        /// The greeting card, encrypted in the creator's browser.
        bytes card;
    }

    /// @notice Most one giver can put in one gift: 10,000 dollars (6 decimals).
    /// @dev The limit is per giver on purpose. A limit on the whole gift would let a stranger send
    ///      amounts just under it and learn the encrypted total from which ones bounce.
    uint64 public constant CAP = 10_000e6;
    /// @notice Longest encrypted card, in bytes.
    uint256 public constant MAX_CARD = 2_600;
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
    /// @dev Givers that `refundMany` has not reached yet.
    mapping(uint256 id => address[]) private _unrefunded;

    event GiftCreated(uint256 indexed id, address indexed creator, address claimKey, uint64 deadline);
    event GiftContributed(uint256 indexed id, address indexed giver);
    event GiftClaimed(uint256 indexed id, address indexed to);
    event GiftCancelled(uint256 indexed id);
    event GiftRefunded(uint256 indexed id, address indexed giver);

    error InvalidConfig();
    error InvalidClaimKey();
    error InvalidEphemeral();
    error CardTooLong();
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
    /// @param ephemeralPrefix First byte of the compressed ephemeral key. Gifts by link carry a random
    ///        one too, so nobody can tell them from gifts to a handle.
    /// @param pick Encrypted index into the stock list. An index off the list counts as the first stock.
    function create(
        address claimKey,
        uint64 deadline,
        uint8 ephemeralPrefix,
        bytes32 ephemeralX,
        bytes calldata card,
        externalEuint8 pick,
        bytes calldata inputProof
    ) external returns (uint256 id) {
        require(claimKey != address(0), InvalidClaimKey());
        require(
            deadline >= block.timestamp + MIN_DURATION && deadline <= block.timestamp + MAX_DURATION,
            InvalidDeadline()
        );

        require(ephemeralPrefix == 2 || ephemeralPrefix == 3, InvalidEphemeral());
        require(card.length <= MAX_CARD, CardTooLong());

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
            ephemeralPrefix: ephemeralPrefix,
            ephemeralX: ephemeralX,
            pick: index,
            total: total,
            card: card
        });
        emit GiftCreated(id, msg.sender, claimKey, deadline);
    }

    /// @notice Contribute by calling `confidentialTransferAndCall(gift, amount, proof, abi.encode(id))`
    ///         on the dollar token.
    /// @dev A contribution that takes the giver over the cap is sent back by the token. A transfer above the giver's balance moves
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
        euint64 paid = _paid[id][from];
        bool isNew = !FHE.isInitialized(paid);
        accepted = isNew ? FHE.le(amount, CAP) : FHE.le(amount, FHE.sub(CAP, paid));
        euint64 credit = FHE.select(accepted, amount, FHE.asEuint64(0));
        if (isNew) {
            paid = credit;
            ++gift.givers;
            _unrefunded[id].push(from);
        } else {
            paid = FHE.add(paid, credit);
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
        require(_isRefundable(_gifts[id]), NotRefundable());
        require(FHE.isInitialized(_paid[id][giver]), NothingToRefund());
        _refund(id, giver);
    }

    /// @notice Refund up to `max` givers at once. Call again until `refundsLeft` is zero.
    /// @dev Keep `max` around five, because every transfer adds to Zama's compute limit.
    function refundMany(uint256 id, uint256 max) external {
        require(_isRefundable(_gifts[id]), NotRefundable());
        address[] storage queue = _unrefunded[id];
        require(queue.length > 0, NothingToRefund());
        while (max > 0 && queue.length > 0) {
            address giver = queue[queue.length - 1];
            queue.pop();
            // Someone may have called `refund` for this giver already.
            if (!FHE.isInitialized(_paid[id][giver])) continue;
            _refund(id, giver);
            --max;
        }
    }

    /// @notice How many givers `refundMany` still has to look at.
    function refundsLeft(uint256 id) external view returns (uint256) {
        return _unrefunded[id].length;
    }

    /// @notice Gifts `first` to `first + count - 1`, without the ones that do not exist yet.
    /// @dev Lets a recipient look for their gifts without telling any server who they are.
    function giftsFrom(uint256 first, uint256 count) external view returns (Gift[] memory page) {
        if (first == 0 || first > giftCount) return page;
        uint256 available = giftCount - first + 1;
        page = new Gift[](count < available ? count : available);
        for (uint256 i; i < page.length; ++i) {
            page[i] = _gifts[first + i];
        }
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

    function _refund(uint256 id, address giver) private {
        euint64 amount = _paid[id][giver];
        _paid[id][giver] = euint64.wrap(0);
        FHE.allowTransient(amount, address(usd));
        usd.confidentialTransfer(giver, amount);
        emit GiftRefunded(id, giver);
    }

    function _isRefundable(Gift storage gift) private view returns (bool) {
        return
            gift.status == Status.Cancelled ||
            (gift.status == Status.Open && block.timestamp >= gift.deadline);
    }

    function _isLive(Gift storage gift) private view returns (bool) {
        return gift.status == Status.Open && block.timestamp < gift.deadline;
    }
}
