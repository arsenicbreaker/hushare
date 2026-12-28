import Link from "next/link";
import { DEMO_DOLLARS } from "@/lib/config";
import { Note, Table, To, type DocPage } from "./parts";

export const USING: DocPage[] = [
  {
    slug: "wrap",
    name: "Wrap a gift",
    lead: "Five short screens: who it is for, the stock, a card, your own part, and a last check.",
    sections: [
      [
        "Choose how it opens",
        <>
          <p>The first screen asks who the gift is for. What you type there decides who can open it.</p>
          <Table
            head={["You type", "Who can open it", "How they get it"]}
            rows={[
              ["@maya", "Only the owner of @maya", "It shows up on their home screen"],
              ["Maya", "Whoever holds the gift link", "You send them the link"],
            ]}
          />
          <p>
            Use an @handle when you can. It means friends do not have to trust you with their money. If nobody has registered the
            handle yet, the app says so, and you can use a plain name instead.
          </p>
          <Note title="Check the handle with the person">
            Handles go to whoever registers them first. @maya is not proven to be the Maya you know, so ask them for their exact
            handle.
          </Note>
        </>,
      ],
      [
        "Pick a stock and a card",
        <>
          <p>
            Search for a stock or scroll through the coins, then choose a card: Birthday, New Year, Wedding or Thank you. Your note can have up to
            500 characters.
          </p>
          <p>
            Both are encrypted in your browser. Others can see a group of four stocks that yours is one of. Friends who chip in do not see the stock or the card. You can keep it a secret
            from them, or tell them yourself.
          </p>
        </>,
      ],
      [
        "Add your part",
        <p>
          Put in any amount you have, or tap <b>Skip for now</b> and add it later through the friends link. A gift needs at least
          one contribution before it can be opened.
        </p>,
      ],
      [
        "Set the deadline",
        <p>
          On the last screen you choose how long the gift stays open: 15 minutes, 1 day, 3 days, 1 week or 4 weeks. The deadline
          cannot be moved afterwards. When it passes, the money goes back to the givers.
        </p>,
      ],
      [
        "Send the links",
        <>
          <p>
            Right after wrapping you get the <b>friends link</b>. For a gift to a plain name there is a second one, the{" "}
            <b>gift link</b>. Find it on the page of the gift, once somebody has chipped in.
          </p>
          <Note title="Treat the gift link like cash">
            Whoever holds it can open the gift. Send it to the recipient in private, and never post it in the group chat where
            friends are chipping in.
          </Note>
          <p>
            The gift link exists only in the browser that made the gift, and in recovery codes copied after that. If you lose
            it, cancel the gift or let it run out, and everyone gets their money back.
          </p>
        </>,
      ],
    ],
  },
  {
    slug: "chip-in",
    name: "Chip in",
    lead: "Open the friends link, type an amount, and add it to the gift. Only you can ever read that amount.",
    sections: [
      [
        "How to chip in",
        <ol>
          <li>Open the link your friend sent you. You can look at it without logging in.</li>
          <li>Read the line under the amount. It tells you who can open the gift.</li>
          <li>
            Type an amount and tap <b>Add to the gift</b>.
          </li>
          <li>
            Wait for <b>is in</b>. The app reads your part back from the chain, so what you see is what really arrived. This
            takes about 45 seconds on testnet.
          </li>
        </ol>,
      ],
      [
        "What the page tells you",
        <Table
          head={["Message", "What it means"]}
          rows={[
            ["Checked: only @maya can open this gift", "Your browser compared the gift with the public key of @maya. It matches."],
            [
              "Do you trust the person who sent you this link?",
              "This gift opens with a link, and its creator holds that link. They could open it themselves.",
            ],
            ["This gift is not locked to @maya", "The link and the gift do not belong together. You cannot chip in. Ask for the right link."],
            [
              "With fewer than three givers...",
              "In a small group, someone who learns the total can work out the amounts of the others.",
            ],
          ]}
        />,
      ],
      [
        "Limits",
        <ul>
          <li>One person can put at most $10,000 in a gift, in one go or spread over several.</li>
          <li>You can add more as long as the gift is open.</li>
          <li>If a contribution goes over the limit, the token sends it back to you by itself.</li>
        </ul>,
      ],
      [
        "Can I take it back?",
        <p>
          Not while the gift is open. You get your money back when the creator cancels, or when the deadline passes and nobody has
          opened it. See <To page="refunds">Refunds and cancelling</To>.
        </p>,
      ],
    ],
  },
  {
    slug: "open",
    name: "Open a gift",
    lead: "The recipient taps Unwrap, and the stock lands in their account. We pay the gas.",
    sections: [
      [
        "How to open it",
        <ul>
          <li>
            <b>Sent to your @handle:</b> it waits on your home screen in the browser that holds your handle. Tap <b>Open</b>, then{" "}
            <b>Unwrap</b>.
          </li>
          <li>
            <b>Sent as a link:</b> open the full link and tap <b>Unwrap</b>. You do not need a login or a wallet.
          </li>
        </ul>,
      ],
      [
        "What you get",
        <>
          <p>
            Everyone&apos;s money turns into the stock at the price of the moment you open the gift. If friends put in $100 and
            the stock costs $200, you get 0.5 shares.
          </p>
          <p>
            You see the number of shares and what they are worth. Nobody else does. You can find them later under{" "}
            <b>Wallet</b>.
          </p>
          <p>
            In rare cases a gift pays out dollars instead: when there is not enough of the stock left, when the amount is too
            small for the smallest part of a share, or when a price source has been silent for more than 7 days. You then get
            the full amount.
          </p>
        </>,
      ],
      [
        "What becomes public",
        <p>
          Your wallet address, because the chain has to know where the stock goes. The transaction sends all four stocks of the
          shelf and the dollars to you, and all but one of these transfers carry an encrypted zero. From outside they look the same.
        </p>,
      ],
      [
        "When it does not open",
        <Table
          head={["Message", "What to do"]}
          rows={[
            ["This gift needs its own key", "Part of the link is missing, or this browser does not hold the handle. Copy the whole link, or use the browser where you registered."],
            ["Nobody has chipped in yet", "The gift is empty. Come back after the first contribution."],
            ["This gift has already been opened", "If that was you, use the same browser as before to look inside again."],
            ["It was cancelled or not opened in time", "The money went back to the givers."],
            ["Stock prices are being updated", "A price is too old. The gift is safe. Try again later."],
          ]}
        />,
      ],
      [
        "If the connection drops",
        <p>
          Open the gift again and tap <b>Look inside again</b>. The server remembers the first opening transaction, so you will
          not lose what was inside.
        </p>,
      ],
      [
        "Mind the last minute",
        <p>
          Unwrap closes one minute before the deadline. Otherwise a transaction could arrive too late and fail.
        </p>,
      ],
    ],
  },
  {
    slug: "refunds",
    name: "Refunds and cancelling",
    lead: "A gift that is not opened gives every giver back exactly what they put in, to the cent.",
    sections: [
      [
        "When money comes back",
        <Table
          head={["What happened", "What follows"]}
          rows={[
            ["The deadline passed", "Our server looks for expired gifts and sends the money back, without anyone asking."],
            ["The creator cancelled", "The gift closes at once, and refunds start right away."],
            ["You asked for it yourself", "Open the gift and tap Take my money back. You are served first, and the other givers follow."],
          ]}
        />,
      ],
      [
        "Cancel a gift",
        <p>
          Only the creator can cancel, and only while the gift is open. Go to <b>Gifts</b>, choose the gift, tap{" "}
          <b>Cancel gift</b> and confirm. This cannot be undone.
        </p>,
      ],
      [
        "Why refunds are exact",
        <p>
          The money stays in dollars until the gift is opened, so a refund does not depend on stock prices. The contract keeps an
          encrypted record of each giver&apos;s part and sends back that amount.
        </p>,
      ],
      [
        "If our site is down",
        <p>
          Your money does not depend on us. Once a gift is cancelled or expired, anyone can call <code>refund</code> on the
          contract and pay the gas. The money can only go to the giver. See{" "}
          <To page="integrate">Build on Hushare</To> for the code.
        </p>,
      ],
      [
        "Big gifts",
        <p>
          Our server refunds the first 20 givers of a gift by itself, in the order in which they chipped in. In a bigger gift,
          the others can tap <b>Take my money back</b>.
        </p>,
      ],
    ],
  },
  {
    slug: "account",
    name: "Your account",
    lead: "Handles, logging in, recovery codes and passwords, and what to do so you never lose access.",
    sections: [
      [
        "Three ways in",
        <>
          <Table
            head={["Way in", "Where the account lives", "How it comes back"]}
            rows={[
              ["Google or email", "Follows from your login", "Log in the same way again"],
              ["Without a login", "In this browser only", "Only with the recovery code"],
              ["Recovery code", "Copied from another browser", "With the code, plus the password if you set one"],
            ]}
          />
          <p>
            Google and an emailed code can open different accounts, even with the same address, so pick one and stay with it. An
            account without a login cannot be merged into one with a login later. Google and email appear only where the site has
            that login turned on.
          </p>
        </>,
      ],
      [
        "Pick a handle",
        <>
          <p>
            Go to <Link href="/app/handle">Pick your @handle</Link> and choose 3 to 20 letters, numbers or underscores.
            Registering takes about 10 seconds. The name cannot be changed later.
          </p>
          <p>
            A handle is public. It is not linked to your wallet address, until you open a gift that was sent to it and someone
            who knows the gift was yours looks up that transaction.
          </p>
        </>,
      ],
      [
        "Recovery code",
        <>
          <p>
            Find it under <b>Account</b>. It holds your balance, your handle, your gifts and their links. Keep it in a password
            manager, and copy a new one after you wrap a gift, because an old code does not know about newer gifts.
          </p>
          <Note title="The code is the account">
            Without a password, whoever has the code controls everything in it. Hushare will never ask you for it.
          </Note>
        </>,
      ],
      [
        "Password",
        <p>
          A password of at least 8 characters encrypts the account in this browser and every code you copy from then on. You type
          it each time you open Hushare. Nobody can reset it, and codes that you copied earlier still work without it.
        </p>,
      ],
      [
        "If someone saw your code",
        <ol>
          <li>
            Go to <b>Account</b>, then <b>New handle key</b>. New gifts to your handle now need the new key.
          </li>
          <li>Copy a new recovery code.</li>
          <li>
            Know what this does not fix: the old code still controls the same balance, and still opens gifts that were sent
            before the change.
          </li>
        </ol>,
      ],
      [
        "Log out",
        <p>
          Logging out removes the account from this browser. With a login you get your balance back by logging in again, and your
          handle by typing it in again. Your list of gifts only comes back with the recovery code. Without a login, the code is
          the only way back.
        </p>,
      ],
      [
        "Demo dollars and gas",
        <p>
          Each account gets ${DEMO_DOLLARS} of demo dollars once, plus a little tBNB for about ten contributions. There is a daily
          limit on new accounts per network address, so a busy office or school may have to wait until the next day.
        </p>,
      ],
    ],
  },
];
