import { expect, test, type Page } from "@playwright/test";
import { cleanupTestUsers } from "./cleanup";

function parseClockToSeconds(clockText: string): number {
  const match = clockText.trim().match(/(\d{2}):(\d{2}):(\d{2})/);
  if (!match) {
    throw new Error(`Format timer tidak dikenali: "${clockText}"`);
  }
  return (
    Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
  );
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow terdeteksi di ${contextLabel}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`
  ).toBeLessThanOrEqual(metrics.clientWidth);
}

test.describe("Alur End-to-End Nipify (Desktop & Mobile)", () => {
  test("Alur lengkap: Auth -> Mode Belajar -> Simulasi CAT -> Pembahasan -> Dashboard", async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === "mobile";
    const username = isMobile ? "qa_test_user_mob" : "qa_test_user";

    await cleanupTestUsers([username]);

    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    // =========================================================================
    // 1. ALUR AUTENTIKASI
    // =========================================================================
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login(\?|$)/);

    await page.goto("/register");
    if (isMobile) await assertNoHorizontalOverflow(page, "/register");

    await page.locator("#username").fill(username);
    await page.locator("#password").fill("TestPass123!");
    await page.locator("#confirmPassword").fill("TestPass123!");
    await page.getByRole("button", { name: /Daftar Akun/i }).click();

    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 25_000 });
    await expect(page.getByText(`Halo, ${username}!`)).toBeVisible();
    await expect(
      page.getByText(/Belum Ada Riwayat Simulasi Selesai/i)
    ).toBeVisible();

    if (isMobile) await assertNoHorizontalOverflow(page, "/dashboard (empty)");

    // =========================================================================
    // 2. ALUR MODE BELAJAR (/belajar)
    // =========================================================================
    await page.goto("/belajar");
    await expect(
      page.getByText(/Pilih Materi Latihan SKD/i)
    ).toBeVisible();
    if (isMobile) await assertNoHorizontalOverflow(page, "/belajar");

    // Pilih kartu sub-materi pertama yang memiliki >= 2 soal
    const selectedStudyHref = await page.evaluate(() => {
      const links = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('a[href^="/belajar/sesi"]')
      );
      for (const link of links) {
        if (!link.href.includes("materi=")) continue;
        const card = link.closest('[data-slot="card"]');
        const text = card?.textContent ?? "";
        const match = text.match(/(\d+)\s+Soal/i);
        if (match && Number(match[1]) >= 2) {
          return link.getAttribute("href");
        }
      }
      return null;
    });

    if (selectedStudyHref) {
      await page.locator(`a[href="${selectedStudyHref}"]`).first().click();
    } else {
      await page.getByRole("link", { name: /Latih Semua TWK/i }).click();
    }

    await expect(page).toHaveURL(/\/belajar\/sesi\?/);
    await expect(page.getByText(/Soal 1 dari/i)).toBeVisible();
    if (isMobile) await assertNoHorizontalOverflow(page, "/belajar/sesi");

    // Jawab soal 1 & Cek Jawaban
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: /Cek Jawaban/i }).click();
    await expect(page.getByText("Pembahasan", { exact: true })).toBeVisible();
    await expect(
      page.locator('[role="radio"].border-success, [role="radio"].border-destructive').first()
    ).toBeVisible();

    // Lanjut ke soal 2, jawab & Cek Jawaban
    await page.getByRole("button", { name: /Soal Berikutnya/i }).click();
    await expect(page.getByText(/Soal 2 dari/i)).toBeVisible();
    await page.getByRole("radio").nth(1).click();
    await page.getByRole("button", { name: /Cek Jawaban/i }).click();
    await expect(page.getByText("Pembahasan", { exact: true })).toBeVisible();

    // =========================================================================
    // 3. ALUR SIMULASI CAT (/simulasi)
    // =========================================================================
    await page.goto("/simulasi");
    await expect(page.getByText(/Simulasi CAT SKD CPNS/i)).toBeVisible();
    await expect(page.getByText(/Siap \(110 soal\)/i)).toBeVisible();
    if (isMobile) await assertNoHorizontalOverflow(page, "/simulasi");

    await page.getByRole("button", { name: /Mulai Simulasi CAT/i }).click();
    await expect(page).toHaveURL(/\/simulasi\/[0-9a-f-]+$/i, {
      timeout: 25_000,
    });

    await expect(page.getByText(/Soal No\. 1 \/ 110/i)).toBeVisible();
    if (isMobile) await assertNoHorizontalOverflow(page, "/simulasi/[id]");

    // Pastikan timer berjalan
    const timerLocator = page.getByRole("timer");
    const initialSeconds = parseClockToSeconds(
      (await timerLocator.textContent()) ?? ""
    );
    await page.waitForTimeout(2200);
    const afterTickSeconds = parseClockToSeconds(
      (await timerLocator.textContent()) ?? ""
    );
    expect(afterTickSeconds).toBeLessThan(initialSeconds);

    // Jawab soal 1 dan tunggu auto-save selesai
    const save1 = page.waitForResponse(
      (res) =>
        res.url().includes("/api/simulasi/") &&
        res.url().endsWith("/answer") &&
        res.request().method() === "POST"
    );
    await page.getByRole("radio").first().click();
    expect((await save1).status()).toBe(200);

    // Pindah ke soal 2
    await page
      .getByRole("button", { name: /^(Simpan & Lanjutkan|Lanjut)$/i })
      .click();
    await expect(page.getByText(/Soal No\. 2 \/ 110/i)).toBeVisible();

    // Jawab soal 2 & tandai ragu-ragu
    const save2 = page.waitForResponse(
      (res) =>
        res.url().includes("/api/simulasi/") &&
        res.url().endsWith("/answer") &&
        res.request().method() === "POST"
    );
    await page.getByRole("radio").nth(1).click();
    expect((await save2).status()).toBe(200);

    const saveFlag2 = page.waitForResponse(
      (res) =>
        res.url().includes("/api/simulasi/") &&
        res.url().endsWith("/answer") &&
        res.request().method() === "POST"
    );
    await page.getByRole("button", { name: /Ragu-ragu/i }).click();
    expect((await saveFlag2).status()).toBe(200);
    await expect(
      page.getByRole("button", { name: "Ditandai Ragu", exact: true })
    ).toBeVisible();

    // Pindah ke soal 3 dan jawab
    await page
      .getByRole("button", { name: /^(Simpan & Lanjutkan|Lanjut)$/i })
      .click();
    await expect(page.getByText(/Soal No\. 3 \/ 110/i)).toBeVisible();

    const save3 = page.waitForResponse(
      (res) =>
        res.url().includes("/api/simulasi/") &&
        res.url().endsWith("/answer") &&
        res.request().method() === "POST"
    );
    await page.getByRole("radio").nth(2).click();
    expect((await save3).status()).toBe(200);

    // Reload halaman untuk menguji persistensi auto-save dan timer
    await page.reload({ waitUntil: "networkidle" });

    // Timer tidak boleh reset ke 100 menit (6000 detik)
    const afterReloadSeconds = parseClockToSeconds(
      (await timerLocator.textContent()) ?? ""
    );
    expect(afterReloadSeconds).toBeLessThan(6000);

    // Karena soal 1-3 sudah terjawab, sistem membuka soal pertama yang belum dijawab (Soal No. 4)
    await expect(page.getByText(/Soal No\. 4 \/ 110/i)).toBeVisible();

    if (isMobile) {
      // Uji buka-tutup Sheet/Drawer navigasi nomor soal di viewport Mobile
      const openDrawerBtn = page
        .locator("header button")
        .filter({ hasText: "3/110" });
      await expect(openDrawerBtn).toBeVisible();
      await openDrawerBtn.click();

      const sheetHeading = page.getByRole("heading", {
        name: "Navigasi Nomor Soal",
      });
      await expect(sheetHeading).toBeVisible();

      // Tutup drawer dengan tombol Close
      await page.locator('[data-slot="sheet-close"]').click();
      await expect(sheetHeading).toBeHidden();

      // Buka lagi dan pilih soal nomor 2 untuk verifikasi flag ragu-ragu & jawaban tersimpan
      await openDrawerBtn.click();
      await expect(sheetHeading).toBeVisible();
      await page
        .locator('[data-slot="sheet-content"] button[aria-label*="Soal nomor 2,"]')
        .click();
      await expect(sheetHeading).toBeHidden();
    } else {
      await page
        .locator('aside button[aria-label*="Soal nomor 2,"]')
        .click();
    }

    await expect(page.getByText(/Soal No\. 2 \/ 110/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Ditandai Ragu", exact: true })
    ).toBeVisible();
    await expect(page.getByRole("radio").nth(1)).toHaveAttribute(
      "aria-checked",
      "true"
    );

    // Klik "Selesai Ujian" & konfirmasi di Dialog
    await page
      .locator("header button")
      .filter({ hasText: /Selesai/i })
      .click();
    await expect(
      page.getByRole("heading", { name: /Akhiri Simulasi CAT SKD\?/i })
    ).toBeVisible();
    await expect(
      page.locator('[data-slot="dialog-content"]').getByText("Sudah Dijawab")
    ).toBeVisible();

    await page
      .getByRole("button", { name: /Ya, Selesai & Hitung Nilai/i })
      .click();

    await expect(page).toHaveURL(/\/simulasi\/[0-9a-f-]+\/hasil$/i, {
      timeout: 25_000,
    });
    await expect(
      page.getByText(/TIDAK LULUS PASSING GRADE/i)
    ).toBeVisible();
    if (isMobile) await assertNoHorizontalOverflow(page, "/simulasi/[id]/hasil");

    // Buka /pembahasan & uji filter tab (TWK, TIU, TKP, Salah / Skor < 5)
    await page.locator("a", { hasText: /Review Pembahasan/i }).click();
    await expect(page).toHaveURL(/\/simulasi\/[0-9a-f-]+\/pembahasan$/i);
    await expect(
      page.getByText(/Review Pembahasan Soal/i)
    ).toBeVisible();
    if (isMobile)
      await assertNoHorizontalOverflow(page, "/simulasi/[id]/pembahasan");

    await page.getByRole("tab", { name: /^TWK \(30\)$/i }).click();
    await expect(page.getByText(/dari 30 soal/i)).toBeVisible();

    await page.getByRole("tab", { name: /^TIU \(35\)$/i }).click();
    await expect(page.getByText(/dari 35 soal/i)).toBeVisible();

    await page.getByRole("tab", { name: /^TKP \(45\)$/i }).click();
    await expect(page.getByText(/dari 45 soal/i)).toBeVisible();

    await page.getByRole("tab", { name: /Salah \/ Skor < 5/i }).click();
    await expect(
      page.getByText(/dari (10[789]|110) soal/i)
    ).toBeVisible();

    // =========================================================================
    // 4. ALUR DASHBOARD PROGRESS (/dashboard)
    // =========================================================================
    await page.goto("/dashboard");
    await expect(page.getByText("Total Simulasi Selesai")).toBeVisible();
    await expect(page.getByText("Skor Tertinggi")).toBeVisible();
    await expect(page.getByText("Kelulusan Passing Grade")).toBeVisible();
    await expect(page.getByText("Rata-rata Skor")).toBeVisible();

    await expect(page.getByText("Grafik Perkembangan Skor")).toBeVisible();
    await expect(
      page.locator(".recharts-responsive-container svg").first()
    ).toBeVisible();

    await expect(
      page.getByText("Analisis Sub-Materi Terlemah")
    ).toBeVisible();
    const trainBtn = page
      .locator("a", { hasText: /Latih Materi Ini/i })
      .first();
    await expect(trainBtn).toBeVisible();

    if (isMobile) await assertNoHorizontalOverflow(page, "/dashboard (filled)");

    const expectedHref = await trainBtn.getAttribute("href");
    expect(expectedHref).toMatch(/^\/belajar\/sesi\?subtest=/);
    await trainBtn.click();

    await expect(page).toHaveURL(/\/belajar\/sesi\?subtest=/);
    await expect(page.getByText(/Soal 1 dari/i)).toBeVisible();
    if (isMobile)
      await assertNoHorizontalOverflow(page, "/belajar/sesi (from dashboard)");

    // Pastikan tidak ada console error maupun uncaught page error
    expect(consoleErrors, `Console errors: ${consoleErrors.join(" | ")}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join(" | ")}`).toEqual([]);
  });
});
