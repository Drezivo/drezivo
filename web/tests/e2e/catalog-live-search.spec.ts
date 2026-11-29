import { expect, test } from '@playwright/test';

const slug = process.env.STOREFRONT_E2E_SLUG;

test('filters and restores the visible catalogue without pressing Enter', async ({ page }) => {
  test.skip(!slug, 'Set STOREFRONT_E2E_SLUG to a local store with published clothing.');

  await page.goto(`/s/${encodeURIComponent(slug!)}/catalog`);
  const products = page.locator('main a[href*="/items/"]');
  await expect(products.first()).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Search the collection' });
  await search.fill('unlikely-search-xyz-9437');
  await expect(page).toHaveURL(/search=unlikely-search-xyz-9437/);
  await expect(page.getByText('Nothing matches those filters.')).toBeVisible();
  await expect(products).toHaveCount(0);

  await search.clear();
  await expect(page).not.toHaveURL(/search=/);
  await expect(products.first()).toBeVisible();
});
