import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import { ScoreTrendChart } from "@/components/dashboard/score-trend-chart";
import { SimulationHistoryTable } from "@/components/dashboard/simulation-history-table";
import { WeakestMateriCard } from "@/components/dashboard/weakest-materi-card";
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
import {
  parseTargetCategory,
  TARGET_CATEGORY_LABELS,
} from "@/lib/auth/username";
import { fetchDashboardData } from "@/lib/dashboard/analytics";
import {
  formatDurationClock,
  MAX_SCORES,
  PASSING_GRADE_RULES,
} from "@/lib/simulation/constants";
import { createClient } from "@/lib/supabase/server";

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, target_category")
    .eq("id", user.id)
    .maybeSingle();

  const username =
    profile?.username ??
    (typeof user.user_metadata?.username === "string"
      ? user.user_metadata.username
      : user.email?.split("@")[0] ?? "Peserta");

  const targetCategory = parseTargetCategory(
    profile?.target_category ?? user.user_metadata?.target_category
  );

  const dashboard = await fetchDashboardData(supabase, user.id, targetCategory);
  const { kpi } = dashboard;
  const passingRule = PASSING_GRADE_RULES[targetCategory];

  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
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
              Dashboard Progress
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="hidden h-9 sm:inline-flex"
              nativeButton={false}
              render={<Link href="/belajar" />}
            >
              <BookOpen className="size-4" />
              Mode Belajar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="hidden h-9 sm:inline-flex"
              nativeButton={false}
              render={<Link href="/simulasi" />}
            >
              <Clock className="size-4" />
              Simulasi CAT
            </Button>
            <form action={logoutAction}>
              <LogoutButton variant="outline" hideLabelOnMobile />
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        {/* Ringkasan Pengguna & Akses Cepat */}
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="success">
                <CheckCircle2 className="size-3.5" />
                Persiapan SKD 2026
              </Badge>
              <Badge variant="secondary">
                Formasi: {TARGET_CATEGORY_LABELS[targetCategory]}
              </Badge>
            </div>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <CardTitle className="flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
                  <User className="size-6 shrink-0 text-primary" />
                  <span>Halo, {username}!</span>
                </CardTitle>
                <CardDescription className="text-sm leading-relaxed sm:text-base">
                  Target ambang batas Anda:{" "}
                  <strong className="text-foreground">
                    {passingRule.summary}
                  </strong>{" "}
                  (KEPMENPANRB No. 674 Tahun 2026).
                </CardDescription>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 border-primary/30 text-primary hover:bg-accent hover:text-primary"
                  nativeButton={false}
                  render={<Link href="/belajar" />}
                >
                  <BookOpen className="size-4" />
                  Mode Belajar
                </Button>
                <Button
                  size="lg"
                  className="h-11"
                  nativeButton={false}
                  render={<Link href="/simulasi" />}
                >
                  <Clock className="size-4" />
                  Mulai Simulasi CAT
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Banner Sesi Simulasi Aktif (jika ada) */}
        {dashboard.activeSession && (
          <Card className="border-primary/35 bg-accent/60 shadow-xs">
            <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Clock className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Simulasi Sedang Berlangsung: {dashboard.activeSession.title}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Sisa waktu sekitar{" "}
                    <strong className="text-foreground">
                      {formatDurationClock(
                        dashboard.activeSession.remainingSeconds
                      )}
                    </strong>
                    . Segera lanjutkan sebelum waktu berakhir.
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                className="h-9 w-full shrink-0 sm:w-auto"
                nativeButton={false}
                render={
                  <Link href={`/simulasi/${dashboard.activeSession.id}`} />
                }
              >
                <Play className="size-3.5" />
                Lanjutkan Simulasi
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Pesan Error Query (jika ada) */}
        {dashboard.error && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="flex items-center gap-2.5 py-4 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <span>Gagal memuat sebagian data analitik: {dashboard.error}</span>
            </CardContent>
          </Card>
        )}

        {/* Kartu Navigasi Cepat 2 Mode */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="flex flex-col justify-between border-border bg-card shadow-xs transition-colors hover:border-primary/35">
            <CardHeader className="space-y-2 pb-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                  <BookOpen className="size-5" />
                </span>
                <Badge variant="outline">Tanpa Tekanan Waktu</Badge>
              </div>
              <CardTitle className="text-lg font-bold text-foreground">
                Mode Belajar (Pemula)
              </CardTitle>
              <CardDescription className="leading-relaxed">
                Pelajari soal per subtes dan sub-materi secara bertahap dengan
                pembahasan instan serta rincian bobot skor 1–5.
              </CardDescription>
            </CardHeader>
            <CardFooter className="border-t border-border/60 bg-secondary/40 p-4">
              <Button
                variant="outline"
                size="lg"
                className="h-10 w-full border-primary/25 text-primary hover:bg-accent hover:text-primary"
                nativeButton={false}
                render={<Link href="/belajar" />}
              >
                Buka Mode Belajar
                <ArrowRight className="size-4" />
              </Button>
            </CardFooter>
          </Card>

          <Card className="flex flex-col justify-between border-border bg-card shadow-xs transition-colors hover:border-primary/35">
            <CardHeader className="space-y-2 pb-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                  <Clock className="size-5" />
                </span>
                <Badge variant="default">110 Soal · 100 Menit</Badge>
              </div>
              <CardTitle className="text-lg font-bold text-foreground">
                Mode Simulasi CAT SKD
              </CardTitle>
              <CardDescription className="leading-relaxed">
                Latih manajemen waktu mirip CAT BKN (30 TWK, 35 TIU, 45 TKP)
                lengkap dengan evaluasi Passing Grade otomatis.
              </CardDescription>
            </CardHeader>
            <CardFooter className="border-t border-border/60 bg-secondary/40 p-4">
              <Button
                size="lg"
                className="h-10 w-full"
                nativeButton={false}
                render={<Link href="/simulasi" />}
              >
                Buka Simulasi CAT
                <ArrowRight className="size-4" />
              </Button>
            </CardFooter>
          </Card>
        </div>

        {kpi.totalCompleted === 0 ? (
          /* Empty State Ramah untuk Pengguna Baru */
          <>
            <Card className="border-dashed border-border bg-card shadow-sm">
              <CardHeader className="items-center space-y-3 py-8 text-center sm:py-12">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
                  <Sparkles className="size-7" />
                </span>
                <CardTitle className="text-xl font-bold text-foreground sm:text-2xl">
                  Belum Ada Riwayat Simulasi Selesai
                </CardTitle>
                <CardDescription className="max-w-lg text-sm leading-relaxed sm:text-base">
                  Selesaikan simulasi CAT pertama Anda untuk melihat grafik
                  perkembangan skor, persentase kelulusan Passing Grade, serta
                  rekomendasi sub-materi terlemah secara otomatis.
                </CardDescription>

                <div className="flex w-full flex-col gap-3 pt-3 sm:w-auto sm:flex-row">
                  <Button
                    size="lg"
                    className="h-11"
                    nativeButton={false}
                    render={<Link href="/simulasi" />}
                  >
                    <Clock className="size-4" />
                    Mulai Simulasi Pertama
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-11"
                    nativeButton={false}
                    render={<Link href="/belajar" />}
                  >
                    <BookOpen className="size-4" />
                    Mulai Mode Belajar
                  </Button>
                </div>
              </CardHeader>
            </Card>

            {dashboard.weakestSubMateri.length > 0 && (
              <WeakestMateriCard
                items={dashboard.weakestSubMateri}
                totalTrackedAnswers={dashboard.totalTrackedAnswers}
              />
            )}
          </>
        ) : (
          /* Dashboard Analitik Lengkap */
          <>
            {/* 4 Kartu Statistik Ringkas (KPI Cards) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-border bg-card shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide">
                    Total Simulasi Selesai
                  </CardDescription>
                  <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-primary">
                    <ClipboardCheck className="size-4" />
                  </span>
                </CardHeader>
                <CardContent className="space-y-1">
                  <div className="text-3xl font-extrabold text-foreground tabular-nums">
                    {kpi.totalCompleted}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Paket CAT 110 soal selesai
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide">
                    Skor Tertinggi
                  </CardDescription>
                  <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-primary">
                    <Trophy className="size-4" />
                  </span>
                </CardHeader>
                <CardContent className="space-y-1">
                  <div className="text-3xl font-extrabold text-primary tabular-nums">
                    {kpi.highestScore?.total ?? 0}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      / {MAX_SCORES.TOTAL}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    TWK {kpi.highestScore?.twk ?? 0} · TIU{" "}
                    {kpi.highestScore?.tiu ?? 0} · TKP{" "}
                    {kpi.highestScore?.tkp ?? 0}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide">
                    Kelulusan Passing Grade
                  </CardDescription>
                  <span
                    className={
                      kpi.passedCount > 0
                        ? "flex size-8 items-center justify-center rounded-lg bg-success/10 text-success"
                        : "flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                    }
                  >
                    <Award className="size-4" />
                  </span>
                </CardHeader>
                <CardContent className="space-y-1">
                  <div className="text-3xl font-extrabold text-foreground tabular-nums">
                    {kpi.passRatePercent}%
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    <strong className="text-foreground">
                      {kpi.passedCount} dari {kpi.totalCompleted}
                    </strong>{" "}
                    tryout Lulus
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide">
                    Rata-rata Skor
                  </CardDescription>
                  <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-primary">
                    <BarChart3 className="size-4" />
                  </span>
                </CardHeader>
                <CardContent className="space-y-1">
                  <div className="text-3xl font-extrabold text-foreground tabular-nums">
                    {kpi.averageScores.total}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      / {MAX_SCORES.TOTAL}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    TWK {kpi.averageScores.twk} · TIU {kpi.averageScores.tiu} ·
                    TKP {kpi.averageScores.tkp}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Grafik Perkembangan Skor */}
            <ScoreTrendChart
              data={dashboard.trendPoints}
              passingGradeLines={dashboard.passingGradeLines}
            />

            {/* Analisis Sub-Materi Terlemah */}
            <WeakestMateriCard
              items={dashboard.weakestSubMateri}
              totalTrackedAnswers={dashboard.totalTrackedAnswers}
            />

            {/* Tabel Riwayat Simulasi */}
            <SimulationHistoryTable items={dashboard.history} />
          </>
        )}
      </main>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-32 animate-pulse rounded bg-muted-foreground/15" />
          <div className="h-8 w-24 animate-pulse rounded bg-muted-foreground/15" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div className="h-36 animate-pulse rounded-xl border border-border bg-background" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-44 animate-pulse rounded-xl border border-border bg-background" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-28 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-28 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-28 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-28 animate-pulse rounded-xl border border-border bg-background" />
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-border bg-background" />
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
