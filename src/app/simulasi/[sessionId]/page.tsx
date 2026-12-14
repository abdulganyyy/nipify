import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { SimulationExam } from "@/components/simulasi/simulation-exam";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  fetchQuestionsByIds,
  fetchSessionAnswerStates,
  finalizeSimulationSession,
  getSessionRemainingSeconds,
  mapExamSessionRow,
  sanitizeQuestionsForExamClient,
} from "@/lib/simulation/server";
import { createClient } from "@/lib/supabase/server";

interface SimulationSessionPageProps {
  params: Promise<{ sessionId: string }>;
}

async function SimulationSessionContent({
  params,
}: SimulationSessionPageProps) {
  await connection();
  const { sessionId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/simulasi/${sessionId}`)}`);
  }

  const { data: sessionRaw, error: sessionErr } = await supabase
    .from("exam_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .eq("mode", "simulation")
    .maybeSingle();

  if (sessionErr) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary p-4">
        <Card className="w-full max-w-md border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">
              Gagal Memuat Sesi Ujian
            </CardTitle>
            <CardDescription>{sessionErr.message}</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/simulasi" />}
            >
              <ArrowLeft className="size-4" />
              Kembali
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (!sessionRaw) {
    notFound();
  }

  const session = mapExamSessionRow(sessionRaw as Record<string, unknown>);

  if (session.status === "completed") {
    redirect(`/simulasi/${session.id}/hasil`);
  }

  const remainingSeconds = getSessionRemainingSeconds(
    session.started_at,
    session.duration_seconds
  );

  if (remainingSeconds <= 0 || session.status === "expired") {
    await finalizeSimulationSession(supabase, session.id, user.id);
    redirect(`/simulasi/${session.id}/hasil`);
  }

  const [{ questions, error: qError }, { answers, error: ansError }] =
    await Promise.all([
      fetchQuestionsByIds(supabase, session.question_ids),
      fetchSessionAnswerStates(supabase, session.id),
    ]);

  if (qError || ansError || questions.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary p-4">
        <Card className="w-full max-w-md border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">
              Gagal Memuat Soal Simulasi
            </CardTitle>
            <CardDescription>
              {qError ?? ansError ?? "Daftar soal untuk sesi ini kosong."}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/simulasi" />}
            >
              <ArrowLeft className="size-4" />
              Kembali ke Simulasi
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Sanitasi ketat: hapus kunci jawaban, bobot skor, dan pembahasan sebelum dikirim ke klien
  const clientQuestions = sanitizeQuestionsForExamClient(questions);

  return (
    <SimulationExam
      sessionId={session.id}
      title={session.title}
      passingGradeCategory={session.passing_grade_category}
      startedAt={session.started_at}
      durationSeconds={session.duration_seconds}
      serverNow={new Date().toISOString()}
      questions={clientQuestions}
      initialAnswers={answers}
    />
  );
}

function SimulationSessionSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-44 animate-pulse rounded bg-muted-foreground/15" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-24 animate-pulse rounded bg-muted-foreground/15" />
            <div className="h-9 w-28 animate-pulse rounded bg-muted-foreground/15" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-112 animate-pulse rounded-xl border border-border bg-background lg:col-span-8" />
          <div className="hidden h-112 animate-pulse rounded-xl border border-border bg-background lg:col-span-4 lg:block" />
        </div>
      </main>
    </div>
  );
}

export default function SimulationSessionPage(
  props: SimulationSessionPageProps
) {
  return (
    <Suspense fallback={<SimulationSessionSkeleton />}>
      <SimulationSessionContent params={props.params} />
    </Suspense>
  );
}
