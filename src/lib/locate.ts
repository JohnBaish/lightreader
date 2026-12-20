// "Use my location": the device's own position, matched on this device to the nearest
// postcode district in the bundled list. Nothing is sent anywhere by Lightreader, and only
// the district is kept, never the position (draft, December 20th 2026).
//
// Places in Wales or Scotland are refused using the countries' outlines (src/data/border.json,
// from the Office for National Statistics' generalised country boundaries, simplified to
// about a kilometre, keeping only the parts near England); anywhere else more than
// MAX_KM from a district centre (out at sea, abroad) is refused too.

import data from '../data/outcodes.json' with { type: 'json' }
import { district, type District } from './postcode.ts'

/** No English district centre is more than about 24 km from somewhere in its district
 *  (Kielder, NE48); Lundy is 35 km from Bideford, Calais 44 km from Dover. */
export const MAX_KM = 35

const OUTCODES = data.outcodes as unknown as Record<string, [number, number, string | null]>

export type Located =
  | { kind: 'found'; d: District; km: number }
  | { kind: 'country'; country: 'Wales' | 'Scotland' }
  | { kind: 'far' }

function km(a: number, b: number, c: number, e: number) {
  const r = Math.PI / 180
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((e - b) * r) / 2) ** 2
  return 12742.0176 * Math.asin(Math.sqrt(x))
}

function inside(lon: number, lat: number, ring: number[][]) {
  let c = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** What a position means for Lightreader. The outlines are loaded only when asked. */
export async function placeFor(lat: number, lon: number): Promise<Located> {
  const border = (await import('../data/border.json')).default as Record<'Wales' | 'Scotland', number[][][]>
  for (const country of ['Wales', 'Scotland'] as const) {
    if (border[country].some((ring) => inside(lon, lat, ring))) return { kind: 'country', country }
  }
  let best = ''
  let bestKm = Infinity
  for (const [code, [a, b]] of Object.entries(OUTCODES)) {
    const k = km(lat, lon, a, b)
    if (k < bestKm) { best = code; bestKm = k }
  }
  const d = district(best)
  return d && bestKm <= MAX_KM ? { kind: 'found', d, km: bestKm } : { kind: 'far' }
}

/** The device's position, once. Rejects with the browser's error code (1 not allowed,
 *  2 unavailable, 3 too slow), or 0 when the browser can't give one at all. */
export function devicePosition(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(0)
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject(e.code),
      // District precision is enough (SPEC §2), so a rough, quick fix is fine.
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
    )
  })
}
