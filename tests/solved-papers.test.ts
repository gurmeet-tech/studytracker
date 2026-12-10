import { describe, expect, it } from "vitest";
import { SOLVED_PAPER_1, type SolvedCategory } from "../src/lib/solved-papers";

describe("solved paper data", () => {
  it("contains the complete 38-question paper", () => {
    expect(SOLVED_PAPER_1).toHaveLength(38);
    expect(SOLVED_PAPER_1.map((question) => question.id)).toEqual(
      Array.from({ length: 38 }, (_, index) => `q${index + 1}`),
    );
  });

  it("keeps every question complete and uniquely identified", () => {
    const ids = new Set(SOLVED_PAPER_1.map((question) => question.id));
    expect(ids.size).toBe(SOLVED_PAPER_1.length);

    for (const question of SOLVED_PAPER_1) {
      expect(question.label).toMatch(/^Q\d+/);
      expect(question.title.trim()).not.toBe("");
      expect(question.question.trim()).not.toBe("");
      expect(question.answer.trim()).not.toBe("");
      expect(question.solution.trim()).not.toBe("");
    }
  });

  it("matches the expected section counts", () => {
    const counts = SOLVED_PAPER_1.reduce<Record<SolvedCategory, number>>(
      (totals, question) => {
        totals[question.category] += 1;
        return totals;
      },
      { mcq: 0, subjective: 0, case: 0 },
    );

    expect(counts).toEqual({ mcq: 20, subjective: 15, case: 3 });
  });
});
