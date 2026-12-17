import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { mkdir, writeFile } from 'node:fs/promises';
import { withProductionServer } from './benchmark-server.mjs';

const directory = 'reports/lighthouse-results';
const port = 9322;
const ids = [78, 154, 140, 11];
await mkdir(directory, { recursive: true });
const results = [];
await withProductionServer(async (url) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [`--remote-debugging-port=${port}`],
  });
  try {
    for (const id of ids) {
      const { lhr } = await lighthouse(url + '/products/' + id, {
        port,
        output: 'json',
        logLevel: 'error',
      });
      const scores = Object.fromEntries(
        Object.entries(lhr.categories).map(([name, value]) => [name, 100 * value.score]),
      );
      const metrics = Object.fromEntries(
        [
          'first-contentful-paint',
          'largest-contentful-paint',
          'total-blocking-time',
          'cumulative-layout-shift',
          'speed-index',
        ].map((id) => [id, lhr.audits[id]?.numericValue ?? null]),
      );
      const pass =
        !lhr.runtimeError &&
        Object.values(metrics).every(Number.isFinite) &&
        scores.performance >= 90 &&
        scores.accessibility >= 95 &&
        scores['best-practices'] >= 95 &&
        scores.seo >= 90 &&
        metrics['largest-contentful-paint'] <= 2500 &&
        metrics['total-blocking-time'] <= 200 &&
        metrics['cumulative-layout-shift'] <= 0.1;
      results.push({
        id,
        browser: browser.version(),
        fetchTime: lhr.fetchTime,
        scores,
        metrics,
        pass,
        runtimeError: lhr.runtimeError ?? null,
      });
      await writeFile(
        `${directory}/product-${id}.json`,
        JSON.stringify(lhr, null, 2) + '\n',
      );
      console.log(results.at(-1));
    }
  } finally {
    await browser.close();
  }
});
await writeFile(directory + '/summary.json', JSON.stringify(results, null, 2) + '\n');
if (results.some(({ pass }) => !pass)) process.exitCode = 1;
