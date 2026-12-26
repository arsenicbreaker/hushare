"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAction } from "@/components/hooks";
import { CopyLink, GiftBox, Progress } from "@/components/ui";
import { createGift, type CreatedGift, type Recipient } from "@/lib/actions";
import { STOCKS } from "@/lib/config";
import { normalizeHandle } from "@/lib/keys";

const DURATIONS = [
  { label: "15 minutes, to try out refunds", days: 15 / 1440 },
  { label: "1 day", days: 1 },
  { label: "3 days", days: 3 },
  { label: "1 week", days: 7 },
  { label: "4 weeks", days: 28 },
];

export default function Create() {
  const [stock, setStock] = useState(0);
  const [kind, setKind] = useState<"link" | "handle">("link");
  const [to, setTo] = useState("");
  const [card, setCard] = useState("");
  const [days, setDays] = useState(7);
  const [created, setCreated] = useState<CreatedGift | null>(null);
  const { step, error, run, isBusy } = useAction();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async (onStep) => {
      let recipient: Recipient;
      if (kind === "handle") {
        const handle = normalizeHandle(to);
        if (!handle) throw new Error("Handles have 3 to 20 letters, numbers or underscores.");
        recipient = { kind, handle };
      } else {
        recipient = { kind, name: to.trim() };
      }
      const deadline = new Date(Date.now() + days * 86_400_000);
      setCreated(await createGift({ stock, card: card.trim(), deadline, recipient }, onStep));
    });
  };

  if (created) return <Ready gift={created} />;

  return (
    <form className="narrow" onSubmit={submit}>
      <h1>Wrap a gift</h1>
      <div className="panel">
        <fieldset disabled={isBusy}>
          <legend>Which stock goes inside?</legend>
          <div className="choices">
            {STOCKS.map((s, i) => (
              <label key={s.symbol} className="choice">
                <input type="radio" name="stock" checked={stock === i} onChange={() => setStock(i)} />
                <b>{s.company}</b>
                <span className="small soft">
                  {s.symbol}, ${s.price} a share
                </span>
              </label>
            ))}
          </div>
          <p className="small soft">Mock stocks, testnet only. Your pick is encrypted, so friends cannot see it either.</p>
        </fieldset>
        <fieldset disabled={isBusy}>
          <legend>Who is it for?</legend>
          <div className="choices">
            <label className="choice">
              <input type="radio" name="kind" checked={kind === "link"} onChange={() => setKind("link")} />
              <b>Send a link</b>
              <span className="small soft">Works for anyone</span>
            </label>
            <label className="choice">
              <input type="radio" name="kind" checked={kind === "handle"} onChange={() => setKind("handle")} />
              <b>Send to a handle</b>
              <span className="small soft">Only they can open it</span>
            </label>
          </div>
          <input
            id="to"
            required
            maxLength={40}
            aria-label={kind === "handle" ? "Their handle" : "Their name"}
            placeholder={kind === "handle" ? "@maya" : "Maya"}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            autoCapitalize={kind === "handle" ? "none" : "words"}
          />
        </fieldset>
        <fieldset disabled={isBusy}>
          <label className="label" htmlFor="card">
            Card
          </label>
          <textarea
            id="card"
            required
            maxLength={500}
            placeholder="Happy birthday, Maya!"
            value={card}
            onChange={(e) => setCard(e.target.value)}
          />
          <label className="label" htmlFor="days">
            Open within
          </label>
          <select id="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {DURATIONS.map((d) => (
              <option key={d.days} value={d.days}>
                {d.label}
              </option>
            ))}
          </select>
          <p className="small soft">After that, everyone can take their money back.</p>
        </fieldset>
        <button className="button" disabled={isBusy}>
          Wrap it
        </button>
        <Progress step={step} error={error} />
      </div>
    </form>
  );
}

function Ready({ gift }: { gift: CreatedGift }) {
  return (
    <div className="hero">
      <div className="stack">
        <h1>Gift for {gift.forName} is wrapped</h1>
        <p>It is empty for now. Add your part, then ask friends to chip in.</p>
        <div className="actions">
          <Link className="button" href={gift.contributePath}>
            Add your part
          </Link>
          <CopyLink path={gift.contributePath} label="Copy link for friends" />
        </div>
        {gift.openPath ? (
          <div className="panel">
            <h2>When everyone is in, send this to {gift.forName}</h2>
            <p>
              This link is the key. Whoever holds it can open the gift, so send it only to {gift.forName}, like cash.
            </p>
            <CopyLink path={gift.openPath} label="Copy the gift link" secret />
          </div>
        ) : (
          <p>It is already waiting in the {gift.forName} inbox. They can open it any time after the first contribution.</p>
        )}
        {!gift.cardSaved && <p className="error">The card could not be saved. The gift itself is fine.</p>}
      </div>
      <GiftBox />
    </div>
  );
}
