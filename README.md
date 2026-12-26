# Hushare

Friends chip in for one stock gift. Nobody sees who gave how much or which stock is inside, until the recipient opens it.

Built with [Zama FHEVM](https://docs.zama.org) for BSC testnet (chain 97). The stocks are **mock tokens at fixed mock prices**. They are not real shares and have no value. The contracts are **unaudited**.

## How it works

1. **Wrap.** Five short screens: who it is for (a name for a gift link, or an `@handle`), the stock, a card, your own part, and a check. The stock, the card and the amount are encrypted.
2. **Chip in.** Each friend opens the friends link and adds demo dollars. The amount is encrypted in the browser, and the contract adds amounts up without seeing them.
3. **Open.** The recipient signs with the gift key and we pay the gas. The contract sends one transfer of every stock. Three are encrypted zeros, so an observer cannot tell which one is real.
4. **Never opened?** After the deadline, or if the creator cancels, every giver gets back exactly what they put in.

## What is private

| Detail | Who can see it |
| --- | --- |
| One giver's amount | Only that giver |
| Which stock is inside | The creator, then the recipient |
| Total before opening | Nobody |
| Shares received | Only the recipient |
| Card design and note | People with the gift key. The server stores it encrypted |
| Givers' wallet addresses, their number and the time | **Public** |
| Recipient's wallet address | **Public** once they open the gift |
| Which `@handle` a gift is for | The people with the friends link, and the server |
| Amounts wrapped into or unwrapped from encrypted tokens | **Public** |

With fewer than three givers, someone who learns the total can work out the other amounts. The recipient learns the total when they open the gift. The app says so on the chip-in page.

In a link gift, the creator holds the key and could open it. The app warns givers about this. A handle gift is locked to a one-time key that only the owner of the handle can derive.

## Layout

- `contracts/`: Solidity contracts, Foundry tests and the deploy script
- `web/`: Next.js app, including the server routes that pay gas

## Run it locally

You need Node 22 and [Foundry](https://getfoundry.sh).

```sh
# Terminal 1. Mining every second matters: decryption permits fail against an old block time.
anvil --block-time 1

# Terminal 2
cd contracts
npm install
npm test
npm run stack:local     # installs Zama's local test stack on anvil
DEPLOYER_PRIVATE_KEY=<an anvil key> npm run deploy:local

cd ../web
npm install
cp .env.example .env.local
# In .env.local set NEXT_PUBLIC_CHAIN_ID=31337, NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545,
# SPONSOR_PRIVATE_KEY=<another anvil key> and DAILY_LIMIT_PER_IP=100
npm run build && npm start
```

Tests for the app: `npm test` (keys), and `npm run test:e2e` (full gift flows in Chrome, needs the setup above). Set `CHROME_PATH` to use an installed Chrome.

The local stack does not really encrypt. It is only for development.

## Deploy to BSC testnet

1. Create a new wallet for testing only and get tBNB from the [faucet](https://www.bnbchain.org/en/testnet-faucet).
2. Copy `contracts/.env.example` to `contracts/.env`, add the key, and run `npm run deploy:testnet`. A simulation estimated about 0.0016 tBNB.
3. Commit the new `contracts/deployments/97.json`. The app reads its addresses from there.
4. Host `web/` with the variables in `web/.env.example`. `DATABASE_URL` (Postgres) is required on Vercel.

## Status and limits

- Not deployed to BSC testnet yet. The tests run on a local chain with Zama's local stack.
- Accounts live in the browser. Clearing site data deletes the account and what it holds. Email login is not built yet.
- A gift holds at most $10,000 of demo dollars.
- The sponsor wallet pays for gas and new accounts, with daily limits per network address and in total. Opening and refunding also work without it: the contract lets any wallet pay the gas.
- For mainnet, this needs an audit, real tokenized stocks from an issuer, a price feed, and a review of the rules for giving securities.
