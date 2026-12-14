import Link from "next/link";
import { AlertTriangle, ArrowRight, BookOpen, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { SubMateriWeakness } from "@/lib/dashboard/analytics";
import { cn } from "@/lib/utils";

interface WeakestMateriCardProps {
  items: SubMateriWeakness[];
  totalTrackedAnswers: number;
}

export function WeakestMateriCard({
  items,
  totalTrackedAnswers,
}: WeakestMateriCardProps) {
  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
            <Target className="size-5 text-destructive" />
            <span>Analisis Sub-Materi Terlemah</span>
          </CardTitle>
          {totalTrackedAnswers > 0 && (
            <Badge variant="secondary" className="tabular-nums">
              {totalTrackedAnswers} jawaban dianalisis
            </Badge>
          )}
        </div>
        <CardDescription>
          Prioritas latihan berdasarkan akurasi jawaban TWK/TIU dan capaian skor
          TKP dari seluruh riwayat latihan Anda.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-8 text-center">
            <AlertTriangle className="mb-2 size-7 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              Belum ada cukup data jawaban per sub-materi
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Selesaikan soal pada Simulasi CAT agar sistem dapat mendeteksi
              sub-materi yang paling perlu ditingkatkan.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => {
              const isCritical = item.accuracyPercent < 60;
              const studyHref = `/belajar/sesi?subtest=${encodeURIComponent(
                item.subtest
              )}&materi=${encodeURIComponent(item.subMateri)}`;

              return (
                <div
                  key={`${item.subtest}-${item.subMateri}`}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/35 p-4 transition-colors hover:bg-secondary/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-muted-foreground">
                        {idx + 1}
                      </span>
                      <Badge variant="default" className="shrink-0">
                        {item.subtest}
                      </Badge>
                      {item.topicGroup && (
                        <Badge variant="outline" className="shrink-0">
                          {item.topicGroup}
                        </Badge>
                      )}
                      <span className="truncate text-sm font-semibold text-foreground sm:text-base">
                        {item.subMateri}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-muted-foreground tabular-nums">
                          {item.subtest === "TKP" ? (
                            <>
                              Rata-rata{" "}
                              <strong className="text-foreground">
                                {item.averageScore.toFixed(1)} / 5.0
                              </strong>{" "}
                              ({item.attempts} soal)
                            </>
                          ) : (
                            <>
                              Benar{" "}
                              <strong className="text-foreground">
                                {item.correctCount} / {item.attempts}
                              </strong>{" "}
                              soal
                            </>
                          )}
                        </span>
                        <span
                          className={cn(
                            "font-bold tabular-nums",
                            isCritical ? "text-destructive" : "text-amber-600"
                          )}
                        >
                          {item.accuracyPercent}%
                        </span>
                      </div>

                      <Progress
                        value={item.accuracyPercent}
                        indicatorClassName={
                          isCritical ? "bg-destructive" : "bg-amber-500"
                        }
                      />
                    </div>
                  </div>

                  <div className="shrink-0 pt-1 sm:pl-3 sm:pt-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 w-full border-primary/30 text-primary hover:bg-accent hover:text-primary sm:w-auto"
                      nativeButton={false}
                      render={<Link href={studyHref} />}
                    >
                      <BookOpen className="size-3.5" />
                      Latih Materi Ini
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
