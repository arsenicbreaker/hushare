/** Characters that move: strips of frames from `design/toys`, played forth and back. The numbers are the size of one frame. */
const LIVE = {
  cast: [1400, 483],
  trio: [900, 540],
  "hush-hi": [720, 702],
  "hush-shh": [760, 760],
  "hush-yay": [480, 566],
  "hush-look": [760, 589],
  "hush-wrap": [800, 615],
  jump: [520, 508],
  mail: [560, 546],
} satisfies Record<string, [number, number]>;

const FRAMES = 7;

export type LiveName = keyof typeof LIVE;

/** Decoration only, like `Toy`. It stands still for people who ask for less motion. */
export function Live({ name, className, lazy }: { name: LiveName; className?: string; lazy?: boolean }) {
  const [width, height] = LIVE[name];
  return (
    <span className={className ? `live ${className}` : "live"} style={{ aspectRatio: `${width} / ${height}` }}>
      <img src={`/toys/live-${name}.webp`} alt="" width={width * FRAMES} height={height} loading={lazy ? "lazy" : undefined} />
    </span>
  );
}
