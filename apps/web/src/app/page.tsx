import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CardArt } from "@/components/card";
import { Disclaimer } from "@/components/disclaimer";
import { Icon, IconTile, type IconName } from "@/components/icons";
import { Live, type LiveName } from "@/components/live";
import { Logo } from "@/components/logo";
import { Questions, TOPICS } from "@/components/questions";
import { SiteNav } from "@/components/site-nav";
import { Toy, type ToyName } from "@/components/toy";
import { StockMark } from "@/components/ui";
import { PRIVY_APP_ID, SITE_URL } from "@/lib/config";
import testnet from "../../../../packages/contracts/deployments/97.json";
import { DESIGNS } from "@hushare/shared/card";
import { STOCKS } from "@hushare/shared/deployment";
import "./landing.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Pictures of the app itself. The words beside them say what matters, so screen readers skip them. */
type Shot = "stock" | "chip" | "yours" | "card" | "handle" | "proof" | "welcome" | "home" | "gifts";

const Phone = ({ shots, end }: { shots: Shot[]; end?: boolean }) => (
  <div className={end ? "phone end" : "phone"} aria-hidden>
    {shots.map((shot) => (
      <img key={shot} src={`/screens/${shot}.webp`} alt="" width="640" height="1313" loading="lazy" />
    ))}
  </div>
);

const SCAN = "https://testnet.bscscan.com/address/";
const CODE = "https://github.com/arsenicbreaker/hushare";
const SHARE = `https://x.com/intent/post?text=${encodeURIComponent("Gift stocks together, quietly. Hushare is a private group gift on BNB Chain.")}&url=${encodeURIComponent(SITE_URL)}`;

const MENUS = [
  {
    name: "Developers",
    items: [
      { name: "Gift contract", text: "Read it on BscScan", href: SCAN + testnet.gift },
      { name: "Handle registry", text: "Names that receive gifts", href: SCAN + testnet.registry },
      { name: "Source code", text: "The project on GitHub", href: CODE },
    ],
  },
  {
    name: "Resources",
    items: [
      { name: "How it works", text: "Wrap, chip in, unwrap", href: "#how" },
      { name: "Privacy", text: "What stays hidden", href: "#privacy" },
      { name: "Help", text: "Every question answered", href: "/app/help" },
    ],
  },
];

type Shape = `${"spark" | "dot"} ${"sun" | "clay" | "mint" | "sky" | "coral"}`;
/** What floats beside the words: a picture or a flat shape, how far it is from the words and from the top, its size and its lean. */
type Bit = [what: ToyName | Shape | `stock-${number}`, x: number, y: number, size: number, lean?: number];

const LEFT: Bit[] = [
  ["spark sun", 128, 38, 26, 10],
  ["coin", 256, 42, 76, -14],
  ["star", 54, 76, 62, 12],
  ["dot mint", 330, 98, 30],
  ["spark clay", 196, 98, 20],
  ["stock-1", 24, 176, 66, 10],
  ["spark clay", 118, 168, 18, 20],
  ["heart", 66, 268, 74, -10],
  ["dot clay", 40, 372, 20],
  ["coin-mint", 88, 396, 64, 12],
  ["spark sun", 24, 440, 24, -8],
  ["dot sky", 156, 478, 26],
  ["stock-2", 62, 506, 60, -8],
  ["star", 204, 536, 46, -16],
  ["dot coral", 288, 520, 40],
  ["spark clay", 148, 560, 26, 14],
];
const RIGHT: Bit[] = [
  ["spark sun", 170, 28, 24],
  ["stock-0", 44, 74, 64, -10],
  ["spark clay", 30, 176, 22, 14],
  ["heart", 304, 276, 48, 12],
  ["dot mint", 112, 40, 20],
  ["dot sky", 20, 246, 24],
  ["coin", 40, 320, 70, 14],
  ["star", 316, 206, 52, 16],
  ["dot clay", 128, 330, 18],
  ["stock-3", 48, 448, 66, 8],
  ["spark clay", 134, 536, 24],
  ["dot coral", 24, 546, 22],
  ["spark sun", 330, 560, 22, 10],
];

const MENU: { icon: IconName; name: string; text: string }[] = [
  { icon: "gift", name: "Wrap", text: "Pick a stock and write a card for someone." },
  { icon: "people", name: "Chip in", text: "Friends add their part through one link." },
  { icon: "at", name: "Receive", text: "Gifts to your @handle land on your home screen." },
  { icon: "wallet", name: "Keep", text: "What you open stays in your own account." },
];

const THREE_WAYS: { shots: Shot[]; icon: IconName; name: string }[] = [
  { shots: ["stock", "card"], icon: "gift", name: "Wrap" },
  { shots: ["chip"], icon: "people", name: "Chip in" },
  { shots: ["yours"], icon: "check", name: "Unwrap" },
];

const CONTROL: { shots: Shot[]; icon: IconName; name: string }[] = [
  { shots: ["welcome"], icon: "person", name: "Easy start" },
  { shots: ["home"], icon: "home", name: "Everything at hand" },
  { shots: ["gifts"], icon: "gift", name: "All your gifts" },
];

const ABLE = [
  ["Give together", "One gift, many friends. Everyone puts in what they can, and the person who opens it gets it all in one go."],
  ["Hidden amounts", "What you put in is encrypted before it leaves your browser. Friends only see how many people chipped in."],
  ["A sealed surprise", "The stock and the total stay hidden too. Nobody can peek at them onchain before the gift is opened."],
  ["Send to an @handle", "A gift to a handle opens for that person only. A gift by name comes with a link that you pass on yourself."],
  ["Money back", "You choose how long a gift stays open. After that, everyone gets back exactly what they put in."],
  ["No wallet needed", "Hushare makes a private wallet for you and pays its test gas. You never have to see a seed phrase."],
];

const NOTES: [note: string, design: number][] = [
  ["Happy birthday! A tiny piece of a big company.", 0],
  ["New year, new shareholder.", 1],
  ["For your first home. Or your first yacht.", 2],
  ["Thank you for everything, from all of us.", 3],
  ["You are 30. Time to own something.", 0],
  ["To the two of you, and many good quarters.", 2],
  ["Best teacher ever. Class of 2026.", 3],
  ["Socks were sold out.", 1],
];

const FIRST_ASKED = ["Is this real money?", "Do I need a crypto wallet?", "What if nobody opens it?", "Can my friends see how much I gave?"];
const QUESTIONS = TOPICS.flatMap(({ items }) => items).filter(([question]) => FIRST_ASKED.includes(question));

/** The public page. It explains Hushare and leads to the app, and it never makes an account or a wallet. */
export default function Landing() {
  return (
    <div className="site">
      <header className="site-top">
        <div className="wide">
          <Logo href="/" />
          <SiteNav menus={MENUS} share={SHARE} />
          {PRIVY_APP_ID && (
            <Link href="/app/login" className="button small cream">
              Log in
            </Link>
          )}
          <Link href="/app" className="button small dark">
            Open the app
          </Link>
        </div>
      </header>
      <main>
        <section className="hero">
          <Side className="left" bits={LEFT} live={["hush-hi"]} />
          <div className="hero-words">
            <h1>Gift stocks together, quietly.</h1>
            <p>Friends chip in for one stock gift. Nobody sees who gave how much, or what is inside, until it is opened.</p>
            <div className="hero-buttons">
              <Link href="/app/create" className="button dark">
                <Icon name="gift" size={22} /> Wrap a gift
              </Link>
              <a href="#how" className="button cream">
                See how it works
              </a>
            </div>
            <p className="small soft">
              {PRIVY_APP_ID ? "Log in with Google or email. " : ""}New accounts get $500 of demo dollars.
            </p>
          </div>
          <Side className="right" bits={RIGHT} live={["jump", "mail"]} />
          <Live name="cast" className="hero-cast" />
        </section>

        <section className="wide part" id="how">
          <h2 className="centered">A whole new way to give.</h2>
          <div className="bento">
            <Tile name="Easy" text="Never bought a stock? You can still give one." className="tall">
              <ul className="menu-card">
                {MENU.map(({ icon, name, text }) => (
                  <li key={name}>
                    <IconTile name={icon} />
                    <span>
                      <b>{name}</b>
                      {text}
                    </span>
                  </li>
                ))}
              </ul>
            </Tile>
            <Tile name="Private" text="Your amount is for your eyes only. Encrypted at every step.">
              <span className="sealed-pill">
                <Icon name="lock" size={24} /> Sealed
              </span>
            </Tile>
            <Tile name="Clear" text="You always see which step your gift is at.">
              <ol className="track">
                <li>Wrapped</li>
                <li>Everyone chipped in</li>
                <li>Opened</li>
              </ol>
            </Tile>
            <Tile name="Fair" text="Not opened in time? Everyone gets their money back.">
              <div className="receipt">
                <Icon name="undo" size={26} />
                <span>
                  Back to you
                  <b className="reel">
                    <span>$25.00</span>
                    <span>$10.00</span>
                    <span>$40.00</span>
                  </b>
                </span>
              </div>
            </Tile>
            <Tile name="Fun" text="A card, a box and a proper unwrapping." className="bleed">
              <div className="toy-row">
                {[0, 1].map((copy) => (
                  <div key={copy}>
                    <Toy name="gift" lazy />
                    <StockMark index={1} />
                    <Live name="hush-yay" lazy />
                    <Toy name="heart" lazy />
                    <StockMark index={0} />
                    <Toy name="star" lazy />
                  </div>
                ))}
              </div>
            </Tile>
          </div>
        </section>

        <Phones title={<>Wrap, chip in, unwrap.<br />All in one place.</>} items={THREE_WAYS} />

        <section className="grey">
          <dl className="wide able">
            {ABLE.map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Split
          tone="sun"
          title="A real present, not a transfer."
          text="Pick a stock, a card and a few kind words. The person who opens the gift is the first to read them."
          scene={<Phone shots={["card"]} />}
          link={{ href: "/app/create", art: <CardArt design={DESIGNS[0]!.id} />, title: "Make a card", text: "It takes about a minute" }}
        >
          <ul className="points">
            {STOCKS.map(({ symbol, company }, i) => (
              <li key={symbol}>
                <StockMark index={i} /> {company}
              </li>
            ))}
          </ul>
        </Split>

        <Split
          flip
          tone="mint"
          title="Send it to an @handle."
          text="Friends type your handle and the gift shows up on your home screen. A handle is public, but it does not show your wallet address."
          scene={<Phone shots={["handle"]} />}
          link={{ href: "/app/handle", art: <Toy name="mail" lazy />, title: "Pick your handle", text: "Before someone else does" }}
        >
          <Points icon="check" items={["Only you can open it", "No long addresses", "Shows up by itself", "Links work too"]} />
        </Split>

        <Split
          tone="sky"
          title="See what the public sees."
          text="Every gift has a page with exactly what the chain stores. You read your own part there. Everyone else sees long codes."
          scene={<Phone shots={["proof"]} />}
        >
          <Points icon="eye" items={["The number of givers", "The deadline", "Wallet addresses", "Never the amounts"]} />
        </Split>

        <Split
          flip
          id="privacy"
          tone="violet"
          title="Hush keeps the secret."
          text="Amounts, totals and stocks are encrypted, and the contracts do the maths without opening them. Opening a gift sends five transfers that look the same, and only the recipient can tell which one counts."
          bare
          scene={<Live name="hush-shh" className="big-hush" lazy />}
        >
          <Points icon="check" items={["Hidden amounts", "Hidden stock", "Hidden total", "Your own keys"]} />
        </Split>

        <Phones title={<>Effortless to start.<br />Yours to keep.</>} items={CONTROL} />

        <section className="wide part">
          <h2>Good to know</h2>
          <div className="stories">
            <Story href="/app/help" art={<Live name="hush-look" lazy />} title="What Hushare does not hide">
              Wallet addresses, the number of givers and the time are public on any blockchain. We say so before you put money in.
            </Story>
            <Story
              href={SCAN + testnet.gift}
              art={<Live name="hush-wrap" lazy />}
              title="Live on BSC testnet"
            >
              The contracts run in the open with mock stocks. Look them up yourself. They have not been audited by outsiders yet.
            </Story>
          </div>
        </section>

        <section className="wide part details">
          <div className="details-title">
            <h2>Details that matter.</h2>
            <p>The small things that make it feel like a gift.</p>
          </div>
          <div className="details-list">
            <Detail name="Follow every step" text="You see what is happening while a gift is wrapped or opened, in words that make sense.">
              <div className="toast">
                <Toy name="gift" lazy />
                <span>
                  Wrapping for
                  <b>Maya</b>
                </span>
                <Icon name="check" size={26} />
              </div>
            </Detail>
            <Detail name="Know who you trust" text="With a gift by name, someone holds the link that opens it. Hushare tells you before you chip in.">
              <span className="check-pill">
                <Icon name="check" size={22} /> Opens only for @maya
              </span>
            </Detail>
            <Detail name="Your balance stays closed" text="It opens when you tap it, so nobody reads it over your shoulder.">
              <div className="closed">
                <span>Your balance</span>
                <b>$•••</b>
                <Toy name="hush-shh" lazy />
              </div>
            </Detail>
            <Detail name="Four cards to pick from" text="Birthday, new year, wedding or just thank you. The note inside is encrypted as well.">
              <div className="deck">
                {DESIGNS.map(({ id }) => (
                  <CardArt key={id} design={id} />
                ))}
              </div>
            </Detail>
          </div>
        </section>

        <section className="part ideas">
          <div className="wide">
            <h2>Not sure what to write?</h2>
            <p>Borrow one of these.</p>
          </div>
          <Marquee notes={NOTES.slice(0, 4)} />
          <Marquee notes={NOTES.slice(4)} reverse />
        </section>

        <section className="wide part asked" id="questions">
          <h2>Frequently asked questions</h2>
          <div>
            <Questions items={QUESTIONS} />
            <Link href="/app/help" className="text-link">
              See all questions
            </Link>
          </div>
        </section>

        <section className="closing">
          <div className="wide">
            <div>
              <h2>Whose birthday is next?</h2>
              <p>Wrap a stock, call your friends, and keep it quiet.</p>
              <Link href="/app/create" className="button dark">
                Wrap a gift
              </Link>
            </div>
            <Live name="trio" lazy />
          </div>
        </section>
      </main>
      <footer className="site-foot">
        <div className="wide">
          <img src="/logo-mark.svg" alt="" width="40" height="40" />
          <Links title="App" links={[["Open the app", "/app"], ["Wrap a gift", "/app/create"], ["Pick a handle", "/app/handle"]]} />
          <Links title="Resources" links={[["How it works", "#how"], ["Privacy", "#privacy"], ["Help", "/app/help"], ["Share on X", SHARE]]} />
          <Links title="Developers" links={[["Gift contract", SCAN + testnet.gift], ["Handle registry", SCAN + testnet.registry], ["Source code", CODE]]} />
          <div className="legal">
            <Disclaimer />
          </div>
        </div>
      </footer>
    </div>
  );
}

function Side({ className, bits, live }: { className: "left" | "right"; bits: Bit[]; live: LiveName[] }) {
  const edge = className === "left" ? "right" : "left";
  return (
    <div className={`side ${className}`} aria-hidden>
      {bits.map(([what, x, y, size, lean = 0], i) => (
        <span key={i} className={what.includes(" ") ? `bit ${what}` : "bit"} style={{ [edge]: x, top: y, width: size, rotate: `${lean}deg` }}>
          {what.startsWith("stock") ? <StockMark index={Number(what.slice(-1))} /> : !what.includes(" ") && <Toy name={what as ToyName} />}
        </span>
      ))}
      {live.map((name) => (
        <Live key={name} name={name} className={`who ${name}`} />
      ))}
    </div>
  );
}

function Tile({ name, text, className, children }: { name: string; text: string; className?: string; children: ReactNode }) {
  return (
    <article className={className ? `tile-card ${className}` : "tile-card"}>
      <div className="tile-scene" aria-hidden>
        {children}
      </div>
      <h3>{name}</h3>
      <p>{text}</p>
    </article>
  );
}

function Phones({ title, items }: { title: ReactNode; items: { shots: Shot[]; icon: IconName; name: string }[] }) {
  return (
    <section className="wide part">
      <h2>{title}</h2>
      <ul className="phones">
        {items.map(({ shots, icon, name }, i) => (
          <li key={name}>
            <div className="scene">
              <Phone shots={shots} end={i === 1} />
            </div>
            <span>
              <Icon name={icon} size={24} /> {name}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Split({
  id,
  flip,
  bare,
  tone,
  title,
  text,
  scene,
  link,
  children,
}: {
  id?: string;
  flip?: boolean;
  /** The picture stands on the page itself, without a tile. */
  bare?: boolean;
  tone: "sun" | "mint" | "sky" | "violet";
  title: string;
  text: string;
  scene: ReactNode;
  link?: { href: string; art: ReactNode; title: string; text: string };
  children: ReactNode;
}) {
  return (
    <section className={`wide split tone-${tone}${flip ? " flip" : ""}`} id={id}>
      <div className={bare ? "scene bare" : "scene"} aria-hidden>
        {scene}
      </div>
      <div className="split-words">
        <h2>{title}</h2>
        <p>{text}</p>
        {children}
        {link && (
          <Link href={link.href} className="next-link">
            <span className="next-art">{link.art}</span>
            <span>
              <b>{link.title}</b>
              {link.text}
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}

const Points = ({ icon, items }: { icon: IconName; items: string[] }) => (
  <ul className="points">
    {items.map((item) => (
      <li key={item}>
        <Icon name={icon} size={22} /> {item}
      </li>
    ))}
  </ul>
);

const Story = ({ href, art, title, children }: { href: string; art: ReactNode; title: string; children: ReactNode }) => (
  <Link href={href} className="story">
    <span className="scene" aria-hidden>
      {art}
    </span>
    <h3>{title}</h3>
    <p>{children}</p>
  </Link>
);

const Detail = ({ name, text, children }: { name: string; text: string; children: ReactNode }) => (
  <article>
    <div className="scene" aria-hidden>
      {children}
    </div>
    <h3>{name}</h3>
    <p>{text}</p>
  </article>
);

/** The second copy makes the row endless. Only the first one is read out. */
const Marquee = ({ notes, reverse }: { notes: typeof NOTES; reverse?: boolean }) => (
  <div className={reverse ? "marquee reverse" : "marquee"}>
    {[false, true].map((isCopy) => (
      <ul key={String(isCopy)} aria-hidden={isCopy}>
        {notes.map(([note, design]) => (
          <li key={note}>
            <span>
              <CardArt design={DESIGNS[design]!.id} />
              <b>{DESIGNS[design]!.label}</b>
            </span>
            {note}
          </li>
        ))}
      </ul>
    ))}
  </div>
);

const Links = ({ title, links }: { title: string; links: [name: string, href: string][] }) => (
  <div>
    <b>{title}</b>
    {links.map(([name, href]) => (
      <Link key={name} href={href}>
        {name}
      </Link>
    ))}
  </div>
);
