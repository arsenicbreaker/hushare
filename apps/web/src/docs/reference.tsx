import { TOPICS } from "@/components/questions";
import { CODE } from "@/components/site";
import { Out, Table, To, type DocPage } from "./parts";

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
        "A gift that was opened",
        <>
          <p>Ani, Budi and Citra chip in for the owner of a handle. The gift holds mNVDA.</p>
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
        "A gift that was cancelled",
        <Table
          head={["Step", "Transaction"]}
          rows={[
            ["Wrapped, opens by link", tx("0x4e2526d20293b14226e09051bde4584f62afb81b11ebe78fadd913fba8cd6d7c")],
            ["Ani puts in $25", tx("0x16c657dc20536dddce5721d594fcdd589bc58c257a4cd12e77746c43c85aef1d")],
            ["Budi puts in $12.34", tx("0x07e7c796ad8f59997e802ec774124dca549c8c5d5a087db96c701c9e7e7d8aa5")],
            ["Cancelled", tx("0x478efc6fc181bbfd96d4e9f5a8a88ef088307258718fc4f479c3b494fce59f73")],
            ["Both got their money back", tx("0xcd73cb6839edddde1d4045ab8118cfef10f312546d77a98011201b3a440176f2")],
          ]}
        />,
      ],
      [
        "A gift that ran out of time",
        <>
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
