import Link from "next/link";
import { DEMO_DOLLARS, GIFT_CAP } from "@/lib/config";
import { priceOf, STOCKS } from "@hushare/shared/stocks";
import { Flow, Note, Out, Table, To, type DocPage } from "./parts";

export const START: DocPage[] = [
  {
    slug: "",
    name: "What is Hushare?",
    lead: "Hushare lets friends chip in for one stock gift. Nobody sees who gave how much, or which stock is inside, until the gift is opened.",
    sections: [
      [
        "The idea",
        <>
          <p>
            Giving a stock is a nice present, but on a blockchain everyone can look inside the box. They can see who paid, how
            much, and what was bought. Hushare keeps those parts encrypted, from the first contribution to the moment the
            recipient unwraps the gift.
          </p>
          <Flow
            items={[
              ["Wrap", "Say who it is for, pick a stock and write a card."],
              ["Chip in", "Friends add money through one link."],
              ["Unwrap", "The recipient opens it and gets the stock."],
            ]}
          />
          <p>
            If nobody opens the gift in time, everyone gets back exactly what they put in. Read more in{" "}
            <To page="refunds">Refunds and cancelling</To>.
          </p>
        </>,
      ],
      [
        "What makes it different",
        <ul>
          <li>
            <b>Amounts stay private.</b> Your amount is encrypted in your browser. The contract adds up everyone&apos;s part
            without ever seeing a number.
          </li>
          <li>
            <b>The surprise stays a surprise.</b> The stock is encrypted too. Even the transaction that opens the gift does not
            show which one it was.
          </li>
          <li>
            <b>Gifts can be locked to one person.</b> A gift to an @handle opens only for the owner of that handle. Not even the
            person who made it can take it.
          </li>
          <li>
            <b>No wallet to set up.</b> Hushare makes an account for you and pays the test gas.
          </li>
        </ul>,
      ],
      [
        "What runs today",
        <>
          <p>
            Hushare runs on BSC testnet, chain 97. It is a demo, so nothing in it has real value. New accounts get $
            {DEMO_DOLLARS} of demo dollars to play with.
          </p>
          <p>
            There are {STOCKS.length.toLocaleString("en-US")} mock stocks and funds, one for each that bStocks, xStocks and Ondo
            had on BNB Chain on 28 December 2026. A few of them:
          </p>
          <Table
            head={["Mock stock", "Company", "Demo price"]}
            rows={STOCKS.slice(0, 8).map((stock) => [stock.symbol, stock.company, priceOf(stock)])}
          />
          <Note title="Not real shares">
            The stocks and dollars are mock tokens. The contracts have been reviewed by the team that wrote them, not by an
            outside auditor. Do not send real money to any address you find here.
          </Note>
        </>,
      ],
      [
        "Where to go next",
        <ul>
          <li>
            New here? Make <To page="quick-start">your first gift</To> in a few minutes.
          </li>
          <li>
            Wondering what is really hidden? Read <To page="privacy">Who can see what</To>.
          </li>
          <li>
            Building something? Start with <To page="contracts">Contracts</To> or <To page="integrate">Build on Hushare</To>.
          </li>
        </ul>,
      ],
    ],
  },
  {
    slug: "quick-start",
    name: "Your first gift",
    lead: "Wrap a gift, add your part and open it yourself. You need a browser, and nothing else.",
    sections: [
      [
        "1. Open the app",
        <>
          <p>
            Go to <Link href="/app">the app</Link>. After a short tour, tap <b>Try it without logging in</b>. If the site offers
            Google or email login, you can use that instead, and your account will follow you to other devices.
          </p>
          <p>
            Your ${DEMO_DOLLARS} of demo dollars arrives by itself, the first time you wrap a gift or chip in.
          </p>
        </>,
      ],
      [
        "2. Wrap it",
        <ol>
          <li>
            Tap the round <b>+</b> button.
          </li>
          <li>
            Type a name, for example <b>Maya</b>. A plain name gives you a gift link that you pass on yourself, so you can test
            both sides alone.
          </li>
          <li>Pick a stock and write a short card.</li>
          <li>
            Put in $25, or tap <b>Skip for now</b>.
          </li>
          <li>
            Check it and tap <b>Wrap it</b>. The app shows what it is doing. Encrypting and confirming can take up to a minute.
          </li>
        </ol>,
      ],
      [
        "3. Let a friend chip in",
        <p>
          Tap <b>Copy link for friends</b> and send it to someone, or open it in another browser. They type an amount and tap{" "}
          <b>Add to the gift</b>. You will see that one more person chipped in, never how much they gave.
        </p>,
      ],
      [
        "4. Open it",
        <>
          <p>
            Go to <b>Gifts</b>, choose your gift, and tap <b>Copy the gift link</b>. Open that link in a private window, as Maya
            would, and tap <b>Unwrap</b>.
          </p>
          <Note title="Two links, two jobs" tone="sky">
            The friends link only lets people add money. The gift link is the key to the gift: whoever holds it can open it. Send
            it to the recipient only.
          </Note>
        </>,
      ],
      [
        "5. See what the public sees",
        <p>
          Tap <b>See what the public sees</b>. This page puts the values stored on the chain beside what your own account can
          read. A stranger who opens the same page only gets long codes.
        </p>,
      ],
      [
        "Try a refund",
        <p>
          Wrap another gift, and choose <b>15 minutes</b> under Open within. Add some money and leave it alone. After the
          deadline the money goes back to everyone who chipped in.
        </p>,
      ],
    ],
  },
  {
    slug: "words",
    name: "Words we use",
    lead: "A short list of the words in these docs and in the app.",
    sections: [
      [
        "In the app",
        <Table
          head={["Word", "What it means"]}
          rows={[
            ["Gift", "One pot of money that turns into one stock when it is opened."],
            ["Creator", "The person who wrapped the gift. They pick the stock, the card and the deadline."],
            ["Giver", "Anyone who chipped in, the creator included."],
            ["Recipient", "The person who opens the gift and receives what is inside."],
            ["Handle", "A public name such as @maya that can receive gifts."],
            ["Friends link", "Lets people chip in. It cannot open the gift."],
            ["Gift link", "The key to a gift that was made for a plain name. Whoever holds it can open the gift."],
            ["Recovery code", "Your whole account as text. It brings the account to another browser."],
          ]}
        />,
      ],
      [
        "Under the hood",
        <Table
          head={["Word", "What it means"]}
          rows={[
            ["FHE", "Fully homomorphic encryption. It lets a contract calculate with encrypted numbers without decrypting them."],
            [
              "FHEVM",
              <>
                The system by <Out href="https://docs.zama.org">Zama</Out> that brings FHE to Solidity contracts.
              </>,
            ],
            ["Encrypted value", "A 32-byte code that points to an encrypted number. The chain shows the code, never the number."],
            ["ERC-7984", "A token standard with encrypted balances and amounts."],
            ["cUSDCMock", "Zama's encrypted mock dollar on testnet. This is the demo dollar in the app."],
            ["Claim key", "A one-time key that opens one gift."],
            ["Sponsor", "The server wallet that pays gas for opening, refunds, handles and new accounts."],
            ["HCU", "The unit in which Zama measures the cost of encrypted maths."],
          ]}
        />,
      ],
      [
        "Numbers to remember",
        <Table
          head={["Limit", "Value"]}
          rows={[
            ["Most one person can put in a gift", `$${GIFT_CAP.toLocaleString("en-US")}`],
            ["Demo dollars for a new account", `$${DEMO_DOLLARS}`],
            ["Stocks to choose from", STOCKS.length.toLocaleString("en-US")],
            ["Longest note on a card", "500 characters"],
            ["Deadlines in the app", "15 minutes, 1 day, 3 days, 1 week or 4 weeks"],
            ["Deadlines the contract accepts", "10 minutes to 30 days"],
            ["Handle", "3 to 20 letters, numbers or underscores"],
          ]}
        />,
      ],
    ],
  },
];
