"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Flag,
  Lightbulb,
  XCircle,
} from "lucide-react";
import type { SimulationReviewItem } from "@/lib/simulation/types";
import { getBestOptionKey } from "@/lib/simulation/scoring";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ReviewFilter = "ALL" | "TWK" | "TIU" | "TKP" | "WRONG";

const REVIEW_PAGE_SIZE = 20;

interface SimulationReviewProps {
  sessionId: string;
  title: string;
  totalScore: number;
  isPassed: boolean | null;
  items: SimulationReviewItem[];
}

export function SimulationReview({
  sessionId,
  title,
  totalScore,
  isPassed,
  items,
}: SimulationReviewProps) {
  const [filter, setFilter] = useState<ReviewFilter>("ALL");
  const [page, setPage] = useState<number>(1);
  const [, startTransition] = useTransition();
  const pendingScrollOrderRef = useRef<number | null>(null);

  const counts = useMemo(() => {
    let twk = 0;
    let tiu = 0;
    let tkp = 0;
    let wrong = 0;

    for (const item of items) {
      if (item.question.subtest === "TWK") twk += 1;
      else if (item.question.subtest === "TIU") tiu += 1;
      else if (item.question.subtest === "TKP") tkp += 1;

      if (item.scoreEarned < 5) {
        wrong += 1;
      }
    }

    return {
      all: items.length,
      twk,
      tiu,
      tkp,
      wrong,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    switch (filter) {
      case "TWK":
      case "TIU":
      case "TKP":
        return items.filter((item) => item.question.subtest === filter);
      case "WRONG":
        return items.filter((item) => item.scoreEarned < 5);
      default:
        return items;
    }
  }, [filter, items]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / REVIEW_PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * REVIEW_PAGE_SIZE;
  const visibleItems = useMemo(
    () => filteredItems.slice(pageStart, pageStart + REVIEW_PAGE_SIZE),
    [filteredItems, pageStart]
  );

  useEffect(() => {
    const targetOrder = pendingScrollOrderRef.current;
    if (targetOrder === null) return;
    const el = document.getElementById(`review-soal-${targetOrder}`);
    if (el) {
      pendingScrollOrderRef.current = null;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [safePage, visibleItems]);

  const handleFilterChange = (nextFilter: ReviewFilter) => {
    startTransition(() => {
      setFilter(nextFilter);
      setPage(1);
    });
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleJumpToOrder = (filteredIndex: number, order: number) => {
    const targetPage = Math.floor(filteredIndex / REVIEW_PAGE_SIZE) + 1;
    if (targetPage === safePage) {
      document
        .getElementById(`review-soal-${order}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    pendingScrollOrderRef.current = order;
    setPage(targetPage);
  };

  return (
    <div className="space-y-6">
      {/* Header Ringkasan Review */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{title}</Badge>
              {isPassed === true && (
                <Badge variant="success">Lulus Passing Grade</Badge>
              )}
              {isPassed === false && (
                <Badge variant="destructive">Belum Lulus Passing Grade</Badge>
              )}
              <Badge variant="outline" className="tabular-nums">
                Skor: {totalScore} / 550
              </Badge>
            </div>
            <CardTitle className="text-xl font-bold text-foreground sm:text-2xl">
              Review Pembahasan Soal
            </CardTitle>
            <CardDescription>
              Tinjau kembali jawaban Anda, kunci jawaban benar, bobot opsi TKP
              (1–5), dan pembahasan setiap butir soal.
            </CardDescription>
          </div>

          <Button
            variant="outline"
            size="lg"
            className="h-10 shrink-0"
            nativeButton={false}
            render={<Link href={`/simulasi/${sessionId}/hasil`} />}
          >
            <ArrowLeft className="size-4" />
            Kembali ke Hasil
          </Button>
        </CardHeader>
      </Card>

      {/* Filter Cepat */}
      <div className="sticky top-16 z-10 rounded-xl border border-border bg-background/95 p-3 shadow-xs backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={filter}
            onValueChange={(val) => handleFilterChange(val as ReviewFilter)}
          >
            <TabsList className="flex h-auto w-full flex-wrap gap-1 rounded-lg bg-slate-100 p-1 sm:w-fit">
              <TabsTrigger
                value="ALL"
                className="h-8 px-2.5 text-xs data-active:bg-background data-active:text-primary"
              >
                Semua ({counts.all})
              </TabsTrigger>
              <TabsTrigger
                value="TWK"
                className="h-8 px-2.5 text-xs data-active:bg-background data-active:text-primary"
              >
                TWK ({counts.twk})
              </TabsTrigger>
              <TabsTrigger
                value="TIU"
                className="h-8 px-2.5 text-xs data-active:bg-background data-active:text-primary"
              >
                TIU ({counts.tiu})
              </TabsTrigger>
              <TabsTrigger
                value="TKP"
                className="h-8 px-2.5 text-xs data-active:bg-background data-active:text-primary"
              >
                TKP ({counts.tkp})
              </TabsTrigger>
              <TabsTrigger
                value="WRONG"
                className="h-8 px-2.5 text-xs data-active:bg-background data-active:text-destructive"
              >
                <Filter className="size-3" />
                Salah / Skor &lt; 5 ({counts.wrong})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan{" "}
            <strong className="text-foreground">
              {filteredItems.length === 0
                ? 0
                : `${pageStart + 1}–${Math.min(
                    pageStart + REVIEW_PAGE_SIZE,
                    filteredItems.length
                  )}`}
            </strong>{" "}
            dari <strong className="text-foreground">{filteredItems.length}</strong>{" "}
            soal
          </span>
        </div>

        {/* Lompat Cepat Nomor Soal */}
        {filteredItems.length > 0 && (
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
            {filteredItems.map((item, idx) => {
              const isPerfect = item.scoreEarned === 5;
              const isUnanswered = item.selectedOption === null;
              const isOnCurrentPage =
                idx >= pageStart && idx < pageStart + REVIEW_PAGE_SIZE;
              return (
                <button
                  key={item.question.id}
                  type="button"
                  onClick={() => handleJumpToOrder(idx, item.order)}
                  className={cn(
                    "flex h-7 min-w-8 shrink-0 items-center justify-center rounded-md border px-1.5 text-[11px] font-semibold tabular-nums transition-colors",
                    isOnCurrentPage && "ring-1 ring-primary/50",
                    isPerfect
                      ? "border-success/40 bg-success/10 text-success hover:bg-success/20"
                      : isUnanswered
                        ? "border-slate-300 bg-secondary text-muted-foreground hover:border-primary/40"
                        : item.question.subtest === "TKP"
                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
                  )}
                >
                  {item.order}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Daftar Kartu Soal & Pembahasan */}
      {filteredItems.length === 0 ? (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="text-center">
            <CardTitle className="text-lg">
              Tidak Ada Soal pada Filter Ini
            </CardTitle>
            <CardDescription>
              Selamat! Semua soal pada sesi ini sudah meraih skor maksimal 5.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-5">
          {visibleItems.map((item) => {
            const { question, selectedOption, scoreEarned, order, isFlagged } =
              item;
            const bestOptionKey = getBestOptionKey(question);
            const isTkp = question.subtest === "TKP";

            return (
              <Card
                key={question.id}
                id={`review-soal-${order}`}
                className="scroll-mt-40 border-border bg-card shadow-xs"
              >
                <CardHeader className="space-y-3 border-b border-border/70 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-foreground tabular-nums">
                        Soal #{order}
                      </span>
                      <Badge variant="default">{question.subtest}</Badge>
                      {question.topic_group && (
                        <Badge variant="secondary">
                          {question.topic_group}
                        </Badge>
                      )}
                      <Badge variant="outline">{question.sub_materi}</Badge>
                      {isFlagged && (
                        <Badge
                          variant="outline"
                          className="border-amber-400 bg-amber-50 text-amber-900"
                        >
                          <Flag className="size-3" />
                          Ragu-ragu
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!isTkp ? (
                        scoreEarned === 5 ? (
                          <Badge variant="success">
                            <CheckCircle2 className="size-3" />
                            Benar (+5)
                          </Badge>
                        ) : selectedOption === null ? (
                          <Badge variant="destructive">
                            <XCircle className="size-3" />
                            Tidak Dijawab (0)
                          </Badge>
                        ) : (
                          <Badge variant="destructive">
                            <XCircle className="size-3" />
                            Salah (0)
                          </Badge>
                        )
                      ) : scoreEarned === 5 ? (
                        <Badge variant="success">
                          <Award className="size-3" />
                          Skor 5 / 5
                        </Badge>
                      ) : selectedOption === null ? (
                        <Badge variant="destructive">
                          Tidak Dijawab (0)
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-amber-400 bg-amber-50 font-semibold text-amber-900"
                        >
                          Skor {scoreEarned} / 5
                        </Badge>
                      )}
                    </div>
                  </div>

                  <p className="max-w-[72ch] wrap-break-word text-base leading-[1.7] whitespace-pre-line text-foreground sm:text-[17px]">
                    {question.question_text}
                  </p>

                  {question.question_image_url && (
                    <div className="overflow-hidden rounded-lg border border-border bg-secondary/40 p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={question.question_image_url}
                        alt={`Ilustrasi soal nomor ${order}`}
                        loading="lazy"
                        className="mx-auto max-h-72 w-auto object-contain"
                      />
                    </div>
                  )}
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                  <div className="space-y-2">
                    {question.options.map((opt) => {
                      const isSelected = selectedOption === opt.key;
                      const isBest = isTkp
                        ? opt.score === 5
                        : bestOptionKey
                          ? opt.key === bestOptionKey
                          : opt.score === 5;
                      const isWrongSelected = !isTkp && isSelected && !isBest;

                      return (
                        <div
                          key={opt.key}
                          className={cn(
                            "flex items-start gap-3 rounded-xl border-2 p-3 text-left sm:p-3.5",
                            isBest && "border-success bg-success/10",
                            isWrongSelected &&
                              "border-destructive bg-destructive/10",
                            isTkp &&
                              isSelected &&
                              !isBest &&
                              "border-primary bg-accent/50",
                            !isBest &&
                              !isWrongSelected &&
                              !(isTkp && isSelected) &&
                              "border-border bg-card"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold",
                              isBest &&
                                "border-success bg-success text-success-foreground",
                              isWrongSelected &&
                                "border-destructive bg-destructive text-destructive-foreground",
                              isTkp &&
                                isSelected &&
                                !isBest &&
                                "border-primary bg-primary text-primary-foreground",
                              !isBest &&
                                !isWrongSelected &&
                                !(isTkp && isSelected) &&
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

                              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                {isSelected && (
                                  <Badge
                                    variant={
                                      isBest
                                        ? "outline"
                                        : isWrongSelected
                                          ? "destructive"
                                          : "default"
                                    }
                                    className={cn(
                                      isBest &&
                                        "border-success/40 bg-background text-success"
                                    )}
                                  >
                                    Pilihan Anda
                                  </Badge>
                                )}

                                {!isTkp && isBest && (
                                  <Badge variant="success">
                                    <CheckCircle2 className="size-3" />
                                    Kunci (+5)
                                  </Badge>
                                )}

                                {isTkp && (
                                  <Badge
                                    variant={isBest ? "success" : "outline"}
                                    className={cn(
                                      !isBest &&
                                        "border-slate-300 bg-background font-semibold text-foreground"
                                    )}
                                  >
                                    {isBest
                                      ? `Skor ${opt.score} · Terbaik`
                                      : `Skor ${opt.score}`}
                                  </Badge>
                                )}
                              </div>
                            </div>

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
                        </div>
                      );
                    })}
                  </div>

                  {/* Kotak Pembahasan */}
                  <div className="rounded-xl border border-primary/25 bg-accent/40 p-4 sm:p-5">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Lightbulb className="size-4 text-primary" />
                        <span>Pembahasan</span>
                      </div>
                      {bestOptionKey && (
                        <span className="text-xs font-medium text-success">
                          {isTkp
                            ? `Opsi Terbaik (Skor 5): ${bestOptionKey}`
                            : `Kunci Jawaban: ${bestOptionKey}`}
                        </span>
                      )}
                    </div>

                    <div className="wrap-break-word text-sm leading-[1.7] whitespace-pre-line text-foreground/90 sm:text-[15px]">
                      {question.explanation}
                    </div>

                    {question.source_ref && (
                      <p className="mt-3 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                        Sumber: {question.source_ref}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* Paginasi Pembahasan agar ringan di Desktop & Mobile */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => handlePageChange(safePage - 1)}
              >
                <ChevronLeft className="size-4" />
                Sebelumnya
              </Button>

              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => (
                    <Button
                      key={pageNum}
                      type="button"
                      size="xs"
                      variant={pageNum === safePage ? "default" : "outline"}
                      onClick={() => handlePageChange(pageNum)}
                      className="min-w-7 tabular-nums"
                    >
                      {pageNum}
                    </Button>
                  )
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => handlePageChange(safePage + 1)}
              >
                Berikutnya
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
