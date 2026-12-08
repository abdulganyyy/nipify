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

export function isValidUsername(rawUsername: string): boolean {
  return USERNAME_REGEX.test(rawUsername.trim());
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
