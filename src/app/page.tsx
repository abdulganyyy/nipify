import Link from "next/link";
import { ArrowRight, ShieldCheck, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-secondary px-4 py-12">
      <Card className="w-full max-w-xl border-border shadow-sm">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="size-6" />
          </div>
          <div className="flex justify-center">
            <Badge variant="outline">
              KEPMENPANRB No. 674 Tahun 2026
            </Badge>
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight sm:text-3xl">
            Nipify — Latihan & Simulasi CAT SKD CPNS
          </CardTitle>
          <CardDescription className="mx-auto max-w-md text-base leading-relaxed">
            Platform persiapan SKD CPNS berbasis CAT dengan antarmuka bersih,
            nyaman dibaca, dan terstruktur untuk pemula maupun pejuang tryout.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
          <Button
            size="lg"
            className="w-full sm:w-auto"
            nativeButton={false}
            render={<Link href="/login" />}
          >
            Masuk ke Akun
            <ArrowRight className="size-4" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="w-full sm:w-auto"
            nativeButton={false}
            render={<Link href="/register" />}
          >
            <UserPlus className="size-4" />
            Daftar Akun Baru
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
