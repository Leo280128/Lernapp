import { useSyncExternalStore } from 'react'
import type { Fach, Thema } from '../types'

/** Welche Themen pro Fach gerade gelernt werden. Gilt für „Weiterlernen“ und
 *  die Schwachstellen. Liegt wie der Lernstand nur auf diesem Gerät. */

const KEY = 'abi-lernapp:auswahl:v2'

/** Pro Fach nur die Themen, die vom Standard abweichen (an/aus). Standard:
 *  Abi-Themen an, Grundlagen der Einführungsphase aus. So sind neu
 *  hinzukommende Themen automatisch richtig eingestellt. */
type Abweichungen = Record<string, Record<string, boolean>>

function lesen(): Abweichungen {
  try {
    const roh = localStorage.getItem(KEY)
    return roh ? (JSON.parse(roh) as Abweichungen) : {}
  } catch {
    return {}
  }
}

let stand: Abweichungen = lesen()
const zuhoerer = new Set<() => void>()

function speichern(neu: Abweichungen) {
  stand = neu
  localStorage.setItem(KEY, JSON.stringify(neu))
  zuhoerer.forEach((f) => f())
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    stand = lesen()
    zuhoerer.forEach((f) => f())
  }
})

function abonnieren(f: () => void) {
  zuhoerer.add(f)
  return () => zuhoerer.delete(f)
}

const standardAn = (t: Thema) => !t.grundlagen

function istAn(s: Abweichungen, fach: Fach, t: Thema): boolean {
  return s[fach.id]?.[t.id] ?? standardAn(t)
}

function ausgewaehlt(fach: Fach, s: Abweichungen): Thema[] {
  return fach.themen.filter((t) => istAn(s, fach, t))
}

/** Aktuell ausgewählte Themen eines Fachs (reaktiv). */
export function useAuswahl(fach: Fach | undefined): Thema[] {
  const s = useSyncExternalStore(abonnieren, () => stand)
  return fach ? ausgewaehlt(fach, s) : []
}

/** Aktuelle Auswahl ohne Abo, z.B. beim Start einer Lernrunde. */
export function aktuelleAuswahl(fach: Fach): Thema[] {
  return ausgewaehlt(fach, stand)
}

/** Genau diese Themen auswählen, alle anderen abwählen. */
export function setzeAuswahl(fach: Fach, themen: Thema[]) {
  const an = new Set(themen.map((t) => t.id))
  const abw: Record<string, boolean> = {}
  for (const t of fach.themen) if (an.has(t.id) !== standardAn(t)) abw[t.id] = an.has(t.id)
  speichern({ ...stand, [fach.id]: abw })
}

export function umschalten(fach: Fach, themaId: string) {
  const t = fach.themen.find((x) => x.id === themaId)
  if (!t) return
  const neu = !istAn(stand, fach, t)
  const abw = { ...stand[fach.id] }
  if (neu === standardAn(t)) delete abw[themaId]
  else abw[themaId] = neu
  speichern({ ...stand, [fach.id]: abw })
}
