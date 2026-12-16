import { erstelleStore } from './store'

/** Richtung bei Vokabelkarten: Englisch → Deutsch, Deutsch → Englisch oder gemischt.
 *  Gilt nur für Karten mit Gegenrichtung (`umgekehrt`). Bleibt auf dem Gerät. */
export type Richtung = 'vor' | 'rueck' | 'gemischt'

export const richtungStore = erstelleStore<Richtung>('abi-lernapp:richtung', 'vor', (r) =>
  r === 'rueck' || r === 'gemischt' ? r : 'vor',
)
export const useRichtung = richtungStore.use
export const setzeRichtung = (r: Richtung) => richtungStore.ersetze(r)

/** Ob die Karte in dieser Runde rückwärts gezeigt wird. Bei „gemischt“ ergibt sich
 *  die Richtung stabil aus Karte und Position, wechselt also nicht beim Neuzeichnen. */
export function istRueckwaerts(r: Richtung, kartenId: string, pos: number): boolean {
  if (r === 'vor') return false
  if (r === 'rueck') return true
  let h = pos * 31
  for (let i = 0; i < kartenId.length; i++) h = (h * 31 + kartenId.charCodeAt(i)) | 0
  return (h & 1) === 1
}
