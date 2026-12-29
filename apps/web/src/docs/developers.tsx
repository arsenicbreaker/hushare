import { CODE } from "@/components/site";
import testnet from "../../../../packages/contracts/deployments/97.json";
import { Address, Code, Note, Out, Table, To, type DocPage } from "./parts";

const SETUP = `import { createPublicClient, createWalletClient, encodeAbiParameters, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";

export const GIFT = "${testnet.gift}";
export const CUSDC = "${testnet.cusdc}";

export const giftAbi = parseAbi([
  "struct Gift { address creator; uint64 deadline; uint8 status; uint24 givers; address claimKey; uint8 ephemeralPrefix; uint16 shelf; bytes32 ephemeralX; bytes32 pick; bytes32 total; bytes card; }",
  "function giftCount() view returns (uint256)",
  "function gifts(uint256 id) view returns (Gift)",
  "function paidBy(uint256 id, address giver) view returns (bytes32)",
  "function claim(uint256 id, address to, bytes signature)",
  "function cancel(uint256 id)",
  "function refund(uint256 id, address giver)",
]);

const transport = http("https://bsc-testnet-rpc.publicnode.com");
// A key for testing only. Never use one that holds real money.
export const account = privateKeyToAccount(process.env.TEST_KEY as \`0x\${string}\`);
export const publicClient = createPublicClient({ chain: bscTestnet, transport });
export const wallet = createWalletClient({ account, chain: bscTestnet, transport });`;

const READ = `const gift = await publicClient.readContract({
  address: GIFT,
  abi: giftAbi,
  functionName: "gifts",
  args: [1n],
});

const status = ["None", "Open", "Claimed", "Cancelled"][gift.status];
console.log(status, gift.givers, new Date(Number(gift.deadline) * 1000));
console.log(gift.total); // A 32-byte code. The number behind it stays secret.`;

const ENCRYPT = `import { memoryStorage, ZamaSDK } from "@zama-fhe/sdk";
import { bscTestnet as zamaTestnet } from "@zama-fhe/sdk/chains";
import { node } from "@zama-fhe/sdk/node"; // In a browser: web from "@zama-fhe/sdk/web"
import { createConfig } from "@zama-fhe/sdk/viem";

const sdk = new ZamaSDK(
  createConfig({
    chains: [{ ...zamaTestnet, network: "https://bsc-testnet-rpc.publicnode.com" }],
    publicClient,
    walletClient: wallet,
    relayers: { [zamaTestnet.id]: node() },
    storage: memoryStorage,
  }),
);

// $25, with 6 decimals. Encrypt for the token, because the token checks the proof.
const { encryptedValues, inputProof } = await sdk.encrypt({
  values: [{ type: "euint64", value: 25_000_000n }],
  contractAddress: CUSDC,
  userAddress: account.address,
});`;

const GIVE = `await wallet.writeContract({
  address: CUSDC,
  abi: parseAbi([
    "function confidentialTransferAndCall(address to, bytes32 encryptedAmount, bytes inputProof, bytes data) returns (bytes32)",
  ]),
  functionName: "confidentialTransferAndCall",
  args: [GIFT, encryptedValues[0], inputProof, encodeAbiParameters([{ type: "uint256" }], [giftId])],
});`;

const DECRYPT = `const code = await publicClient.readContract({
  address: GIFT,
  abi: giftAbi,
  functionName: "paidBy",
  args: [giftId, account.address],
});

const values = await sdk.decryption.decryptValues([{ encryptedValue: code, contractAddress: GIFT }]);
console.log(values[code]); // 25000000n`;

const OPEN = `import { keccak256 } from "viem";

// giftKey is the value after #k= in a gift link.
const digest = keccak256(
  encodeAbiParameters(
    [{ type: "uint256" }, { type: "address" }, { type: "uint256" }, { type: "address" }],
    [97n, GIFT, giftId, recipient],
  ),
);
const signature = await privateKeyToAccount(giftKey).signMessage({ message: { raw: digest } });

// Any wallet can send this. The signature fixes who receives the gift.
await wallet.writeContract({ address: GIFT, abi: giftAbi, functionName: "claim", args: [giftId, recipient, signature] });`;

const REFUND = `await wallet.writeContract({ address: GIFT, abi: giftAbi, functionName: "refund", args: [giftId, giver] });`;

export const DEVELOPERS: DocPage[] = [
  {
    slug: "contracts",
    name: "Contracts",
    lead: "Three contracts make up Hushare: HushareGift holds the money and the rules, MockShelves lists every stock, and HandleRegistry maps handles to keys.",
    sections: [
      [
        "Addresses",
        <>
          <p>BSC testnet, chain 97. The source of our own contracts matches exactly on Sourcify.</p>
          <Table
            head={["Contract", "Address"]}
            rows={[
              ["HushareGift", <Address key="a" value={testnet.gift} />],
              ["HandleRegistry", <Address key="a" value={testnet.registry} />],
              ["cUSDCMock, by Zama", <Address key="a" value={testnet.cusdc} />],
              ["USDCMock, by Zama", <Address key="a" value={testnet.usdc} />],
              ["MockShelves, all stocks", <Address key="a" value={testnet.shelves} />],
            ]}
          />
          <p>
            Read the source on Sourcify (all three verified as <code>exact_match</code> via Sourcify API v2):{" "}
            <Out href={`https://repo.sourcify.dev/97/${testnet.gift}`}>HushareGift</Out>,{" "}
            <Out href={`https://repo.sourcify.dev/97/${testnet.shelves}`}>MockShelves</Out> and{" "}
            <Out href={`https://repo.sourcify.dev/97/${testnet.registry}`}>HandleRegistry</Out>, or{" "}
            <Out href={`${CODE}/tree/main/packages/contracts/src`}>on GitHub</Out>.
          </p>
        </>,
      ],
      [
        "HushareGift: functions",
        <Table
          head={["Function", "Who can call it", "What it does"]}
          rows={[
            [
              <code key="a">create(claimKey, deadline, ephemeralPrefix, ephemeralX, card, shelf, pick, inputProof)</code>,
              "Anyone, unless paused",
              "Makes a gift and returns its number. The shelf is public. The pick is the encrypted place on it, 0 to 3, and anything else counts as 0. The first gift from a shelf also creates its four tokens.",
            ],
            [<code key="a">claim(id, to, signature)</code>, "Anyone with a valid signature of the gift key", "Opens the gift and pays out to the address in the signature."],
            [<code key="a">cancel(id)</code>, "The creator, while it is open", "Closes the gift. Refunds can start."],
            [<code key="a">refund(id, giver)</code>, "Anyone, once refundable", "Sends one giver their exact dollars."],
            [<code key="a">refundMany(id, max)</code>, "Anyone, once refundable", "Goes through the next givers in order. Use 5 at a time to stay within Zama's limit."],
          ]}
        />,
      ],
      [
        "HushareGift: chipping in",
        <p>
          There is no function to deposit. Call <code>confidentialTransferAndCall</code> on cUSDCMock with the gift contract as the
          receiver and the ABI-encoded gift number as the data. The token then calls{" "}
          <code>onConfidentialTransferReceived</code> on the gift contract. A plain transfer without that number is credited to
          nobody.
        </p>,
      ],
      [
        "HushareGift: reading",
        <Table
          head={["Function", "Returns"]}
          rows={[
            [<code key="a">gifts(id)</code>, "One gift, with encrypted values as codes"],
            [<code key="a">giftsFrom(first, count)</code>, "A page of gifts"],
            [<code key="a">giftCount()</code>, "The number of the newest gift"],
            [<code key="a">paidBy(id, giver)</code>, "The encrypted part of one giver"],
            [<code key="a">refundsLeft(id)</code>, "How many givers refundMany still has to look at"],
            [<code key="a">shelfOf(shelf)</code>, "The four stock tokens of a shelf and their prices with 6 decimals"],
            [<code key="a">shelves()</code>, "The contract with all stocks. Its balancesOf(account) finds every stock of one account"],
            [<code key="a">claimDigest(id, to)</code>, "The hash that the gift key has to sign"],
          ]}
        />,
      ],
      [
        "HushareGift: owner",
        <Table
          head={["Function", "Limit"]}
          rows={[
            [<code key="a">pause()</code>, "Stops new gifts and contributions only"],
            [<code key="a">unpause()</code>, ""],
            [<code key="a">collectProceeds(to)</code>, "Dollars of opened gifts, after at least 10 more were opened"],
            [<code key="a">withdrawStock(stock, to)</code>, "Only while paused, and only when none or at least 10 gifts were opened since the last time"],
            [<code key="a">transferOwnership(to)</code>, "The new owner has to accept. The role cannot be given up"],
          ]}
        />,
      ],
      [
        "Constants",
        <Table
          head={["Name", "Value"]}
          rows={[
            [<code key="a">CAP</code>, "10,000 dollars per giver and gift"],
            [<code key="a">MAX_CARD</code>, "2,600 bytes"],
            [<code key="a">MIN_DURATION</code>, "10 minutes"],
            [<code key="a">MAX_DURATION</code>, "30 days"],
            [<code key="a">MIN_BATCH</code>, "10 opened gifts"],
            [<code key="a">SHELF_SIZE</code>, "4 stocks"],
            [<code key="a">maxPriceAge</code>, "1 hour"],
            [<code key="a">FEED_STOPPED_AFTER</code>, "7 days"],
          ]}
        />,
      ],
      [
        "Events",
        <>
          <p>No event ever carries an amount or a stock.</p>
          <Table
            head={["Event", "Fields"]}
            rows={[
              ["GiftCreated", "id, creator, claimKey, deadline"],
              ["GiftContributed", "id, giver"],
              ["GiftClaimed", "id, to"],
              ["GiftCancelled", "id"],
              ["GiftRefunded", "id, giver"],
              ["ProceedsCollected", "to"],
              ["StockWithdrawn", "stock, to"],
            ]}
          />
        </>,
      ],
      [
        "Errors",
        <Table
          head={["Error", "When"]}
          rows={[
            ["GiftNotOpen", "It was opened or cancelled, its deadline passed, or it does not exist"],
            ["GiftEmpty", "Nobody has chipped in yet"],
            ["InvalidSignature", "The signature is not from the gift key, or is for another recipient"],
            ["InvalidDeadline", "Less than 10 minutes or more than 30 days from now"],
            ["InvalidClaimKey, InvalidEphemeral, CardTooLong", "Something is wrong with the input of create"],
            ["InvalidShelf", "The shelf number does not exist"],
            ["InvalidRecipient", "The zero address, or the gift contract itself"],
            ["NotCreator", "Someone else tried to cancel"],
            ["NotRefundable", "The gift is still open, or was opened"],
            ["NothingToRefund", "This giver has nothing in it, or already got it back"],
            ["PriceUnavailable", "A price is too old or makes no sense. Try again later"],
            ["EnforcedPause", "New gifts and contributions are paused"],
          ]}
        />,
      ],
      [
        "HandleRegistry",
        <>
          <Table
            head={["Function", "What it does"]}
            rows={[
              [<code key="a">commit(commitment)</code>, "First step. Hides which handle is about to be registered"],
              [<code key="a">register(handleHash, x, y, salt, signature)</code>, "Second step, 10 seconds to one hour later. The handle's own key signs"],
              [<code key="a">rotate(handleHash, x, y, signature, newSignature)</code>, "Changes the key. The old and the new key both sign"],
              [<code key="a">keyOf(handleHash)</code>, "The public key, or zeros when nobody has the handle"],
              [<code key="a">rotations(handleHash)</code>, "How often the key was changed"],
            ]}
          />
          <p>
            <code>handleHash</code> is the keccak256 hash of the handle in lower case, without the @.
          </p>
        </>,
      ],
    ],
  },
  {
    slug: "integrate",
    name: "Build on Hushare",
    lead: "Read gifts, chip in, open and refund from your own code. Everything the app does with a gift goes through the public contracts.",
    sections: [
      [
        "Set up",
        <>
          <p>
            These examples use TypeScript with <Out href="https://viem.sh">viem</Out> and Zama&apos;s SDK. Your account needs some
            tBNB from the <Out href="https://www.bnbchain.org/en/testnet-faucet">BNB Chain faucet</Out>.
          </p>
          <Code name="Terminal">npm install viem @zama-fhe/sdk</Code>
          <Code name="setup.ts">{SETUP}</Code>
        </>,
      ],
      [
        "Read a gift",
        <>
          <Code name="read.ts">{READ}</Code>
          <p>
            To find new gifts, watch <code>GiftCreated</code>, or read pages with <code>giftsFrom</code>.
          </p>
        </>,
      ],
      [
        "Get demo dollars",
        <p>
          Anyone can mint USDCMock. Call <code>mint(you, amount)</code> on it, then <code>approve(cUSDCMock, amount)</code>, and
          then <code>wrap(you, amount)</code> on cUSDCMock. The amount you wrap is public. All three use 6 decimals.
        </p>,
      ],
      [
        "Encrypt an amount",
        <Code name="encrypt.ts">{ENCRYPT}</Code>,
      ],
      [
        "Chip in",
        <>
          <Code name="give.ts">{GIVE}</Code>
          <Note title="A successful transaction is not proof">
            If you send more than you have, the transfer moves zero and still succeeds. If you go over the $10,000 limit, the money
            comes back. Always read your part afterwards.
          </Note>
        </>,
      ],
      [
        "Read your own part",
        <>
          <Code name="mine.ts">{DECRYPT}</Code>
          <p>
            Zama&apos;s network needs a few seconds before it can decrypt a new value. If it refuses at first, wait a little and try
            again. The app keeps trying for about a minute.
          </p>
        </>,
      ],
      [
        "Open a gift",
        <>
          <Code name="open.ts">{OPEN}</Code>
          <p>
            To see what was inside, take the five <code>ConfidentialTransfer</code> events from the receipt and decrypt their
            amounts as the recipient. If the emergency fallback (<code>_anyFeedStopped</code>, after more than 7 days without a
            price update) is active, only one <code>ConfidentialTransfer</code> event (in cUSDC) is emitted.
          </p>
        </>,
      ],
      [
        "Refund a giver",
        <>
          <p>This works for any gift that was cancelled or has expired. Anyone can pay the gas.</p>
          <Code name="refund.ts">{REFUND}</Code>
        </>,
      ],
      [
        "Make a gift",
        <p>
          Creating a gift also needs a gift key, an encrypted card and an encrypted stock pick. Do not write that part yourself:
          use <Out href={`${CODE}/blob/main/packages/shared/src/keys.ts`}>keys.ts</Out> for the keys and the card, and follow{" "}
          <code>createGift</code> in <Out href={`${CODE}/blob/main/apps/web/src/lib/actions.ts`}>actions.ts</Out>. The ideas behind
          it are on <To page="gift-keys">Gift keys</To>.
        </p>,
      ],
    ],
  },
  {
    slug: "api",
    name: "Server API",
    lead: "Small endpoints that pay gas for people. The app uses them, and they never receive an amount, a stock or a gift key.",
    sections: [
      [
        "Rules for every request",
        <ul>
          <li>Bodies are JSON, with at most 16,000 characters.</li>
          <li>There is no session. A signature proves what matters, and the contract checks it.</li>
          <li>Every transaction is simulated first. One that would fail is not sent.</li>
          <li>
            Errors look like <code>{'{ "error": "..." }'}</code>, with a text you can show to people.
          </li>
        </ul>,
      ],
      [
        "Endpoints",
        <Table
          head={["Endpoint", "Body", "Answer"]}
          rows={[
            [<code key="a">POST /api/faucet</code>, "address", "ok, after a little tBNB and $500 of encrypted demo dollars. Once per address"],
            [<code key="a">POST /api/handle</code>, "handle, x, y, signature. Add newSignature to change the key", "hash"],
            [<code key="a">POST /api/claim</code>, "id, to, signature", "hash. Asking again for the same recipient gives the first one"],
            [<code key="a">POST /api/refund</code>, "id, and giver for one person", "ok. The other givers follow by themselves"],
            [<code key="a">GET /api/health</code>, "", "ok, and whether the database, the chain, the prices and the gas wallet work. 503 when one does not"],
          ]}
        />,
      ],
      [
        "Example",
        <Code name="Open a gift, with the gas paid by the server">{`curl -X POST https://hushare.web.id/api/claim \\
  -H "content-type: application/json" \\
  -d '{ "id": "12", "to": "0xRecipient", "signature": "0x..." }'`}</Code>,
      ],
      [
        "Daily limits",
        <>
          <Table
            head={["What", "Per network address", "Everyone together"]}
            rows={[
              ["New accounts", "5", "300"],
              ["Handles", "5", "300"],
              ["Opening gifts", "20", "300"],
              ["Refunds", "20", "300"],
            ]}
          />
          <p>
            A failed request does not count, unless a transaction already cost gas. On top of that, one network address can send 60
            requests a minute. When a limit is reached, the contract still accepts a claim or a refund from any wallet
            that pays its own gas. New accounts stop when the sponsor wallet runs low, so that existing gifts can still be opened.
          </p>
        </>,
      ],
      [
        "Status codes",
        <Table
          head={["Code", "Meaning"]}
          rows={[
            ["400", "The input is not valid"],
            ["409", "The contract refused, for example because the gift is no longer open or the handle is taken"],
            ["413", "The body is too large"],
            ["429", "A daily limit was reached, or too many requests came in one minute"],
            ["500", "Something went wrong on our side"],
            ["503", "The server cannot pay gas right now"],
          ]}
        />,
      ],
      [
        "The refund round",
        <p>
          A server that keeps running looks for expired gifts every minute. On Vercel, a daily schedule calls{" "}
          <code>GET /api/cron/refunds</code> with the <code>CRON_SECRET</code> in the authorization header.
        </p>,
      ],
    ],
  },
  {
    slug: "run",
    name: "Run it yourself",
    lead: "Start Hushare on your own computer with a local chain, or put it on your own server.",
    sections: [
      [
        "What you need",
        <p>
          Node 22 or newer, and <Out href="https://getfoundry.sh">Foundry</Out>. On Windows, use Git Bash.
        </p>,
      ],
      [
        "Run it locally",
        <>
          <Code name="Terminal 1">{`git clone ${CODE}
cd hushare
npm install
npm run chain:local`}</Code>
          <p>
            This starts a local chain with Zama&apos;s test stack and the contracts, and writes{" "}
            <code>apps/web/.env.local</code>. Keep it running.
          </p>
          <Code name="Terminal 2">npm run build && npm start</Code>
          <p>
            Open <code>http://localhost:3000</code>. The local stack does not really encrypt, so use it for development only.
          </p>
        </>,
      ],
      [
        "Tests",
        <Table
          head={["Command", "What it checks"]}
          rows={[
            [<code key="a">npm test</code>, "The contracts, then the gift keys and cards"],
            [<code key="a">npm run typecheck</code>, "Types in the app and the shared package"],
            [<code key="a">npm run test:e2e</code>, "Whole flows in Chrome, on phone and desktop sizes. Needs the local chain and a build"],
          ]}
        />,
      ],
      [
        "Where things are",
        <Code name="Folders">{`apps/web/src/app/                 pages and API
apps/web/src/lib/                 account, encryption, chain actions
apps/web/src/server/              database, sponsor wallet, limits
apps/web/src/docs/                these docs
packages/contracts/src/           contracts
packages/contracts/deployments/   addresses per chain
packages/shared/src/              ABIs, gift keys, cards, stock list`}</Code>,
      ],
      [
        "Settings",
        <>
          <p>
            Put these in <code>apps/web/.env.production.local</code> before you build. Names that start with{" "}
            <code>NEXT_PUBLIC_</code> are written into the site during the build.
          </p>
          <Table
            head={["Name", "What it is for"]}
            rows={[
              [<code key="a">NEXT_PUBLIC_CHAIN_ID</code>, "97 for BSC testnet, 31337 for the local chain"],
              [<code key="a">NEXT_PUBLIC_RPC_URL</code>, "A public BSC testnet node"],
              [<code key="a">RPC_URL</code>, "Optional. A private node, for the server only"],
              [<code key="a">NEXT_PUBLIC_PRIVY_APP_ID</code>, "Optional. Turns on Google and email login"],
              [<code key="a">SPONSOR_PRIVATE_KEY</code>, "Secret. A test wallet that pays gas"],
              [<code key="a">DATABASE_URL</code>, "Secret. Postgres, required on Vercel. Without it, a database inside the app is used"],
              [<code key="a">DAILY_LIMIT_PER_IP</code>, "5 by default. Opening and refunds allow four times as many"],
              [<code key="a">DAILY_LIMIT_TOTAL</code>, "300 by default, for each kind of request. Raise it only with enough gas in the sponsor wallet"],
              [<code key="a">DATA_DIR</code>, "Optional. Where the built-in database lives when there is no Postgres"],
              [<code key="a">CLIENT_IP_HEADER</code>, "Set it to cf-connecting-ip behind Cloudflare"],
              [<code key="a">CRON_SECRET</code>, "Secret. Protects the daily refund round on Vercel"],
            ]}
          />
        </>,
      ],
      [
        "Put it on a server",
        <>
          <Code name="Terminal">{`npm ci
npm run build
npm start`}</Code>
          <p>
            Keep more than 0.02 tBNB in the sponsor wallet. Below that, the app takes no new accounts. If you use Privy, add the
            address of your site to its allowed origins.
          </p>
          <p>
            Point an uptime monitor at <code>/api/health</code>. It answers 503 when the database, the chain, the prices or the
            gas wallet stops working.
          </p>
        </>,
      ],
      [
        "Deploy your own contracts",
        <>
          <p>
            Copy <code>packages/contracts/.env.example</code> to <code>.env</code>, add the key of a test wallet that holds a
            little tBNB, and run:
          </p>
          <Code name="Terminal">npm run deploy:testnet</Code>
          <p>
            It writes the addresses to <code>packages/contracts/deployments/97.json</code>, which the app reads during the build.
          </p>
        </>,
      ],
    ],
  },
];
