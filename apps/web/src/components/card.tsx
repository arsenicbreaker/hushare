import { DESIGNS, type Card, type Design } from "@hushare/shared/card";

/** All pictures share one file, so loading it does not tell the host which card was picked. */
export const CardArt = ({ design }: { design: Design }) => (
  <span
    className="art"
    style={{ backgroundPositionY: `${(DESIGNS.findIndex((d) => d.id === design) / (DESIGNS.length - 1)) * 100}%, 0` }}
    aria-hidden
  />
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
