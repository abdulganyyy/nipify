import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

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
const QUESTIONS_DIR = path.join("data", "questions");
const FALLBACK_FILE = path.join("data", "dummy-questions.json");
const FETCH_PAGE_SIZE = 1000;
const INSERT_CHUNK_SIZE = 100;

function loadEnvironment() {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  const envPath = path.resolve(process.cwd(), ".env");

  if (existsSync(envLocalPath)) {
    loadEnv({ path: envLocalPath });
  } else if (existsSync(envPath)) {
    loadEnv({ path: envPath });
  }
}

function normalizeQuestionText(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function resolveTargetFiles(cliArg?: string): {
  files: string[];
  usedFallback: boolean;
} {
  if (cliArg) {
    const resolved = path.resolve(process.cwd(), cliArg);
    if (!existsSync(resolved)) {
      throw new Error(`Path tidak ditemukan: ${resolved}`);
    }
    const stat = statSync(resolved);
    if (stat.isDirectory()) {
      const jsonFiles = readdirSync(resolved)
        .filter((name) => name.toLowerCase().endsWith(".json"))
        .sort()
        .map((name) => path.join(resolved, name));
      if (jsonFiles.length === 0) {
        throw new Error(`Tidak ada file .json di direktori: ${resolved}`);
      }
      return { files: jsonFiles, usedFallback: false };
    }
    return { files: [resolved], usedFallback: false };
  }

  const questionsDirPath = path.resolve(process.cwd(), QUESTIONS_DIR);
  if (existsSync(questionsDirPath) && statSync(questionsDirPath).isDirectory()) {
    const jsonFiles = readdirSync(questionsDirPath)
      .filter((name) => name.toLowerCase().endsWith(".json"))
      .sort()
      .map((name) => path.join(questionsDirPath, name));

    if (jsonFiles.length > 0) {
      return { files: jsonFiles, usedFallback: false };
    }
  }

  const fallbackPath = path.resolve(process.cwd(), FALLBACK_FILE);
  if (!existsSync(fallbackPath)) {
    throw new Error(
      `Folder '${QUESTIONS_DIR}' kosong dan file cadangan '${FALLBACK_FILE}' tidak ditemukan.`
    );
  }

  return { files: [fallbackPath], usedFallback: true };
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

function validateQuestions(batch: QuestionBatchFile, fileLabel: string) {
  if (!batch || !Array.isArray(batch.questions) || batch.questions.length === 0) {
    throw new Error(
      `[${fileLabel}] File JSON tidak memiliki array 'questions' yang valid.`
    );
  }

  const seenCodesInFile = new Set<string>();

  for (const [index, q] of batch.questions.entries()) {
    const label = `[${fileLabel}] Soal #${index + 1} (${q.external_code ?? "tanpa kode"})`;

    if (!q.external_code || typeof q.external_code !== "string" || !q.external_code.trim()) {
      throw new Error(`${label}: 'external_code' wajib diisi.`);
    }
    if (seenCodesInFile.has(q.external_code)) {
      throw new Error(`${label}: 'external_code' duplikat dalam file JSON.`);
    }
    seenCodesInFile.add(q.external_code);

    if (!["TWK", "TIU", "TKP"].includes(q.subtest)) {
      throw new Error(
        `${label}: 'subtest' harus bernilai 'TWK', 'TIU', atau 'TKP'.`
      );
    }

    if (
      typeof q.sub_materi !== "string" ||
      !q.sub_materi.trim() ||
      typeof q.question_text !== "string" ||
      !q.question_text.trim() ||
      typeof q.explanation !== "string" ||
      !q.explanation.trim()
    ) {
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

async function fetchExistingQuestionKeys(supabase: SupabaseClient) {
  const existingCodes = new Set<string>();
  const existingTextToCode = new Map<string, string>();

  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("questions")
      .select("external_code, question_text")
      .range(from, from + FETCH_PAGE_SIZE - 1);

    if (error) {
      throw new Error(
        `Gagal memeriksa soal existing di Supabase: ${error.message}`
      );
    }

    if (!data || data.length === 0) {
      break;
    }

    for (const row of data) {
      const code =
        typeof row.external_code === "string" ? row.external_code.trim() : null;
      if (code) {
        existingCodes.add(code);
      }
      if (typeof row.question_text === "string" && code) {
        existingTextToCode.set(normalizeQuestionText(row.question_text), code);
      }
    }

    if (data.length < FETCH_PAGE_SIZE) {
      break;
    }
    from += FETCH_PAGE_SIZE;
  }

  return { existingCodes, existingTextToCode };
}

async function main() {
  loadEnvironment();

  const { files, usedFallback } = resolveTargetFiles(process.argv[2]);

  if (usedFallback) {
    console.log(
      `ℹ Folder '${QUESTIONS_DIR}' kosong/tidak memiliki file .json. Menggunakan cadangan '${FALLBACK_FILE}'.`
    );
  } else {
    console.log(`ℹ Ditemukan ${files.length} file JSON untuk diproses:`);
  }

  const allQuestions: QuestionInput[] = [];

  for (const filePath of files) {
    const relPath = path.relative(process.cwd(), filePath);
    const rawContent = readFileSync(filePath, "utf-8");
    const batch = JSON.parse(rawContent) as QuestionBatchFile;
    validateQuestions(batch, relPath);
    allQuestions.push(...batch.questions);
    console.log(`  ✓ ${relPath} (${batch.questions.length} soal valid)`);
  }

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

  const { existingCodes, existingTextToCode } =
    await fetchExistingQuestionKeys(supabase);

  const upsertRows: Array<Record<string, unknown>> = [];
  const seenCodesGlobal = new Set<string>();
  let insertedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (const q of allQuestions) {
    const code = q.external_code.trim();
    const normalizedText = normalizeQuestionText(q.question_text);

    if (seenCodesGlobal.has(code)) {
      skippedCount += 1;
      continue;
    }

    const existingOwnerCode = existingTextToCode.get(normalizedText);
    const isExistingCode = existingCodes.has(code);

    if (!isExistingCode && existingOwnerCode && existingOwnerCode !== code) {
      skippedCount += 1;
      continue;
    }

    seenCodesGlobal.add(code);
    existingTextToCode.set(normalizedText, code);

    if (isExistingCode) {
      updatedCount += 1;
    } else {
      insertedCount += 1;
      existingCodes.add(code);
    }

    upsertRows.push({
      external_code: code,
      subtest: q.subtest,
      topic_group: q.topic_group ?? null,
      sub_materi: q.sub_materi.trim(),
      is_official_2026: q.is_official_2026 ?? true,
      package_tag: q.package_tag ?? null,
      question_text: q.question_text,
      question_image_url: q.question_image_url ?? null,
      options: q.options,
      correct_option: q.correct_option ?? null,
      explanation: q.explanation,
      source_ref: q.source_ref ?? null,
    });
  }

  let processedCount = 0;
  for (let i = 0; i < upsertRows.length; i += INSERT_CHUNK_SIZE) {
    const chunk = upsertRows.slice(i, i + INSERT_CHUNK_SIZE);
    const { data, error } = await supabase
      .from("questions")
      .upsert(chunk, { onConflict: "external_code" })
      .select("id");

    if (error) {
      throw new Error(`Gagal melakukan upsert soal ke Supabase: ${error.message}`);
    }

    processedCount += data?.length ?? chunk.length;
  }

  console.log("");
  console.log("Ringkasan Seeding (Upsert by external_code):");
  console.log(`  • Total soal dibaca     : ${allQuestions.length}`);
  console.log(`  • Total diproses upsert : ${processedCount}`);
  console.log(`  • Soal baru ditambahkan : ${insertedCount}`);
  console.log(`  • Soal lama diperbarui  : ${updatedCount}`);
  console.log(`  • Dilewati (duplikat)   : ${skippedCount}`);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`✗ Error seeding: ${message}`);
  process.exit(1);
});
