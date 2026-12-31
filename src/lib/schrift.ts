import { erstelleStore } from './store'

/** Schriftgröße auf den Karteikarten, als Faktor. Bleibt auf dem Gerät: Am Handy
 *  passt eine andere Größe als am Mac. */
export const SCHRIFTGROESSEN = [
  { faktor: 0.85, name: 'Klein' },
  { faktor: 1, name: 'Normal' },
  { faktor: 1.2, name: 'Groß' },
  { faktor: 1.4, name: 'Sehr groß' },
]

export const schriftStore = erstelleStore<number>('abi-lernapp:schrift', 1, (r) =>
  SCHRIFTGROESSEN.some((g) => g.faktor === r) ? (r as number) : 1,
)
export const useSchrift = schriftStore.use
export const setzeSchrift = (faktor: number) => schriftStore.ersetze(faktor)
