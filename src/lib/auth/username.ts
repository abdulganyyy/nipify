export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;
export const INTERNAL_EMAIL_DOMAIN = "skd.nipify.app";

export const TARGET_CATEGORIES = [
  "umum",
  "cumlaude_diaspora",
  "disabilitas_papua",
] as const;

export type TargetCategory = (typeof TARGET_CATEGORIES)[number];

export const TARGET_CATEGORY_LABELS: Record<TargetCategory, string> = {
  umum: "Kebutuhan Umum",
  cumlaude_diaspora: "Cum Laude & Diaspora",
  disabilitas_papua: "Penyandang Disabilitas & Putra/Putri Papua",
};

export function normalizeUsername(rawUsername: string): string {
  return rawUsername.trim().toLowerCase();
}

export function validateUsername(rawUsername: string): string | null {
  const trimmed = rawUsername.trim();

  if (!trimmed) {
    return "Username wajib diisi.";
  }

  if (/\s/.test(trimmed)) {
    return "Username tidak boleh mengandung spasi.";
  }

  if (trimmed.length < 3 || trimmed.length > 24) {
    return "Username harus terdiri dari 3–24 karakter.";
  }

  if (!USERNAME_REGEX.test(trimmed)) {
    return "Username hanya boleh berisi huruf, angka, atau garis bawah (_).";
  }

  return null;
}

export function isValidUsername(rawUsername: string): boolean {
  return validateUsername(rawUsername) === null;
}

/**
 * Memetakan username menjadi email internal sintetis agar kompatibel dengan
 * Supabase Auth tanpa perlu email sungguhan atau verifikasi email.
 */
export function usernameToInternalEmail(rawUsername: string): string {
  const normalized = normalizeUsername(rawUsername);
  return `${normalized}@${INTERNAL_EMAIL_DOMAIN}`;
}

export function parseTargetCategory(value: unknown): TargetCategory {
  if (
    typeof value === "string" &&
    (TARGET_CATEGORIES as readonly string[]).includes(value)
  ) {
    return value as TargetCategory;
  }
  return "umum";
}

/**
 * Memastikan path redirect pasca-login hanya mengarah ke rute internal yang aman
 * (mencegah open redirect dan loop ke halaman auth).
 */
export function sanitizeRedirectPath(
  nextPath: unknown,
  fallback = "/dashboard"
): string {
  if (typeof nextPath !== "string") {
    return fallback;
  }

  const trimmed = nextPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }

  if (
    trimmed === "/login" ||
    trimmed.startsWith("/login?") ||
    trimmed === "/register" ||
    trimmed.startsWith("/register?")
  ) {
    return fallback;
  }

  return trimmed;
}
