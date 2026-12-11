"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeUsername,
  parseTargetCategory,
  sanitizeRedirectPath,
  usernameToInternalEmail,
  validateUsername,
} from "@/lib/auth/username";

export type AuthActionState = {
  error?: string;
  fieldErrors?: {
    username?: string;
    password?: string;
    confirmPassword?: string;
  };
};

function hasSupabasePublicEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function hasSupabaseAdminEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!hasSupabasePublicEnv()) {
    return {
      error:
        "Konfigurasi Supabase belum diisi. Silakan salin .env.local.example menjadi .env.local dan isi kredensial Supabase Anda.",
    };
  }

  const rawUsername = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const nextPath = sanitizeRedirectPath(formData.get("next"), "/dashboard");

  const fieldErrors: AuthActionState["fieldErrors"] = {};
  const usernameError = validateUsername(rawUsername);

  if (usernameError) {
    fieldErrors.username = usernameError;
  }

  if (!password) {
    fieldErrors.password = "Kata sandi wajib diisi.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const email = usernameToInternalEmail(rawUsername);
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return {
      error: "Username atau kata sandi salah. Silakan periksa kembali.",
    };
  }

  redirect(nextPath);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!hasSupabasePublicEnv() || !hasSupabaseAdminEnv()) {
    return {
      error:
        "Konfigurasi Supabase (.env.local) belum lengkap. Pastikan NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY sudah diisi.",
    };
  }

  const rawUsername = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const targetCategory = parseTargetCategory(formData.get("targetCategory"));

  const fieldErrors: AuthActionState["fieldErrors"] = {};
  const usernameError = validateUsername(rawUsername);

  if (usernameError) {
    fieldErrors.username = usernameError;
  }

  if (password.length < 6) {
    fieldErrors.password = "Kata sandi minimal terdiri dari 6 karakter.";
  }

  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const username = normalizeUsername(rawUsername);
  const email = usernameToInternalEmail(username);
  const admin = createAdminClient();

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (existingProfile) {
    return {
      fieldErrors: {
        username: "Username ini sudah terdaftar. Silakan pilih username lain.",
      },
    };
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        username,
        target_category: targetCategory,
      },
    });

  if (createError) {
    const msg = createError.message.toLowerCase();
    if (msg.includes("already") || msg.includes("exists") || msg.includes("registered")) {
      return {
        fieldErrors: {
          username: "Username ini sudah terdaftar. Silakan pilih username lain.",
        },
      };
    }
    return {
      error: `Pendaftaran gagal: ${createError.message}`,
    };
  }

  if (created.user) {
    await admin.from("profiles").upsert(
      {
        id: created.user.id,
        username,
        target_category: targetCategory,
      },
      { onConflict: "id" }
    );
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return {
      error: `Akun berhasil dibuat, namun gagal masuk otomatis: ${signInError.message}`,
    };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  if (hasSupabasePublicEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
