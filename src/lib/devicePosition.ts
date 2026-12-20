// The device's own position, for "Use my location" (src/lib/locate.ts says what it means).
// Kept apart from locate.ts so the checks, which run in Node, can load that file.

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
