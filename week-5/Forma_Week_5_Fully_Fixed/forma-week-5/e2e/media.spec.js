import { test, expect } from '@playwright/test';

test('gallery switching and WebGL fallback preserve purchase controls', async ({
  page,
}) => {
  await page.goto('/products/140?noWebGL=1');
  await expect(
    page.getByRole('heading', { name: 'Basketball', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '3D View', exact: true }).click();
  await expect(page.getByText('3D is unavailable on this device.')).toBeVisible();
  await expect(page.getByAltText('Basketball, view 1')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add to Cart', exact: true }),
  ).toBeEnabled();
  await page.getByRole('button', { name: 'Images', exact: true }).click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);
});
test('loads WebGL only on demand and supports reset and keyboard zoom', async ({
  page,
}) => {
  const mediaRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('.gltf')) mediaRequests.push(request.url());
  });
  await page.goto('/products/140');
  await expect(page.getByRole('button', { name: '3D View', exact: true })).toBeVisible();
  expect(mediaRequests).toHaveLength(0);
  await page.getByRole('button', { name: '3D View', exact: true }).click();
  const stage = page.getByRole('group', { name: 'Interactive 3D view of Basketball' });
  await expect(stage.locator('canvas')).toBeVisible();
  await expect(page.locator('[data-model-ready=true]')).toBeVisible();
  expect(mediaRequests).toHaveLength(1);
  await stage.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('+');
  await page.getByRole('button', { name: 'Reset view', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Add to Cart', exact: true }),
  ).toBeEnabled();
});

test('recovers from actual context loss and failed model loading', async ({ page }) => {
  await page.goto('/products/140');
  await page.getByRole('button', { name: '3D View', exact: true }).click();
  const canvas = page.locator('.model-stage canvas');
  await expect(canvas).toBeVisible();
  await expect(page.locator('[data-model-ready=true]')).toBeVisible();
  await canvas.evaluate((element) =>
    element.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
  );
  await expect(page.getByText('3D rendering stopped.', { exact: false })).toBeVisible();
  await expect(page.getByAltText('Basketball, view 1')).toBeVisible();
  await page.goto('/products/140?modelError=1');
  await page.getByRole('button', { name: '3D View', exact: true }).click();
  await expect(page.getByText('3D could not load.', { exact: false })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add to Cart', exact: true }),
  ).toBeEnabled();
});

test('touch rotation changes the rendered view and switching preserves quantity', async ({
  page,
  context,
}) => {
  await page.goto('/products/140');
  await page.getByRole('button', { name: 'Increase Quantity', exact: true }).click();
  await page.getByRole('button', { name: '3D View', exact: true }).click();
  const stage = page.locator('.model-stage');
  await expect(stage.locator('canvas')).toBeVisible();
  await expect(page.locator('[data-model-ready=true]')).toBeVisible();
  await stage.scrollIntoViewIfNeeded();
  const before = await stage.screenshot();
  const bounds = await stage.boundingBox();
  const session = await context.newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', {
    enabled: true,
    maxTouchPoints: 2,
  });
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, id: 1 }],
  });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + 70, y: y + 30, id: 1 }],
  });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(150);
  expect((await stage.screenshot()).equals(before)).toBe(false);
  await session.detach();
  await page.getByRole('button', { name: 'Images', exact: true }).click();
  await expect(
    page.getByRole('group', { name: 'Quantity', exact: true }).locator('output'),
  ).toHaveText('2');
  await page.getByRole('button', { name: 'Add to Cart', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Shopping bag, 2 items' })).toBeVisible();
  await expect(page.locator('.cart-sync')).toHaveCount(0);
});
