import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { createClient } from "@supabase/supabase-js";

type Subtest = "TWK" | "TIU" | "TKP";

interface QuestionOption {
  key: "A" | "B" | "C" | "D" | "E";
  text: string;
  score: number;
  image_url: string | null;
}

interface QuestionInput {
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

interface QuestionBatchFile {
  schema_version: string;
  batch_name: string;
  questions: QuestionInput[];
}

const EXPECTED_KEYS = ["A", "B", "C", "D", "E"] as const;

function loadEnvironment() {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  const envPath = path.resolve(process.cwd(), ".env");

  if (existsSync(envLocalPath)) {
    loadEnv({ path: envLocalPath });
  } else if (existsSync(envPath)) {
    loadEnv({ path: envPath });
  }
}

function assertLocalImageExists(imageUrl: string | null, context: string) {
  if (!imageUrl) return;
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return;
  }
  const relativePath = imageUrl.replace(/^\/+/, "");
  const fullPath = path.resolve(process.cwd(), "public", relativePath);
  if (!existsSync(fullPath)) {
    throw new Error(
      `${context}: File gambar '${imageUrl}' tidak ditemukan di '${fullPath}'.`
    );
  }
}

function validateQuestions(batch: QuestionBatchFile) {
  if (!batch || !Array.isArray(batch.questions) || batch.questions.length === 0) {
    throw new Error("File JSON tidak memiliki array 'questions' yang valid.");
  }

  const seenCodes = new Set<string>();

  for (const [index, q] of batch.questions.entries()) {
    const label = `Soal #${index + 1} (${q.external_code ?? "tanpa kode"})`;

    if (!q.external_code || typeof q.external_code !== "string") {
      throw new Error(`${label}: 'external_code' wajib diisi.`);
    }
    if (seenCodes.has(q.external_code)) {
      throw new Error(`${label}: 'external_code' duplikat dalam file JSON.`);
    }
    seenCodes.add(q.external_code);

    if (!["TWK", "TIU", "TKP"].includes(q.subtest)) {
      throw new Error(
        `${label}: 'subtest' harus bernilai 'TWK', 'TIU', atau 'TKP'.`
      );
    }

    if (!q.sub_materi || !q.question_text || !q.explanation) {
      throw new Error(
        `${label}: 'sub_materi', 'question_text', dan 'explanation' wajib diisi.`
      );
    }

    if (!Array.isArray(q.options) || q.options.length !== 5) {
      throw new Error(`${label}: 'options' wajib berjumlah tepat 5 pilihan.`);
    }

    q.options.forEach((opt, optIdx) => {
      if (opt.key !== EXPECTED_KEYS[optIdx]) {
        throw new Error(
          `${label}: Urutan key opsi ke-${optIdx + 1} harus '${EXPECTED_KEYS[optIdx]}', bukan '${opt.key}'.`
        );
      }
      if (typeof opt.text !== "string" || !opt.text.trim()) {
        throw new Error(`${label}: Teks opsi ${opt.key} tidak boleh kosong.`);
      }
      assertLocalImageExists(
        opt.image_url ?? null,
        `${label} opsi ${opt.key}`
      );
    });

    assertLocalImageExists(q.question_image_url ?? null, label);

    const scores = q.options.map((o) => o.score);

    if (q.subtest === "TWK" || q.subtest === "TIU") {
      const fiveCount = scores.filter((s) => s === 5).length;
      const zeroCount = scores.filter((s) => s === 0).length;
      if (fiveCount !== 1 || zeroCount !== 4) {
        throw new Error(
          `${label}: Soal ${q.subtest} wajib memiliki tepat satu opsi bernilai 5 dan empat opsi bernilai 0.`
        );
      }
      const correctOpt = q.options.find((o) => o.score === 5);
      if (!q.correct_option || q.correct_option !== correctOpt?.key) {
        throw new Error(
          `${label}: 'correct_option' (${q.correct_option}) tidak cocok dengan opsi bernilai 5 (${correctOpt?.key}).`
        );
      }
    } else if (q.subtest === "TKP") {
      const sorted = [...scores].sort((a, b) => a - b);
      const validTkp =
        sorted.length === 5 &&
        sorted.every((score, idx) => score === idx + 1);
      if (!validTkp) {
        throw new Error(
          `${label}: Soal TKP wajib memiliki bobot skor unik 1, 2, 3, 4, dan 5.`
        );
      }
      const bestOpt = q.options.find((o) => o.score === 5);
      if (q.correct_option && q.correct_option !== bestOpt?.key) {
        throw new Error(
          `${label}: 'correct_option' (${q.correct_option}) pada soal TKP harus menunjuk opsi bernilai 5 (${bestOpt?.key}).`
        );
      }
    }
  }
}

async function main() {
  loadEnvironment();

  const targetArg = process.argv[2] ?? "data/dummy-questions.json";
  const filePath = path.resolve(process.cwd(), targetArg);

  if (!existsSync(filePath)) {
    throw new Error(`File JSON tidak ditemukan: ${filePath}`);
  }

  const rawContent = readFileSync(filePath, "utf-8");
  const batch = JSON.parse(rawContent) as QuestionBatchFile;

  validateQuestions(batch);
  console.log(
    `✓ Validasi JSON berhasil: ${batch.questions.length} soal dari '${targetArg}' siap diunggah.`
  );

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Environment variable NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local."
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error(
      `Format NEXT_PUBLIC_SUPABASE_URL tidak valid: '${supabaseUrl}'. Gunakan format https://<project-id>.supabase.co`
    );
  }

  if (parsedUrl.pathname !== "/" && parsedUrl.pathname !== "") {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL tidak boleh mengandung path tambahan ('${parsedUrl.pathname}'). Cukup isi dengan '${parsedUrl.origin}'.`
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const rows = batch.questions.map((q) => ({
    external_code: q.external_code,
    subtest: q.subtest,
    topic_group: q.topic_group,
    sub_materi: q.sub_materi,
    is_official_2026: q.is_official_2026,
    package_tag: q.package_tag,
    question_text: q.question_text,
    question_image_url: q.question_image_url,
    options: q.options,
    correct_option: q.correct_option,
    explanation: q.explanation,
    source_ref: q.source_ref,
  }));

  const { data, error } = await supabase
    .from("questions")
    .upsert(rows, { onConflict: "external_code" })
    .select("external_code, subtest, sub_materi");

  if (error) {
    throw new Error(`Gagal melakukan seeding ke Supabase: ${error.message}`);
  }

  console.log(`✓ Seeding selesai! ${data?.length ?? rows.length} soal tersimpan:`);
  for (const item of data ?? []) {
    console.log(`  - [${item.subtest}] ${item.external_code} (${item.sub_materi})`);
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`✗ Error seeding: ${message}`);
  process.exit(1);
});
