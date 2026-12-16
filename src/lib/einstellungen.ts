import { erstelleStore } from './store'

export interface Lernziele {
  /** Karten und Aufgaben pro Tag */
  tagesziel: number
  /** Prüfungsdatum als YYYY-MM-DD, leer = nicht gesetzt */
  pruefung: string
  t: number
}

const STANDARD: Lernziele = { tagesziel: 30, pruefung: '', t: 0 }

export const zieleStore = erstelleStore<Lernziele>('abi-lernapp:ziele:v1', STANDARD, (r) => ({
  ...STANDARD,
  ...((r ?? {}) as Partial<Lernziele>),
}))
export const useZiele = zieleStore.use

export function setzeZiele(teil: Partial<Pick<Lernziele, 'tagesziel' | 'pruefung'>>) {
  zieleStore.setze({ ...zieleStore.get(), ...teil, t: Date.now() })
}

/** Tage bis zur Prüfung (0 = heute), null ohne Datum oder wenn sie vorbei ist. */
export function tageBis(pruefung: string, jetzt = Date.now()): number | null {
  if (!pruefung) return null
  const [y, m, d] = pruefung.split('-').map(Number)
  const ziel = new Date(y, m - 1, d).getTime()
  const heute = new Date(jetzt).setHours(0, 0, 0, 0)
  const tage = Math.round((ziel - heute) / 86400000)
  return tage < 0 ? null : tage
}
