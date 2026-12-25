import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:3000';
const endpoint = base + '/api/estimate';
assert.equal((await fetch(endpoint)).status, 405);
const invalid = await fetch(endpoint, {
  method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'
});
assert.equal(invalid.status, 400);
const browser = await chromium.launch({channel:'chrome'});
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({viewport: {width, height: 880}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base, {waitUntil:'networkidle'});
    await page.getByText('3 of 4 fit in 12 GiB').waitFor();
    await page.getByLabel('GPU memory').fill('4');
    const result = page.waitForResponse(endpoint);
    await page.getByRole('button', {name:'Compare models'}).click();
    assert.equal((await result).status(), 200);
    await page.getByText('1 of 4 fit in 4 GiB').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator('summary').first().click();
    await page.getByText('0.38 GiB', {exact:true}).first().waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Browser checks passed at', width);
  }
} finally {
  await browser.close();
}
