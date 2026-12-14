import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Subtest } from "@/lib/questions/types";
import {
  MAX_SCORES,
  evaluatePassingGrade,
  formatDurationClock,
} from "@/lib/simulation/constants";
import {
  calculateServerScore,
  fetchQuestionsByIds,
  fetchSessionAnswerStates,
  finalizeSimulationSession,
  getSessionRemainingSeconds,
  mapExamSessionRow,
} from "@/lib/simulation/server";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

interface HasilPageProps {
  params: Promise<{ sessionId: string }>;
}

function formatUsedDuration(startedAt: string, finishedAt: string | null): string {
  if (!finishedAt) return "-";
  const diffSec = Math.max(
    0,
    Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000)
  );
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins === 0) return `${secs} detik`;
  return `${mins} menit ${secs} detik (${formatDurationClock(diffSec)})`;
}

async function HasilContent({ params }: HasilPageProps) {
  await connection();
  const { sessionId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/simulasi/${sessionId}/hasil`)}`);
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
              Gagal Memuat Hasil Simulasi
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

    const { session: finalized, error: finErr } =
      await finalizeSimulationSession(supabase, session.id, user.id);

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
          </Card>
        </div>
      );
    }
    session = finalized;
  }

  const [{ questions }, { answers }] = await Promise.all([
    fetchQuestionsByIds(supabase, session.question_ids),
    fetchSessionAnswerStates(supabase, session.id),
  ]);

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const stats: Record<
    Subtest,
    { total: number; answered: number; perfect: number; wrong: number; empty: number }
  > = {
    TWK: { total: 0, answered: 0, perfect: 0, wrong: 0, empty: 0 },
    TIU: { total: 0, answered: 0, perfect: 0, wrong: 0, empty: 0 },
    TKP: { total: 0, answered: 0, perfect: 0, wrong: 0, empty: 0 },
  };

  for (const q of questions) {
    const ans = answerMap.get(q.id);
    const selected = ans?.selectedOption ?? null;
    stats[q.subtest].total += 1;

    if (!selected) {
      stats[q.subtest].empty += 1;
    } else {
      stats[q.subtest].answered += 1;
      const earned = calculateServerScore(q, selected);
      if (earned === 5) {
        stats[q.subtest].perfect += 1;
      } else {
        stats[q.subtest].wrong += 1;
      }
    }
  }

  const evaluation = evaluatePassingGrade(session.passing_grade_category, {
    twk: session.score_twk,
    tiu: session.score_tiu,
    tkp: session.score_tkp,
    total: session.total_score,
  });

  const totalPercent = Math.round(
    (session.total_score / MAX_SCORES.TOTAL) * 100
  );

  const subtestCards: Array<{
    subtest: Subtest;
    title: string;
    score: number;
    max: number;
    min: number | null;
    passed: boolean | null;
  }> = [
    {
      subtest: "TWK",
      title: "Tes Wawasan Kebangsaan",
      score: session.score_twk,
      max: MAX_SCORES.TWK,
      min: evaluation.rule.twkMin,
      passed: evaluation.twkPassed,
    },
    {
      subtest: "TIU",
      title: "Tes Intelegensia Umum",
      score: session.score_tiu,
      max: MAX_SCORES.TIU,
      min: evaluation.rule.tiuMin,
      passed: evaluation.tiuPassed,
    },
    {
      subtest: "TKP",
      title: "Tes Karakteristik Pribadi",
      score: session.score_tkp,
      max: MAX_SCORES.TKP,
      min: evaluation.rule.tkpMin,
      passed: evaluation.tkpPassed,
    },
  ];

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
              Hasil Simulasi CAT
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Button>
            <form action={logoutAction}>
              <LogoutButton variant="ghost" hideLabelOnMobile />
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        {/* Kartu Ringkasan Skor Utama */}
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{session.title}</Badge>
                <Badge variant="outline">{evaluation.rule.label}</Badge>
              </div>

              {evaluation.isPassed ? (
                <Badge
                  variant="success"
                  className="h-7 px-3 text-xs font-bold tracking-wide"
                >
                  <CheckCircle2 className="size-3.5" />
                  LULUS PASSING GRADE
                </Badge>
              ) : (
                <Badge
                  variant="destructive"
                  className="h-7 px-3 text-xs font-bold tracking-wide"
                >
                  <XCircle className="size-3.5" />
                  TIDAK LULUS PASSING GRADE
                </Badge>
              )}
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {evaluation.isPassed
                    ? "Selamat! Anda Memenuhi Ambang Batas"
                    : "Belum Memenuhi Ambang Batas"}
                </CardTitle>
                <CardDescription className="text-sm sm:text-base">
                  Syarat kelulusan kategori {evaluation.rule.label}:{" "}
                  <strong className="text-foreground">
                    {evaluation.rule.summary}
                  </strong>
                </CardDescription>
              </div>

              <div className="rounded-xl border border-border bg-secondary/70 px-5 py-3 text-left sm:text-right">
                <p className="text-xs font-medium text-muted-foreground">
                  Total Skor SKD
                </p>
                <p className="text-3xl font-extrabold text-primary tabular-nums sm:text-4xl">
                  {session.total_score}
                  <span className="text-base font-normal text-muted-foreground">
                    {" "}
                    / {MAX_SCORES.TOTAL}
                  </span>
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2 rounded-xl border border-border bg-secondary/50 p-4">
              <div className="flex items-center justify-between text-xs font-medium sm:text-sm">
                <span className="text-muted-foreground">
                  Capaian Skor Keseluruhan
                </span>
                <span className="font-semibold text-foreground tabular-nums">
                  {totalPercent}% dari {MAX_SCORES.TOTAL} poin
                </span>
              </div>
              <Progress value={totalPercent} />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5" />
                  Waktu pengerjaan:{" "}
                  <strong className="text-foreground">
                    {formatUsedDuration(session.started_at, session.finished_at)}
                  </strong>
                </span>
                {evaluation.rule.totalMin !== null && (
                  <span>
                    Target Kumulatif:{" "}
                    <strong
                      className={cn(
                        evaluation.totalPassed
                          ? "text-success"
                          : "text-destructive"
                      )}
                    >
                      {session.total_score} / ≥ {evaluation.rule.totalMin}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            {!evaluation.isPassed && evaluation.failedReasons.length > 0 && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                <div className="mb-1.5 flex items-center gap-2 font-semibold">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>Poin yang Belum Memenuhi Ambang Batas:</span>
                </div>
                <ul className="list-inside list-disc space-y-1 text-xs sm:text-sm">
                  {evaluation.failedReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 3 Kartu Rincian Subtes: TWK, TIU, TKP */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {subtestCards.map((item) => {
            const subStats = stats[item.subtest];
            const percent = Math.round((item.score / item.max) * 100);

            return (
              <Card
                key={item.subtest}
                className={cn(
                  "border-border bg-card shadow-xs",
                  item.passed === true && "border-success/35",
                  item.passed === false && "border-destructive/35"
                )}
              >
                <CardHeader className="space-y-2 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default">{item.subtest}</Badge>
                    {item.passed === true && (
                      <Badge variant="success">
                        <CheckCircle2 className="size-3" />
                        Memenuhi (≥ {item.min})
                      </Badge>
                    )}
                    {item.passed === false && (
                      <Badge variant="destructive">
                        <XCircle className="size-3" />
                        Kurang (&lt; {item.min})
                      </Badge>
                    )}
                    {item.passed === null && (
                      <Badge variant="secondary">Kumulatif</Badge>
                    )}
                  </div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    {item.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-bold text-foreground tabular-nums">
                      {item.score}
                      <span className="text-sm font-normal text-muted-foreground">
                        {" "}
                        / {item.max}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {percent}%
                    </span>
                  </div>

                  <Progress value={percent} />

                  <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-secondary/50 p-2.5 text-center text-xs">
                    <div>
                      <div className="font-bold text-success tabular-nums">
                        {subStats.perfect}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {item.subtest === "TKP" ? "Skor 5" : "Benar"}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-foreground tabular-nums">
                        {subStats.wrong}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {item.subtest === "TKP" ? "Skor 1–4" : "Salah"}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-muted-foreground tabular-nums">
                        {subStats.empty}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Kosong
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Tombol Aksi */}
        <Card className="border-border bg-card shadow-xs">
          <CardFooter className="flex flex-col gap-3 border-0 bg-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                size="lg"
                className="h-11"
                nativeButton={false}
                render={<Link href="/dashboard" />}
              >
                <ArrowLeft className="size-4" />
                Dashboard
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="h-11"
                nativeButton={false}
                render={<Link href="/simulasi" />}
              >
                <RotateCcw className="size-4" />
                Simulasi Baru
              </Button>
            </div>

            <Button
              size="lg"
              className="h-11 w-full sm:w-auto"
              nativeButton={false}
              render={<Link href={`/simulasi/${session.id}/pembahasan`} />}
            >
              <BookOpenCheck className="size-4" />
              Review Pembahasan ({questions.length} Soal)
              <ArrowRight className="size-4" />
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

function HasilSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-28 animate-pulse rounded bg-muted-foreground/15" />
          <div className="h-8 w-24 animate-pulse rounded bg-muted-foreground/15" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div className="h-56 animate-pulse rounded-xl border border-border bg-background" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-44 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-44 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-44 animate-pulse rounded-xl border border-border bg-background" />
        </div>
      </main>
    </div>
  );
}

export default function HasilPage(props: HasilPageProps) {
  return (
    <Suspense fallback={<HasilSkeleton />}>
      <HasilContent params={props.params} />
    </Suspense>
  );
}
