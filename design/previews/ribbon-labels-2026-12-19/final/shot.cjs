const { chromium } = require('playwright')
const out = '/home/user/lightreader/design/previews/ribbon-labels-2026-12-19/final'
require('fs').mkdirSync(out, { recursive: true })
const times = [['dawn', '2026-12-19T06:34:00Z'], ['dusk', '2026-12-19T15:40:00Z'], ['summer', '2027-06-21T20:05:00Z'], ['midday', '2026-12-19T12:00:00Z'], ['predawn', '2026-12-19T05:50:00Z']]
;(async () => {
  const b = await chromium.launch()
  const errs = [], info = []
  for (const scheme of ['dark', 'light']) for (const [name, t] of times) for (const w of [390, 1200]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 844 }, hasTouch: w < 500, isMobile: w < 500, colorScheme: scheme, deviceScaleFactor: 2 })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errs.push(e.message))
    await page.clock.setFixedTime(new Date(t))
    await page.goto('http://localhost:4377/#RG4')
    await page.waitForSelector(w < 500 ? '.ribbon-narrow' : '.ribbon-wide')
    await page.waitForTimeout(300)
    const sw = await page.evaluate(() => document.documentElement.scrollWidth)
    if (sw > w) errs.push(`${name} ${w} sideways ${sw}`)
    if (w < 500) {
      const leads = await page.$$eval('.ribbon-vlead', (e) => e.length)
      // each tick label's middle vs its dash
      const off = await page.evaluate(() => {
        const marks = [...document.querySelectorAll('.ribbon-vmark')].map((m) => m.getBoundingClientRect().top)
        const labs = [...document.querySelectorAll('.ribbon-vmark + .ribbon-vlabel')].map((l) => { const r = l.getBoundingClientRect(); return r.top + r.height / 2 })
        return labs.slice(0, 4).map((l, i) => Math.round(l - marks[i]))
      })
      info.push(`${scheme} ${name}: line ${leads}, label-to-dash ${off.join(' ')}`)
      const el = await page.$('.ribbon-narrow'); const box = await el.boundingBox()
      await page.screenshot({ path: `${out}/${name}-phone-${scheme}.png`, clip: { x: 0, y: box.y - 70, width: 390, height: 330 }, fullPage: true })
      if (name === 'dusk' && scheme === 'dark') {
        await page.click('.ribbon-fold-note'); await page.waitForTimeout(200)
        const el2 = await page.$('.ribbon-narrow'); const b2 = await el2.boundingBox()
        await page.screenshot({ path: `${out}/dusk-phone-dark-fold-open.png`, clip: { x: 0, y: b2.y - 70, width: 390, height: Math.min(900, b2.height + 80) }, fullPage: true })
      }
    } else if (name === 'dawn') {
      const n = await page.$$eval('.ribbon-vlead', (e) => e.length); info.push(`${scheme} computer leads ${n}`)
    }
    await ctx.close()
  }
  console.log(info.join('\n')); console.log('errors:', errs)
  await b.close()
})()
