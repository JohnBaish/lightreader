const { chromium, devices } = require('playwright')
const out = '/home/user/lightreader/design/previews/ribbon-labels-2026-12-19/round3'
require('fs').mkdirSync(out, { recursive: true })
const times = [['dawn', '2026-12-19T06:34:00Z'], ['dusk', '2026-12-19T15:40:00Z'], ['summer', '2027-06-21T20:05:00Z']]
;(async () => {
  const b = await chromium.launch()
  const errs = []
  for (const scheme of ['dark', 'light']) for (const [name, t] of times) for (const mode of ['now', 'stretch', 'stretchline', 'stretchfade']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: scheme, deviceScaleFactor: 2 })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errs.push(e.message))
    await page.clock.setFixedTime(new Date(t))
    await page.goto(`http://localhost:4377/${mode === 'now' ? '' : '?ribbon=' + mode}#RG4`)
    await page.waitForSelector('.ribbon-narrow')
    await page.waitForTimeout(400)
    const el = await page.$('.ribbon-narrow')
    const box = await el.boundingBox()
    const sw = await page.evaluate(() => document.documentElement.scrollWidth)
    if (sw > 390) errs.push(`${name} ${mode} sideways ${sw}`)
    await page.screenshot({ path: `${out}/${name}-${mode}-${scheme}.png`, clip: { x: 0, y: box.y - 70, width: 390, height: 360 } , fullPage: true})
    await ctx.close()
  }
  console.log('errors:', errs)
  await b.close()
})()
