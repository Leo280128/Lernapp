import { erstelleStore } from './store'

/** Selbst angelegte Karten und Themen sowie ausgeblendete (gelöschte) Karten.
 *  Jeder Eintrag trägt einen Zeitstempel für den Abgleich zwischen Geräten. */
export interface EigeneKarte {
  fach: string
  thema: string
  frage: string
  antwort: string
  t: number
}
export interface EigenesThema {
  fach: string
  titel: string
  t: number
}
export interface EigeneStand {
  karten: Record<string, EigeneKarte>
  themen: Record<string, EigenesThema>
  /** Geänderte mitgelieferte Karten: Vorder- und Rückseite. */
  geaendert: Record<string, { frage: string; antwort: string; t: number }>
  /** Gelöschte Karten (eigene und mitgelieferte). `an: false` = wiederhergestellt.
   *  Schlüssel „Set|Karte“: nur aus diesem festen Set genommen. */
  weg: Record<string, { an: boolean; t: number }>
}

export const eigeneStore = erstelleStore<EigeneStand>(
  'abi-lernapp:eigene:v1',
  { karten: {}, themen: {}, geaendert: {}, weg: {} },
  (r) => {
    const o = (r ?? {}) as Partial<EigeneStand>
    return { karten: o.karten ?? {}, themen: o.themen ?? {}, geaendert: o.geaendert ?? {}, weg: o.weg ?? {} }
  },
)
export const useEigene = eigeneStore.use

const neueId = (p: string) => `${p}-${crypto.randomUUID().slice(0, 8)}`

export function legeKarteAn(fach: string, thema: string, frage: string, antwort: string): string {
  const s = eigeneStore.get()
  const id = neueId('eigen')
  eigeneStore.setze({ ...s, karten: { ...s.karten, [id]: { fach, thema, frage: frage.trim(), antwort: antwort.trim(), t: Date.now() } } })
  return id
}

/** Eigene oder mitgelieferte Karte ändern. */
export function aendereKarte(id: string, frage: string, antwort: string) {
  const s = eigeneStore.get()
  const neu = { frage: frage.trim(), antwort: antwort.trim(), t: Date.now() }
  const k = s.karten[id]
  eigeneStore.setze(
    k ? { ...s, karten: { ...s.karten, [id]: { ...k, ...neu } } } : { ...s, geaendert: { ...s.geaendert, [id]: neu } },
  )
}

export function loescheKarte(id: string) {
  const s = eigeneStore.get()
  eigeneStore.setze({ ...s, weg: { ...s.weg, [id]: { an: true, t: Date.now() } } })
}

export function stelleKarteWiederHer(id: string) {
  const s = eigeneStore.get()
  eigeneStore.setze({ ...s, weg: { ...s.weg, [id]: { an: false, t: Date.now() } } })
}

export function legeThemaAn(fach: string, titel: string): string {
  const s = eigeneStore.get()
  const id = neueId('eigenes-thema')
  eigeneStore.setze({ ...s, themen: { ...s.themen, [id]: { fach, titel: titel.trim(), t: Date.now() } } })
  return id
}

export function loescheThema(id: string) {
  const s = eigeneStore.get()
  eigeneStore.setze({ ...s, weg: { ...s.weg, [id]: { an: true, t: Date.now() } } })
}

/** Schlüssel in `weg` für eine Karte, die nur aus einem festen Set genommen ist. */
export const imSetWeg = (set: string, karte: string) => `${set}|${karte}`

export const istWeg = (s: EigeneStand, id: string) => !!s.weg[id]?.an
