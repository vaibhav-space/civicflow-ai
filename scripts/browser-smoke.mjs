import { chromium } from 'playwright-core';
import bundled from '@sparticuz/chromium';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const freePort = () =>
  new Promise((resolve, reject) => {
    const s = createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close((e) => (e ? reject(e) : resolve(p)));
    });
  });
const port = Number(process.env.TEST_HTTP_PORT || (await freePort()));
const dbPort = Number(process.env.TEST_DB_PORT || (await freePort()));
const url = 'http://127.0.0.1:' + port;
const screens = process.env.TEST_SCREENSHOT_DIR || mkdtempSync(join(tmpdir(), 'varasat-browser-'));
const chrome =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const localMac = process.platform === 'darwin' && existsSync(chrome);

const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/demo.ts'], {
  stdio: ['pipe', 'inherit', 'inherit'],
  env: { ...process.env, LLM_PROVIDER: 'mock', PORT: String(port), DEMO_DB_PORT: String(dbPort) },
});
let browser;
try {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) break;
    } catch {}
    if (i === 39) throw Error('Demo server failed to start');
    await new Promise((r) => setTimeout(r, 500));
  }
  browser = await chromium.launch({
    executablePath: localMac ? chrome : await bundled.executablePath(),
    headless: true,
    args: localMac ? [] : bundled.args,
  });
  const page = await browser.newPage({ viewport: { width: 1360, height: 960 } });
  const failures = [];
  page.on('pageerror', (e) => failures.push(e.message));
  await page.goto(url);
  await page.getByRole('button', { name: 'प्रशिक्षण डेमो खोलें' }).first().waitFor();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      'overview overflow ' + width,
    );
  }
  await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
  await page.getByRole('button', { name: 'Open training demo' }).first().waitFor();
  await page.screenshot({ path: join(screens, 'overview-en.png'), fullPage: true });
  await page.getByRole('combobox', { name: 'Language' }).selectOption('hi');
  await page.getByRole('button', { name: 'प्रशिक्षण डेमो खोलें' }).first().click();
  await page.getByRole('heading', { name: 'प्रशिक्षण अधिकारी प्रवेश' }).waitFor();
  await page.getByRole('button', { name: 'परिचय पर लौटें' }).click();
  await page.getByRole('button', { name: 'प्रशिक्षण डेमो खोलें' }).first().click();
  assert.equal(await page.getByRole('combobox', { name: 'Language' }).locator('option').count(), 2);
  await page.getByRole('button', { name: 'प्रशिक्षण अधिकारी प्रवेश' }).click();
  await page.getByRole('dialog').waitFor();
  await page.screenshot({ path: join(screens, 'onboarding-hi.png') });
  await page.getByRole('button', { name: 'अभी नहीं' }).click();
  await page.getByRole('button', { name: 'काम करने की विधि' }).click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('button', { name: 'आगे' }).click();
  await page.getByRole('button', { name: 'पिछला' }).click();
  await page.getByRole('button', { name: 'अभी नहीं' }).click();
  await page.getByRole('button', { name: /VR-1042/ }).click();
  await page.getByRole('heading', { name: 'काल्पनिक आवेदक A' }).waitFor();
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'), '2');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    false,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(screens, 'varasat-mobile-intake.png'), fullPage: true });
  await page.setViewportSize({ width: 1360, height: 960 });
  await page.getByRole('button', { name: 'जाँच और सुझाव' }).click();
  await page.getByText('mock-rule-based').waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(screens, 'varasat-dashboard.png'), fullPage: true });
  await page.getByRole('button', { name: 'सुझाव देखा' }).click();
  await page.getByText('सुझाव देखा', { exact: true }).last().waitFor();
  await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
  await page.reload();
  await page.getByRole('button', { name: 'How to use' }).waitFor();
  assert.equal(await page.getByRole('dialog').count(), 0, 'onboarding dismissal persists');
  await page.getByRole('button', { name: /VR-1042/ }).click();
  await page.getByRole('heading', { name: 'Application queue' }).waitFor();
  await page.getByRole('button', { name: 'New training case' }).click();
  await page.getByLabel('Application ID').fill('VR-9999');
  await page.getByLabel('Synthetic applicant label').fill('Training QA applicant');
  await page.getByLabel('Synthetic village label').fill('Training QA village');
  await page.getByLabel('Gata number').fill('123');
  await page.getByLabel('Khata number').fill('0012');
  await page.getByRole('button', { name: 'Create training case' }).click();
  await page.getByRole('button', { name: /VR-9999/ }).waitFor();
  await page.getByRole('button', { name: /VR-1042/ }).click();
  await page.getByRole('combobox', { name: 'Stage filter' }).selectOption('high');
  assert.equal(await page.getByRole('button', { name: /VR-1061/ }).count(), 0);
  await page.getByRole('combobox', { name: 'Stage filter' }).selectOption('all');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(screens, 'varasat-english.png'), fullPage: true });
  await page.getByLabel('Relationship proof').check();
  await page.getByLabel('Officer notes').fill('Relationship proof checked; intake complete.');
  await page.getByRole('button', { name: 'Save evidence' }).click();
  await page.getByRole('button', { name: 'Save evidence' }).waitFor();
  await page.getByLabel('Decision reason').fill('All three intake documents verified');
  await page.getByRole('button', { name: 'Advance', exact: true }).click();
  await page.locator('.panel .row .pill').filter({ hasText: 'Field verification' }).waitFor();
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByLabel('Officer role').selectOption('field');
  await page.getByRole('button', { name: 'Training officer login' }).click();
  await page.getByRole('dialog').waitFor();
  for (
    let n = 0;
    n < 10 && (await page.getByRole('button', { name: 'Next', exact: true }).isVisible());
    n++
  )
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Start working' }).click();
  await page.getByRole('button', { name: /VR-1042/ }).click();
  await page.getByLabel('Field report').check();
  await page.getByLabel('Officer notes').fill('Synthetic field evidence checked.');
  await page.getByRole('button', { name: 'Save evidence' }).click();
  await page.getByLabel('Decision reason').fill('Field inspection complete');
  await page.getByRole('button', { name: 'Advance', exact: true }).click();
  await page.locator('.panel .row .pill').filter({ hasText: 'Decision review' }).waitFor();
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByLabel('Officer role').selectOption('review');
  await page.getByRole('button', { name: 'Training officer login' }).click();
  await page.getByRole('dialog').waitFor();
  for (
    let n = 0;
    n < 10 && (await page.getByRole('button', { name: 'Next', exact: true }).isVisible());
    n++
  )
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Start working' }).click();
  await page.getByRole('button', { name: /VR-1042/ }).click();
  await page.getByLabel('Notice and objections checked').check();
  await page.getByLabel('Objection status').selectOption('unresolved');
  await page
    .getByLabel('Officer notes')
    .fill('Synthetic notice and objections reviewed; ready for decision.');
  await page.getByRole('button', { name: 'Save evidence' }).click();
  await page.getByLabel('Decision reason').fill('Review complete and notice verified');
  assert.equal(await page.getByRole('button', { name: 'Approve', exact: true }).isEnabled(), false);
  await page.getByLabel('Objection status').selectOption('none');
  await page.getByRole('button', { name: 'Save evidence' }).click();
  await page.getByLabel('Decision reason').fill('Review complete and notice verified');
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.locator('.panel .row .pill').filter({ hasText: 'Approved' }).waitFor();
  await page.getByText('Case handoff summary', { exact: true }).click();
  const handoff = await page.getByRole('textbox', { name: 'Case handoff summary' }).inputValue();
  assert.match(handoff, /Not an official order/);
  assert.match(handoff, /Approved/);
  assert.doesNotMatch(
    await page.getByRole('button', { name: /VR-1042/ }).innerText(),
    /days pending/,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(screens, 'varasat-approved.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    false,
    'mobile horizontal overflow',
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(screens, 'varasat-mobile.png'), fullPage: true });
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      'horizontal overflow at ' + width,
    );
  }
  assert.deepEqual(failures, []);
  console.log('Screenshots: ' + screens);
  console.log(
    'PASS browser smoke: bilingual overview, first-login role guides, skip/reopen/persistence, Hindi default and assist, English language persistence, human acknowledgement, English switch, intake case creation, objection gate, intake -> field -> review -> approval through 3 role sessions and 5 viewport overflow checks.',
  );
} finally {
  await browser?.close();
  child.stdin.write('stop\n');
  const outcome = await Promise.race([
    once(child, 'exit'),
    new Promise((r) => setTimeout(() => r(['timeout']), 8000)),
  ]);
  if (outcome[0] !== 0) throw Error('Demo shutdown not clean: ' + JSON.stringify(outcome));
}
