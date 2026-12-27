// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {IPriceFeed} from "./IPriceFeed.sol";
import {TestnetOnly} from "./TestnetOnly.sol";

/// @notice A price that never changes and is always fresh. It is not a real stock price.
contract MockPriceFeed is IPriceFeed, TestnetOnly {
    int256 private immutable _answer;

    /// @param answer Dollars with 8 decimals, like Chainlink's dollar feeds.
    constructor(int256 answer) {
        _answer = answer;
    }

    function decimals() external pure returns (uint8) {
        return 8;
    }

    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (1, _answer, block.timestamp, block.timestamp, 1);
    }
}
