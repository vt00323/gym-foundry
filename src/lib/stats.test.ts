import { describe, expect, it } from "vitest";
import { epley1RM, perSide, suggestWeight, weekStreak } from "./stats";

describe("epley1RM", () => {
  it("100 kg x 10 reps estimates 133.3 kg", () => {
    expect(epley1RM(100, 10)).toBe(133.3);
  });
  it("a single rep is the weight itself", () => {
    expect(epley1RM(120, 1)).toBe(120);
  });
});

describe("suggestWeight (linear progression)", () => {
  it("adds 2.5 kg when every set hit the target reps", () => {
    const last = [
      { weight: 75, reps: 8, done: true },
      { weight: 75, reps: 8, done: true },
    ];
    expect(suggestWeight(last, 8)).toEqual({ weight: 77.5, progressed: true });
  });
  it("keeps the load when a set missed reps", () => {
    const last = [
      { weight: 75, reps: 8, done: true },
      { weight: 75, reps: 6, done: true },
    ];
    expect(suggestWeight(last, 8)).toEqual({ weight: 75, progressed: false });
  });
});

describe("perSide", () => {
  it("77.5 kg on a 20 kg bar is 28.75 kg per side", () => {
    expect(perSide(77.5, 20)).toBe(28.75);
  });
});

describe("weekStreak", () => {
  it("counts consecutive weeks with a workout", () => {
    const now = new Date(2026, 9, 24); // sábado
    const dates = [new Date(2026, 9, 20), new Date(2026, 9, 14), new Date(2026, 9, 6)];
    expect(weekStreak(dates, now)).toBe(3);
  });
  it("breaks on an empty week", () => {
    const now = new Date(2026, 9, 24);
    const dates = [new Date(2026, 9, 20), new Date(2026, 8, 30)];
    expect(weekStreak(dates, now)).toBe(1);
  });
});

it("keeps a streak alive during a daylight-saving transition with an empty current week", () => {
  const previousTZ = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    expect(weekStreak([new Date(2026, 2, 4)], new Date(2026, 2, 9))).toBe(1);
  } finally {
    if (previousTZ === undefined) delete process.env.TZ;
    else process.env.TZ = previousTZ;
  }
});
