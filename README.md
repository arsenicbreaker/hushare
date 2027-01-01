<p align="center">
  <img src="apps/web/public/icon-512.png" width="112" alt="Hushare logo" />
</p>

<h1 align="center">Hushare</h1>

<p align="center">
  <strong>Confidential Crowdfunding &amp; Multi-Asset RWA Distribution Infrastructure on BNB Chain</strong><br />
  Gift stocks together. Nobody sees who gave how much, or what is inside.
</p>

<p align="center">
  <a href="https://hushare.web.id"><img src="https://img.shields.io/badge/Live%20App-hushare.web.id-4B2BD6?style=for-the-badge" alt="Live App" /></a>
  <a href="https://www.youtube.com/watch?v=c1VW6lK0z5E"><img src="https://img.shields.io/badge/Demo%20Video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Demo Video" /></a>
  <a href="https://www.youtube.com/watch?v=dH1LF8l3c1A"><img src="https://img.shields.io/badge/Pitch%20Video-YouTube-17141F?style=for-the-badge&logo=youtube&logoColor=white" alt="Pitch Video" /></a>
</p>

<p align="center">
  <a href="https://testnet.bscscan.com/address/0x354273727043c67907Db7F614C2203bF066aB939"><img src="https://img.shields.io/badge/BNB%20Chain-Testnet%20(97)-F0B90B?style=flat-square" alt="BNB Chain Testnet 97" /></a>
  <a href="https://docs.zama.org"><img src="https://img.shields.io/badge/FHE-Zama%20FHEVM-4B2BD6?style=flat-square" alt="Zama FHEVM" /></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16.5-17141F?style=flat-square" alt="Next.js 16" /></a>
  <a href="https://soliditylang.org"><img src="https://img.shields.io/badge/Solidity-0.8.27-363636?style=flat-square" alt="Solidity 0.8.27" /></a>
  <a href="https://repo.sourcify.dev/97/0x354273727043c67907Db7F614C2203bF066aB939"><img src="https://img.shields.io/badge/Sourcify-exact__match-1FB27F?style=flat-square" alt="Sourcify Verified" /></a>
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <strong><a href="https://hushare.web.id">Live App (hushare.web.id)</a></strong> &middot;
  <strong><a href="https://www.youtube.com/watch?v=c1VW6lK0z5E">Demo Video</a></strong> &middot;
  <strong><a href="https://www.youtube.com/watch?v=dH1LF8l3c1A">Pitch Video</a></strong> &middot;
  <a href="https://hushare.web.id/docs">Docs</a> &middot;
  <a href="https://hushare.web.id/api/health">Health</a> &middot;
  <a href="https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon">HackQuest Track Zama</a>
</p>

---

Hushare is **Confidential Crowdfunding & Multi-Asset RWA Distribution Infrastructure on BNB Chain**, wrapped in an intuitive consumer stock-gifting UX. Powered by [Zama FHEVM](https://docs.zama.org) and ERC-7984 confidential tokens on BNB Smart Chain Testnet, it lets groups pool encrypted funds into a confidentially selected equity asset while keeping every individual contribution, the running pool total, and the chosen asset encrypted onchain until the recipient unwraps.

- **Zama ERC-7984 Confidential Pooling:** Per-giver contributions (`euint64`), pool totals (`euint64`), and shelf picks (`euint8`) stay encrypted onchain with a per-giver `$10,000` FHE cap (`a <= CAP - paid`) and exact FIFO auto-refunds.
- **Stealth ECDH `@handles`:** Two-step commit-reveal secp256k1 identity registry (`HandleRegistry`) plus AES-GCM encrypted cards (`(chainId, giftContract, claimKey)` AAD) so neither the relayer server nor the creator can open an `@handle` distribution.
- **Modular `IStockShelves` RWA Adapter:** Asset inventory and pricing sit behind `IStockShelves` (live on testnet with 438 shelves x 4 assets = 1,752 mock stocks in `MockShelves`), ready to swap in `OndoShelves` (Ondo Global Markets) or other RWA adapters for Zama BSC Mainnet without changing `HushareGift`.
- **Live `/proof/<code>` Ciphertext Inspector:** Any judge or visitor can inspect raw 32-byte onchain FHE ciphertext handles side by side against what their browser key can decrypt via Zama's KMS.
- **Consumer-Grade Gasless UX:** Embedded Google/email login or instant guest demo (`$500` demo dollars), zero-tBNB gasless relayer endpoints (`/api/claim`, `/api/refund`, `/api/handle`, `/api/faucet`), and direct frictionless gift creation at `/app/create`.

> **Testnet Demo Notice:** Hushare runs on BSC Testnet (chain `97`) with **mock stock tokens at fixed demo prices** (`USDCMock` / `cUSDCMock` and 1,752 mock stocks). Nothing here is a real share, security, or financial value, and the contracts have not yet undergone a third-party FHE audit.

## Why Hushare

Group gifting on a public blockchain breaks down in three ways:

1. **Social friction on contributions.** On standard chains, everyone sees who gave `$5` and who gave `$500`, discouraging smaller contributors.
2. **Broken surprises.** Public token swaps and transfers expose the recipient's asset before the gift is opened.
3. **Wallet onboarding barrier.** Recipients without crypto wallets or gas tokens cannot claim a gift smoothly.

Hushare solves all three with four core guarantees:

- **Blind pooled gifting:** Contributions (`euint64`), the pool total (`euint64`), and the shelf pick (`euint8`) are encrypted in the browser before touching the chain. The `$10,000` cap is enforced per giver (`a <= CAP - paid`) so no outsider can probe the encrypted total.
- **Gasless claim and handle registration:** A sponsor wallet relays `claim`, `refund`, `handle`, and first-time demo funding (`/api/faucet`). Recipients unwrap shares with zero tBNB and no pre-existing wallet.
- **Publicly verifiable privacy (`/proof/<code>`):** Any visitor can compare raw 32-byte onchain ciphertexts side by side against what their own browser key is allowed to decrypt via Zama's KMS.
- **Exact FIFO auto-refund:** Pooled funds remain in `cUSDCMock` until `claim`. If a gift is cancelled or expires, `refund`, `refundMany` (FIFO order), and `/api/cron/refunds` return every giver's exact dollar contribution to the cent.

## How It Works

```mermaid
flowchart LR
  W["1. Wrap<br/>Encrypt pick & card<br/>Select 4-stock shelf"] --> C["2. Chip In<br/>confidentialTransferAndCall<br/>Per-giver $10k FHE cap"]
  C --> P["3. Proof (/proof/code)<br/>Compare raw handles<br/>vs personal decryption"]
  P --> D{"Opened before<br/>deadline?"}
  D -->|Yes| U["4a. Unwrap (claim)<br/>5 ConfidentialTransfers<br/>4 shelf stocks + 1 cUSDC"]
  D -->|No / Cancel| R["4b. FIFO Refund<br/>Exact encrypted dollars<br/>returned per giver"]
```

- **URL `#` fragment privacy:** Shareable secrets stay strictly in the browser hash fragment (`/g/<code>#for=...&c=...` and `/open/<code>#k=...`). Browsers never transmit `#` fragments to the Next.js server, enforced alongside `Referrer-Policy: no-referrer` and a strict CSP.
- **Stealth ECDH `@handle` keys:** Registering an `@handle` stores a secp256k1 public key `M = m*G` in `HandleRegistry` via a two-step commit-reveal (`REVEAL_DELAY = 10s`, `COMMIT_LIFETIME = 1h`). A sender generates an ephemeral key `e`, computes `s = ECDH(e, M)`, derives `claimKey = addr(M + c*G)` and `cardSecret = hash(s, "card")`, and seals the greeting card with AES-GCM (padded to `256`, `1,024`, or `2,560` bytes with `(chainId, giftContract, claimKey)` as AAD). Neither the server nor the creator can open an `@handle` gift.
- **438 shelves x 4 stocks (1,752 mock stocks):** Zama's FHEVM enforces a `20,000,000` HCU transaction limit and `5,000,000` HCU depth limit. To stay within budget (`10,076,544` tx HCU / `3,338,064` depth HCU measured in `HushareGift.t.sol`), the 1,752 tokenized stocks on BNB Chain (`bStocks`, `xStocks`, `Ondo`) are grouped into 438 shelves of 4 (`MockShelves`). On `claim`, `HushareGift` emits **5 `ConfidentialTransfer` events**: 4 stock transfers for the shelf (3 encrypted zeros, 1 real share amount) plus 1 `cUSDCMock` fallback transfer (encrypted zero unless inventory is empty or a feed is down).

## What Is Private vs Public

| Data | Public | Creator | Other Givers | Recipient | Server |
| --- | --- | --- | --- | --- | --- |
| One giver's amount (`paidBy`) | No | No | No | No | No |
| Gift `total` before opening | No | No | No | Derived after unwrap | No |
| Picked stock (`pick`, 0 to 3 on shelf) | No | Yes | No | After unwrap | No |
| 4-stock shelf (`gift.shelf`) | **Yes** | Yes | Yes | Yes | **Yes** |
| Greeting card (`design` & `note`) | Ciphertext only | Yes | No | Yes | Ciphertext only |
| Givers' addresses, count, timestamps | **Yes** | Yes | Yes | Yes | **Yes** |
| Recipient address at `claim` | **Yes** | Yes | Yes | Yes | **Yes** |
| Target `@handle` before opening | No | Yes | With `#` link | Yes | No |
| Wrap / unwrap amounts (`USDCMock` <-> `cUSDCMock`) | **Yes** | Yes | Yes | Yes | **Yes** |

**Important privacy and trust boundaries:**

- **Small groups (`< 3` givers):** With only 2 givers, once the recipient opens the gift and learns the total, any giver who learns the total can subtract their own contribution to deduce the other giver's amount. The UI warns contributors whenever `givers < 3`.
- **Link gifts vs `@handle` gifts:** For plain-name link gifts, the creator holds `#k=` in their browser and could unwrap the gift themselves; contributors must accept an explicit warning screen before chipping in. `@handle` gifts eliminate creator custody completely.
- **`ConfidentialWrapper` (`cUSDCMock` proxy) trust surface:** `cUSDCMock` is Zama's UUPS proxy wrapper, whose admin controls `pause`, `blockUser`, and `addObserver`. Mainnet deployment requires moving wrapper governance to a multisig and timelock with transparent observer policies.

## Monorepo Structure

```text
hushare/
├── apps/
│   └── web/                      Next.js 16 web app, API routes, and E2E suite
│       ├── e2e/                  Playwright specs (api.spec.ts, app.spec.ts, gift.spec.ts)
│       ├── public/               Logos, icons, 3D toys, cards.webp, coins/*.webp, screens/
│       └── src/
│           ├── app/              Landing page, /app/* UI, /(links) /g /open /proof, /docs, /api/*
│           ├── components/       UI components, glass tabs, stock picker, Privy login, 3D Toy
│           ├── docs/             In-app English documentation rendered at /docs
│           ├── lib/              Account keystore, FHE SDK wrapper, contract actions, config
│           └── server/           Postgres/PGlite db, sponsor wallet, rate limits, refunds
├── packages/
│   ├── contracts/                Foundry workspace (Solidity 0.8.27)
│   │   ├── deployments/          Deployed contract addresses per chain (97.json)
│   │   ├── script/               Deploy.s.sol
│   │   ├── src/                  HushareGift, MockShelves, MockStock, HandleRegistry, IStockShelves
│   │   └── test/                 HushareGift.t.sol, HandleRegistry.t.sol, MockShelves.t.sol
│   └── shared/                   Shared ABIs, stealth gift keys, card AES-GCM, 1,752 stocks list
│       └── src/                  abi.ts, card.ts, deployment.ts, keys.ts, stocks.ts, stocks.json
├── design/                       3D asset & token coin pipelines
│   ├── coins/                    Python pipeline generating stocks.json, stocks.hex, coins/*.webp
│   └── toys/                     Three.js + Blender glossy character & scene pipeline
├── docs/                         Architecture, audits, PRD, security, testnet proof (Indonesian)
├── scripts/                      local-chain.sh (Anvil + Zama stack), retry-testnet.ps1
└── .github/workflows/ci.yml      GitHub Actions CI (contracts, web, e2e)
```

## Tech Stack

| Layer | Technology & Version | Role |
| --- | --- | --- |
| Runtime | Node.js `>=22` (`.nvmrc`: `22`) | npm workspaces monorepo |
| Smart Contracts | Solidity `0.8.27` (`cancun`, 200 runs), Foundry | Core gift, shelf, and handle contracts |
| FHE Protocol | `@fhevm/solidity` `0.14.9`, `@fhevm/forge` `0.14.2`, `@zama-fhe/sdk` `^3.10.0` | Onchain FHE math & browser encryption/KMS decryption |
| Token Standard | `@openzeppelin/confidential-contracts` `0.5.3`, `@openzeppelin/contracts` `5.6.1` | ERC-7984 confidential assets, Ownable2Step, Pausable |
| Frontend & API | Next.js `^16.5.3`, React `^19.3.1`, TypeScript `^5.9.3`, `viem` `^2.58.15` | App Router UI, gas-sponsor API routes, `/docs` |
| Auth & Crypto | `@privy-io/react-auth` `^3.54.0`, `@noble/curves` `^1.9.8`, `@noble/ciphers` `^1.3.0`, `@noble/hashes` `^1.8.0` | Google/email embedded wallet, secp256k1 stealth keys, AES-GCM |
| Database | `postgres` `^3.4.11` (prod), `@electric-sql/pglite` `^0.6.4` (local) | Nonce locking, claim cache, daily rate-limit usage |
| Testing | Foundry (`forge test`), Vitest `^5.1.2`, Playwright `^1.66.1` | Contract, shared crypto, and browser E2E tests |

## Deployed Contracts (BSC Testnet, Chain 97)

Active deployment from **28 December 2026** (`packages/contracts/deployments/97.json`). All three Hushare contracts are verified on **Sourcify API v2** (`exact_match`, creation + runtime bytecode, verified 29 Dec 2026).

| Contract | Address | Sourcify v2 Status | Links |
| --- | --- | --- | --- |
| `HushareGift` | `0x354273727043c67907Db7F614C2203bF066aB939` | `exact_match` (`matchId: 64279270`) | [Sourcify](https://repo.sourcify.dev/97/0x354273727043c67907Db7F614C2203bF066aB939) &middot; [BscScan](https://testnet.bscscan.com/address/0x354273727043c67907Db7F614C2203bF066aB939) |
| `MockShelves` | `0xFfA93e9C67E7907386aCA8328F51886AB75B067a` | `exact_match` (`matchId: 64279273`) | [Sourcify](https://repo.sourcify.dev/97/0xFfA93e9C67E7907386aCA8328F51886AB75B067a) &middot; [BscScan](https://testnet.bscscan.com/address/0xFfA93e9C67E7907386aCA8328F51886AB75B067a) |
| `HandleRegistry` | `0xa32D607a4c3FFA2E2c1d34DDcD932cE386934E87` | `exact_match` (`matchId: 64279256`) | [Sourcify](https://repo.sourcify.dev/97/0xa32D607a4c3FFA2E2c1d34DDcD932cE386934E87) &middot; [BscScan](https://testnet.bscscan.com/address/0xa32D607a4c3FFA2E2c1d34DDcD932cE386934E87) |
| `cUSDCMock` (Zama proxy) | `0xbD875FBC6048461f703691793049Da082CeF9e78` | External Zama contract | [BscScan](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) |
| `USDCMock` (Zama) | `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC` | External Zama contract | [BscScan](https://testnet.bscscan.com/address/0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC) |

- **Live Demo:** [`https://hushare.web.id`](https://hushare.web.id) (`/api/health` returning `200 OK`, Privy Google/Email login enabled, 1,752 mock stocks across 438 shelves).
- **Token naming note:** Onchain `MockStock` clones expose `cmTICKER` (`"Confidential Mock TICKER"`, e.g. `cmNVDA`), while `@hushare/shared/stocks` and the web UI display `mTICKER` (e.g. `mNVDA`).

## Quickstart (Local Development & Testing)

Prerequisites: **Node.js 22+**, **Foundry** (`forge`, `cast`, `anvil`), and Bash (Git Bash on Windows for `scripts/local-chain.sh`).

```sh
# 1. Install workspace dependencies from the repo root
npm install

# 2. Terminal 1: Start Anvil + Zama's local test stack, deploy contracts, and write apps/web/.env.local
npm run chain:local

# 3. Terminal 2: Build and start the web app (or run `npm run dev` for hot reload)
npm run build && npm start
```

Open `http://localhost:3000`. Note that the local Anvil stack uses mock encryption for fast development; real FHE encryption and KMS decryption run against BSC Testnet (`NEXT_PUBLIC_CHAIN_ID=97`).

### Environment Configuration

- **Local dev:** `npm run chain:local` automatically writes `apps/web/.env.local` for chain `31337`.
- **Production / testnet hosting:** Copy `apps/web/.env.example` to `apps/web/.env.production.local` before `npm run build` (`NEXT_PUBLIC_*` values are baked at build time). Set `DATABASE_URL` (Postgres), `SPONSOR_PRIVATE_KEY`, `NEXT_PUBLIC_PRIVY_APP_ID`, `CRON_SECRET`, and `CLIENT_IP_HEADER=cf-connecting-ip` if behind Cloudflare. See [docs/DEPLOY.md](docs/DEPLOY.md).
- **Deploying contracts to BSC Testnet:** Copy `packages/contracts/.env.example` to `packages/contracts/.env`, fund a fresh test deployer with tBNB, and run `npm run deploy:testnet`.

### Useful Commands

| Command | Scope |
| --- | --- |
| `npm test` | Runs all Foundry contract tests and `@hushare/shared` Vitest unit tests |
| `npm run test:contracts` | Runs Foundry suite (`packages/contracts`) |
| `npm test -w @hushare/shared` | Runs key derivation, card AES-GCM, and stock catalog tests |
| `npm run typecheck` | Runs `tsc --noEmit` on `@hushare/web` and `@hushare/shared` |
| `npm run test:e2e` | Runs Playwright E2E suite against a running `chain:local` and production build |

## Verification & Test Suite

GitHub Actions CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs across all three jobs (`contracts`, `web`, `e2e`):

| Suite | Count | Coverage |
| --- | --- | --- |
| Foundry (`packages/contracts/test/`) | **52 tests** (`HushareGift.t.sol`, `HandleRegistry.t.sol`, `MockShelves.t.sol`) | FHE bounds, 1,000-sequence fuzzing, HCU metering (`10,076,544` tx / `3,338,064` depth), commit-reveal, `MockShelves` inventory & fallback, audit hardening |
| Vitest (`packages/shared/src/`) | **22 tests** (`keys.test.ts`, `stocks.test.ts`, `card.test.ts`) | Stealth ECDH vectors, invalid curve point rejection, AES-GCM AAD binding & padding |
| Playwright (`apps/web/e2e/`) | **40 tests** (`app.spec.ts`: 20, `gift.spec.ts`: 15, `api.spec.ts`: 5) | Full wrap/chip-in/claim/cancel/refund flows, recovery code, password lock, frictionless `/app/create` onboarding, API limits across Desktop & Mobile viewports |

## Mainnet Roadmap (Q1 2027)

Zama FHEVM on BSC Testnet launched on **15 December 2026**, with Zama BSC Mainnet scheduled for **Q1 2027**. Because `HushareGift` isolates asset inventory and pricing behind `IStockShelves`, moving to real tokenized equities requires swapping only the shelf adapter:

1. **Modular `IStockShelves` adapters:** Replace `MockShelves` with `OndoShelves` (Ondo Global Markets, supporting `AAPLon`, `TSLAon`, `NVDAon`, `QQQon` with 24/7 mint/redeem) as the primary adapter, or `BStocksShelves` / `XStocksShelves` (Dinari, Backed, Swarm) as secondary adapters.
2. **Contract hardening:** `HushareGift` now includes `ReentrancyGuardTransient` and zero-amount FHE acceptance guards (`FHE.gt(amount, 0)`). Before mainnet, add a `MIN_BATCH` escape hatch while `paused` and any issuer-specific blocklist handling for `ConfidentialWrapper`.
3. **Governance & compliance:** Transfer ownership and `ConfidentialWrapper` admin roles to a multisig + timelock, complete an external FHE security audit, and finalize securities gifting and trademark licensing reviews.

## Documentation Index

Full English user and developer docs live in [`apps/web/src/docs/`](apps/web/src/docs/) and at [`https://hushare.web.id/docs`](https://hushare.web.id/docs). Detailed internal specs, audits, and runbooks (in Indonesian) live in [`docs/`](docs/README.md):

| Category | Documents |
| --- | --- |
| Overview & Product | [docs/README.md](docs/README.md) &middot; [docs/PRD.md](docs/PRD.md) &middot; [docs/USER-FLOWS.md](docs/USER-FLOWS.md) &middot; [docs/DESIGN.md](docs/DESIGN.md) &middot; [docs/ATTRIBUTION.md](docs/ATTRIBUTION.md) |
| Architecture & Protocol | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) &middot; [docs/MECHANISM.md](docs/MECHANISM.md) &middot; [docs/TECH-STACK.md](docs/TECH-STACK.md) &middot; [docs/DATA-API.md](docs/DATA-API.md) &middot; [docs/SECURITY-PRIVACY.md](docs/SECURITY-PRIVACY.md) |
| Testnet, Deploy & QA | [docs/TESTNET.md](docs/TESTNET.md) &middot; [docs/DEPLOY.md](docs/DEPLOY.md) &middot; [docs/TEST-PLAN.md](docs/TEST-PLAN.md) &middot; [docs/ROADMAP.md](docs/ROADMAP.md) |
| Security & Readiness Audits | [docs/AUDIT.md](docs/AUDIT.md) &middot; [docs/CONTRACT-AUDIT.md](docs/CONTRACT-AUDIT.md) &middot; [docs/PRODUCTION-AUDIT.md](docs/PRODUCTION-AUDIT.md) &middot; [docs/UIUX-AUDIT.md](docs/UIUX-AUDIT.md) |

## Disclaimer & License

Hushare is not affiliated with, sponsored by, or endorsed by any of the 1,752 demo stocks or ETFs, their underlying companies, or issuers such as bStocks, xStocks, or Ondo. All brand names and logos belong to their respective trademark owners (see [docs/ATTRIBUTION.md](docs/ATTRIBUTION.md)). Licensed under the MIT License.
