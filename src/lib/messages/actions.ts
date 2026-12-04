"use server";

import { revalidatePath } from "next/cache";

import { requireSessionUser, type SessionUser } from "@/lib/auth/session";
import { isEmailConfigured, sendEmail } from "@/lib/email/send";
import { adeptHref, routes } from "@/lib/routes";
import { siteOrigin } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";

export type SendMessageResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

const MAX_LENGTH = 4000;

/**
 * Skickar ett meddelande i en adepts tråd.
 *
 * Avsändaren sätts av servern till den inloggade, inte av klienten. RLS
 * kräver dessutom att `sender_id` är den inloggade – utan den kontrollen
 * kunde en coach lägga ord i sin adepts mun i hennes egen tråd.
 */
export async function sendMessage(input: {
  adeptId: string;
  body: string;
  workoutId?: string | null;
  sessionId?: string | null;
}): Promise<SendMessageResult> {
  const user = await requireSessionUser();

  const body = input.body.trim();
  if (body.length === 0) return { ok: false, error: "Skriv något först." };
  if (body.length > MAX_LENGTH) {
    return {
      ok: false,
      error: `Meddelandet får vara högst ${MAX_LENGTH} tecken.`,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("coach_messages")
    .insert({
      adept_id: input.adeptId,
      sender_id: user.id,
      body,
      workout_id: input.workoutId ?? null,
      session_id: input.sessionId ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: `Kunde inte skicka meddelandet: ${error?.message ?? "okänt fel"}`,
    };
  }

  await notifyRecipient(user, { ...input, body });
  revalidatePath(`${routes.adepts}/${input.adeptId}`, "layout");
  return { ok: true, id: data.id };
}

/**
 * Mejlar motparten om ett nytt meddelande. Bara det första olästa i en följd
 * ger ett mejl: skriver coachen fem meddelanden i rad blir det ett, och nästa
 * kommer när mottagaren har läst. Ett mejl som inte går iväg stoppar inte
 * meddelandet – det ligger i tråden ändå.
 */
async function notifyRecipient(
  user: SessionUser,
  input: { adeptId: string; body: string; workoutId?: string | null },
) {
  if (!isEmailConfigured()) return;
  const supabase = await createClient();
  const { count } = await supabase
    .from("coach_messages")
    .select("id", { count: "exact", head: true })
    .eq("adept_id", input.adeptId)
    .eq("sender_id", user.id)
    .is("read_at", null);
  if ((count ?? 0) > 1) return;

  const { data } = await supabase.rpc("message_recipient", {
    adept: input.adeptId,
  });
  const to = data?.[0]?.email;
  if (!to) return;

  const origin = await siteOrigin();
  const sender = user.profile?.full_name || "Coachvy";
  const excerpt =
    input.body.length > 600 ? `${input.body.slice(0, 600)} …` : input.body;
  await sendEmail({
    to,
    subject: input.workoutId
      ? `${sender} skrev om ett pass`
      : `Nytt meddelande från ${sender}`,
    text: `${excerpt}\n\nSvara i Coachvy, så hamnar svaret i er tråd.`,
    action: {
      label: "Läs och svara",
      href: input.workoutId
        ? `${origin}${routes.adepts}/${input.adeptId}/pass/${input.workoutId}`
        : `${origin}${adeptHref(input.adeptId, "meddelanden")}`,
    },
  });
}

export type FeedbackResult = { ok: true } | { ok: false; error: string };

const rpeOk = (v: number) => Number.isInteger(v) && v >= 0 && v <= 10;

/**
 * Adeptens skattning av ett pass: passets RPE, den tyngsta repetitionens och
 * en kommentar. Siffrorna sparas på passet; skattningen och kommentaren går
 * också som ett meddelande om passet, så att coachen ser det i "Värt en
 * titt", får mejlet och svarar där.
 */
export async function saveWorkoutFeedback(input: {
  adeptId: string;
  workoutId: string;
  sessionRpe: number;
  hardestRpe: number | null;
  comment: string;
}): Promise<FeedbackResult> {
  await requireSessionUser();
  if (!rpeOk(input.sessionRpe)) {
    return { ok: false, error: "Välj passets RPE mellan 0 och 10." };
  }
  if (input.hardestRpe !== null && !rpeOk(input.hardestRpe)) {
    return {
      ok: false,
      error: "RPE för tyngsta repetitionen ska ligga mellan 0 och 10.",
    };
  }
  const comment = input.comment.trim();
  if (comment.length > MAX_LENGTH) {
    return {
      ok: false,
      error: `Kommentaren får vara högst ${MAX_LENGTH} tecken.`,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("workout_feedback").upsert(
    {
      workout_id: input.workoutId,
      adept_id: input.adeptId,
      session_rpe: input.sessionRpe,
      hardest_rpe: input.hardestRpe,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "workout_id" },
  );
  if (error) {
    return {
      ok: false,
      error: `Kunde inte spara skattningen: ${error.message}`,
    };
  }

  const numbers = [
    `RPE ${input.sessionRpe} för passet`,
    input.hardestRpe !== null && `${input.hardestRpe} på tyngsta repetitionen`,
  ]
    .filter(Boolean)
    .join(", ");
  const sent = await sendMessage({
    adeptId: input.adeptId,
    workoutId: input.workoutId,
    body: comment ? `${numbers}.\n\n${comment}` : `${numbers}.`,
  });
  if (!sent.ok) return sent;
  return { ok: true };
}

/**
 * Markerar motpartens olästa meddelanden som lästa.
 *
 * Går via en databasfunktion i stället för en UPDATE: en uppdateringspolicy
 * som tillåter att sätta `read_at` på någon annans rad hade också tillåtit att
 * ändra texten i den.
 */
export async function markThreadRead(
  adeptId: string,
  workoutId: string | null = null,
): Promise<number> {
  await requireSessionUser();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mark_messages_read", {
    adept: adeptId,
    workout: workoutId,
  });

  if (error) return 0;
  revalidatePath(`${routes.adepts}/${adeptId}`, "layout");
  return (data as number) ?? 0;
}

export async function deleteMessage(
  id: string,
  adeptId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireSessionUser();

  const supabase = await createClient();
  const { error } = await supabase.from("coach_messages").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`${routes.adepts}/${adeptId}`, "layout");
  return { ok: true };
}
