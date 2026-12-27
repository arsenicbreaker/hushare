// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {VmSafe} from "forge-std/Vm.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";
import {ConfidentialToken} from "../src/ConfidentialToken.sol";
import {HandleRegistry} from "../src/HandleRegistry.sol";
import {HushareGift} from "../src/HushareGift.sol";
import {IPriceFeed} from "../src/IPriceFeed.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockPriceFeed} from "../src/MockPriceFeed.sol";

/// Deploys Hushare and writes the addresses to deployments/<chainid>.json.
/// On BSC testnet it uses Zama's official USDCMock and cUSDCMock; elsewhere it deploys stand-ins.
/// Stocks and prices are mocks, so it cannot run on a mainnet. Set OWNER_ADDRESS to hand the admin
/// role to another wallet than the deployer.
contract Deploy is Script {
    address internal constant BSC_TESTNET_USDC = 0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC;
    address internal constant BSC_TESTNET_CUSDC = 0xbD875FBC6048461f703691793049Da082CeF9e78;
    /// One billion shares of each stock: far more than capped gifts of demo dollars can use up.
    uint256 internal constant INVENTORY = 1e9 ether;

    function run() external {
        string[4] memory symbols = ["AAPL", "NVDA", "TSLA", "MSFT"];
        int256[4] memory mockPrices = [int256(250e8), 200e8, 400e8, 500e8];
        address deployer = vm.addr(vm.envUint("DEPLOYER_PRIVATE_KEY"));
        address owner = vm.envOr("OWNER_ADDRESS", deployer);

        if (block.chainid == 31337) _allowLocalStackCheatcodes();

        vm.startBroadcast(vm.envUint("DEPLOYER_PRIVATE_KEY"));
        (address usdc, address cusdc) = (BSC_TESTNET_USDC, BSC_TESTNET_CUSDC);
        if (block.chainid != 97) {
            usdc = address(new MockERC20("USD Coin (Mock)", "USDCMock", 6));
            cusdc = address(new ConfidentialToken(MockERC20(usdc), "Confidential USDC (Mock)", "cUSDCMock"));
        }

        MockERC20[4] memory shares;
        IERC7984[] memory tokens = new IERC7984[](4);
        IPriceFeed[] memory feeds = new IPriceFeed[](4);
        address[] memory tokenAddresses = new address[](4);
        for (uint256 i; i < 4; ++i) {
            string memory symbol = string.concat("m", symbols[i]);
            shares[i] = new MockERC20(string.concat("Mock ", symbols[i], " (testnet)"), symbol, 18);
            tokens[i] = new ConfidentialToken(
                shares[i],
                string.concat("Confidential Mock ", symbols[i]),
                string.concat("c", symbol)
            );
            feeds[i] = new MockPriceFeed(mockPrices[i]);
            tokenAddresses[i] = address(tokens[i]);
        }

        HushareGift gift = new HushareGift(owner, IERC7984(cusdc), tokens, feeds, 1 hours);
        HandleRegistry registry = new HandleRegistry();
        for (uint256 i; i < 4; ++i) {
            shares[i].mint(deployer, INVENTORY);
            shares[i].approve(address(tokens[i]), INVENTORY);
            ConfidentialToken(address(tokens[i])).wrap(address(gift), INVENTORY);
        }
        vm.stopBroadcast();

        string memory json = "deployment";
        vm.serializeUint(json, "chainId", block.chainid);
        vm.serializeAddress(json, "gift", address(gift));
        vm.serializeAddress(json, "registry", address(registry));
        vm.serializeAddress(json, "usdc", usdc);
        vm.serializeAddress(json, "cusdc", cusdc);
        json = vm.serializeAddress(json, "stocks", tokenAddresses);
        // The web app treats this file as a live deployment, even after a dry run.
        if (vm.isContext(VmSafe.ForgeContext.ScriptBroadcast)) {
            vm.writeJson(json, string.concat("deployments/", vm.toString(block.chainid), ".json"));
        }
        console.log("HushareGift", address(gift));
    }

    /// Zama's local test stack meters HCU with cheatcodes, which scripts must allow explicitly.
    function _allowLocalStackCheatcodes() private {
        _allowProxy(0x50157CFfD6bBFA2DECe204a89ec419c23ef5755D); // ACL
        _allowProxy(0xe3a9105a3a932253A70F126eb1E3b589C643dD24); // executor
        _allowProxy(0x901F8942346f7AB3a01F6D7613119Bca447Bb030); // KMS verifier
        _allowProxy(0x36772142b74871f255CbD7A3e89B401d3e45825f); // input verifier
        _allowProxy(0x233ff88A48c172d29F675403e6A8e302b0F032D9); // HCU limit
    }

    /// Newer Foundry versions check the implementation behind a proxy as well.
    function _allowProxy(address proxy) private {
        vm.allowCheatcodes(proxy);
        address implementation = address(uint160(uint256(vm.load(proxy, ERC1967Utils.IMPLEMENTATION_SLOT))));
        if (implementation != address(0)) vm.allowCheatcodes(implementation);
    }
}
