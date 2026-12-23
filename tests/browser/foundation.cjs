const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const child = spawn(process.execPath, [path.join(root, 'apps/web/node_modules/next/dist/bin/next'), 'start', '-p', '3100'], { cwd: path.join(root, 'apps/web'), stdio: 'inherit' });
const base = 'http://127.0.0.1:3100';
(async () => {
  let browser;
  try {
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch(base)).ok) break; } catch {}
      if (i === 59) throw new Error('Next.js did not start');
      await new Promise(r => setTimeout(r, 500));
    }
    browser = await chromium.launch({ headless: true });
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      for (const route of ['/', '/loja', '/produto/teste', '/sacola', '/checkout', '/minha-conta', '/vendedor', '/gestao', '/admin']) {
        const response = await page.goto(base + route);
        assert.equal(response.status(), 200, route);
        await page.evaluate(() => document.fonts.ready);
        await page.locator('.brand-logo img').first().waitFor();
        await page.waitForFunction(() => [...document.querySelectorAll('.brand-logo img')].every(img => img.complete && img.naturalWidth > 0));
        assert.equal(await page.locator('main').count(), 1);
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.evaluate(() => document.documentElement.lang), 'pt-BR');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' overflow at ' + width);
        await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
        const violations = await page.evaluate(async () => (await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })));
        assert.deepEqual(violations, [], route + ' accessibility at ' + width);
      }
      await page.close();
    }
    console.log('Browser foundation checks passed');
  } finally {
    if (browser) await browser.close();
    child.kill('SIGTERM');
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
