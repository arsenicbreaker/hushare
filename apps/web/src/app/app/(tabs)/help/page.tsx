import type { ReactNode } from "react";
import { Disclaimer } from "@/components/disclaimer";

const TOPICS: { title: string; items: [string, ReactNode][] }[] = [
  {
    title: "Gifts",
    items: [
      ["How do I send a gift?", "Tap the + button. Say who it is for, pick a stock, write a card, and add your part if you like. Then send the link to friends so they can chip in."],
      ["How does the other person open it?", "Send it to their @handle and it shows up on their home screen. Send it to a name, and you get a gift link to pass on. They open that link and tap Unwrap. They do not need a login."],
      ["What if nobody opens it?", "You choose how long it stays open. After that, everyone gets back exactly what they put in. The person who made the gift can also cancel it earlier."],
      ["Can I add more money later?", "Yes. Open the friends link again as long as the gift is open. One person can put at most $10,000 in a gift."],
    ],
  },
  {
    title: "Privacy",
    items: [
      ["Can my friends see how much I gave?", "No. Your amount is encrypted before it leaves your browser. Friends only see how many people chipped in."],
      ["What can others see?", "Wallet addresses, how many people gave, and when. The amounts, the total and the stock stay hidden."],
      ["Can the maker of a gift open it themselves?", "With a gift by name, yes, because they hold the gift link. With a gift to an @handle, only the owner of that handle can open it."],
    ],
  },
  {
    title: "Your account",
    items: [
      ["Do I need a crypto wallet?", "No. Hushare makes one for you and pays its test gas."],
      ["Does the same login work on another phone?", "Yes. Your balance comes back right away, and your handle once you type it in again. Your list of gifts and the links to them are only in the recovery code, so copy a new code after you wrap a gift."],
      ["What if I use it without a login?", "Then your account is in this browser only. Copy the recovery code in Account, or it is gone when the browser data is cleared."],
      ["Is this real money?", "No. This is a demo on a test network. The dollars and stocks are mock tokens and have no value."],
    ],
  },
];

export default function Help() {
  return (
    <div className="tab">
      <h1>Help</h1>
      {TOPICS.map(({ title, items }) => (
        <section key={title} className="panel">
          <h2>{title}</h2>
          <div className="questions">
            {items.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p className="soft">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <div className="small soft stack">
        <Disclaimer />
      </div>
    </div>
  );
}
