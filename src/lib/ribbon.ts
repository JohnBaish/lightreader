// The next 24 hours, for the sky ribbon (SPEC §5, mock-up option B): the stretches of
// light from now to the same time tomorrow, and the changes between them.

import { BAND_AFTER, BAND_LABEL, bandAt, timeline, type Band, type EventKind } from './bands.ts'
import { duration } from './format.ts'
import { daysFigures, type Place } from './sun.ts'
import { addDays, ukInstant, ukParts } from './ukTime.ts'

const HOUR = 3_600_000

export type Segment = { band: Band; from: Date; to: Date }
export type Tick = { at: Date; kind: EventKind | 'noon'; label: string }
export type Ribbon = {
  from: Date
  to: Date
  segments: Segment[]
  ticks: Tick[]
  /** UK midnight inside the window, and the weekday it starts ("Wed"). */
  midnight: { at: Date; day: string } | null
}

/** What each change is called on the ribbon: sunrise and sunset by name, the others by
 *  the light they lead into ("Dark" at 17:21, "Very dark" at 04:57), as in the mock-up. */
export const TICK_LABEL: Record<EventKind | 'noon', string> = {
  astronomicalDawn: 'Very dark',
  nauticalDawn: 'Dark',
  civilDawn: 'Half-light',
  sunrise: 'Sunrise',
  sunset: 'Sunset',
  civilDusk: 'Dark',
  nauticalDusk: 'Very dark',
  astronomicalDusk: 'True night',
  noon: 'Sun highest',
}

const SHORT_DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function ribbon(place: Place, now: Date): Ribbon {
  const to = new Date(now.getTime() + 24 * HOUR)
  const today = ukParts(now).date
  const days = daysFigures(place, addDays(today, -1), addDays(today, 1))
  const changes = timeline(days)
  const inside = changes.filter((c) => c.at > now && c.at < to)

  const segments: Segment[] = []
  let band = bandAt(changes, now)
  let start = now
  for (const c of inside) {
    segments.push({ band, from: start, to: c.at })
    band = BAND_AFTER[c.kind]
    start = c.at
  }
  segments.push({ band, from: start, to })

  const ticks: Tick[] = inside.map((c) => ({ at: c.at, kind: c.kind, label: TICK_LABEL[c.kind] }))
  for (const d of days) if (d.noon > now && d.noon < to) ticks.push({ at: d.noon, kind: 'noon', label: TICK_LABEL.noon })
  ticks.sort((a, b) => a.at.getTime() - b.at.getTime())

  const tomorrow = addDays(today, 1)
  const midnightAt = ukInstant(tomorrow, 0)
  const midnight = midnightAt > now && midnightAt < to
    ? { at: midnightAt, day: SHORT_DAY[new Date(tomorrow + 'T12:00:00Z').getUTCDay()] }
    : null
  return { from: now, to, segments, ticks, midnight }
}

/** The light now and how long it has left, beside "Now" (John, 28 October): "Dark" and
 *  "29m left", from the minutes shown. No "left" if it lasts the whole 24 hours. Daylight is
 *  "Light" here, to match "Dark" and echo the site's name (John); the key keeps "Daylight". */
const minuteOf = (d: Date) => Math.round(d.getTime() / 60_000)
export function nowLight(r: Ribbon): { band: string; left: string | null } {
  const first = r.segments[0]
  const left = r.segments.length > 1 ? `${duration((minuteOf(first.to) - minuteOf(r.from)) * 60_000)} left` : null
  return { band: first.band === 'daylight' ? 'Light' : BAND_LABEL[first.band], left }
}

/** Where `at` falls along the ribbon, from 0 to 1. */
export const along = (r: Ribbon, at: Date) => (at.getTime() - r.from.getTime()) / (r.to.getTime() - r.from.getTime())

/** True night longer than this is folded on a phone (SPEC §5). */
export const FOLD_LONGER_THAN = 3 * HOUR

/** Label tops for points at `anchors` (in order), each centred on its point where it can
 *  be, but at least `gap` below the one before, so none overlap. */
export function spreadLabels(anchors: number[], gap: number): number[] {
  const tops: number[] = []
  for (const a of anchors) tops.push(Math.max(a - gap / 2, tops.length ? tops[tops.length - 1] + gap : -Infinity))
  return tops
}

/** On a phone, how much taller to draw the stage we're in now, so the labels below "Now"
 *  sit level with their dashes. `anchors` are the changes' dashes, in pixels from the top,
 *  with "Now" taking the first line. Nothing unless the first change's label would
 *  otherwise sit beside the wrong words (John, December 19th); then enough for it to sit
 *  level with its dash. */
export function openingStretch(anchors: number[], gap: number): number {
  // The first change's label is pushed below "Now", beside the wrong words, when its dash
  // is less than a line from the top. Labels drifting further down, where stages are
  // shorter than a line, happen anywhere on the strip and a stretch here can't fix them.
  return anchors.length && anchors[0] < gap ? gap * 1.5 - anchors[0] : 0
}

/** Like spreadLabels, but each crowded run of labels is centred on its dashes, so some
 *  sit above their dash and some below; no label's top above `min`. MOCK-UP (December 19th). */
export function centreLabels(anchors: number[], gap: number, min = -Infinity): number[] {
  const runs: { i: number; n: number; top: number }[] = []
  anchors.forEach((a, i) => {
    runs.push({ i, n: 1, top: Math.max(min, a - gap / 2) })
    while (runs.length > 1) {
      const b = runs[runs.length - 1]
      const p = runs[runs.length - 2]
      if (p.top + p.n * gap <= b.top) break
      const n = p.n + b.n
      const mean = anchors.slice(p.i, p.i + n).reduce((sum, x) => sum + x, 0) / n
      runs.splice(-2, 2, { i: p.i, n, top: Math.max(min, mean - (n - 1) * gap / 2 - gap / 2) })
    }
  })
  return runs.flatMap((r) => Array.from({ length: r.n }, (_, k) => r.top + k * gap))
}

/** Where each label goes beside the strip: above or below it, in the near or far row.
 *  `spans` are each label's left and right edges in pixels, and `marks` where each points
 *  to, in order. As in the mock-up the labels alternate above and below; one that would
 *  touch another goes to the other side, then to the far row. A far-row label's line
 *  passes the near row, so it mustn't cross a near-row label, nor a near-row label sit on
 *  it. The first label is above. */
export type LabelPlace = { side: 'above' | 'below'; row: 0 | 1 }
export function placeLabels(spans: [number, number][], marks: number[], pad = 6): LabelPlace[] {
  const taken: Record<string, [number, number][]> = { above0: [], below0: [], above1: [], below1: [] }
  const lines: Record<string, number[]> = { above: [], below: [] }
  const clear = (a: [number, number], b: [number, number]) => a[1] + pad <= b[0] || b[1] + pad <= a[0]
  const out: LabelPlace[] = []
  spans.forEach((span, i) => {
    const mark = marks[i]
    const first: 'above' | 'below' = i === 0 ? 'above' : out[i - 1].side === 'above' ? 'below' : 'above'
    const second = first === 'above' ? 'below' : 'above'
    const tries: LabelPlace[] = [{ side: first, row: 0 }, { side: second, row: 0 }, { side: first, row: 1 }, { side: second, row: 1 }]
    const fits = (p: LabelPlace) => taken[`${p.side}${p.row}`].every((s) => clear(span, s)) && (p.row === 0
      ? lines[p.side].every((x) => x < span[0] - pad || x > span[1] + pad)
      : taken[`${p.side}0`].every((s) => mark < s[0] - pad || mark > s[1] + pad))
    const chosen = tries.find(fits) ?? tries[0]
    taken[`${chosen.side}${chosen.row}`].push(span)
    if (chosen.row === 1) lines[chosen.side].push(mark)
    out.push(chosen)
  })
  return out
}

/** One whole UK day, midnight to midnight, as stretches of light: for Compare's paired
 *  ribbons (SPEC §8), drawn on the same midnight-to-midnight scale. */
export function dayRibbon(place: Place, date: string): Segment[] {
  const from = ukInstant(date, 0)
  const to = ukInstant(addDays(date, 1), 0)
  const changes = timeline(daysFigures(place, addDays(date, -1), addDays(date, 1)))
  const segments: Segment[] = []
  let band = bandAt(changes, from)
  let start = from
  for (const c of changes.filter((c) => c.at > from && c.at < to)) {
    segments.push({ band, from: start, to: c.at })
    band = BAND_AFTER[c.kind]
    start = c.at
  }
  segments.push({ band, from: start, to })
  return segments
}
