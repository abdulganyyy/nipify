import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import { SimulationReview } from "@/components/simulasi/simulation-review";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  calculateServerScore,
  fetchQuestionsByIds,
  fetchSessionAnswerStates,
  finalizeSimulationSession,
  getSessionRemainingSeconds,
  mapExamSessionRow,
} from "@/lib/simulation/server";
import type { SimulationReviewItem } from "@/lib/simulation/types";
import { createClient } from "@/lib/supabase/server";

interface PembahasanPageProps {
  params: Promise<{ sessionId: string }>;
}

async function PembahasanContent({ params }: PembahasanPageProps) {
  await connection();
  const { sessionId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      `/login?next=${encodeURIComponent(`/simulasi/${sessionId}/pembahasan`)}`
    );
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
              Gagal Memuat Pembahasan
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

  let session = mapExamSessionRow(sessionRaw as Record<string, unknown>);

  if (session.status !== "completed") {
    const remaining = getSessionRemainingSeconds(
      session.started_at,
      session.duration_seconds
    );
    if (remaining > 0 && session.status === "in_progress") {
      redirect(`/simulasi/${session.id}`);
    }

    const { session: finalized, error: finErr } = await finalizeSimulationSession(
      supabase,
      session.id,
      user.id
    );
    if (finErr || !finalized) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-secondary p-4">
          <Card className="w-full max-w-md border-destructive/30">
            <CardHeader>
              <CardTitle className="text-destructive">
                Gagal Menghitung Skor
              </CardTitle>
              <CardDescription>{finErr ?? "Terjadi kesalahan."}</CardDescription>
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
    session = finalized;
  }

  const [{ questions, error: qErr }, { answers, error: aErr }] =
    await Promise.all([
      fetchQuestionsByIds(supabase, session.question_ids),
      fetchSessionAnswerStates(supabase, session.id),
    ]);

  if (qErr || aErr) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary p-4">
        <Card className="w-full max-w-md border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">
              Gagal Memuat Soal Pembahasan
            </CardTitle>
            <CardDescription>{qErr ?? aErr}</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`/simulasi/${session.id}/hasil`} />}
            >
              <ArrowLeft className="size-4" />
              Kembali ke Hasil
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const reviewItems: SimulationReviewItem[] = questions.map((question, idx) => {
    const ans = answerMap.get(question.id);
    const selectedOption = ans?.selectedOption ?? null;
    const scoreEarned = calculateServerScore(question, selectedOption);

    return {
      order: idx + 1,
      question,
      selectedOption,
      scoreEarned,
      isFlagged: Boolean(ans?.isFlagged),
      isSkipped: Boolean(ans?.isSkipped),
    };
  });

  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" />
              </span>
              <span className="text-lg font-bold tracking-tight text-foreground">
                Nipify
              </span>
            </Link>
            <Badge variant="outline" className="hidden sm:inline-flex">
              Pembahasan Simulasi
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              nativeButton={false}
              render={<Link href={`/simulasi/${session.id}/hasil`} />}
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Hasil Ujian</span>
            </Button>
            <form action={logoutAction}>
              <LogoutButton variant="ghost" hideLabelOnMobile />
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <SimulationReview
          sessionId={session.id}
          title={session.title}
          totalScore={session.total_score}
          isPassed={session.is_passed}
          items={reviewItems}
        />
      </main>
    </div>
  );
}

function PembahasanSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-28 animate-pulse rounded bg-muted-foreground/15" />
          <div className="h-8 w-24 animate-pulse rounded bg-muted-foreground/15" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div className="h-36 animate-pulse rounded-xl border border-border bg-background" />
        <div className="h-24 animate-pulse rounded-xl border border-border bg-background" />
        <div className="h-80 animate-pulse rounded-xl border border-border bg-background" />
      </main>
    </div>
  );
}

export default function PembahasanPage(props: PembahasanPageProps) {
  return (
    <Suspense fallback={<PembahasanSkeleton />}>
      <PembahasanContent params={props.params} />
    </Suspense>
  );
}
