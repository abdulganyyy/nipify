import path from "node:path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const TEST_USERNAMES = ["qa_test_user", "qa_test_user_mob"];

export async function cleanupTestUsers(usernames: string[] = TEST_USERNAMES) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.warn(
      "[cleanup] NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing; skipping cleanup."
    );
    return;
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const normalizedSet = new Set(usernames.map((u) => u.trim().toLowerCase()));
  const targetEmails = new Set(
    Array.from(normalizedSet).map((u) => `${u}@skd.local`)
  );

  // 1. Cari user ID dari profiles
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, username")
    .in("username", Array.from(normalizedSet));

  const userIds = new Set<string>((profiles ?? []).map((p) => String(p.id)));

  // 2. Pastikan auth.users juga dicek jika profile sempat tidak tersinkron
  let page = 1;
  while (true) {
    const { data: usersPage, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error || !usersPage?.users?.length) break;
    for (const u of usersPage.users) {
      if (u.email && targetEmails.has(u.email.toLowerCase())) {
        userIds.add(u.id);
      }
    }
    if (usersPage.users.length < 200) break;
    page += 1;
  }

  for (const userId of userIds) {
    await admin.from("user_answers").delete().eq("user_id", userId);
    await admin.from("exam_sessions").delete().eq("user_id", userId);
    await admin.from("profiles").delete().eq("id", userId);
    const { error: delErr } = await admin.auth.admin.deleteUser(userId);
    if (delErr) {
      console.warn(`[cleanup] Gagal hapus auth user ${userId}:`, delErr.message);
    }
  }
}

if (require.main === module) {
  cleanupTestUsers()
    .then(() => {
      console.log("[cleanup] Data akun uji berhasil dibersihkan.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("[cleanup] Error:", err);
      process.exit(1);
    });
}
