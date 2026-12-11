"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  SUBTEST_METADATA,
  type SubtestCatalog,
} from "@/lib/questions/types";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface StudyCatalogProps {
  catalogs: SubtestCatalog[];
  totalQuestions: number;
  error: string | null;
}

function buildSessionHref(subtest: string, subMateri?: string) {
  const params = new URLSearchParams({ subtest });
  if (subMateri) {
    params.set("materi", subMateri);
  }
  return `/belajar/sesi?${params.toString()}`;
}

function SubtestSection({ catalog }: { catalog: SubtestCatalog }) {
  const meta = SUBTEST_METADATA[catalog.subtest];

  return (
    <section className="space-y-4">
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{catalog.subtest}</Badge>
              <Badge variant="outline">{meta.scoringRule}</Badge>
              <Badge variant="secondary">
                {catalog.totalQuestions} Soal Tersedia
              </Badge>
            </div>
            <CardTitle className="text-lg font-semibold text-foreground sm:text-xl">
              {meta.name}
            </CardTitle>
            <CardDescription className="max-w-2xl leading-relaxed">
              {meta.shortDesc}
            </CardDescription>
          </div>

          <div className="pt-1 sm:pt-0 sm:shrink-0">
            {catalog.totalQuestions > 0 ? (
              <Button
                size="lg"
                className="h-11 w-full sm:w-auto"
                nativeButton={false}
                render={<Link href={buildSessionHref(catalog.subtest)} />}
              >
                Latih Semua {catalog.subtest}
                <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button
                size="lg"
                className="h-11 w-full sm:w-auto"
                disabled
              >
                Latih Semua {catalog.subtest}
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>

      {catalog.subMateriList.length === 0 ? (
        <Card className="border-dashed border-border bg-card/60">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Belum ada soal untuk subtes {catalog.subtest}.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.subMateriList.map((item) => (
            <Card
              key={`${item.subtest}-${item.subMateri}`}
              className="flex flex-col justify-between border-border bg-card transition-colors hover:border-primary/40"
            >
              <CardHeader className="space-y-2 pb-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.topicGroup && (
                      <Badge variant="secondary">{item.topicGroup}</Badge>
                    )}
                    {!item.isOfficial2026 && (
                      <Badge variant="outline">Suplemen</Badge>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className="border-primary/25 bg-accent/60 text-accent-foreground"
                  >
                    {item.count} Soal
                  </Badge>
                </div>
                <CardTitle className="text-base font-semibold leading-snug text-foreground">
                  {item.subMateri}
                </CardTitle>
              </CardHeader>

              <CardFooter className="mt-auto border-t border-border/60 bg-secondary/40 p-3">
                <Button
                  variant="outline"
                  className="h-11 w-full border-primary/25 text-primary hover:bg-primary hover:text-primary-foreground"
                  nativeButton={false}
                  render={
                    <Link
                      href={buildSessionHref(item.subtest, item.subMateri)}
                    />
                  }
                >
                  <BookOpen className="size-4" />
                  Mulai Latihan
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

export function StudyCatalog({
  catalogs,
  totalQuestions,
  error,
}: StudyCatalogProps) {
  if (error) {
    return (
      <Card className="border-destructive/30 bg-card">
        <CardHeader>
          <CardTitle className="text-destructive">
            Gagal Memuat Daftar Materi
          </CardTitle>
          <CardDescription>
            Terjadi kesalahan saat mengambil data soal dari Supabase: {error}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (totalQuestions === 0) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-accent text-primary">
            <Database className="size-6" />
          </div>
          <CardTitle className="text-xl">Bank Soal Masih Kosong</CardTitle>
          <CardDescription className="mx-auto max-w-md leading-relaxed">
            Belum ada soal di tabel <code className="font-mono">questions</code>{" "}
            Supabase. Jalankan perintah{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
              npm run seed:questions
            </code>{" "}
            di terminal untuk mengisi bank soal terlebih dahulu.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-primary/25 bg-accent text-accent-foreground"
            >
              <Sparkles className="size-3" />
              Mode Belajar Pemula
            </Badge>
            <Badge variant="secondary">
              <CheckCircle2 className="size-3 text-success" />
              Pembahasan Instan
            </Badge>
            <Badge variant="secondary">Tanpa Timer</Badge>
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Pilih Materi Latihan SKD
          </CardTitle>
          <CardDescription className="max-w-2xl text-base leading-relaxed">
            Belajar bertahap tanpa tekanan waktu. Pilih latihan per subtes
            secara menyeluruh atau fokus pada satu sub-materi tertentu dari
            total <strong className="text-foreground">{totalQuestions} soal</strong>{" "}
            yang tersedia.
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="ALL" className="space-y-5">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1.5 rounded-xl border border-border bg-slate-100/90 p-1.5 sm:inline-flex sm:w-fit sm:gap-1">
          <TabsTrigger
            value="ALL"
            className="h-10 px-3 text-xs font-medium data-active:bg-background data-active:text-primary data-active:shadow-xs sm:h-9 sm:text-sm"
          >
            <Layers className="size-3.5" />
            Semua ({totalQuestions})
          </TabsTrigger>
          {catalogs.map((cat) => (
            <TabsTrigger
              key={cat.subtest}
              value={cat.subtest}
              className="h-10 px-3 text-xs font-medium data-active:bg-background data-active:text-primary data-active:shadow-xs sm:h-9 sm:px-3.5 sm:text-sm"
            >
              {cat.subtest} ({cat.totalQuestions})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="ALL" className="space-y-8">
          {catalogs.map((cat) => (
            <SubtestSection key={cat.subtest} catalog={cat} />
          ))}
        </TabsContent>

        {catalogs.map((cat) => (
          <TabsContent key={cat.subtest} value={cat.subtest}>
            <SubtestSection catalog={cat} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
