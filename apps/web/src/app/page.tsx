import Link from "next/link";
import { CardView } from "@/components/card";
import { HomeOr } from "@/components/home";
import { Icon } from "@/components/icons";
import { GiftBox, StockMark } from "@/components/ui";

const SEALED = [
  { name: "Your amount", chain: "0x8254fb1a44dd…6905", you: "$25, for your eyes only" },
  { name: "The stock", chain: "0xc002f2647598…6902", you: "A surprise until it is opened" },
  { name: "The total", chain: "0x91e7625a9f1a…6905", you: "Nobody can read it before opening" },
];

export default function Home() {
  return (
    <HomeOr>
      <section className="hero">
        <h1>
          Gift stocks together, <span>quietly.</span>
        </h1>
        <p>Friends chip in for one stock gift. Nobody sees who gave how much, or what is inside, until it is opened.</p>
        <Link href="/create" className="button">
          Wrap a gift <Icon name="arrow" size={20} />
        </Link>
        <p className="small">Free to try. New accounts get $500 of demo dollars, and we pay the test gas.</p>
        <Stage />
      </section>

      <section className="band">
        <h2>One gift. Three quiet steps.</h2>
        <ol className="steps">
          <li style={{ background: "var(--lilac)" }}>
            <h3>Wrap it</h3>
            <p>Pick a stock and write a card. Both are encrypted before they leave your browser.</p>
            <div className="scene marks" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span key={i}>
                  <StockMark index={i} />
                </span>
              ))}
            </div>
          </li>
          <li style={{ background: "var(--sun)" }}>
            <h3>Pass the link around</h3>
            <p>Everyone gives what they can. The contract adds it all up without ever seeing the amounts.</p>
            <div className="scene" aria-hidden>
              <Givers />
            </div>
          </li>
          <li style={{ background: "var(--pink)" }}>
            <h3>They open it</h3>
            <p>No wallet and no gas needed. The shares land in their account, and only they see how many.</p>
            <div className="scene" aria-hidden>
              <GiftBox />
            </div>
          </li>
        </ol>
      </section>

      <section className="sealed">
        <h2>The chain keeps the secret.</h2>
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
          <p>Opening a gift sends four transfers that look the same. Only one holds shares, and only the recipient can tell.</p>
          <p>If the deadline passes, everyone takes back exactly the dollars they put in. Wallet addresses stay public.</p>
        </div>
      </section>

      <section className="closing">
        <GiftBox />
        <h2>
          Whose birthday <span>is next?</span>
        </h2>
        <Link href="/create" className="button">
          Wrap a gift <Icon name="arrow" size={20} />
        </Link>
      </section>
    </HomeOr>
  );
}

const Givers = () => (
  <ul className="quiet-list">
    {["Ani", "Budi", "Citra"].map((name) => (
      <li key={name}>
        <span>{name} chipped in</span>
        <b>$•••</b>
      </li>
    ))}
  </ul>
);

/** An example of the chip-in screen, with what surrounds it. Only a picture, so it is hidden from screen readers. */
const Stage = () => (
  <div className="stage" aria-hidden>
    <div className="prop greeting">
      <CardView card={{ design: "birthday", note: "Happy birthday from all of us!" }} forName="Maya" />
    </div>
    <div className="prop givers">
      <b>Gift for Maya</b>
      <Givers />
    </div>
    <div className="prop chain">
      <p>What the public sees</p>
      <p>
        <code>0x8254fb1a44ddd27bac16</code>
        <code>ae486988fc78f5a1d8c46f</code>
      </p>
    </div>
    <div className="phone">
      <h3>Chip in for Maya</h3>
      <div className="amount">$25</div>
      <p className="small soft centered">Friends never see it.</p>
      <div className="keys">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((key) => (
          <span key={key}>{key}</span>
        ))}
        <span>.</span>
        <span>0</span>
        <span>
          <Icon name="erase" />
        </span>
      </div>
      <span className="button">Add to the gift</span>
    </div>
    <div className="fade" />
  </div>
);
