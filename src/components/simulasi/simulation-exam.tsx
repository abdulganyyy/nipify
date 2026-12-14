"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  LayoutGrid,
  Loader2,
  Send,
  ShieldCheck,
  SkipForward,
} from "lucide-react";
import { TARGET_CATEGORY_LABELS, type TargetCategory } from "@/lib/auth/username";
import { SUBTESTS, type OptionKey } from "@/lib/questions/types";
import {
  WARNING_THRESHOLD_SECONDS,
  formatDurationClock,
} from "@/lib/simulation/constants";
import type {
  SimulationClientAnswerState,
  SimulationClientQuestion,
} from "@/lib/simulation/types";
import { cn } from "@/lib/utils";
import { QuestionNavigator } from "@/components/simulasi/question-navigator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface SimulationExamProps {
  sessionId: string;
  title: string;
  passingGradeCategory: TargetCategory;
  startedAt: string;
  durationSeconds: number;
  serverNow: string;
  questions: SimulationClientQuestion[];
  initialAnswers: SimulationClientAnswerState[];
}

type SyncStatus = "idle" | "saving" | "saved" | "error";

export function SimulationExam({
  sessionId,
  title,
  passingGradeCategory,
  startedAt,
  durationSeconds,
  serverNow,
  questions,
  initialAnswers,
}: SimulationExamProps) {
  const router = useRouter();

  const [answersById, setAnswersById] = useState<
    Record<string, SimulationClientAnswerState>
  >(() => {
    const map: Record<string, SimulationClientAnswerState> = {};
    for (const ans of initialAnswers) {
      map[ans.questionId] = ans;
    }
    return map;
  });
  const answersRef = useRef<Record<string, SimulationClientAnswerState>>(answersById);

  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    // Mulai dari soal pertama yang belum dijawab jika melanjutkan sesi
    const answeredSet = new Set(
      initialAnswers.filter((a) => a.selectedOption).map((a) => a.questionId)
    );
    const firstUnanswered = questions.findIndex((q) => !answeredSet.has(q.id));
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });

  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isNavSheetOpen, setIsNavSheetOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Hitung offset jam server hanya saat serverNow berubah (bukan saat state UI berubah)
  const serverOffsetMsRef = useRef<number>(0);
  const endTimeMs = useMemo(
    () => Date.parse(startedAt) + durationSeconds * 1000,
    [startedAt, durationSeconds]
  );

  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    Math.max(0, Math.ceil((endTimeMs - Date.parse(serverNow)) / 1000))
  );

  const activeQuestionSavesRef = useRef<Map<string, Promise<void>>>(new Map());
  const queuedQuestionStatesRef = useRef<
    Map<string, SimulationClientAnswerState>
  >(new Map());
  const failedQuestionStatesRef = useRef<
    Map<string, SimulationClientAnswerState>
  >(new Map());
  const isSubmittingRef = useRef(false);
  const hasAutoSubmittedRef = useRef(false);

  const updateSyncIndicator = useCallback(() => {
    const hasActive =
      activeQuestionSavesRef.current.size > 0 ||
      queuedQuestionStatesRef.current.size > 0;
    if (hasActive) {
      setSyncStatus("saving");
      return;
    }
    if (failedQuestionStatesRef.current.size > 0) {
      setSyncStatus("error");
      return;
    }
    setSyncStatus("saved");
    setSyncError(null);
  }, []);

  const sendAnswerRequest = useCallback(
    async (
      state: SimulationClientAnswerState
    ): Promise<{ ok: boolean; expired?: boolean; error?: string }> => {
      const maxAttempts = 2;
      let lastError = "Koneksi terganggu. Jawaban belum tersinkron.";

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const response = await fetch(`/api/simulasi/${sessionId}/answer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              questionId: state.questionId,
              selectedOption: state.selectedOption,
              isSkipped: state.isSkipped,
              isFlagged: state.isFlagged,
            }),
          });

          const payload = (await response.json()) as {
            ok?: boolean;
            expired?: boolean;
            error?: string;
          };

          if (response.status === 409 && payload.expired) {
            return { ok: false, expired: true, error: payload.error };
          }

          if (response.ok && payload.ok) {
            return { ok: true };
          }

          lastError = payload.error ?? "Gagal menyimpan jawaban.";
          // Jangan retry error 4xx selain timeout/rate-limit
          if (response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429) {
            return { ok: false, error: lastError };
          }
        } catch (err) {
          lastError =
            err instanceof Error
              ? err.message
              : "Koneksi terganggu. Jawaban belum tersinkron.";
        }

        if (attempt < maxAttempts) {
          await new Promise((resolve) => window.setTimeout(resolve, 700));
        }
      }

      return { ok: false, error: lastError };
    },
    [sessionId]
  );

  const submitExamRef = useRef<() => Promise<void>>(async () => {});

  const flushQuestionQueue = useCallback(
    (questionId: string) => {
      if (activeQuestionSavesRef.current.has(questionId)) {
        return;
      }

      const run = (async () => {
        try {
          while (queuedQuestionStatesRef.current.has(questionId)) {
            const nextState = queuedQuestionStatesRef.current.get(questionId)!;
            queuedQuestionStatesRef.current.delete(questionId);

            const result = await sendAnswerRequest(nextState);

            if (result.expired) {
              failedQuestionStatesRef.current.delete(questionId);
              queuedQuestionStatesRef.current.delete(questionId);
              if (!hasAutoSubmittedRef.current) {
                hasAutoSubmittedRef.current = true;
                setIsNavSheetOpen(false);
                setIsConfirmOpen(false);
                void submitExamRef.current();
              }
              return;
            }

            if (result.ok) {
              // Hanya hapus status error jika belum ada perubahan baru yang menunggu
              if (!queuedQuestionStatesRef.current.has(questionId)) {
                failedQuestionStatesRef.current.delete(questionId);
              }
            } else {
              // Jika ada perubahan lebih baru, coba simpan perubahan terbaru tersebut pada iterasi berikutnya
              if (!queuedQuestionStatesRef.current.has(questionId)) {
                failedQuestionStatesRef.current.set(questionId, nextState);
                setSyncError(
                  result.error ?? "Koneksi terganggu. Jawaban belum tersinkron."
                );
              }
            }
          }
        } finally {
          activeQuestionSavesRef.current.delete(questionId);
          updateSyncIndicator();
        }
      })();

      activeQuestionSavesRef.current.set(questionId, run);
      updateSyncIndicator();
    },
    [sendAnswerRequest, updateSyncIndicator]
  );

  const enqueuePersistAnswer = useCallback(
    (nextState: SimulationClientAnswerState) => {
      failedQuestionStatesRef.current.delete(nextState.questionId);
      queuedQuestionStatesRef.current.set(nextState.questionId, nextState);
      flushQuestionQueue(nextState.questionId);
    },
    [flushQuestionQueue]
  );

  const retryFailedSaves = useCallback(async () => {
    const failedEntries = Array.from(failedQuestionStatesRef.current.values());
    if (failedEntries.length === 0) return;

    setSyncError(null);
    for (const item of failedEntries) {
      enqueuePersistAnswer(item);
    }

    if (activeQuestionSavesRef.current.size > 0) {
      await Promise.allSettled(Array.from(activeQuestionSavesRef.current.values()));
    }
  }, [enqueuePersistAnswer]);

  const handleSubmitExam = useCallback(
    async () => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        // Coba ulang jawaban yang sempat gagal sebelum mengunci ujian
        if (failedQuestionStatesRef.current.size > 0) {
          for (const item of failedQuestionStatesRef.current.values()) {
            enqueuePersistAnswer(item);
          }
        }

        // Tunggu seluruh antrean auto-save selesai agar jawaban terakhir aman
        while (activeQuestionSavesRef.current.size > 0) {
          await Promise.allSettled(
            Array.from(activeQuestionSavesRef.current.values())
          );
        }

        const response = await fetch(`/api/simulasi/${sessionId}/submit`, {
          method: "POST",
        });

        const payload = (await response.json()) as {
          ok?: boolean;
          redirectUrl?: string;
          error?: string;
        };

        if (!response.ok || !payload.redirectUrl) {
          throw new Error(
            payload.error ?? "Gagal mengirim dan menghitung hasil ujian."
          );
        }

        router.replace(payload.redirectUrl);
        router.refresh();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal menyelesaikan ujian.";
        setSubmitError(message);
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [enqueuePersistAnswer, router, sessionId]
  );

  useEffect(() => {
    submitExamRef.current = handleSubmitExam;
  }, [handleSubmitExam]);

  useEffect(() => {
    const parsedServerNow = Date.parse(serverNow);
    serverOffsetMsRef.current = Number.isFinite(parsedServerNow)
      ? parsedServerNow - Date.now()
      : 0;
  }, [serverNow]);

  useEffect(() => {
    const tick = () => {
      const effectiveNow = Date.now() + serverOffsetMsRef.current;
      const rem = Number.isFinite(endTimeMs)
        ? Math.max(0, Math.ceil((endTimeMs - effectiveNow) / 1000))
        : 0;
      setRemainingSeconds(rem);

      if (rem <= 0 && !hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true;
        setIsNavSheetOpen(false);
        setIsConfirmOpen(false);
        void submitExamRef.current();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [endTimeMs]);

  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion
    ? answersById[currentQuestion.id]
    : undefined;

  const updateQuestionState = useCallback(
    (
      question: SimulationClientQuestion,
      updater: (
        prev: SimulationClientAnswerState
      ) => SimulationClientAnswerState
    ) => {
      const base: SimulationClientAnswerState = answersRef.current[
        question.id
      ] ?? {
        questionId: question.id,
        questionOrder: question.order,
        selectedOption: null,
        isSkipped: false,
        isFlagged: false,
      };

      const next = updater(base);
      const nextMap = { ...answersRef.current, [question.id]: next };
      answersRef.current = nextMap;
      setAnswersById(nextMap);
      enqueuePersistAnswer(next);
    },
    [enqueuePersistAnswer]
  );

  const handleSelectOption = (optionKey: OptionKey) => {
    if (!currentQuestion || isSubmitting) return;
    updateQuestionState(currentQuestion, (prev) => ({
      ...prev,
      selectedOption: optionKey,
      isSkipped: false,
    }));
  };

  const handleClearOption = () => {
    if (!currentQuestion || isSubmitting) return;
    updateQuestionState(currentQuestion, (prev) => ({
      ...prev,
      selectedOption: null,
      isSkipped: true,
    }));
  };

  const handleToggleFlag = () => {
    if (!currentQuestion || isSubmitting) return;
    updateQuestionState(currentQuestion, (prev) => ({
      ...prev,
      isFlagged: !prev.isFlagged,
    }));
  };

  const handleSkipQuestion = () => {
    if (!currentQuestion || isSubmitting) return;
    if (!currentAnswer?.selectedOption) {
      updateQuestionState(currentQuestion, (prev) => ({
        ...prev,
        isSkipped: true,
      }));
    }
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrevQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setIsConfirmOpen(true);
    }
  };

  const handleSelectFromNavigator = useCallback((index: number) => {
    setCurrentIndex(index);
    setIsNavSheetOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const summary = useMemo(() => {
    let answered = 0;
    let flagged = 0;
    const perSubtest = {
      TWK: { total: 0, answered: 0 },
      TIU: { total: 0, answered: 0 },
      TKP: { total: 0, answered: 0 },
    };

    for (const q of questions) {
      perSubtest[q.subtest].total += 1;
      const ans = answersById[q.id];
      if (ans?.selectedOption) {
        answered += 1;
        perSubtest[q.subtest].answered += 1;
      }
      if (ans?.isFlagged) {
        flagged += 1;
      }
    }

    return {
      total: questions.length,
      answered,
      unanswered: questions.length - answered,
      flagged,
      perSubtest,
    };
  }, [answersById, questions]);

  const isCriticalTime = remainingSeconds < WARNING_THRESHOLD_SECONDS;

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className="min-h-screen bg-secondary">
      {/* Header CAT Responsif */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Kiri: Brand & Judul */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold text-foreground sm:text-base">
                  {title}
                </span>
                <Badge variant="default" className="hidden sm:inline-flex">
                  {currentQuestion.subtest}
                </Badge>
              </div>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {TARGET_CATEGORY_LABELS[passingGradeCategory]}
              </p>
            </div>
          </div>

          {/* Kanan: Sync Indicator, Timer, Mobile Sheet Trigger, Selesai */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Indikator Auto-Save (Ringkas di Mobile, Lengkap di Desktop) */}
            <div className="flex items-center gap-1 text-xs" aria-live="polite">
              {syncStatus === "saving" && (
                <span
                  className="flex items-center gap-1 text-muted-foreground"
                  title="Menyimpan jawaban..."
                >
                  <Loader2 className="size-3.5 animate-spin" />
                  <span className="hidden md:inline">Menyimpan...</span>
                </span>
              )}
              {syncStatus === "saved" && (
                <span
                  className="flex items-center gap-1 text-success"
                  title="Semua jawaban tersimpan"
                >
                  <CheckCircle2 className="size-3.5" />
                  <span className="hidden md:inline">Tersimpan</span>
                </span>
              )}
              {syncStatus === "error" && (
                <button
                  type="button"
                  onClick={() => void retryFailedSaves()}
                  className="flex items-center gap-1 rounded px-1 py-0.5 text-destructive hover:bg-destructive/10"
                  title="Gagal menyimpan. Ketuk untuk coba ulang."
                >
                  <AlertTriangle className="size-3.5" />
                  <span className="hidden md:inline">Gagal simpan</span>
                </button>
              )}
            </div>

            {/* Timer Mundur */}
            <div
              role="timer"
              aria-live="off"
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums transition-colors sm:px-3 sm:text-base",
                isCriticalTime
                  ? "border-destructive/50 bg-destructive/10 text-destructive"
                  : "border-border bg-secondary text-foreground"
              )}
            >
              <Clock
                className={cn(
                  "size-4 shrink-0",
                  isCriticalTime ? "text-destructive" : "text-primary"
                )}
              />
              <span>{formatDurationClock(remainingSeconds)}</span>
            </div>

            {/* Tombol Daftar Soal (Mobile < lg) */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 lg:hidden"
              onClick={() => setIsNavSheetOpen(true)}
            >
              <LayoutGrid className="size-4" />
              <span className="hidden sm:inline">Daftar Soal</span>
              <Badge variant="secondary" className="ml-0.5 px-1.5">
                {summary.answered}/{summary.total}
              </Badge>
            </Button>

            {/* Tombol Selesai Ujian */}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-9"
              disabled={isSubmitting}
              onClick={() => setIsConfirmOpen(true)}
            >
              <Send className="size-3.5" />
              <span className="hidden sm:inline">Selesai Ujian</span>
              <span className="sm:hidden">Selesai</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Banner Peringatan Waktu < 10 Menit atau Error Sync */}
      {(isCriticalTime || syncError) && (
        <div className="border-b border-destructive/25 bg-destructive/10 px-4 py-2 text-center text-xs font-medium text-destructive sm:text-sm">
          {syncError ? (
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2">
              <span>
                {syncError} — Beberapa jawaban belum tersinkron ke server.
              </span>
              <Button
                type="button"
                size="xs"
                variant="destructive"
                onClick={() => void retryFailedSaves()}
              >
                Coba Simpan Ulang
              </Button>
            </div>
          ) : (
            <span>
              Perhatian: Sisa waktu kurang dari 10 menit (
              {formatDurationClock(remainingSeconds)}). Ujian akan otomatis
              berakhir saat waktu habis.
            </span>
          )}
        </div>
      )}

      {/* Workspace Utama: 2 Kolom Desktop, Penuh di Mobile */}
      <main className="mx-auto max-w-7xl px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Area Soal & Pilihan A-E */}
          <div className="space-y-4 lg:col-span-8">
            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="space-y-3 border-b border-border/70 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-foreground tabular-nums">
                      Soal No. {currentQuestion.order} / {questions.length}
                    </span>
                    <Badge variant="default">{currentQuestion.subtest}</Badge>
                    {currentQuestion.topic_group && (
                      <Badge variant="secondary">
                        {currentQuestion.topic_group}
                      </Badge>
                    )}
                    <Badge variant="outline">
                      {currentQuestion.sub_materi}
                    </Badge>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleToggleFlag}
                    disabled={isSubmitting}
                    className={cn(
                      "h-8 gap-1.5",
                      currentAnswer?.isFlagged
                        ? "border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100"
                        : "text-muted-foreground"
                    )}
                  >
                    <Flag
                      className={cn(
                        "size-3.5",
                        currentAnswer?.isFlagged && "fill-amber-400 text-amber-600"
                      )}
                    />
                    {currentAnswer?.isFlagged ? "Ditandai Ragu" : "Ragu-ragu"}
                  </Button>
                </div>

                <p className="max-w-[72ch] wrap-break-word text-base leading-[1.7] font-normal whitespace-pre-line text-foreground sm:text-[17px]">
                  {currentQuestion.question_text}
                </p>

                {currentQuestion.question_image_url && (
                  <div className="overflow-hidden rounded-lg border border-border bg-secondary/40 p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentQuestion.question_image_url}
                      alt={`Ilustrasi soal nomor ${currentQuestion.order}`}
                      loading="lazy"
                      className="mx-auto max-h-72 w-auto object-contain"
                    />
                  </div>
                )}
              </CardHeader>

              <CardContent className="space-y-3 pt-4">
                <div
                  role="radiogroup"
                  aria-label={`Pilihan jawaban soal nomor ${currentQuestion.order}`}
                  className="space-y-2.5"
                >
                  {currentQuestion.options.map((opt) => {
                    const isSelected =
                      currentAnswer?.selectedOption === opt.key;

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={isSubmitting}
                        onClick={() => handleSelectOption(opt.key)}
                        className={cn(
                          "flex min-h-13 w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:p-4",
                          "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          isSelected
                            ? "border-primary bg-accent/70 shadow-xs"
                            : "border-border bg-card hover:border-primary/40 hover:bg-secondary/60 active:scale-[0.995]"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-secondary text-foreground"
                          )}
                        >
                          {opt.key}
                        </span>

                        <div className="min-w-0 flex-1 space-y-2">
                          <span className="block wrap-break-word text-sm leading-relaxed text-foreground sm:text-[15px]">
                            {opt.text}
                          </span>
                          {opt.image_url && (
                            <div className="overflow-hidden rounded-md border border-border bg-background p-2">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={opt.image_url}
                                alt={`Opsi ${opt.key}`}
                                loading="lazy"
                                className="max-h-40 w-auto object-contain"
                              />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {currentAnswer?.selectedOption && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-muted-foreground">
                      Pilihan Anda:{" "}
                      <strong className="text-primary">
                        {currentAnswer.selectedOption}
                      </strong>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={handleClearOption}
                      disabled={isSubmitting}
                    >
                      <Eraser className="size-3.5" />
                      Kosongkan Jawaban
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Bar Navigasi Soal Desktop */}
            <div className="hidden items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs lg:flex">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-10"
                disabled={currentIndex === 0 || isSubmitting}
                onClick={handlePrevQuestion}
              >
                <ChevronLeft className="size-4" />
                Sebelumnya
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="h-10"
                  disabled={isSubmitting || currentIndex + 1 >= questions.length}
                  onClick={handleSkipQuestion}
                >
                  <SkipForward className="size-4" />
                  Lewatkan
                </Button>

                <Button
                  type="button"
                  size="lg"
                  className="h-10"
                  disabled={isSubmitting}
                  onClick={handleNextQuestion}
                >
                  {currentIndex + 1 >= questions.length ? (
                    <>
                      Selesai Ujian
                      <Send className="size-4" />
                    </>
                  ) : (
                    <>
                      Simpan &amp; Lanjutkan
                      <ChevronRight className="size-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Kolom Kanan Desktop: Panel Navigasi Nomor Soal 1-110 */}
          <aside className="hidden lg:col-span-4 lg:block">
            <Card className="sticky top-22 border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border/70 pb-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-foreground">
                    Navigasi Nomor Soal
                  </h2>
                  <Badge variant="secondary" className="tabular-nums">
                    {questions.length} Soal
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-3">
                <QuestionNavigator
                  questions={questions}
                  answersById={answersById}
                  currentIndex={currentIndex}
                  onSelectQuestion={handleSelectFromNavigator}
                  scrollAreaClassName="h-[calc(100vh-340px)] min-h-[280px] max-h-[480px]"
                />

                <Button
                  type="button"
                  variant="destructive"
                  size="lg"
                  className="h-10 w-full"
                  disabled={isSubmitting}
                  onClick={() => setIsConfirmOpen(true)}
                >
                  <Send className="size-4" />
                  Selesai Ujian
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>

      {/* Sticky Bottom Bar untuk Mobile (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-3 py-2.5 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 px-3"
            disabled={currentIndex === 0 || isSubmitting}
            onClick={handlePrevQuestion}
            aria-label="Soal sebelumnya"
          >
            <ChevronLeft className="size-4" />
            <span className="hidden sm:inline">Sebelumnya</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="h-11 flex-1"
            disabled={isSubmitting || currentIndex + 1 >= questions.length}
            onClick={handleSkipQuestion}
          >
            <SkipForward className="size-4" />
            Lewatkan
          </Button>

          <Button
            type="button"
            size="lg"
            className="h-11 flex-1"
            disabled={isSubmitting}
            onClick={handleNextQuestion}
          >
            {currentIndex + 1 >= questions.length ? (
              <>
                Selesai
                <Send className="size-4" />
              </>
            ) : (
              <>
                Lanjut
                <ChevronRight className="size-4" />
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Sheet Navigasi Nomor Soal untuk Mobile */}
      <Sheet open={isNavSheetOpen} onOpenChange={setIsNavSheetOpen}>
        <SheetContent
          side="right"
          className="flex h-dvh w-[88vw] max-w-sm flex-col gap-0 p-0"
        >
          <SheetHeader className="shrink-0 border-b border-border px-4 py-3.5">
            <SheetTitle>Navigasi Nomor Soal</SheetTitle>
            <SheetDescription>
              Ketuk nomor untuk berpindah langsung ke soal tersebut.
            </SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
            <QuestionNavigator
              questions={questions}
              answersById={answersById}
              currentIndex={currentIndex}
              onSelectQuestion={handleSelectFromNavigator}
              className="min-h-0 flex-1"
              scrollAreaClassName="min-h-0 flex-1"
            />
            <Button
              type="button"
              variant="destructive"
              size="lg"
              className="h-11 w-full shrink-0"
              disabled={isSubmitting}
              onClick={() => {
                setIsNavSheetOpen(false);
                setIsConfirmOpen(true);
              }}
            >
              <Send className="size-4" />
              Selesai Ujian
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Dialog Konfirmasi Selesai Ujian */}
      <Dialog
        open={isConfirmOpen}
        onOpenChange={(open) => {
          if (!isSubmitting) setIsConfirmOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Akhiri Simulasi CAT SKD?</DialogTitle>
            <DialogDescription>
              Setelah diakhiri, jawaban akan dikunci dan skor resmi serta status
              passing grade akan langsung dihitung.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-success/30 bg-success/10 p-2.5">
                <div className="text-lg font-bold text-success tabular-nums">
                  {summary.answered}
                </div>
                <div className="text-[11px] font-medium text-foreground">
                  Sudah Dijawab
                </div>
              </div>

              <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5">
                <div className="text-lg font-bold text-amber-800 tabular-nums">
                  {summary.flagged}
                </div>
                <div className="text-[11px] font-medium text-amber-900">
                  Ragu-ragu
                </div>
              </div>

              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5">
                <div className="text-lg font-bold text-destructive tabular-nums">
                  {summary.unanswered}
                </div>
                <div className="text-[11px] font-medium text-foreground">
                  Belum Dijawab
                </div>
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-border bg-secondary/50 p-3 text-xs">
              {SUBTESTS.map((sub) => (
                <div
                  key={sub}
                  className="flex items-center justify-between text-muted-foreground"
                >
                  <span className="font-medium text-foreground">{sub}</span>
                  <span className="tabular-nums">
                    {summary.perSubtest[sub].answered} /{" "}
                    {summary.perSubtest[sub].total} soal terjawab
                  </span>
                </div>
              ))}
            </div>

            {summary.unanswered > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                <span>
                  Masih ada <strong>{summary.unanswered} soal</strong> yang
                  belum dijawab (bernilai 0 jika dikosongkan).
                </span>
              </div>
            )}

            {submitError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {submitError}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setIsConfirmOpen(false)}
            >
              Kembali Mengerjakan
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={isSubmitting}
              onClick={() => void handleSubmitExam()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menghitung Nilai...
                </>
              ) : (
                "Ya, Selesai & Hitung Nilai"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Overlay Non-Dismissible saat Auto-Submit Waktu Habis */}
      {remainingSeconds <= 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-sm border-border bg-card shadow-lg">
            <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
              {isSubmitting ? (
                <Loader2 className="size-8 animate-spin text-primary" />
              ) : (
                <AlertTriangle className="size-8 text-destructive" />
              )}
              <h3 className="text-base font-bold text-foreground">
                Waktu Ujian Telah Habis
              </h3>
              <p className="text-sm text-muted-foreground">
                {isSubmitting
                  ? "Menyimpan jawaban dan menghitung hasil simulasi Anda..."
                  : "Koneksi terganggu saat mengirim hasil ujian."}
              </p>
              {submitError && (
                <div className="w-full space-y-2 pt-2">
                  <p className="text-xs text-destructive">{submitError}</p>
                  <Button
                    type="button"
                    size="sm"
                    className="w-full"
                    disabled={isSubmitting}
                    onClick={() => void handleSubmitExam()}
                  >
                    Coba Kirim Ulang
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
