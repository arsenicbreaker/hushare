import { describe, expect, it } from "vitest";
import { packCard, unpackCard } from "./card";

describe("cards", () => {
  it("keeps the design and the note", () => {
    const card = { design: "wedding", note: 'To "both" of you 🎂' } as const;
    expect(unpackCard(packCard(card))).toEqual(card);
  });

  it("shows anything else as a plain note", () => {
    for (const text of ["Happy birthday!", "42", "null", '{"design":"nope","note":"hi"}', '{"design":"wedding"}']) {
      expect(unpackCard(text)).toEqual({ design: "birthday", note: text });
    }
  });
});
