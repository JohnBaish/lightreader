const { chromium } = require('playwright')
const out = __dirname
const times = [['march', '2027-03-20T17:30:00Z'], ['march-morning', '2027-03-21T03:45:00Z'], ['dawn', '2026-12-19T06:34:00Z'], ['summer', '2027-06-21T20:05:00Z']]
;(async () => {
  const b = await chromium.launch(); const errs = []
  for (const scheme of ['dark', 'light']) for (const [name, t] of times) for (const mode of ['now', 'lines', 'centre']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: scheme, deviceScaleFactor: 2 })
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message))
    await page.clock.setFixedTime(new Date(t))
    await page.goto(`http://localhost:4377/${mode === 'now' ? '' : '?ribbon=' + mode}#RG4`)
    await page.waitForSelector('.ribbon-narrow'); await page.waitForTimeout(300)
    const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push(`${name} ${mode} sideways`)
    const box = await (await page.$('.ribbon-narrow')).boundingBox()
    await page.screenshot({ path: `${out}/${name}-${mode}-${scheme}.png`, clip: { x: 0, y: box.y - 70, width: 390, height: 320 }, fullPage: true })
    await ctx.close()
  }
  console.log('errors:', errs); await b.close()
})()
