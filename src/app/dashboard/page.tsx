import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ShieldCheck,
  User,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import {
  parseTargetCategory,
  TARGET_CATEGORY_LABELS,
} from "@/lib/auth/username";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, target_category")
    .eq("id", user.id)
    .maybeSingle();

  const username =
    profile?.username ??
    (typeof user.user_metadata?.username === "string"
      ? user.user_metadata.username
      : user.email?.split("@")[0] ?? "Peserta");

  const targetCategory = parseTargetCategory(
    profile?.target_category ?? user.user_metadata?.target_category
  );

  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" />
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Nipify
            </span>
            <Badge variant="outline" className="hidden sm:inline-flex">
              Persiapan SKD 2026
            </Badge>
          </div>

          <form action={logoutAction}>
            <LogoutButton variant="outline" />
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Card className="border-border shadow-sm">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="success">
                <CheckCircle2 className="size-3.5" />
                Sesi Aktif
              </Badge>
              <Badge variant="secondary">
                Formasi: {TARGET_CATEGORY_LABELS[targetCategory]}
              </Badge>
            </div>
            <CardTitle className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
              <User className="size-6 text-primary" />
              <span>Halo, {username}!</span>
            </CardTitle>
            <CardDescription className="text-base leading-relaxed">
              Selamat datang di Nipify. Pilih mode latihan di bawah ini untuk
              memulai persiapan SKD CPNS secara terstruktur sesuai kisi-kisi
              KEPMENPANRB No. 674 Tahun 2026.
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="flex flex-col justify-between border-primary/25 bg-card shadow-sm">
            <CardHeader className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                  <BookOpen className="size-5" />
                </span>
                <Badge variant="default">Tersedia</Badge>
              </div>
              <CardTitle className="text-xl font-bold text-foreground">
                Mode Belajar (Pemula)
              </CardTitle>
              <CardDescription className="leading-relaxed">
                Latihan soal per subtes (TWK, TIU, TKP) atau fokus per
                sub-materi tanpa timer, lengkap dengan pembahasan instan dan
                rincian bobot skor.
              </CardDescription>
            </CardHeader>

            <CardFooter className="border-t border-border/60 bg-secondary/40 p-4">
              <Button
                size="lg"
                className="h-11 w-full"
                nativeButton={false}
                render={<Link href="/belajar" />}
              >
                Mulai Mode Belajar
                <ArrowRight className="size-4" />
              </Button>
            </CardFooter>
          </Card>

          <Card className="flex flex-col justify-between border-primary/25 bg-card shadow-sm">
            <CardHeader className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
                  <Clock className="size-5" />
                </span>
                <Badge variant="default">Tersedia</Badge>
              </div>
              <CardTitle className="text-xl font-bold text-foreground">
                Simulasi CAT SKD
              </CardTitle>
              <CardDescription className="leading-relaxed">
                Tryout resmi 110 soal (30 TWK, 35 TIU, 45 TKP) berdurasi 100
                menit mirip CAT BKN, lengkap dengan evaluasi passing grade dan
                pembahasan.
              </CardDescription>
            </CardHeader>

            <CardFooter className="border-t border-border/60 bg-secondary/40 p-4">
              <Button
                size="lg"
                className="h-11 w-full"
                nativeButton={false}
                render={<Link href="/simulasi" />}
              >
                Mulai Simulasi CAT
                <ArrowRight className="size-4" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-28 animate-pulse rounded bg-muted-foreground/15" />
          <div className="h-8 w-20 animate-pulse rounded bg-muted-foreground/15" />
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div className="h-40 animate-pulse rounded-xl border border-border bg-background" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-56 animate-pulse rounded-xl border border-border bg-background" />
          <div className="h-56 animate-pulse rounded-xl border border-border bg-background" />
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
