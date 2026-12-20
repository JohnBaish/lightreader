const { chromium } = require('playwright')
const out = __dirname
const cases = [
  ['1-button', null],
  ['2-found', { latitude: 51.468, longitude: -0.973 }],
  ['3-wales', { latitude: 51.481, longitude: -3.179 }],
  ['4-outside', { latitude: 50.95, longitude: 1.86 }],
  ['5-not-allowed', 'deny'],
]
;(async () => {
  const b = await chromium.launch(); const errs = []; const log = []
  for (const [w, h, tag, touch] of [[390, 844, 'phone', true], [1200, 860, 'computer', false]]) for (const scheme of ['light', 'dark']) for (const [name, geo] of cases) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, colorScheme: scheme, deviceScaleFactor: 2,
      ...(geo && geo !== 'deny' ? { geolocation: geo, permissions: ['geolocation'] } : {}) })
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message))
    await page.clock.setFixedTime(new Date('2026-12-20T09:30:00Z'))
    await page.goto('http://localhost:4378/')
    await page.waitForSelector('.postcode-box')
    if (geo) { await page.click('.locate-row button'); await page.waitForTimeout(1200) }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth); if (sw > w) errs.push(`${tag} ${name} sideways`)
    if (name === '2-found') { await page.waitForSelector('.ribbon-narrow, .ribbon', { timeout: 5000 }).catch(() => {}); log.push(`${tag}/${scheme} found: ${await page.$eval('.pill', (e) => e.textContent).catch(() => 'no pill')} saved=${await page.evaluate(() => localStorage.getItem('lightreader.postcode'))} keys=${await page.evaluate(() => Object.keys(localStorage).join(','))}`) }
    else log.push(`${tag}/${scheme} ${name}: ${await page.$eval('.choose-error', (e) => e.textContent).catch(() => '(no message)')}`)
    await page.screenshot({ path: `${out}/${name}-${tag}-${scheme}.png`, clip: { x: 0, y: 0, width: w, height: tag === 'phone' ? 560 : 520 } })
    await ctx.close()
  }
  console.log(log.join('\n')); console.log('errors:', errs); await b.close()
})()
