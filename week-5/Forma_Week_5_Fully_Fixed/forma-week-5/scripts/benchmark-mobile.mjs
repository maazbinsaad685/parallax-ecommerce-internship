import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import { withProductionServer } from './benchmark-server.mjs';

const viewports = [
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1440, 900],
];
const baseline = [78, 154, 140, 11, 44];
const audit = JSON.parse(await readFile('reports/3d-model-audit.json', 'utf8'));
const heaviest = [...audit.models]
  .sort((a, b) => b.bytes - a.bytes)
  .slice(0, 3)
  .map(({ id }) => id);

function installMeasurements() {
  window.formaFrames = [];
  window.addEventListener('forma:viewer-frame', ({ detail }) =>
    window.formaFrames.push(detail.time),
  );
  const shifts = [];
  const observer = new PerformanceObserver((list) => shifts.push(...list.getEntries()));
  observer.observe({ type: 'layout-shift', buffered: true });
  window.formaMetrics = () => {
    shifts.push(...observer.takeRecords());
    let peak = 0,
      total = 0,
      first = null,
      last = null;
    for (const shift of shifts) {
      if (shift.hadRecentInput) continue;
      if (
        last === null ||
        shift.startTime - last > 1000 ||
        shift.startTime - first > 5000
      ) {
        first = shift.startTime;
        total = 0;
      }
      last = shift.startTime;
      total += shift.value;
      peak = Math.max(peak, total);
    }
    return {
      cls: peak,
      shifts: shifts.map(({ startTime, value, hadRecentInput }) => ({
        startTime,
        value,
        hadRecentInput,
      })),
      heapBytes: performance.memory?.usedJSHeapSize ?? null,
    };
  };
}

function frameStats(frames) {
  const intervals = frames
    .slice(1)
    .map((time, i) => time - frames[i])
    .filter((interval) => interval > 0);
  if (!intervals.length) return null;
  const elapsedMs = intervals.reduce((a, b) => a + b, 0);
  const mean = elapsedMs / intervals.length;
  const sorted = [...intervals].sort((a, b) => a - b);
  return {
    frames: frames.length,
    elapsedMs,
    averageFps: 1000 / mean,
    minimumFps: 1000 / sorted.at(-1),
    p95FrameMs: sorted[Math.floor((sorted.length - 1) * 0.95)],
    frameTimeStdDevMs: Math.sqrt(
      intervals.reduce((sum, n) => sum + (n - mean) ** 2, 0) / intervals.length,
    ),
    intervalsAbove25ms: intervals.filter((n) => n > 25).length,
  };
}

await mkdir('reports/viewer-screenshots', { recursive: true });
const report = {
  date: new Date().toISOString(),
  os: os.platform() + ' ' + os.release(),
  cpu: os.cpus()[0]?.model,
  node: process.version,
  environment: 'Headless desktop Chromium with mobile viewport and touch emulation',
  physicalDeviceResults: [],
  heaviestByBytes: heaviest,
  scenarios: [],
};
try {
  await withProductionServer(async (url) => {
    const browser = await chromium.launch({
      channel: 'chrome',
      args: ['--enable-precise-memory-info', '--enable-unsafe-swiftshader'],
    });
    report.browser = browser.version();
    try {
      for (const [index, [width, height]] of viewports.entries()) {
        const mobile = width < 1000;
        const ids = [...new Set([baseline[index], ...(index === 0 ? heaviest : [])])];
        for (const id of ids) {
          const product = audit.models.find((item) => item.id === id);
          const context = await browser.newContext({
            viewport: { width, height },
            isMobile: mobile,
            hasTouch: mobile,
            deviceScaleFactor: mobile ? 2 : 1,
          });
          await context.addInitScript(installMeasurements);
          const page = await context.newPage();
          const requests = [];
          page.on('request', (request) => {
            if (new URL(request.url()).pathname.startsWith('/models/'))
              requests.push(new URL(request.url()).pathname);
          });
          const record = {
            width,
            height,
            productId: id,
            product: product.title,
            phases: {},
            status: 'running',
          };
          report.scenarios.push(record);
          const sample = async (name) => {
            record.phases[name] = await page.evaluate(() => window.formaMetrics());
          };
          try {
            await page.goto(url + '/products/' + id + '?measureViewer=1');
            await sample('navigation');
            const image = page.locator('.detail-image img');
            await image.evaluate((element) => element.decode());
            await sample('imageLoaded');
            const thumbnails = page.locator('.gallery-thumbnails button');
            if ((await thumbnails.count()) > 1) {
              await thumbnails.nth(1).click();
              await image.evaluate((element) => element.decode());
            }
            record.gallery = frameStats(
              await page.evaluate(async () => {
                const frames = [];
                const buttons = [
                  ...document.querySelectorAll('.gallery-thumbnails button'),
                ];
                const start = performance.now();
                let next = start;
                let index = 0;
                await new Promise((done) => {
                  function frame(time) {
                    frames.push(time);
                    if (time >= next && buttons.length > 1) {
                      buttons[index++ % buttons.length].click();
                      next = time + 500;
                    }
                    if (time - start >= 10000) done();
                    else requestAnimationFrame(frame);
                  }
                  requestAnimationFrame(frame);
                });
                return frames;
              }),
            );
            await sample('galleryInteraction');
            assert.deepEqual(requests, []);
            if (id === baseline[index])
              await page.locator('.detail-image').screenshot({
                path: 'reports/viewer-screenshots/' + width + '-' + id + '-gallery.png',
              });
            const size = await image.boundingBox();
            const started = await page.evaluate(() => performance.now());
            await page.getByRole('button', { name: '3D View', exact: true }).click();
            await page.locator('[data-model-ready=true]').waitFor({ timeout: 15000 });
            record.firstViewerFrameMs = await page.evaluate(
              (start) => window.formaFrames[0] - start,
              started,
            );
            assert.deepEqual(requests, [product.path]);
            const stage = page.locator('.model-stage');
            const stageSize = await stage.boundingBox();
            assert.ok(Math.abs(size.height - stageSize.height) < 2);
            await sample('viewerLoaded');
            if (id === baseline[index])
              await stage.screenshot({
                path: 'reports/viewer-screenshots/' + width + '-' + id + '.png',
              });
            await stage.focus();
            for (const scenario of ['rotation', 'zoom']) {
              await page.evaluate(() => {
                window.formaFrames = [];
              });
              await stage.evaluate(async (element, mode) => {
                const start = performance.now();
                await new Promise((done) => {
                  let frame = 0;
                  function tick(time) {
                    if (time - start >= 10000) {
                      done();
                      return;
                    }
                    const key =
                      mode === 'rotation'
                        ? 'ArrowRight'
                        : Math.floor(frame++ / 2) % 2
                          ? '-'
                          : '+';
                    element.dispatchEvent(
                      new KeyboardEvent('keydown', {
                        key,
                        bubbles: true,
                        cancelable: true,
                      }),
                    );
                    requestAnimationFrame(tick);
                  }
                  requestAnimationFrame(tick);
                });
              }, scenario);
              record[scenario] = frameStats(
                await page.evaluate(() => window.formaFrames),
              );
              assert.ok(record[scenario]?.frames > 1);
            }
            await page.getByRole('button', { name: 'Images', exact: true }).click();
            await page.locator('.model-stage').waitFor({ state: 'detached' });
            await page.evaluate(
              () =>
                new Promise((done) =>
                  requestAnimationFrame(() => requestAnimationFrame(done)),
                ),
            );
            await sample('viewerDisposed');
            // Client-side navigation keeps heap samples in the same document.
            for (const next of [78, 154, 140].filter((other) => other !== id)) {
              await page.getByRole('link', { name: 'Back to collection' }).click();
              await page.locator(`a[href="/products/${next}"]`).first().click();
              await page.getByRole('button', { name: '3D View', exact: true }).click();
              await page.locator('[data-model-ready=true]').waitFor({ timeout: 15000 });
            }
            await sample('afterSeveralProducts');
            await page.getByRole('link', { name: 'Back to collection' }).click();
            await page.locator('.model-stage').waitFor({ state: 'detached' });
            await sample('returnedToCatalog');
            record.status = record.phases.viewerDisposed.cls <= 0.1 ? 'pass' : 'fail';
          } catch (error) {
            record.status = 'error';
            record.error = error.message;
          } finally {
            await context.close();
            console.log(width, id, record.status, record.error ?? '');
          }
        }
      }
    } finally {
      await browser.close();
    }
  });
} finally {
  await writeFile(
    'reports/mobile-performance.json',
    JSON.stringify(report, null, 2) + '\n',
  );
}
if (report.scenarios.some(({ status }) => status !== 'pass')) process.exitCode = 1;
