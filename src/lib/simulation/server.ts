import type { SupabaseClient } from "@supabase/supabase-js";
import { parseTargetCategory } from "@/lib/auth/username";
import { mapQuestionRow } from "@/lib/questions/queries";
import {
  SUBTESTS,
  type QuestionRecord,
  type Subtest,
  isValidSubtest,
} from "@/lib/questions/types";
import {
  SIMULATION_QUOTAS,
  STANDARD_DURATION_SECONDS,
  TOTAL_SIMULATION_QUESTIONS,
  evaluatePassingGrade,
} from "./constants";
import {
  calculateQuestionScore,
  getBestOptionKey,
  isValidOptionKey,
} from "./scoring";
import type {
  ExamSessionRow,
  SimulationClientAnswerState,
  SimulationClientQuestion,
} from "./types";

const PAGE_SIZE = 1000;
const CHUNK_SIZE = 80;

export {
  calculateQuestionScore as calculateServerScore,
  getBestOptionKey,
  isValidOptionKey,
};

export function getSessionRemainingSeconds(
  startedAtIso: string,
  durationSeconds: number,
  nowMs = Date.now()
): number {
  const startedMs = Date.parse(startedAtIso);
  if (!Number.isFinite(startedMs)) return 0;
  const endMs = startedMs + durationSeconds * 1000;
  return Math.max(0, Math.ceil((endMs - nowMs) / 1000));
}

export function mapExamSessionRow(
  raw: Record<string, unknown>
): ExamSessionRow {
  const duration =
    typeof raw.duration_seconds === "number" && raw.duration_seconds > 0
      ? raw.duration_seconds
      : STANDARD_DURATION_SECONDS;

  const rawStatus = String(raw.status ?? "in_progress");
  const status =
    rawStatus === "completed" || rawStatus === "expired"
      ? rawStatus
      : "in_progress";

  return {
    id: String(raw.id),
    user_id: String(raw.user_id),
    mode: raw.mode === "study" ? "study" : "simulation",
    title: String(raw.title ?? "Simulasi CAT SKD"),
    passing_grade_category: parseTargetCategory(raw.passing_grade_category),
    status,
    duration_seconds: duration,
    question_ids: Array.isArray(raw.question_ids)
      ? raw.question_ids.map((id) => String(id))
      : [],
    started_at: String(raw.started_at),
    finished_at:
      typeof raw.finished_at === "string" ? raw.finished_at : null,
    score_twk: Number(raw.score_twk ?? 0),
    score_tiu: Number(raw.score_tiu ?? 0),
    score_tkp: Number(raw.score_tkp ?? 0),
    total_score: Number(raw.total_score ?? 0),
    is_passed: typeof raw.is_passed === "boolean" ? raw.is_passed : null,
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface SimulationQuestionBankStatus {
  bankCounts: Record<Subtest, number>;
  officialCounts: Record<Subtest, number>;
  isReady: boolean;
  error: string | null;
}

export async function fetchSimulationBankStatus(
  supabase: SupabaseClient
): Promise<SimulationQuestionBankStatus> {
  const bankCounts: Record<Subtest, number> = { TWK: 0, TIU: 0, TKP: 0 };
  const officialCounts: Record<Subtest, number> = { TWK: 0, TIU: 0, TKP: 0 };

  const seenIds = new Set<string>();
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("questions")
      .select("id, subtest, is_official_2026")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      return {
        bankCounts,
        officialCounts,
        isReady: false,
        error: error.message,
      };
    }

    if (!data || data.length === 0) break;

    for (const row of data) {
      const id = String(row.id);
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      if (!isValidSubtest(row.subtest)) continue;
      bankCounts[row.subtest] += 1;
      if (row.is_official_2026) {
        officialCounts[row.subtest] += 1;
      }
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const isReady = SUBTESTS.every(
    (subtest) => bankCounts[subtest] >= SIMULATION_QUOTAS[subtest]
  );

  return { bankCounts, officialCounts, isReady, error: null };
}

/**
 * Memilih 110 soal dari Supabase sesuai kuota resmi (30 TWK → 35 TIU → 45 TKP).
 * Soal berlabel `is_official_2026 = true` diprioritaskan terlebih dahulu.
 */
export async function pickSimulationQuestionIds(
  supabase: SupabaseClient
): Promise<{
  questionIds: string[];
  bankCounts: Record<Subtest, number>;
  error: string | null;
}> {
  const buckets: Record<
    Subtest,
    { official: string[]; supplement: string[] }
  > = {
    TWK: { official: [], supplement: [] },
    TIU: { official: [], supplement: [] },
    TKP: { official: [], supplement: [] },
  };

  const seenIds = new Set<string>();
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("questions")
      .select("id, subtest, is_official_2026")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      return {
        questionIds: [],
        bankCounts: { TWK: 0, TIU: 0, TKP: 0 },
        error: error.message,
      };
    }

    if (!data || data.length === 0) break;

    for (const row of data) {
      if (!isValidSubtest(row.subtest)) continue;
      const id = String(row.id);
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      if (row.is_official_2026) {
        buckets[row.subtest].official.push(id);
      } else {
        buckets[row.subtest].supplement.push(id);
      }
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const bankCounts: Record<Subtest, number> = {
    TWK: buckets.TWK.official.length + buckets.TWK.supplement.length,
    TIU: buckets.TIU.official.length + buckets.TIU.supplement.length,
    TKP: buckets.TKP.official.length + buckets.TKP.supplement.length,
  };

  for (const subtest of SUBTESTS) {
    if (bankCounts[subtest] < SIMULATION_QUOTAS[subtest]) {
      return {
        questionIds: [],
        bankCounts,
        error: `Jumlah soal ${subtest} di database (${bankCounts[subtest]}) belum memenuhi kuota resmi ${SIMULATION_QUOTAS[subtest]} soal.`,
      };
    }
  }

  // Urutan subtes wajib: 30 TWK → 35 TIU → 45 TKP tanpa duplikat
  const selectedIds: string[] = [];
  for (const subtest of SUBTESTS) {
    const quota = SIMULATION_QUOTAS[subtest];
    const officialShuffled = shuffleArray(buckets[subtest].official);
    const supplementShuffled = shuffleArray(buckets[subtest].supplement);
    const combined = [...officialShuffled, ...supplementShuffled].slice(
      0,
      quota
    );
    selectedIds.push(...combined);
  }

  if (
    selectedIds.length !== TOTAL_SIMULATION_QUESTIONS ||
    new Set(selectedIds).size !== TOTAL_SIMULATION_QUESTIONS
  ) {
    return {
      questionIds: [],
      bankCounts,
      error: "Gagal menyusun paket 110 soal unik untuk simulasi.",
    };
  }

  return { questionIds: selectedIds, bankCounts, error: null };
}

export async function fetchQuestionsByIds(
  supabase: SupabaseClient,
  questionIds: string[]
): Promise<{ questions: QuestionRecord[]; error: string | null }> {
  if (questionIds.length === 0) {
    return { questions: [], error: null };
  }

  const byId = new Map<string, QuestionRecord>();
  const chunks: string[][] = [];
  for (let i = 0; i < questionIds.length; i += CHUNK_SIZE) {
    chunks.push(questionIds.slice(i, i + CHUNK_SIZE));
  }

  const responses = await Promise.all(
    chunks.map((chunk) =>
      supabase
        .from("questions")
        .select(
          "id, external_code, subtest, topic_group, sub_materi, is_official_2026, package_tag, question_text, question_image_url, options, correct_option, explanation, source_ref"
        )
        .in("id", chunk)
    )
  );

  for (const res of responses) {
    if (res.error) {
      return { questions: [], error: res.error.message };
    }
    for (const row of res.data ?? []) {
      const mapped = mapQuestionRow(row as Record<string, unknown>);
      if (mapped) {
        byId.set(mapped.id, mapped);
      }
    }
  }

  const ordered: QuestionRecord[] = [];
  for (const id of questionIds) {
    const item = byId.get(id);
    if (item) ordered.push(item);
  }

  return { questions: ordered, error: null };
}

export function sanitizeQuestionsForExamClient(
  questions: QuestionRecord[]
): SimulationClientQuestion[] {
  return questions.map((q, index) => ({
    id: q.id,
    order: index + 1,
    subtest: q.subtest,
    topic_group: q.topic_group,
    sub_materi: q.sub_materi,
    question_text: q.question_text,
    question_image_url: q.question_image_url,
    options: q.options.map((opt) => ({
      key: opt.key,
      text: opt.text,
      image_url: opt.image_url,
    })),
  }));
}

export async function fetchSessionAnswerStates(
  supabase: SupabaseClient,
  sessionId: string
): Promise<{
  answers: SimulationClientAnswerState[];
  error: string | null;
}> {
  const { data, error } = await supabase
    .from("user_answers")
    .select("question_id, question_order, selected_option, is_skipped, is_flagged")
    .eq("session_id", sessionId)
    .order("question_order", { ascending: true });

  if (error) {
    // Fallback jika kolom is_flagged belum ditambahkan di SQL Editor Supabase
    if (error.message.includes("is_flagged")) {
      const fallback = await supabase
        .from("user_answers")
        .select("question_id, question_order, selected_option, is_skipped")
        .eq("session_id", sessionId)
        .order("question_order", { ascending: true });

      if (fallback.error) {
        return { answers: [], error: fallback.error.message };
      }

      return {
        answers: (fallback.data ?? []).map((row) => ({
          questionId: String(row.question_id),
          questionOrder: Number(row.question_order),
          selectedOption: isValidOptionKey(row.selected_option)
            ? row.selected_option
            : null,
          isSkipped: Boolean(row.is_skipped),
          isFlagged: false,
        })),
        error: null,
      };
    }

    return { answers: [], error: error.message };
  }

  return {
    answers: (data ?? []).map((row) => ({
      questionId: String(row.question_id),
      questionOrder: Number(row.question_order),
      selectedOption: isValidOptionKey(row.selected_option)
        ? row.selected_option
        : null,
      isSkipped: Boolean(row.is_skipped),
      isFlagged: Boolean(row.is_flagged),
    })),
    error: null,
  };
}

/**
 * Menghitung skor resmi TWK, TIU, TKP, total, serta kelulusan Passing Grade di server
 * dan menutup sesi menjadi `completed`. Bersifat idempoten.
 */
export async function finalizeSimulationSession(
  supabase: SupabaseClient,
  sessionId: string,
  userId: string
): Promise<{ session: ExamSessionRow | null; error: string | null }> {
  const { data: sessionRaw, error: sessionErr } = await supabase
    .from("exam_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .eq("mode", "simulation")
    .maybeSingle();

  if (sessionErr) {
    return { session: null, error: sessionErr.message };
  }
  if (!sessionRaw) {
    return { session: null, error: "Sesi simulasi tidak ditemukan." };
  }

  const session = mapExamSessionRow(sessionRaw as Record<string, unknown>);
  if (session.status === "completed") {
    return { session, error: null };
  }

  const { questions, error: qErr } = await fetchQuestionsByIds(
    supabase,
    session.question_ids
  );
  if (qErr) {
    return { session: null, error: qErr };
  }

  const questionMap = new Map(questions.map((q) => [q.id, q]));

  const { data: answerRows, error: ansErr } = await supabase
    .from("user_answers")
    .select("id, question_id, selected_option, score_earned")
    .eq("session_id", session.id)
    .eq("user_id", userId);

  if (ansErr) {
    return { session: null, error: ansErr.message };
  }

  let scoreTwk = 0;
  let scoreTiu = 0;
  let scoreTkp = 0;
  const countedQuestionIds = new Set<string>();
  const scoreUpdates: Array<{ id: string; score_earned: number }> = [];

  for (const row of answerRows ?? []) {
    const qId = String(row.question_id);
    if (countedQuestionIds.has(qId)) continue;
    const question = questionMap.get(qId);
    if (!question) continue;
    countedQuestionIds.add(qId);

    const selected = isValidOptionKey(row.selected_option)
      ? row.selected_option
      : null;
    const earned = calculateQuestionScore(question, selected);

    if (Number(row.score_earned ?? 0) !== earned) {
      scoreUpdates.push({ id: String(row.id), score_earned: earned });
    }

    if (question.subtest === "TWK") scoreTwk += earned;
    else if (question.subtest === "TIU") scoreTiu += earned;
    else if (question.subtest === "TKP") scoreTkp += earned;
  }

  if (scoreUpdates.length > 0) {
    const updateResults = await Promise.all(
      scoreUpdates.map((upd) =>
        supabase
          .from("user_answers")
          .update({ score_earned: upd.score_earned })
          .eq("id", upd.id)
          .eq("user_id", userId)
      )
    );
    const failedUpdate = updateResults.find((res) => res.error);
    if (failedUpdate?.error) {
      return { session: null, error: failedUpdate.error.message };
    }
  }

  const totalScore = scoreTwk + scoreTiu + scoreTkp;
  const evaluation = evaluatePassingGrade(session.passing_grade_category, {
    twk: scoreTwk,
    tiu: scoreTiu,
    tkp: scoreTkp,
    total: totalScore,
  });

  const startedMs = Date.parse(session.started_at);
  const maxEndMs = Number.isFinite(startedMs)
    ? startedMs + session.duration_seconds * 1000
    : Date.now();
  const finishedAt = new Date(Math.min(Date.now(), maxEndMs)).toISOString();

  // Conditional update agar idempoten dan aman terhadap concurrent submit/auto-submit
  const { data: updatedRaw, error: updateErr } = await supabase
    .from("exam_sessions")
    .update({
      status: "completed",
      finished_at: finishedAt,
      score_twk: scoreTwk,
      score_tiu: scoreTiu,
      score_tkp: scoreTkp,
      total_score: totalScore,
      is_passed: evaluation.isPassed,
    })
    .eq("id", session.id)
    .eq("user_id", userId)
    .in("status", ["in_progress", "expired"])
    .select("*")
    .maybeSingle();

  if (updateErr) {
    return { session: null, error: updateErr.message };
  }

  if (!updatedRaw) {
    const { data: latestRaw, error: latestErr } = await supabase
      .from("exam_sessions")
      .select("*")
      .eq("id", session.id)
      .eq("user_id", userId)
      .maybeSingle();

    if (latestErr || !latestRaw) {
      return {
        session: null,
        error: latestErr?.message ?? "Gagal menyelesaikan sesi simulasi.",
      };
    }

    return {
      session: mapExamSessionRow(latestRaw as Record<string, unknown>),
      error: null,
    };
  }

  return {
    session: mapExamSessionRow(updatedRaw as Record<string, unknown>),
    error: null,
  };
}
