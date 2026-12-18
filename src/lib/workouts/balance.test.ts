import { describe, expect, it } from "vitest";

import { intervalTarget, wPrimeBalance } from "./balance";

const series = (target: number, rest: number) => ({
  reps: 6,
  workSeconds: 180,
  restSeconds: 120,
  restTarget: rest,
  leave: 0.25,
  target,
});

describe("intervalTarget", () => {
  it("ger mindre W′ en lägre effekt för samma 6 × 3 min", () => {
    const small = intervalTarget(series(0, 150), {
      critical: 300,
      reserve: 15000,
    });
    const large = intervalTarget(series(0, 150), {
      critical: 300,
      reserve: 30000,
    });
    expect(small).not.toBeNull();
    expect(large).not.toBeNull();
    expect(small!).toBeGreaterThan(300);
    // 344 mot 358 W: ett större W′ fylls också långsammare i modellen.
    expect(large!).toBeGreaterThan(small! + 10);
  });

  it("lämnar den valda andelen av reserven efter sista intervallen", () => {
    const model = { critical: 300, reserve: 15000 };
    const power = intervalTarget(series(0, 150), model)!;
    const steps = [];
    for (let i = 0; i < 6; i += 1) {
      steps.push({
        kind: "intervall" as const,
        label: "",
        seconds: 180,
        metres: null,
        low: power,
        high: power,
        target: power,
        lowFraction: 1,
        highFraction: 1,
      });
      if (i < 5)
        steps.push({
          kind: "vila" as const,
          label: "",
          seconds: 120,
          metres: null,
          low: 150,
          high: 150,
          target: 150,
          lowFraction: 0.5,
          highFraction: 0.5,
        });
    }
    expect(wPrimeBalance(steps, model)!.minimumFraction).toBeCloseTo(0.25, 2);
  });

  it("är tumregeln W′/t för en enda intervall som tömmer allt", () => {
    const power = intervalTarget(
      { reps: 1, workSeconds: 360, restSeconds: 0, restTarget: 0, leave: 0 },
      { critical: 300, reserve: 10000 },
    )!;
    expect(power).toBeCloseTo(300 + 10000 / 360, 0);
  });

  it("svarar null på en vila över CP", () => {
    expect(
      intervalTarget(series(0, 320), { critical: 300, reserve: 15000 }),
    ).toBeNull();
  });
});
