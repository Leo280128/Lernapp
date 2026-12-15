import type { Stufe } from '../types'

/** Beschriftung und Farben der vier Stufen. Klassen stehen hier als
 *  vollständige Literale, damit Tailwind sie beim Build findet. */
export const STUFEN: Record<Stufe, { label: string; kurz: string; punkt: string; text: string; aktiv: string }> = {
  0: { label: 'Neu', kurz: 'neu', punkt: 'bg-s0', text: 'text-muted', aktiv: '' },
  1: { label: 'Kann ich nicht', kurz: 'kann ich nicht', punkt: 'bg-s1', text: 'text-s1', aktiv: 'border-s1 bg-s1/10' },
  2: { label: 'Mittelmäßig', kurz: 'mittel', punkt: 'bg-s2', text: 'text-s2', aktiv: 'border-s2 bg-s2/10' },
  3: { label: 'Sicher', kurz: 'sicher', punkt: 'bg-s3', text: 'text-s3', aktiv: 'border-s3 bg-s3/10' },
}

/** Reihenfolge im Fortschrittsbalken: Gesichertes links, Offenes rechts. */
export const BALKEN_REIHENFOLGE: Stufe[] = [3, 2, 1, 0]
