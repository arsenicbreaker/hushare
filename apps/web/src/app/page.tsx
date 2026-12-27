import Link from "next/link";
import type { ReactNode } from "react";
import { CardArt } from "@/components/card";
import { Disclaimer } from "@/components/disclaimer";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Questions, TOPICS } from "@/components/questions";
import { Toy, type ToyName } from "@/components/toy";
import { StockMark } from "@/components/ui";
import { PRIVY_APP_ID } from "@/lib/config";
import { DESIGNS } from "@hushare/shared/card";
import { STOCKS } from "@hushare/shared/deployment";

const STEPS: { color: string; toy: ToyName; title: string; text: string }[] = [
  { color: "sun", toy: "hush-wrap", title: "Wrap it", text: "Pick a stock and write a card. Both are encrypted before they leave your browser." },
  { color: "mint", toy: "givers", title: "Pass it around", text: "Send friends a link. Everyone gives what they can, and nobody sees the amounts." },
  { color: "sky", toy: "opens", title: "They open it", text: "No wallet and no gas needed. The shares land in their account, and only they see how many." },
];

const SEALED = [
  { name: "Your amount", chain: "0x8254fb1a44dd…6905", you: "$25, for your eyes only" },
  { name: "The stock", chain: "0xc002f2647598…6902", you: "A surprise until it is opened" },
  { name: "The total", chain: "0x91e7625a9f1a…6905", you: "Nobody can read it before opening" },
];

const ASKED = ["Do I need a crypto wallet?", "Can my friends see how much I gave?", "How does the other person open it?", "What if nobody opens it?", "Is this real money?"];
const QUESTIONS = TOPICS.flatMap(({ items }) => items);

/** The public page. It explains Hushare and leads to the app, and it never makes an account or a wallet. */
export default function Landing() {
  return (
    <div className="site">
      <header className="top">
        <Logo href="/" />
        <nav className="site-links" aria-label="Main menu">
          <a href="#how">How it works</a>
          <a href="#privacy">Privacy</a>
          <a href="#questions">Questions</a>
          <Link href="/app" className="button small">
            Open the app
          </Link>
        </nav>
      </header>
      <main>
        <section className="hero">
          <h1>Gift stocks together, quietly.</h1>
          <p>Friends chip in for one stock gift. Nobody sees who gave how much, or what is inside, until it is opened.</p>
          <Link href="/app/create" className="button sun">
            Wrap a gift <Icon name="arrow" size={20} />
          </Link>
          <p className="small soft">
            {PRIVY_APP_ID ? "Log in with Google or email, no wallet needed. " : "No wallet needed. "}
            New accounts get $500 of demo dollars.
          </p>
          <div className="stage" aria-hidden>
            {(["star", "coin", "heart", "coin-mint", "star"] as const).map((name, i) => (
              <Toy key={i} name={name} className="bit" />
            ))}
            <Toy name="cast" className="cast" />
            <Toy name="trio" className="cast-small" />
          </div>
        </section>

        <section className="band" id="how">
          <h2>One gift, three easy steps.</h2>
          <ol className="steps">
            {STEPS.map(({ color, toy, title, text }) => (
              <li key={title} className={color}>
                <h3>{title}</h3>
                <p>{text}</p>
                <Toy name={toy} lazy />
              </li>
            ))}
          </ol>
        </section>

        <section className="band">
          <Feature
            title="A real present, not a transfer."
            text="Pick one of four stocks, a card and a few kind words. The person who opens it is the first to read them."
            scene={
              <div className="card-fan">
                {DESIGNS.map(({ id }) => (
                  <CardArt key={id} design={id} />
                ))}
              </div>
            }
          >
            <ul className="stocks">
              {STOCKS.map(({ symbol, company }, i) => (
                <li key={symbol}>
                  <StockMark index={i} />
                  {company}
                </li>
              ))}
            </ul>
          </Feature>
          <Feature
            title="Send it to an @handle."
            text="A gift to a handle opens for that person only, and it shows up on their home screen. No handle? A gift link works too."
            scene={
              <div className="phone">
                <p>Your balance</p>
                <b>$•••</b>
                <Toy name="hush-hi" lazy />
                <div className="phone-row">
                  <Toy name="gift" lazy />
                  <span>
                    <b>You got a gift</b>
                    From 3 people
                  </span>
                </div>
              </div>
            }
          >
            <Link href="/app/handle" className="button">
              Pick your handle
            </Link>
          </Feature>
        </section>

        <section className="sealed" id="privacy">
          <div className="sealed-top">
            <h2>Hush keeps the secret.</h2>
            <Toy name="hush-shh" lazy />
          </div>
          <dl>
            <div>
              <dt>Detail</dt>
              <dd>What the public sees</dd>
              <dd>What you see</dd>
            </div>
            {SEALED.map((row) => (
              <div key={row.name}>
                <dt>{row.name}</dt>
                <dd>
                  <code>{row.chain}</code>
                </dd>
                <dd>{row.you}</dd>
              </div>
            ))}
          </dl>
          <div className="notes">
            <p>Opening a gift sends five transfers that look the same. Only one holds something, and only the recipient can tell which.</p>
            <p>If the deadline passes, everyone takes back exactly the dollars they put in. Wallet addresses stay public.</p>
          </div>
        </section>

        <section className="band asked" id="questions">
          <h2>Good questions.</h2>
          <Questions items={QUESTIONS.filter(([question]) => ASKED.includes(question))} />
        </section>

        <section className="closing">
          <h2>Whose birthday is next?</h2>
          <Link href="/app/create" className="button">
            Wrap a gift <Icon name="arrow" size={20} />
          </Link>
          <Toy name="hush-yay" lazy />
        </section>
      </main>
      <footer>
        <Disclaimer />
      </footer>
    </div>
  );
}

function Feature({ title, text, scene, children }: { title: string; text: string; scene: ReactNode; children: ReactNode }) {
  return (
    <div className="feature">
      <div className="feature-scene" aria-hidden>
        {scene}
      </div>
      <div className="feature-text">
        <h2>{title}</h2>
        <p>{text}</p>
        {children}
      </div>
    </div>
  );
}
