import { describe, expect, it } from "vitest";

import { morningText, type MorningAdept } from "./morning";

const quiet: MorningAdept = {
  name: "Erik",
  checkins: [],
  unread: 0,
  feedback: [],
};

describe("morningText", () => {
  it("blir inget mejl när inget hänt", () => {
    expect(
      morningText({
        coachName: "Alexander Lindblom",
        adepts: [quiet],
        todayPasses: 4,
        today: "2026-12-04",
      }),
    ).toBeNull();
  });

  it("tar med olästa och skattade pass, men inte adepter utan nyheter", () => {
    const text = morningText({
      coachName: "Alexander Lindblom",
      adepts: [
        quiet,
        {
          name: "Anna",
          checkins: [],
          unread: 2,
          feedback: [
            { title: "Tröskel 3×12", sessionRpe: 7, hardestRpe: 8 },
            { title: "Distans", sessionRpe: 3, hardestRpe: null },
          ],
        },
      ],
      todayPasses: 1,
      today: "2026-12-04",
    });
    expect(text).toBe(
      [
        "God morgon Alexander.",
        "Anna\n2 olästa meddelanden.\nSkattade Tröskel 3×12: RPE 7 för passet, 8 på tyngsta repetitionen.\nSkattade Distans: RPE 3 för passet.",
        "I dag ligger 1 pass i kalendern hos dina adepter.",
      ].join("\n\n"),
    );
  });
});
