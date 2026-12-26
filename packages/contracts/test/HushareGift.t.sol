// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {euint8, euint64, FHE} from "@fhevm/solidity/lib/FHE.sol";
import {externalEuint8, externalEuint64} from "encrypted-types/EncryptedTypes.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {FhevmHCUMeter} from "@fhevm/forge/IFhevm.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {ConfidentialToken} from "../src/ConfidentialToken.sol";
import {HushareGift} from "../src/HushareGift.sol";
import {MockERC20} from "../src/MockERC20.sol";

contract HushareGiftTest is TestFhevm {
    uint256 internal constant STOCK_COUNT = 4;
    uint64 internal constant START = 500e6;
    bytes32 internal constant EPHEMERAL = keccak256("ephemeral");
    bytes internal constant CARD = hex"c0ffee";

    HushareGift internal gift;
    MockERC20 internal dollar;
    ConfidentialToken internal usd;
    ConfidentialToken[] internal stock;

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
        uint64[] memory prices = new uint64[](STOCK_COUNT);
        (prices[0], prices[1], prices[2], prices[3]) = (200e6, 125e6, 400e6, 50e6);
        MockERC20[] memory shares = new MockERC20[](STOCK_COUNT);
        for (uint256 i; i < STOCK_COUNT; ++i) {
            shares[i] = new MockERC20("Mock", "M", 18);
            stock.push(new ConfidentialToken(shares[i], "cM", "cM"));
            tokens[i] = stock[i];
        }
        gift = new HushareGift(usd, tokens, prices);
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
        gift.refundMany(id, 1); // skips citra and pays budi
        assertEq(gift.refundsLeft(id), 1);
        assertEq(_balance(usd, budi), START);
        assertEq(_balance(usd, ani), START - 50e6);
        gift.refundMany(id, 5);
        assertEq(gift.refundsLeft(id), 0);
        assertEq(_balance(usd, ani), START);
        assertEq(_balance(usd, citra), START);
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
        assertEq(_balance(stock[pick], maya), (uint256(dollars) * 1e6) / prices[pick]);
    }

    function test_signatureFromAnotherContractOrChainIsRefused() public {
        uint256 id = _create(1, 1 days);
        _give(ani, id, 50e6);

        (IERC7984[] memory tokens, uint64[] memory prices) = gift.stocks();
        HushareGift other = new HushareGift(usd, tokens, prices);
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
        for (uint256 step; step < 12; ++step) {
            resetHCU();
            uint256 roll = uint256(keccak256(abi.encode(seed, step)));
            uint256 id = ids[(roll >> 8) % 2];
            address giver = givers[(roll >> 16) % 3];
            uint256 action = roll % 12;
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
        for (uint256 i; i < 2; ++i) {
            uint256 paid;
            if (gift.gifts(ids[i]).status == HushareGift.Status.Claimed) {
                for (uint256 g; g < 3; ++g) {
                    if (FHE.isInitialized(gift.paidBy(ids[i], givers[g]))) paid += _paid(givers[g], ids[i]);
                }
                assertEq(_balance(stock[i], maya), (paid * 1e6) / prices[i]);
            }
        }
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
