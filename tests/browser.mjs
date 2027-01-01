import { chromium } from 'playwright-core';
import { strict as assert } from 'node:assert';
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--disable-webgl'],
});
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
});
const errors = [];
p.on('pageerror', (err) => errors.push(err.message));
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 140));
});
p.setDefaultTimeout(18000);
const nav = async (name) => {
  if (!(await p.locator('nav').isVisible()))
    await p.getByLabel('Toggle navigation', { exact: true }).click();
  await p.locator('nav').getByLabel(name, { exact: true }).click();
};
const click = (name) =>
  p.getByRole('button', { name, exact: true }).first().click();
const check = async () =>
  assert.ok(
    await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2),
    'Page width exceeds viewport',
  );
try {
  await p.goto(process.env.URL || 'http://localhost:3000');
  await p.locator('.fallback').waitFor();
  await check();
  await click('Pause simulation');
  await click('Resume simulation');
  await p.evaluate(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }),
    );
  });
  await p.getByRole('button', { name: 'Resume simulation', exact: true }).first().waitFor();
  await p.evaluate(() => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true, repeat: true }),
    );
  });
  assert.equal(
    await p.getByRole('button', { name: 'Resume simulation', exact: true }).count(),
    1,
    'Repeated Space keydown must not resume a paused simulation',
  );
  await p.evaluate(() => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }),
    );
  });
  await p.getByRole('button', { name: 'Pause simulation', exact: true }).first().waitFor();
  await p.evaluate(() => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true, repeat: true }),
    );
  });
  assert.equal(
    await p.getByRole('button', { name: 'Pause simulation', exact: true }).count(),
    1,
    'Repeated Space keydown must not pause a running simulation',
  );
  await p.getByRole('button', { name: 'Pause simulation', exact: true }).first().focus();
  await p.evaluate(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true }),
    );
  });
  assert.equal(
    await p.getByRole('button', { name: 'Pause simulation', exact: true }).count(),
    1,
    'Space on a focused button must not toggle via the global key handler',
  );
  await nav('Substation Simulator');
  await click('Open isolator');
  await p.getByText(/Interlocked/).waitFor();
  await click('Simulate fault');
  await p.getByText('Tripped', { exact: true }).waitFor();
  await click('Single-line diagram');
  await click('Clear fault');
  await click('Close breaker');
  await p.getByText('Energized', { exact: true }).waitFor();
  await nav('SCADA Monitoring');
  await p.getByText('Line to ground', { exact: true }).waitFor();
  await click('Acknowledge');
  for (const [name, match] of [
    ['Power Grid', 'Network controls'],
    ['EV Laboratory', 'Vehicle controls'],
    ['Electrical Machines', 'Machine controls'],
    ['Power Electronics', 'Average output'],
    ['Renewable Energy', 'Microgrid'],
    ['Protection Laboratory', 'Run protection test'],
    ['Virtual Circuit Lab', 'DC operating point'],
    ['Engineering Calculators', 'Substitution'],
    ['Scenario Library', 'Local snapshots'],
    ['Project Documentation', 'Architecture'],
    ['About Engineer', 'Save profile'],
  ]) {
    await nav(name);
    await p
      .getByText(match, { exact: false })
      .filter({ visible: true })
      .first()
      .waitFor();
    await check();
    if (name === 'Virtual Circuit Lab') {
      await p
        .getByLabel('Experiment', { exact: true })
        .selectOption('RC charging');
      await p.getByText('Step response', { exact: false }).waitFor();
    }
    if (name === 'Scenario Library') {
      await click('Save current state');
      await click('Restore');
    }
    if (name === 'EV Laboratory') {
      await click('DC charge');
      await p.getByText('Estimated cost').waitFor();
    }
    console.log('Passed', name);
  }
  await nav('Command Centre');
  await click('VOLT AI');
  await click('Motor slip');
  await click('Close');
  await click('Launch Engineering Demo');
  await click('Pause');
  await click('Resume');
  await click('Skip');
  await click('Explore');
  for (const width of [1024, 820, 390, 360]) {
    await p.setViewportSize({ width, height: 840 });
    await check();
    if (width <= 960) {
      await click('Toggle navigation');
      await nav('Command Centre');
      await check();
      assert.ok(
        await p
          .locator('.dashboard .viewport')
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
        `Equipment controls overflow the Command Centre at ${width}px`,
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log('Browser checks passed');
} finally {
  await browser.close();
}
