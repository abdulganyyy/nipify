"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { loginAction, type AuthActionState } from "@/app/actions/auth";
import { sanitizeRedirectPath } from "@/lib/auth/username";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: AuthActionState = {};

export function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get("next"), "/dashboard");
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState
  );
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Card className="w-full max-w-md border-border shadow-sm">
      <CardHeader className="space-y-1.5 pb-2">
        <CardTitle className="text-xl font-semibold tracking-tight">
          Masuk ke Nipify
        </CardTitle>
        <CardDescription>
          Gunakan username dan kata sandi Anda untuk melanjutkan latihan SKD.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-2">
        <form action={formAction} noValidate className="space-y-5">
          <input type="hidden" name="next" value={nextPath} />

          {state.error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}

          <FieldGroup>
            <Field data-invalid={Boolean(state.fieldErrors?.username)}>
              <FieldLabel htmlFor="username">Username</FieldLabel>
              <Input
                id="username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="contoh: budi_asn"
                required
                aria-invalid={Boolean(state.fieldErrors?.username)}
                disabled={isPending}
                className="h-11"
              />
              <FieldDescription>
                Cukup masukkan username tanpa alamat email.
              </FieldDescription>
              {state.fieldErrors?.username && (
                <FieldError>{state.fieldErrors.username}</FieldError>
              )}
            </Field>

            <Field data-invalid={Boolean(state.fieldErrors?.password)}>
              <FieldLabel htmlFor="password">Kata Sandi</FieldLabel>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  required
                  aria-invalid={Boolean(state.fieldErrors?.password)}
                  disabled={isPending}
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {state.fieldErrors?.password && (
                <FieldError>{state.fieldErrors.password}</FieldError>
              )}
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full text-sm font-medium"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <LogIn className="size-4" />
                Masuk
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t bg-secondary/70 py-4 text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="ml-1 font-medium text-primary hover:underline"
        >
          Daftar sekarang
        </Link>
      </CardFooter>
    </Card>
  );
}
