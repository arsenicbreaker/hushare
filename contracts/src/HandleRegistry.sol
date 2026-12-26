// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// @title HandleRegistry
/// @notice Maps the hash of an @handle to the public key that one-time gift keys are derived from.
/// @dev Onchain so a server cannot swap keys. No wallet address is stored. Handles are short, so
///      their hashes can be guessed: treat "this handle exists" as public.
contract HandleRegistry {
    struct Key {
        bytes32 x;
        bytes32 y;
    }

    mapping(bytes32 handleHash => Key) public keyOf;

    event HandleRegistered(bytes32 indexed handleHash, bytes32 x, bytes32 y);

    error HandleTaken();
    error InvalidSignature();

    /// @notice Register a handle. Anyone can pay for it, but the key itself must sign.
    function register(bytes32 handleHash, bytes32 x, bytes32 y, bytes calldata signature) external {
        require(keyOf[handleHash].x == 0 && keyOf[handleHash].y == 0, HandleTaken());
        address signer = address(uint160(uint256(keccak256(abi.encodePacked(x, y)))));
        require(ECDSA.recover(registerDigest(handleHash), signature) == signer, InvalidSignature());
        keyOf[handleHash] = Key(x, y);
        emit HandleRegistered(handleHash, x, y);
    }

    function registerDigest(bytes32 handleHash) public view returns (bytes32) {
        return
            MessageHashUtils.toEthSignedMessageHash(
                keccak256(abi.encode(block.chainid, address(this), handleHash))
            );
    }
}
