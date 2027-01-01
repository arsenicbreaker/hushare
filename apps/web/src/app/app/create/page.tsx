"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CardArt, CardView } from "@/components/card";
import { useAction, useFragment, useSession, useSpendable } from "@/components/hooks";
import { Icon } from "@/components/icons";
import { RecipientScanner } from "@/components/recipient-scanner";
import { AmountField, isPayable, Screen, Tick, useStepFocus } from "@/components/screen";
import { Select } from "@/components/select";
import { StockPicker } from "@/components/stock-picker";
import { Door } from "@/components/toy";
import { TxSteps } from "@/components/tx-steps";
import { CopyLink, Progress, StockMark } from "@/components/ui";
import { enterAsGuest, rememberPage } from "@/lib/account";
import { contribute, createGift, lookupHandle, type CreatedGift, type Recipient } from "@/lib/actions";
import { PRIVY_APP_ID } from "@/lib/config";
import { parseDollars } from "@/lib/money";
import { DESIGNS, packCard, type Design } from "@hushare/shared/card";
import { STOCKS } from "@hushare/shared/stocks";
import { normalizeHandle } from "@hushare/shared/keys";

const DURATIONS = [
  { label: "15 minutes", hint: "To try out refunds", value: 15 / 1440 },
  { label: "1 day", value: 1 },
  { label: "3 days", value: 3 },
  { label: "1 week", value: 7 },
  { label: "4 weeks", value: 28 },
];

const STEPS = 5;

/** A name makes a gift by link. An @handle locks the gift to its owner. */
function readRecipient(to: string): Recipient | null {
  const name = to.trim();
  if (!name.startsWith("@")) return name ? { kind: "link", name } : null;
  const handle = normalizeHandle(name);
  return handle ? { kind: "handle", handle } : null;
}

const NOTE_LIMIT = 500;

export default function Create() {
  const router = useRouter();
  const [to, setTo] = useState("");
  const [stock, setStock] = useState<number | null>(null);
  const [design, setDesign] = useState<Design>("birthday");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [days, setDays] = useState(7);
  const [created, setCreated] = useState<{ gift: CreatedGift; part: "in" | "failed" | "none" } | null>(null);
  const session = useSession();
  const spendable = useSpendable(); // Read from the first step on, so it is known by the fourth.
  const { step: progress, error, run, isBusy, clear } = useAction();

  useEffect(() => {
    const prefill = new URLSearchParams(window.location.search).get("to");
    if (prefill) setTo((current) => current || prefill);
  }, []);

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
  const frame = { step: { now: step, of: STEPS }, onBack: isBusy ? undefined : () => (step > 1 ? goTo(step - 1) : router.push("/app")) };
  const next = (isReady: boolean) => (
    <button className="button" disabled={isBusy || !isReady}>
      Next
    </button>
  );

  if (step === 1) {
    const check = () =>
      run(async (onStep) => {
        if (recipient?.kind === "handle") {
          onStep(`Looking for @${recipient.handle}`);
          if (!(await lookupHandle(recipient.handle))) {
            throw new Error(`Nobody uses @${recipient.handle} yet. Type their name without the @ to send a link instead.`);
          }
        }
        goTo(2);
      });
    return (
      <Screen {...frame} title="Who is it for?" onSubmit={check} action={next(recipient !== null)}>
        <div className="recipient-field">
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
          <RecipientScanner disabled={isBusy} onRecipient={(handle) => { clear(); setTo(handle); }} />
        </div>
        <p className="soft">
          {to.trim().startsWith("@")
            ? recipient
              ? "Only the owner of this handle can open the gift."
              : "Handles have 3 to 20 letters, numbers or underscores."
            : "With a name, you hold the link that opens the gift, so friends have to trust you. With an @handle, only they can open it."}
        </p>
        {session === "out" && (
          <p className="small soft">
            No login needed, $500 demo dollars ready.{" "}
            {PRIVY_APP_ID && (
              <>
                <Link href="/app/login" onClick={rememberPage}>
                  Log in
                </Link>{" "}
                or{" "}
              </>
            )}
            <Link href="/app/restore" onClick={rememberPage}>
              Restore an account
            </Link>
          </p>
        )}
        <Progress step={progress} error={error} />
        <Door name="hush-wrap" />
      </Screen>
    );
  }

  if (step === 2) {
    return (
      <Screen
        {...frame}
        title="What goes inside?"
        onSubmit={() => goTo(3)}
        action={next(stock !== null)}
      >
        <StockPicker value={stock} onChange={setStock} />
      </Screen>
    );
  }

  if (step === 3) {
    return (
      <Screen {...frame} title="Add a card" onSubmit={() => goTo(4)} action={next(note.trim() !== "")}>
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
            maxLength={NOTE_LIMIT}
            placeholder="Happy birthday from all of us!"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <p className="small soft">
          Encrypted. Only the person who opens the gift can read it.
          {note.length > NOTE_LIMIT - 100 && ` ${NOTE_LIMIT - note.length} characters left.`}
        </p>
      </Screen>
    );
  }

  const part = amount.trim() ? parseDollars(amount) : 0n;
  const isSkipped = !amount.trim();
  if (step === 4 || (!isSkipped && !isPayable(amount, spendable))) {
    return (
      <Screen
        {...frame}
        step={{ now: 4, of: STEPS }}
        onBack={() => goTo(3)}
        title="How much will you put in?"
        onSubmit={() => goTo(5)}
        action={
          <button className="button" disabled={!isSkipped && !isPayable(amount, spendable)}>
            {isSkipped ? "Skip for now" : "Next"}
          </button>
        }
      >
        <AmountField value={amount} spendable={spendable} onChange={setAmount} />
        <p className="soft centered">Encrypted before it leaves this browser. Friends never see it.</p>
      </Screen>
    );
  }

  const forName = recipient!.kind === "handle" ? `@${recipient!.handle}` : recipient!.name;
  const card = { design, note: note.trim() };
  const wrap = () =>
    run(async (onStep) => {
      if (session === "out") enterAsGuest();

      const deadline = new Date(Date.now() + days * 86_400_000);
      const gift = await createGift({ stock: stock!, card: packCard(card), deadline, recipient: recipient!, initialAmount: part || undefined }, onStep);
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
          {progress && <TxSteps step={progress} />}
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
          <dd className="with-coin">
            <span>
              {STOCKS[stock!].company} <span className="soft">only you know</span>
            </span>
            <StockMark index={stock!} />
          </dd>
        </div>
        <div>
          <dt>Your part</dt>
          <dd>{part ? <>${amount.trim()} <span className="soft">only you see it</span></> : "Not yet"}</dd>
        </div>
        <div>
          <dt id="within">Open within</dt>
          <dd>
            <Select labelId="within" options={DURATIONS} value={days} onChange={setDays} disabled={isBusy} />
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
            <Link className="button quiet" href={`/app/gift/${gift.code}`}>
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
          ? `When everyone is in, get the gift link for ${gift.forName} from Gifts in the menu.`
          : `It shows up on the home screen of ${gift.forName} after the first contribution.`}
      </p>
    </Screen>
  );
}
