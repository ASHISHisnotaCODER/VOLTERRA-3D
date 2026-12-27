import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const staticView = process.env.NOGL === '1';
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: [staticView ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 220));
  });
  p.setDefaultTimeout(90000);
  await p.goto(process.env.URL || 'http://localhost:3000/#circuit-lab');
  if (process.env.OFFLINE) await p.context().setOffline(true);
  const button = (name) =>
    p.getByRole('button', { name, exact: true }).first().click();
  await p.locator('.drawing').waitFor();
  await p
    .locator(
      staticView ? '.preview img' : '.preview canvas[data-rendered="Resistor"]',
    )
    .waitFor();
  console.log('Lab loaded');
  if (process.env.CAPTURE)
    await p.screenshot({ path: process.env.CAPTURE + '.png' });
  const current = () => p.locator('.readings b').nth(1).innerText();
  assert.equal(await current(), '12 mA');
  const valueField = (name) =>
    p.getByRole('spinbutton', { name, exact: true });
  await p.getByLabel('Select V1', { exact: true }).press('Enter');
  assert.equal(await valueField('Voltage V').inputValue(), '12');
  await p.getByLabel('Select R1', { exact: true }).press('Enter');
  await valueField('Resistance Ω').fill('2000');
  assert.equal(await current(), '6 mA');
  await button('Undo');
  assert.equal(await current(), '12 mA');
  await button('Redo');
  assert.equal(await current(), '6 mA');
  await button('Reset experiment');
  console.log('Meter and history passed');
  await button('3D Board');
  await p
    .locator(
      staticView ? '.boardmap' : '.physical canvas[data-rendered="board"]',
    )
    .waitFor();
  if (process.env.CAPTURE)
    await p.screenshot({ path: process.env.CAPTURE + '-board.png' });
  await button('Schematic');
  if (staticView) {
    await button('Rotate');
    await button('Undo');
    const grip = p.getByLabel('Select R1', { exact: true });
    const old = await grip.boundingBox();
    await p.mouse.move(old.x + old.width / 2, old.y + old.height / 2);
    await p.mouse.down();
    await p.mouse.move(
      old.x + old.width / 2 + 42,
      old.y + old.height / 2 + 37,
      { steps: 4 },
    );
    await p.mouse.up();
    assert.ok((await grip.boundingBox()).x > old.x + 10);
    await button('Undo');
    await button('Clear board');
    for (const name of ['Source', 'Resistor', 'Ground'])
      await button('Add ' + name);
    for (const t of [
      'V1 terminal A',
      'R1 terminal A',
      'R1 terminal B',
      'GND terminal A',
      'V1 terminal B',
      'GND terminal A',
    ])
      await button(t);
    assert.equal(await current(), '12 mA');
    for (const width of [1150, 1024, 820, 390, 360]) {
      await p.setViewportSize({ width, height: 825 });
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log('Lab passed');
} finally {
  await browser.close();
}
