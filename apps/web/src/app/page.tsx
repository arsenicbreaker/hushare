import Link from "next/link";
import { HomeOr } from "@/components/home";
import { GiftBox } from "@/components/ui";

export default function Home() {
  return (
    <HomeOr>
      <section className="hero">
        <div className="stack">
          <h1>Gift stocks together, quietly</h1>
          <p>
            Friends chip in for one stock gift. Nobody sees who gave how much, or what is inside, until it is opened.
          </p>
          <Link href="/create" className="button">
            Wrap a gift
          </Link>
          <p className="small">Free to try. New accounts get $500 of demo dollars, and we pay the test gas.</p>
        </div>
        <GiftBox />
      </section>
      <section className="facts">
        <div>
          <h2>Amounts stay secret</h2>
          <p>Each amount is encrypted in the giver&apos;s browser. The contract adds them up without ever seeing them.</p>
        </div>
        <div>
          <h2>So does the stock</h2>
          <p>Opening a gift sends four transfers that look the same. Only one holds shares, and only the recipient can tell.</p>
        </div>
        <div>
          <h2>Never opened, never lost</h2>
          <p>If the deadline passes, everyone takes back exactly the dollars they put in.</p>
        </div>
      </section>
    </HomeOr>
  );
}
