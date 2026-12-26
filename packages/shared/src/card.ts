/** Card fronts. The choice is encrypted together with the note, so only the recipient sees it. */
export const DESIGNS = [
  { id: "birthday", label: "Birthday" },
  { id: "new-year", label: "New Year" },
  { id: "wedding", label: "Wedding" },
  { id: "thanks", label: "Thank you" },
] as const;

export type Design = (typeof DESIGNS)[number]["id"];

export interface Card {
  design: Design;
  note: string;
}

export const packCard = (card: Card): string => JSON.stringify(card);

/** The text comes from another person, so anything unexpected is shown as a plain note. */
export function unpackCard(text: string): Card {
  try {
    const { design, note } = JSON.parse(text);
    if (typeof note === "string" && DESIGNS.some((d) => d.id === design)) return { design, note };
  } catch {
    // Cards made before designs existed are plain text.
  }
  return { design: "birthday", note: text };
}
