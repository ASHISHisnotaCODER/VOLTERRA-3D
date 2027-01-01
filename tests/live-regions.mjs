import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--disable-webgl'],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(30000);
const failures = [];
const check = (actual, expected, label) => {
  if (actual !== expected)
    failures.push(`${label}: expected ${expected}, got ${actual}`);
  else console.log(`PASS ${label}`);
};
const nav = async (name) => {
  if (!(await page.locator('nav').isVisible()))
    await page.getByLabel('Toggle navigation', { exact: true }).click();
  await page.locator('nav').getByLabel(name, { exact: true }).click();
};
const click = (name) =>
  page.getByRole('button', { name, exact: true }).first().click();
try {
  await page.goto(process.env.URL || 'http://localhost:3000');
  await nav('Virtual Circuit Lab');
  await page.locator('.readings').waitFor();
  const alert = page.locator('.results').getByRole('alert');
  check(await alert.count(), 1, 'Circuit alert exists before error');
  await page.getByLabel('Select GND', { exact: true }).press('Enter');
  await click('Remove');
  const error = page.getByText('Add a source and a ground.', { exact: true });
  await error.waitFor();
  check(
    await alert.filter({ hasText: 'Add a source and a ground.' }).count(),
    1,
    'Circuit error announced in alert',
  );
  await click('Undo');
  await page.locator('.readings').waitFor();
  check(await alert.count(), 1, 'Circuit alert persists after recovery');
  check(await error.count(), 0, 'Recovered circuit clears error');

  await nav('Substation Simulator');
  await click('Simulate fault');
  await page.getByText('Tripped', { exact: true }).waitFor();
  await nav('Protection Laboratory');
  await page
    .getByRole('button', { name: 'Reclose breaker', exact: true })
    .waitFor();
  const notice = page.locator('.tools .panel.stack.scroll').getByRole('status');
  const result = page.getByRole('status', { name: 'Protection test result' });
  check(await result.count(), 1, 'Protection test result region is mounted');
  check(
    (await result.count()) ? await result.textContent() : '',
    '',
    'Protection test result initially silent',
  );
  check(await notice.count(), 1, 'Protection status exists before notice');
  await click('Reclose breaker');
  const refusal = page.getByText(/Interlocked • Clear the simulated fault/);
  await refusal.waitFor();
  check(
    await notice.filter({ hasText: 'Clear the simulated fault' }).count(),
    1,
    'Protection message announced in status',
  );
  await nav('Substation Simulator');
  await click('Clear fault');
  await click('Close breaker');
  await page.getByText('Energized', { exact: true }).waitFor();
  await nav('Protection Laboratory');
  await page
    .getByRole('button', { name: 'Run protection test', exact: true })
    .waitFor();
  check(await notice.count(), 1, 'Protection status exists after recovery');
  check(await refusal.count(), 0, 'Recovered protection clears notice');
  const timeline = page.locator('.panel.stack').filter({
    has: page.getByRole('heading', { name: 'Protection timeline' }),
  });
  check(
    await timeline.getByRole('status').count(),
    0,
    'Timeline has no second live region',
  );
  await click('Run protection test');
  const trip = timeline
    .locator('p')
    .filter({ hasText: /Overcurrent · simulated trip after/ })
    .first();
  await trip.waitFor();
  const message = (await trip.textContent()).split('　')[1];
  check(
    await result.filter({ hasText: message }).count(),
    1,
    'Run protection test exposes exact timeline result',
  );
  check(
    await page
      .locator('.tools')
      .getByRole('status')
      .filter({ hasText: message })
      .count(),
    1,
    'Result is exposed through exactly one live region',
  );
  await click('Reclose breaker');
  await page
    .getByRole('button', { name: 'Run protection test', exact: true })
    .waitFor();
  check(
    (await result.count()) ? await result.textContent() : '',
    '',
    'Reclose clears previous test announcement',
  );
  await page
    .getByRole('slider', { name: 'Test Current', exact: true })
    .fill('1');
  await click('Run protection test');
  const below = timeline
    .locator('p')
    .filter({ hasText: 'Overcurrent · below pickup' });
  await below.first().waitFor();
  check(
    await result.filter({ hasText: 'Overcurrent · below pickup' }).count(),
    1,
    'Below-pickup result is exposed',
  );
  const first = (await result.locator('span').count())
    ? await result.locator('span').elementHandle()
    : null;
  await click('Run protection test');
  await below.nth(1).waitFor();
  check(
    await result.filter({ hasText: 'Overcurrent · below pickup' }).count(),
    1,
    'Identical successive result is exposed',
  );
  check(
    first ? await first.evaluate((el) => el.isConnected) : true,
    false,
    'Repeated result updates live region child',
  );
  check(
    await page
      .locator('.tools')
      .getByRole('status')
      .filter({ hasText: 'Overcurrent · below pickup' })
      .count(),
    1,
    'Repeated result has no duplicate live region',
  );
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
