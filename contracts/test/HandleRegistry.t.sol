// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {HandleRegistry} from "../src/HandleRegistry.sol";

contract HandleRegistryTest is Test {
    HandleRegistry internal registry = new HandleRegistry();
    bytes32 internal constant MAYA = keccak256("maya");

    function test_anyoneCanSubmit_butOnlyTheKeyCanSign() public {
        (bytes32 x, bytes32 y, bytes memory signature) = _key(0xA11CE, MAYA);
        (bytes32 otherX, bytes32 otherY, ) = _key(0xBAD, MAYA);
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.register(MAYA, otherX, otherY, signature);
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.register(keccak256("other"), x, y, signature);

        vm.prank(makeAddr("sponsor"));
        registry.register(MAYA, x, y, signature);
        (bytes32 gotX, bytes32 gotY) = registry.keyOf(MAYA);
        assertEq(gotX, x);
        assertEq(gotY, y);
    }

    function test_handleCannotBeTakenOver() public {
        (bytes32 x, bytes32 y, bytes memory signature) = _key(0xA11CE, MAYA);
        registry.register(MAYA, x, y, signature);
        (x, y, signature) = _key(0xBAD, MAYA);
        vm.expectRevert(HandleRegistry.HandleTaken.selector);
        registry.register(MAYA, x, y, signature);
    }

    function _key(uint256 pk, bytes32 handleHash) internal returns (bytes32, bytes32, bytes memory) {
        Vm.Wallet memory w = vm.createWallet(pk);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, registry.registerDigest(handleHash));
        return (bytes32(w.publicKeyX), bytes32(w.publicKeyY), abi.encodePacked(r, s, v));
    }
}
