import type { TargetCategory } from "@/lib/auth/username";
import type { OptionKey, QuestionRecord, Subtest } from "@/lib/questions/types";

export type SessionStatus = "in_progress" | "completed" | "expired";

export interface ExamSessionRow {
  id: string;
  user_id: string;
  mode: "study" | "simulation";
  title: string;
  passing_grade_category: TargetCategory;
  status: SessionStatus;
  duration_seconds: number;
  question_ids: string[];
  started_at: string;
  finished_at: string | null;
  score_twk: number;
  score_tiu: number;
  score_tkp: number;
  total_score: number;
  is_passed: boolean | null;
}

export interface SimulationClientOption {
  key: OptionKey;
  text: string;
  image_url: string | null;
}

/**
 * Representasi soal untuk klien saat ujian berlangsung:
 * sengaja TIDAK menyertakan `score`, `correct_option`, `explanation`, maupun `source_ref`.
 */
export interface SimulationClientQuestion {
  id: string;
  order: number;
  subtest: Subtest;
  topic_group: string | null;
  sub_materi: string;
  question_text: string;
  question_image_url: string | null;
  options: SimulationClientOption[];
}

export interface SimulationClientAnswerState {
  questionId: string;
  questionOrder: number;
  selectedOption: OptionKey | null;
  isSkipped: boolean;
  isFlagged: boolean;
}

export interface SimulationReviewItem {
  order: number;
  question: QuestionRecord;
  selectedOption: OptionKey | null;
  scoreEarned: number;
  isFlagged: boolean;
  isSkipped: boolean;
}
