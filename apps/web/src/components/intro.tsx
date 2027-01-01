"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useStepFocus } from "./screen";
import { Toy, type ToyName } from "./toy";

const SLIDES: { color: string; toy: ToyName; title: string; text: string }[] = [
  { color: "sun", toy: "hush-wrap", title: "Wrap a stock", text: "Pick a company they love, choose a card and write a few kind words." },
  { color: "sky", toy: "givers", title: "Chip in together", text: "Share one link with your friends. Everyone gives what they can." },
  { color: "lilac", toy: "hush-shh", title: "Hush, it's a secret", text: "Nobody sees who gave how much, or what is inside, until the gift is opened." },
  { color: "mint", toy: "opens", title: "Then the big reveal", text: "They open it with a link or their @handle. No crypto wallet needed." },
];

const SEEN = "hushare.intro";
const SWIPE = 48;

/** A short tour before the welcome screen. It shows once in a tab, and only to people without an account. */
export function Intro({ children }: { children: ReactNode }) {
  // Only drawn in the browser, after the session is known, so there is no server copy to match.
  const [slide, setSlide] = useState(() => (sessionStorage.getItem(SEEN) ? SLIDES.length : 0));
  const start = useRef<number | null>(null);
  useStepFocus(slide);
  useEffect(() => {
    if (slide >= SLIDES.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sessionStorage.setItem(SEEN, "1");
        setSlide(SLIDES.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slide]);
  if (slide >= SLIDES.length) return children;

  const go = (to: number) => {
    if (to >= SLIDES.length) sessionStorage.setItem(SEEN, "1");
    setSlide(Math.max(to, 0));
  };
  const { color, toy, title, text } = SLIDES[slide]!;
  const isLast = slide === SLIDES.length - 1;
  return (
    <section
      className={`screen intro ${color}`}
      aria-label="How Hushare works"
      onTouchStart={(e) => (start.current = e.touches.length === 1 ? e.touches[0]!.clientX : null)}
      onTouchEnd={(e) => {
        const moved = start.current === null ? 0 : e.changedTouches[0]!.clientX - start.current;
        start.current = null;
        // A swipe never leaves the tour by accident. Only the buttons do.
        if (moved < -SWIPE && !isLast) go(slide + 1);
        if (moved > SWIPE) go(slide - 1);
      }}
    >
      <div className="intro-top">
        <img src="/logo.svg" alt="Hushare" width="156" height="37" />
        <button type="button" className="skip" onClick={() => go(SLIDES.length)}>
          Skip
        </button>
      </div>
      <div className="intro-stage" key={toy}>
        <Toy name={toy} />
      </div>
      <div className="intro-sheet">
        <div key={title} className="intro-words">
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
        <span className="intro-dots" role="img" aria-label={`Step ${slide + 1} of ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <i key={s.title} className={i === slide ? "now" : undefined} />
          ))}
        </span>
        <button type="button" className="button" onClick={() => go(slide + 1)}>
          {isLast ? "Get started" : "Next"}
        </button>
      </div>
      {/* The next pictures are ready before they are needed. */}
      <div hidden>
        {SLIDES.slice(slide + 1).map((s) => (
          <Toy key={s.toy} name={s.toy} />
        ))}
      </div>
    </section>
  );
}

/** The first thing the app shows. It stays until the account is known, then lifts by itself. */
export const Splash = ({ isReady }: { isReady: boolean }) => (
  <div className={isReady ? "splash done" : "splash"} role={isReady ? undefined : "status"} aria-hidden={isReady}>
    <div className="splash-stage">
      <i className="splash-aura" aria-hidden="true" />
      <Toy name="hush-hi" />
      <i className="splash-shadow" aria-hidden="true" />
    </div>
    <img className="splash-logo" src="/logo-white.svg" alt={isReady ? "" : "Hushare is loading"} width="196" height="47" />
    <div className="splash-bar" aria-hidden="true">
      <i />
    </div>
  </div>
);
