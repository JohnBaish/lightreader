// Pictures of the "Use my location" wording (John, December 2026). Run with the site on port 4378.
const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  for (const [name, w, touch] of [['phone', 390, true], ['computer', 1200, false]]) {
    for (const theme of ['light', 'dark']) {
      const ctx = await b.newContext({ viewport: { width: w, height: 844 }, hasTouch: touch, isMobile: touch, colorScheme: theme, deviceScaleFactor: 2 });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.goto('http://localhost:4378/');
      await p.evaluate(() => document.querySelectorAll('.opening-about details').forEach((d) => d.open = true));
      await p.locator('.opening-about').screenshot({ path: `${out}/opening-${name}-${theme}.png` });
      await p.evaluate(() => localStorage.setItem('lightreader.postcode', 'RG4'));
      await p.reload(); await p.waitForTimeout(2500);
      await p.locator('.about').screenshot({ path: `${out}/about-${name}-${theme}.png` });
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      console.log(name, theme, 'sideways', sw > w, 'errors', errs.length);
      await ctx.close();
    }
  }
  await b.close();
})();
