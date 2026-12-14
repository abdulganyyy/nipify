"use client";

import { useState, useSyncExternalStore } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ScoreTrendPoint } from "@/lib/dashboard/analytics";
import { MAX_SCORES } from "@/lib/simulation/constants";

type ChartMetric = "total" | "twk" | "tiu" | "tkp";

interface ScoreTrendChartProps {
  data: ScoreTrendPoint[];
  passingGradeLines: {
    twk: number;
    twkIsFallbackUmum: boolean;
    tiu: number;
    tkp: number;
    tkpIsFallbackUmum: boolean;
    total: number | null;
  };
}

interface MetricConfig {
  key: ChartMetric;
  label: string;
  fullLabel: string;
  maxScore: number;
  threshold: number | null;
  thresholdLabel: string | null;
  stroke: string;
}

function subscribeNoop() {
  return () => {};
}

function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: ScoreTrendPoint;
  }>;
  metricConfig: MetricConfig;
}

function ChartTooltip({ active, payload, metricConfig }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  const value = payload[0]?.value;
  if (!point || typeof value !== "number") return null;

  const meetsThreshold =
    metricConfig.threshold !== null ? value >= metricConfig.threshold : null;

  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-md">
      <div className="mb-1 flex items-center justify-between gap-3">
        <span className="font-semibold text-foreground">{point.title}</span>
        <span className="text-muted-foreground">{point.dateLabel}</span>
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-muted-foreground">{metricConfig.fullLabel}</span>
        <span className="text-sm font-bold text-primary tabular-nums">
          {value} / {metricConfig.maxScore}
        </span>
      </div>
      {metricConfig.threshold !== null && (
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-border/60 pt-1">
          <span className="text-muted-foreground">
            {metricConfig.thresholdLabel}
          </span>
          <span
            className={
              meetsThreshold
                ? "font-semibold text-success"
                : "font-semibold text-destructive"
            }
          >
            {meetsThreshold ? "Memenuhi" : "Di Bawah Batas"}
          </span>
        </div>
      )}
      {metricConfig.key === "total" && (
        <div className="mt-1.5 grid grid-cols-3 gap-2 border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground tabular-nums">
          <span>TWK: {point.twk}</span>
          <span>TIU: {point.tiu}</span>
          <span>TKP: {point.tkp}</span>
        </div>
      )}
    </div>
  );
}

export function ScoreTrendChart({
  data,
  passingGradeLines,
}: ScoreTrendChartProps) {
  const [activeMetric, setActiveMetric] = useState<ChartMetric>("total");
  const isClient = useIsClient();

  const metrics: Record<ChartMetric, MetricConfig> = {
    total: {
      key: "total",
      label: "Total Skor",
      fullLabel: "Total Skor SKD",
      maxScore: MAX_SCORES.TOTAL,
      threshold: passingGradeLines.total,
      thresholdLabel:
        passingGradeLines.total !== null
          ? `Passing Grade: ${passingGradeLines.total}`
          : null,
      stroke: "#2563eb",
    },
    twk: {
      key: "twk",
      label: "TWK",
      fullLabel: "Tes Wawasan Kebangsaan",
      maxScore: MAX_SCORES.TWK,
      threshold: passingGradeLines.twk,
      thresholdLabel: passingGradeLines.twkIsFallbackUmum
        ? `Acuan Umum: ${passingGradeLines.twk}`
        : `Passing Grade: ${passingGradeLines.twk}`,
      stroke: "#2563eb",
    },
    tiu: {
      key: "tiu",
      label: "TIU",
      fullLabel: "Tes Intelegensia Umum",
      maxScore: MAX_SCORES.TIU,
      threshold: passingGradeLines.tiu,
      thresholdLabel: `Passing Grade: ${passingGradeLines.tiu}`,
      stroke: "#2563eb",
    },
    tkp: {
      key: "tkp",
      label: "TKP",
      fullLabel: "Tes Karakteristik Pribadi",
      maxScore: MAX_SCORES.TKP,
      threshold: passingGradeLines.tkp,
      thresholdLabel: passingGradeLines.tkpIsFallbackUmum
        ? `Acuan Umum: ${passingGradeLines.tkp}`
        : `Passing Grade: ${passingGradeLines.tkp}`,
      stroke: "#2563eb",
    },
  };

  const currentMetric = metrics[activeMetric];
  const latestPoint = data[data.length - 1];
  const latestValue = latestPoint ? latestPoint[activeMetric] : 0;

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="space-y-3 pb-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
              <TrendingUp className="size-5 text-primary" />
              <span>Grafik Perkembangan Skor</span>
            </CardTitle>
            <CardDescription>
              Pantau progres nilai antar-tryout beserta garis batas Passing
              Grade resmi.
            </CardDescription>
          </div>

          <Tabs
            value={activeMetric}
            onValueChange={(value) => setActiveMetric(value as ChartMetric)}
          >
            <TabsList className="grid w-full grid-cols-4 sm:w-auto">
              <TabsTrigger value="total" className="px-2.5 text-xs sm:text-sm">
                Total Skor
              </TabsTrigger>
              <TabsTrigger value="twk" className="px-2.5 text-xs sm:text-sm">
                TWK
              </TabsTrigger>
              <TabsTrigger value="tiu" className="px-2.5 text-xs sm:text-sm">
                TIU
              </TabsTrigger>
              <TabsTrigger value="tkp" className="px-2.5 text-xs sm:text-sm">
                TKP
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="secondary" className="font-medium">
            {currentMetric.fullLabel} · Maks {currentMetric.maxScore}
          </Badge>
          {latestPoint && (
            <Badge variant="outline" className="font-medium tabular-nums">
              Terakhir: {latestValue}
            </Badge>
          )}
          {currentMetric.threshold !== null && (
            <Badge
              variant="outline"
              className="border-destructive/40 bg-destructive/5 text-destructive"
            >
              Garis Putus-Putus = {currentMetric.thresholdLabel}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        <div className="h-[260px] w-full min-w-0 sm:h-[310px]">
          {isClient ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={data}
                margin={{ top: 16, right: 16, left: -8, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                />
                <YAxis
                  domain={[0, currentMetric.maxScore]}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <Tooltip
                  content={<ChartTooltip metricConfig={currentMetric} />}
                  cursor={{ stroke: "#cbd5e1", strokeDasharray: "4 4" }}
                />
                {currentMetric.threshold !== null && (
                  <ReferenceLine
                    y={currentMetric.threshold}
                    stroke="#dc2626"
                    strokeDasharray="6 4"
                    strokeWidth={1.75}
                    label={{
                      value: `PG ${currentMetric.threshold}`,
                      position: "insideTopRight",
                      fill: "#dc2626",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey={currentMetric.key}
                  stroke={currentMetric.stroke}
                  strokeWidth={2.5}
                  dot={{
                    r: 4.5,
                    fill: "#ffffff",
                    stroke: currentMetric.stroke,
                    strokeWidth: 2.25,
                  }}
                  activeDot={{
                    r: 6,
                    fill: currentMetric.stroke,
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-secondary/70" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
