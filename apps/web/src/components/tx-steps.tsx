"use client";
import { Icon } from "./icons";

const STAGES = ["Encrypting", "Sending", "Confirming", "Done"] as const;

function stageIndex(step: string | null, done?: boolean): number {
  if (done) return 3;
  if (!step) return -1;
  if (/checking|reading what is inside|confirm/i.test(step)) return 2;
  if (/putting|slipping|untying|cancelling|sending/i.test(step)) return 1;
  return 0;
}

/** Compact four-stage tracker for client encryption, submission, and confirmation. */
export function TxSteps({ step, done = false }: { step: string | null; done?: boolean }) {
  const active = stageIndex(step, done);
  if (active < 0) return null;
  return (
    <ol className="tx-steps" aria-label="Transaction progress">
      {STAGES.map((label, index) => {
        const state = done || index < active ? "done" : index === active ? "active" : "pending";
        return (
          <li key={label} className={`tx-step tx-step-${state}`} aria-current={state === "active" ? "step" : undefined}>
            <span className="tx-step-dot" aria-hidden>
              {state === "done" ? <Icon name="check" size={12} /> : <span />}
            </span>
            <span className="tx-step-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
