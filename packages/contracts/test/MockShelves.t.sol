// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {MockShelves} from "../src/MockShelves.sol";
import {MockStock} from "../src/MockStock.sol";

/// Runs on the real list, the way the deploy script puts it onchain.
contract MockShelvesTest is TestFhevm {
    MockShelves internal shelves;
    bytes internal list;

    function setUp() public override {
        super.setUp();
        list = vm.parseBytes(vm.readFile("stocks.hex"));
        shelves = new MockShelves(address(this));
        shelves.addStocks(list);
    }

    function test_theWholeListIsThere_andAppleIsFirst() public view {
        uint256 count = list.length / 13;
        assertEq(shelves.stockCount(), count);
        assertEq(shelves.shelfCount(), count / 4);
        assertEq(shelves.tickerOf(0), "AAPL");
        assertEq(shelves.tickerOf(3), "MSFT");
        for (uint256 shelf; shelf < count / 4; ++shelf) {
            (int256[4] memory answers, uint256[4] memory updatedAt) = shelves.pricesOf(shelf);
            for (uint256 i; i < 4; ++i) {
                assertGe(answers[i], 1e8); // below a dollar, HushareGift would refuse to open the gift
                assertEq(updatedAt[i], block.timestamp);
            }
        }
    }

    function test_newStocksGoBehindTheOldOnes() public {
        uint256 count = shelves.stockCount();
        bytes memory more = abi.encodePacked(
            abi.encodePacked(bytes9("NEW1"), uint32(100)),
            abi.encodePacked(bytes9("NEW2"), uint32(200)),
            abi.encodePacked(bytes9("NEW3"), uint32(300)),
            abi.encodePacked(bytes9("NINECHARS"), uint32(type(uint32).max))
        );
        IERC7984 before = shelves.tokenOf(count - 1);
        shelves.addStocks(more);
        assertEq(shelves.tickerOf(0), "AAPL");
        assertEq(address(shelves.tokenOf(count - 1)), address(before));
        assertEq(shelves.tickerOf(count), "NEW1");
        assertEq(shelves.tickerOf(count + 3), "NINECHARS");
        (int256[4] memory answers, ) = shelves.pricesOf(count / 4);
        assertEq(answers[1], 2e8);
        assertEq(answers[3], int256(uint256(type(uint32).max)) * 1e6);
        vm.expectRevert(abi.encodeWithSelector(MockShelves.UnknownStock.selector, count + 4));
        shelves.tickerOf(count + 4);
    }

    function test_badListsAreRefused() public {
        _refused("");
        _refused(new bytes(13 * 3)); // not a whole shelf
        _refused(new bytes(13 * 4 + 1));
        _refused(new bytes(13 * (shelves.MAX_PER_CALL() + 4)));
        shelves.addStocks(new bytes(13 * shelves.MAX_PER_CALL()));
        vm.prank(makeAddr("eve"));
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, makeAddr("eve")));
        shelves.addStocks(list);
    }

    function test_theInventoryOnlyGoesToTheVault_once() public {
        vm.expectRevert(MockShelves.VaultMissing.selector);
        shelves.prepare(0);
        (address vault, uint256 key) = makeAddrAndKey("vault");
        shelves.setVault(vault);
        vm.expectRevert(MockShelves.VaultAlreadySet.selector);
        shelves.setVault(address(this));

        uint256 gas = gasleft();
        vm.prank(makeAddr("eve"));
        shelves.prepare(7);
        emit log_named_uint("gas for a new shelf", gas - gasleft());
        shelves.prepare(7);
        IERC7984 token = shelves.tokensOf(7)[2];
        assertEq(address(token), address(shelves.tokenOf(30)));
        assertEq(token.symbol(), string.concat("cm", shelves.tickerOf(30)));
        assertEq(token.name(), string.concat("Confidential Mock ", shelves.tickerOf(30)));
        assertEq(decrypt(token.confidentialBalanceOf(vault), address(token), key), shelves.INVENTORY());
        vm.expectRevert(MockStock.OnlyShelves.selector);
        MockStock(address(token)).initialize(address(this), 1);

        uint256 off = shelves.shelfCount();
        vm.expectRevert(abi.encodeWithSelector(MockShelves.UnknownStock.selector, off * 4));
        shelves.prepare(off);
    }

    function _refused(bytes memory bad) private {
        vm.expectRevert(MockShelves.InvalidList.selector);
        shelves.addStocks(bad);
    }
}
