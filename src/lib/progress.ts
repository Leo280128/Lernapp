import { useSyncExternalStore } from 'react'
import type { Stufe } from '../types'

export interface Eintrag {
  stufe: Stufe
  /** Zeitpunkt der letzten Bewertung (ms seit 1970). */
  zuletzt: number
  /** Wie oft bewertet. */
  anzahl: number
}

export type Progress = Record<string, Eintrag>

const KEY = 'abi-lernapp:progress:v1'

function lesen(): Progress {
  try {
    const roh = localStorage.getItem(KEY)
    return roh ? (JSON.parse(roh) as Progress) : {}
  } catch {
    return {}
  }
}

let stand: Progress = lesen()
const zuhoerer = new Set<() => void>()

function speichern(neu: Progress) {
  stand = neu
  localStorage.setItem(KEY, JSON.stringify(neu))
  zuhoerer.forEach((f) => f())
}

// Änderungen aus einem anderen Tab übernehmen.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    stand = lesen()
    zuhoerer.forEach((f) => f())
  }
})

export function useProgress(): Progress {
  return useSyncExternalStore(
    (f) => {
      zuhoerer.add(f)
      return () => zuhoerer.delete(f)
    },
    () => stand,
  )
}

export function stufeVon(progress: Progress, id: string): Stufe {
  return progress[id]?.stufe ?? 0
}

export function bewerten(id: string, stufe: Exclude<Stufe, 0>) {
  const alt = stand[id]
  speichern({ ...stand, [id]: { stufe, zuletzt: Date.now(), anzahl: (alt?.anzahl ?? 0) + 1 } })
}

export function zuruecksetzen(ids: string[]) {
  const neu = { ...stand }
  for (const id of ids) delete neu[id]
  speichern(neu)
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
    progress: stand,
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
  const neu = { ...stand }
  let uebernommen = 0
  for (const [id, eintrag] of Object.entries(datei.progress)) {
    if (!eintrag || ![1, 2, 3].includes(eintrag.stufe)) continue
    if (!neu[id] || eintrag.zuletzt > neu[id].zuletzt) {
      neu[id] = eintrag
      uebernommen++
    }
  }
  speichern(neu)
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
  return stand
}
