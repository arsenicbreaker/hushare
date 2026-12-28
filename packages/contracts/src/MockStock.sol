// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaConfig, ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";
import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {MockShelves} from "./MockShelves.sol";
import {TestnetOnly} from "./TestnetOnly.sol";

/// @notice A confidential token that stands in for one stock. It is not a share and has no value.
/// @dev MockShelves makes one small clone per stock. The clone carries its stock number in its code.
contract MockStock is ZamaMultiChainConfig, ERC7984, TestnetOnly {
    MockShelves private immutable _shelves;

    error OnlyShelves();

    constructor() ERC7984("", "", "") {
        _shelves = MockShelves(msg.sender);
    }

    /// @dev A clone does not run the constructor, so it learns here where Zama's contracts are.
    function initialize(address vault, uint64 inventory) external {
        require(msg.sender == address(_shelves), OnlyShelves());
        FHE.setCoprocessor(ZamaConfig.getCoprocessorConfig());
        _mint(vault, FHE.asEuint64(inventory));
    }

    function name() public view override returns (string memory) {
        return string.concat("Confidential Mock ", _ticker());
    }

    function symbol() public view override returns (string memory) {
        return string.concat("cm", _ticker());
    }

    function _ticker() private view returns (string memory) {
        return _shelves.tickerOf(abi.decode(Clones.fetchCloneArgs(address(this)), (uint256)));
    }
}
