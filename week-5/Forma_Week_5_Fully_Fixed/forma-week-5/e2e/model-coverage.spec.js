import { expect, test } from '@playwright/test';
import products from '../src/data/products.json' with { type: 'json' };
import registry from '../src/data/productModels.json' with { type: 'json' };

test('every product requests and renders its own local 3D model', async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== '375',
    'One Chromium context covers the complete registry',
  );
  test.setTimeout(180000);
  for (const product of products) {
    await page.goto('/products/' + product.id);
    const toggle = page.getByRole('button', { name: '3D View', exact: true });
    await expect(toggle).toBeVisible();
    const response = page.waitForResponse(
      (response) => new URL(response.url()).pathname === registry[product.id].path,
    );
    await toggle.click();
    expect((await response).ok()).toBe(true);
    await expect(page.locator('[data-model-ready=true]')).toHaveAttribute(
      'data-model-id',
      String(product.id),
    );
    await page.getByRole('button', { name: 'Images', exact: true }).click();
    await expect(page.locator('.model-stage')).toHaveCount(0);
  }
});
