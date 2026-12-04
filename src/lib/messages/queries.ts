import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { CoachMessageRow, WorkoutFeedbackRow } from "@/lib/types/database";

// Passet ett meddelande gäller följer med, så att tråden kan länka dit.
const COLUMNS =
  "id, adept_id, sender_id, body, read_at, workout_id, session_id, call_id, created_at, workout:workouts(title, scheduled_for)";

/**
 * Tråden för en adept, äldst först så att den läses uppifrån och ned. Med
 * `workoutId` bara samtalet om det passet.
 */
export async function listMessages(
  adeptId: string,
  limit = 200,
  workoutId: string | null = null,
): Promise<CoachMessageRow[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("coach_messages")
    .select(COLUMNS)
    .eq("adept_id", adeptId);
  if (workoutId) query = query.eq("workout_id", workoutId);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Kunde inte hämta meddelandena: ${error.message}`);
  return ((data ?? []) as unknown as CoachMessageRow[]).reverse();
}

/** Adeptens skattning av passet, om den finns. */
export async function getWorkoutFeedback(
  workoutId: string,
): Promise<WorkoutFeedbackRow | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workout_feedback")
    .select("*")
    .eq("workout_id", workoutId)
    .maybeSingle();
  // Utan migrationen finns ingen skattning att visa.
  if (error) return null;
  return data as WorkoutFeedbackRow | null;
}

/**
 * Antal olästa meddelanden från motparten.
 *
 * Egna meddelanden räknas aldrig som olästa, hur nyss de än skickades. Det
 * låter självklart men är precis det en naiv `read_at is null` missar.
 */
export async function countUnread(
  adeptId: string,
  viewerId: string,
): Promise<number> {
  if (!isSupabaseConfigured()) return 0;

  const supabase = await createClient();
  const { count, error } = await supabase
    .from("coach_messages")
    .select("id", { count: "exact", head: true })
    .eq("adept_id", adeptId)
    .neq("sender_id", viewerId)
    .is("read_at", null);

  if (error) return 0;
  return count ?? 0;
}
