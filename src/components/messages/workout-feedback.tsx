"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { saveWorkoutFeedback } from "@/lib/messages/actions";
import type { WorkoutFeedbackRow } from "@/lib/types/database";

/**
 * Adeptens skattning av passet, i två skikt (filosofin, avsnitt 22): passets
 * RPE för helheten och, i kvalitetspass, den tyngsta repetitionens. Coachen
 * ser siffrorna här och svarar i samtalet om passet under kortet.
 */
const SCALE = Array.from({ length: 11 }, (_, n) => n);

function RpeScale({
  name,
  legend,
  hint,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  hint: string;
  value: number | null;
  onChange: (n: number | null) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 flex w-full flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-medium text-text">{legend}</span>
        <span className="text-[0.75rem] text-text-subtle">{hint}</span>
      </legend>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
        {SCALE.map((n) => {
          const checked = value === n;
          return (
            <label key={n} className="relative">
              <input
                type="radio"
                name={name}
                value={n}
                checked={checked}
                // Ett nytt tryck på samma siffra tar bort valet.
                onClick={() => checked && onChange(null)}
                onChange={() => onChange(n)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-md border text-[0.9375rem] font-medium tabular-nums transition-colors duration-120 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                  checked
                    ? "border-text bg-text text-canvas"
                    : "border-line bg-canvas/40 text-text-muted hover:border-line-strong hover:text-text",
                )}
              >
                {n}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function WorkoutFeedback({
  adeptId,
  workoutId,
  feedback,
  canRate,
  hasCoach,
}: {
  adeptId: string;
  workoutId: string;
  feedback: WorkoutFeedbackRow | null;
  /** Adepten själv skattar; coachen läser. */
  canRate: boolean;
  hasCoach: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [sessionRpe, setSessionRpe] = useState<number | null>(
    feedback?.session_rpe ?? null,
  );
  const [hardestRpe, setHardestRpe] = useState<number | null>(
    feedback?.hardest_rpe ?? null,
  );
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = () =>
    startTransition(async () => {
      setError(null);
      const result = await saveWorkoutFeedback({
        adeptId,
        workoutId,
        sessionRpe: sessionRpe as number,
        hardestRpe,
        comment,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setComment("");
      setEditing(false);
      router.refresh();
    });

  const summary = feedback && (
    <p className="text-sm text-text">
      <span className="tabular-nums">RPE {feedback.session_rpe}</span> för
      passet
      {feedback.hardest_rpe !== null && (
        <>
          , <span className="tabular-nums">{feedback.hardest_rpe}</span> på
          tyngsta repetitionen
        </>
      )}
      <span className="text-text-subtle">
        {" "}
        · {feedback.updated_at.slice(0, 10)}
      </span>
    </p>
  );

  if (!canRate) {
    return (
      <Card className="mt-6">
        <CardTitle>Återkoppling</CardTitle>
        {summary ?? (
          <p className="text-sm text-text-muted">
            Adepten har inte skattat passet än.
          </p>
        )}
      </Card>
    );
  }

  if (feedback && !editing) {
    return (
      <Card className="mt-6">
        <CardTitle>Din återkoppling</CardTitle>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {summary}
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            Ändra
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mt-6">
      <CardTitle>Hur gick passet?</CardTitle>
      <div className="space-y-5">
        <RpeScale
          name="session-rpe"
          legend="Hela passet"
          hint="Skatta en halvtimme efteråt · 0 vila, 10 maximalt"
          value={sessionRpe}
          onChange={setSessionRpe}
        />
        <RpeScale
          name="hardest-rpe"
          legend="Tyngsta repetitionen"
          hint="I kvalitetspass · lämna tomt annars"
          value={hardestRpe}
          onChange={setHardestRpe}
        />
        <div>
          <label
            htmlFor="feedback-comment"
            className="mb-2 block text-sm font-medium text-text"
          >
            Kommentar
          </label>
          <Textarea
            id="feedback-comment"
            rows={3}
            value={comment}
            placeholder="Hur kändes benen, pulsen, energin? Något som inte gick som planerat?"
            onChange={(e) => setComment(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={sessionRpe === null || pending} onClick={save}>
            {pending ? "Skickar …" : hasCoach ? "Skicka till coachen" : "Spara"}
          </Button>
          {editing && (
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Avbryt
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="text-[0.8125rem] text-bad">
            {error}
          </p>
        )}
      </div>
    </Card>
  );
}
