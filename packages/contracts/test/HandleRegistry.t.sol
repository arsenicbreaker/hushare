// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {HandleRegistry} from "../src/HandleRegistry.sol";

contract HandleRegistryTest is Test {
    HandleRegistry internal registry = new HandleRegistry();
    bytes32 internal constant MAYA = keccak256("maya");

    bytes32 internal constant SALT = keccak256("salt");

    function test_anyoneCanSubmit_butOnlyTheKeyCanSign() public {
        (bytes32 x, bytes32 y, bytes memory signature) = _key(0xA11CE, MAYA);
        (bytes32 otherX, bytes32 otherY, ) = _key(0xBAD, MAYA);
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.register(MAYA, otherX, otherY, SALT, signature);
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.register(keccak256("other"), x, y, SALT, signature);

        _commit(MAYA, x, y);
        vm.prank(makeAddr("sponsor"));
        registry.register(MAYA, x, y, SALT, signature);
        _assertKey(x, y);
        assertEq(registry.committedAt(registry.commitmentFor(MAYA, x, y, SALT)), 0);
    }

    function test_handleCannotBeTakenOver() public {
        _register(0xA11CE);
        (bytes32 x, bytes32 y, bytes memory signature) = _key(0xBAD, MAYA);
        _commit(MAYA, x, y);
        vm.expectRevert(HandleRegistry.HandleTaken.selector);
        registry.register(MAYA, x, y, SALT, signature);
    }

    function test_copyingARevealIsTooLate() public {
        (bytes32 x, bytes32 y, bytes memory signature) = _key(0xA11CE, MAYA);
        _commit(MAYA, x, y);

        // The reveal is waiting to be mined. Someone copies the handle for their own key.
        (bytes32 evilX, bytes32 evilY, bytes memory evil) = _key(0xBAD, MAYA);
        vm.expectRevert(HandleRegistry.CommitFirst.selector);
        registry.register(MAYA, evilX, evilY, SALT, evil);
        registry.commit(registry.commitmentFor(MAYA, evilX, evilY, SALT));
        vm.warp(block.timestamp + registry.REVEAL_DELAY() - 1);
        vm.expectRevert(HandleRegistry.CommitFirst.selector);
        registry.register(MAYA, evilX, evilY, SALT, evil);

        registry.register(MAYA, x, y, SALT, signature);
        _assertKey(x, y);
    }

    function test_repeatingACommitmentDoesNotDelayIt() public {
        (bytes32 x, bytes32 y, ) = _key(0xA11CE, MAYA);
        _commit(MAYA, x, y);
        bytes32 commitment = registry.commitmentFor(MAYA, x, y, SALT);
        vm.expectRevert(HandleRegistry.AlreadyCommitted.selector);
        registry.commit(commitment);
    }

    function test_onlyTheCurrentKeyCanRotate_andNotTwice() public {
        _register(0xA11CE);
        (bytes32 x, bytes32 y, ) = _key(0xB0B, MAYA);
        bytes memory wrong = _sign(0xBAD, registry.rotateDigest(MAYA, x, y));
        bytes memory byBob = _sign(0xB0B, registry.rotateDigest(MAYA, x, y));
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.rotate(MAYA, x, y, wrong, byBob);

        bytes memory toBob = _sign(0xA11CE, registry.rotateDigest(MAYA, x, y));
        registry.rotate(MAYA, x, y, toBob, byBob);
        _assertKey(x, y);

        // Back to the first key: the old signature must not work a second time.
        (bytes32 firstX, bytes32 firstY, ) = _key(0xA11CE, MAYA);
        bytes32 back = registry.rotateDigest(MAYA, firstX, firstY);
        registry.rotate(MAYA, firstX, firstY, _sign(0xB0B, back), _sign(0xA11CE, back));
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.rotate(MAYA, x, y, toBob, byBob);
        _assertKey(firstX, firstY);
    }

    function test_unknownHandleCannotRotate() public {
        (bytes32 x, bytes32 y, ) = _key(0xBAD, MAYA);
        bytes memory signature = _sign(0xBAD, registry.rotateDigest(MAYA, x, y));
        vm.expectRevert(HandleRegistry.NotRegistered.selector);
        registry.rotate(MAYA, x, y, signature, signature);
    }

    /// Otherwise a typo, or the empty key, would leave a handle whose gifts nobody can open.
    function test_rotatingNeedsTheNewKeyToo() public {
        _register(0xA11CE);
        (bytes32 x, bytes32 y, ) = _key(0xB0B, MAYA);
        bytes memory signature = _sign(0xA11CE, registry.rotateDigest(MAYA, x, y));
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.rotate(MAYA, x, y, signature, signature);
        signature = _sign(0xA11CE, registry.rotateDigest(MAYA, 0, 0));
        vm.expectRevert(HandleRegistry.InvalidSignature.selector);
        registry.rotate(MAYA, 0, 0, signature, signature);
    }

    function test_oldCommitmentsExpire_andCanBeRepeated() public {
        (bytes32 x, bytes32 y, bytes memory signature) = _key(0xA11CE, MAYA);
        _commit(MAYA, x, y);
        vm.warp(block.timestamp + registry.COMMIT_LIFETIME());
        vm.expectRevert(HandleRegistry.CommitFirst.selector);
        registry.register(MAYA, x, y, SALT, signature);
        _commit(MAYA, x, y);
        registry.register(MAYA, x, y, SALT, signature);
        _assertKey(x, y);
    }

    function _register(uint256 pk) internal {
        (bytes32 x, bytes32 y, bytes memory signature) = _key(pk, MAYA);
        _commit(MAYA, x, y);
        registry.register(MAYA, x, y, SALT, signature);
    }

    function _commit(bytes32 handleHash, bytes32 x, bytes32 y) internal {
        registry.commit(registry.commitmentFor(handleHash, x, y, SALT));
        vm.warp(block.timestamp + registry.REVEAL_DELAY());
    }

    function _assertKey(bytes32 x, bytes32 y) internal view {
        (bytes32 gotX, bytes32 gotY) = registry.keyOf(MAYA);
        assertEq(gotX, x);
        assertEq(gotY, y);
    }

    function _key(uint256 pk, bytes32 handleHash) internal returns (bytes32, bytes32, bytes memory) {
        Vm.Wallet memory w = vm.createWallet(pk);
        return (bytes32(w.publicKeyX), bytes32(w.publicKeyY), _sign(pk, registry.registerDigest(handleHash)));
    }

    function _sign(uint256 pk, bytes32 digest) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        return abi.encodePacked(r, s, v);
    }
}
