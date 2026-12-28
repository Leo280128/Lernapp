import { faecher } from './content'
import { datumVon, GERAET } from './log'
import { erstelleStore } from './store'

/** Wie lange die App benutzt wird, pro Tag, Gerät und Fach (Schlüssel
 *  „Datum|Gerät|Fach“, Wert in ms). Jeder Wert wächst nur, beim Abgleich gewinnt
 *  darum der größere. Hat nichts mit den Einträgen für den Lern-Tracker zu tun
 *  (siehe lernzeit.ts), dort zählen nur bewertete Karten. */
export type Zeit = Record<string, number>

export const zeitStore = erstelleStore<Zeit>('abi-lernapp:zeit:v1', {})
export const useZeit = zeitStore.use

/** Seiten ohne Fach, also die Einstellungen. */
export const OHNE_FACH = 'app'

const TAKT = 10_000
/** Ohne Tippen, Scrollen oder Mausbewegung zählt die Zeit noch so lange weiter.
 *  Genug, um einen Abschnitt in Ruhe zu lesen, aber nicht für ein vergessenes Tablet. */
const RUHE = 3 * 60_000

function offenesFach(): string {
  const id = location.pathname.slice(import.meta.env.BASE_URL.length).split('/')[0]
  return faecher.some((f) => f.id === id) ? id : OHNE_FACH
}

export function starteZeitmessung() {
  let gezaehltBis = Date.now()
  let letzteAktion = Date.now()

  const zaehle = () => {
    const jetzt = Date.now()
    // Höchstens zwei Takte: War das Gerät im Ruhezustand, zählt die Lücke nicht.
    const bis = Math.min(jetzt, letzteAktion + RUHE, gezaehltBis + 2 * TAKT)
    const ms = bis - gezaehltBis
    gezaehltBis = jetzt
    if (ms <= 0) return
    const key = `${datumVon(jetzt)}|${GERAET}|${offenesFach()}`
    const alt = zeitStore.get()
    // Ohne eigenen Sync-Anstoß; der regelmäßige Abgleich nimmt die Zeit mit.
    zeitStore.ersetze({ ...alt, [key]: (alt[key] ?? 0) + ms })
  }

  const aktion = () => {
    const jetzt = Date.now()
    // Nach einer langen Pause beginnt die Zeit erst jetzt wieder.
    if (jetzt - letzteAktion > RUHE) {
      zaehle()
      gezaehltBis = jetzt
    }
    letzteAktion = jetzt
  }
  for (const art of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchmove']) {
    window.addEventListener(art, aktion, { passive: true, capture: true })
  }

  setInterval(() => {
    if (document.visibilityState === 'visible') zaehle()
  }, TAKT)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') zaehle()
    else gezaehltBis = letzteAktion = Date.now()
  })
}

/** Zusammengezählt über alle Geräte, ab einem Datum (JJJJ-MM-TT). */
export function zeitProFach(zeit: Zeit, ab = ''): Record<string, number> {
  const aus: Record<string, number> = {}
  for (const [key, ms] of Object.entries(zeit)) {
    const [datum, , fach] = key.split('|')
    if (datum >= ab) aus[fach] = (aus[fach] ?? 0) + ms
  }
  return aus
}

/** „45 Min.“ oder „3 Std. 5 Min.“ */
export function dauer(ms: number): string {
  const min = Math.floor(ms / 60_000)
  if (min < 1) return ms > 0 ? '< 1 Min.' : '0 Min.'
  const std = Math.floor(min / 60)
  if (!std) return `${min} Min.`
  return min % 60 ? `${std} Std. ${min % 60} Min.` : `${std} Std.`
}
