// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {euint64} from "@fhevm/solidity/lib/FHE.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {IStockShelves} from "./IStockShelves.sol";
import {MockStock} from "./MockStock.sol";
import {TestnetOnly} from "./TestnetOnly.sol";

/// @notice Mock tokens for every tokenized stock on BNB Chain, at prices that never change.
/// @dev The list is stored as contract code, which costs about a tenth of normal storage. A token is
///      only created when the first gift from its shelf is, so a list of thousands costs nothing extra.
contract MockShelves is IStockShelves, Ownable2Step, TestnetOnly {
    uint256 private constant SHELF = 4;
    /// @dev 9 bytes of ticker, then 4 bytes of price in cents.
    uint256 private constant ENTRY = 13;
    /// @notice Most stocks one call to `addStocks` can take. More would not fit in one contract.
    uint256 public constant MAX_PER_CALL = 1_888;
    /// @notice One billion shares of each stock: far more than capped gifts of demo dollars can use up.
    uint64 public constant INVENTORY = 1e15;

    struct Page {
        address data;
        uint48 first;
        uint48 count;
    }

    address private immutable _implementation;
    Page[] private _pages;
    uint256 public stockCount;
    /// @notice Who holds the inventory: the HushareGift contract.
    address public vault;
    mapping(uint256 shelf => bool) public isPrepared;
    uint256[] private _prepared;

    error InvalidList();
    error UnknownStock(uint256 stock);
    error NotPrepared(uint256 shelf);
    error VaultAlreadySet();
    error VaultMissing();

    constructor(address owner_) Ownable(owner_) {
        _implementation = address(new MockStock());
    }

    /// @notice Add whole shelves at the end of the list. What is on the list already never changes.
    function addStocks(bytes calldata list) external onlyOwner {
        uint256 count = list.length / ENTRY;
        require(
            count > 0 &&
                count <= MAX_PER_CALL &&
                count % SHELF == 0 &&
                list.length == count * ENTRY &&
                shelfCount() + count / SHELF <= uint256(type(uint16).max) + 1,
            InvalidList()
        );
        for (uint256 i; i < count; ++i) {
            uint256 offset = i * ENTRY;
            uint32 cents = uint32(bytes4(list[offset + 9 : offset + ENTRY]));
            require(list[offset] != 0 && cents >= 100, InvalidList());
        }
        // Constructor code that returns a zero byte, so that nobody can run the data, and the list.
        bytes memory code = abi.encodePacked(
            hex"61",
            uint16(list.length + 1),
            hex"80600a3d393df300",
            list
        );
        address data;
        assembly ("memory-safe") {
            data := create(0, add(code, 0x20), mload(code))
        }
        require(data != address(0), InvalidList());
        _pages.push(Page({data: data, first: uint48(stockCount), count: uint48(count)}));
        stockCount += count;
    }

    /// @notice Set once, right after the gift contract is deployed.
    function setVault(address vault_) external onlyOwner {
        require(vault == address(0), VaultAlreadySet());
        require(vault_ != address(0), VaultMissing());
        vault = vault_;
    }

    /// @inheritdoc IStockShelves
    function shelfCount() public view returns (uint256) {
        return stockCount / SHELF;
    }

    /// @inheritdoc IStockShelves
    /// @dev Anyone can call it. The shares only ever go to the vault.
    function prepare(uint256 shelf) external {
        if (isPrepared[shelf]) return;
        require(vault != address(0), VaultMissing());
        require(shelf < shelfCount(), UnknownStock(shelf * SHELF));
        isPrepared[shelf] = true;
        _prepared.push(shelf);
        for (uint256 i; i < SHELF; ++i) {
            uint256 stock = shelf * SHELF + i;
            address token = Clones.cloneDeterministicWithImmutableArgs(
                _implementation,
                abi.encode(stock),
                bytes32(stock)
            );
            MockStock(token).initialize(vault, INVENTORY);
        }
    }

    /// @inheritdoc IStockShelves
    function tokensOf(uint256 shelf) external view returns (IERC7984[4] memory tokens) {
        require(isPrepared[shelf], NotPrepared(shelf));
        for (uint256 i; i < SHELF; ++i) tokens[i] = tokenOf(shelf * SHELF + i);
    }

    /// @inheritdoc IStockShelves
    function pricesOf(
        uint256 shelf
    ) external view returns (int256[4] memory answers, uint256[4] memory updatedAt) {
        for (uint256 i; i < SHELF; ++i) {
            answers[i] = int256(uint256(uint32(uint104(_entry(shelf * SHELF + i))))) * 1e6;
            updatedAt[i] = block.timestamp;
        }
    }

    /// @notice Where the token of a stock is, or will be once its shelf is prepared.
    function tokenOf(uint256 stock) public view returns (IERC7984) {
        return
            IERC7984(
                Clones.predictDeterministicAddressWithImmutableArgs(
                    _implementation,
                    abi.encode(stock),
                    bytes32(stock)
                )
            );
    }

    function tickerOf(uint256 stock) external view returns (string memory ticker) {
        bytes13 entry = _entry(stock);
        uint256 length;
        while (length < 9 && entry[length] != 0) ++length;
        ticker = new string(length);
        for (uint256 i; i < length; ++i) bytes(ticker)[i] = entry[i];
    }

    /// @notice How many shelves have been prepared so far.
    function preparedCount() external view returns (uint256) {
        return _prepared.length;
    }

    /// @notice Every stock `account` ever received, with its encrypted balance. Lets a wallet find its
    ///         stocks without asking thousands of tokens. Balances of encrypted zero are in it as well.
    function balancesOf(
        address account
    ) external view returns (uint256[] memory stocks, IERC7984[] memory tokens, euint64[] memory balances) {
        return balancesOfPage(account, 0, _prepared.length);
    }

    /// @notice Paginated version of `balancesOf`, scanning up to `shelfLimit` prepared shelves from `shelfOffset`.
    function balancesOfPage(
        address account,
        uint256 shelfOffset,
        uint256 shelfLimit
    ) public view returns (uint256[] memory stocks, IERC7984[] memory tokens, euint64[] memory balances) {
        if (shelfOffset >= _prepared.length || shelfLimit == 0) return (stocks, tokens, balances);
        uint256 available = _prepared.length - shelfOffset;
        uint256 count = shelfLimit < available ? shelfLimit : available;
        uint256 most = count * SHELF;
        stocks = new uint256[](most);
        tokens = new IERC7984[](most);
        balances = new euint64[](most);
        uint256 found;
        for (uint256 i; i < most; ++i) {
            uint256 stock = _prepared[shelfOffset + (i / SHELF)] * SHELF + (i % SHELF);
            IERC7984 token = tokenOf(stock);
            euint64 balance = token.confidentialBalanceOf(account);
            if (euint64.unwrap(balance) == 0) continue;
            (stocks[found], tokens[found], balances[found]) = (stock, token, balance);
            ++found;
        }
        assembly ("memory-safe") {
            mstore(stocks, found)
            mstore(tokens, found)
            mstore(balances, found)
        }
    }

    function _entry(uint256 stock) private view returns (bytes13 entry) {
        for (uint256 i; i < _pages.length; ++i) {
            Page memory page = _pages[i];
            if (stock >= page.first + page.count) continue;
            address data = page.data;
            uint256 offset = 1 + (stock - page.first) * ENTRY;
            assembly ("memory-safe") {
                mstore(0, 0)
                extcodecopy(data, 0, offset, ENTRY)
                entry := mload(0)
            }
            return entry;
        }
        revert UnknownStock(stock);
    }
}
