import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, LogOut, ShieldCheck } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { StudyCatalog } from "@/components/belajar/study-catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchStudyCatalog } from "@/lib/questions/queries";
import { createClient } from "@/lib/supabase/server";

async function BelajarContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/belajar");
  }

  const { catalogs, totalQuestions, error } = await fetchStudyCatalog(supabase);

  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" />
              </span>
              <span className="text-lg font-bold tracking-tight text-foreground">
                Nipify
              </span>
            </Link>
            <Badge variant="outline" className="hidden sm:inline-flex">
              Mode Belajar
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              <ArrowLeft className="size-4" />
              <span className="hidden xs:inline sm:inline">Dashboard</span>
            </Button>
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" size="sm">
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Keluar</span>
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <StudyCatalog
          catalogs={catalogs}
          totalQuestions={totalQuestions}
          error={error}
        />
      </main>
    </div>
  );
}

function BelajarSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-28 animate-pulse rounded bg-muted-foreground/15" />
          <div className="h-8 w-24 animate-pulse rounded bg-muted-foreground/15" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div className="h-36 animate-pulse rounded-xl border border-border bg-background" />
        <div className="h-10 w-72 animate-pulse rounded-lg bg-muted-foreground/15" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-36 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-36 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-36 animate-pulse rounded-xl border border-border bg-background" />
        </div>
      </main>
    </div>
  );
}

export default function BelajarPage() {
  return (
    <Suspense fallback={<BelajarSkeleton />}>
      <BelajarContent />
    </Suspense>
  );
}
