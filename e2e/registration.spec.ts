import { expect, test } from "@playwright/test";

// CLAUDE.md 6.5 / 10.7. Default locale (id) has no URL prefix.

test("visitor form validates before submitting", async ({ page }) => {
  await page.goto("/register/visitor");
  await page.getByRole("button", { name: "Kirim" }).click();
  await expect(page.getByText("Wajib diisi.").first()).toBeVisible();
  await expect(page.getByText("Persetujuan wajib dicentang.")).toBeVisible();
});

test("visitor registration is stored and offers a plain WhatsApp chat", async ({ page }) => {
  await page.goto("/register/visitor");
  await page.getByLabel("Nama lengkap").fill("Tes Playwright");
  await page.getByLabel("Nomor WhatsApp").fill("0812 3456 7890");
  await page.getByRole("checkbox", { name: /Saya setuju/ }).check();
  // Turnstile test keys pass automatically; wait for the widget to hand over a token.
  await page.waitForFunction(() => !!document.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')?.value);
  await page.getByRole("button", { name: "Kirim" }).click();

  await expect(page.getByRole("heading", { name: "Terima kasih!" })).toBeVisible();
  const wa = page.getByRole("link", { name: "Lanjut chat di WhatsApp" });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+$/); // no prefilled text
});
