// The postcode box: on a first visit, and after "Change". What's typed is looked up in
// the bundled list and never sent anywhere (SPEC §2).

import { useState, type FormEvent } from 'react'
import { district, outwardCode, type District } from '../lib/postcode.ts'
import { devicePosition } from '../lib/devicePosition.ts'
import { placeFor } from '../lib/locate.ts'

// Draft wording for John (December 20th 2026).
const NOT_ENGLAND = 'Lightreader currently covers England only, so type an England postcode instead.'
const LOCATE_ERROR: Record<number, string> = {
  0: "This browser can't share your location. Type a postcode instead.",
  1: "Lightreader wasn't allowed to use your location. You can allow it in your browser's settings, or type a postcode instead.",
  2: "Your location couldn't be found just now. Try again, or type a postcode.",
  3: "Your location couldn't be found just now. Try again, or type a postcode.",
}

export function PostcodeBox({ onChoose, onCancel }: { onChoose: (d: District) => void; onCancel?: () => void }) {
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const [finding, setFinding] = useState(false)
  const canLocate = typeof navigator !== 'undefined' && 'geolocation' in navigator

  async function locate() {
    setError('')
    setFinding(true)
    try {
      const { lat, lon } = await devicePosition()
      const found = await placeFor(lat, lon)
      if (found.kind === 'found') return onChoose(found.d)
      setError(found.kind === 'country' ? `Your location seems to be in ${found.country}. ${NOT_ENGLAND}` : `Your location seems to be outside England. ${NOT_ENGLAND}`)
    } catch (code) {
      setError(LOCATE_ERROR[typeof code === 'number' ? code : 2] ?? LOCATE_ERROR[2])
    } finally {
      setFinding(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const code = outwardCode(typed)
    if (!typed.trim()) return setError('Type a postcode first.')
    if (!code) return setError("That doesn't look like a postcode. Try one like RG1 or RG1 8FR.")
    const d = district(code)
    // Wales, Scotland, Northern Ireland, the Channel Islands and the Isle of Man alike, as Hindcaster.
    if (!d) return setError(`Only England postcodes are currently accepted. ${code} isn't a postcode district in England.`)
    onChoose(d)
  }

  return (
    <form className="field postcode-box" onSubmit={submit} noValidate>
      <label htmlFor="pc">Your postcode, or just its first half</label>
      <div className="choose-row">
        <input
          className="input" id="pc" value={typed} autoComplete="postal-code" placeholder="RG1 or RG1 8FR"
          aria-invalid={error ? true : undefined} aria-describedby={error ? 'pc-error' : undefined}
          autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" autoFocus={!!onCancel}
          onChange={(e) => { setTyped(e.target.value); if (error) setError('') }}
        />
        <button className="btn btn-primary" type="submit">Show</button>
        {onCancel && <button className="btn btn-secondary" type="button" onClick={onCancel}>Cancel</button>}
      </div>
      {canLocate && (
        <div className="locate-row">
          <span className="muted">or</span>
          <button className="btn btn-secondary" type="button" onClick={locate} disabled={finding}>
            <LocateIcon /> {finding ? 'Finding your location…' : 'Use my location'}
          </button>
        </div>
      )}
      {error && <div className="choose-error" id="pc-error" role="alert">{error}</div>}
      <div className="note">Only the first half (RG1) is used. Saved on this device only: nothing you type, and no location, is sent anywhere by Lightreader.</div>
    </form>
  )
}

/** The "locate" target, as Trainchecker's "Near me" button (Lucide's drawing, at stroke width 2.75:
 *  house style §1). */
function LocateIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: '-3px' }}>
      <path d="M2 12h3" /><path d="M19 12h3" /><path d="M12 2v3" /><path d="M12 19v3" /><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="3" />
    </svg>
  )
}
