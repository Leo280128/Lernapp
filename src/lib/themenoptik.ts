// Darstellung der Themen in der Übersicht: Sachgebiet (Farbe der Karte,
// Zwischenüberschrift). Die Reihenfolge der Themen kommt aus meta.json; hier
// wird nur gruppiert.
//
// Eigene Themen eintragen: Themen-ID → Sachgebiet.
// Farben: slate, blue, teal, violet, amber, rose (siehe Karte3D.tsx).
// Themen ohne Eintrag landen im Sachgebiet ihres "bereich" (Farbe siehe unten, sonst grau).
import type { KartenThema } from '../components/Karte3D'

interface Sachgebiet {
  titel: string
  thema: KartenThema
}

// Ein Sachgebiet pro Leitthema; der Titel steht schon als Abschnittsüberschrift (bereich).
const LT1: Sachgebiet = { titel: 'Leben und Energie', thema: 'amber' }
const LT2: Sachgebiet = { titel: 'Genetische Grundlagen des Lebens', thema: 'violet' }
const LT3: Sachgebiet = { titel: 'Entstehung und Entwicklung des Lebens', thema: 'rose' }
const LT4: Sachgebiet = { titel: 'Lebewesen in ihrer Umwelt', thema: 'teal' }
const LT5: Sachgebiet = { titel: 'Informationsverarbeitung in Lebewesen', thema: 'blue' }

const OPTIK: Record<string, Sachgebiet> = {
  'lt1-biosysteme': LT1,
  'lt1-biomembranen': LT1,
  'lt1-biochemie-enzyme': LT1,
  'lt1-zellatmung-gaerung': LT1,
  'lt1-verfahren': LT1,

  'lt2-molekulargenetik': LT2,
  'lt2-gentechnik': LT2,
  'lt2-vielfalt-vererbung': LT2,
  'lt2-verfahren': LT2,

  'lt3-abstammung': LT3,
  'lt3-biodiversitaet': LT3,
  'lt3-verhalten': LT3,
  'lt3-verfahren': LT3,

  'lt4-umweltfaktoren': LT4,
  'lt4-oekosysteme': LT4,
  'lt4-angewandte-oekologie': LT4,
  'lt4-fotosynthese': LT4,
  'lt4-verfahren': LT4,

  'lt5-neuronen-hormone': LT5,
  'lt5-gehirn': LT5,
  'lt5-verfahren': LT5,
}

// Alle anderen Fächer: eine Farbe pro "bereich", Nachbarn verschieden.
const BEREICH_FARBE: Record<string, KartenThema> = {
  // Erdkunde und Erdkunde alt
  'Wirtschaft': 'amber',
  'Stadt und Land': 'teal',
  'Ressourcen': 'rose',
  'Raumplanung': 'blue',
  'Geofaktoren · Klima': 'blue',
  'Raum und Gesellschaft': 'violet',
  'Ökozonen und ihre Nutzung': 'teal',
  // Englisch
  'Writing · Linking Words': 'blue',
  'Analysis · Stylistic Devices': 'violet',
  'Prüfung & Skills': 'slate',
  'United Kingdom': 'rose',
  'USA': 'amber',
  'Society, Science & Media': 'teal',
  'Colonial & postcolonial stories': 'amber',
  'Detective stories': 'violet',
  'Comparing': 'blue',
}

export function themenOptik(id: string, bereich: string): Sachgebiet {
  return OPTIK[id] ?? { titel: bereich, thema: BEREICH_FARBE[bereich] ?? 'slate' }
}
