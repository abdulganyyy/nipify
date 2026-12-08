import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CheckCircle2, LogOut, ShieldCheck, User } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import {
  parseTargetCategory,
  TARGET_CATEGORY_LABELS,
} from "@/lib/auth/username";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" />
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Nipify
            </span>
            <Badge variant="outline" className="hidden sm:inline-flex">
              Fase 1 — Fondasi
            </Badge>
          </div>

          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="size-4" />
              Keluar
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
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
              Selamat datang di dashboard sementara Nipify. Autentikasi dan
              proteksi akun berbasis Supabase telah aktif dan terhubung dengan
              profil Anda.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border bg-secondary/80 p-4 text-sm leading-relaxed text-muted-foreground">
              Fitur <strong className="text-foreground">Mode Belajar</strong>,{" "}
              <strong className="text-foreground">Simulasi CAT SKD</strong>, dan{" "}
              <strong className="text-foreground">
                Grafik Evaluasi Progress
              </strong>{" "}
              akan dibangun pada fase pengembangan berikutnya.
            </div>
          </CardContent>
        </Card>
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
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="h-48 animate-pulse rounded-xl border border-border bg-background" />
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
