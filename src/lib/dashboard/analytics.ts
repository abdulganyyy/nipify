import type { SupabaseClient } from "@supabase/supabase-js";
import { parseTargetCategory, type TargetCategory } from "@/lib/auth/username";
import { isValidSubtest, type Subtest } from "@/lib/questions/types";
import {
  evaluatePassingGrade,
  PASSING_GRADE_RULES,
} from "@/lib/simulation/constants";
import {
  finalizeSimulationSession,
  getSessionRemainingSeconds,
  mapExamSessionRow,
} from "@/lib/simulation/server";
import type { ExamSessionRow } from "@/lib/simulation/types";

const PAGE_SIZE = 1000;

export interface DashboardKpiStats {
  totalCompleted: number;
  passedCount: number;
  passRatePercent: number;
  highestScore: {
    total: number;
    twk: number;
    tiu: number;
    tkp: number;
    title: string;
  } | null;
  averageScores: {
    total: number;
    twk: number;
    tiu: number;
    tkp: number;
  };
}

export interface ScoreTrendPoint {
  sessionId: string;
  label: string;
  title: string;
  dateLabel: string;
  twk: number;
  tiu: number;
  tkp: number;
  total: number;
  isPassed: boolean;
}

export interface SubMateriWeakness {
  subtest: Subtest;
  subMateri: string;
  topicGroup: string | null;
  attempts: number;
  correctCount: number;
  totalScoreEarned: number;
  maxPossibleScore: number;
  accuracyPercent: number;
  averageScore: number;
}

export interface SimulationHistoryItem {
  id: string;
  title: string;
  passingGradeCategory: TargetCategory;
  startedAt: string;
  finishedAt: string | null;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  totalScore: number;
  isPassed: boolean;
}

export interface ActiveSimulationBanner {
  id: string;
  title: string;
  startedAt: string;
  durationSeconds: number;
  remainingSeconds: number;
}

export interface DashboardData {
  kpi: DashboardKpiStats;
  trendPoints: ScoreTrendPoint[];
  weakestSubMateri: SubMateriWeakness[];
  totalTrackedAnswers: number;
  history: SimulationHistoryItem[];
  activeSession: ActiveSimulationBanner | null;
  passingGradeLines: {
    twk: number;
    twkIsFallbackUmum: boolean;
    tiu: number;
    tkp: number;
    tkpIsFallbackUmum: boolean;
    total: number | null;
  };
  error: string | null;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function computeIsPassed(session: ExamSessionRow): boolean {
  if (typeof session.is_passed === "boolean") {
    return session.is_passed;
  }
  return evaluatePassingGrade(session.passing_grade_category, {
    twk: session.score_twk,
    tiu: session.score_tiu,
    tkp: session.score_tkp,
    total: session.total_score,
  }).isPassed;
}

export interface RawJoinedAnswerRow {
  session_id: string;
  selected_option: string | null;
  score_earned: number;
  is_skipped: boolean;
  question:
    | {
        subtest: string;
        sub_materi: string;
        topic_group: string | null;
      }
    | Array<{
        subtest: string;
        sub_materi: string;
        topic_group: string | null;
      }>
    | null;
  session:
    | {
        mode: string;
        status: string;
      }
    | Array<{
        mode: string;
        status: string;
      }>
    | null;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

/**
 * Mengagregasi jawaban per sub_materi dan mengurutkan dari akurasi terlemah.
 */
export function computeWeakestSubMateri(
  answerRows: RawJoinedAnswerRow[],
  limit = 5
): { weakestSubMateri: SubMateriWeakness[]; totalTrackedAnswers: number } {
  const statsMap = new Map<
    string,
    {
      subtest: Subtest;
      subMateri: string;
      topicGroup: string | null;
      attempts: number;
      correctCount: number;
      totalScoreEarned: number;
    }
  >();

  let totalTrackedAnswers = 0;

  for (const row of answerRows) {
    const question = unwrapSingle(row.question);
    const session = unwrapSingle(row.session);

    // Abaikan jawaban dari simulasi yang masih in_progress agar evaluasi stabil
    if (session && session.mode === "simulation" && session.status !== "completed") {
      continue;
    }

    if (!question || !isValidSubtest(question.subtest)) {
      continue;
    }

    // Hanya hitung butir yang dijawab atau secara eksplisit dilewati pada sesi selesai
    if (!row.selected_option && !row.is_skipped) {
      continue;
    }

    totalTrackedAnswers += 1;

    const key = `${question.subtest}::${question.sub_materi}`;
    const earned = Math.min(5, Math.max(0, Number(row.score_earned ?? 0)));
    const isPerfect = earned === 5;

    const existing = statsMap.get(key);
    if (existing) {
      existing.attempts += 1;
      if (isPerfect) existing.correctCount += 1;
      existing.totalScoreEarned += earned;
      if (!existing.topicGroup && question.topic_group) {
        existing.topicGroup = question.topic_group;
      }
    } else {
      statsMap.set(key, {
        subtest: question.subtest,
        subMateri: question.sub_materi,
        topicGroup: question.topic_group ?? null,
        attempts: 1,
        correctCount: isPerfect ? 1 : 0,
        totalScoreEarned: earned,
      });
    }
  }

  const weakestSubMateri: SubMateriWeakness[] = Array.from(statsMap.values())
    .map((item) => {
      const maxPossibleScore = item.attempts * 5;
      const accuracyPercent =
        maxPossibleScore > 0
          ? Math.round((item.totalScoreEarned / maxPossibleScore) * 100)
          : 0;
      const averageScore =
        item.attempts > 0
          ? Number((item.totalScoreEarned / item.attempts).toFixed(2))
          : 0;

      return {
        ...item,
        maxPossibleScore,
        accuracyPercent,
        averageScore,
      };
    })
    .sort((a, b) => {
      if (a.accuracyPercent !== b.accuracyPercent) {
        return a.accuracyPercent - b.accuracyPercent;
      }
      if (b.attempts !== a.attempts) {
        return b.attempts - a.attempts;
      }
      return a.subMateri.localeCompare(b.subMateri, "id");
    })
    .slice(0, limit);

  return { weakestSubMateri, totalTrackedAnswers };
}

export async function fetchDashboardData(
  supabase: SupabaseClient,
  userId: string,
  targetCategory: TargetCategory
): Promise<DashboardData> {
  const rule = PASSING_GRADE_RULES[targetCategory];
  const umumRule = PASSING_GRADE_RULES.umum;

  const passingGradeLines = {
    twk: rule.twkMin ?? (umumRule.twkMin as number),
    twkIsFallbackUmum: rule.twkMin === null,
    tiu: rule.tiuMin,
    tkp: rule.tkpMin ?? (umumRule.tkpMin as number),
    tkpIsFallbackUmum: rule.tkpMin === null,
    total: rule.totalMin,
  };

  // Finalisasi otomatis sesi simulasi in_progress yang waktunya sudah habis
  const { data: inProgressRows } = await supabase
    .from("exam_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("mode", "simulation")
    .eq("status", "in_progress")
    .order("started_at", { ascending: false });

  let activeSession: ActiveSimulationBanner | null = null;
  for (const rawRow of inProgressRows ?? []) {
    const mapped = mapExamSessionRow(rawRow as Record<string, unknown>);
    const remaining = getSessionRemainingSeconds(
      mapped.started_at,
      mapped.duration_seconds
    );

    if (remaining <= 0) {
      await finalizeSimulationSession(supabase, mapped.id, userId);
      continue;
    }

    if (!activeSession) {
      activeSession = {
        id: mapped.id,
        title: mapped.title,
        startedAt: mapped.started_at,
        durationSeconds: mapped.duration_seconds,
        remainingSeconds: remaining,
      };
    }
  }

  // Ambil seluruh sesi simulasi berstatus completed
  const { data: completedRows, error: sessionsErr } = await supabase
    .from("exam_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("mode", "simulation")
    .eq("status", "completed")
    .order("finished_at", { ascending: true })
    .order("started_at", { ascending: true });

  if (sessionsErr) {
    return {
      kpi: {
        totalCompleted: 0,
        passedCount: 0,
        passRatePercent: 0,
        highestScore: null,
        averageScores: { total: 0, twk: 0, tiu: 0, tkp: 0 },
      },
      trendPoints: [],
      weakestSubMateri: [],
      totalTrackedAnswers: 0,
      history: [],
      activeSession,
      passingGradeLines,
      error: sessionsErr.message,
    };
  }

  const completedSessions = (completedRows ?? []).map((row) =>
    mapExamSessionRow(row as Record<string, unknown>)
  );

  // Hitung KPI & data grafik (kronologis)
  const totalCompleted = completedSessions.length;
  let passedCount = 0;
  let sumTwk = 0;
  let sumTiu = 0;
  let sumTkp = 0;
  let sumTotal = 0;
  let bestSession: ExamSessionRow | null = null;

  const trendPoints: ScoreTrendPoint[] = completedSessions.map((session, idx) => {
    const passed = computeIsPassed(session);
    if (passed) passedCount += 1;

    sumTwk += session.score_twk;
    sumTiu += session.score_tiu;
    sumTkp += session.score_tkp;
    sumTotal += session.total_score;

    if (!bestSession || session.total_score > bestSession.total_score) {
      bestSession = session;
    }

    const refIso = session.finished_at ?? session.started_at;
    return {
      sessionId: session.id,
      label: `TO #${idx + 1}`,
      title: session.title,
      dateLabel: formatShortDate(refIso),
      twk: session.score_twk,
      tiu: session.score_tiu,
      tkp: session.score_tkp,
      total: session.total_score,
      isPassed: passed,
    };
  });

  const kpi: DashboardKpiStats = {
    totalCompleted,
    passedCount,
    passRatePercent:
      totalCompleted > 0 ? Math.round((passedCount / totalCompleted) * 100) : 0,
    highestScore: bestSession
      ? {
          total: (bestSession as ExamSessionRow).total_score,
          twk: (bestSession as ExamSessionRow).score_twk,
          tiu: (bestSession as ExamSessionRow).score_tiu,
          tkp: (bestSession as ExamSessionRow).score_tkp,
          title: (bestSession as ExamSessionRow).title,
        }
      : null,
    averageScores:
      totalCompleted > 0
        ? {
            total: Math.round(sumTotal / totalCompleted),
            twk: Math.round(sumTwk / totalCompleted),
            tiu: Math.round(sumTiu / totalCompleted),
            tkp: Math.round(sumTkp / totalCompleted),
          }
        : { total: 0, twk: 0, tiu: 0, tkp: 0 },
  };

  // Riwayat terbaru di atas untuk tabel
  const history: SimulationHistoryItem[] = [...completedSessions]
    .reverse()
    .map((session) => ({
      id: session.id,
      title: session.title,
      passingGradeCategory: parseTargetCategory(session.passing_grade_category),
      startedAt: session.started_at,
      finishedAt: session.finished_at,
      scoreTwk: session.score_twk,
      scoreTiu: session.score_tiu,
      scoreTkp: session.score_tkp,
      totalScore: session.total_score,
      isPassed: computeIsPassed(session),
    }));

  // Ambil seluruh user_answers milik user (paginasi aman > 1000 baris)
  const answerRows: RawJoinedAnswerRow[] = [];
  let from = 0;
  while (true) {
    const { data: chunk, error: ansErr } = await supabase
      .from("user_answers")
      .select(
        "session_id, selected_option, score_earned, is_skipped, question:questions(subtest, sub_materi, topic_group), session:exam_sessions(mode, status)"
      )
      .eq("user_id", userId)
      .order("answered_at", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (ansErr) {
      return {
        kpi,
        trendPoints,
        weakestSubMateri: [],
        totalTrackedAnswers: 0,
        history,
        activeSession,
        passingGradeLines,
        error: ansErr.message,
      };
    }

    if (!chunk || chunk.length === 0) break;
    answerRows.push(...(chunk as unknown as RawJoinedAnswerRow[]));
    if (chunk.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const { weakestSubMateri, totalTrackedAnswers } =
    computeWeakestSubMateri(answerRows);

  return {
    kpi,
    trendPoints,
    weakestSubMateri,
    totalTrackedAnswers,
    history,
    activeSession,
    passingGradeLines,
    error: null,
  };
}
