import Link from "next/link";
import {
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  FileBarChart2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TARGET_CATEGORY_LABELS } from "@/lib/auth/username";
import type { SimulationHistoryItem } from "@/lib/dashboard/analytics";

interface SimulationHistoryTableProps {
  items: SimulationHistoryItem[];
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function SimulationHistoryTable({ items }: SimulationHistoryTableProps) {
  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
            <ClipboardList className="size-5 text-primary" />
            <span>Riwayat Simulasi CAT</span>
          </CardTitle>
          <Badge variant="secondary" className="tabular-nums">
            {items.length} sesi selesai
          </Badge>
        </div>
        <CardDescription>
          Buka kembali rincian hasil maupun pembahasan 110 soal dari setiap sesi
          tryout yang pernah diselesaikan.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/70 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Sesi & Tanggal</th>
                <th className="px-3 py-3 text-center">TWK</th>
                <th className="px-3 py-3 text-center">TIU</th>
                <th className="px-3 py-3 text-center">TKP</th>
                <th className="px-3 py-3 text-center">Total</th>
                <th className="px-3 py-3 text-center">Status PG</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-secondary/40"
                >
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-foreground">
                      {item.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span>
                        {formatDateTime(item.finishedAt ?? item.startedAt)} WIB
                      </span>
                      <span>·</span>
                      <span>
                        {TARGET_CATEGORY_LABELS[item.passingGradeCategory]}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-center font-medium text-foreground tabular-nums">
                    {item.scoreTwk}
                  </td>
                  <td className="px-3 py-3.5 text-center font-medium text-foreground tabular-nums">
                    {item.scoreTiu}
                  </td>
                  <td className="px-3 py-3.5 text-center font-medium text-foreground tabular-nums">
                    {item.scoreTkp}
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    <span className="font-bold text-primary tabular-nums">
                      {item.totalScore}
                    </span>
                    <span className="text-xs text-muted-foreground"> / 550</span>
                  </td>

                  <td className="px-3 py-3.5 text-center">
                    {item.isPassed ? (
                      <Badge variant="success">
                        <CheckCircle2 className="size-3" />
                        Lulus
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <XCircle className="size-3" />
                        Tidak Lulus
                      </Badge>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8"
                        nativeButton={false}
                        render={<Link href={`/simulasi/${item.id}/hasil`} />}
                      >
                        <FileBarChart2 className="size-3.5" />
                        Hasil
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-8"
                        nativeButton={false}
                        render={
                          <Link href={`/simulasi/${item.id}/pembahasan`} />
                        }
                      >
                        <BookOpenCheck className="size-3.5" />
                        Pembahasan
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
