import type { ReactNode } from "react";
import type { Card, Design } from "@hushare/shared/card";

const SPARKS = [
  { x: 74, y: 44, r: 26, color: "var(--paper)" },
  { x: 166, y: 34, r: 20, color: "var(--ground)" },
  { x: 122, y: 78, r: 16, color: "#fff" },
];
const TURNS = [0, 45, 90, 135, 180, 225, 270, 315];

const ART: Record<Design, ReactNode> = {
  birthday: (
    <>
      <path d="M98 34v22M120 28v28M142 34v22" stroke="var(--ribbon)" strokeWidth="7" strokeLinecap="round" />
      <path d="M98 24v0M120 18v0M142 24v0" stroke="var(--ground)" strokeWidth="11" strokeLinecap="round" />
      <rect x="66" y="56" width="108" height="50" rx="10" fill="#fff" />
      <path d="M66 74c9 12 18 12 27 0s18 12 27 0 18 12 27 0 18 12 27 0V66a10 10 0 0 0-10-10H76a10 10 0 0 0-10 10z" fill="var(--ribbon)" />
      <rect x="50" y="104" width="140" height="8" rx="4" fill="var(--ink)" />
    </>
  ),
  "new-year": SPARKS.map(({ x, y, r, color }) => (
    <g key={x} stroke={color} strokeWidth="5" strokeLinecap="round" transform={`translate(${x} ${y})`}>
      {TURNS.map((turn) => (
        <path key={turn} d={`M0 ${-r * 0.4}V${-r}`} transform={`rotate(${turn})`} />
      ))}
    </g>
  )),
  wedding: (
    <g fill="none" strokeWidth="9">
      <circle cx="98" cy="68" r="32" stroke="var(--ribbon)" />
      <circle cx="142" cy="68" r="32" stroke="var(--paper)" />
      <path d="M109 38a32 32 0 0 1 21 30" stroke="var(--ribbon)" />
      <path d="M133 14l9 11 9-11-5-6h-8z" fill="var(--paper)" stroke="none" />
    </g>
  ),
  thanks: (
    <>
      <path d="M120 62v52M120 98c-16 2-26-6-28-18 16-2 26 6 28 18zM120 90c14 2 24-6 26-16-14-2-24 6-26 16z" fill="#1d6b4f" stroke="#1d6b4f" strokeWidth="5" strokeLinejoin="round" />
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <ellipse key={turn} cx="120" cy="22" rx="12" ry="17" fill="var(--paper)" transform={`rotate(${turn} 120 42)`} />
      ))}
      <circle cx="120" cy="42" r="11" fill="var(--ground)" />
    </>
  ),
};

export const CardArt = ({ design }: { design: Design }) => (
  <svg className={`art ${design}`} viewBox="0 0 240 124" aria-hidden>
    {ART[design]}
  </svg>
);

export function CardView({ card, forName }: { card: Card; forName?: string }) {
  return (
    <figure className="card">
      <CardArt design={card.design} />
      <figcaption>
        {forName && <b>For {forName}</b>}
        <blockquote>{card.note}</blockquote>
      </figcaption>
    </figure>
  );
}
