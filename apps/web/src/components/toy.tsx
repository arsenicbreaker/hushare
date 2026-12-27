/** Our own characters, rendered from `design/toys`. The numbers are the size of each file. */
const TOYS = {
  cast: [2200, 753],
  trio: [1300, 772],
  "hush-hi": [720, 701],
  "hush-shh": [900, 926],
  "hush-yay": [900, 783],
  "hush-look": [800, 626],
  "hush-wrap": [1000, 760],
  givers: [1100, 740],
  opens: [1100, 768],
  jump: [800, 705],
  mail: [700, 700],
  gift: [500, 500],
  star: [220, 220],
  heart: [220, 220],
  coin: [220, 220],
  "coin-mint": [220, 220],
} satisfies Record<string, [number, number]>;

export type ToyName = keyof typeof TOYS;

/** Decoration only: the words beside it say the same, so screen readers skip it. */
export function Toy({ name, className, lazy }: { name: ToyName; className?: string; lazy?: boolean }) {
  const [width, height] = TOYS[name];
  return (
    <img
      src={`/toys/${name}.webp`}
      alt=""
      width={width}
      height={height}
      className={className ? `toy ${className}` : "toy"}
      loading={lazy ? "lazy" : undefined}
    />
  );
}

/** A character that takes the room the words leave, and goes away when there is none. */
export const Door = ({ name }: { name: ToyName }) => (
  <div className="door">
    <Toy name={name} />
  </div>
);

const RAIN: ToyName[] = ["star", "coin", "heart", "coin-mint", "star", "heart", "coin", "coin-mint", "star", "heart"];

/** Falls once, when a gift opens. */
export const Confetti = () => (
  <div className="confetti" aria-hidden>
    {RAIN.map((name, i) => (
      <Toy key={i} name={name} />
    ))}
  </div>
);
