import { chromium } from 'playwright-core';
import { strict as assert } from 'node:assert';
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 160));
  });
  await page.goto(process.env.URL || 'http://localhost:3000');
  await page.locator('.anchors button').first().waitFor();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.measuredFps,
  );
  console.log(
    'Initial measured renderer submissions per second',
    await page.locator('canvas').getAttribute('data-measured-fps'),
  );
  assert.equal(await page.locator('.anchors button').count(), 8);
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE });
  await page.setViewportSize({ width: 360, height: 840 });
  await page.getByRole('button', { name: 'Zoom in' }).click();
  // One zoom step takes Industrial off screen but leaves Residential at the edge.
  const labels = page.locator('.anchors');
  await labels
    .getByText('Industrial', { exact: true })
    .waitFor({ state: 'hidden' });
  await labels.getByText('Residential', { exact: true }).waitFor();
  assert.deepEqual(
    await labels.locator('button:visible').evaluateAll((buttons) =>
      buttons
        .filter((button) => {
          const box = button.getBoundingClientRect();
          const bounds = button.parentElement.getBoundingClientRect();
          return box.left < bounds.left || box.right > bounds.right;
        })
        .map((button) => button.textContent),
    ),
    [],
    'Equipment labels clipped by the Command Centre after zooming',
  );
  await page.getByRole('button', { name: 'Reset camera' }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page
    .locator('.anchors')
    .getByText('Substation', { exact: true })
    .click();
  await page.getByText('Inspect equipment', { exact: false }).click();
  await page
    .locator('.anchors')
    .getByText('Transformer', { exact: true })
    .waitFor();
  assert.equal(await page.locator('.anchors button').count(), 13);
  assert.deepEqual(errors, []);
  console.log('3D equipment journey passed');
} finally {
  await browser.close();
}
