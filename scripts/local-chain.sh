#!/usr/bin/env bash
# Starts a local chain with Zama's test stack and Hushare on it, and points the web app at it.
# Keep it running, then use `npm run build && npm start` in another terminal.
set -euo pipefail
cd "$(dirname "$0")/.."

RPC=http://127.0.0.1:8545
MNEMONIC="test test test test test test test test test test test junk" # Anvil's public test accounts
env_file=apps/web/.env.local

if cast block-number --rpc-url "$RPC" >/dev/null 2>&1; then
  echo "Something already answers on $RPC. Stop it first." >&2
  exit 1
fi
if [ -f "$env_file" ] && ! grep -q '^NEXT_PUBLIC_CHAIN_ID=31337' "$env_file"; then
  echo "$env_file points at another chain. Move it away first." >&2
  exit 1
fi

anvil --silent &
chain=$!
trap 'kill "$chain" 2>/dev/null || true' EXIT
until cast block-number --rpc-url "$RPC" >/dev/null 2>&1; do
  kill -0 "$chain" # stops here when anvil could not start
  sleep 0.2
done

# Contracts get the same addresses on every fresh chain, so records of the last one must go.
rm -rf apps/web/.data/31337

npm run stack:local -w @hushare/contracts
DEPLOYER_PRIVATE_KEY=$(cast wallet private-key "$MNEMONIC" 0) npm run deploy:local -w @hushare/contracts

# One block a second: decryption permits are refused when the last block is old. Only from here on,
# because a block that lands while Zama's stack is being installed can break the installation.
cast rpc evm_setIntervalMining 1 --rpc-url "$RPC" >/dev/null

if [ ! -f "$env_file" ]; then
  cat >"$env_file" <<ENV
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=$RPC
SPONSOR_PRIVATE_KEY=$(cast wallet private-key "$MNEMONIC" 1)
DAILY_LIMIT_PER_IP=100
ENV
fi

echo "Local chain ready on $RPC. Press Ctrl+C to stop it."
wait "$chain"
