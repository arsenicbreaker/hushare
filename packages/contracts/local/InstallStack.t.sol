// SPDX-License-Identifier: MIT
pragma solidity 0.8.27;

import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";

/// Not a test of our code: forking a local anvil node through `fhevm` installs Zama's cleartext
/// FHEVM stack on it, so the whole app can run offline. Run with `npm run stack:local`.
contract InstallStack is TestFhevm {
    function test_install() public {
        fhevm.createSelectFork(getFhevmChain("anvil"));
        assertTrue(fhevm.hasProtocol());
        // The stack's HCU meter calls Forge cheatcodes. On a plain node, let those calls do nothing.
        vm.rpc("anvil_setCode", string.concat('["', vm.toString(address(vm)), '","0x00"]'));
    }
}
