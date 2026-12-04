import "server-only";

import { createClient } from "@supabase/supabase-js";

import { isEmailConfigured, sendEmail } from "@/lib/email/send";
import { routes } from "@/lib/routes";
import { addDays, todayIso } from "@/lib/season/season";
import { SUPABASE_URL } from "@/lib/supabase/env";
import { toCheckin } from "@/lib/training/queries";
import type { AdeptCheckinRow, Database } from "@/lib/types/database";

import { morningText, type MorningAdept } from "./morning";

/**
 * Skickar morgonmejlet till varje coach som har något att läsa.
 *
 * Körs av ett schemalagt anrop utan inloggad användare, så frågorna går med
 * service-nyckeln förbi RLS. Därför grupperas allt på adeptens coach_id: en
 * coach får bara sina egna adepter.
 */

type Admin = ReturnType<typeof createClient<Database>>;

// PostgREST lämnar högst 1000 rader per anrop.
const PAGE = 1000;

async function allRows<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}

export type MorningResult = {
  sent: number;
  /** Coacher utan något att läsa i dag. */
  quiet: number;
  failed: string[];
};

export async function sendMorningSummaries(
  serviceKey: string,
  origin: string,
): Promise<MorningResult> {
  const result: MorningResult = { sent: 0, quiet: 0, failed: [] };
  if (!isEmailConfigured()) {
    result.failed.push("Mejl är inte inställt.");
    return result;
  }
  const db: Admin = createClient<Database>(SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const today = todayIso();
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();

  const [coaches, adepts, checkins, unread, feedback, workouts] =
    await Promise.all([
      allRows<{ id: string; full_name: string | null; email: string | null }>(
        (a, b) =>
          db
            .from("profiles")
            .select("id, full_name, email")
            .eq("role", "coach")
            .order("id")
            .range(a, b),
      ),
      allRows<{ id: string; full_name: string; coach_id: string }>((a, b) =>
        db
          .from("adepts")
          .select("id, full_name, coach_id")
          .not("coach_id", "is", null)
          .order("id")
          .range(a, b),
      ),
      allRows<AdeptCheckinRow>((a, b) =>
        db
          .from("adept_checkins")
          .select("*")
          .gte("performed_on", addDays(today, -60))
          .order("id")
          .range(a, b),
      ),
      allRows<{ adept_id: string; sender_id: string }>((a, b) =>
        db
          .from("coach_messages")
          .select("adept_id, sender_id")
          .is("read_at", null)
          .order("id")
          .range(a, b),
      ),
      allRows<{
        adept_id: string;
        session_rpe: number;
        hardest_rpe: number | null;
        workout: { title: string } | null;
      }>((a, b) =>
        db
          .from("workout_feedback")
          .select("adept_id, session_rpe, hardest_rpe, workout:workouts(title)")
          .gte("updated_at", since)
          .order("workout_id")
          .range(a, b),
      ),
      allRows<{ adept_id: string }>((a, b) =>
        db
          .from("workouts")
          .select("adept_id")
          .eq("scheduled_for", today)
          .order("id")
          .range(a, b),
      ),
    ]);

  for (const coach of coaches) {
    if (!coach.email) continue;
    const own = adepts
      .filter((a) => a.coach_id === coach.id)
      .sort((x, y) => x.full_name.localeCompare(y.full_name, "sv"));
    if (own.length === 0) continue;
    const ids = new Set(own.map((a) => a.id));

    const text = morningText({
      coachName: coach.full_name,
      today,
      todayPasses: workouts.filter((w) => ids.has(w.adept_id)).length,
      adepts: own.map(
        (a): MorningAdept => ({
          name: a.full_name,
          checkins: checkins
            .filter((c) => c.adept_id === a.id)
            .sort((x, y) => x.performed_on.localeCompare(y.performed_on))
            .map(toCheckin),
          // Coachens egna meddelanden är aldrig olästa för coachen.
          unread: unread.filter(
            (m) => m.adept_id === a.id && m.sender_id !== coach.id,
          ).length,
          feedback: feedback
            .filter((f) => f.adept_id === a.id)
            .map((f) => ({
              title: f.workout?.title ?? "ett pass",
              sessionRpe: Number(f.session_rpe),
              hardestRpe: f.hardest_rpe === null ? null : Number(f.hardest_rpe),
            })),
        }),
      ),
    });
    if (!text) {
      result.quiet += 1;
      continue;
    }
    const sent = await sendEmail({
      to: coach.email,
      subject: "Läget hos dina adepter i dag",
      text,
      action: {
        label: "Öppna översikten",
        href: `${origin}${routes.dashboard}`,
      },
    });
    if (sent.ok) result.sent += 1;
    else result.failed.push(`${coach.id}: ${sent.error}`);
  }
  return result;
}
