// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";

/// @notice Every stock a gift can hold, on shelves of four. A gift says in public which shelf it is
///         from. Which of the four stocks it holds stays encrypted.
/// @dev HushareGift trusts this contract completely. An implementation has to keep these promises:
///      - A shelf never changes once it exists. New stocks go on new shelves.
///      - The four tokens of a shelf are different ERC-7984 tokens with 6 decimals, and none of them
///        is the dollar token.
///      - `pricesOf` does not revert for a shelf that exists.
interface IStockShelves {
    /// @notice How many shelves there are. They are numbered from zero.
    function shelfCount() external view returns (uint256);

    /// @notice Makes sure the tokens of a shelf exist. HushareGift calls it for every new gift.
    function prepare(uint256 shelf) external;

    /// @notice The tokens of a shelf that was prepared.
    function tokensOf(uint256 shelf) external view returns (IERC7984[4] memory tokens);

    /// @notice What one share of each stock costs, in dollars with 8 decimals, and when that was updated.
    function pricesOf(
        uint256 shelf
    ) external view returns (int256[4] memory answers, uint256[4] memory updatedAt);
}
