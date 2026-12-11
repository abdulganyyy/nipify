"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import type {
  OptionKey,
  QuestionRecord,
  Subtest,
} from "@/lib/questions/types";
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
import { Progress } from "@/components/ui/progress";

interface StudySessionProps {
  questions: QuestionRecord[];
  subtest: Subtest;
  materi?: string;
}

interface AnswerRecord {
  questionId: string;
  selectedOption: OptionKey;
  scoreEarned: number;
  isPerfect: boolean;
}

function getBestOptionKey(question: QuestionRecord): OptionKey | null {
  if (question.subtest === "TKP") {
    const scoreFive = question.options.find((opt) => opt.score === 5);
    if (scoreFive) return scoreFive.key;
  }

  if (
    question.correct_option &&
    question.options.some((opt) => opt.key === question.correct_option)
  ) {
    return question.correct_option as OptionKey;
  }

  const fallback = question.options.find((opt) => opt.score === 5);
  return fallback?.key ?? null;
}

function calculateEarnedScore(
  question: QuestionRecord,
  selectedKey: OptionKey
): number {
  const chosen = question.options.find((opt) => opt.key === selectedKey);

  if (question.subtest === "TKP") {
    const raw = chosen?.score ?? 0;
    if (!Number.isFinite(raw)) return 0;
    return Math.min(5, Math.max(0, Math.round(raw)));
  }

  // TWK dan TIU: wajib 5 untuk jawaban benar dan 0 untuk lainnya
  const bestKey = getBestOptionKey(question);
  if (bestKey) {
    return selectedKey === bestKey ? 5 : 0;
  }
  return chosen?.score === 5 ? 5 : 0;
}

export function StudySession({
  questions,
  subtest,
  materi,
}: StudySessionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<OptionKey | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const checkedQuestionIdRef = useRef<string | null>(null);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];

  if (totalQuestions === 0 || !currentQuestion) {
    return (
      <Card className="mx-auto max-w-2xl border-border bg-card shadow-xs">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-accent text-primary">
            <BookOpen className="size-6" />
          </div>
          <CardTitle className="text-xl">Soal Tidak Ditemukan</CardTitle>
          <CardDescription className="leading-relaxed">
            Tidak ada soal yang cocok untuk filter{" "}
            <strong className="text-foreground">{subtest}</strong>
            {materi ? ` — ${materi}` : ""}. Silakan pilih materi lain.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Button
            nativeButton={false}
            render={<Link href="/belajar" />}
          >
            <ArrowLeft className="size-4" />
            Kembali ke Pilih Materi
          </Button>
        </CardFooter>
      </Card>
    );
  }

  function handleCheckAnswer() {
    if (!selectedOption || isChecked) return;
    if (checkedQuestionIdRef.current === currentQuestion.id) return;

    checkedQuestionIdRef.current = currentQuestion.id;
    const scoreEarned = calculateEarnedScore(currentQuestion, selectedOption);

    setIsChecked(true);
    setAnswers((prev) => [
      ...prev.filter((a) => a.questionId !== currentQuestion.id),
      {
        questionId: currentQuestion.id,
        selectedOption,
        scoreEarned,
        isPerfect: scoreEarned === 5,
      },
    ]);
  }

  function handleNextQuestion() {
    checkedQuestionIdRef.current = null;
    if (currentIndex + 1 >= totalQuestions) {
      setIsCompleted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setIsChecked(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleRestart() {
    checkedQuestionIdRef.current = null;
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsChecked(false);
    setAnswers([]);
    setIsCompleted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (isCompleted) {
    const totalScore = answers.reduce((sum, item) => sum + item.scoreEarned, 0);
    const maxScore = totalQuestions * 5;
    const percentage =
      maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
    const perfectCount = answers.filter((item) => item.isPerfect).length;
    const wrongCount = totalQuestions - perfectCount;
    const averageScore =
      totalQuestions > 0 ? (totalScore / totalQuestions).toFixed(1) : "0.0";

    const feedbackMessage =
      percentage >= 80
        ? "Penguasaan materi sangat baik! Pertahankan konsistensi latihan Anda."
        : percentage >= 60
          ? "Hasil cukup baik. Tinjau kembali soal yang belum maksimal untuk meningkatkan skor."
          : "Awal yang bagus untuk belajar dari nol. Ulangi materi ini agar semakin terbiasa dengan pola soalnya.";

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
              <Trophy className="size-7" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="default">{subtest}</Badge>
              <Badge variant="secondary">
                {materi ?? `Semua Materi ${subtest}`}
              </Badge>
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Sesi Belajar Selesai!
            </CardTitle>
            <CardDescription className="mx-auto max-w-md text-base leading-relaxed">
              {feedbackMessage}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="rounded-xl border border-border bg-secondary/70 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-muted-foreground">
                  Pencapaian Skor
                </span>
                <span className="text-2xl font-bold text-primary tabular-nums">
                  {percentage}%
                </span>
              </div>
              <Progress value={percentage} className="mt-3" />
              <p className="mt-2.5 text-xs text-muted-foreground">
                Skor diperoleh:{" "}
                <strong className="text-foreground">{totalScore}</strong> dari
                maksimal <strong className="text-foreground">{maxScore}</strong>{" "}
                poin ({totalQuestions} soal)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Total Skor
                </p>
                <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                  {totalScore}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    / {maxScore}
                  </span>
                </p>
              </div>

              {subtest === "TKP" ? (
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Rata-rata Skor / Soal
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                    {averageScore}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      / 5.0
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-success">
                    {perfectCount} soal meraih skor 5
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Ketepatan Jawaban
                  </p>
                  <p className="mt-1 text-2xl font-bold text-success tabular-nums">
                    {perfectCount} Benar
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {wrongCount} jawaban belum tepat
                  </p>
                </div>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-2.5 sm:flex-row sm:justify-between">
            <Button
              size="lg"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              onClick={handleRestart}
            >
              <RotateCcw className="size-4" />
              Ulangi Latihan
            </Button>

            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <Button
                size="lg"
                variant="secondary"
                className="h-11 w-full sm:w-auto"
                nativeButton={false}
                render={<Link href="/dashboard" />}
              >
                Dashboard
              </Button>
              <Button
                size="lg"
                className="h-11 w-full sm:w-auto"
                nativeButton={false}
                render={<Link href="/belajar" />}
              >
                Pilih Materi Lain
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const answeredCount = answers.length;
  const progressPercent =
    totalQuestions > 0
      ? Math.round((answeredCount / totalQuestions) * 100)
      : 0;
  const bestOptionKey = getBestOptionKey(currentQuestion);
  const earnedScore = selectedOption
    ? calculateEarnedScore(currentQuestion, selectedOption)
    : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-4 sm:pb-6">
      {/* Progress Bar Bagian Atas */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="space-y-2.5 py-4">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-foreground tabular-nums">
              Soal {currentIndex + 1} dari {totalQuestions}
            </span>
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              {answeredCount}/{totalQuestions} terjawab ({progressPercent}%)
            </span>
          </div>
          <Progress value={progressPercent} />
        </CardContent>
      </Card>

      {/* Kartu Soal Utama */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="space-y-3 border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="default">{currentQuestion.subtest}</Badge>
              {currentQuestion.topic_group && (
                <Badge variant="secondary">{currentQuestion.topic_group}</Badge>
              )}
              <Badge variant="outline">{currentQuestion.sub_materi}</Badge>
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              {currentQuestion.external_code}
            </span>
          </div>

          <p className="wrap-break-word text-base leading-[1.7] font-normal whitespace-pre-line text-foreground sm:text-[17px]">
            {currentQuestion.question_text}
          </p>

          {currentQuestion.question_image_url && (
            <div className="overflow-hidden rounded-lg border border-border bg-secondary/40 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentQuestion.question_image_url}
                alt={`Ilustrasi soal ${currentQuestion.external_code}`}
                className="mx-auto max-h-72 w-auto object-contain"
              />
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-3 pt-4">
          <div
            role="radiogroup"
            aria-label="Pilihan jawaban"
            className="space-y-2.5"
          >
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOption === opt.key;
              const isBestOption =
                currentQuestion.subtest === "TKP"
                  ? opt.score === 5
                  : bestOptionKey
                    ? opt.key === bestOptionKey
                    : opt.score === 5;
              const isWrongSelected =
                isChecked &&
                currentQuestion.subtest !== "TKP" &&
                isSelected &&
                !isBestOption;
              const isHighlightedCorrect = isChecked && isBestOption;
              const isTkpOtherSelected =
                isChecked &&
                currentQuestion.subtest === "TKP" &&
                isSelected &&
                !isBestOption;

              return (
                <button
                  key={opt.key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isChecked}
                  onClick={() => setSelectedOption(opt.key)}
                  className={cn(
                    "flex min-h-13 w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all sm:p-4",
                    "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    !isChecked && !isSelected &&
                      "border-border bg-card hover:border-primary/40 hover:bg-secondary/60 active:scale-[0.995]",
                    !isChecked && isSelected &&
                      "border-primary bg-accent/70 shadow-xs",
                    isHighlightedCorrect &&
                      "border-success bg-success/10",
                    isWrongSelected &&
                      "border-destructive bg-destructive/10",
                    isTkpOtherSelected &&
                      "border-primary bg-accent/50",
                    isChecked &&
                      !isHighlightedCorrect &&
                      !isWrongSelected &&
                      !isTkpOtherSelected &&
                      (currentQuestion.subtest === "TKP"
                        ? "border-border bg-card"
                        : "border-border bg-card/70 opacity-85"),
                    isChecked && "cursor-default"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors",
                      !isChecked && !isSelected &&
                        "border-border bg-secondary text-foreground",
                      !isChecked && isSelected &&
                        "border-primary bg-primary text-primary-foreground",
                      isHighlightedCorrect &&
                        "border-success bg-success text-success-foreground",
                      isWrongSelected &&
                        "border-destructive bg-destructive text-destructive-foreground",
                      isTkpOtherSelected &&
                        "border-primary bg-primary text-primary-foreground",
                      isChecked &&
                        !isHighlightedCorrect &&
                        !isWrongSelected &&
                        !isTkpOtherSelected &&
                        "border-border bg-secondary text-muted-foreground"
                    )}
                  >
                    {opt.key}
                  </span>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <span className="wrap-break-word text-sm leading-relaxed text-foreground sm:text-[15px]">
                        {opt.text}
                      </span>

                      {/* Feedback Badges setelah Cek Jawaban */}
                      {isChecked && currentQuestion.subtest !== "TKP" && (
                        <div className="shrink-0">
                          {isBestOption && (
                            <Badge variant="success">
                              <CheckCircle2 className="size-3" />
                              Benar (+5)
                            </Badge>
                          )}
                          {isWrongSelected && (
                            <Badge variant="destructive">
                              <XCircle className="size-3" />
                              Salah (0)
                            </Badge>
                          )}
                        </div>
                      )}

                      {isChecked && currentQuestion.subtest === "TKP" && (
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          {isSelected && (
                            <Badge
                              variant={isBestOption ? "outline" : "default"}
                              className={cn(
                                isBestOption &&
                                  "border-success/40 bg-background text-success"
                              )}
                            >
                              Pilihan Anda
                            </Badge>
                          )}
                          <Badge
                            variant={isBestOption ? "success" : "outline"}
                            className={cn(
                              !isBestOption &&
                                "border-slate-300 bg-background font-semibold text-foreground"
                            )}
                          >
                            {isBestOption && <Award className="size-3" />}
                            {isBestOption
                              ? `Skor ${opt.score} · Terbaik`
                              : `Skor ${opt.score}`}
                          </Badge>
                        </div>
                      )}
                    </div>

                    {opt.image_url && (
                      <div className="overflow-hidden rounded-md border border-border bg-background p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={opt.image_url}
                          alt={`Opsi ${opt.key}`}
                          className="max-h-40 w-auto object-contain"
                        />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Kotak Pembahasan Instan */}
          {isChecked && (
            <div className="mt-5 rounded-xl border border-primary/25 bg-accent/40 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Lightbulb className="size-4 text-primary" />
                  <span>Pembahasan</span>
                </div>
                <Badge
                  variant={
                    earnedScore === 5
                      ? "success"
                      : currentQuestion.subtest === "TKP"
                        ? "default"
                        : "destructive"
                  }
                >
                  {currentQuestion.subtest === "TKP"
                    ? `Pilihan ${selectedOption}: +${earnedScore} poin`
                    : earnedScore === 5
                      ? "Jawaban Anda Benar (+5 poin)"
                      : "Jawaban Belum Tepat (0 poin)"}
                </Badge>
              </div>

              {bestOptionKey && earnedScore < 5 && (
                <div className="mb-3 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs font-medium text-success sm:text-sm">
                  {currentQuestion.subtest === "TKP"
                    ? `Opsi paling ideal (Skor 5): Pilihan ${bestOptionKey}`
                    : `Kunci Jawaban Benar (+5 poin): Pilihan ${bestOptionKey}`}
                </div>
              )}

              <div className="wrap-break-word text-sm leading-[1.7] whitespace-pre-line text-foreground/90 sm:text-[15px]">
                {currentQuestion.explanation}
              </div>

              {currentQuestion.source_ref && (
                <p className="mt-3 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                  Sumber: {currentQuestion.source_ref}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bar Tombol Aksi (Sticky di Mobile agar nyaman dijangkau jempol) */}
      <div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        {!isChecked ? (
          <Button
            size="lg"
            className="h-12 w-full text-base sm:h-11 sm:text-sm"
            disabled={!selectedOption}
            onClick={handleCheckAnswer}
          >
            <CheckCircle2 className="size-4" />
            Cek Jawaban
          </Button>
        ) : (
          <Button
            size="lg"
            className="h-12 w-full text-base sm:h-11 sm:text-sm"
            onClick={handleNextQuestion}
          >
            {currentIndex + 1 >= totalQuestions
              ? "Lihat Ringkasan Skor"
              : "Soal Berikutnya"}
            <ArrowRight className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
