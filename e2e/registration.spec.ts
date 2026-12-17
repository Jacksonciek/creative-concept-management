import { expect, test } from "@playwright/test";

// Booth registration on the featured event (owner point 11). English is the default; these use the Indonesian pages.
const EVENT = "/id/events/centre-point-education-expo-2027";

test("booth form validates before submitting", async ({ page }) => {
  await page.goto(`${EVENT}#booking`);
  await page.getByRole("button", { name: "Kirim & lanjut ke WhatsApp" }).click();
  await expect(page.getByText("Wajib diisi.").first()).toBeVisible();
  await expect(page.getByText("Centang persetujuan untuk melanjutkan.")).toBeVisible();
});

test("choosing an available booth fills in its code; sold booths cannot be chosen", async ({ page }) => {
  await page.goto(`${EVENT}#booking`);
  const available = page.getByRole("button", { name: /, Tersedia/ }).first();
  const code = ((await available.getAttribute("aria-label")) ?? "").split(",")[0];
  await available.click();
  await expect(page.getByLabel("Kode booth")).toHaveValue(code);

  await page.getByRole("button", { name: /, Terjual/ }).first().click();
  await expect(page.getByText("Booth ini sudah terjual.")).toBeVisible();
  await expect(page.getByLabel("Kode booth")).toHaveValue("");
});
