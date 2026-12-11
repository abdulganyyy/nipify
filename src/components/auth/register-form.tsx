"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { registerAction, type AuthActionState } from "@/app/actions/auth";
import {
  TARGET_CATEGORIES,
  TARGET_CATEGORY_LABELS,
  type TargetCategory,
} from "@/lib/auth/username";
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

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    initialState
  );
  const [username, setUsername] = useState("");
  const [targetCategory, setTargetCategory] =
    useState<TargetCategory>("umum");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <Card className="w-full max-w-md border-border shadow-sm">
      <CardHeader className="space-y-1.5 pb-2">
        <CardTitle className="text-xl font-semibold tracking-tight">
          Buat Akun Nipify
        </CardTitle>
        <CardDescription>
          Daftar cepat hanya dengan username dan kata sandi—tanpa verifikasi
          email.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-2">
        <form action={formAction} noValidate className="space-y-5">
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
                3–24 karakter: huruf, angka, atau garis bawah (_).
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
                  autoComplete="new-password"
                  placeholder="Minimal 6 karakter"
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

            <Field data-invalid={Boolean(state.fieldErrors?.confirmPassword)}>
              <FieldLabel htmlFor="confirmPassword">
                Konfirmasi Kata Sandi
              </FieldLabel>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi"
                  required
                  aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
                  disabled={isPending}
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "Sembunyikan konfirmasi kata sandi"
                      : "Tampilkan konfirmasi kata sandi"
                  }
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {state.fieldErrors?.confirmPassword && (
                <FieldError>{state.fieldErrors.confirmPassword}</FieldError>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="targetCategory">
                Kategori Formasi Target (Opsional)
              </FieldLabel>
              <select
                id="targetCategory"
                name="targetCategory"
                value={targetCategory}
                onChange={(e) =>
                  setTargetCategory(e.target.value as TargetCategory)
                }
                disabled={isPending}
                className="h-11 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {TARGET_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {TARGET_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
              <FieldDescription>
                Digunakan untuk acuan ambang batas (passing grade) SKD 2026.
              </FieldDescription>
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
                Mendaftarkan Akun...
              </>
            ) : (
              <>
                <UserPlus className="size-4" />
                Daftar Akun
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t bg-secondary/70 py-4 text-sm text-muted-foreground">
        Sudah memiliki akun?{" "}
        <Link
          href="/login"
          className="ml-1 font-medium text-primary hover:underline"
        >
          Masuk di sini
        </Link>
      </CardFooter>
    </Card>
  );
}
