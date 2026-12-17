import { expect, test } from '@playwright/test';

test('orbit, pinch, zoom, reset and gallery switching retain purchase choices', async ({
  page,
  context,
}, info) => {
  test.skip(info.project.name !== '375', 'Chromium input verification runs once');
  await page.addInitScript(() => {
    window.lastViewerPosition = null;
    window.addEventListener('forma:viewer-frame', ({ detail }) => {
      window.lastViewerPosition = detail.position;
    });
  });
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/models/83.glb', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/products/83?measureViewer=1');
  const size = page.getByLabel('size', { exact: true });
  await size.selectOption('M');
  await page.getByRole('button', { name: 'Increase Quantity' }).click();
  const frame = page.getByRole('button', { name: 'Zoom product image' });
  await frame.press('Enter');
  await expect(frame).toHaveAttribute('aria-pressed', 'true');
  const imageHeight = (await frame.boundingBox()).height;
  await page.getByRole('button', { name: '3D View', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Loading model' }),
  ).toBeVisible();
  const stage = page.locator('.model-stage');
  expect((await stage.boundingBox()).height).toBeCloseTo(imageHeight, 0);
  release();
  await expect(stage).toHaveAttribute('data-model-ready', 'true');
  await stage.scrollIntoViewIfNeeded();
  const position = () => page.evaluate(() => window.lastViewerPosition);
  const original = await position();
  const bounds = await stage.boundingBox();
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 55, y + 15, { steps: 4 });
  await page.mouse.up();
  await expect.poll(position).not.toEqual(original);
  await page.getByRole('button', { name: 'Reset view' }).click();
  await expect
    .poll(async () => (await position()).map((value) => Number(value.toFixed(4))))
    .toEqual(original.map((value) => Number(value.toFixed(4))));
  const distance = async () => Math.hypot(...(await position()));
  const start = await distance();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', {
    enabled: true,
    maxTouchPoints: 2,
  });
  for (const [type, span] of [
    ['touchStart', 20],
    ['touchMove', 35],
    ['touchMove', 60],
    ['touchEnd', 0],
  ]) {
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: span
        ? [
            { x: x - span, y, id: 1 },
            { x: x + span, y, id: 2 },
          ]
        : [],
    });
  }
  await expect.poll(distance).toBeLessThan(start);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await cdp.detach();
  const pinched = await distance();
  await page.getByRole('button', { name: 'Zoom out' }).click();
  await expect.poll(distance).toBeGreaterThan(pinched);
  await size.selectOption('L');
  await page.getByRole('button', { name: 'Images', exact: true }).click();
  await expect(frame).toHaveAttribute('aria-pressed', 'true');
  await expect(size).toHaveValue('L');
  await expect(
    page.getByRole('group', { name: 'Quantity', exact: true }).locator('output'),
  ).toHaveText('2');
  await expect(stage).toHaveCount(0);
});
