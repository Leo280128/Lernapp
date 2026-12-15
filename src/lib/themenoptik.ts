// Darstellung der Themen in der Übersicht: Sachgebiet (Farbe der Karte,
// Zwischenüberschrift) und Symbol. Die Reihenfolge der Themen kommt aus
// meta.json; hier wird nur gruppiert.
//
// Eigene Themen eintragen: Themen-ID → [Sachgebiet, Symbol].
// Symbole: https://lucide.dev/icons (Name in CamelCase importieren).
// Farben: slate, blue, teal, violet, amber, rose (siehe Karte3D.tsx).
// Themen ohne Eintrag landen im Sachgebiet ihres "bereich" (grau, Buch-Symbol).
import {
  BookOpen,
  Brain,
  ClipboardList,
  Dna,
  Factory,
  Flame,
  FlaskConical,
  GitFork,
  Layers,
  Microscope,
  Recycle,
  Scissors,
  Sprout,
  Sun,
  TreeDeciduous,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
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

const OPTIK: Record<string, [Sachgebiet, LucideIcon]> = {
  'lt1-biosysteme': [LT1, Microscope],
  'lt1-biomembranen': [LT1, Layers],
  'lt1-biochemie-enzyme': [LT1, FlaskConical],
  'lt1-zellatmung-gaerung': [LT1, Flame],
  'lt1-verfahren': [LT1, ClipboardList],

  'lt2-molekulargenetik': [LT2, Dna],
  'lt2-gentechnik': [LT2, Scissors],
  'lt2-vielfalt-vererbung': [LT2, Users],
  'lt2-verfahren': [LT2, ClipboardList],

  'lt3-abstammung': [LT3, GitFork],
  'lt3-biodiversitaet': [LT3, Sprout],
  'lt3-verhalten': [LT3, Users],
  'lt3-verfahren': [LT3, ClipboardList],

  'lt4-umweltfaktoren': [LT4, TreeDeciduous],
  'lt4-oekosysteme': [LT4, Recycle],
  'lt4-angewandte-oekologie': [LT4, Factory],
  'lt4-fotosynthese': [LT4, Sun],
  'lt4-verfahren': [LT4, ClipboardList],

  'lt5-neuronen-hormone': [LT5, Zap],
  'lt5-gehirn': [LT5, Brain],
  'lt5-verfahren': [LT5, ClipboardList],
}

export function themenOptik(id: string, bereich: string): { sachgebiet: Sachgebiet; Icon: LucideIcon } {
  const eintrag = OPTIK[id]
  return eintrag
    ? { sachgebiet: eintrag[0], Icon: eintrag[1] }
    : { sachgebiet: { titel: bereich, thema: 'slate' }, Icon: BookOpen }
}
