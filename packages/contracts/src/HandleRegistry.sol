// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// @title HandleRegistry
/// @notice Maps the hash of an @handle to the public key that one-time gift keys are derived from.
/// @dev Onchain so a server cannot swap keys. No wallet address is stored. Handles are short, so
///      their hashes can be guessed: treat "this handle exists" as public.
///
///      Registering takes two steps. `commit` hides the handle, and `register` reveals it a few
///      blocks later. Someone who sees the handle in the reveal has to commit first, and by then the
///      handle is taken.
contract HandleRegistry {
    struct Key {
        bytes32 x;
        bytes32 y;
    }

    /// @notice Blocks between the commitment and the registration.
    uint256 public constant REVEAL_DELAY = 6;

    mapping(bytes32 handleHash => Key) public keyOf;
    /// @notice How often a handle changed its key. Part of the signed message, so an old one cannot be replayed.
    mapping(bytes32 handleHash => uint256) public rotations;
    mapping(bytes32 commitment => uint256 blockNumber) public committedAt;

    event HandleRegistered(bytes32 indexed handleHash, bytes32 x, bytes32 y);
    event HandleRotated(bytes32 indexed handleHash, bytes32 x, bytes32 y);

    error AlreadyCommitted();
    error CommitFirst();
    error HandleTaken();
    error InvalidSignature();

    function commit(bytes32 commitment) external {
        // Repeating someone's commitment must not make them wait longer.
        require(committedAt[commitment] == 0, AlreadyCommitted());
        committedAt[commitment] = block.number;
    }

    function commitmentFor(bytes32 handleHash, bytes32 x, bytes32 y, bytes32 salt) public pure returns (bytes32) {
        return keccak256(abi.encode(handleHash, x, y, salt));
    }

    /// @notice Register a handle. Anyone can pay for it, but the key itself must sign.
    function register(bytes32 handleHash, bytes32 x, bytes32 y, bytes32 salt, bytes calldata signature) external {
        require(keyOf[handleHash].x == 0 && keyOf[handleHash].y == 0, HandleTaken());
        require(ECDSA.recover(registerDigest(handleHash), signature) == _signer(x, y), InvalidSignature());
        uint256 at = committedAt[commitmentFor(handleHash, x, y, salt)];
        require(at != 0 && block.number >= at + REVEAL_DELAY, CommitFirst());
        keyOf[handleHash] = Key(x, y);
        emit HandleRegistered(handleHash, x, y);
    }

    /// @notice Give a handle a new key. The current key must sign. Gifts that were already sent keep
    ///         the old key.
    function rotate(bytes32 handleHash, bytes32 x, bytes32 y, bytes calldata signature) external {
        Key memory current = keyOf[handleHash];
        address signer = _signer(current.x, current.y);
        require(ECDSA.recover(rotateDigest(handleHash, x, y), signature) == signer, InvalidSignature());
        rotations[handleHash]++;
        keyOf[handleHash] = Key(x, y);
        emit HandleRotated(handleHash, x, y);
    }

    function registerDigest(bytes32 handleHash) public view returns (bytes32) {
        return
            MessageHashUtils.toEthSignedMessageHash(
                keccak256(abi.encode(block.chainid, address(this), handleHash))
            );
    }

    function rotateDigest(bytes32 handleHash, bytes32 x, bytes32 y) public view returns (bytes32) {
        return
            MessageHashUtils.toEthSignedMessageHash(
                keccak256(abi.encode(block.chainid, address(this), handleHash, x, y, rotations[handleHash]))
            );
    }

    function _signer(bytes32 x, bytes32 y) private pure returns (address) {
        return address(uint160(uint256(keccak256(abi.encodePacked(x, y)))));
    }
}
