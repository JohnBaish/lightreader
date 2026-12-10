// "Coming up", headed "Looking ahead" on the page (SPEC §6; John, 28 October): what happens in the next three months, in date order.
//
// - Whole hours crossed, the soonest for sunrise and the soonest for sunset only (John,
//   27 October): "The sun rises after 07:00 from Tuesday November 3rd to Tuesday February
//   23rd." when it's getting darker; "First sunset at 17:00 or later: Friday February
//   5th." when it's getting lighter. Thresholds use the minute shown, and a time on the
//   hour counts as reached (rule C). A jump made by the clocks changing doesn't count: the
//   clock-change line says it.
// - Turning points: the earliest or latest sunrise or sunset, with the run of days showing
//   that minute and the very day (rules B and G), and the shortest or longest day.
// - The clock change, only in the ten weeks before it.
// - The next equinox, whenever it is (John, 28 October): its date, how far off, and that
//   day's sunset.

import { Seasons } from 'astronomy-engine'
import { clock, duration, longDate } from '../format.ts'
import { daylight, type DayFigures } from '../sun.ts'
import { addMonths } from '../year.ts'
import { addDays, ukParts } from '../ukTime.ts'
import { bestWithTies, clockChanges, clockSeconds, dayOf, daysAhead, daysBetween, offsetOn, runAround, shown, type SkyContext } from './context.ts'
import { numberWord } from '../words.ts'
import { dayIn, inDays, daysIn, isNamedDay, NOW, onDay } from './words.ts'

export const CLOCK_CHANGE_NOTICE_DAYS = 70
/** A threshold lasting longer than this (about eight months) is hardly news: "after 05:00
 *  from July to May". */
export const LONGEST_RUN_DAYS = 240

type Item = { date: string; text: string }

export function comingUpSentences(ctx: SkyContext): string[] {
  const end = addMonths(ctx.today, 3)
  const ahead = daysAhead(ctx, 400)
  const windowLength = ahead.findIndex((d) => d.date > end)
  const items: Item[] = [...hourCrossings(ctx, ahead, windowLength), ...turningPoints(ctx, ahead, windowLength), ...clockChangeLine(ctx), ...equinoxLine(ctx)]
  return items.sort((a, b) => a.date.localeCompare(b.date)).map((i) => i.text)
}

const hh = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:00`
const changesClock = (d: DayFigures) => offsetOn(d.date) !== offsetOn(addDays(d.date, -1))

type Crossing = { event: 'sunrise' | 'sunset'; h: number; later: boolean; i: number }

/** Every whole hour that sunrise or sunset crosses between `list[from]` and `list[to]`,
 *  by the minute shown. `later` is the way it crosses: past the hour into later times. */
function crossings(list: DayFigures[], from: number, to: number): Crossing[] {
  const out: Crossing[] = []
  for (let i = Math.max(1, from); i <= to && i < list.length; i++) {
    const prev = list[i - 1]
    const cur = list[i]
    if (changesClock(cur)) continue
    for (const event of ['sunrise', 'sunset'] as const) {
      const a = prev[event]
      const b = cur[event]
      if (!a || !b) continue
      // Sunrise: past h means after h (h itself counts as by h). Sunset: h itself counts as reached.
      const before = event === 'sunrise' ? (m: number, h: number) => m <= h : (m: number, h: number) => m < h
      for (let h = 60; h < 24 * 60; h += 60) {
        const wasBefore = before(shown(a), h)
        const isBefore = before(shown(b), h)
        if (wasBefore !== isBefore) out.push({ event, h, later: wasBefore, i })
      }
    }
  }
  return out
}

/** The whole hours crossed (John, 27 October: "only some"): the soonest for sunrise and
 *  the soonest for sunset in the window, so at most two lines. Getting darker reads as a
 *  run ("The sun rises after 07:00 from … to …"); getting lighter as a first ("First
 *  sunset at 17:00 or later: …"). In spring the clocks can make a first happen twice;
 *  then both go in one line. */
function hourCrossings(ctx: SkyContext, ahead: DayFigures[], windowLength: number): Item[] {
  const items: Item[] = []
  // Back as far as a run can last, so a run we're in now is found where it began (John,
  // December 10th: "Now The sun rises after 08:00, every day since Sunday and until …").
  const back = Array.from({ length: LONGEST_RUN_DAYS + 1 }, (_, k) => dayOf(ctx, addDays(ctx.today, k - LONGEST_RUN_DAYS - 1)))
  const list = [...back, dayOf(ctx, ctx.today), ...ahead]
  const todayAt = back.length
  const found = crossings(list, 1, todayAt + windowLength)
  for (const event of ['sunrise', 'sunset'] as const) {
    // A run we're in now first, the most recent; otherwise the soonest crossing from today
    // that makes a line (a run lasting most of the year doesn't).
    const mine = found.filter((x) => x.event === event)
    const ongoing = mine.filter((x) => x.i < todayAt).reverse()
    const later = mine.filter((x) => x.i >= todayAt)
    // Only a short run, no longer than Looking ahead's window: one lasting most of the year
    // ("after 06:00 since August 22nd") isn't news, and the next hour's line says more.
    const now = ongoing.map((c) => crossingLine(ctx, list, c, windowLength)).find((it) => it && it.text.startsWith(NOW))
    if (now) {
      items.push(now)
      continue
    }
    for (const c of later) {
      const item = crossingLine(ctx, list, c)
      if (item) {
        items.push(item)
        break
      }
    }
  }
  return items
}

function crossingLine(ctx: SkyContext, list: DayFigures[], c: Crossing, maxNowDays = Infinity): Item | null {
  const event = c.event
  const cur = list[c.i]
  const darker = event === 'sunrise' ? c.later : !c.later
  if (darker) {
    const test = event === 'sunrise'
      ? (d: DayFigures) => !!d.sunrise && shown(d.sunrise) > c.h
      : (d: DayFigures) => !!d.sunset && shown(d.sunset) < c.h
    const last = runEnd(list, c.i, test)
    const verb = event === 'sunrise' ? `The sun rises after ${hh(c.h)}` : `The sun sets before ${hh(c.h)}`
    if (!last) return null
    if (cur.date <= ctx.today) {
      // A run we're in now: the "Now" tag, "since … and until …", first in the list.
      if (last.day.date < ctx.today || daysBetween(cur.date, last.day.date) > maxNowDays) return null
      return { date: '', text: `${NOW}${verb}, ${sinceUntil(ctx, cur, last)}.` }
    }
    return { date: cur.date, text: `${verb} ${fromUntil(ctx, cur, last)}.` }
  }
  const what = event === 'sunrise' ? `First sunrise at ${hh(c.h)} or earlier` : `First sunset at ${hh(c.h)} or later`
  // The same first again, after a clock change has undone it (John's point 4).
  // Only a repeat within two months counts: a year on, it's simply next year's.
  const again = crossings(list, c.i + 1, c.i + 60)
    .find((x) => x.event === event && x.h === c.h && x.later === c.later)
  const changeBetween = again && list.slice(c.i + 1, again.i + 1).some(changesClock)
  if (again && changeBetween) {
    const change = list.slice(c.i + 1, again.i + 1).find(changesClock)!
    const way = offsetOn(change.date) > offsetOn(addDays(change.date, -1)) ? 'forward' : 'back'
    const [a, b] = daysIn(ctx, cur.date, list[again.i].date)
    return { date: cur.date, text: `${what}: ${a}, and again after the clocks go ${way}, on ${b}.` }
  }
  return { date: cur.date, text: `${what}: ${dayIn(ctx, cur.date)}.` }
}

/** The last day of the run starting at `list[i]`, and whether a clock change ended it;
 *  null if it runs past the end of the list or lasts longer than LONGEST_RUN_DAYS. */
function runEnd(list: DayFigures[], i: number, test: (d: DayFigures) => boolean): { day: DayFigures; byClocks: boolean } | null {
  let j = i
  while (j + 1 < list.length && test(list[j + 1])) j++
  const next = list[j + 1]
  if (!next || daysBetween(list[i].date, list[j].date) > LONGEST_RUN_DAYS) return null
  return { day: list[j], byClocks: changesClock(next) }
}

/** "from Tuesday November 3rd to Tuesday February 23rd", or "from … until the clocks go
 *  forward on Sunday March 28th" when the clocks end the run (the spec's "until"
 *  sentences stop at a clock change and say so). */
function fromUntil(ctx: SkyContext, start: DayFigures, end: { day: DayFigures; byClocks: boolean }): string {
  if (!end.byClocks) {
    const [a, b] = daysIn(ctx, start.date, end.day.date)
    return `from ${a} to ${b}`
  }
  const change = addDays(end.day.date, 1)
  const [a, b] = daysIn(ctx, start.date, change)
  return `from ${a} until the clocks go ${offsetOn(change) > offsetOn(end.day.date) ? 'forward' : 'back'} on ${b}`
}

/** For a run we're in now: "every day since Sunday and until January 17th", "every day from
 *  today until …", "every day since December 8th, ending today", or "… until the clocks go
 *  forward on Sunday March 28th" (or "tomorrow"). */
function sinceUntil(ctx: SkyContext, start: DayFigures, end: { day: DayFigures; byClocks: boolean }): string {
  const [a, b] = daysIn(ctx, start.date, end.day.date)
  const from = start.date === ctx.today ? 'every day from today' : `every day since ${a}`
  if (end.byClocks) {
    const change = addDays(end.day.date, 1)
    const way = offsetOn(change) > offsetOn(end.day.date) ? 'forward' : 'back'
    return `${from}, until the clocks go ${way} ${onDay(ctx, change)}`
  }
  if (end.day.date === ctx.today) return `${from}, ending today`
  return start.date === ctx.today ? `${from} until ${b}` : `${from} and until ${b}`
}

type Turn = { key: (d: DayFigures) => number; low: string; high: string; event: 'sunrise' | 'sunset' | null }
const TURNS: Turn[] = [
  { key: (d) => clockSeconds(d.sunrise!), low: 'Earliest sunrise', high: 'Latest sunrise', event: 'sunrise' },
  { key: (d) => clockSeconds(d.sunset!), low: 'Earliest sunset', high: 'Latest sunset', event: 'sunset' },
  { key: (d) => daylight(d) / 1000, low: 'Shortest day', high: 'Longest day', event: null },
]

/** How far back to look for a turning point whose run of the same minute is still going
 *  (John, December 10th): runs last about two weeks at most. */
const RUN_LOOK_BACK = 30

function turningPoints(ctx: SkyContext, ahead: DayFigures[], windowLength: number): Item[] {
  const items: Item[] = []
  // The last month first, so a run that began before today still shows from its real first
  // day, and today itself can be the turning point ("Shortest day: today, …").
  const back = Array.from({ length: RUN_LOOK_BACK + 1 }, (_, k) => dayOf(ctx, addDays(ctx.today, k - RUN_LOOK_BACK - 1)))
  const list = [...back, dayOf(ctx, ctx.today), ...ahead]
  const todayAt = back.length
  const lastAt = todayAt + windowLength
  if (list.some((d, i) => i <= lastAt + 1 && (!d.sunrise || !d.sunset))) return items
  for (const t of TURNS) {
    for (const low of [true, false]) {
      const sign = low ? 1 : -1
      for (let i = 1; i <= lastAt; i++) {
        const [a, b, c] = [list[i - 1], list[i], list[i + 1]]
        if (changesClock(b) || changesClock(c)) continue
        const v = sign * t.key(b)
        if (!(v < sign * t.key(a) && v <= sign * t.key(c))) continue
        const text = turnText(ctx, t, low, list, i)
        // A period we're in now goes first (John, December 10th).
        if (text) items.push({ date: text.startsWith(NOW) ? '' : b.date, text })
      }
    }
  }
  return items
}

/** A turning point's line, or null once it's over: the shortest or longest day once it has
 *  passed, an earliest or latest sunrise or sunset once its run of that minute has ended. */
function turnText(ctx: SkyContext, t: Turn, low: boolean, list: DayFigures[], i: number): string | null {
  const label = low ? t.low : t.high
  const day = list[i]
  if (t.event === null) {
    // "Shortest day: Monday December 21st, 55 days from now, with 7h 50m of daylight, 2h 8m
    // less than today." (John, 28 October, J4; the difference from exact times, rule H)
    const n = daysBetween(ctx.today, day.date)
    if (n < 0) return null
    const diff = daylight(day) - daylight(dayOf(ctx, ctx.today))
    const than = Math.abs(diff) < 60_000 ? 'much the same as today' : `${duration(diff)} ${diff > 0 ? 'more' : 'less'} than today`
    if (n === 0) return `${NOW}${label}: today, with ${duration(daylight(day))} of daylight.`
    if (n === 1) return `${label}: tomorrow, with ${duration(daylight(day))} of daylight, ${than}.`
    return `${label}: ${dayIn(ctx, day.date)}, ${numberWord(n)} days from now, with ${duration(daylight(day))} of daylight, ${than}.`
  }
  const at = (d: DayFigures) => d[t.event!]!
  const minute = shown(at(day))
  // The whole run of days showing that minute, including any days already gone (John,
  // December 10th: "from today" hid that it began on the 10th).
  const [first, last] = runAround(list, i, (d) => !!d[t.event!] && !changesClock(d) && shown(at(d)) === minute)
  if (last.date < ctx.today) return null
  // The very day, and any within a second of it (rule G), among the neighbours.
  const near = list.slice(Math.max(0, i - 3), i + 4).filter((d) => !changesClock(d))
  const ties = bestWithTies(near, (d) => (low ? 1 : -1) * t.key(d))
  const very = low ? 'very earliest' : 'very latest'
  const head = `${label}: ${clock(at(day))}`
  // A period we're in now (John, December 10th): a "Now" tag first, "since … and until …"
  // instead of "from … to …", and no "Within that period".
  const current = first.date <= ctx.today
  const tag = current ? NOW : ''
  if (first.date === last.date) return `${tag}${head}, ${onDay(ctx, day.date)}.`
  const [a, b] = daysIn(ctx, first.date, last.date)
  const run = !current
    ? `${head}, every day from ${a} to ${b}.`
    : first.date === ctx.today
      ? `${tag}${head}, every day from today until ${b}.`
      : last.date === ctx.today
        ? `${tag}${head}, every day since ${a}, ending today.`
        : `${tag}${head}, every day since ${a} and until ${b}.`
  const within = current ? 'The' : 'Within that period, the'
  // "are" while any of the very days is today or still to come; "were" once they've all gone.
  const gone = ties.every((d) => d.date < ctx.today)
  if (ties.length > 1) {
    // "Saturday and Sunday", not "Saturday and yesterday": with a weekday among them, yesterday
    // is named by its weekday too.
    let names = ties.map((d) => dayIn(ctx, d.date))
    if (names.some((n) => /^[A-Z][a-z]+day$/.test(n))) {
      names = names.map((n, k) => n === 'yesterday' ? longDate(ties[k].date, false).split(' ')[0] : n)
    }
    const on = isNamedDay(names[0]) ? '' : 'on '
    return `${run} ${within} ${very} ${gone ? 'were' : 'are'} ${on}${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}, a fraction of a second apart.`
  }
  return `${run} ${within} ${very} ${gone ? 'was' : 'is'} ${onDay(ctx, ties[0].date)}.`
}

/** "Clocks go forward in nine days, on Sunday March 28th: sunset jumps from 18:28 to 19:30."
 *  In autumn the sunrise, which is what the change moves into darkness or light. */
function clockChangeLine(ctx: SkyContext): Item[] {
  const change = clockChanges(ctx.today, addDays(ctx.today, CLOCK_CHANGE_NOTICE_DAYS))[0]
  if (!change) return []
  const before = dayOf(ctx, addDays(change.date, -1))
  const on = dayOf(ctx, change.date)
  const event = change.forward ? 'sunset' : 'sunrise'
  const was = before[event]
  const now = on[event]
  if (!was || !now) return []
  const way = change.forward ? 'forward' : 'back'
  const n = daysBetween(ctx.today, change.date)
  if (n === 0) {
    const tense = ctx.now.getTime() >= now.getTime() ? 'was' : 'is'
    return [{ date: change.date, text: `Clocks went ${way} today: ${event} ${tense} at ${clock(now)}, not ${clock(was)}.` }]
  }
  const when = n === 1 ? 'tomorrow' : `${inDays(n)}, on ${dayIn(ctx, change.date)}`
  return [{ date: change.date, text: `Clocks go ${way} ${when}: ${event} jumps from ${clock(was)} to ${clock(now)}.` }]
}

/** "Spring equinox: March 20th, 143 days from now." (John, 28 October; its sunset time was
 *  dropped the same day): the next equinox, by its UK date, wherever it falls; in date order with the
 *  rest, so it sits before or after the shortest or longest day. */
function equinoxLine(ctx: SkyContext): Item[] {
  const year = Number(ctx.today.slice(0, 4))
  const next = [year, year + 1]
    .flatMap((y) => {
      const s = Seasons(y)
      return [
        { name: 'Spring equinox', date: ukParts(s.mar_equinox.date).date },
        { name: 'Autumn equinox', date: ukParts(s.sep_equinox.date).date },
      ]
    })
    .find((e) => e.date >= ctx.today)
  if (!next) return []
  const n = daysBetween(ctx.today, next.date)
  const when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : `${dayIn(ctx, next.date)}, ${numberWord(n)} days from now`
  return [{ date: next.date, text: `${next.name}: ${when}.` }]
}
