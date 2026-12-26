/** Small line icons, drawn on a 24 px grid. They always sit beside words, so they are hidden from screen readers. */
const PATHS = {
  gift: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-6-4-3.500-4S12 7 12 7zM12 7c5 0 6-4 3.500-4S12 7 12 7z",
  at: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM16 8v5.500a2.500 2.500 0 0 0 5 0V12a9 9 0 1 0-3.500 7.100",
  eye: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  back: "M15 5l-7 7 7 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  erase: "M9 6h11v12H9l-6-6zM12.500 9.500l5 5M17.500 9.500l-5 5",
};

export const Icon = ({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[name]} />
  </svg>
);
