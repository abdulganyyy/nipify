import type { TargetCategory } from "@/lib/auth/username";
import type { Subtest } from "@/lib/questions/types";

export const SIMULATION_QUOTAS: Record<Subtest, number> = {
  TWK: 30,
  TIU: 35,
  TKP: 45,
};

export const TOTAL_SIMULATION_QUESTIONS = 110;
export const STANDARD_DURATION_SECONDS = 100 * 60; // 100 menit = 6000 detik
export const DISABILITY_DURATION_SECONDS = 130 * 60; // 130 menit = 7800 detik
export const WARNING_THRESHOLD_SECONDS = 10 * 60; // < 10 menit timer berubah merah
export const SUBMIT_GRACE_SECONDS = 15; // Toleransi jaringan saat auto-submit

export const MAX_SCORES = {
  TWK: 150,
  TIU: 175,
  TKP: 225,
  TOTAL: 550,
} as const;

export interface PassingGradeRule {
  category: TargetCategory;
  label: string;
  twkMin: number | null;
  tiuMin: number;
  tkpMin: number | null;
  totalMin: number | null;
  summary: string;
}

export const PASSING_GRADE_RULES: Record<TargetCategory, PassingGradeRule> = {
  umum: {
    category: "umum",
    label: "Kebutuhan Umum",
    twkMin: 65,
    tiuMin: 80,
    tkpMin: 166,
    totalMin: null,
    summary: "TWK ≥ 65, TIU ≥ 80, dan TKP ≥ 166",
  },
  cumlaude_diaspora: {
    category: "cumlaude_diaspora",
    label: "Cum Laude & Diaspora",
    twkMin: null,
    tiuMin: 85,
    tkpMin: null,
    totalMin: 311,
    summary: "Nilai Kumulatif SKD ≥ 311 dan TIU ≥ 85",
  },
  disabilitas_papua: {
    category: "disabilitas_papua",
    label: "Penyandang Disabilitas & Putra/Putri Papua",
    twkMin: null,
    tiuMin: 60,
    tkpMin: null,
    totalMin: 286,
    summary: "Nilai Kumulatif SKD ≥ 286 dan TIU ≥ 60",
  },
};

export interface PassingGradeEvaluation {
  rule: PassingGradeRule;
  isPassed: boolean;
  twkPassed: boolean | null;
  tiuPassed: boolean;
  tkpPassed: boolean | null;
  totalPassed: boolean | null;
  failedReasons: string[];
}

export function evaluatePassingGrade(
  category: TargetCategory,
  scores: { twk: number; tiu: number; tkp: number; total: number }
): PassingGradeEvaluation {
  const rule = PASSING_GRADE_RULES[category];
  const failedReasons: string[] = [];

  const twkPassed = rule.twkMin !== null ? scores.twk >= rule.twkMin : null;
  const tiuPassed = scores.tiu >= rule.tiuMin;
  const tkpPassed = rule.tkpMin !== null ? scores.tkp >= rule.tkpMin : null;
  const totalPassed =
    rule.totalMin !== null ? scores.total >= rule.totalMin : null;

  if (twkPassed === false && rule.twkMin !== null) {
    failedReasons.push(`TWK (${scores.twk}) di bawah ambang batas ${rule.twkMin}`);
  }
  if (!tiuPassed) {
    failedReasons.push(`TIU (${scores.tiu}) di bawah ambang batas ${rule.tiuMin}`);
  }
  if (tkpPassed === false && rule.tkpMin !== null) {
    failedReasons.push(`TKP (${scores.tkp}) di bawah ambang batas ${rule.tkpMin}`);
  }
  if (totalPassed === false && rule.totalMin !== null) {
    failedReasons.push(
      `Total Skor (${scores.total}) di bawah ambang batas kumulatif ${rule.totalMin}`
    );
  }

  const isPassed =
    (twkPassed ?? true) &&
    tiuPassed &&
    (tkpPassed ?? true) &&
    (totalPassed ?? true);

  return {
    rule,
    isPassed,
    twkPassed,
    tiuPassed,
    tkpPassed,
    totalPassed,
    failedReasons,
  };
}

export function formatDurationClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, "0"))
    .join(":");
}
