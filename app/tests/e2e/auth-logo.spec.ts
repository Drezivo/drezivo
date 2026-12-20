import { expect, test } from "@playwright/test";

test("renders the sign-in logo when image optimization is unavailable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/_next/image?**", async (route) => {
    const imageUrl = new URL(route.request().url());
    if (imageUrl.searchParams.get("url") === "/brand/drezivo-mark.png") {
      await route.abort();
      return;
    }
    await route.continue();
  });

  await page.goto("/sign-in");
  const logo = page.locator('img[src*="drezivo-mark.png"]');
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});