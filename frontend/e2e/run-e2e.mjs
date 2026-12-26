import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/home/zoro/Roger/Projects/All-Stack/Urban/civicos/frontend/node_modules/playwright/index.mjs';

const BASE_URL = process.env.E2E_WEB_URL || 'http://127.0.0.1:13105';
const OUT_DIR = path.resolve(process.cwd(), '../test-results');
fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/home/zoro/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-gpu'],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const consoleErrors = [];
const pageErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});
page.on('pageerror', (e) => pageErrors.push(e.message));

try {
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'FloodGuard · Urban Flood Early Warning' }).waitFor();
  await page.getByRole('region', { name: 'Monitored Flood Zones' }).getByText('Lower Creek Basin').waitFor();

  // 1. Run What-If Terrain Risk Simulator
  await page.locator('#sim-zone').fill('E2E Coastal Surge');
  await page.locator('#sim-rain').fill('95');
  await page.locator('#sim-drain').fill('92');
  await page.locator('#sim-elev').fill('1.8');
  await page.locator('#sim-imp').fill('0.92');
  await page.getByRole('button', { name: 'Run Forecast' }).click();
  await page.getByTestId('forecast-result').waitFor();
  const forecastText = await page.getByTestId('forecast-result').textContent();
  assert.match(forecastText || '', /HIGH|CRITICAL/);

  // 2. Ingest rainfall reading -> triggers incident & sensor log
  const station = `RG-E2E-${Date.now().toString().slice(-4)}`;
  await page.locator('#ingest-zone').selectOption('zone-basin-a');
  await page.locator('#ingest-station').fill(station);
  await page.locator('#ingest-rain').fill('92');
  await page.locator('#ingest-drain').fill('94');
  await page.getByRole('button', { name: 'Ingest & Run XGBoost Forecast' }).click();
  await page.locator('[role="status"]', { hasText: 'Risk:' }).waitFor();

  // Reload to prove Postgres persistence of sensor + incident
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator(`text=${station}`).waitFor();

  // 3. Dispatch custom crew & resolve incident
  await page.locator('#dispatch-crew-name').fill('Storm Pump Crew 7');
  const openBtn = page.getByRole('button', { name: 'Dispatch Crew' }).first();
  await openBtn.click();
  await page.locator('[role="status"]', { hasText: 'DISPATCHED' }).waitFor();
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('text=Storm Pump Crew 7').first().waitFor();

  // Resolve the dispatched incident
  const resolveBtn = page.getByRole('button', { name: 'Resolve' }).first();
  await resolveBtn.click();
  await page.locator('[role="status"]', { hasText: 'RESOLVED' }).waitFor();

  // 4. Filter incidents by RESOLVED
  await page.getByLabel('Filter incidents by status').selectOption('RESOLVED');
  await page.locator('text=Status: RESOLVED').first().waitFor();
  await page.getByLabel('Filter incidents by status').selectOption('ALL');

  // 5. Responsive checks
  for (const vp of [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 812 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `Horizontal overflow detected at ${vp.name} (${vp.width}px)`);
    await page.screenshot({ path: path.join(OUT_DIR, `floodguard-${vp.name}.png`), fullPage: true });
  }

  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
  console.log('FLOODGUARD E2E PASSED (desktop, tablet, mobile, persistence, simulator, dispatch, zero console errors)');
} finally {
  await browser.close();
}
