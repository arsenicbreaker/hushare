import type { ReactNode } from "react";
import type { Card, Design } from "@hushare/shared/card";

/** Silver for the front shapes, steel for the ones behind. Both are defined in CardArt. */
const SILVER = "url(#card-silver)";
const STEEL = "url(#card-steel)";
const NIGHT = "#12191d";

const SPARKS = [
  { x: 74, y: 48, r: 27, color: SILVER },
  { x: 166, y: 38, r: 21, color: STEEL },
  { x: 124, y: 86, r: 16, color: SILVER },
];
const TURNS = [0, 45, 90, 135, 180, 225, 270, 315];

const ART: Record<Design, ReactNode> = {
  birthday: (
    <>
      <path d="M98 36v22M120 30v28M142 36v22" stroke={STEEL} strokeWidth="6" strokeLinecap="round" />
      <path d="M98 16c5 6 6 9 6 11a6 6 0 0 1-12 0c0-2 1-5 6-11zM120 10c5 6 6 9 6 11a6 6 0 0 1-12 0c0-2 1-5 6-11zM142 16c5 6 6 9 6 11a6 6 0 0 1-12 0c0-2 1-5 6-11z" fill="#fff" />
      <rect x="66" y="56" width="108" height="50" rx="10" fill={STEEL} />
      <path d="M66 74c9 12 18 12 27 0s18 12 27 0 18 12 27 0 18 12 27 0V66a10 10 0 0 0-10-10H76a10 10 0 0 0-10 10z" fill={SILVER} />
      <rect x="50" y="104" width="140" height="7" rx="3.5" fill={SILVER} />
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
      <circle cx="98" cy="70" r="32" stroke={SILVER} />
      <circle cx="142" cy="70" r="32" stroke={STEEL} />
      <path d="M109 40a32 32 0 0 1 21 30" stroke={SILVER} />
      <path d="M133 16l9 11 9-11-5-6h-8z" fill="#fff" stroke="none" />
    </g>
  ),
  thanks: (
    <>
      <path d="M120 62v52M120 98c-16 2-26-6-28-18 16-2 26 6 28 18zM120 90c14 2 24-6 26-16-14-2-24 6-26 16z" fill={STEEL} stroke={STEEL} strokeWidth="5" strokeLinejoin="round" />
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <ellipse key={turn} cx="120" cy="22" rx="12" ry="17" fill={SILVER} transform={`rotate(${turn} 120 42)`} />
      ))}
      <circle cx="120" cy="42" r="10" fill={NIGHT} />
    </>
  ),
};

export const CardArt = ({ design }: { design: Design }) => (
  <svg className="art" viewBox="0 0 240 124" aria-hidden>
    {/* Sized to the drawing, because a straight stroke has no box of its own to fill. */}
    <defs>
      <linearGradient id="card-silver" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="180" y2="124">
        <stop stopColor="#fff" />
        <stop offset="1" stopColor="#c3ced4" />
      </linearGradient>
      <linearGradient id="card-steel" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="180" y2="124">
        <stop stopColor="#a9b6bd" />
        <stop offset="1" stopColor="#6f7d85" />
      </linearGradient>
    </defs>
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
