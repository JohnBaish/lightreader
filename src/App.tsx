// Lightreader's page (PLAN stages 3 to 5, light mode): the header with the postcode pill,
// today's sunrise and sunset, the sky ribbon for the next 24 hours, the sentence groups,
// "Is it light at…?", Compare, the year ribbon and the day-by-day tables, "About
// these figures" and the footer (SPEC §5). A first-time visitor sees the postcode box; the
// last postcode chosen is kept on this device only.

import { OpeningAbout } from './components/OpeningAbout.tsx'
import { Component, useEffect, useMemo, useState, type ReactNode } from 'react'
import { About } from './components/About.tsx'
import { PostcodeBox } from './components/PostcodeBox.tsx'
import { CompareCard } from './components/Compare.tsx'
import { LightAtCard } from './components/LightAt.tsx'
import { SentenceGroups } from './components/Sentences.tsx'
import { ThemeSwitch } from './components/ThemeSwitch.tsx'
import { SkyRibbonNarrow, SkyRibbonWide } from './components/SkyRibbon.tsx'
import { YearCards } from './components/Year.tsx'
import { POSTCODE_CREDITS, district, outwardCode, saveDistrict, savedDistrict, type District } from './lib/postcode.ts'
import { useIsNarrow } from './lib/responsive.ts'
import { nowLight, ribbon } from './lib/ribbon.ts'
import { clock, longDate, monthDay } from './lib/format.ts'
import { deliver, imageName, ribbonImage, shareWords } from './lib/shareImage.ts'
import { ShareButton } from './components/ShareButton.tsx'
import { savedTimes, saveTimes, tidyTimes } from './lib/times.ts'
import { useSky } from './lib/useSky.ts'
import { headline } from './lib/headline.ts'
import { daysFigures } from './lib/sun.ts'
import { addDays, ukParts } from './lib/ukTime.ts'

function Logo() {
  return (
    <svg className="logo" width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="var(--color-bg)" stroke="var(--color-accent)" strokeWidth="2.5" />
      <path d="M9 19.5a7 7 0 0 1 14 0" fill="none" stroke="var(--color-accent)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M7 23h18" fill="none" stroke="var(--color-accent-700)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

/** The moment now, moving on each minute, so the ribbon keeps up while the page is open. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

/** If the page can't be shown, a message and a way to choose again, not an empty page
 *  (as Hindcaster's safety net). */
class SafetyNet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="card welcome" role="alert"><p>Sorry, this page couldn't be shown. Try another postcode, or try again later.</p></div>
  }
}

function Place({ d, now }: { d: District; now: Date }) {
  const narrow = useIsNarrow(720)
  const today = ukParts(now).date
  // Today's and tomorrow's figures for the top of the page, which changes once the sun
  // is highest (src/lib/headline.ts).
  const head = useMemo(() => {
    const [fig, next] = daysFigures(d, today, addDays(today, 1))
    return headline(now, fig, next)
  }, [d, today, now])
  // The ribbon moves on with the clock; worked out again each minute.
  const r = useMemo(() => ribbon(d, now), [d, now])
  const [times, setTimes] = useState<string[]>(savedTimes)
  const changeTimes = (next: string[]) => {
    const tidy = tidyTimes(next)
    saveTimes(tidy)
    setTimes(tidy)
  }
  const { groups, lightAt, year } = useSky(d, today, times)
  return (
    <>
      <section className="card today">
        <div className="today-blocks">
          {head.map((b) => (
            <div key={b.kicker} className="today-block">
              <div className="kicker">{b.kicker}</div>
              <p className="today-big">
                {b.items.map((it, i) => (
                  <span key={it.label}>
                    {i > 0 && <span className="dot"> · </span>}
                    <span className="pair">{it.label} <span>{it.time}</span></span>
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="card next24">
        <h3>Next 24 hours</h3>
        {narrow ? <SkyRibbonNarrow r={r} /> : <SkyRibbonWide r={r} />}
        {/* "Copy chart" / "Share chart" (John, November 9th 2026, as in Refueller and Riverwatcher). */}
        <div className="share-row" data-noprint>
          <ShareButton what="chart" make={() => {
            const light = nowLight(r)
            const words = `From ${clock(r.from)} on ${longDate(today)}: ${light.band} now${light.left ? `, ${light.left}` : ''}.`
            return deliver(ribbonImage(r, `${d.name} (${d.code})`, words), imageName('next-24-hours', r.from.getTime()), shareWords('Next 24 hours', `The light in ${d.name} (${d.code}) over 24 hours from ${clock(r.from)} on ${monthDay(today)}, from Lightreader.`, d.code))
          }} />
        </div>
      </section>
      <SentenceGroups groups={groups} after={{ 'Looking ahead': <LightAtCard key="light-at" times={times} lightAt={lightAt} narrow={narrow} onChange={changeTimes} /> }} />
      <CompareCard d={d} today={today} now={now} />
      <YearCards v={year} narrow={narrow} place={`${d.name} (${d.code})`} d={d} />
    </>
  )
}

/** The district named in the address after "#" (`#RG4`), so a shared link opens on the same place (John, November 17th
 *  2026). It never reaches the server. Anything else after "#" is ignored. */
function hashDistrict(): District | null {
  const code = outwardCode(decodeURIComponent(location.hash.slice(1)))
  return code ? district(code) : null
}

/** Puts the district shown into the address, without adding a step to Back. */
function showInAddress(code: string) {
  if (decodeURIComponent(location.hash.slice(1)) !== code) history.replaceState(null, '', `#${code}`)
}

export default function App() {
  const now = useNow()
  // A link with a place after "#" opens on it, without changing the place this device remembers (as Nightreader).
  const [d, setD] = useState<District | null>(() => hashDistrict() ?? savedDistrict())
  const [changing, setChanging] = useState(false)
  const choose = (next: District) => {
    saveDistrict(next.code)
    setD(next)
    setChanging(false)
  }
  // The place shown is kept in the address (#RG4), so a shared link opens on it (John, November 17th 2026).
  useEffect(() => { if (d) showInAddress(d.code) }, [d])
  useEffect(() => {
    const onHash = () => { const next = hashDistrict(); if (next) setD(next) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <>
      <nav className="nav" data-noprint>
        <span className="nav-brand"><Logo /> Lightreader</span>
        <div className="nav-right">
          {d && !changing && (
            <span className="pill">
              {d.name} ({d.code})
              <button className="btn btn-primary btn-small" type="button" onClick={() => setChanging(true)}>Change</button>
            </span>
          )}
          <ThemeSwitch />
        </div>
      </nav>
      <main className="col screen">
        {(!d || changing) && (
          <section className="card welcome">
            {!d && <h2>Sunrise, sunset and twilight for your postcode</h2>}
            {!d && <p className="muted">Check when the light comes and goes anywhere in England, today and through the year, in UK local time.</p>}
            <PostcodeBox onChoose={choose} onCancel={d ? () => setChanging(false) : undefined} />
          </section>
        )}
        {/* For people searching: only before a postcode is chosen (draft, November 23rd 2026). */}
        {!d && <OpeningAbout />}
        {d && <SafetyNet key={d.code}><Place d={d} now={now} /></SafetyNet>}
        {/* Not on the opening page before a postcode is chosen (John, 28 October). */}
        {d && <About />}
        <footer className="footer-notice" data-noprint>
          Lightreader is a free-to-use personal project by John Baish. More free tools at{' '}
          <a href="https://www.baish.net/" target="_blank" rel="noopener noreferrer" className="footer-link">www.baish.net</a>.
          {' '}Contact: workshop@baish.net. We don't record anything you do here, apart from anonymous visit statistics (no cookies, no personal data) showing us how the site is used.
          {' '}Your device, rather than the website, stores your recent selections, so the page opens the same way next time.
          <br />{POSTCODE_CREDITS.map((c) => c.replace(/([^.])$/, '$1.')).join(' ')}
          {' '}Country outlines for "Use my location": Source: Office for National Statistics licensed under the Open Government Licence v.3.0.
          {' '}Calculated with <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener noreferrer" className="footer-link">Astronomy Engine</a> (MIT licence).
        </footer>
      </main>
    </>
  )
}
