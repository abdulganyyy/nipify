import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { Badge } from "@/components/ui/badge";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-secondary px-4 py-10">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" />
          </span>
          <span>Nipify</span>
        </Link>
        <Badge variant="outline" className="bg-background text-muted-foreground">
          Persiapan CAT SKD CPNS 2026
        </Badge>
      </div>

      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-xl border border-border bg-card" />
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
