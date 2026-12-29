import { TOPICS } from "@/components/questions";
import { CODE } from "@/components/site";
import testnet from "../../../../packages/contracts/deployments/97.json";
import { Address, Out, Table, To, type DocPage } from "./parts";

const tx = (hash: string) => (
  <Out href={`https://testnet.bscscan.com/tx/${hash}`}>
    <code>{hash.slice(0, 10)}…</code>
  </Out>
);

export const REFERENCE: DocPage[] = [
  {
    slug: "testnet",
    name: "Proof on testnet",
    lead: "Real transactions on BSC testnet, made with the app itself and Zama's real network. Open them and see what a stranger sees.",
    sections: [
      [
        "Active deployment (28 December 2026)",
        <>
          <p>
            Deployed with all 1,752 mock stocks across 438 shelves of four. All three Hushare contracts are verified as{" "}
            <code>exact_match</code> on Sourcify API v2 (29 December 2026, creation + runtime bytecode).
          </p>
          <Table
            head={["Contract", "Address", "Sourcify v2"]}
            rows={[
              [
                "HushareGift",
                <Address key="a" value={testnet.gift} />,
                <Out key="s" href={`https://repo.sourcify.dev/97/${testnet.gift}`}>exact_match (64279270)</Out>,
              ],
              [
                "MockShelves",
                <Address key="a" value={testnet.shelves} />,
                <Out key="s" href={`https://repo.sourcify.dev/97/${testnet.shelves}`}>exact_match (64279273)</Out>,
              ],
              [
                "HandleRegistry",
                <Address key="a" value={testnet.registry} />,
                <Out key="s" href={`https://repo.sourcify.dev/97/${testnet.registry}`}>exact_match (64279256)</Out>,
              ],
              ["cUSDCMock (Zama proxy)", <Address key="a" value={testnet.cusdc} />, "External Zama contract"],
              ["USDCMock (Zama)", <Address key="a" value={testnet.usdc} />, "External Zama contract"],
            ]}
          />
          <Table
            head={["Step (active deployment)", "Transaction", "Gas"]}
            rows={[
              ["First gift on shelf 0 (deploys 4 MockStock clones)", tx("0x84951a8d32f9448d0e482ad32911d1ddb23bb745294d8738c2ce613e557a5cd9"), "2,214,975"],
              ["Gift 2: wrapped by link (existing shelf)", tx("0x9f588a3c95470544b61aefad29ae3eeda23fa511f8c05cf3c84e86b37b7de709"), "741,914"],
              ["Gift 2: chip in $50", tx("0x866558aa7c9a7e6ac2c041de7ea693b7e4640ff8598a2593e9bc298d7c548ad5"), "1,135,907"],
              ["Gift 2: chip in $30", tx("0xadf607587943fde8a5cf3fe5746c2d2125aa6ddfa36e18d4a815f8daadd7bf3e"), "1,118,803"],
              ["Gift 2: opened (0.579878 mNVDA worth $80)", tx("0x90f276dd248eabf12ba7366bff60e053fb243b397586cff4a8af776e8f8ca400"), "2,465,411"],
            ]}
          />
        </>,
      ],
      [
        "A gift that was opened (27 December v2)",
        <>
          <p>
            Historical run on the earlier 4-stock v2 contract (<code>0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6</code>). Ani,
            Budi and Citra chip in for the owner of a handle. The gift holds mNVDA.
          </p>
          <Table
            head={["Step", "Transaction", "What the chain does not show"]}
            rows={[
              ["Wrapped", tx("0xd1c8df6a3a101f99ad1335791d695734c8a20c59880e96885f8590e1cc1d1b51"), "The stock, the card and the handle"],
              ["Ani puts in $50", tx("0x694494d71ebdc62d4f2cd04a088f6bbeef60d38188b9904c9649c60af123e0e5"), "The amount"],
              ["Budi puts in $30", tx("0x537eb9b8d79981b6aa8017ed2fa9a487940ddca5e7145618715fa40a13d992f4"), "The amount"],
              ["Citra puts in $20", tx("0xf3910a94114a353d9c88882f557d8aaae69905ea0aeb6b0c7129e2d256085d10"), "The amount"],
              ["Opened", tx("0x208aed991f8ac32fbe0a43c7d5bda517409f07c7b827c3e4d50e599093575238"), "That 0.5 mNVDA was inside"],
            ]}
          />
        </>,
      ],
      [
        "A gift that was cancelled (27 December v2)",
        <>
          <p>
            Historical run on the earlier 4-stock v2 contract (<code>0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6</code>).
          </p>
          <Table
            head={["Step", "Transaction"]}
            rows={[
              ["Wrapped, opens by link", tx("0x4e2526d20293b14226e09051bde4584f62afb81b11ebe78fadd913fba8cd6d7c")],
              ["Ani puts in $25", tx("0x16c657dc20536dddce5721d594fcdd589bc58c257a4cd12e77746c43c85aef1d")],
              ["Budi puts in $12.34", tx("0x07e7c796ad8f59997e802ec774124dca549c8c5d5a087db96c701c9e7e7d8aa5")],
              ["Cancelled", tx("0x478efc6fc181bbfd96d4e9f5a8a88ef088307258718fc4f479c3b494fce59f73")],
              ["Both got their money back", tx("0xcd73cb6839edddde1d4045ab8118cfef10f312546d77a98011201b3a440176f2")],
            ]}
          />
        </>,
      ],
      [
        "A gift that ran out of time (27 December v2)",
        <>
          <p>
            Historical run on the earlier 4-stock v2 contract (<code>0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6</code>).
          </p>
          <Table
            head={["Step", "Transaction"]}
            rows={[
              ["Wrapped for 15 minutes", tx("0x5027da555dd0e2de5ed05e3c782bd1023f411ec2c150c2c709d9d2777c64be2e")],
              ["Ani puts in $10", tx("0x24b8976fabbb360459232b0dd2598f9b031086ebddaeb1fca42f571789bbfa24")],
              ["Citra puts in $5.55", tx("0xa656e4f0e3fe52dad37d17cbb60a7f74a83ef31f77a2ac9252bb676c7278e224")],
              ["Refunded without anyone asking", tx("0xeef961e9244398270645e31460f436843f15474192bb1218cdde3587a5ad1a5a")],
            ]}
          />
          <p>Afterwards, the balances of the givers were back at $500.</p>
        </>,
      ],
      [
        "What is not done yet",
        <ul>
          <li>An audit by an outside firm that knows FHE.</li>
          <li>Real tokenized stocks and real price feeds. That needs an issuer, and a legal review of giving securities.</li>
          <li>A gift with several stocks in it.</li>
          <li>A handle that is tied to a verified person.</li>
        </ul>,
      ],
      [
        "More detail",
        <p>
          The gas of each step and what was checked afterwards are in{" "}
          <Out href={`${CODE}/blob/main/docs/TESTNET.md`}>TESTNET.md</Out>, in Indonesian. The addresses are on{" "}
          <To page="contracts">Contracts</To>.
        </p>,
      ],
    ],
  },
  {
    slug: "faq",
    name: "Questions and answers",
    lead: "Short answers to what people ask most.",
    sections: [
      ...TOPICS.map(({ title, items }): DocPage["sections"][number] => [
        title,
        items.map(([question, answer]) => (
          <div key={question}>
            <h3>{question}</h3>
            <p>{answer}</p>
          </div>
        )),
      ]),
      [
        "When something goes wrong",
        (
          [
            ["It has been working for a minute. Is it stuck?", "Probably not. Encrypting, confirming and reading the result back takes about 45 seconds for one contribution. Keep the page open."],
            ["It says the daily limit was reached.", "Too many people on your network used the demo today. Try again tomorrow, or use another network."],
            ["The demo is low on test gas.", "Our sponsor wallet needs a refill. Existing gifts can still be opened and refunded."],
            ["My gift is not on my home screen.", "Use the browser that holds your handle, and check that the sender typed your handle exactly. A gift also needs at least one contribution."],
            ["The login does not answer.", "An ad blocker or your network may block it. Everything else works without it."],
          ] as const
        ).map(([question, answer]) => (
          <div key={question}>
            <h3>{question}</h3>
            <p>{answer}</p>
          </div>
        )),
      ],
    ],
  },
];
