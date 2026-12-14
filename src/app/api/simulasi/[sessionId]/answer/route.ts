import { NextResponse, type NextRequest } from "next/server";
import { mapQuestionRow } from "@/lib/questions/queries";
import { SUBMIT_GRACE_SECONDS } from "@/lib/simulation/constants";
import {
  calculateServerScore,
  finalizeSimulationSession,
  getSessionRemainingSeconds,
  isValidOptionKey,
  mapExamSessionRow,
} from "@/lib/simulation/server";
import { createClient } from "@/lib/supabase/server";

interface AnswerPayload {
  questionId?: unknown;
  selectedOption?: unknown;
  isSkipped?: unknown;
  isFlagged?: unknown;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: AnswerPayload;
  try {
    body = (await request.json()) as AnswerPayload;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const questionId =
    typeof body.questionId === "string" ? body.questionId.trim() : "";
  if (!questionId) {
    return NextResponse.json(
      { error: "questionId wajib diisi." },
      { status: 400 }
    );
  }

  const selectedOption =
    body.selectedOption === null || body.selectedOption === undefined
      ? null
      : isValidOptionKey(body.selectedOption)
        ? body.selectedOption
        : null;

  if (
    body.selectedOption !== null &&
    body.selectedOption !== undefined &&
    selectedOption === null
  ) {
    return NextResponse.json(
      { error: "Opsi jawaban harus berupa A, B, C, D, E, atau null." },
      { status: 400 }
    );
  }

  const isSkipped = Boolean(body.isSkipped);
  const isFlagged = Boolean(body.isFlagged);

  const { data: sessionRaw, error: sessionErr } = await supabase
    .from("exam_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .eq("mode", "simulation")
    .maybeSingle();

  if (sessionErr) {
    return NextResponse.json({ error: sessionErr.message }, { status: 500 });
  }
  if (!sessionRaw) {
    return NextResponse.json(
      { error: "Sesi simulasi tidak ditemukan." },
      { status: 404 }
    );
  }

  const session = mapExamSessionRow(sessionRaw as Record<string, unknown>);
  if (session.status !== "in_progress") {
    return NextResponse.json(
      { error: "Sesi ujian sudah selesai.", expired: true },
      { status: 409 }
    );
  }

  const remainingWithGrace = getSessionRemainingSeconds(
    session.started_at,
    session.duration_seconds + SUBMIT_GRACE_SECONDS
  );

  if (remainingWithGrace <= 0) {
    await finalizeSimulationSession(supabase, session.id, user.id);
    return NextResponse.json(
      { error: "Waktu ujian telah habis.", expired: true },
      { status: 409 }
    );
  }

  const questionIndex = session.question_ids.indexOf(questionId);
  if (questionIndex === -1) {
    return NextResponse.json(
      { error: "Soal tidak termasuk dalam sesi ini." },
      { status: 400 }
    );
  }
  const questionOrder = questionIndex + 1;

  const { data: questionRaw, error: qErr } = await supabase
    .from("questions")
    .select(
      "id, external_code, subtest, topic_group, sub_materi, is_official_2026, package_tag, question_text, question_image_url, options, correct_option, explanation, source_ref"
    )
    .eq("id", questionId)
    .maybeSingle();

  if (qErr || !questionRaw) {
    return NextResponse.json(
      { error: qErr?.message ?? "Soal tidak ditemukan." },
      { status: 404 }
    );
  }

  const question = mapQuestionRow(questionRaw as Record<string, unknown>);
  if (!question) {
    return NextResponse.json(
      { error: "Format soal tidak valid." },
      { status: 500 }
    );
  }

  const scoreEarned = calculateServerScore(question, selectedOption);
  const answeredAt = new Date().toISOString();

  const basePayload = {
    session_id: session.id,
    user_id: user.id,
    question_id: question.id,
    question_order: questionOrder,
    selected_option: selectedOption,
    score_earned: scoreEarned,
    is_skipped: selectedOption ? false : isSkipped,
    answered_at: answeredAt,
  };

  const { error: upsertErr } = await supabase
    .from("user_answers")
    .upsert(
      { ...basePayload, is_flagged: isFlagged },
      { onConflict: "session_id,question_id" }
    );

  if (upsertErr) {
    if (upsertErr.message.includes("is_flagged")) {
      const { error: fallbackErr } = await supabase
        .from("user_answers")
        .upsert(basePayload, { onConflict: "session_id,question_id" });

      if (fallbackErr) {
        return NextResponse.json(
          { error: fallbackErr.message },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        savedAt: answeredAt,
        flagSupported: false,
      });
    }

    return NextResponse.json({ error: upsertErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    savedAt: answeredAt,
    flagSupported: true,
  });
}
