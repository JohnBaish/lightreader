const { chromium } = require('playwright')
const out = __dirname
const times = [['march', '2027-03-20T17:30:00Z'], ['march-morning', '2027-03-21T03:45:00Z'], ['dawn', '2026-12-19T06:34:00Z'], ['day', '2026-12-19T10:00:00Z'], ['midday', '2026-12-19T12:00:00Z'], ['summer', '2027-06-21T20:05:00Z']]
;(async () => {
  const b = await chromium.launch(); const errs = []; const far = []
  for (const scheme of ['dark', 'light']) for (const [name, t] of times) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: scheme, deviceScaleFactor: 2 })
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message))
    await page.clock.setFixedTime(new Date(t))
    await page.goto('http://localhost:4377/#RG4')
    await page.waitForSelector('.ribbon-narrow'); await page.waitForTimeout(300)
    const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push(`${name} sideways`)
    const leads = await page.$$eval('.ribbon-narrow .ribbon-vlead', (x) => x.length)
    far.push(`${name}/${scheme}: angled lines ${leads}`)
    const box = await (await page.$('.ribbon-narrow')).boundingBox()
    await page.screenshot({ path: `${out}/${name}-${scheme}.png`, clip: { x: 0, y: box.y - 70, width: 390, height: 320 }, fullPage: true })
    // fold opens and closes
    const fold = await page.$('.ribbon-vfold, .ribbon-fold-note')
    if (fold) { await fold.tap(); await page.waitForTimeout(150); await fold.tap().catch(() => {}) }
    await ctx.close()
  }
  const ctx = await b.newContext({ viewport: { width: 1200, height: 860 } }); const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message))
  await page.clock.setFixedTime(new Date('2027-03-20T17:30:00Z')); await page.goto('http://localhost:4377/#RG4'); await page.waitForTimeout(800)
  far.push('1200 narrow ribbon present: ' + await page.$$eval('.ribbon-narrow', (x) => x.length))
  console.log(far.join('\n')); console.log('errors:', errs); await b.close()
})()
