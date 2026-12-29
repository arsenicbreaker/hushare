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
///      seconds later. Someone who sees the handle in the reveal has to commit first, and by then
///      the handle is taken. Commitments expire, so nobody can stockpile them and wait for a name
///      to show up.
contract HandleRegistry {
    struct Key {
        bytes32 x;
        bytes32 y;
    }

    /// @notice Seconds between the commitment and the registration, and until the commitment expires.
    /// @dev Time, not blocks: BNB Chain keeps making its blocks shorter.
    uint256 public constant REVEAL_DELAY = 10 seconds;
    uint256 public constant COMMIT_LIFETIME = 1 hours;

    mapping(bytes32 handleHash => Key) public keyOf;
    /// @notice How often a handle changed its key. Part of the signed message, so an old one cannot be replayed.
    mapping(bytes32 handleHash => uint256) public rotations;
    mapping(bytes32 commitment => uint256 timestamp) public committedAt;

    event HandleRegistered(bytes32 indexed handleHash, bytes32 x, bytes32 y);
    event HandleRotated(bytes32 indexed handleHash, bytes32 x, bytes32 y);

    error AlreadyCommitted();
    error CommitFirst();
    error HandleTaken();
    error NotRegistered();
    error InvalidSignature();

    function commit(bytes32 commitment) external {
        // Repeating someone's commitment must not make them wait longer.
        uint256 at = committedAt[commitment];
        require(at == 0 || block.timestamp > at + COMMIT_LIFETIME, AlreadyCommitted());
        committedAt[commitment] = block.timestamp;
    }

    function commitmentFor(bytes32 handleHash, bytes32 x, bytes32 y, bytes32 salt) public pure returns (bytes32) {
        return keccak256(abi.encode(handleHash, x, y, salt));
    }

    /// @notice Register a handle. Anyone can pay for it, but the key itself must sign.
    function register(bytes32 handleHash, bytes32 x, bytes32 y, bytes32 salt, bytes calldata signature) external {
        require(keyOf[handleHash].x == 0 && keyOf[handleHash].y == 0, HandleTaken());
        _requireSignature(registerDigest(handleHash), signature, x, y);
        bytes32 commitment = commitmentFor(handleHash, x, y, salt);
        uint256 at = committedAt[commitment];
        require(
            at != 0 && block.timestamp >= at + REVEAL_DELAY && block.timestamp <= at + COMMIT_LIFETIME,
            CommitFirst()
        );
        delete committedAt[commitment];
        keyOf[handleHash] = Key(x, y);
        emit HandleRegistered(handleHash, x, y);
    }

    /// @notice Give a handle a new key. Gifts that were already sent keep the old key.
    /// @param signature From the current key, to allow the change.
    /// @param newSignature From the new key over the same message. Without it, a typo could lock the
    ///        handle to a key nobody has, and gifts sent to it could never be opened.
    function rotate(
        bytes32 handleHash,
        bytes32 x,
        bytes32 y,
        bytes calldata signature,
        bytes calldata newSignature
    ) external {
        Key memory current = keyOf[handleHash];
        require(current.x != 0 || current.y != 0, NotRegistered());
        bytes32 digest = rotateDigest(handleHash, x, y);
        _requireSignature(digest, signature, current.x, current.y);
        _requireSignature(digest, newSignature, x, y);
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

    /// @dev Also proves that (x, y) is a real point on the curve, because someone holds its key.
    function _requireSignature(bytes32 digest, bytes calldata signature, bytes32 x, bytes32 y) private pure {
        address signer = address(uint160(uint256(keccak256(abi.encodePacked(x, y)))));
        require(ECDSA.recover(digest, signature) == signer, InvalidSignature());
    }
}
