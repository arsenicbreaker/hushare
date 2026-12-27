// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

/// @notice Keeps mocks off chains where they could be mistaken for something of value.
abstract contract TestnetOnly {
    error NotATestnet();

    constructor() {
        require(block.chainid == 97 || block.chainid == 31337, NotATestnet());
    }
}
