import Link from "next/link";
import { CardView } from "@/components/card";
import { HomeOr } from "@/components/home";
import { Icon, IconTile } from "@/components/icons";
import { PRIVY_APP_ID } from "@/lib/config";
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
        <div className="pitch">
          <h1>
            Gift stocks together, <span>quietly.</span>
          </h1>
          <p>Friends chip in for one stock gift. Nobody sees who gave how much, or what is inside, until it is opened.</p>
          <Link href="/create" className="button">
            Wrap a gift <Icon name="arrow" size={20} />
          </Link>
          {PRIVY_APP_ID && (
            <Link href="/account#login" className="button quiet">
              Continue with Google or email
            </Link>
          )}
          <p className="small soft">Free to try. New accounts get $500 of demo dollars, and we pay the test gas.</p>
        </div>
        <div className="stage" aria-hidden>
          <GiftBox />
          {["Ani", "Budi", "Citra"].map((name) => (
            <p key={name} className="giver">
              <IconTile name="lock" />
              <span>
                {name} chipped in <b>$•••</b>
              </span>
            </p>
          ))}
        </div>
      </section>

      <section className="band">
        <h2>
          One gift. <span>Three quiet steps.</span>
        </h2>
        <ol className="steps">
          <li>
            <h3>Wrap it</h3>
            <p>Pick a stock and write a card. Both are encrypted before they leave your browser.</p>
            <div className="scene marks" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <StockMark key={i} index={i} />
              ))}
            </div>
          </li>
          <li>
            <h3>Pass the link around</h3>
            <p>Everyone gives what they can. The contract adds it all up without ever seeing the amounts.</p>
            <div className="scene" aria-hidden>
              <span className="button">
                <Icon name="link" size={21} />
                Copy link for friends
              </span>
            </div>
          </li>
          <li>
            <h3>They open it</h3>
            <p>No wallet and no gas needed. The shares land in their account, and only they see how many.</p>
            <div className="scene greeting" aria-hidden>
              <CardView card={{ design: "birthday", note: "Happy birthday from all of us!" }} />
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
          <p>Opening a gift sends five transfers that look the same. Only one holds something, and only the recipient can tell which.</p>
          <p>If the deadline passes, everyone takes back exactly the dollars they put in. Wallet addresses stay public.</p>
        </div>
      </section>

      <section className="closing">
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
