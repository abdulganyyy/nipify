import type { OptionKey, QuestionRecord } from "@/lib/questions/types";

const VALID_OPTIONS = new Set<OptionKey>(["A", "B", "C", "D", "E"]);

export function isValidOptionKey(value: unknown): value is OptionKey {
  return typeof value === "string" && VALID_OPTIONS.has(value as OptionKey);
}

export function getBestOptionKey(question: QuestionRecord): OptionKey | null {
  if (question.subtest === "TKP") {
    const scoreFive = question.options.find((opt) => opt.score === 5);
    if (scoreFive) return scoreFive.key;
  }

  if (
    question.correct_option &&
    question.options.some((opt) => opt.key === question.correct_option)
  ) {
    return question.correct_option as OptionKey;
  }

  const fallback = question.options.find((opt) => opt.score === 5);
  return fallback?.key ?? null;
}

export function calculateQuestionScore(
  question: QuestionRecord,
  selectedOption: OptionKey | null
): number {
  if (!selectedOption) return 0;

  const chosen = question.options.find((opt) => opt.key === selectedOption);
  if (question.subtest === "TKP") {
    const raw = chosen?.score ?? 0;
    if (!Number.isFinite(raw)) return 0;
    return Math.min(5, Math.max(0, Math.round(raw)));
  }

  const bestKey = getBestOptionKey(question);
  if (bestKey) {
    return selectedOption === bestKey ? 5 : 0;
  }
  return chosen?.score === 5 ? 5 : 0;
}
