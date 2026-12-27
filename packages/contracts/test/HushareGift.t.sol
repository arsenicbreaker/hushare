// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {euint8, euint64, FHE} from "@fhevm/solidity/lib/FHE.sol";
import {externalEuint8, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {FhevmHCUMeter} from "@fhevm/forge/IFhevm.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {ConfidentialToken} from "../src/ConfidentialToken.sol";
import {HushareGift} from "../src/HushareGift.sol";
import {IPriceFeed} from "../src/IPriceFeed.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockPriceFeed} from "../src/MockPriceFeed.sol";
import {TestnetOnly} from "../src/TestnetOnly.sol";

contract HushareGiftTest is TestFhevm {
    uint256 internal constant STOCK_COUNT = 4;
    uint64 internal constant START = 500e6;
    bytes32 internal constant EPHEMERAL = keccak256("ephemeral");
    bytes internal constant CARD = hex"c0ffee";

    HushareGift internal gift;
    MockERC20 internal dollar;
    ConfidentialToken internal usd;
    ConfidentialToken[] internal stock;
    IPriceFeed[] internal feeds;
    address internal owner = makeAddr("owner");

    address internal ani;
    address internal budi;
    address internal citra;
    address internal maya;
    address internal eve;
    address internal sponsor = makeAddr("sponsor");
    mapping(address => uint256) internal keyFor;
    address internal claimKey;
    uint256 internal claimPk;

    function setUp() public override {
        super.setUp();
        ani = _user("ani");
        budi = _user("budi");
        citra = _user("citra");
        maya = _user("maya");
        eve = _user("eve");
        (claimKey, claimPk) = makeAddrAndKey("claim key");

        dollar = new MockERC20("USD", "USD", 6);
        usd = new ConfidentialToken(dollar, "cUSD", "cUSD");
        IERC7984[] memory tokens = new IERC7984[](STOCK_COUNT);
        uint16[4] memory prices = [200, 125, 400, 50];
        MockERC20[] memory shares = new MockERC20[](STOCK_COUNT);
        for (uint256 i; i < STOCK_COUNT; ++i) {
            shares[i] = new MockERC20("Mock", "M", 18);
            stock.push(new ConfidentialToken(shares[i], "cM", "cM"));
            tokens[i] = stock[i];
            feeds.push(new MockPriceFeed(int256(uint256(prices[i])) * 1e8));
        }
        gift = new HushareGift(owner, usd, tokens, feeds, 1 hours);
        for (uint256 i; i < STOCK_COUNT; ++i) {
            shares[i].mint(address(this), 1e9 ether);
            shares[i].approve(address(stock[i]), 1e9 ether);
            stock[i].wrap(address(gift), 1e9 ether);
        }
        dollar.mint(address(this), 1e15);
        dollar.approve(address(usd), 1e15);
        usd.wrap(ani, START);
        usd.wrap(budi, START);
        usd.wrap(citra, START);
    }

    function test_threeFriendsPool_andRecipientGetsOnlyThePickedStock() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        _give(budi, id, 30e6);
        _give(citra, id, 45e6);
        assertEq(gift.gifts(id).givers, 3);
        assertEq(_paid(budi, id), 30e6);

        bytes memory signature = _sign(id, maya);
        resetHCU();
        vm.prank(sponsor);
        gift.claim(id, maya, signature);
        FhevmHCUMeter memory hcu = lastHCU();
        assertLt(hcu.transaction, 20_000_000);
        assertLt(hcu.maxHandle, 5_000_000);
        emit log_named_uint("claim transaction HCU", hcu.transaction);
        emit log_named_uint("claim deepest HCU", hcu.maxHandle);

        assertEq(_balance(stock[1], maya), 1e6); // 125 dollars at 125 a share
        assertEq(_balance(stock[0], maya), 0);
        assertEq(_balance(stock[2], maya), 0);
        assertEq(_balance(stock[3], maya), 0);
        assertTrue(gift.gifts(id).status == HushareGift.Status.Claimed);
    }

    function test_onlyTheRightPeopleCanRead() public {
        uint256 id = _create(1, 1 days);
        _give(budi, id, 30e6);
        HushareGift.Gift memory g = gift.gifts(id);
        assertEq(decrypt(g.pick, address(gift), keyFor[ani]), 1);

        assertEq(this.readAs(euint64.unwrap(gift.paidBy(id, budi)), keyFor[budi]), 30e6);
        _cannotRead(euint64.unwrap(gift.paidBy(id, budi)), ani);
        _cannotRead(euint64.unwrap(g.total), ani);
        _cannotRead(euint64.unwrap(g.total), budi);
        _cannotRead(euint8.unwrap(g.pick), budi);
    }

    function test_signatureIsBoundToTheRecipient() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        bytes memory signature = _sign(id, maya);
        vm.prank(eve);
        vm.expectRevert(HushareGift.InvalidSignature.selector);
        gift.claim(id, eve, signature);
    }

    function test_cannotClaimTwice_orRefundAfterClaim() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        bytes memory signature = _sign(id, maya);
        gift.claim(id, maya, signature);
        vm.expectRevert(HushareGift.GiftNotOpen.selector);
        gift.claim(id, maya, signature);
        vm.warp(block.timestamp + 2 days);
        vm.expectRevert(HushareGift.NotRefundable.selector);
        gift.refund(id, ani);
    }

    function test_afterDeadline_everyoneGetsExactDollarsBack_once() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        _give(ani, id, 5e6);
        _give(budi, id, 30e6);
        assertEq(gift.gifts(id).givers, 2);
        vm.expectRevert(HushareGift.NotRefundable.selector);
        gift.refund(id, ani);

        vm.warp(block.timestamp + 1 days);
        bytes memory signature = _sign(id, maya);
        vm.expectRevert(HushareGift.GiftNotOpen.selector);
        gift.claim(id, maya, signature);

        vm.startPrank(sponsor);
        gift.refund(id, ani);
        gift.refund(id, budi);
        vm.expectRevert(HushareGift.NothingToRefund.selector);
        gift.refund(id, ani);
        vm.stopPrank();
        assertEq(_balance(usd, ani), START);
        assertEq(_balance(usd, budi), START);
    }

    function test_onlyCreatorCancels_andCancelOpensRefunds() public {
        uint256 id = _create(1, 1 days);
        _give(budi, id, 30e6);
        vm.prank(budi);
        vm.expectRevert(HushareGift.NotCreator.selector);
        gift.cancel(id);
        vm.prank(ani);
        gift.cancel(id);
        gift.refund(id, budi);
        assertEq(_balance(usd, budi), START);
        bytes memory signature = _sign(id, maya);
        vm.expectRevert(HushareGift.GiftNotOpen.selector);
        gift.claim(id, maya, signature);
    }

    function test_moreThanBalance_isCreditedAsZero() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, START + 1);
        assertEq(_paid(ani, id), 0);
        assertEq(_balance(usd, ani), START);
    }

    function test_overCap_comesBack_andCannotWrapAround() public {
        usd.wrap(eve, 1e13);
        uint256 id = _create(1, 1 days);
        _give(eve, id, 10_000e6 + 1);
        assertEq(_paid(eve, id), 0);
        assertEq(_balance(usd, eve), 1e13);
        _give(eve, id, 9_999e6);
        _give(eve, id, 2e6);
        assertEq(_paid(eve, id), 9_999e6);
        _give(eve, id, 1e6);
        assertEq(_paid(eve, id), 10_000e6);
        _give(eve, id, type(uint64).max);
        assertEq(_paid(eve, id), 10_000e6);
    }

    /// Whether a contribution is accepted must depend only on what that giver already put in.
    /// Otherwise a stranger could send amounts just under a shared cap and learn the total.
    function test_aStrangerCannotProbeTheTotal() public {
        usd.wrap(eve, 1e13);
        uint256 id = _create(1, 1 days);
        _give(ani, id, 125e6);
        _give(eve, id, 10_000e6 - 124e6);
        assertEq(_paid(eve, id), 10_000e6 - 124e6);
    }

    function test_refundMany_returnsEveryoneInBatches() public {
        disableHCUDepthLimit(); // several transactions in one test
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        _give(budi, id, 30e6);
        _give(citra, id, 45e6);
        vm.expectRevert(HushareGift.NotRefundable.selector);
        gift.refundMany(id, 5);
        vm.prank(ani);
        gift.cancel(id);

        gift.refund(id, citra);
        gift.refundMany(id, 1); // ani gave first
        assertEq(gift.refundsLeft(id), 2);
        assertEq(_balance(usd, ani), START);
        assertEq(_balance(usd, budi), START - 30e6);
        gift.refundMany(id, 5);
        assertEq(gift.refundsLeft(id), 0);
        assertEq(_balance(usd, budi), START);
        assertEq(_balance(usd, citra), START); // already paid, and not paid twice
        vm.expectRevert(HushareGift.NothingToRefund.selector);
        gift.refundMany(id, 5);
    }

    function test_refundMany_ofFiveFitsTheComputeLimit() public {
        uint256 id = _create(1, 1 days);
        for (uint256 i; i < 5; ++i) {
            address giver = _user(vm.toString(i));
            usd.wrap(giver, START);
            resetHCU();
            _give(giver, id, 10e6);
        }
        vm.warp(block.timestamp + 1 days);
        resetHCU();
        gift.refundMany(id, 5);
        FhevmHCUMeter memory hcu = lastHCU();
        emit log_named_uint("transaction HCU", hcu.transaction);
        emit log_named_uint("deepest HCU", hcu.maxHandle);
        assertLt(hcu.transaction, 20_000_000);
        assertEq(gift.refundsLeft(id), 0);
    }

    function test_giftsFrom_returnsTheEnvelopes() public {
        assertEq(gift.giftsFrom(1, 10).length, 0);
        _create(1, 1 days);
        _create(2, 2 days);
        assertEq(gift.giftsFrom(0, 10).length, 0);
        assertEq(gift.giftsFrom(2, 10).length, 1);
        HushareGift.Gift[] memory page = gift.giftsFrom(1, 1);
        assertEq(page.length, 1);
        assertEq(page[0].claimKey, claimKey);
        assertEq(page[0].ephemeralPrefix, 2);
        assertEq(page[0].ephemeralX, EPHEMERAL);
        assertEq(page[0].card, CARD);
    }

    function test_badEnvelopesAreRefused() public {
        (externalEuint8 pick, bytes memory proof) = encryptUint8(1, address(gift), ani);
        uint64 deadline = uint64(block.timestamp + 1 days);
        bytes memory long = new bytes(gift.MAX_CARD() + 1);
        vm.startPrank(ani);
        vm.expectRevert(HushareGift.InvalidEphemeral.selector);
        gift.create(claimKey, deadline, 4, EPHEMERAL, CARD, pick, proof);
        vm.expectRevert(HushareGift.CardTooLong.selector);
        gift.create(claimKey, deadline, 2, EPHEMERAL, long, pick, proof);
        vm.stopPrank();
    }

    function test_pickOffTheList_becomesTheFirstStock() public {
        uint256 id = _create(9, 1 days);
        _give(ani, id, 100e6);
        gift.claim(id, maya, _sign(id, maya));
        assertEq(_balance(stock[0], maya), 0.5e6);
    }

    function test_emptyGiftCannotBeClaimed() public {
        uint256 id = _create(1, 1 days);
        bytes memory signature = _sign(id, maya);
        vm.expectRevert(HushareGift.GiftEmpty.selector);
        gift.claim(id, maya, signature);
    }

    function test_deadlineMustBeInRange() public {
        (externalEuint8 pick, bytes memory proof) = encryptUint8(1, address(gift), ani);
        vm.startPrank(ani);
        vm.expectRevert(HushareGift.InvalidDeadline.selector);
        gift.create(claimKey, uint64(block.timestamp + 9 minutes), 2, EPHEMERAL, CARD, pick, proof);
        vm.expectRevert(HushareGift.InvalidDeadline.selector);
        gift.create(claimKey, uint64(block.timestamp + 31 days), 2, EPHEMERAL, CARD, pick, proof);
        vm.stopPrank();
    }

    function test_whenStockRunsOut_theRecipientGetsTheDollars() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        _give(budi, id, 30e6);
        _withdrawStock(1);
        gift.claim(id, maya, _sign(id, maya));
        assertEq(_balance(usd, maya), 80e6);
        assertEq(_balance(stock[1], maya), 0);
    }

    function test_whenThereIsEnoughStock_noDollarsAreSent() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        gift.claim(id, maya, _sign(id, maya));
        assertEq(_balance(usd, maya), 0);
        assertEq(_balance(stock[1], maya), 0.4e6);
    }

    function test_thePriceIsTakenWhenTheGiftIsOpened() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        _setPrice(1, 25e8, block.timestamp);
        gift.claim(id, maya, _sign(id, maya));
        assertEq(_balance(stock[1], maya), 2e6);
    }

    /// A bad price of any stock closes all gifts, or the revert would tell which stock was picked.
    function test_badPricesKeepGiftsClosed_andRefundsStillWork() public {
        vm.warp(1 days);
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        bytes memory signature = _sign(id, maya);

        _setPrice(2, 400e8, block.timestamp - 1 hours - 1);
        _expectNoPrice(id, signature);
        _setPrice(2, 400e8, block.timestamp + 1);
        _expectNoPrice(id, signature);
        _setPrice(2, 0, block.timestamp);
        _expectNoPrice(id, signature);
        _setPrice(2, -1, block.timestamp);
        _expectNoPrice(id, signature);
        _setPrice(2, 1e8 - 1, block.timestamp);
        _expectNoPrice(id, signature);
        _setPrice(2, type(int256).max, block.timestamp);
        _expectNoPrice(id, signature);
        _setPrice(2, int256(uint256(type(uint64).max)) * 1000, block.timestamp);
        _expectNoPrice(id, signature);

        vm.warp(block.timestamp + 1 days);
        gift.refund(id, ani);
        assertEq(_balance(usd, ani), START);
    }

    /// A feed that is never updated again must not lock gifts, whichever stock it belongs to.
    function test_whenAFeedShutsDown_giftsPayOutDollars() public {
        vm.warp(30 days);
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        bytes memory signature = _sign(id, maya);
        _setPrice(2, 400e8, block.timestamp - 7 days);
        _expectNoPrice(id, signature); // could still be a long holiday

        _setPrice(2, 400e8, block.timestamp - 7 days - 1);
        gift.claim(id, maya, signature);
        assertEq(_balance(usd, maya), 50e6);
        assertFalse(FHE.isInitialized(stock[1].confidentialBalanceOf(maya)));
        assertEq(gift.claimCount(), 0); // none of it is the owner's to collect
        vm.expectRevert(HushareGift.GiftNotOpen.selector);
        gift.claim(id, maya, signature);
    }

    /// Empty contributions cost a stranger gas, but must not push real givers out of the queue.
    function test_spamCannotDelayTheRefundOfRealGivers() public {
        disableHCULimits();
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);
        _give(budi, id, 30e6);
        for (uint256 i; i < 8; ++i) {
            address spammer = _user(string.concat("spam", vm.toString(i)));
            usd.wrap(spammer, 1);
            _give(spammer, id, 0);
        }
        vm.prank(ani);
        gift.cancel(id);
        gift.refundMany(id, 2);
        assertEq(_balance(usd, ani), START);
        assertEq(_balance(usd, budi), START);
        assertEq(gift.refundsLeft(id), 8);
    }

    function test_pauseStopsNewMoney_butNeverTheWayOut() public {
        uint256 opened = _create(1, 1 days);
        uint256 cancelled = _create(1, 1 days);
        _give(ani, opened, 50e6);
        _give(budi, cancelled, 30e6);

        vm.prank(eve);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, eve));
        gift.pause();
        vm.prank(owner);
        gift.pause();

        (externalEuint8 pick, bytes memory proof) = encryptUint8(1, address(gift), ani);
        vm.prank(ani);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        gift.create(claimKey, uint64(block.timestamp + 1 days), 2, EPHEMERAL, CARD, pick, proof);
        (externalEuint64 amount, bytes memory amountProof) = encryptUint64(1e6, address(usd), citra);
        vm.prank(citra);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        usd.confidentialTransferAndCall(address(gift), amount, amountProof, abi.encode(opened));

        gift.claim(opened, maya, _sign(opened, maya));
        assertEq(_balance(stock[1], maya), 0.4e6);
        vm.prank(ani);
        gift.cancel(cancelled);
        gift.refund(cancelled, budi);
        assertEq(_balance(usd, budi), START);

        vm.prank(owner);
        gift.unpause();
        _give(citra, _create(1, 1 days), 1e6);
    }

    function test_ownerCollectsOnlyTheDollarsOfOpenedGifts() public {
        disableHCULimits(); // many transactions in one test
        uint256 unopened = _create(1, 2 days);
        _give(budi, unopened, 77e6);
        for (uint256 i; i < gift.MIN_BATCH(); ++i) {
            if (i > 0) {
                vm.prank(owner);
                vm.expectRevert(HushareGift.TooFewClaims.selector);
                gift.collectProceeds(citra);
            }
            _open(5e6);
        }
        address treasury = _user("treasury");
        vm.prank(owner);
        gift.collectProceeds(treasury);
        assertEq(_balance(usd, treasury), 5e6 * gift.MIN_BATCH());

        vm.prank(owner);
        vm.expectRevert(HushareGift.TooFewClaims.selector);
        gift.collectProceeds(treasury);
        vm.warp(block.timestamp + 2 days);
        gift.refund(unopened, budi);
        assertEq(_balance(usd, budi), START);
    }

    /// Two withdrawals around a single claim would show the owner how much that gift was worth.
    function test_ownerCannotMeasureOneGiftWithTheInventory() public {
        disableHCULimits();
        address treasury = _user("treasury");
        vm.prank(owner);
        vm.expectRevert(Pausable.ExpectedPause.selector);
        gift.withdrawStock(1, treasury);
        _open(5e6);
        vm.startPrank(owner);
        gift.pause();
        vm.expectRevert(HushareGift.TooFewClaims.selector);
        gift.withdrawStock(1, treasury);
        gift.unpause();
        vm.stopPrank();
        for (uint256 i = 1; i < gift.MIN_BATCH(); ++i) _open(5e6);
        vm.startPrank(owner);
        gift.pause();
        gift.withdrawStock(1, treasury);
        vm.stopPrank();
        assertEq(_balance(stock[1], treasury), 1e15 - 0.04e6 * gift.MIN_BATCH());
    }

    function test_strangersCannotUseOwnerFunctions_andTheOwnerCannotLeave() public {
        bytes memory refused = abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, eve);
        vm.startPrank(eve);
        vm.expectRevert(refused);
        gift.collectProceeds(eve);
        vm.expectRevert(refused);
        gift.withdrawStock(0, eve);
        vm.expectRevert(refused);
        gift.unpause();
        vm.expectRevert(refused);
        gift.transferOwnership(eve);
        vm.stopPrank();
        vm.startPrank(owner);
        vm.expectRevert(HushareGift.OwnerRequired.selector);
        gift.renounceOwnership();
        gift.transferOwnership(eve);
        vm.stopPrank();
        assertEq(gift.owner(), owner); // until eve accepts
        vm.prank(eve);
        gift.acceptOwnership();
        assertEq(gift.owner(), eve);
    }

    function test_badConfigurationsAreRefused() public {
        IERC7984[] memory one = new IERC7984[](1);
        IPriceFeed[] memory feed = new IPriceFeed[](1);
        (one[0], feed[0]) = (stock[0], feeds[0]);
        _expectBadConfig(one, new IPriceFeed[](0), 1 hours);
        _expectBadConfig(new IERC7984[](0), new IPriceFeed[](0), 1 hours);
        _expectBadConfig(new IERC7984[](5), new IPriceFeed[](5), 1 hours);
        _expectBadConfig(one, feed, 0);
        _expectBadConfig(one, feed, 7 days);
        one[0] = usd;
        _expectBadConfig(one, feed, 1 hours);
        one[0] = new ConfidentialToken(new MockERC20("Two decimals", "T", 2), "T", "T");
        _expectBadConfig(one, feed, 1 hours);
        IERC7984[] memory twice = new IERC7984[](2);
        IPriceFeed[] memory two = new IPriceFeed[](2);
        (twice[0], twice[1], two[0], two[1]) = (stock[0], stock[0], feeds[0], feeds[0]);
        _expectBadConfig(twice, two, 1 hours);
    }

    function test_mocksCannotBeDeployedOnAMainnet() public {
        vm.chainId(56);
        vm.expectRevert(TestnetOnly.NotATestnet.selector);
        new MockERC20("Fake", "FAKE", 18);
        vm.expectRevert(TestnetOnly.NotATestnet.selector);
        new MockPriceFeed(1e8);
    }

    function test_onlyTheDollarTokenCanReportContributions() public {
        uint256 id = _create(1, 1 days);
        vm.prank(eve);
        vm.expectRevert(HushareGift.OnlyUsd.selector);
        gift.onConfidentialTransferReceived(eve, eve, euint64.wrap(0), abi.encode(id));
    }

    function testFuzz_shareMath(uint64 dollars, uint8 pick) public {
        dollars = uint64(bound(dollars, 1, START));
        pick = uint8(bound(pick, 0, STOCK_COUNT - 1));
        (, uint64[] memory prices) = gift.stocks();
        uint256 id = _create(pick, 1 days);
        _give(ani, id, dollars);
        gift.claim(id, maya, _sign(id, maya));
        uint256 shares = (uint256(dollars) * 1e6) / prices[pick];
        assertEq(_balance(stock[pick], maya), shares);
        assertEq(_balance(usd, maya), shares == 0 ? dollars : 0); // too little for the smallest piece
    }

    function test_signatureFromAnotherContractOrChainIsRefused() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);

        (IERC7984[] memory tokens, ) = gift.stocks();
        HushareGift other = new HushareGift(owner, usd, tokens, feeds, 1 hours);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(claimPk, other.claimDigest(id, maya));
        vm.expectRevert(HushareGift.InvalidSignature.selector);
        gift.claim(id, maya, abi.encodePacked(r, s, v));

        uint256 home = block.chainid;
        vm.chainId(56);
        bytes memory signature = _sign(id, maya);
        vm.chainId(home);
        vm.expectRevert(HushareGift.InvalidSignature.selector);
        gift.claim(id, maya, signature);
    }

    /// Random contributions, cancels, refunds and claims on two gifts at once: every dollar is
    /// either with a giver, recorded in a gift, or paid out as shares.
    /// forge-config: default.fuzz.runs = 64
    function testFuzz_moneyInEqualsMoneyOut(uint256 seed) public {
        // A test is one transaction, so chains of steps would trip a limit that real calls never meet.
        disableHCUDepthLimit();
        address[3] memory givers = [ani, budi, citra];
        uint256[2] memory ids = [_create(0, 1 days), _create(1, 2 days)];
        bool[2] memory soldOut;
        for (uint256 step; step < 12; ++step) {
            resetHCU();
            uint256 roll = uint256(keccak256(abi.encode(seed, step)));
            uint256 id = ids[(roll >> 8) % 2];
            address giver = givers[(roll >> 16) % 3];
            uint256 action = roll % 13;
            bool isLive = gift.gifts(id).status == HushareGift.Status.Open && block.timestamp < gift.gifts(id).deadline;
            if (action < 7) {
                if (isLive) _give(giver, id, uint64((roll >> 32) % (START + 50e6)));
            } else if (action < 10) {
                if ((roll >> 40) % 2 == 0) try gift.refund(id, giver) {} catch {}
                else try gift.refundMany(id, 1 + ((roll >> 48) % 3)) {} catch {}
            } else if (action == 10) {
                if (isLive && (roll >> 24) % 2 == 0) {
                    vm.prank(ani);
                    gift.cancel(id);
                } else {
                    vm.warp(block.timestamp + 13 hours);
                }
            } else if (action == 11) {
                uint256 index = (roll >> 8) % 2;
                if (gift.claimCount() == 0 && !soldOut[index]) {
                    _withdrawStock(index);
                    soldOut[index] = true;
                }
            } else if (isLive && gift.gifts(id).givers > 0) {
                gift.claim(id, maya, _sign(id, maya));
            }
        }

        uint256 dollars;
        for (uint256 g; g < 3; ++g) {
            dollars += _balance(usd, givers[g]);
            for (uint256 i; i < 2; ++i) {
                if (FHE.isInitialized(gift.paidBy(ids[i], givers[g]))) dollars += _paid(givers[g], ids[i]);
            }
        }
        assertEq(dollars, 3 * START);

        (, uint64[] memory prices) = gift.stocks();
        uint256 inDollars;
        for (uint256 i; i < 2; ++i) {
            uint256 paid;
            if (gift.gifts(ids[i]).status == HushareGift.Status.Claimed) {
                for (uint256 g; g < 3; ++g) {
                    if (FHE.isInitialized(gift.paidBy(ids[i], givers[g]))) paid += _paid(givers[g], ids[i]);
                }
                // Stock can only sell out before the first claim, so it was out for this one too.
                if (soldOut[i]) inDollars += paid;
                assertEq(_balance(stock[i], maya), soldOut[i] ? 0 : (paid * 1e6) / prices[i]);
            }
        }
        // A total too small for a millionth of a share comes as dollars too. The walk never makes one.
        assertEq(FHE.isInitialized(usd.confidentialBalanceOf(maya)) ? _balance(usd, maya) : 0, inDollars);
    }

    /// Lets the test catch a revert raised inside `decrypt`.
    function readAs(bytes32 handle, uint256 pk) external returns (uint256) {
        return decrypt(euint64.wrap(handle), address(gift), pk);
    }

    function _cannotRead(bytes32 handle, address who) internal {
        try this.readAs(handle, keyFor[who]) {
            fail("value was readable");
        } catch {}
    }

    function _setPrice(uint256 index, int256 answer, uint256 updatedAt) internal {
        vm.mockCall(
            address(feeds[index]),
            abi.encodeCall(IPriceFeed.latestRoundData, ()),
            abi.encode(uint80(1), answer, updatedAt, updatedAt, uint80(1))
        );
    }

    function _expectNoPrice(uint256 id, bytes memory signature) internal {
        vm.expectRevert(abi.encodeWithSelector(HushareGift.PriceUnavailable.selector, 2));
        gift.claim(id, maya, signature);
        vm.expectRevert(abi.encodeWithSelector(HushareGift.PriceUnavailable.selector, 2));
        gift.stocks();
    }

    function _expectBadConfig(IERC7984[] memory tokens, IPriceFeed[] memory from, uint256 age) internal {
        vm.expectRevert(HushareGift.InvalidConfig.selector);
        new HushareGift(owner, usd, tokens, from, age);
    }

    function _withdrawStock(uint256 index) internal {
        vm.startPrank(owner);
        gift.pause();
        gift.withdrawStock(index, owner);
        gift.unpause();
        vm.stopPrank();
    }

    /// Someone puts `amount` in a gift of stock 1 and maya opens it.
    function _open(uint64 amount) internal {
        uint256 id = _create(1, 1 days);
        _give(ani, id, amount);
        gift.claim(id, maya, _sign(id, maya));
    }

    function _user(string memory name) internal returns (address who) {
        uint256 pk;
        (who, pk) = makeAddrAndKey(name);
        keyFor[who] = pk;
    }

    function _create(uint8 pick, uint256 duration) internal returns (uint256) {
        (externalEuint8 handle, bytes memory proof) = encryptUint8(pick, address(gift), ani);
        vm.prank(ani);
        return gift.create(claimKey, uint64(block.timestamp + duration), 2, EPHEMERAL, CARD, handle, proof);
    }

    function _give(address who, uint256 id, uint64 amount) internal {
        (externalEuint64 handle, bytes memory proof) = encryptUint64(amount, address(usd), who);
        vm.prank(who);
        usd.confidentialTransferAndCall(address(gift), handle, proof, abi.encode(id));
    }

    function _sign(uint256 id, address to) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(claimPk, gift.claimDigest(id, to));
        return abi.encodePacked(r, s, v);
    }

    function _paid(address who, uint256 id) internal returns (uint256) {
        return decrypt(gift.paidBy(id, who), address(gift), keyFor[who]);
    }

    function _balance(ConfidentialToken token, address who) internal returns (uint256) {
        return decrypt(token.confidentialBalanceOf(who), address(token), keyFor[who]);
    }
}
