import { test, expect } from '@playwright/test';

test('two tabs update stock and reconnect without losing shipping fields', async ({
  page,
  context,
}) => {
  const second = await context.newPage();
  await Promise.all([page.goto('/products/11'), second.goto('/products/11')]);
  await expect(page.getByText('Live stock: Connected', { exact: true })).toBeVisible();
  await expect(second.getByText('Live stock: Connected', { exact: true })).toBeVisible();
  await page.getByText('Inventory test tools (development)', { exact: true }).click();
  await page.getByLabel('Product ID', { exact: true }).fill('11');
  await page.getByLabel('Stock', { exact: true }).fill('12');
  await page.getByRole('button', { name: 'Set shared stock', exact: true }).click();
  await expect(page.locator('.stock-copy')).toContainText('12 available');
  await expect(second.locator('.stock-copy')).toContainText('12 available');
  await page.getByRole('button', { name: 'Add to Cart', exact: true }).click();
  await expect(page.getByText('Saving bag changes…')).toHaveCount(0);
  await page.goto('/checkout');
  await page.getByRole('button', { name: 'Continue to shipping' }).click();
  await page.getByLabel('Full name', { exact: true }).fill('Test Customer');
  await page.getByText('Inventory test tools (development)', { exact: true }).click();
  await page.getByRole('button', { name: 'Disconnect socket', exact: true }).click();
  await expect(page.getByText('Live stock: Reconnecting', { exact: true })).toBeVisible();
  await expect(page.getByText('Live stock: Connected', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue(
    'Test Customer',
  );
  for (const tab of [page, second]) {
    expect(
      await tab.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await second.close();
});
