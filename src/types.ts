/** Selbsteinschätzung: 0 = noch nicht bewertet, 1 = kann ich nicht,
 *  2 = mittelmäßig, 3 = sicher. */
export type Stufe = 0 | 1 | 2 | 3

export type Schwierigkeit = 1 | 2 | 3

/** Verweis auf eine externe Seite, z.B. eine Animation bei LEIFIphysik. */
export interface WebLink {
  titel: string
  url: string
  /** Wird als kleines Etikett angezeigt. */
  art?: 'animation' | 'simulation' | 'versuch' | 'grundwissen' | 'video' | 'aufgaben'
}

export interface Karte {
  id: string
  frage: string
  antwort: string
  /** Für Vokabelkarten: Vorder- und Rückseite in der Gegenrichtung (Deutsch → Englisch). */
  umgekehrt?: { frage: string; antwort: string }
  /** LaTeX ohne Dollarzeichen, z.B. "\vec{E} = \frac{\vec{F}}{q}" */
  formel?: string
  /** Pfad unter /assets/, z.B. "beispiel/skizze.svg" */
  bild?: string
  /** Bild, das schon zur Frage gehört, z.B. ein Stammbaum. */
  frageBild?: string
  tags?: string[]
  links?: WebLink[]
  /** Woher der Inhalt stammt, z.B. "Skript S. 42". Pflicht zum Nachschlagen. */
  quelle: string
}

export interface Loesungsschritt {
  titel: string
  inhalt: string
  formel?: string
}

export interface Aufgabe {
  id: string
  titel: string
  aufgabe: string
  gegeben?: string
  schwierigkeit: Schwierigkeit
  schritte: Loesungsschritt[]
  ergebnis?: string
  bild?: string
  links?: WebLink[]
  quelle: string
}

/** Ein Versuch (oder eine technische Anlage): Wie ist er aufgebaut, wie läuft er ab,
 *  was kommt heraus. Zum Anschauen, ohne Bewertung. */
export interface Versuch {
  id: string
  titel: string
  /** Was der Versuch zeigen oder messen soll. */
  ziel: string
  /** Geräte bzw. Bestandteile. */
  aufbau: string[]
  /** Durchführung in Schritten. */
  ablauf: string[]
  beobachtung?: string
  ergebnis: string
  formel?: string
  bild?: string
  links?: WebLink[]
  quelle: string
}

/** Pflichtbaustein (vom Lehrplan vorgegeben) oder gewählter Wahlpflichtbaustein. */
export type Baustein = 'pflicht' | 'wahlpflicht'

/** Ein Punkt der Lehrplan-Inhalte, optional mit Unterpunkten. Text darf $...$ enthalten. */
export type LehrplanPunkt = string | { text: string; unter: string[] }

/** Was man zum Thema laut Lehrplan können muss. */
export interface Lehrplan {
  quelle: string
  inhalte: LehrplanPunkt[]
  /** Hinweise zur Umsetzung, soweit sie den Umfang festlegen. */
  hinweise?: string[]
}

/** Ein Baustein eines Lernzettels, in der Reihenfolge des Originals. */
export type LernzettelBlock =
  | { art: 'h2' | 'h3' | 'text'; text: string }
  /** Ein Punkt mit „– “ davor ist ein Unterpunkt, „– – “ noch eine Ebene tiefer; „1. “ am Anfang nummeriert. */
  | { art: 'liste'; punkte: string[] }
  | { art: 'tabelle'; kopf: string[]; zeilen: string[][] }
  /** Mit "text" steht eine Bildunterschrift darunter. */
  | { art: 'bild'; bild: string; text?: string }

export interface Thema {
  id: string
  titel: string
  bereich: string
  baustein: Baustein
  /** Einführungsphase: nur zum Wiederholen, standardmäßig nicht ausgewählt. */
  grundlagen?: boolean
  lehrplan?: Lehrplan
  /** Lernzettel zum Lesen; steht dann als erster Reiter vor den Karten. */
  lernzettel?: LernzettelBlock[]
  karten: Karte[]
  /** Alle Karten-IDs samt gelöschter, damit feste Sets beim Löschen nicht verrutschen. */
  alleKarten?: string[]
  aufgaben: Aufgabe[]
  versuche?: Versuch[]
  /** Feste Sets: dieses Thema in genau so viele gleich große Sets teilen statt nach „setGroesse“. */
  setAnzahl?: number
  /** Feste Sets zu einem Unterthema, z.B. CRISPR-Cas. Gelten auch ohne „setGroesse“. */
  sets?: { id: string; titel: string; karten: string[] }[]
}

export interface FachMeta {
  id: string
  titel: string
  /** Platz in der Fächerleiste, kleiner steht weiter links. */
  reihenfolge?: number
  /** Themen-IDs in Lernreihenfolge. */
  themen: string[]
  /** Wenn gesetzt: Jedes Thema wird der Reihe nach in feste Sets mit so vielen Karten geteilt. */
  setGroesse?: number
  /** Feste Sets über alle Themen eines Bereichs, z.B. Ressourcen. Sie haben einen eigenen Lernstand. */
  bereichSets?: { id: string; titel: string; bereich: string }[]
}

export interface Fach {
  id: string
  titel: string
  themen: Thema[]
  setGroesse?: number
  bereichSets?: FachMeta['bereichSets']
}

/** Karte oder Aufgabe, wie sie in Listen und Warteschlangen auftaucht. */
export type LernItem =
  | { art: 'karte'; thema: Thema; karte: Karte }
  | { art: 'aufgabe'; thema: Thema; aufgabe: Aufgabe }

export function itemId(item: LernItem): string {
  return item.art === 'karte' ? item.karte.id : item.aufgabe.id
}

export function itemTitel(item: LernItem): string {
  return item.art === 'karte' ? item.karte.frage : item.aufgabe.titel
}
