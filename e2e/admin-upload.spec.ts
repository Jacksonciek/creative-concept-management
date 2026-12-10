import { expect, test } from "@playwright/test";

// Admin upload happy path (CLAUDE.md 10.7). Needs a staff user in the local Supabase:
// create one in Studio (Auth + a `profiles` row), then set E2E_STAFF_EMAIL / E2E_STAFF_PASSWORD.
const email = process.env.E2E_STAFF_EMAIL;
const password = process.env.E2E_STAFF_PASSWORD;

// 1x1 PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("admin", () => {
  test.skip(!email || !password, "E2E_STAFF_EMAIL / E2E_STAFF_PASSWORD not set");

  test("redirects signed-out visitors to the login page", async ({ browser }) => {
    const page = await (await browser.newContext()).newPage();
    await page.goto("/admin/events/new");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("staff can upload a photo to an event", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Kata sandi").fill(password!);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page.getByRole("heading", { name: "Daftar acara" })).toBeVisible();

    await page.getByRole("link", { name: "Media" }).first().click();
    await expect(page.getByRole("heading", { name: "Media acara" })).toBeVisible();
    const before = await page.getByRole("button", { name: "Hapus" }).count();

    await page.getByLabel("Unggah foto atau video").setInputFiles({ name: "tes.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByRole("button", { name: "Hapus" })).toHaveCount(before + 1, { timeout: 30_000 });
    await expect(page.getByText(/Menunggu diproses|Sedang diproses|Siap/).last()).toBeVisible();
  });
});
