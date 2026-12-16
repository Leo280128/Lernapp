import type { Stufe } from '../types'
import { aktivitaet } from './lernzeit'
import { zaehleBewertung } from './log'
import { erstelleStore } from './store'
import { intervallNach, tagStart, TAG } from './wiederholung'

export interface Eintrag {
  stufe: Stufe
  /** Zeitpunkt der letzten Bewertung (ms seit 1970). */
  zuletzt: number
  /** Wie oft bewertet. */
  anzahl: number
  /** Tag (0 Uhr), ab dem die Karte wieder fällig ist. */
  faellig?: number
  /** Aktueller Wiederholungsabstand in Tagen. */
  intervall?: number
}

export type Progress = Record<string, Eintrag>

export const progressStore = erstelleStore<Progress>('abi-lernapp:progress:v1', {})

export function useProgress(): Progress {
  return progressStore.use()
}

export function stufeVon(progress: Progress, id: string): Stufe {
  return progress[id]?.stufe ?? 0
}

export function bewerten(id: string, stufe: Exclude<Stufe, 0>) {
  const stand = progressStore.get()
  const alt = stand[id]
  const jetzt = Date.now()
  const intervall = intervallNach(stufe, alt?.intervall ?? 0)
  progressStore.setze({
    ...stand,
    [id]: { stufe, zuletzt: jetzt, anzahl: (alt?.anzahl ?? 0) + 1, intervall, faellig: tagStart(jetzt + intervall * TAG) },
  })
  zaehleBewertung(stufe, jetzt)
  aktivitaet(jetzt)
}

/** Setzt Bewertungen auf „neu“. Der Eintrag bleibt mit Zeitstempel erhalten,
 *  damit das Zurücksetzen auch auf die anderen Geräte durchkommt. */
export function zuruecksetzen(ids: string[]) {
  const neu = { ...progressStore.get() }
  const jetzt = Date.now()
  for (const id of ids) if (neu[id]) neu[id] = { stufe: 0, zuletzt: jetzt, anzahl: 0 }
  progressStore.setze(neu)
}

// ---- Export / Import -----------------------------------------------------

interface ExportDatei {
  app: 'abi-lernapp'
  version: 1
  exportiert: string
  progress: Progress
}

export function exportieren(): Blob {
  const datei: ExportDatei = {
    app: 'abi-lernapp',
    version: 1,
    exportiert: new Date().toISOString(),
    progress: progressStore.get(),
  }
  return new Blob([JSON.stringify(datei, null, 2)], { type: 'application/json' })
}

/** Führt eine Exportdatei mit dem aktuellen Stand zusammen: pro Eintrag
 *  gewinnt die jüngere Bewertung. So geht beim Hin- und Herschieben zwischen
 *  Handy und Laptop nichts verloren. Gibt die Zahl übernommener Einträge zurück. */
export function importieren(text: string): number {
  const datei = JSON.parse(text) as Partial<ExportDatei>
  if (datei.app !== 'abi-lernapp' || typeof datei.progress !== 'object' || !datei.progress) {
    throw new Error('Das ist keine Exportdatei der Abi Lernapp.')
  }
  const neu = { ...progressStore.get() }
  let uebernommen = 0
  for (const [id, eintrag] of Object.entries(datei.progress)) {
    if (!eintrag || ![0, 1, 2, 3].includes(eintrag.stufe)) continue
    if (!neu[id] || eintrag.zuletzt > neu[id].zuletzt) {
      neu[id] = eintrag
      uebernommen++
    }
  }
  progressStore.setze(neu)
  return uebernommen
}

// ---- Auswertung ----------------------------------------------------------

export type Verteilung = Record<Stufe, number>

export function verteilung(progress: Progress, ids: string[]): Verteilung {
  const v: Verteilung = { 0: 0, 1: 0, 2: 0, 3: 0 }
  for (const id of ids) v[stufeVon(progress, id)]++
  return v
}

/** Aktueller Stand ohne Abo, z.B. um beim Start einer Lernrunde die
 *  Reihenfolge einmalig festzulegen. */
export function aktuellerStand(): Progress {
  return progressStore.get()
}
