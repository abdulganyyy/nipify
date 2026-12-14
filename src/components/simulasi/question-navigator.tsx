"use client";

import { memo, useMemo } from "react";
import { SUBTESTS, type Subtest } from "@/lib/questions/types";
import type {
  SimulationClientAnswerState,
  SimulationClientQuestion,
} from "@/lib/simulation/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";

interface QuestionNavigatorProps {
  questions: SimulationClientQuestion[];
  answersById: Record<string, SimulationClientAnswerState>;
  currentIndex: number;
  onSelectQuestion: (index: number) => void;
  className?: string;
  scrollAreaClassName?: string;
}

export const QuestionNavigator = memo(function QuestionNavigator({
  questions,
  answersById,
  currentIndex,
  onSelectQuestion,
  className,
  scrollAreaClassName = "h-[420px]",
}: QuestionNavigatorProps) {
  const totalCount = questions.length;

  const { answeredCount, flaggedCount } = useMemo(() => {
    let answered = 0;
    let flagged = 0;
    for (const q of questions) {
      const ans = answersById[q.id];
      if (ans?.selectedOption) answered += 1;
      if (ans?.isFlagged) flagged += 1;
    }
    return { answeredCount: answered, flaggedCount: flagged };
  }, [answersById, questions]);

  const unansweredCount = totalCount - answeredCount;
  const progressPercent =
    totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  const groupedBySubtest = useMemo(() => {
    const groups: Array<{
      subtest: Subtest;
      items: Array<{ question: SimulationClientQuestion; index: number }>;
    }> = SUBTESTS.map((subtest) => ({
      subtest,
      items: [],
    }));
    const bySubtest = new Map(groups.map((g) => [g.subtest, g]));
    questions.forEach((question, index) => {
      bySubtest.get(question.subtest)?.items.push({ question, index });
    });
    return groups.filter((group) => group.items.length > 0);
  }, [questions]);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Progres Pengerjaan */}
      <div className="space-y-2 rounded-lg border border-border bg-secondary/50 p-3">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-muted-foreground">Progres Jawaban</span>
          <span className="font-semibold text-foreground tabular-nums">
            {answeredCount}/{totalCount} ({progressPercent}%)
          </span>
        </div>
        <Progress value={progressPercent} />
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-muted-foreground">
          <span>
            Dijawab:{" "}
            <strong className="text-success tabular-nums">{answeredCount}</strong>
          </span>
          {flaggedCount > 0 && (
            <span>
              Ragu:{" "}
              <strong className="text-amber-700 tabular-nums">
                {flaggedCount}
              </strong>
            </span>
          )}
          <span>
            Kosong:{" "}
            <strong className="text-foreground tabular-nums">
              {unansweredCount}
            </strong>
          </span>
        </div>
      </div>

      {/* Legenda Warna */}
      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="size-3 shrink-0 rounded border border-primary bg-primary" />
          <span>Sedang dibuka</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-3 shrink-0 rounded border border-success bg-success" />
          <span>Sudah dijawab</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-3 shrink-0 rounded border border-amber-400 bg-amber-100" />
          <span>Ragu-ragu</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-3 shrink-0 rounded border border-red-300 bg-background" />
          <span>Belum dijawab</span>
        </div>
      </div>

      {/* Grid Nomor Soal 1-110 */}
      <ScrollArea className={cn("pr-2", scrollAreaClassName)}>
        <div className="space-y-4 pb-2">
          {groupedBySubtest.map((group) => {
            const subAnswered = group.items.filter((item) =>
              Boolean(answersById[item.question.id]?.selectedOption)
            ).length;

            return (
              <div key={group.subtest} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-[11px] font-semibold">
                    {group.subtest}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {subAnswered}/{group.items.length}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {group.items.map(({ question, index }) => {
                    const ans = answersById[question.id];
                    const isCurrent = index === currentIndex;
                    const isAnswered = Boolean(ans?.selectedOption);
                    const isFlagged = Boolean(ans?.isFlagged);
                    const isSkipped = Boolean(ans?.isSkipped) && !isAnswered;

                    return (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => onSelectQuestion(index)}
                        aria-label={`Soal nomor ${question.order}${
                          isCurrent ? ", sedang dibuka" : ""
                        }${isAnswered ? ", sudah dijawab" : ", belum dijawab"}${
                          isFlagged ? ", ditandai ragu-ragu" : ""
                        }`}
                        aria-current={isCurrent ? "step" : undefined}
                        className={cn(
                          "relative flex h-9 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition-all",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isCurrent &&
                            "border-primary bg-primary text-primary-foreground shadow-xs ring-2 ring-primary/30",
                          !isCurrent &&
                            isFlagged &&
                            "border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100",
                          !isCurrent &&
                            !isFlagged &&
                            isAnswered &&
                            "border-success bg-success text-success-foreground hover:bg-success/90",
                          !isCurrent &&
                            !isFlagged &&
                            !isAnswered &&
                            isSkipped &&
                            "border-red-300 bg-red-50/60 text-red-700 hover:border-red-400",
                          !isCurrent &&
                            !isFlagged &&
                            !isAnswered &&
                            !isSkipped &&
                            "border-slate-300 bg-background text-slate-700 hover:border-primary/50 hover:bg-secondary"
                        )}
                      >
                        {question.order}
                        {(isCurrent || isFlagged) && isAnswered && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-1 -right-1 size-2.5 rounded-full border border-white bg-success"
                          />
                        )}
                        {isCurrent && !isAnswered && isFlagged && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-1 -right-1 size-2.5 rounded-full border border-white bg-amber-400"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
});
