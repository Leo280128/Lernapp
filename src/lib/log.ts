import { erstelleStore } from './store'
import type { Stufe } from '../types'

/** Wie viele Karten und Aufgaben pro Tag bewertet wurden. Ein Eintrag pro Tag
 *  und Gerät (Schlüssel „Datum|Gerät“), damit zwei Geräte am selben Tag beim
 *  Abgleich nichts überschreiben, sondern addiert werden. */
export interface Tag {
  /** Bewertungen insgesamt */
  n: number
  /** davon sicher / mittel / kann ich nicht */
  s: number
  m: number
  k: number
}
export type Log = Record<string, Tag>

export const logStore = erstelleStore<Log>('abi-lernapp:log:v1', {})
export const useLog = logStore.use

function geraeteId(): string {
  try {
    let id = localStorage.getItem('abi-lernapp:geraet')
    if (!id) {
      id = Math.random().toString(36).slice(2, 8)
      localStorage.setItem('abi-lernapp:geraet', id)
    }
    return id
  } catch {
    return 'x'
  }
}
export const GERAET = geraeteId()

export function datumVon(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function zaehleBewertung(stufe: Exclude<Stufe, 0>, jetzt = Date.now()) {
  const key = `${datumVon(jetzt)}|${GERAET}`
  const alt = logStore.get()[key] ?? { n: 0, s: 0, m: 0, k: 0 }
  logStore.setze({
    ...logStore.get(),
    [key]: {
      n: alt.n + 1,
      s: alt.s + (stufe === 3 ? 1 : 0),
      m: alt.m + (stufe === 2 ? 1 : 0),
      k: alt.k + (stufe === 1 ? 1 : 0),
    },
  })
}

/** Alle Geräte zusammengezählt, pro Datum. */
export function proTag(log: Log): Record<string, Tag> {
  const aus: Record<string, Tag> = {}
  for (const [key, t] of Object.entries(log)) {
    const datum = key.split('|')[0]
    const a = (aus[datum] ??= { n: 0, s: 0, m: 0, k: 0 })
    a.n += t.n
    a.s += t.s
    a.m += t.m
    a.k += t.k
  }
  return aus
}

const tagNummer = (datum: string) => {
  const [y, m, d] = datum.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86400000)
}

/** Aktuelle Serie (heute noch offen zählt nicht als Abbruch) und Rekord. */
export function serie(tage: Record<string, Tag>, heute = datumVon(Date.now())) {
  const nummern = new Set(Object.entries(tage).filter(([, t]) => t.n > 0).map(([d]) => tagNummer(d)))
  let aktuell = 0
  let tag = tagNummer(heute)
  if (!nummern.has(tag)) tag -= 1
  while (nummern.has(tag)) {
    aktuell++
    tag--
  }
  let rekord = 0
  let lauf = 0
  let vorher = -Infinity
  for (const n of [...nummern].sort((a, b) => a - b)) {
    lauf = n === vorher + 1 ? lauf + 1 : 1
    rekord = Math.max(rekord, lauf)
    vorher = n
  }
  return { aktuell, rekord }
}
