"use server";

import { redirect } from "next/navigation";
import { parseTargetCategory } from "@/lib/auth/username";
import {
  DISABILITY_DURATION_SECONDS,
  STANDARD_DURATION_SECONDS,
} from "@/lib/simulation/constants";
import {
  finalizeSimulationSession,
  getSessionRemainingSeconds,
  mapExamSessionRow,
  pickSimulationQuestionIds,
} from "@/lib/simulation/server";
import { createClient } from "@/lib/supabase/server";

export type StartSimulationState = {
  error?: string;
};

export async function startSimulationAction(
  _prevState: StartSimulationState,
  formData: FormData
): Promise<StartSimulationState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/simulasi");
  }

  const category = parseTargetCategory(formData.get("passingGradeCategory"));
  const durationMode = String(formData.get("durationMode") ?? "standard");
  const durationSeconds =
    durationMode === "disability"
      ? DISABILITY_DURATION_SECONDS
      : STANDARD_DURATION_SECONDS;

  // Tutup sesi in_progress yang sudah lewat batas waktunya jika ada
  const { data: activeRows } = await supabase
    .from("exam_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("mode", "simulation")
    .eq("status", "in_progress");

  for (const row of activeRows ?? []) {
    const mapped = mapExamSessionRow(row as Record<string, unknown>);
    const remaining = getSessionRemainingSeconds(
      mapped.started_at,
      mapped.duration_seconds
    );
    if (remaining <= 0) {
      await finalizeSimulationSession(supabase, mapped.id, user.id);
    }
  }

  const { questionIds, error: pickError } =
    await pickSimulationQuestionIds(supabase);

  if (pickError || questionIds.length === 0) {
    return {
      error:
        pickError ??
        "Bank soal belum mencukupi untuk memulai Simulasi CAT SKD 110 soal.",
    };
  }

  const { count } = await supabase
    .from("exam_sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("mode", "simulation");

  const nextNumber = (count ?? 0) + 1;
  const title = `Simulasi CAT SKD #${nextNumber}`;

  const { data: inserted, error: insertError } = await supabase
    .from("exam_sessions")
    .insert({
      user_id: user.id,
      mode: "simulation",
      title,
      passing_grade_category: category,
      status: "in_progress",
      duration_seconds: durationSeconds,
      question_ids: questionIds,
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    return {
      error: `Gagal membuat sesi simulasi: ${insertError?.message ?? "Terjadi kesalahan."}`,
    };
  }

  redirect(`/simulasi/${inserted.id}`);
}
