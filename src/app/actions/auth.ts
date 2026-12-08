"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  isValidUsername,
  normalizeUsername,
  parseTargetCategory,
  usernameToInternalEmail,
} from "@/lib/auth/username";

export type AuthActionState = {
  error?: string;
  fieldErrors?: {
    username?: string;
    password?: string;
    confirmPassword?: string;
  };
};

function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!hasSupabaseEnv()) {
    return {
      error:
        "Konfigurasi Supabase belum diisi. Silakan salin .env.local.example menjadi .env.local dan isi kredensial Supabase Anda.",
    };
  }

  const rawUsername = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");

  const fieldErrors: AuthActionState["fieldErrors"] = {};

  if (!isValidUsername(rawUsername)) {
    fieldErrors.username =
      "Username harus terdiri dari 3–24 karakter (huruf, angka, atau garis bawah _).";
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
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return {
        error:
          "Akun belum aktif karena fitur 'Confirm email' di Supabase masih menyala. Matikan 'Confirm email' di Supabase Dashboard -> Authentication -> Providers -> Email.",
      };
    }
    return {
      error: "Username atau kata sandi salah. Silakan periksa kembali.",
    };
  }

  redirect("/dashboard");
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!hasSupabaseEnv()) {
    return {
      error:
        "Konfigurasi Supabase belum diisi. Silakan salin .env.local.example menjadi .env.local dan isi kredensial Supabase Anda.",
    };
  }

  const rawUsername = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const targetCategory = parseTargetCategory(formData.get("targetCategory"));

  const fieldErrors: AuthActionState["fieldErrors"] = {};

  if (!isValidUsername(rawUsername)) {
    fieldErrors.username =
      "Username harus 3–24 karakter dan hanya boleh berisi huruf, angka, atau garis bawah (_).";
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
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
        target_category: targetCategory,
      },
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("already registered") || msg.includes("already exists")) {
      return {
        fieldErrors: {
          username: "Username ini sudah terdaftar. Silakan pilih username lain.",
        },
      };
    }
    return {
      error: `Pendaftaran gagal: ${error.message}`,
    };
  }

  if (!data.session) {
    return {
      error:
        "Akun dibuat, tetapi sesi belum aktif karena 'Confirm email' di Supabase masih menyala. Matikan 'Confirm email' pada Supabase Dashboard -> Authentication -> Providers -> Email agar bisa langsung masuk tanpa verifikasi email.",
    };
  }

  // Pastikan profil tersinkronisasi jika trigger belum sempat berjalan atau perlu fallback
  if (data.user) {
    await supabase.from("profiles").upsert(
      {
        id: data.user.id,
        username,
        target_category: targetCategory,
      },
      { onConflict: "id" }
    );
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
