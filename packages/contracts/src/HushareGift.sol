// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {FHE, ebool, euint8, euint64, euint128, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {IERC7984Receiver} from "@openzeppelin/confidential-contracts/interfaces/IERC7984Receiver.sol";
import {IStockShelves} from "./IStockShelves.sol";

/// @title HushareGift
/// @notice Friends pool confidential dollars into a gift of one stock. Each contribution, the total
///         and the stock that was picked stay encrypted. The shelf of four stocks it was picked from
///         is public.
/// @dev Not audited by a third party. The stock comes from inventory this contract holds, at the
///      price of the moment the gift is opened. When inventory is short, the recipient gets the
///      dollars instead.
///
///      The owner can stop new money from coming in, collect the dollars of opened gifts, and take
///      back unsold stock while paused. The owner can never touch the dollars of a gift that was not
///      opened, and can never stop a claim, a cancel or a refund.
///
///      The dollar token and the shelves, with their stock tokens and prices, are trusted and cannot be
///      changed later. The shelves can grow.
contract HushareGift is ZamaMultiChainConfig, IERC7984Receiver, Ownable2Step, Pausable, ReentrancyGuardTransient {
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
        /// The four stocks the gift can hold. Public, because Zama's compute limit does not allow a
        /// claim to go through every stock there is.
        uint16 shelf;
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
    /// @notice Gifts that must be opened between two withdrawals by the owner.
    /// @dev A withdrawal lets the owner read a sum. After a single gift, that sum would be its total.
    ///      An owner who opens nine gifts of their own can still work out the tenth.
    uint256 public constant MIN_BATCH = 10;
    /// @notice Stocks on one shelf. More would not fit Zama's compute limit in `claim`.
    uint256 public constant SHELF_SIZE = 4;
    /// @notice Once any price is this old, its feed counts as shut down and gifts pay out dollars.
    /// @dev Longer than any holiday of a stock exchange, shorter than the longest gift.
    uint256 public constant FEED_STOPPED_AFTER = 7 days;
    /// @dev One whole share or dollar; every token here has 6 confidential decimals.
    uint64 private constant UNIT = 1e6;

    IERC7984 public immutable usd;
    /// @notice Oldest price, in seconds, that still opens a gift.
    uint256 public immutable maxPriceAge;
    /// @notice All stocks a gift can hold, four to a shelf.
    IStockShelves public immutable shelves;

    /// @notice How many gifts were opened at a price. Gifts opened after a feed shut down do not count,
    ///         because nothing of theirs stays here.
    uint256 public claimCount;
    /// @dev Dollars of opened gifts that the owner has not collected.
    euint64 private _proceeds;
    uint256 private _claimsAtCollect;
    mapping(uint256 shelf => uint256) private _claimsFrom;
    mapping(uint256 stock => uint256) private _claimsAtWithdrawal;

    uint256 public giftCount;
    mapping(uint256 id => Gift) private _gifts;
    mapping(uint256 id => mapping(address giver => euint64)) private _paid;
    /// @dev Everyone who put money in a gift, in order, and how many of them `refundMany` has passed.
    mapping(uint256 id => address[]) private _givers;
    mapping(uint256 id => uint256) private _refundsPassed;

    event GiftCreated(uint256 indexed id, address indexed creator, address claimKey, uint64 deadline);
    event GiftContributed(uint256 indexed id, address indexed giver);
    event GiftClaimed(uint256 indexed id, address indexed to);
    event GiftCancelled(uint256 indexed id);
    event GiftRefunded(uint256 indexed id, address indexed giver);
    event ProceedsCollected(address indexed to);
    event StockWithdrawn(uint256 indexed stock, address indexed to);

    error InvalidConfig();
    error InvalidShelf();
    error InvalidClaimKey();
    error InvalidEphemeral();
    error InvalidAmount();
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
    error PriceUnavailable(uint256 stock);
    error TooFewClaims();
    error OwnerRequired();

    constructor(address owner_, IERC7984 usd_, IStockShelves shelves_, uint256 maxPriceAge_) Ownable(owner_) {
        require(
            shelves_.shelfCount() > 0 &&
                maxPriceAge_ > 0 &&
                maxPriceAge_ < FEED_STOPPED_AFTER &&
                usd_.decimals() == 6,
            InvalidConfig()
        );
        usd = usd_;
        shelves = shelves_;
        maxPriceAge = maxPriceAge_;
    }

    /// @notice Open a gift.
    /// @param claimKey Address of the key that can open the gift. It must never hold funds itself.
    /// @param ephemeralPrefix First byte of the compressed ephemeral key. Gifts by link carry a random
    ///        one too, so nobody can tell them from gifts to a handle.
    /// @param shelf The shelf the stock is from. Everyone can see it.
    /// @param pick Encrypted place on that shelf, 0 to 3. Anything else counts as the first stock.
    function create(
        address claimKey,
        uint64 deadline,
        uint8 ephemeralPrefix,
        bytes32 ephemeralX,
        bytes calldata card,
        uint16 shelf,
        externalEuint8 pick,
        bytes calldata inputProof
    ) external whenNotPaused nonReentrant returns (uint256 id) {
        require(claimKey != address(0) && claimKey != address(this), InvalidClaimKey());
        require(
            deadline >= block.timestamp + MIN_DURATION && deadline <= block.timestamp + MAX_DURATION,
            InvalidDeadline()
        );

        require(ephemeralPrefix == 2 || ephemeralPrefix == 3, InvalidEphemeral());
        require(card.length <= MAX_CARD, CardTooLong());
        require(shelf < shelves.shelfCount(), InvalidShelf());
        shelves.prepare(shelf);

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
            shelf: shelf,
            ephemeralX: ephemeralX,
            pick: _readPick(pick, inputProof),
            total: total,
            card: card
        });
        emit GiftCreated(id, msg.sender, claimKey, deadline);
    }

    /// @dev A place on the shelf. Its creator can read it again later.
    function _readPick(externalEuint8 pick, bytes calldata inputProof) private returns (euint8 index) {
        euint8 raw = FHE.fromExternal(pick, inputProof);
        index = FHE.select(FHE.lt(raw, uint8(SHELF_SIZE)), raw, FHE.asEuint8(0));
        FHE.allowThis(index);
        FHE.allow(index, msg.sender);
    }

    /// @notice Contribute by calling `confidentialTransferAndCall(gift, amount, proof, abi.encode(id))`
    ///         on the dollar token.
    /// @dev A contribution that takes the giver over the cap is sent back by the token. A transfer
    ///      above the giver's balance moves zero, so apps must read back `paidBy` to learn what was
    ///      really credited. A plain `confidentialTransfer` to this contract is credited to nobody.
    function onConfidentialTransferReceived(
        address,
        address from,
        euint64 amount,
        bytes calldata data
    ) external whenNotPaused nonReentrant returns (ebool accepted) {
        require(msg.sender == address(usd), OnlyUsd());
        require(from != address(0) && from != address(this), InvalidRecipient());
        require(data.length == 32, GiftNotOpen());
        require(FHE.isInitialized(amount), InvalidAmount());
        uint256 id = abi.decode(data, (uint256));
        Gift storage gift = _gifts[id];
        require(_isLive(gift), GiftNotOpen());

        // Compared with the room left, never with a sum that could wrap around.
        // Zero-amount transfers (including silent 0 transfers when balance is short) return accepted = false.
        // Because accepted is encrypted (ebool), FHEVM cannot branch on it in plaintext without leaking
        // contribution status, so each distinct address is recorded at most once in _givers[id] when isNew.
        euint64 paid = _paid[id][from];
        bool isNew = !FHE.isInitialized(paid);
        ebool withinCap = isNew ? FHE.le(amount, CAP) : FHE.le(amount, FHE.sub(CAP, paid));
        accepted = FHE.and(FHE.gt(amount, 0), withinCap);
        euint64 credit = FHE.select(accepted, amount, FHE.asEuint64(0));
        if (isNew) {
            paid = credit;
            ++gift.givers;
            _givers[id].push(from);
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
    /// @dev All four stocks of the shelf and the dollars are transferred. All but one carry an encrypted zero, so the
    ///      transfers look alike from outside. For the same reason every price has to be fresh, not
    ///      just the one of the picked stock. While a price is missing the gift stays closed. If a
    ///      feed has shut down for good, every gift pays out its dollars, whatever stock was picked.
    function claim(uint256 id, address to, bytes calldata signature) external nonReentrant {
        Gift storage gift = _gifts[id];
        require(_isLive(gift), GiftNotOpen());
        require(gift.givers > 0, GiftEmpty());
        require(to != address(0) && to != address(this), InvalidRecipient());
        require(ECDSA.recover(claimDigest(id, to), signature) == gift.claimKey, InvalidSignature());
        gift.status = Status.Claimed;

        (int256[4] memory answers, uint256[4] memory updatedAt) = shelves.pricesOf(gift.shelf);
        euint64 dollars = _anyFeedStopped(updatedAt)
            ? gift.total
            : _payInStock(gift, to, _pricesOf(gift.shelf, answers, updatedAt));
        FHE.allowTransient(dollars, address(usd));
        usd.confidentialTransfer(to, dollars);
        emit GiftClaimed(id, to);
    }

    /// @dev Sends the picked stock and returns the dollars still owed: zero, or everything when the
    ///      stock could not be delivered.
    function _payInStock(Gift storage gift, address to, uint64[4] memory prices) private returns (euint64 dollars) {
        ++claimCount;
        ++_claimsFrom[gift.shelf];
        IERC7984[4] memory tokens = shelves.tokensOf(gift.shelf);
        euint64 total = gift.total;
        euint128 scaled = FHE.mul(FHE.asEuint128(total), uint128(UNIT));
        euint64 zero = FHE.asEuint64(0);
        euint64 delivered = zero;
        for (uint256 i; i < SHELF_SIZE; ++i) {
            // Fits 64 bits: a share costs at least a dollar, so there are never more shares than dollars.
            euint64 shares = FHE.asEuint64(FHE.div(scaled, uint128(prices[i])));
            euint64 amount = FHE.select(FHE.eq(gift.pick, uint8(i)), shares, zero);
            FHE.allowTransient(amount, address(tokens[i]));
            // A confidential transfer above the balance moves zero, so count what really moved.
            delivered = FHE.add(delivered, tokens[i].confidentialTransfer(to, amount));
        }

        dollars = FHE.select(FHE.eq(delivered, 0), total, zero);
        _proceeds = FHE.add(_proceeds, FHE.sub(total, dollars));
        FHE.allowThis(_proceeds);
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
    function refund(uint256 id, address giver) external nonReentrant {
        require(_isRefundable(_gifts[id]), NotRefundable());
        require(FHE.isInitialized(_paid[id][giver]), NothingToRefund());
        _refund(id, giver);
    }

    /// @notice Go through the next `max` givers and refund them. Call again until `refundsLeft` is zero.
    /// @dev Keep `max` around five, because every transfer adds to Zama's compute limit. Whoever gave
    ///      first is paid first, so a stranger who adds many empty contributions ends up last.
    function refundMany(uint256 id, uint256 max) external nonReentrant {
        require(_isRefundable(_gifts[id]), NotRefundable());
        require(max > 0, NothingToRefund());
        uint256 left = refundsLeft(id);
        require(left > 0, NothingToRefund());
        uint256 next = _refundsPassed[id];
        uint256 end = next + (max < left ? max : left);
        _refundsPassed[id] = end;
        for (; next < end; ++next) {
            address giver = _givers[id][next];
            // Someone may have called `refund` for this giver already.
            if (FHE.isInitialized(_paid[id][giver])) _refund(id, giver);
        }
    }

    /// @notice Stop new gifts and contributions. Claims, cancels and refunds keep working.
    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Collect the dollars of opened gifts, for example to buy new inventory.
    function collectProceeds(address to) external onlyOwner nonReentrant {
        require(to != address(0) && to != address(this), InvalidRecipient());
        require(claimCount - _claimsAtCollect >= MIN_BATCH, TooFewClaims());
        _claimsAtCollect = claimCount;
        euint64 amount = _proceeds;
        _proceeds = euint64.wrap(0);
        if (!FHE.isInitialized(amount)) return;
        FHE.allowTransient(amount, address(usd));
        usd.confidentialTransfer(to, amount);
        emit ProceedsCollected(to);
    }

    /// @notice Take back all unsold inventory of one stock. Gifts that are opened later pay out dollars.
    /// @param stock Its number over all shelves: four times the shelf, plus its place on it.
    /// @dev Only while paused, so nobody puts money in a gift that can no longer become stock.
    function withdrawStock(uint256 stock, address to) external onlyOwner whenPaused nonReentrant {
        require(to != address(0) && to != address(this), InvalidRecipient());
        // With no claim in between there is nothing new to learn from the balance.
        uint256 total = _claimsFrom[stock / SHELF_SIZE];
        uint256 claims = total - _claimsAtWithdrawal[stock];
        require(claims == 0 || claims >= MIN_BATCH, TooFewClaims());
        _claimsAtWithdrawal[stock] = total;
        IERC7984 token = shelves.tokensOf(stock / SHELF_SIZE)[stock % SHELF_SIZE];
        euint64 amount = token.confidentialBalanceOf(address(this));
        if (!FHE.isInitialized(amount)) return;
        FHE.allowTransient(amount, address(token));
        token.confidentialTransfer(to, amount);
        emit StockWithdrawn(stock, to);
    }

    /// @dev Without an owner, the dollars of opened gifts would be stuck here.
    function renounceOwnership() public pure override {
        revert OwnerRequired();
    }

    /// @notice How many givers `refundMany` still has to look at.
    function refundsLeft(uint256 id) public view returns (uint256) {
        if (_gifts[id].status == Status.Claimed) return 0;
        return _givers[id].length - _refundsPassed[id];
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

    /// @notice The four stocks of a shelf that was used before, and what one share costs now, in dollars
    ///         with 6 decimals. Reverts while a price is missing, like `claim` does.
    function shelfOf(uint256 shelf) external view returns (IERC7984[4] memory tokens, uint64[4] memory prices) {
        tokens = shelves.tokensOf(shelf);
        (int256[4] memory answers, uint256[4] memory updatedAt) = shelves.pricesOf(shelf);
        prices = _pricesOf(shelf, answers, updatedAt);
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

    /// @dev Refuses prices that are old, zero, negative, below a dollar or absurdly high. All four have to
    ///      be good, so a refusal says nothing about the picked stock.
    function _pricesOf(
        uint256 shelf,
        int256[4] memory answers,
        uint256[4] memory updatedAt
    ) private view returns (uint64[4] memory prices) {
        for (uint256 i; i < SHELF_SIZE; ++i) {
            uint256 price = answers[i] > 0 ? uint256(answers[i]) / 100 : 0; // from 8 decimals to 6
            require(
                price >= UNIT &&
                    price <= type(uint64).max &&
                    updatedAt[i] <= block.timestamp &&
                    block.timestamp - updatedAt[i] <= maxPriceAge,
                PriceUnavailable(shelf * SHELF_SIZE + i)
            );
            prices[i] = uint64(price);
        }
    }

    /// @dev Looks at the whole shelf, so the outcome says nothing about the picked stock.
    function _anyFeedStopped(uint256[4] memory updatedAt) private view returns (bool) {
        for (uint256 i; i < SHELF_SIZE; ++i) {
            if (updatedAt[i] < block.timestamp && block.timestamp - updatedAt[i] > FEED_STOPPED_AFTER) return true;
        }
        return false;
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
