import { sendMorningSummaries } from "@/lib/overview/morning-send";
import { siteOrigin } from "@/lib/site-origin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Morgonmejlet till coacherna. Vercel anropar adressen enligt schemat i
 * vercel.json och skickar `CRON_SECRET` som Bearer-token; utan rätt token
 * händer ingenting.
 */
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || !isSupabaseConfigured()) {
    return Response.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY saknas." },
      { status: 503 },
    );
  }
  const result = await sendMorningSummaries(serviceKey, await siteOrigin());
  return Response.json({ ok: result.failed.length === 0, ...result });
}
