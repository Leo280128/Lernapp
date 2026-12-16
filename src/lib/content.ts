import type { Fach, FachMeta, LernItem, Thema } from '../types'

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

function ladeFaecher(): Fach[] {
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
    return { id: meta.id, titel: meta.titel, themen: [...geordnet, ...rest] }
  })
}

export const faecher: Fach[] = ladeFaecher()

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
