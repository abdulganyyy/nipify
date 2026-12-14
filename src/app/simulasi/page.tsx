import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import {
  SimulationPrep,
  type ActiveSessionSummary,
  type LatestCompletedSummary,
} from "@/components/simulasi/simulation-prep";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseTargetCategory } from "@/lib/auth/username";
import {
  fetchSimulationBankStatus,
  finalizeSimulationSession,
  getSessionRemainingSeconds,
  mapExamSessionRow,
} from "@/lib/simulation/server";
import { createClient } from "@/lib/supabase/server";

async function SimulasiContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/simulasi");
  }

  const [{ data: profile }, bankStatus, { data: inProgressRows }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("target_category")
        .eq("id", user.id)
        .maybeSingle(),
      fetchSimulationBankStatus(supabase),
      supabase
        .from("exam_sessions")
        .select("*")
        .eq("user_id", user.id)
        .eq("mode", "simulation")
        .eq("status", "in_progress")
        .order("started_at", { ascending: false }),
    ]);

  const defaultCategory = parseTargetCategory(
    profile?.target_category ?? user.user_metadata?.target_category
  );

  let activeSession: ActiveSessionSummary | null = null;

  for (const rawRow of inProgressRows ?? []) {
    const mapped = mapExamSessionRow(rawRow as Record<string, unknown>);
    const remaining = getSessionRemainingSeconds(
      mapped.started_at,
      mapped.duration_seconds
    );

    if (remaining <= 0) {
      await finalizeSimulationSession(supabase, mapped.id, user.id);
      continue;
    }

    if (!activeSession) {
      const { count: answeredCount } = await supabase
        .from("user_answers")
        .select("id", { count: "exact", head: true })
        .eq("session_id", mapped.id)
        .not("selected_option", "is", null);

      activeSession = {
        id: mapped.id,
        title: mapped.title,
        passingGradeCategory: mapped.passing_grade_category,
        startedAt: mapped.started_at,
        durationSeconds: mapped.duration_seconds,
        initialRemainingSeconds: remaining,
        answeredCount: answeredCount ?? 0,
        totalQuestions: mapped.question_ids.length,
      };
    }
  }

  const { data: latestRow } = await supabase
    .from("exam_sessions")
    .select("id, title, total_score, is_passed")
    .eq("user_id", user.id)
    .eq("mode", "simulation")
    .eq("status", "completed")
    .order("finished_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const latestCompleted: LatestCompletedSummary | null = latestRow
    ? {
        id: String(latestRow.id),
        title: String(latestRow.title),
        totalScore: Number(latestRow.total_score ?? 0),
        isPassed:
          typeof latestRow.is_passed === "boolean" ? latestRow.is_passed : null,
      }
    : null;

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
              Simulasi CAT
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

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <SimulationPrep
          defaultCategory={defaultCategory}
          bankStatus={bankStatus}
          activeSession={activeSession}
          latestCompleted={latestCompleted}
        />
      </main>
    </div>
  );
}

function SimulasiSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-28 animate-pulse rounded bg-muted-foreground/15" />
          <div className="h-8 w-24 animate-pulse rounded bg-muted-foreground/15" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div className="h-52 animate-pulse rounded-xl border border-border bg-background" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="h-80 animate-pulse rounded-xl border border-border bg-background lg:col-span-3" />
          <div className="h-80 animate-pulse rounded-xl border border-border bg-background lg:col-span-2" />
        </div>
      </main>
    </div>
  );
}

export default function SimulasiPage() {
  return (
    <Suspense fallback={<SimulasiSkeleton />}>
      <SimulasiContent />
    </Suspense>
  );
}
