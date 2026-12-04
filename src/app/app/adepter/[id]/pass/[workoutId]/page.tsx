import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";

import { MessageThread } from "@/components/messages/message-thread";
import { WorkoutFeedback } from "@/components/messages/workout-feedback";
import { PageHeader } from "@/components/page-header";
import { buttonClass } from "@/components/ui/button";
import { PrintButton } from "@/components/workouts/print-button";
import { Card, CardTitle } from "@/components/ui/card";
import { ScheduleWorkout } from "@/components/workouts/schedule-workout";
import { WorkoutTestSelect } from "@/components/tests/test-pass-links";
import { testName } from "@/lib/tests/test-passes";
import { WorkoutView } from "@/components/workouts/workout-view";
import { getAdept } from "@/lib/adepts/queries";
import { isMember } from "@/lib/auth/membership";
import { requireSessionUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { getWorkoutFeedback, listMessages } from "@/lib/messages/queries";
import { todayIso } from "@/lib/season/season";
import { adeptHref, routes } from "@/lib/routes";
import { getWorkout } from "@/lib/workouts/queries";
import { sportOf } from "@/lib/tests/protocols";
import { toWorkout } from "@/lib/workouts/schema";

export const metadata = { title: "Pass" };

/**
 * Ett sparat pass.
 *
 * Det räknas om mot den referens det byggdes med, inte mot adeptens nuvarande
 * tröskel. En föreskrift från i våras ska stå kvar som den skrevs – vad som
 * hänt med FTP sedan dess hör hemma i progressionen, inte här.
 */
export default async function WorkoutPage({
  params,
}: PageProps<"/app/adepter/[id]/pass/[workoutId]">) {
  const user = await requireSessionUser();
  const { id, workoutId } = await params;

  const [adept, saved, feedback, messages] = await Promise.all([
    getAdept(id),
    getWorkout(workoutId),
    getWorkoutFeedback(workoutId),
    listMessages(id, 200, workoutId),
  ]);
  if (!adept || !saved || saved.adept_id !== adept.id) notFound();
  const isAdept = adept.profile_id === user.id;
  const hasCoach = adept.coach_id !== null;
  // Ett pass längre fram går inte att skatta än.
  const done = !saved.scheduled_for || saved.scheduled_for <= todayIso();

  // Coachen flyttar sina adepters pass; en medlemsadept de pass hen byggt.
  const canSchedule =
    (user.profile?.role === "coach" && adept.coach_id === user.id) ||
    (adept.profile_id === user.id &&
      isMember(user) &&
      saved.created_by === user.id);

  const model =
    saved.critical !== null && saved.reserve !== null
      ? { critical: saved.critical, reserve: saved.reserve }
      : null;

  return (
    <>
      <Link
        href={adeptHref(adept.id, "pass")}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-100"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {adept.full_name}
      </Link>

      <PageHeader
        title={saved.title}
        description={[saved.summary, formatDate(saved.created_at)]
          .filter(Boolean)
          .join(" · ")}
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            <PrintButton />
            {/* Byggaren räknar mot adeptens gren. Stämmer den inte med
                passets skulle procenten landa mot fel storhet, så då
                erbjuds inte länken. */}
            {saved.sport === sportOf(adept.sport) && (
              <Link
                href={`${routes.workoutBuilder}?adept=${adept.id}&pass=${saved.id}`}
                className={buttonClass({ variant: "secondary" })}
              >
                <Pencil aria-hidden className="size-4" />
                Öppna i passbyggaren
              </Link>
            )}
          </div>
        }
      />

      <div className="mb-5 space-y-4">
        <ScheduleWorkout
          workoutId={saved.id}
          adeptId={adept.id}
          scheduledFor={saved.scheduled_for}
          canEdit={canSchedule}
        />
        {canSchedule ? (
          <WorkoutTestSelect
            workoutId={saved.id}
            adeptId={adept.id}
            sport={saved.sport}
            protocol={saved.test_protocol ?? null}
          />
        ) : (
          saved.test_protocol && (
            <p className="text-sm text-text-muted">
              Del av ett test: {testName(saved.test_protocol)}
            </p>
          )
        )}
      </div>

      <WorkoutView
        workout={toWorkout(saved)}
        reference={saved.reference}
        model={model}
      />

      {(feedback || (done && adept.profile_id)) && (
        <WorkoutFeedback
          adeptId={adept.id}
          workoutId={saved.id}
          feedback={feedback}
          canRate={isAdept}
          hasCoach={hasCoach}
        />
      )}

      {hasCoach && (
        <div className="mt-6 print:hidden">
          <MessageThread
            adeptId={adept.id}
            workoutId={saved.id}
            messages={messages}
            viewerId={user.id}
            adeptProfileId={adept.profile_id}
            adeptName={adept.full_name}
            // eslint-disable-next-line react-hooks/purity
            now={Date.now()}
          />
        </div>
      )}

      {saved.prompt && (
        <Card className="mt-6">
          <CardTitle>Passet byggdes ur</CardTitle>
          <p className="text-sm leading-relaxed text-text-muted">
            {saved.prompt}
          </p>
        </Card>
      )}
    </>
  );
}
