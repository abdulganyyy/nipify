import type { SupabaseClient } from "@supabase/supabase-js";
import {
  SUBTESTS,
  type OptionKey,
  type QuestionOption,
  type QuestionRecord,
  type SubMateriSummary,
  type Subtest,
  type SubtestCatalog,
  isValidSubtest,
} from "./types";

const PAGE_SIZE = 1000;
const OPTION_ORDER: Record<OptionKey, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
};

const TIU_GROUP_ORDER: Record<string, number> = {
  Verbal: 1,
  Numerik: 2,
  Figural: 3,
};

export function normalizeOptions(raw: unknown): QuestionOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      key: (String(item.key ?? "A").toUpperCase() as OptionKey),
      text: String(item.text ?? ""),
      score: typeof item.score === "number" ? item.score : Number(item.score ?? 0),
      image_url: typeof item.image_url === "string" ? item.image_url : null,
    }))
    .sort((a, b) => (OPTION_ORDER[a.key] ?? 99) - (OPTION_ORDER[b.key] ?? 99));
}

export function mapQuestionRow(row: Record<string, unknown>): QuestionRecord | null {
  if (!isValidSubtest(row.subtest)) return null;
  return {
    id: String(row.id),
    external_code: String(row.external_code),
    subtest: row.subtest,
    topic_group: typeof row.topic_group === "string" ? row.topic_group : null,
    sub_materi: String(row.sub_materi),
    is_official_2026: Boolean(row.is_official_2026),
    package_tag: typeof row.package_tag === "string" ? row.package_tag : null,
    question_text: String(row.question_text),
    question_image_url:
      typeof row.question_image_url === "string" ? row.question_image_url : null,
    options: normalizeOptions(row.options),
    correct_option:
      typeof row.correct_option === "string" ? row.correct_option : null,
    explanation: String(row.explanation ?? ""),
    source_ref: typeof row.source_ref === "string" ? row.source_ref : null,
  };
}

export async function fetchStudyCatalog(
  supabase: SupabaseClient
): Promise<{
  catalogs: SubtestCatalog[];
  totalQuestions: number;
  error: string | null;
}> {
  const rows: Array<{
    subtest: string;
    topic_group: string | null;
    sub_materi: string;
    is_official_2026: boolean;
  }> = [];

  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("questions")
      .select("id, subtest, topic_group, sub_materi, is_official_2026")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      return {
        catalogs: SUBTESTS.map((subtest) => ({
          subtest,
          totalQuestions: 0,
          subMateriList: [],
        })),
        totalQuestions: 0,
        error: error.message,
      };
    }

    if (!data || data.length === 0) {
      break;
    }

    rows.push(...data);

    if (data.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  const grouped = new Map<
    Subtest,
    Map<string, SubMateriSummary>
  >(SUBTESTS.map((s) => [s, new Map<string, SubMateriSummary>()]));

  const subtestTotals = new Map<Subtest, number>(SUBTESTS.map((s) => [s, 0]));

  for (const row of rows) {
    if (!isValidSubtest(row.subtest)) continue;
    const subtest = row.subtest;
    subtestTotals.set(subtest, (subtestTotals.get(subtest) ?? 0) + 1);

    const materiMap = grouped.get(subtest)!;
    const existing = materiMap.get(row.sub_materi);
    if (existing) {
      existing.count += 1;
      if (row.is_official_2026) {
        existing.isOfficial2026 = true;
      }
      if (!existing.topicGroup && row.topic_group) {
        existing.topicGroup = row.topic_group;
      }
    } else {
      materiMap.set(row.sub_materi, {
        subtest,
        subMateri: row.sub_materi,
        topicGroup: row.topic_group ?? null,
        isOfficial2026: Boolean(row.is_official_2026),
        count: 1,
      });
    }
  }

  const catalogs: SubtestCatalog[] = SUBTESTS.map((subtest) => {
    const list = Array.from(grouped.get(subtest)?.values() ?? []).sort((a, b) => {
      if (a.isOfficial2026 !== b.isOfficial2026) {
        return a.isOfficial2026 ? -1 : 1;
      }
      const groupA = a.topicGroup ? (TIU_GROUP_ORDER[a.topicGroup] ?? 99) : 99;
      const groupB = b.topicGroup ? (TIU_GROUP_ORDER[b.topicGroup] ?? 99) : 99;
      if (groupA !== groupB) {
        return groupA - groupB;
      }
      return a.subMateri.localeCompare(b.subMateri, "id");
    });

    return {
      subtest,
      totalQuestions: subtestTotals.get(subtest) ?? 0,
      subMateriList: list,
    };
  });

  return {
    catalogs,
    totalQuestions: rows.length,
    error: null,
  };
}

export async function fetchStudyQuestions(
  supabase: SupabaseClient,
  subtest: Subtest,
  subMateri?: string
): Promise<{
  questions: QuestionRecord[];
  error: string | null;
}> {
  const results: QuestionRecord[] = [];
  let from = 0;

  while (true) {
    let query = supabase
      .from("questions")
      .select(
        "id, external_code, subtest, topic_group, sub_materi, is_official_2026, package_tag, question_text, question_image_url, options, correct_option, explanation, source_ref"
      )
      .eq("subtest", subtest)
      .order("external_code", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (subMateri) {
      query = query.eq("sub_materi", subMateri);
    }

    const { data, error } = await query;

    if (error) {
      return { questions: [], error: error.message };
    }

    if (!data || data.length === 0) {
      break;
    }

    for (const row of data) {
      const mapped = mapQuestionRow(row as Record<string, unknown>);
      if (mapped) {
        results.push(mapped);
      }
    }

    if (data.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  return { questions: results, error: null };
}
