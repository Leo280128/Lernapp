import { erstelleStore } from './store'
import type { Fach } from '../types'

/** Eigene Kartensets: eine feste Auswahl von Karten, die man immer wieder
 *  am Stück lernt, z.B. die 20 schwersten Vokabeln. Ein Set gehört zu einem
 *  Fach. Jedes Set trägt einen Zeitstempel; beim Abgleich zwischen Geräten
 *  gewinnt die jüngere Fassung. Gelöschte Sets bleiben als `weg` stehen,
 *  damit ein anderes Gerät sie nicht wieder zurückbringt. */
export interface KartenSet {
  fach: string
  name: string
  karten: string[]
  t: number
  weg?: boolean
}

export interface SetsStand {
  sets: Record<string, KartenSet>
}

export const setsStore = erstelleStore<SetsStand>('abi-lernapp:sets:v1', { sets: {} }, (r) => {
  const o = (r ?? {}) as Partial<SetsStand>
  return { sets: o.sets && typeof o.sets === 'object' ? o.sets : {} }
})
export const useSets = setsStore.use

/** Die Sets eines Fachs, ältestes zuerst. */
export function setsVon(s: SetsStand, fach: string): [string, KartenSet][] {
  return Object.entries(s.sets)
    .filter(([, x]) => x.fach === fach && !x.weg)
    .sort(([a], [b]) => (a < b ? -1 : 1))
}

export function findeSet(s: SetsStand, id: string | undefined | null): KartenSet | undefined {
  const x = id ? s.sets[id] : undefined
  return x && !x.weg ? x : undefined
}

function aendere(id: string, f: (x: KartenSet) => KartenSet) {
  const s = setsStore.get()
  const x = s.sets[id]
  if (!x || x.weg) return
  setsStore.setze({ sets: { ...s.sets, [id]: { ...f(x), t: Date.now() } } })
}

/** Neues Set anlegen, optional gleich mit Karten. Gibt die ID zurück. */
export function legeSetAn(fach: string, name: string, karten: string[] = []): string {
  const s = setsStore.get()
  // Die Zeit vorne hält die Sets in der Reihenfolge, in der sie angelegt wurden.
  const id = `set-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 4)}`
  setsStore.setze({ sets: { ...s.sets, [id]: { fach, name: name.trim() || 'Neues Set', karten, t: Date.now() } } })
  return id
}

export function benenneSet(id: string, name: string) {
  if (name.trim()) aendere(id, (x) => ({ ...x, name: name.trim() }))
}

export function loescheSet(id: string) {
  aendere(id, (x) => ({ ...x, karten: [], weg: true }))
}

/** Karte in das Set legen oder wieder herausnehmen. */
export function schalteKarteImSet(id: string, karte: string) {
  aendere(id, (x) => ({
    ...x,
    karten: x.karten.includes(karte) ? x.karten.filter((k) => k !== karte) : [...x.karten, karte],
  }))
}

export const istImSet = (x: KartenSet | undefined, karte: string) => !!x?.karten.includes(karte)

/** Ein Set, wie Listen und Lernrunde es sehen: eigenes oder festes. */
export interface SetEintrag {
  id: string
  name: string
  karten: string[]
  /** Feste Sets kommen aus dem Inhalt (meta.json „setGroesse“) und lassen sich nicht ändern. */
  fest: boolean
  /** Bei festen Sets: das Thema, aus dem sie stammen. */
  thema?: string
}

/** Feste Sets: benannte Sets aus den Themen („sets“), dazu – wenn das Fach
 *  „setGroesse“ hat – jedes Thema der Reihe nach in Stücke zu `setGroesse` Karten,
 *  oder – wenn das Thema `setAnzahl` hat – in so viele gleich große Stücke. */
export function festeSets(fach: Fach): SetEintrag[] {
  const benannt = fach.themen.flatMap((thema) =>
    (thema.sets ?? []).map((s) => ({
      id: `fest-${thema.id}-${s.id}`,
      name: s.titel,
      karten: s.karten,
      fest: true,
      thema: thema.titel,
    })),
  )
  const n = fach.setGroesse
  if (!n) return benannt
  return [...benannt, ...fach.themen.flatMap((thema) => {
    const ids = thema.karten.map((k) => k.id)
    const groesse = thema.setAnzahl ? Math.ceil(ids.length / thema.setAnzahl) : n
    const stuecke = Math.ceil(ids.length / groesse)
    return Array.from({ length: stuecke }, (_, i) => ({
      id: `fest-${thema.id}-${i + 1}`,
      name: stuecke === 1 ? thema.titel : `${thema.titel} ${i + 1}`,
      karten: ids.slice(i * groesse, (i + 1) * groesse),
      fest: true,
      thema: thema.titel,
    }))
  })]
}

export function eigeneSets(s: SetsStand, fach: string): SetEintrag[] {
  return setsVon(s, fach).map(([id, x]) => ({ id, name: x.name, karten: x.karten, fest: false }))
}

/** Ein Set dieses Fachs nach ID, festes oder eigenes. */
export function findeSetIn(fach: Fach, s: SetsStand, id: string | null | undefined): SetEintrag | undefined {
  if (!id) return undefined
  if (id.startsWith('fest-')) return festeSets(fach).find((x) => x.id === id)
  const x = findeSet(s, id)
  return x && x.fach === fach.id ? { id, name: x.name, karten: x.karten, fest: false } : undefined
}
