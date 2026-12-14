"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Loader2,
  Play,
  ShieldCheck,
} from "lucide-react";
import {
  startSimulationAction,
  type StartSimulationState,
} from "@/app/actions/simulation";
import {
  TARGET_CATEGORIES,
  TARGET_CATEGORY_LABELS,
  type TargetCategory,
} from "@/lib/auth/username";
import {
  MAX_SCORES,
  PASSING_GRADE_RULES,
  SIMULATION_QUOTAS,
  TOTAL_SIMULATION_QUESTIONS,
  formatDurationClock,
} from "@/lib/simulation/constants";
import type { SimulationQuestionBankStatus } from "@/lib/simulation/server";
import { cn } from "@/lib/utils";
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

export interface ActiveSessionSummary {
  id: string;
  title: string;
  passingGradeCategory: TargetCategory;
  startedAt: string;
  durationSeconds: number;
  initialRemainingSeconds: number;
  answeredCount: number;
  totalQuestions: number;
}

export interface LatestCompletedSummary {
  id: string;
  title: string;
  totalScore: number;
  isPassed: boolean | null;
}

interface SimulationPrepProps {
  defaultCategory: TargetCategory;
  bankStatus: SimulationQuestionBankStatus;
  activeSession: ActiveSessionSummary | null;
  latestCompleted: LatestCompletedSummary | null;
}

const INITIAL_STATE: StartSimulationState = {};

export function SimulationPrep({
  defaultCategory,
  bankStatus,
  activeSession,
  latestCompleted,
}: SimulationPrepProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<TargetCategory>(defaultCategory);
  const [durationMode, setDurationMode] = useState<"standard" | "disability">(
    "standard"
  );
  const [state, formAction, isPending] = useActionState(
    startSimulationAction,
    INITIAL_STATE
  );

  const [activeRemaining, setActiveRemaining] = useState<number>(
    activeSession?.initialRemainingSeconds ?? 0
  );

  useEffect(() => {
    if (!activeSession) return;
    const endTimeMs =
      Date.parse(activeSession.startedAt) +
      activeSession.durationSeconds * 1000;

    const update = () => {
      const diff = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
      setActiveRemaining(diff);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  return (
    <div className="space-y-6">
      {/* Banner Sesi Belum Selesai */}
      {activeSession && activeRemaining > 0 && (
        <Card className="border-primary/40 bg-accent/50 shadow-sm">
          <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">Sesi Berlangsung</Badge>
                <Badge variant="outline" className="bg-background">
                  {TARGET_CATEGORY_LABELS[activeSession.passingGradeCategory]}
                </Badge>
              </div>
              <CardTitle className="text-lg font-bold text-foreground sm:text-xl">
                {activeSession.title} Belum Selesai
              </CardTitle>
              <CardDescription className="text-sm text-foreground/80">
                Progres Anda tersimpan otomatis:{" "}
                <strong className="text-foreground">
                  {activeSession.answeredCount}/{activeSession.totalQuestions}{" "}
                  soal terjawab
                </strong>{" "}
                · Sisa waktu{" "}
                <span className="font-mono font-semibold text-primary tabular-nums">
                  {formatDurationClock(activeRemaining)}
                </span>
              </CardDescription>
            </div>

            <Button
              size="lg"
              className="h-11 shrink-0"
              nativeButton={false}
              render={<Link href={`/simulasi/${activeSession.id}`} />}
            >
              <Play className="size-4" />
              Lanjutkan Sesi
            </Button>
          </CardHeader>
        </Card>
      )}

      {/* Header Informasi Utama */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-primary/25 bg-accent text-accent-foreground"
              >
                <ShieldCheck className="size-3" />
                KEPMENPANRB No. 674 Tahun 2026
              </Badge>
              <Badge variant="secondary">CAT BKN Style</Badge>
            </div>

            {latestCompleted && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={`/simulasi/${latestCompleted.id}/hasil`} />}
              >
                <History className="size-3.5" />
                Hasil Terakhir ({latestCompleted.totalScore}/550)
              </Button>
            )}
          </div>

          <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Simulasi CAT SKD CPNS
          </CardTitle>
          <CardDescription className="max-w-2xl text-base leading-relaxed">
            Uji kesiapan Anda dengan simulasi tryout penuh berstandar CAT BKN.
            Jawaban tersimpan otomatis setiap kali Anda memilih opsi dan waktu
            dihitung persisten dari server.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-secondary/60 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <FileText className="size-4 text-primary" />
              <span>Jumlah Soal Resmi</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums">
              {TOTAL_SIMULATION_QUESTIONS} Soal
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {SIMULATION_QUOTAS.TWK} TWK → {SIMULATION_QUOTAS.TIU} TIU →{" "}
              {SIMULATION_QUOTAS.TKP} TKP
            </p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/60 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Clock className="size-4 text-primary" />
              <span>Durasi Ujian</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums">
              100 Menit
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Timer otomatis &amp; peringatan merah &lt; 10 menit
            </p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/60 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Award className="size-4 text-primary" />
              <span>Skor Maksimal</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums">
              {MAX_SCORES.TOTAL} Poin
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              TWK {MAX_SCORES.TWK} · TIU {MAX_SCORES.TIU} · TKP{" "}
              {MAX_SCORES.TKP}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Grid Aturan & Form Mulai */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Kiri: Aturan Pembobotan & Passing Grade */}
        <Card className="border-border bg-card shadow-xs lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              Ketentuan Pembobotan &amp; Passing Grade
            </CardTitle>
            <CardDescription>
              Evaluasi kelulusan mengacu pada ambang batas resmi masing-masing
              kategori formasi.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-foreground">
                Aturan Pembobotan Nilai
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-secondary/40 p-3">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="default">TWK &amp; TIU</Badge>
                    <span className="text-xs text-muted-foreground">
                      65 soal
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-foreground">
                    Benar = <strong className="text-success">+5</strong> · Salah
                    atau kosong = <strong>0</strong>
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-secondary/40 p-3">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary">TKP</Badge>
                    <span className="text-xs text-muted-foreground">
                      45 soal
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-foreground">
                    Opsi A–E berbobot <strong>1 s.d. 5</strong> · Kosong ={" "}
                    <strong>0</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-foreground">
                Nilai Ambang Batas (Passing Grade)
              </h3>
              <div className="space-y-2">
                {TARGET_CATEGORIES.map((cat) => {
                  const rule = PASSING_GRADE_RULES[cat];
                  const isSelected = selectedCategory === cat;

                  return (
                    <div
                      key={cat}
                      className={cn(
                        "rounded-xl border p-3.5 transition-colors",
                        isSelected
                          ? "border-primary bg-accent/50"
                          : "border-border bg-card"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {rule.label}
                        </span>
                        {isSelected && (
                          <Badge variant="default">Dipilih</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                        {rule.summary}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Kanan: Konfigurasi & Tombol Mulai */}
        <Card className="flex flex-col justify-between border-border bg-card shadow-xs lg:col-span-2">
          <form action={formAction} className="flex h-full flex-col justify-between">
            <input
              type="hidden"
              name="passingGradeCategory"
              value={selectedCategory}
            />
            <input type="hidden" name="durationMode" value={durationMode} />

            <div>
              <CardHeader className="space-y-1">
                <CardTitle className="text-lg font-semibold">
                  Pengaturan Simulasi
                </CardTitle>
                <CardDescription>
                  Sesuaikan kategori formasi untuk kalkulasi passing grade Anda.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Kategori Passing Grade
                  </label>
                  <div className="space-y-2">
                    {TARGET_CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                            active
                              ? "border-primary bg-accent text-foreground font-medium"
                              : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          )}
                        >
                          <span>{TARGET_CATEGORY_LABELS[cat]}</span>
                          {active && (
                            <CheckCircle2 className="size-4 shrink-0 text-primary" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Mode Durasi
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDurationMode("standard")}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-left text-xs transition-colors sm:text-sm",
                        durationMode === "standard"
                          ? "border-primary bg-accent font-medium text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-primary/40"
                      )}
                    >
                      <div className="font-semibold">100 Menit</div>
                      <div className="text-[11px] text-muted-foreground">
                        Standar Umum
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDurationMode("disability")}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-left text-xs transition-colors sm:text-sm",
                        durationMode === "disability"
                          ? "border-primary bg-accent font-medium text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-primary/40"
                      )}
                    >
                      <div className="font-semibold">130 Menit</div>
                      <div className="text-[11px] text-muted-foreground">
                        Disabilitas Netra
                      </div>
                    </button>
                  </div>
                </div>

                {/* Status Ketersediaan Bank Soal */}
                <div className="rounded-lg border border-border bg-secondary/50 p-3 text-xs">
                  <div className="mb-1.5 flex items-center justify-between font-medium text-foreground">
                    <span>Kesiapan Bank Soal</span>
                    {bankStatus.isReady ? (
                      <span className="text-success">Siap (110 soal)</span>
                    ) : (
                      <span className="text-destructive">Belum Lengkap</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {(["TWK", "TIU", "TKP"] as const).map((sub) => {
                      const available = bankStatus.bankCounts[sub];
                      const quota = SIMULATION_QUOTAS[sub];
                      const ok = available >= quota;
                      return (
                        <div
                          key={sub}
                          className={cn(
                            "rounded-md border px-2 py-1.5",
                            ok
                              ? "border-success/30 bg-background"
                              : "border-destructive/30 bg-destructive/5"
                          )}
                        >
                          <div className="font-semibold text-foreground">
                            {sub}
                          </div>
                          <div
                            className={cn(
                              "tabular-nums",
                              ok ? "text-muted-foreground" : "text-destructive"
                            )}
                          >
                            {available}/{quota}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {(state.error || bankStatus.error || !bankStatus.isReady) && (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    <div className="space-y-1">
                      <p>
                        {state.error ??
                          bankStatus.error ??
                          "Bank soal di database belum mencukupi kuota resmi (30 TWK, 35 TIU, 45 TKP)."}
                      </p>
                      {!bankStatus.isReady && !bankStatus.error && (
                        <p>
                          Jalankan{" "}
                          <code className="rounded bg-background px-1 py-0.5 font-mono">
                            npm run seed:questions
                          </code>{" "}
                          terlebih dahulu.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </div>

            <CardFooter className="mt-6 flex-col gap-2 border-t border-border/60 bg-secondary/40 p-4">
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full text-base sm:text-sm"
                disabled={isPending || !bankStatus.isReady}
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Menyiapkan 110 Soal...
                  </>
                ) : (
                  <>
                    Mulai Simulasi CAT
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>
              <p className="text-center text-[11px] text-muted-foreground">
                Timer akan langsung berjalan setelah simulasi dimulai.
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
