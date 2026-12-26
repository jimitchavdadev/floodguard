import { expect, test } from '@playwright/test';

test('FloodGuard ingests rainfall sensor, runs XGBoost forecast, persists across reload, and captures responsive views', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /FloodGuard/ })).toBeVisible();
  await expect(page.getByLabel('Monitored Flood Zones')).toBeVisible();
  await page.screenshot({ path: '../docs/assets/screenshots/e2e-dashboard.png', fullPage: true });

  const station = `RG-E2E-${Date.now().toString().slice(-4)}`;
  await page.getByLabel('Station Code').fill(station);
  await page.locator('#ingest-rain').fill('140');
  await page.locator('#ingest-drain').fill('94');
  await page.getByRole('button', { name: /Ingest & Run XGBoost Forecast/ }).click();
  await expect(page.getByRole('status')).toContainText('Risk:');
  await expect(page.getByText(station).first()).toBeVisible();
  await page.screenshot({ path: '../docs/assets/screenshots/e2e-workflow.png', fullPage: true });

  await page.reload();
  await expect(page.getByText(station).first()).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  expect(overflow).toBe(false);
  await page.screenshot({ path: '../docs/assets/screenshots/e2e-mobile.png', fullPage: true });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
