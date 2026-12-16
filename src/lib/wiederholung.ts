import type { Stufe } from '../types'

/** Spaced Repetition: Je sicherer eine Karte sitzt, desto später kommt sie wieder.
 *  „Kann ich nicht“ kommt morgen wieder, „mittel“ nach ein paar Tagen, „sicher“
 *  mit wachsendem Abstand (ca. ×2,3 pro Wiederholung). */

export const TAG = 24 * 60 * 60 * 1000

/** Aktuelle Zeit; als Funktion, damit Komponenten sie beim Rendern lesen dürfen. */
export const jetzt = () => Date.now()

export function tagStart(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Abstand in Tagen bis zur nächsten Wiederholung. `alt` ist der bisherige Abstand. */
export function intervallNach(stufe: Exclude<Stufe, 0>, alt = 0): number {
  if (stufe === 1) return 1
  if (stufe === 2) return alt >= 3 ? Math.min(10, Math.round(alt * 1.4)) : 3
  return alt <= 1 ? 4 : Math.min(120, Math.round(alt * 2.3))
}

export interface Termin {
  stufe: Stufe
  zuletzt: number
  faellig?: number
  intervall?: number
}

/** Tag (0 Uhr) der nächsten Wiederholung. Ältere Einträge ohne Termin
 *  bekommen den Standardabstand ihrer Stufe. */
export function faelligAm(e: Termin): number {
  if (e.faellig !== undefined) return e.faellig
  const tage = e.stufe === 1 ? 1 : e.stufe === 2 ? 3 : 7
  return tagStart(e.zuletzt + tage * TAG)
}

export function istFaellig(e: Termin | undefined, jetzt = Date.now()): boolean {
  return !!e && e.stufe > 0 && faelligAm(e) <= jetzt
}
