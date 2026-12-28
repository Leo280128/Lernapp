import { eigeneStore, istWeg, type EigeneStand } from './eigene'
import type { Fach, FachMeta, Karte, LernItem, Thema } from '../types'

// Alle Inhalte werden beim Build eingebunden, damit die App offline vollständig ist.
const metaDateien = import.meta.glob<FachMeta>('../../content/subjects/*/meta.json', {
  eager: true,
  import: 'default',
})
const themaDateien = import.meta.glob<Thema>('../../content/subjects/*/themen/*.json', {
  eager: true,
  import: 'default',
})

function fachIdAusPfad(pfad: string): string {
  const m = pfad.match(/subjects\/([^/]+)\//)
  if (!m) throw new Error(`Unerwarteter Inhaltspfad: ${pfad}`)
  return m[1]
}

function ladeBasis(): Fach[] {
  const themenProFach = new Map<string, Thema[]>()
  for (const [pfad, thema] of Object.entries(themaDateien)) {
    const id = fachIdAusPfad(pfad)
    themenProFach.set(id, [...(themenProFach.get(id) ?? []), thema])
  }

  const sortiert = Object.entries(metaDateien).sort(
    ([, a], [, b]) => (a.reihenfolge ?? 99) - (b.reihenfolge ?? 99) || a.titel.localeCompare(b.titel),
  )
  return sortiert.map(([pfad, meta]) => {
    const vorhanden = themenProFach.get(fachIdAusPfad(pfad)) ?? []
    const nachId = new Map(vorhanden.map((t) => [t.id, t]))
    // Reihenfolge aus meta.json; Themen ohne Eintrag dort hängen hinten an.
    const geordnet = meta.themen.flatMap((id) => nachId.get(id) ?? [])
    const rest = vorhanden.filter((t) => !meta.themen.includes(t.id))
    return {
      id: meta.id,
      titel: meta.titel,
      themen: [...geordnet, ...rest],
      setGroesse: meta.setGroesse,
      bereichSets: meta.bereichSets,
    }
  })
}

const basis: Fach[] = ladeBasis()

/** Mitgelieferte Karte mit den eigenen Änderungen. Bei Vokabeln wird die
 *  Gegenrichtung mitgeführt: Übersetzung, Wort und Beispielsatz stehen dort auch. */
function mitAenderung(k: Karte, e: EigeneStand): Karte {
  const neu = e.geaendert[k.id]
  if (!neu) return k
  const { frage, antwort } = neu
  if (!k.umgekehrt) return { ...k, frage, antwort }
  const [deutsch, ...rest] = antwort.split(/\n\s*\n/)
  return {
    ...k,
    frage,
    antwort,
    umgekehrt: {
      frage: [deutsch, ...k.umgekehrt.frage.split('\n\n').slice(1)].join('\n\n'),
      antwort: [frage, ...rest.filter((x) => x.startsWith('Beispiel'))].join('\n\n'),
    },
  }
}

/** Mitgelieferte Inhalte plus eigene Karten/Themen, abzüglich gelöschter Karten.
 *  Das Array bleibt dasselbe Objekt und wird bei Änderungen neu gefüllt. */
export const faecher: Fach[] = []
let gebautFuer: EigeneStand | null = null

export function aktualisiereInhalt(e: EigeneStand = eigeneStore.get()) {
  if (gebautFuer === e) return
  gebautFuer = e
  faecher.length = 0
  for (const f of basis) {
    const themen: Thema[] = f.themen
      .filter((t) => !istWeg(e, t.id))
      .map((t) => ({
        ...t,
        alleKarten: [
          ...t.karten.map((k) => k.id),
          ...Object.entries(e.karten)
            .filter(([, k]) => k.fach === f.id && k.thema === t.id)
            .sort(([, a], [, b]) => a.t - b.t)
            .map(([id]) => id),
        ],
        karten: [
          ...t.karten.filter((k) => !istWeg(e, k.id)).map((k) => mitAenderung(k, e)),
          ...Object.entries(e.karten)
            .filter(([id, k]) => k.fach === f.id && k.thema === t.id && !istWeg(e, id))
            .sort(([, a], [, b]) => a.t - b.t)
            .map(([id, k]) => ({ id, frage: k.frage, antwort: k.antwort, quelle: 'Eigene Karte', tags: ['eigen'] })),
        ],
      }))
    for (const [id, th] of Object.entries(e.themen).sort(([, a], [, b]) => a.t - b.t)) {
      if (th.fach !== f.id || istWeg(e, id)) continue
      themen.push({
        id,
        titel: th.titel,
        bereich: 'Eigene Themen',
        baustein: 'pflicht',
        karten: Object.entries(e.karten)
          .filter(([kid, k]) => k.thema === id && !istWeg(e, kid))
          .sort(([, a], [, b]) => a.t - b.t)
          .map(([kid, k]) => ({ id: kid, frage: k.frage, antwort: k.antwort, quelle: 'Eigene Karte', tags: ['eigen'] })),
        aufgaben: [],
      })
    }
    faecher.push({ ...f, themen })
  }
}
aktualisiereInhalt()

/** Alles, was gelöscht oder aus einem festen Set genommen ist, zum Zurückholen. */
export function entfernteKarten(e: EigeneStand): { key: string; frage: string; ausSet: boolean }[] {
  const mitgeliefert = new Map(basis.flatMap((f) => f.themen.flatMap((t) => t.karten.map((k) => [k.id, k] as const))))
  return Object.entries(e.weg)
    .filter(([, w]) => w.an)
    .sort(([, a], [, b]) => b.t - a.t)
    .flatMap(([key]) => {
      const id = key.split('|').at(-1)!
      const frage = (e.karten[id] ?? e.geaendert[id] ?? mitgeliefert.get(id))?.frage
      return frage ? [{ key, frage, ausSet: key.includes('|') }] : []
    })
}

export function findeFach(id: string | undefined): Fach | undefined {
  return faecher.find((f) => f.id === id)
}

export function findeThema(fach: Fach | undefined, id: string | undefined): Thema | undefined {
  return fach?.themen.find((t) => t.id === id)
}

export function kartenItems(themen: Thema[]): LernItem[] {
  return themen.flatMap((thema) => thema.karten.map((karte) => ({ art: 'karte' as const, thema, karte })))
}

export function aufgabenItems(themen: Thema[]): LernItem[] {
  return themen.flatMap((thema) =>
    thema.aufgaben.map((aufgabe) => ({ art: 'aufgabe' as const, thema, aufgabe })),
  )
}

export function alleItems(themen: Thema[]): LernItem[] {
  return [...kartenItems(themen), ...aufgabenItems(themen)]
}
