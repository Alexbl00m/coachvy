"use client";

import { useState } from "react";

import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { intervalTarget, type BalanceModel } from "@/lib/workouts/balance";

/**
 * Effekten för en intervallserie ur atletens CP och W′ (filosofin, avsnitt
 * 25): hur hårt varje intervall kan gå för att reserven ska tömmas men inte
 * ta slut. Coachen skriver in svaret i passet; kortet ändrar inget självt.
 */
const num = (text: string) => Number(text.replace(",", "."));

export function IntervalPower({
  model,
  reference,
  basis,
}: {
  model: BalanceModel;
  /** Passets referens i watt, för att visa svaret som procent av den. */
  reference: number;
  basis: string;
}) {
  const [reps, setReps] = useState("6");
  const [work, setWork] = useState("180");
  const [rest, setRest] = useState("120");
  const [restPct, setRestPct] = useState("50");
  const [leavePct, setLeavePct] = useState("25");

  const workSeconds = num(work);
  const power = intervalTarget(
    {
      reps: num(reps),
      workSeconds,
      restSeconds: num(rest),
      restTarget: (model.critical * num(restPct)) / 100,
      leave: num(leavePct) / 100,
    },
    model,
  );
  const single = workSeconds > 0 ? model.reserve / workSeconds : null;

  const fields = [
    {
      id: "ip-reps",
      label: "Antal",
      value: reps,
      set: setReps,
      hint: "intervaller",
    },
    {
      id: "ip-work",
      label: "Intervall",
      value: work,
      set: setWork,
      hint: "sekunder",
    },
    {
      id: "ip-rest",
      label: "Vila",
      value: rest,
      set: setRest,
      hint: "sekunder",
    },
    {
      id: "ip-rest-pct",
      label: "Vilans effekt",
      value: restPct,
      set: setRestPct,
      hint: "% av CP",
    },
    {
      id: "ip-leave",
      label: "Kvar efter sista",
      value: leavePct,
      set: setLeavePct,
      hint: "% av W′",
    },
  ];

  return (
    <Card className="min-w-0 print:hidden">
      <CardTitle>Intervalleffekt ur W′</CardTitle>
      <p className="mb-4 text-sm leading-relaxed text-text-muted">
        Hur hårt intervallerna kan gå för att reserven ska tömmas men inte ta
        slut, räknat med samma modell som grafen. Skriv in effekten i passet.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {fields.map((f) => (
          <Field key={f.id} label={f.label} htmlFor={f.id} hint={f.hint}>
            <Input
              id={f.id}
              inputMode="numeric"
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
            />
          </Field>
        ))}
      </div>
      <div className="mt-5 border-t border-line pt-4" aria-live="polite">
        {power !== null ? (
          <p className="text-text">
            <span className="text-[2.25rem] font-light tracking-[-0.035em] tabular-nums">
              {Math.round(power)}
            </span>
            <span className="ml-1 font-mono text-[0.8125rem] text-text-muted">
              W
            </span>
            <span className="ml-3 text-sm text-text-muted">
              {Math.round((power / model.critical) * 100)} % av CP
              {basis !== "CP" &&
                reference > 0 &&
                ` · ${Math.round((power / reference) * 100)} % av ${basis}`}
            </span>
          </p>
        ) : (
          <p className="text-sm text-text-muted">
            Fyll i en serie: minst en intervall på minst fem sekunder, vila
            under CP och en andel kvar under 100 %.
          </p>
        )}
        {single !== null && Number.isFinite(single) && (
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-text-subtle">
            Tumregel: W′ / intervallens längd = {Math.round(single)} W över CP,
            alltså {Math.round(model.critical + single)} W till utmattning i en
            enda intervall. Under en minut fylls reserven fortare än modellen
            räknar med, så förslaget blir försiktigt där.
          </p>
        )}
      </div>
    </Card>
  );
}
