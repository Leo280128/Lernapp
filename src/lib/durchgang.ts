import { aktuelleAuswahl } from './auswahl'
import { erstelleStore } from './store'
import type { Fach } from '../types'

/** Angefangene Durchgänge: Wer eine Lernrunde verlässt, steigt später bei derselben
 *  Karte wieder ein. Gemerkt werden Reihenfolge, Position und Zwischenergebnis.
 *  Beendete und zurückgesetzte Durchgänge bleiben als `weg` stehen, damit ein
 *  anderes Gerät sie beim Abgleich nicht zurückbringt. */
export interface Durchgang {
  stapel: string[]
  pos: number
  ergebnis: Record<1 | 2 | 3, number>
  t: number
  weg?: boolean
}
export type Durchgaenge = Record<string, Durchgang>

/** So lange bleibt ein liegen gelassener Durchgang erhalten. */
const AUFHEBEN_MS = 120 * 24 * 60 * 60 * 1000

export function ohneAlte(d: Durchgaenge): Durchgaenge {
  const ab = Date.now() - AUFHEBEN_MS
  return Object.fromEntries(Object.entries(d).filter(([, x]) => x && x.t > ab && Array.isArray(x.stapel)))
}

export const durchgangStore = erstelleStore<Durchgaenge>('abi-lernapp:durchgaenge:v1', {}, (r) =>
  ohneAlte(r && typeof r === 'object' ? (r as Durchgaenge) : {}),
)

/** Welche Lernrunde gemeint ist, so wie sie auch in der Adresse steht. */
export interface Runde {
  thema?: string | null
  nur?: string | null
  set?: string | null
}

export function rundenUrl(fach: Fach, r: Runde): string {
  const sp = new URLSearchParams()
  if (r.set) sp.set('set', r.set)
  if (r.thema) sp.set('thema', r.thema)
  if (r.nur) sp.set('nur', r.nur)
  const q = sp.toString()
  return `/${fach.id}/lernen${q ? `?${q}` : ''}`
}

/** Jedes Set, jedes Thema und jede Themenauswahl hat einen eigenen Durchgang. */
export function rundenKey(fach: Fach, r: Runde): string {
  if (r.set) return `${fach.id}|set|${r.set}`
  if (r.nur === 'marken') return `${fach.id}|marken`
  return `${fach.id}|${r.thema ? `thema|${r.thema}` : `auswahl|${auswahlKey(fach)}`}|${r.nur ?? 'alle'}`
}

function auswahlKey(fach: Fach): string {
  const auswahl = aktuelleAuswahl(fach)
  // Die Standardauswahl bleibt dieselbe, auch wenn neue Themen dazukommen.
  if (fach.themen.every((t) => auswahl.includes(t) === !t.grundlagen)) return 'standard'
  let h = 5381
  for (const z of auswahl.map((t) => t.id).sort().join(',')) h = (h * 33 + z.charCodeAt(0)) | 0
  return `${auswahl.length}-${(h >>> 0).toString(36)}`
}

export function angefangen(key: string, d = durchgangStore.get()): Durchgang | undefined {
  const x = d[key]
  return x && !x.weg && x.pos < x.stapel.length ? x : undefined
}
export const useAngefangen = (key: string) => angefangen(key, durchgangStore.use())

export function merkeDurchgang(key: string, neu: Omit<Durchgang, 't' | 'weg'>) {
  const alt = angefangen(key)
  const inhalt = (d: Omit<Durchgang, 't' | 'weg'>) => JSON.stringify([d.pos, d.ergebnis[1], d.ergebnis[2], d.ergebnis[3], d.stapel])
  // Nur öffnen und ansehen zählt nicht als Änderung, sonst überschreibt es ein anderes Gerät.
  if (alt && inhalt(alt) === inhalt(neu)) return
  durchgangStore.setze({ ...durchgangStore.get(), [key]: { ...neu, t: Date.now() } })
}

export function beendeDurchgang(key: string) {
  const d = durchgangStore.get()
  if (!d[key] || d[key].weg) return
  durchgangStore.setze({ ...d, [key]: { stapel: [], pos: 0, ergebnis: { 1: 0, 2: 0, 3: 0 }, t: Date.now(), weg: true } })
}

export const frageVonVorn = () => confirm('Wieder bei der ersten Karte anfangen? Deine Bewertungen bleiben erhalten.')
