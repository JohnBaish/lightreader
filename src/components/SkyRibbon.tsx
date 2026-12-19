// "Next 24 hours": the sky ribbon (SPEC §5, mock-up option B). On a computer, a strip
// across the page drawn to scale, with each change of light as a tick, alternating above
// and below; on a phone, the strip stands upright, true night folded to a fixed height
// with its length, and the changes listed beside it.

import { BANDS, BAND_LABEL } from '../lib/bands.ts'
import { clock, duration } from '../lib/format.ts'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { along, FOLD_LONGER_THAN, nowLight, placeLabels, spreadLabels, type Ribbon } from '../lib/ribbon.ts'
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

  // Each segment's top and height in pixels, and where any moment falls.
  // MOCK-UP ONLY (?ribbon=stretch or ?ribbon=lines): two ways to keep the opening labels
  // level with their dashes when the next change is soon (John, December 19th).
  const mock = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('ribbon') ?? ''
  const layout = (stretch: number) => {
    const placed: { s: Ribbon['segments'][number]; top: number; h: number; folded: boolean }[] = []
    for (const s of r.segments) {
      const prev = placed[placed.length - 1]
      placed.push({ s, top: prev ? prev.top + prev.h : 0, h: (folded(s) ? FOLD_PX : ms(s) * perMs) + (prev ? 0 : stretch), folded: folded(s) })
    }
    return placed
  }
  let need = 0
  if (['stretch', 'hatch', 'dashed', 'pointer', 'stretchline', 'stretchfade'].includes(mock)) {
    // Only when a label would sit nearer another dash than its own; then stretch the
    // stage we're in now just enough for the first change's label to sit level with it.
    const at0 = r.ticks.map((t) => yAt(layout(0), t.at))
    const tops0 = spreadLabels([LINE_PX / 2, ...at0], LINE_PX).slice(1)
    const wrong = at0.some((a, i) => {
      const mid = tops0[i] + LINE_PX / 2
      return at0.some((b, j) => j !== i && Math.abs(mid - b) < Math.abs(mid - a))
    })
    if (wrong && at0.length) need = Math.max(0, LINE_PX * 1.5 - at0[0])
  }
  // pointer: the strip, still to scale, starts lower, with one angled line from its top
  // up to "Now". The others stretch the stage we're in now (hatch: the added part hatched;
  // dashed: the stretched block outlined).
  const shift = mock === 'pointer' ? need : 0
  const stretch = mock === 'pointer' ? 0 : need
  const placed = layout(stretch)
  const yOf = (at: Date) => yAt(placed, at) + shift
  function yAt(placed: { s: Ribbon['segments'][number]; top: number; h: number; folded: boolean }[], at: Date) {
    const p = placed.find((p) => at >= p.s.from && at <= p.s.to)!
    if (p.folded) return p.top + (at.getTime() === p.s.from.getTime() ? 0 : p.h)
    // In the stretched first stage, moments are spread over its whole (taller) height.
    const k = p.h / Math.max(1, ms(p.s) * perMs)
    return p.top + (at.getTime() - p.s.from.getTime()) * perMs * (p.top === 0 ? k : 1)
  }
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
  const tops = spreadLabels(entries.map((e) => e.at), LINE_PX)
  const labels = entries.map((e, i) => ({ ...e, top: tops[i] }))

  return (
    <div className="ribbon-narrow">
      <div className="ribbon-column" style={{ height: placed.reduce((a, p) => a + p.h, 0) + shift }}>
        {shift > 0 && (
          <svg className="ribbon-vlead" style={{ top: 0, height: shift + 1 }}>
            <polyline fill="none" points={`0,${shift} 4,${shift} 12,${LINE_PX / 2}`} />
          </svg>
        )}
        {(mock === 'stretchline' || mock === 'stretchfade') && stretch > 0 && (
          <svg className="ribbon-vlead" style={{ top: 0, height: stretch + 1 }}>
            <polyline fill="none" points={`0,${stretch} 4,${stretch} 12,${LINE_PX / 2}`} />
          </svg>
        )}
        <div className="ribbon-vstrip" style={{ top: shift }}>
          {placed.map((p, i) => long(p.s) ? (
            <button key={i} type="button" className={`band-${p.s.band}${p.folded ? ' folded' : ''}`} style={{ top: p.top, height: p.h }}
              aria-expanded={open} aria-label={open ? 'Fold true night' : 'Open true night out to scale'} onClick={() => setOpen(!open)} />
          ) : (
            <div key={i} className={`band-${p.s.band}`} style={{ top: p.top, height: p.h }} />
          ))}
          {mock === 'stretchfade' && stretch > 0 && <div className="ribbon-past" style={{ top: 0, height: stretch }} />}
          {mock === 'hatch' && stretch > 0 && <div className="ribbon-hatch" style={{ top: 0, height: stretch }} />}
          {mock === 'dashed' && stretch > 0 && <div className="ribbon-dashed" style={{ top: 0, height: placed[0].h }} />}
        </div>
        {labels.map((l, i) => l.now ? (
          <div key={i} className="ribbon-vlabel ribbon-vnow" style={{ top: l.top }}>Now {clock(r.from)} <span>{nowLight(r).band}{nowLight(r).left && ` (${nowLight(r).left})`}</span></div>
        ) : l.tick ? (
          <div key={i}>
            {mock === 'lines' && Math.abs(l.top + LINE_PX / 2 - l.at) > 2 ? (
              <svg className="ribbon-vlead" style={{ top: Math.min(l.at, l.top + LINE_PX / 2) - 1, height: Math.abs(l.top + LINE_PX / 2 - l.at) + 2 }}>
                <polyline fill="none" points={l.at < l.top + LINE_PX / 2
                  ? `0,1 4,1 12,${Math.abs(l.top + LINE_PX / 2 - l.at) + 1}`
                  : `0,${Math.abs(l.top + LINE_PX / 2 - l.at) + 1} 4,${Math.abs(l.top + LINE_PX / 2 - l.at) + 1} 12,1`} />
              </svg>
            ) : <div className="ribbon-vmark" style={{ top: l.at }} />}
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
