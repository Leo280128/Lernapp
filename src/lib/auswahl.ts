import { erstelleStore } from './store'
import type { Fach, Thema } from '../types'

/** Welche Themen pro Fach gerade gelernt werden. Gilt für „Weiterlernen“ und
 *  die Schwachstellen. Wird wie der Lernstand zwischen den Geräten abgeglichen. */

/** Pro Fach nur die Themen, die vom Standard abweichen (an/aus). Standard:
 *  Abi-Themen an, Grundlagen der Einführungsphase aus. So sind neu
 *  hinzukommende Themen automatisch richtig eingestellt. `t` ist der Zeitpunkt
 *  der letzten Änderung: Beim Abgleich gewinnt pro Fach die jüngere Auswahl. */
export type Auswahlen = Record<string, { t: number; themen: Record<string, boolean> }>

/** Auswahl aus der Zeit vor dem Abgleich übernehmen. Sie bekommt den ältesten
 *  Zeitstempel, damit jede spätere Änderung sie ablöst. */
function bisherige(): Auswahlen {
  try {
    const alt = JSON.parse(localStorage.getItem('abi-lernapp:auswahl:v2') ?? '{}') as Record<string, Record<string, boolean>>
    return Object.fromEntries(Object.entries(alt).map(([fach, themen]) => [fach, { t: 1, themen }]))
  } catch {
    return {}
  }
}

export const auswahlStore = erstelleStore<Auswahlen>('abi-lernapp:auswahl:v3', bisherige())

const standardAn = (t: Thema) => !t.grundlagen

function istAn(s: Auswahlen, fach: Fach, t: Thema): boolean {
  return s[fach.id]?.themen[t.id] ?? standardAn(t)
}

function ausgewaehlt(fach: Fach, s: Auswahlen): Thema[] {
  return fach.themen.filter((t) => istAn(s, fach, t))
}

/** Aktuell ausgewählte Themen eines Fachs (reaktiv). */
export function useAuswahl(fach: Fach | undefined): Thema[] {
  const s = auswahlStore.use()
  return fach ? ausgewaehlt(fach, s) : []
}

/** Aktuelle Auswahl ohne Abo, z.B. beim Start einer Lernrunde. */
export function aktuelleAuswahl(fach: Fach): Thema[] {
  return ausgewaehlt(fach, auswahlStore.get())
}

/** Genau diese Themen auswählen, alle anderen abwählen. */
export function setzeAuswahl(fach: Fach, themen: Thema[]) {
  const an = new Set(themen.map((t) => t.id))
  const abw: Record<string, boolean> = {}
  for (const t of fach.themen) if (an.has(t.id) !== standardAn(t)) abw[t.id] = an.has(t.id)
  speichere(fach, abw)
}

function speichere(fach: Fach, themen: Record<string, boolean>) {
  auswahlStore.setze({ ...auswahlStore.get(), [fach.id]: { t: Date.now(), themen } })
}

export function umschalten(fach: Fach, themaId: string) {
  const t = fach.themen.find((x) => x.id === themaId)
  if (!t) return
  const neu = !istAn(auswahlStore.get(), fach, t)
  const abw = { ...auswahlStore.get()[fach.id]?.themen }
  if (neu === standardAn(t)) delete abw[themaId]
  else abw[themaId] = neu
  speichere(fach, abw)
}
