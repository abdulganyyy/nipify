import { describe, expect, it } from "vitest";
import {
  computeWeakestSubMateri,
  type RawJoinedAnswerRow,
} from "@/lib/dashboard/analytics";
import type { QuestionRecord } from "@/lib/questions/types";
import {
  DISABILITY_DURATION_SECONDS,
  STANDARD_DURATION_SECONDS,
  evaluatePassingGrade,
  formatDurationClock,
} from "@/lib/simulation/constants";
import { calculateQuestionScore, getBestOptionKey } from "@/lib/simulation/scoring";
import { getSessionRemainingSeconds } from "@/lib/simulation/server";

function makeQuestion(
  overrides: Partial<QuestionRecord> & { subtest: "TWK" | "TIU" | "TKP" }
): QuestionRecord {
  const isTkp = overrides.subtest === "TKP";
  return {
    id: overrides.id ?? "q-1",
    external_code: overrides.external_code ?? `${overrides.subtest}-2026-0001`,
    subtest: overrides.subtest,
    topic_group: overrides.topic_group ?? null,
    sub_materi: overrides.sub_materi ?? "Integritas",
    is_official_2026: overrides.is_official_2026 ?? true,
    package_tag: overrides.package_tag ?? null,
    question_text: overrides.question_text ?? "Contoh pertanyaan",
    question_image_url: overrides.question_image_url ?? null,
    options:
      overrides.options ??
      (isTkp
        ? [
            { key: "A", text: "Opsi A", score: 1, image_url: null },
            { key: "B", text: "Opsi B", score: 3, image_url: null },
            { key: "C", text: "Opsi C", score: 5, image_url: null },
            { key: "D", text: "Opsi D", score: 2, image_url: null },
            { key: "E", text: "Opsi E", score: 4, image_url: null },
          ]
        : [
            { key: "A", text: "Opsi A", score: 0, image_url: null },
            { key: "B", text: "Opsi B", score: 5, image_url: null },
            { key: "C", text: "Opsi C", score: 0, image_url: null },
            { key: "D", text: "Opsi D", score: 0, image_url: null },
            { key: "E", text: "Opsi E", score: 0, image_url: null },
          ]),
    correct_option: overrides.correct_option ?? (isTkp ? "C" : "B"),
    explanation: overrides.explanation ?? "Pembahasan contoh",
    source_ref: overrides.source_ref ?? null,
  };
}

describe("1. Perhitungan Skor (TWK, TIU, TKP)", () => {
  it("TWK: benar = 5, salah = 0, kosong = 0", () => {
    const q = makeQuestion({ subtest: "TWK", correct_option: "B" });
    expect(calculateQuestionScore(q, "B")).toBe(5);
    expect(calculateQuestionScore(q, "A")).toBe(0);
    expect(calculateQuestionScore(q, "C")).toBe(0);
    expect(calculateQuestionScore(q, null)).toBe(0);
  });

  it("TIU: benar = 5, salah = 0, kosong = 0", () => {
    const q = makeQuestion({
      subtest: "TIU",
      topic_group: "Numerik",
      sub_materi: "Deret Angka",
      correct_option: "D",
      options: [
        { key: "A", text: "10", score: 0, image_url: null },
        { key: "B", text: "12", score: 0, image_url: null },
        { key: "C", text: "14", score: 0, image_url: null },
        { key: "D", text: "16", score: 5, image_url: null },
        { key: "E", text: "18", score: 0, image_url: null },
      ],
    });
    expect(calculateQuestionScore(q, "D")).toBe(5);
    expect(calculateQuestionScore(q, "E")).toBe(0);
    expect(calculateQuestionScore(q, null)).toBe(0);
  });

  it("TKP: mengambil bobot 1-5 sesuai opsi yang dipilih dan kosong = 0", () => {
    const q = makeQuestion({ subtest: "TKP", sub_materi: "Pelayanan Publik" });
    expect(calculateQuestionScore(q, "A")).toBe(1);
    expect(calculateQuestionScore(q, "D")).toBe(2);
    expect(calculateQuestionScore(q, "B")).toBe(3);
    expect(calculateQuestionScore(q, "E")).toBe(4);
    expect(calculateQuestionScore(q, "C")).toBe(5);
    expect(calculateQuestionScore(q, null)).toBe(0);
    expect(getBestOptionKey(q)).toBe("C");
  });
});

describe("2. Validasi Passing Grade (KEPMENPANRB No. 674 Tahun 2026)", () => {
  it("Kebutuhan Umum: lulus hanya jika TWK >= 65, TIU >= 80, dan TKP >= 166", () => {
    const passBoundary = evaluatePassingGrade("umum", {
      twk: 65,
      tiu: 80,
      tkp: 166,
      total: 311,
    });
    expect(passBoundary.isPassed).toBe(true);
    expect(passBoundary.twkPassed).toBe(true);
    expect(passBoundary.tiuPassed).toBe(true);
    expect(passBoundary.tkpPassed).toBe(true);
    expect(passBoundary.failedReasons).toHaveLength(0);
  });

  it("Edge case Kebutuhan Umum: total skor tinggi namun TKP kurang 1 poin (165 < 166) -> Tidak Lulus", () => {
    const res = evaluatePassingGrade("umum", {
      twk: 150,
      tiu: 175,
      tkp: 165,
      total: 490,
    });
    expect(res.isPassed).toBe(false);
    expect(res.twkPassed).toBe(true);
    expect(res.tiuPassed).toBe(true);
    expect(res.tkpPassed).toBe(false);
    expect(res.failedReasons).toHaveLength(1);
    expect(res.failedReasons[0]).toContain("TKP");
  });

  it("Edge case Kebutuhan Umum: total skor tinggi namun TWK kurang 1 poin (64) atau TIU kurang 1 poin (79) -> Tidak Lulus", () => {
    const failTwk = evaluatePassingGrade("umum", {
      twk: 64,
      tiu: 175,
      tkp: 225,
      total: 464,
    });
    expect(failTwk.isPassed).toBe(false);
    expect(failTwk.twkPassed).toBe(false);

    const failTiu = evaluatePassingGrade("umum", {
      twk: 150,
      tiu: 79,
      tkp: 225,
      total: 454,
    });
    expect(failTiu.isPassed).toBe(false);
    expect(failTiu.tiuPassed).toBe(false);
  });

  it("Cum Laude & Diaspora: lulus jika Kumulatif >= 311 dan TIU >= 85; gagal jika salah satu kurang 1 poin", () => {
    expect(
      evaluatePassingGrade("cumlaude_diaspora", {
        twk: 50,
        tiu: 85,
        tkp: 176,
        total: 311,
      }).isPassed
    ).toBe(true);

    const failTiu = evaluatePassingGrade("cumlaude_diaspora", {
      twk: 150,
      tiu: 84,
      tkp: 225,
      total: 459,
    });
    expect(failTiu.isPassed).toBe(false);
    expect(failTiu.tiuPassed).toBe(false);

    const failTotal = evaluatePassingGrade("cumlaude_diaspora", {
      twk: 50,
      tiu: 100,
      tkp: 160,
      total: 310,
    });
    expect(failTotal.isPassed).toBe(false);
    expect(failTotal.totalPassed).toBe(false);
  });

  it("Disabilitas & Putra/Putri Papua: lulus jika Kumulatif >= 286 dan TIU >= 60", () => {
    expect(
      evaluatePassingGrade("disabilitas_papua", {
        twk: 50,
        tiu: 60,
        tkp: 176,
        total: 286,
      }).isPassed
    ).toBe(true);

    expect(
      evaluatePassingGrade("disabilitas_papua", {
        twk: 120,
        tiu: 59,
        tkp: 200,
        total: 379,
      }).isPassed
    ).toBe(false);

    expect(
      evaluatePassingGrade("disabilitas_papua", {
        twk: 50,
        tiu: 80,
        tkp: 155,
        total: 285,
      }).isPassed
    ).toBe(false);
  });
});

describe("3. Kalkulasi Timer & Analisis Kelemahan Sub-Materi", () => {
  it("Menghitung sisa waktu secara akurat dari started_at dan tidak reset saat reload", () => {
    const startedAt = "2026-12-14T10:00:00.000Z";
    const startedMs = Date.parse(startedAt);

    // Baru mulai: 100 menit = 6000 detik
    expect(
      getSessionRemainingSeconds(startedAt, STANDARD_DURATION_SECONDS, startedMs)
    ).toBe(6000);

    // Setelah 15 menit 30 detik (930 detik): sisa harus 5070 detik
    expect(
      getSessionRemainingSeconds(
        startedAt,
        STANDARD_DURATION_SECONDS,
        startedMs + 930_000
      )
    ).toBe(5070);

    // Mode disabilitas 130 menit = 7800 detik, berlalu 60 menit -> sisa 4200 detik
    expect(
      getSessionRemainingSeconds(
        startedAt,
        DISABILITY_DURATION_SECONDS,
        startedMs + 3600_000
      )
    ).toBe(4200);

    // Waktu habis atau lewat -> clamped ke 0
    expect(
      getSessionRemainingSeconds(
        startedAt,
        STANDARD_DURATION_SECONDS,
        startedMs + 6005_000
      )
    ).toBe(0);

    // Timestamp tidak valid -> 0
    expect(getSessionRemainingSeconds("invalid-date", 6000, startedMs)).toBe(0);
  });

  it("Format jam durasi HH:MM:SS bekerja tepat", () => {
    expect(formatDurationClock(6000)).toBe("01:40:00");
    expect(formatDurationClock(7800)).toBe("02:10:00");
    expect(formatDurationClock(599)).toBe("00:09:59");
    expect(formatDurationClock(0)).toBe("00:00:00");
    expect(formatDurationClock(-10)).toBe("00:00:00");
  });

  it("Mengurutkan sub-materi terlemah secara akurat (TWK/TIU + TKP) dan mengabaikan sesi simulasi in_progress", () => {
    const rows: RawJoinedAnswerRow[] = [
      // Sesi in_progress harus diabaikan
      {
        session_id: "s-active",
        selected_option: "A",
        score_earned: 0,
        is_skipped: false,
        question: { subtest: "TWK", sub_materi: "Bahasa Indonesia", topic_group: null },
        session: { mode: "simulation", status: "in_progress" },
      },
      // TWK Integritas: 1 benar (5), 1 salah (0) -> 5/10 = 50%
      {
        session_id: "s-1",
        selected_option: "B",
        score_earned: 5,
        is_skipped: false,
        question: { subtest: "TWK", sub_materi: "Integritas", topic_group: null },
        session: { mode: "simulation", status: "completed" },
      },
      {
        session_id: "s-1",
        selected_option: "A",
        score_earned: 0,
        is_skipped: false,
        question: { subtest: "TWK", sub_materi: "Integritas", topic_group: null },
        session: { mode: "simulation", status: "completed" },
      },
      // TIU Silogisme: 0/2 benar (1 salah, 1 dilewati) -> 0/10 = 0%
      {
        session_id: "s-1",
        selected_option: "A",
        score_earned: 0,
        is_skipped: false,
        question: { subtest: "TIU", sub_materi: "Silogisme", topic_group: "Verbal" },
        session: { mode: "simulation", status: "completed" },
      },
      {
        session_id: "s-1",
        selected_option: null,
        score_earned: 0,
        is_skipped: true,
        question: { subtest: "TIU", sub_materi: "Silogisme", topic_group: "Verbal" },
        session: { mode: "simulation", status: "completed" },
      },
      // TKP Pelayanan Publik: 3 + 4 = 7 / 10 -> 70%, rata-rata 3.5
      {
        session_id: "s-1",
        selected_option: "B",
        score_earned: 3,
        is_skipped: false,
        question: { subtest: "TKP", sub_materi: "Pelayanan Publik", topic_group: null },
        session: { mode: "simulation", status: "completed" },
      },
      {
        session_id: "s-1",
        selected_option: "E",
        score_earned: 4,
        is_skipped: false,
        question: { subtest: "TKP", sub_materi: "Pelayanan Publik", topic_group: null },
        session: { mode: "simulation", status: "completed" },
      },
      // TWK Bela Negara: 1 benar -> 100%
      {
        session_id: "s-study",
        selected_option: "C",
        score_earned: 5,
        is_skipped: false,
        question: { subtest: "TWK", sub_materi: "Bela Negara", topic_group: null },
        session: { mode: "study", status: "completed" },
      },
      // Tidak dijawab dan tidak di-skip: diabaikan
      {
        session_id: "s-1",
        selected_option: null,
        score_earned: 0,
        is_skipped: false,
        question: { subtest: "TWK", sub_materi: "Nasionalisme", topic_group: null },
        session: { mode: "simulation", status: "completed" },
      },
    ];

    const { weakestSubMateri, totalTrackedAnswers } = computeWeakestSubMateri(rows);

    expect(totalTrackedAnswers).toBe(7);
    expect(weakestSubMateri).toHaveLength(4);
    expect(weakestSubMateri.map((i) => i.subMateri)).toEqual([
      "Silogisme",
      "Integritas",
      "Pelayanan Publik",
      "Bela Negara",
    ]);
    expect(weakestSubMateri[0].accuracyPercent).toBe(0);
    expect(weakestSubMateri[1].accuracyPercent).toBe(50);
    expect(weakestSubMateri[2].accuracyPercent).toBe(70);
    expect(weakestSubMateri[2].averageScore).toBe(3.5);
    expect(weakestSubMateri[3].accuracyPercent).toBe(100);
  });
});
