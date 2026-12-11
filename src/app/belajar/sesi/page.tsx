import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { StudySession } from "@/components/belajar/study-session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchStudyQuestions } from "@/lib/questions/queries";
import { isValidSubtest } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";

interface StudySessionPageProps {
  searchParams: Promise<{
    subtest?: string | string[];
    materi?: string | string[];
  }>;
}

function getSingleParam(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    const trimmed = value[0].trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

async function StudySessionContent({ searchParams }: StudySessionPageProps) {
  await connection();
  const resolvedParams = await searchParams;
  const rawSubtest = getSingleParam(resolvedParams.subtest)?.toUpperCase();
  const materi = getSingleParam(resolvedParams.materi);

  if (!isValidSubtest(rawSubtest)) {
    redirect("/belajar");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const nextParams = new URLSearchParams({ subtest: rawSubtest });
    if (materi) {
      nextParams.set("materi", materi);
    }
    const nextTarget = `/belajar/sesi?${nextParams.toString()}`;
    redirect(`/login?next=${encodeURIComponent(nextTarget)}`);
  }

  const { questions, error } = await fetchStudyQuestions(
    supabase,
    rawSubtest,
    materi
  );

  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/dashboard"
              className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" />
              </span>
              <span className="hidden text-lg font-bold tracking-tight text-foreground sm:inline">
                Nipify
              </span>
            </Link>
            <Badge variant="default" className="shrink-0">
              {rawSubtest}
            </Badge>
            <span className="truncate text-sm font-medium text-muted-foreground">
              {materi ?? `Semua Materi ${rawSubtest}`}
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            nativeButton={false}
            render={<Link href="/belajar" />}
          >
            <ArrowLeft className="size-4" />
            Pilih Materi
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
        {error ? (
          <Card className="mx-auto max-w-2xl border-destructive/30 bg-card">
            <CardHeader>
              <CardTitle className="text-destructive">
                Gagal Memuat Soal
              </CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <StudySession
            key={`${rawSubtest}-${materi ?? "all"}`}
            questions={questions}
            subtest={rawSubtest}
            materi={materi}
          />
        )}
      </main>
    </div>
  );
}

function StudySessionSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-40 animate-pulse rounded bg-muted-foreground/15" />
          <div className="h-8 w-24 animate-pulse rounded bg-muted-foreground/15" />
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <div className="h-16 animate-pulse rounded-xl border border-border bg-background" />
        <div className="h-96 animate-pulse rounded-xl border border-border bg-background" />
      </main>
    </div>
  );
}

export default function StudySessionPage({
  searchParams,
}: StudySessionPageProps) {
  return (
    <Suspense fallback={<StudySessionSkeleton />}>
      <StudySessionContent searchParams={searchParams} />
    </Suspense>
  );
}
