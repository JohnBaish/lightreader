// "Next 24 hours": the sky ribbon (SPEC §5, mock-up option B). On a computer, a strip
// across the page drawn to scale, with each change of light as a tick, alternating above
// and below; on a phone, the strip stands upright, true night folded to a fixed height
// with its length, and the changes listed beside it.

import { BANDS, BAND_LABEL } from '../lib/bands.ts'
import { clock, duration } from '../lib/format.ts'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { along, FOLD_LONGER_THAN, nowLight, centreLabels, openingStretch, placeLabels, spreadLabels, type Ribbon } from '../lib/ribbon.ts'
import { ukParts } from '../lib/ukTime.ts'

/** The key, in two groups that each stay together, so when it wraps on a phone "Very dark"
 *  and "True night" share the second line (John, 27 October). */
export function Legend() {
  const groups = [BANDS.slice(0, 3), BANDS.slice(3)]
  return (
    <div className="legend">
      {groups.map((g, i) => (
        <span key={i} className="legend-group">
          {g.map((b) => <span key={b}><i className={`band-${b}`} />{BAND_LABEL[b]}</span>)}
        </span>
      ))}
    </div>
  )
}

const pct = (x: number) => `${(x * 100).toFixed(3)}%`

/** A label's width in pixels, roughly, from its longest line (12.5px bold digits, 11px
 *  words), to keep labels apart. */
const labelWidth = (time: string, label: string) => Math.max(time.length * 7.4, label.length * 6) + 4

export function SkyRibbonWide({ r }: { r: Ribbon }) {
  // The strip's width, to place the labels so none overlap.
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(950)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // "Now" sits just left of the strip, so no change of light, however soon, can reach it.
  const labels = r.ticks.map((t) => ({ at: t.at, time: clock(t.at), label: t.label }))
  const spans = labels.map((l): [number, number] => {
    const x = along(r, l.at) * width
    const w = labelWidth(l.time, l.label)
    return [x - w / 2, x + w / 2]
  })
  const place = placeLabels(spans, labels.map((l) => along(r, l.at) * width))
  // Room for the far rows only when they're used.
  const above = place.some((p) => p.side === 'above' && p.row === 1) ? 88 : 44
  const below = place.some((p) => p.side === 'below' && p.row === 1) ? 88 : 44
  const vars = { '--above': `${above}px`, '--below': `${below}px` } as CSSProperties
  const light = nowLight(r)
  return (
    <div className="ribbon-wide">
      <div className="ribbon-track" ref={ref} style={vars}>
        <div className="ribbon-strip">
          {r.segments.map((s, i) => (
            <div key={i} className={`band-${s.band}`} style={{ left: pct(along(r, s.from)), width: pct(along(r, s.to) - along(r, s.from)) }} />
          ))}
          {r.midnight && (
            <div className="ribbon-midnight" style={{ left: pct(along(r, r.midnight.at)) }}><span>{r.midnight.day}</span></div>
          )}
        </div>
        <div className="ribbon-now"><span>Now</span><b className="mono">{clock(r.from)}</b><em>{light.band}</em>{light.left && <em>{light.left}</em>}</div>
        {labels.map((l, i) => (
          <div key={i} className={`ribbon-tick ${place[i].side} row${place[i].row}`} style={{ left: pct(along(r, l.at)) }}>
            <b className="mono">{l.time}</b>
            <span>{l.label}</span>
          </div>
        ))}
      </div>
      <Legend />
    </div>
  )
}

/** Folded true night's height on a phone: 80px (John, 27 October: at least twice the first 40). */
const FOLD_PX = 80
const LINE_PX = 21

/** Upright, for a phone. The strip's height is shared out by time, except a long true
 *  night, which is folded to FOLD_PX with a zigzag and its length. Tapping the fold, or its
 *  note, opens it out to scale, making the strip longer; tapping again folds it (John, 28
 *  October). */
export function SkyRibbonNarrow({ r }: { r: Ribbon }) {
  const [open, setOpen] = useState(false)
  const total = 470
  const ms = (s: { from: Date; to: Date }) => s.to.getTime() - s.from.getTime()
  const long = (s: Ribbon['segments'][number]) => s.band === 'true-night' && ms(s) > FOLD_LONGER_THAN
  const folded = (s: Ribbon['segments'][number]) => !open && long(s)
  // The scale is the folded one either way, so opening the fold leaves the rest as it was.
  const unfoldedMs = r.segments.filter((s) => !long(s)).reduce((a, s) => a + ms(s), 0)
  const foldCount = r.segments.filter(long).length
  const perMs = (total - foldCount * FOLD_PX) / unfoldedMs

  // Each segment's top and height in pixels, and where any moment falls. `extra` is room
  // added above "now" in the stage we're in (below).
  type Placed = { s: Ribbon['segments'][number]; top: number; h: number; folded: boolean; extra: number }
  const layout = (extra: number) => {
    const placed: Placed[] = []
    for (const s of r.segments) {
      const prev = placed[placed.length - 1]
      const e = prev ? 0 : extra
      placed.push({ s, top: prev ? prev.top + prev.h : 0, h: (folded(s) ? FOLD_PX : ms(s) * perMs) + e, folded: folded(s), extra: e })
    }
    return placed
  }
  const yAt = (placed: Placed[], at: Date) => {
    const p = placed.find((p) => at >= p.s.from && at <= p.s.to)!
    if (p.folded) return p.top + (at.getTime() === p.s.from.getTime() ? p.extra : p.h)
    return p.top + p.extra + (at.getTime() - p.s.from.getTime()) * perMs
  }
  // When the next change is soon, its label (and those after it) would be pushed down
  // beside the wrong dash. Then the stage we're in now is drawn taller, with room above
  // "now", so the labels sit level with their dashes; everything from now on stays to
  // scale, and one angled line joins the "Now" words to where now really is (John,
  // December 19th).
  const mockMode = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('ribbon') ?? ''
  const at0 = r.ticks.map((t) => yAt(layout(0), t.at))
  let extra = openingStretch(at0, LINE_PX)
  // MOCK-UP (centre): enough room above "now" for the opening run to centre on its dashes.
  if (mockMode === 'centre' && extra > 0) {
    const longEnd = r.segments.findIndex(long)
    const anchors = longEnd >= 0 ? at0.filter((a) => a < yAt(layout(0), r.segments[longEnd].from) + 1) : at0
    while (extra < 200 && centreLabels(anchors.map((a) => a + extra), LINE_PX)[0] < LINE_PX) extra++
  }
  const placed = layout(extra)
  const yOf = (at: Date) => yAt(placed, at)
  const today = ukParts(r.from).date
  const day = r.midnight?.day

  // Labels, and the note for each fold, pushed down so none overlap; each tick keeps a
  // short line to its own point.
  type Entry = { at: number; tick?: Ribbon['ticks'][number]; fold?: string; now?: boolean }
  // "Now" always first, then the changes and folds in order down the strip.
  const entries: Entry[] = [
    { at: LINE_PX / 2, now: true },
    ...[
      ...r.ticks.map((tick) => ({ at: yOf(tick.at), tick })),
      // The fold's note gives true night's length, unless it's true night now, when the
      // "Now" line has already said how long is left (John, 28 October).
      ...placed.filter((p) => long(p.s)).map((p) => ({ at: p.top + p.h / 2, fold: `${BAND_LABEL['true-night']}${p.s.from.getTime() === r.from.getTime() ? '' : `, ${duration(ms(p.s))}`} ${open ? '(tap to fold)' : '(folded: tap to extend)'}` })),
    ].sort((a, b) => a.at - b.at),
  ]
  // MOCK-UP ONLY (John, December 19th): ?ribbon=lines keeps the labels where they are and
  // joins any that have drifted more than half a line to its dash with an angled line;
  // ?ribbon=centre also centres each crowded run of labels on its dashes, so some sit
  // above their dash and some below.
  const mock = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('ribbon') ?? ''
  const tops = mock === 'centre'
    ? [0, ...centreLabels(entries.slice(1).map((e) => e.at), LINE_PX, LINE_PX)]
    : spreadLabels(entries.map((e) => e.at), LINE_PX)
  const labels = entries.map((e, i) => ({ ...e, top: tops[i] }))

  return (
    <div className="ribbon-narrow">
      <div className="ribbon-column" style={{ height: placed.reduce((a, p) => a + p.h, 0) }}>
        {extra > 0 && (
          <svg className="ribbon-vlead" style={{ top: 0, height: extra + 1 }} aria-hidden="true">
            <polyline fill="none" points={`0,${extra} 4,${extra} 12,${LINE_PX / 2}`} />
          </svg>
        )}
        <div className="ribbon-vstrip">
          {placed.map((p, i) => long(p.s) ? (
            <button key={i} type="button" className={`band-${p.s.band}${p.folded ? ' folded' : ''}`} style={{ top: p.top, height: p.h }}
              aria-expanded={open} aria-label={open ? 'Fold true night' : 'Open true night out to scale'} onClick={() => setOpen(!open)} />
          ) : (
            <div key={i} className={`band-${p.s.band}`} style={{ top: p.top, height: p.h }} />
          ))}
        </div>
        {labels.map((l, i) => l.now ? (
          <div key={i} className="ribbon-vlabel ribbon-vnow" style={{ top: l.top }}>Now {clock(r.from)} <span>{nowLight(r).band}{nowLight(r).left && ` (${nowLight(r).left})`}</span></div>
        ) : l.tick ? (
          <div key={i}>
            {(mock === 'lines' || mock === 'centre') && Math.abs(l.top + LINE_PX / 2 - l.at) > LINE_PX / 2 ? (() => {
              const mid = l.top + LINE_PX / 2
              const h = Math.abs(mid - l.at)
              return (
                <svg className="ribbon-vlead" style={{ top: Math.min(l.at, mid) - 1, height: h + 2 }} aria-hidden="true">
                  <polyline fill="none" points={l.at < mid ? `0,1 4,1 12,${h + 1}` : `0,${h + 1} 4,${h + 1} 12,1`} />
                </svg>
              )
            })() : <div className="ribbon-vmark" style={{ top: l.at }} />}
            <div className="ribbon-vlabel" style={{ top: l.top }}>
              <b className="mono">{day && ukParts(l.tick.at).date !== today ? `${day} ` : ''}{clock(l.tick.at)}</b> {l.tick.label}
            </div>
          </div>
        ) : (
          <button key={i} type="button" className="ribbon-vlabel ribbon-fold-note" style={{ top: l.top }} aria-expanded={open} onClick={() => setOpen(!open)}>{l.fold}</button>
        ))}
      </div>
      <Legend />
    </div>
  )
}
