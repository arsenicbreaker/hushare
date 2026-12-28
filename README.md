# Hushare

Friends chip in for one stock gift. Nobody sees who gave how much or which stock is inside, until the recipient opens it.

Built with [Zama FHEVM](https://docs.zama.org) for BSC testnet (chain 97). The stocks are **mock tokens at fixed mock prices**. They are not real shares and have no value. The contracts are **unaudited**.

The full documentation is part of the site, at `/docs`. Its text is in `apps/web/src/docs/`.

## How it works

1. **Wrap.** Five short screens: who it is for (a name for a gift link, or an `@handle`), the stock, a card, your own part, and a check. The stock, the card and the amount are encrypted.
2. **Chip in.** Each friend opens the friends link and adds demo dollars. The amount is encrypted in the browser, and the contract adds amounts up without seeing them.
3. **Open.** The recipient signs with the gift key and we pay the gas. The contract sends one transfer of each of the four stocks on its shelf. Three are encrypted zeros, so an observer cannot tell which one is real.
4. **Never opened?** After the deadline, or if the creator cancels, every giver gets back exactly what they put in.

## What is private

| Detail | Who can see it |
| --- | --- |
| One giver's amount | Only that giver |
| Which stock is inside | The creator, then the recipient |
| The shelf of four stocks it is from | **Public** |
| Total before opening | Nobody |
| Shares received | Only the recipient |
| Card design and note | People with the gift key. The server stores it encrypted |
| Givers' wallet addresses, their number and the time | **Public** |
| Recipient's wallet address | **Public** once they open the gift |
| Which `@handle` a gift is for | The people with the friends link |
| Amounts wrapped into or unwrapped from encrypted tokens | **Public** |

With fewer than three givers, someone who learns the total can work out the other amounts. The recipient learns the total when they open the gift. The app says so on the chip-in page.

In a link gift, the creator holds the key and could open it. Givers have to agree to that before they chip in. A handle gift is locked to a one-time key that only the owner of the handle can derive.

## Layout

```text
apps/web/               Next.js app, including the server routes that pay gas
packages/contracts/     Solidity contracts, Foundry tests and the deploy script
packages/shared/        Contract ABIs, gift keys, card format and stock list used by the app
docs/                   Product, design and security documents (in Indonesian)
scripts/local-chain.sh  One command for a local chain with everything on it
```

It is one npm workspace: install and run everything from the root.

## Run it locally

You need Node 22 or newer and [Foundry](https://getfoundry.sh).

```sh
npm install

# Terminal 1: local chain, Zama's test stack, the contracts and apps/web/.env.local
npm run chain:local

# Terminal 2
npm run build && npm start
```

Open http://localhost:3000. The local stack does not really encrypt. It is only for development.

| Command | What it does |
| --- | --- |
| `npm test` | Contract tests, then gift key and card tests |
| `npm run typecheck` | Type checks the app and the shared package |
| `npm run test:e2e` | Gift and app flows in Chrome, on phone and desktop sizes. Needs `chain:local` and a build |

Set `CHROME_PATH` to use an installed Chrome, or run `npx playwright install chromium` once.

## Deploy to BSC testnet

1. Create a new wallet for testing only and get tBNB from the [faucet](https://www.bnbchain.org/en/testnet-faucet).
2. Copy `packages/contracts/.env.example` to `packages/contracts/.env`, add the key, and run `npm run deploy:testnet`. A simulation estimated about 0.0022 tBNB.
3. Commit the new `packages/contracts/deployments/97.json`. The app reads its addresses from there.
4. Host `apps/web` with the variables in `apps/web/.env.example`. Set them before the build, because `NEXT_PUBLIC_*` values are written into the site. Step by step in [docs/DEPLOY.md](docs/DEPLOY.md) (Indonesian). On Vercel, set the root directory to `apps/web`. `DATABASE_URL` (Postgres) is required there. Behind Cloudflare, set `CLIENT_IP_HEADER=cf-connecting-ip`, or all visitors can end up sharing one daily limit.
5. Keep more than 0.02 tBNB (at 0.1 gwei) in the sponsor wallet. Below that the app takes no new accounts, so existing gifts can still be opened.

## Status and limits

- Live on BSC testnet, deployed again on 28 December 2026 with all 1,752 stocks. A gift went from wrapping to opening with Zama's real network: see [docs/TESTNET.md](docs/TESTNET.md). The automatic tests run on a local chain with Zama's local stack.
- Accounts live in the browser. A recovery code at `/account` moves one to another browser, and a password encrypts both. Without the code, clearing site data deletes the account. Login with Google or email is optional: set `NEXT_PUBLIC_PRIVY_APP_ID` to an app from [Privy](https://dashboard.privy.io) and add the address of the site to its allowed origins. The account keys come from a signature of the embedded wallet, so the same login opens the same account anywhere.
- One person can put at most $10,000 of demo dollars in a gift.
- The sponsor wallet pays for gas and new accounts, with daily limits per network address and in total. Opening and refunding also work without it: the contract lets any wallet pay the gas.
- For mainnet, this needs an audit, real tokenized stocks from an issuer, a price feed, and a review of the rules for giving securities.
