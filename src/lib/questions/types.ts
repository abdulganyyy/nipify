export const SUBTESTS = ["TWK", "TIU", "TKP"] as const;

export type Subtest = (typeof SUBTESTS)[number];

export type OptionKey = "A" | "B" | "C" | "D" | "E";

export interface QuestionOption {
  key: OptionKey;
  text: string;
  score: number;
  image_url: string | null;
}

export interface QuestionRecord {
  id: string;
  external_code: string;
  subtest: Subtest;
  topic_group: string | null;
  sub_materi: string;
  is_official_2026: boolean;
  package_tag: string | null;
  question_text: string;
  question_image_url: string | null;
  options: QuestionOption[];
  correct_option: string | null;
  explanation: string;
  source_ref: string | null;
}

export interface SubMateriSummary {
  subtest: Subtest;
  subMateri: string;
  topicGroup: string | null;
  isOfficial2026: boolean;
  count: number;
}

export interface SubtestCatalog {
  subtest: Subtest;
  totalQuestions: number;
  subMateriList: SubMateriSummary[];
}

export const SUBTEST_METADATA: Record<
  Subtest,
  {
    name: string;
    shortDesc: string;
    scoringRule: string;
  }
> = {
  TWK: {
    name: "Tes Wawasan Kebangsaan",
    shortDesc:
      "Nasionalisme, Integritas, Bela Negara, Empat Konsensus Kebangsaan, dan Bahasa Indonesia.",
    scoringRule: "Benar +5 · Salah 0",
  },
  TIU: {
    name: "Tes Intelegensia Umum",
    shortDesc:
      "Kemampuan Verbal, Numerik, dan Figural untuk menguji logika serta ketelitian.",
    scoringRule: "Benar +5 · Salah 0",
  },
  TKP: {
    name: "Tes Karakteristik Pribadi",
    shortDesc:
      "Pelayanan Publik, Jejaring Kerja, Sosial Budaya, Adaptasi TIK, Profesionalisme, dan Anti Radikalisme.",
    scoringRule: "Skor bertingkat 1–5 per opsi",
  },
};

export function isValidSubtest(value: unknown): value is Subtest {
  return typeof value === "string" && (SUBTESTS as readonly string[]).includes(value);
}
