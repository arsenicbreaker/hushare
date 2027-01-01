import { useId, type ReactNode } from "react";

/*
 * Two-layer icons on a 32 px grid: a see-through `back` and a solid `front`. `cut` cuts into the front.
 * They always sit beside words, so they are hidden from screen readers.
 */
type Layers = { back?: ReactNode; front: ReactNode; cut?: ReactNode };

const line = (d: string, width = 3) => (
  <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);
const slit = (d: string, width = 2.4) => (
  <path d={d} fill="none" stroke="#000" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);
const box = (x: number, y: number, width: number, height: number, rx: number) => <rect {...{ x, y, width, height, rx }} />;
const dot = (cx: number, cy: number, r: number) => <circle {...{ cx, cy, r }} />;

const ICONS = {
  home: { back: box(6.5, 11, 19, 17, 5.5), front: <>{line("M5 14.6 14 6.7a3 3 0 0 1 4 0l9 7.9", 4)}{box(12.6, 18, 6.8, 10, 2.8)}</> },
  gift: {
    back: box(5.5, 13, 21, 16, 5),
    front: (
      <>
        {box(3, 9.8, 26, 7, 3)}
        {box(13.6, 10, 4.8, 19, 1.4)}
        {line("M16 9.6C11 10 7.6 7.900 8.600 5.300S14.400 3.400 16 9.600C17.600 3.400 22.400 2.700 23.400 5.300S21 10 16 9.600Z", 2.7)}
      </>
    ),
  },
  at: { back: dot(16, 16, 5.2), front: line("M21.200 16a5.200 5.200 0 1 1-10.400 0 5.200 5.200 0 0 1 10.400 0Zm0-5.200v6.700a3.500 3.500 0 0 0 7 0V16a12.200 12.200 0 1 0-4.800 9.700", 2.9) },
  wallet: { back: box(3.5, 8, 25, 19.5, 5.5), front: <>{line("M8 7.200 20.500 4.600", 3.4)}{box(16.5, 13.8, 13, 8, 3.4)}</>, cut: dot(21.4, 17.8, 1.6) },
  person: { back: <path d="M16 18.500c6.200 0 10.500 2.900 10.500 6.900 0 2.200-1.700 3.600-4.200 3.600H9.700c-2.500 0-4.200-1.400-4.200-3.600 0-4 4.300-6.900 10.500-6.900Z" />, front: dot(16, 9.8, 6.3) },
  key: { back: dot(10.5, 21.5, 7.5), front: <>{dot(10.5, 21.5, 3)}{line("M16 16 26.500 5.500M21.500 10.500l4 4", 3.4)}</> },
  help: { back: dot(16, 16, 13), front: <>{line("M12.200 12.400a3.900 3.900 0 1 1 5.900 3.400c-1.400.8-2.100 1.500-2.100 2.900", 3)}{dot(16, 23, 1.9)}</> },
  exit: { back: box(4, 4.5, 15, 23, 5), front: line("M13 16h14.500M22 10l6 6-6 6", 3.4) },
  eye: { back: <path d="M16 6.500c7 0 11.500 5.200 13 8.200a3 3 0 0 1 0 2.600c-1.500 3-6 8.200-13 8.200s-11.500-5.200-13-8.200a3 3 0 0 1 0-2.600c1.500-3 6-8.200 13-8.200Z" />, front: dot(16, 16, 5.6), cut: dot(17.8, 14.2, 1.6) },
  hide: { back: <path d="M16 6.500c7 0 11.500 5.200 13 8.200a3 3 0 0 1 0 2.600c-1.500 3-6 8.200-13 8.200s-11.500-5.200-13-8.200a3 3 0 0 1 0-2.600c1.500-3 6-8.200 13-8.200Z" />, front: line("M6 26 26 6", 3.4) },
  lock: { back: line("M10.200 15v-4.200a5.800 5.800 0 0 1 11.600 0V15", 3.4), front: box(5.5, 13, 21, 16, 5.6), cut: slit("M16 19.600v3", 3) },
  link: { back: line("M17.500 21.500l-3.200 3.200a5.200 5.200 0 0 1-7.400-7.400l3.600-3.600a5.200 5.200 0 0 1 7.400 0", 3.4), front: line("M14.500 10.500l3.200-3.200a5.200 5.200 0 0 1 7.400 7.400l-3.600 3.600a5.200 5.200 0 0 1-7.400 0", 3.4) },
  people: { back: <>{dot(21.5, 10.5, 4.7)}<path d="M21.500 17c4.700 0 7.500 2.500 7.500 5.600 0 2-1.400 3.400-3.500 3.400h-8Z" /></>, front: <>{dot(11.5, 10.5, 5.6)}<path d="M11.500 18c5.300 0 8.700 2.700 8.700 6 0 2.300-1.600 3.700-3.900 3.700H6.700c-2.300 0-3.900-1.400-3.900-3.700 0-3.300 3.400-6 8.700-6Z" /></> },
  dollar: { back: dot(16, 16, 13), front: line("M20.200 11.700c-.7-1.500-2.200-2.300-4.200-2.300-2.500 0-4.200 1.200-4.200 3.200 0 4.500 8.600 2.300 8.600 6.900 0 2-1.800 3.200-4.400 3.200-2.200 0-3.800-.9-4.500-2.500M16 7v18", 2.6) },
  undo: { back: dot(16, 16, 13), front: <>{line("M10.400 12.400a6.800 6.800 0 1 1-1.100 5.100", 3)}{line("M9.600 8.600v4.300h4.300", 3)}</> },
  globe: { back: dot(16, 16, 13), front: line("M3.800 16h24.400M16 3.500c3.500 3.500 5 7.700 5 12.500s-1.500 9-5 12.500c-3.500-3.500-5-7.700-5-12.500s1.500-9 5-12.500Z", 2.4) },
  search: { back: dot(14, 14, 9.5), front: <>{line("M14 4.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19Z", 3)}{line("m21.500 21.500 6 6", 3.8)}</> },
  check: { front: line("m6.800 16.800 6.200 6 12.200-13", 3.8) },
  close: { front: line("m8 8 16 16M24 8 8 24", 3) },
  install: { back: box(7, 2.5, 18, 27, 5), front: line("M16 8v12M10.800 15.200 16 20.400l5.200-5.200", 3.2) },
  plus: { front: line("M16 6.500v19M6.500 16h19", 3.8) },
  updown: { front: line("m9.600 12.400 6.400-6.400 6.400 6.400M9.600 19.600l6.400 6.400 6.400-6.400", 3.2) },
  down: { front: line("m8.400 12.400 7.600 7.600 7.600-7.600", 3.6) },
  back: { front: line("M19.600 6.800 10.800 16l8.800 9.200", 3.6) },
  next: { front: line("M12.400 6.800 21.200 16l-8.800 9.200", 3.6) },
  arrow: { front: line("M6 16h19.400M17.600 7.800l8 8.200-8 8.200", 3.4) },
  erase: { back: <path d="M11.500 6.500h12a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-12a4 4 0 0 1-3-1.400l-5.200-6.200a3 3 0 0 1 0-3.800l5.200-6.200a4 4 0 0 1 3-1.400Z" />, front: line("m14 12.500 7 7m0-7-7 7", 2.8) },
  share: { back: line("M7 16v8.5A3.5 3.5 0 0 0 10.5 28h11a3.5 3.5 0 0 0 3.5-3.5V16", 3.4), front: <>{line("M16 20V5", 3.4)}{line("M10.5 10.5 16 5l5.5 5.5", 3.4)}</> },
  qr: { back: <>{box(5, 5, 9, 9, 2.5)}{box(18, 5, 9, 9, 2.5)}{box(5, 18, 9, 9, 2.5)}</>, front: <>{box(18, 18, 4, 4, 1)}{box(23, 23, 4, 4, 1)}{box(23, 18, 4, 4, 1)}{box(18, 23, 4, 4, 1)}</> },
  scan: { back: <>{box(9, 9, 6, 6, 1.2)}{box(17, 9, 6, 6, 1.2)}{box(9, 17, 6, 6, 1.2)}{box(17, 17, 3, 3, 0.7)}{box(20, 20, 3, 3, 0.7)}</>, front: line("M4 11V7a3 3 0 0 1 3-3h4M21 4h4a3 3 0 0 1 3 3v4M28 21v4a3 3 0 0 1-3 3h-4M11 28H7a3 3 0 0 1-3-3v-4", 2.8) },
} satisfies Record<string, Layers>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const id = useId();
  const { back, front, cut }: Layers = ICONS[name];
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" aria-hidden>
      {cut && (
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
          <path fill="#fff" d="M0 0h32v32H0z" />
          <g fill="#000">{cut}</g>
        </mask>
      )}
      {back && <g opacity="0.4">{back}</g>}
      <g mask={cut ? `url(#${id})` : undefined}>{front}</g>
    </svg>
  );
}

/** An icon on a violet block, like an app icon. */
export const IconTile = ({ name }: { name: IconName }) => (
  <span className="app-tile" aria-hidden>
    <Icon name={name} size={26} />
  </span>
);
