import type { LernItem, Stufe } from '../types'
import { itemId } from '../types'
import { stufeVon, type Progress } from './progress'
import { istFaellig } from './wiederholung'

/** Wie oft ein Item im Verhältnis gezogen wird. Lücken zuerst, Gesichertes selten. */
const GEWICHT: Record<Stufe, number> = { 1: 5, 0: 4, 2: 3, 3: 1 }

/** Innerhalb dieses Zeitraums bewertete Items werden stark abgewertet,
 *  damit dieselbe Karte nicht direkt wiederkommt. */
const KUERZLICH_MS = 10 * 60 * 1000

/** Gewichtete Zufallsreihenfolge ohne Zurücklegen (Efraimidis–Spirakis). */
export function lernReihenfolge(items: LernItem[], progress: Progress, jetzt = Date.now()): LernItem[] {
  return items
    .map((item) => {
      const id = itemId(item)
      let w = GEWICHT[stufeVon(progress, id)]
      const zuletzt = progress[id]?.zuletzt
      if (zuletzt && jetzt - zuletzt < KUERZLICH_MS) w *= 0.15
      // Noch nicht fällig (Spaced Repetition): selten, aber nicht ausgeschlossen.
      const e = progress[id]
      if (e && e.stufe > 0 && !istFaellig(e, jetzt)) w *= 0.12
      return { item, schluessel: Math.pow(Math.random(), 1 / w) }
    })
    .sort((a, b) => b.schluessel - a.schluessel)
    .map((x) => x.item)
}
