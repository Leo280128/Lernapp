import { Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { kartenItems } from '../lib/content'
import { tageBis, useZiele } from '../lib/einstellungen'
import { datumVon, proTag, serie, useLog } from '../lib/log'
import { useProgress } from '../lib/progress'
import { istFaellig, jetzt } from '../lib/wiederholung'
import { itemId, type Thema } from '../types'
import { knopfPrimaer } from './ui'

/** Tagesübersicht ganz oben: Ziel, Serie, fällige Wiederholungen, Prüfungs-Countdown. */
export default function HeuteKarte({ fachId, themen }: { fachId: string; themen: Thema[] }) {
  const log = useLog()
  const progress = useProgress()
  const ziele = useZiele()

  const tage = proTag(log)
  const heute = tage[datumVon(jetzt())]?.n ?? 0
  const { aktuell } = serie(tage)
  const faellig = kartenItems(themen).filter((i) => istFaellig(progress[itemId(i)])).length
  const tageBisPruefung = tageBis(ziele.pruefung)
  const anteil = Math.min(1, heute / Math.max(1, ziele.tagesziel))
  const geschafft = heute >= ziele.tagesziel

  return (
    <section className="mb-4 rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center gap-5">
        <div className="relative size-[4.5rem] shrink-0" role="img" aria-label={`${heute} von ${ziele.tagesziel} Karten heute`}>
          <svg viewBox="0 0 36 36" className="size-full -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-s0/60" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              strokeWidth="3.5"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${anteil * 100} 100`}
              className={`${geschafft ? 'stroke-s3' : 'stroke-ink'} transition-[stroke-dasharray] duration-500`}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-lg font-semibold tabular-nums">{heute}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-medium">{geschafft ? 'Tagesziel geschafft' : 'Heute'}</h2>
          <p className="text-sm text-muted">
            {heute} von {ziele.tagesziel} Karten
            {geschafft && heute > ziele.tagesziel ? ` · ${heute - ziele.tagesziel} extra` : ''}
          </p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted">
            <Flame className={`size-4 ${aktuell > 0 ? 'text-s2' : ''}`} fill={aktuell > 0 ? 'currentColor' : 'none'} />
            {aktuell > 0 ? `${aktuell} ${aktuell === 1 ? 'Tag' : 'Tage'} in Folge` : 'Noch keine Serie'}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        <div>
          <p>
            <span className="font-medium tabular-nums">{faellig}</span>{' '}
            <span className="text-muted">{faellig === 1 ? 'Karte fällig zur Wiederholung' : 'Karten fällig zur Wiederholung'}</span>
          </p>
          <p className="mt-0.5 text-muted">
            {tageBisPruefung === null ? (
              <Link to="/einstellungen" className="hover:text-ink hover:underline">
                Prüfungsdatum festlegen für den Countdown
              </Link>
            ) : tageBisPruefung === 0 ? (
              'Heute ist die Prüfung'
            ) : (
              <Link to={`/${fachId}/statistik`} className="hover:text-ink hover:underline">
                Noch {tageBisPruefung} {tageBisPruefung === 1 ? 'Tag' : 'Tage'} bis zur Prüfung
              </Link>
            )}
          </p>
        </div>
        {faellig > 0 ? (
          <Link to={`/${fachId}/lernen?nur=faellig`} className={knopfPrimaer}>
            Fällige wiederholen
          </Link>
        ) : (
          <span className="text-muted">Heute nichts fällig</span>
        )}
      </div>
    </section>
  )
}
