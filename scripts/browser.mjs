import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import spec from '../src/lib/profile.cjs';
const port = '32482',
  base = 'http://127.0.0.1:' + port;
const out = process.env.SHOTS || 'tmp/screens';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  for (const id of ['wheelhouse', 'foldline', 'wheelhouse']) {
    const other = id === 'wheelhouse' ? 'foldline' : 'wheelhouse',
      p = spec.loadProfile(id);
    const server = spawn(process.execPath, ['scripts/brand.mjs', 'preview', id], {
      env: { ...process.env, PORT: port, NEXT_TELEMETRY_DISABLED: '1' },
      stdio: 'inherit',
    });
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const page = await context.newPage();
      const external = [];
      await context.route('**/*', (r) => {
        if (new URL(r.request().url()).origin === base) return r.continue();
        external.push(r.request().url());
        return r.abort();
      });
      let ready = false;
      for (let i = 0; i < 120; i++) {
        if (server.exitCode !== null) break;
        try {
          if ((await fetch(base + '/api/health')).ok) {
            ready = true;
            break;
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 250));
      }
      assert(ready, 'Preview did not start');
      const errors = [];
      async function scan(tag) {
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        for (const v of violations) errors.push([tag, v.id, v.nodes.map((n) => n.target)]);
      }
      const fits = async () =>
        assert(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          'Overflow ' + page.url(),
        );
      for (const item of spec.loadPages(id, p)) {
        const url = base + spec.route(item);
        const res = await page.goto(url, { waitUntil: 'networkidle' });
        assert.equal(res.status(), 200, url);
        assert.equal(await page.locator('h1').count(), 1);
        assert((await page.title()).includes(p.name));
        assert.equal(await page.locator('header .primary').getAttribute('href'), p.cta.href);
        assert.equal(
          await page.locator('footer a[href^="mailto:"]').getAttribute('href'),
          'mailto:' + p.publicContact.email,
        );
        assert(
          (await page.locator('meta[property="og:image"]').first().getAttribute('content')).endsWith(
            p.assets.social,
          ),
        );
        assert.equal(
          await page
            .locator('meta[name="robots"]')
            .first()
            .getAttribute('content')
            .then((v) => v.includes('noindex')),
          true,
        );
        assert(!(await page.content()).toLowerCase().includes(other));
        await fits();
        await scan(item.slug);
      }
      assert.equal((await page.goto(base + '/missing/')).status(), 404);
      assert.equal((await page.goto(base + '/brand-review/')).status(), 200);
      await scan('review');
      assert.equal((await fetch(base + '/brand-assets/' + other + '-hero.webp')).status, 404);
      const art = await fetch(base + '/brand-assets/' + id + '-hero.webp');
      assert(
        Buffer.from(await art.arrayBuffer()).equals(
          readFileSync('brands/' + id + '/' + id + '-hero.webp'),
        ),
      );
      await page.goto(base, { waitUntil: 'networkidle' });
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link');
      await page.keyboard.press('Enter');
      for (const [screen, width, height] of [
        ['desktop', 1440, 960],
        ['tablet', 768, 1024],
        ['mobile', 390, 844],
        ['small', 320, 740],
      ]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((i) => i.decode()));
          window.scrollTo(0, 0);
        });
        await fits();
        if (['desktop', 'mobile'].includes(screen))
          await page.screenshot({ path: out + '/' + id + '-' + screen + '.png', fullPage: true });
        if (screen === 'mobile') {
          await scan(screen);
          await page.locator('summary').click();
          await fits();
          await page.locator('summary').click();
        }
      }
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
        document.querySelector('.brand').append(' International Bicycle Manufacturing Partnership');
      });
      await fits();
      await page.locator('.rs-actions a').first().click();
      await page.waitForURL(base + p.cta.href);
      await page.waitForLoadState('networkidle');
      await page.locator('input[type=email]').fill('sample@example.com');
      if (p.cta.action === 'booking') await page.locator('input[type=date]').fill('2030-07-04');
      await page.locator('textarea').fill('Synthetic request');
      await page.locator('button[type=submit]').click();
      await page.getByText(/Request checked/).waitFor({ timeout: 4000 });
      assert.deepEqual(external, []);
      assert.deepEqual(errors, []);
      console.log(
        id + ' passed routes, accessibility scans, identity, assets, viewport and practice checks',
      );
    } finally {
      await context.close();
      if (server.exitCode === null) {
        const exited = once(server, 'exit');
        server.kill('SIGTERM');
        await exited;
      }
    }
  }
} finally {
  await browser.close();
}
