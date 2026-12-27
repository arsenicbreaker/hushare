param([switch]$Broadcast)

$ErrorActionPreference = 'Stop'
$rpc = 'https://bsc-testnet-dataseed.bnbchain.org'
$bin = Join-Path $HOME '.foundry\bin'
$oldPath = $env:Path
Push-Location (Join-Path $PSScriptRoot '..\packages\contracts')
try {
    # Only retry an untouched first deployment. Never replace a partial broadcast.
    $run = Get-Content 'broadcast/Deploy.s.sol/97/run-latest.json' -Raw | ConvertFrom-Json
    if ($run.chain -ne 97 -or $run.transactions.Count -ne 22 -or
        $run.receipts.Count -or $run.pending.Count -or
        ($run.transactions | Where-Object { $_.hash }) -or
        $run.transactions[0].transaction.nonce -ne '0x0') {
        throw 'Broadcast history changed. Inspect the receipts before continuing.'
    }
    $sender = & node -e "try {const k=process.env.DEPLOYER_PRIVATE_KEY||require('node:util').parseEnv(require('fs').readFileSync('.env','utf8')).DEPLOYER_PRIVATE_KEY;console.log(require('viem/accounts').privateKeyToAccount(k).address)}catch{process.exit(1)}"
    if ($LASTEXITCODE -ne 0 -or $sender -ne $run.transactions[0].transaction.from) {
        throw 'Deployer does not match the saved broadcast.'
    }
    $env:Path = "$env:SystemRoot\System32;$env:SystemRoot"
    $chain = & "$bin\cast.exe" chain-id --rpc-url $rpc
    if ($LASTEXITCODE -ne 0 -or "$chain" -ne '97') { throw 'Cannot confirm BSC Testnet.' }
    foreach ($block in 'latest','pending') {
        $nonce = & "$bin\cast.exe" nonce $sender --block $block --rpc-url $rpc
        if ($LASTEXITCODE -ne 0 -or "$nonce" -ne '0') {
            throw "Expected nonce 0 at $block. Check wallet activity before retrying."
        }
    }
    $options = @('script','script/Deploy.s.sol','--root','.','--rpc-url',$rpc,
        '--slow','--priority-gas-price','110000000','--with-gas-price','120000000')
    if ($Broadcast) { $options += @('--broadcast','--start-fresh') }
    & "$bin\forge.exe" @options
    if ($LASTEXITCODE -ne 0) { throw 'Forge failed. Check the latest broadcast before retrying.' }
} finally {
    $env:Path = $oldPath
    Pop-Location
}
