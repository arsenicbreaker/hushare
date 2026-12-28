"use client";
import { useEffect, useRef, type CSSProperties } from "react";

/**
 * A heading whose words rise out of their own line, one after the other. A line break in the text
 * stays one. The words are there from the start: only a heading that is still below the window is
 * put away, so it can come up when it scrolls into view. Without JavaScript nothing is ever hidden.
 */
export function Reveal({ as: Tag = "h2", text, className }: { as?: "h1" | "h2"; text: string; className?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const element = heading.current;
    if (!element || Tag === "h1") return; // The title of the page moves in by itself, see landing.css.
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isBelow = !entry.isIntersecting && entry.boundingClientRect.top > 0;
        element.classList.toggle("waits", isBelow);
        if (!isBelow) observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [Tag]);

  let count = 0;
  return (
    <Tag ref={heading} aria-label={text.replace("\n", " ")} className={className ? `reveal ${className}` : "reveal"}>
      {text.split("\n").map((line, i) => (
        <span key={i} className="line" aria-hidden>
          {line.split(" ").map((word, j) => (
            <span key={j}>
              {j > 0 && " "}
              <span className="word">
                <span style={{ "--i": count++ } as CSSProperties}>{word}</span>
              </span>
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}
