"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CardArt, CardView } from "@/components/card";
import { useAction, useFragment } from "@/components/hooks";
import { Icon } from "@/components/icons";
import { AmountField, Screen, Tick, useStepFocus } from "@/components/screen";
import { CopyLink, Progress, StockMark } from "@/components/ui";
import { contribute, createGift, lookupHandle, parseDollars, requireDollars, type CreatedGift, type Recipient } from "@/lib/actions";
import { DESIGNS, packCard, type Design } from "@hushare/shared/card";
import { STOCKS } from "@hushare/shared/deployment";
import { normalizeHandle } from "@hushare/shared/keys";

const DURATIONS = [
  { label: "15 minutes, to try out refunds", days: 15 / 1440 },
  { label: "1 day", days: 1 },
  { label: "3 days", days: 3 },
  { label: "1 week", days: 7 },
  { label: "4 weeks", days: 28 },
];

const STEPS = 5;

/** A name makes a gift by link. An @handle locks the gift to its owner. */
function readRecipient(to: string): Recipient | null {
  const name = to.trim();
  if (!name.startsWith("@")) return name ? { kind: "link", name } : null;
  const handle = normalizeHandle(name);
  return handle ? { kind: "handle", handle } : null;
}

export default function Create() {
  const [to, setTo] = useState("");
  const [stock, setStock] = useState<number | null>(null);
  const [design, setDesign] = useState<Design>("birthday");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [days, setDays] = useState(7);
  const [created, setCreated] = useState<{ gift: CreatedGift; part: "in" | "failed" | "none" } | null>(null);
  const { step: progress, error, run, isBusy, clear } = useAction();

  // The step lives in the URL, so the phone's back button goes one step back.
  const asked = Number(useFragment()?.get("step") ?? 1) || 1;
  const recipient = readRecipient(to);
  const ready = !recipient ? 1 : stock === null ? 2 : !note.trim() ? 3 : STEPS;
  const step = Math.min(Math.max(asked, 1), ready);
  useStepFocus(created ? "done" : step);
  // After a reload the answers are gone. Without this, the first letter typed would jump ahead.
  useEffect(() => {
    if (asked > ready) window.location.replace(`#step=${ready}`);
  }, [asked, ready]);

  if (created) return <Ready {...created} />;

  const goTo = (next: number) => {
    clear();
    window.location.hash = `step=${next}`;
  };
  const frame = { step: { now: step, of: STEPS }, onBack: step > 1 && !isBusy ? () => goTo(step - 1) : undefined };
  const next = (
    <button className="button" disabled={isBusy}>
      Next
    </button>
  );

  if (step === 1) {
    const check = () =>
      run(async (onStep) => {
        if (!recipient) {
          throw new Error(to.trim() ? "Handles have 3 to 20 letters, numbers or underscores." : "Type a name or an @handle.");
        }
        if (recipient.kind === "handle") {
          onStep(`Looking for @${recipient.handle}`);
          if (!(await lookupHandle(recipient.handle))) {
            throw new Error(`Nobody uses @${recipient.handle} yet. Type their name without the @ to send a link instead.`);
          }
        }
        goTo(2);
      });
    return (
      <Screen {...frame} title="Who is it for?" onSubmit={check} action={next}>
        <input
          aria-label="Their name or @handle"
          maxLength={40}
          placeholder="Maya or @maya"
          autoCapitalize="none"
          autoComplete="off"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          disabled={isBusy}
        />
        <p className="soft">
          {to.trim().startsWith("@")
            ? "Only the owner of this handle can open the gift."
            : "With a name, you get a gift link to send. With an @handle, only they can open it."}
        </p>
        <Progress step={progress} error={error} />
      </Screen>
    );
  }

  if (step === 2) {
    return (
      <Screen
        {...frame}
        title="What goes inside?"
        onSubmit={() => goTo(3)}
        action={
          <button className="button" disabled={stock === null}>
            Next
          </button>
        }
      >
        <fieldset className="options">
          <legend className="hidden-label">Stock</legend>
          {STOCKS.map((s, i) => (
            <label key={s.symbol} className="choice option">
              <input type="radio" name="stock" checked={stock === i} onChange={() => setStock(i)} />
              <StockMark index={i} />
              <span>
                <b>{s.company}</b>
                <span className="small soft">
                  {s.symbol}, testnet mock, ${s.price}
                </span>
              </span>
              <span className="picked">
                <Icon name="check" size={24} />
              </span>
            </label>
          ))}
        </fieldset>
        <p className="small soft">Mock stocks, testnet only. Your pick is encrypted, so friends cannot see it either.</p>
      </Screen>
    );
  }

  if (step === 3) {
    return (
      <Screen {...frame} title="Add a card" onSubmit={() => goTo(4)} action={next}>
        <fieldset className="designs">
          <legend className="hidden-label">Card design</legend>
          {DESIGNS.map((d) => (
            <label key={d.id} className="choice design">
              <input type="radio" name="design" checked={design === d.id} onChange={() => setDesign(d.id)} />
              <CardArt design={d.id} />
              <span className="small">{d.label}</span>
            </label>
          ))}
        </fieldset>
        <div>
          <label className="label" htmlFor="note">
            Your note
          </label>
          <textarea
            id="note"
            required
            maxLength={500}
            placeholder="Happy birthday from all of us!"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <p className="small soft">Encrypted. Only the person who opens the gift can read it.</p>
      </Screen>
    );
  }

  const part = amount.trim() ? parseDollars(amount) : 0n;
  if (step === 4 || part === null) {
    const check = () =>
      run(async () => {
        if (part === null) throw new Error("Type an amount like 25 or 12.50.");
        goTo(5);
      });
    return (
      <Screen
        {...frame}
        step={{ now: 4, of: STEPS }}
        onBack={() => goTo(3)}
        title="How much will you put in?"
        onSubmit={check}
        action={<button className="button">{amount.trim() ? "Next" : "Skip for now"}</button>}
      >
        <AmountField value={amount} onChange={setAmount} />
        <p className="soft centered">Encrypted before it leaves this browser. Friends never see it.</p>
        <Progress step={null} error={error} />
      </Screen>
    );
  }

  const forName = recipient!.kind === "handle" ? `@${recipient!.handle}` : recipient!.name;
  const card = { design, note: note.trim() };
  const wrap = () =>
    run(async (onStep) => {
      if (part) await requireDollars(part, onStep);
      const deadline = new Date(Date.now() + days * 86_400_000);
      const gift = await createGift({ stock: stock!, card: packCard(card), deadline, recipient: recipient! }, onStep);
      // The gift exists from here on, so a failed first contribution must not look like a failed gift.
      const paid = part
        ? await contribute(gift.id, part, forName, onStep).then(
            ({ credited }) => credited > 0n,
            (e) => {
              console.error(e);
              return false;
            },
          )
        : null;
      setCreated({ gift, part: paid === null ? "none" : paid ? "in" : "failed" });
    });
  return (
    <Screen
      {...frame}
      title="Ready to wrap?"
      onSubmit={wrap}
      action={
        <>
          <Progress step={progress} error={error} />
          <button className="button" disabled={isBusy}>
            Wrap it
          </button>
        </>
      }
    >
      <CardView card={card} forName={forName} />
      <dl className="facts-list">
        <div>
          <dt>Inside</dt>
          <dd>
            {STOCKS[stock!].company} <span className="soft">only you know</span>
          </dd>
        </div>
        <div>
          <dt>Your part</dt>
          <dd>{part ? <>${amount.trim()} <span className="soft">only you see it</span></> : "Not yet"}</dd>
        </div>
        <div>
          <dt>
            <label htmlFor="days">Open within</label>
          </dt>
          <dd>
            <select id="days" value={days} onChange={(e) => setDays(Number(e.target.value))} disabled={isBusy}>
              {DURATIONS.map((d) => (
                <option key={d.days} value={d.days}>
                  {d.label}
                </option>
              ))}
            </select>
          </dd>
        </div>
      </dl>
      <p className="small soft">Not opened by then? Everyone can take back exactly what they put in.</p>
    </Screen>
  );
}

function Ready({ gift, part }: { gift: CreatedGift; part: "in" | "failed" | "none" }) {
  return (
    <Screen
      title={`Gift for ${gift.forName} is wrapped`}
      action={
        <>
          <CopyLink path={gift.contributePath} label="Copy link for friends" primary />
          {part === "in" ? (
            <Link className="button quiet" href={`/gift/${gift.id}`}>
              Done
            </Link>
          ) : (
            <Link className="button quiet" href={gift.contributePath}>
              Add your part
            </Link>
          )}
        </>
      }
    >
      <Tick />
      {part === "in" && <p>Your part is in. Now ask friends to chip in.</p>}
      {part === "none" && <p>It is empty for now. Ask friends to chip in, or add your part first.</p>}
      {part === "failed" && (
        <p className="error">The gift is ready, but your part could not be confirmed. Check your balance, then add it again.</p>
      )}
      <p className="soft">
        {gift.openPath
          ? `When everyone is in, get the gift link for ${gift.forName} from My gifts.`
          : `It shows up on the home screen of ${gift.forName} after the first contribution.`}
      </p>
      {!gift.cardSaved && <p className="error">The card could not be saved. The gift itself is fine.</p>}
    </Screen>
  );
}
