/**
 * Coachens morgonmejl: det som hänt hos adepterna sedan i går, kort.
 *
 * Samma konstateranden som "Värt en titt" på översikten – återhämtning under
 * adeptens vanliga nivå, belastning som skiljer sig mot månaden före,
 * olästa meddelanden – plus passen adepterna skattat det senaste dygnet.
 * Tävlingar och tysta adepter står kvar på översikten; de är inga nyheter
 * varje morgon. Finns inget att säga blir det inget mejl.
 *
 * Modulen är ren.
 */

import type { Checkin } from "@/lib/training/load";

import { loadAttention, recoveryAttention } from "./attention";

export type MorningFeedback = {
  title: string;
  sessionRpe: number;
  hardestRpe: number | null;
};

export type MorningAdept = {
  name: string;
  checkins: Checkin[];
  unread: number;
  feedback: MorningFeedback[];
};

const feedbackLine = (f: MorningFeedback) =>
  `Skattade ${f.title}: RPE ${f.sessionRpe} för passet${
    f.hardestRpe !== null ? `, ${f.hardestRpe} på tyngsta repetitionen` : ""
  }.`;

/** Raderna för en adept, viktigast först. Tom när inget hänt. */
export function morningLines(adept: MorningAdept, today: string): string[] {
  const lines: string[] = [];
  const recovery = recoveryAttention(adept.checkins, today);
  if (recovery) lines.push(recovery.text);
  const load = loadAttention(adept.checkins, today);
  if (load) lines.push(load.text);
  if (adept.unread > 0) {
    lines.push(
      `${adept.unread} ${adept.unread === 1 ? "oläst meddelande" : "olästa meddelanden"}.`,
    );
  }
  lines.push(...adept.feedback.map(feedbackLine));
  return lines;
}

/** Mejlets text, eller null när det inte finns något att säga. */
export function morningText(input: {
  coachName: string | null;
  adepts: MorningAdept[];
  todayPasses: number;
  today: string;
}): string | null {
  const sections = input.adepts
    .map((a) => ({ name: a.name, lines: morningLines(a, input.today) }))
    .filter((s) => s.lines.length > 0)
    .map((s) => [s.name, ...s.lines].join("\n"));
  if (sections.length === 0) return null;

  const first = input.coachName?.trim().split(/\s+/)[0];
  const passes =
    input.todayPasses > 0
      ? `I dag ligger ${input.todayPasses} pass i kalendern hos dina adepter.`
      : null;
  return [first ? `God morgon ${first}.` : "God morgon.", ...sections, passes]
    .filter(Boolean)
    .join("\n\n");
}
