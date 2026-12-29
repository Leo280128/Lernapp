import { Link } from 'react-router-dom'
import { kartenItems } from '../lib/content'
import { tageBis, useZiele } from '../lib/einstellungen'
import { datumVon, proTag, serie, useLog } from '../lib/log'
import { useProgress } from '../lib/progress'
import { istFaellig, jetzt } from '../lib/wiederholung'
import { itemId, type Fach, type Thema } from '../types'
import { Magnet } from './Magnet'
import { RundenLink } from './RundenStart'
import { knopfPrimaer } from './ui'

/** Tagesübersicht ganz oben: Ziel, Serie, fällige Wiederholungen, Prüfungs-Countdown. */
export default function HeuteKarte({ fach, themen }: { fach: Fach; themen: Thema[] }) {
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
    <Magnet zug={5} className="mb-4">
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-5">
          <div className="flex min-w-0 items-center gap-5">
            <div className="relative size-[5.5rem] shrink-0" role="img" aria-label={`${heute} von ${ziele.tagesziel} Karten heute`}>
              <svg viewBox="0 0 36 36" className="size-full -rotate-90">
                <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" className="stroke-[var(--track)]" />
                {heute > 0 && (
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    strokeWidth="3"
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray={`${anteil * 100} 100`}
                    className={`${geschafft ? 'stroke-s3' : 'stroke-[var(--pill)]'} transition-[stroke-dasharray] duration-500`}
                  />
                )}
              </svg>
              <span className="absolute inset-0 grid place-items-center text-2xl font-semibold tracking-tight tabular-nums">{heute}</span>
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-semibold tracking-tight">{geschafft ? 'Tagesziel geschafft' : 'Heute'}</h2>
              <p className="mt-0.5 text-sm text-muted">
                {heute} von {ziele.tagesziel} Karten
                {geschafft && heute > ziele.tagesziel ? ` · ${heute - ziele.tagesziel} extra` : ''}
              </p>
            </div>
          </div>
          {faellig > 0 && (
            <Magnet zug={9} className="-m-4 w-[calc(100%+2rem)] p-4 sm:w-auto">
              <RundenLink fach={fach} runde={{ nur: 'faellig' }} weiter={(k, n) => `Fällige: weiter (${k}/${n})`} className={`${knopfPrimaer} w-full`}>
                Fällige wiederholen
              </RundenLink>
            </Magnet>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
          <Wert zahl={aktuell} text={aktuell === 1 ? 'Tag in Folge' : 'Tage in Folge'} />
          <Wert zahl={faellig} text={faellig === 1 ? 'Karte fällig' : 'Karten fällig'} />
          {tageBisPruefung === null ? (
            <Wert zahl="–" text="Prüfung festlegen" to="/einstellungen" />
          ) : tageBisPruefung === 0 ? (
            <Wert zahl="Heute" text="ist die Prüfung" to={`/${fach.id}/statistik`} />
          ) : (
            <Wert zahl={tageBisPruefung} text={`${tageBisPruefung === 1 ? 'Tag' : 'Tage'} bis zur Prüfung`} to={`/${fach.id}/statistik`} />
          )}
        </div>
      </section>
    </Magnet>
  )
}

/** Eine Kennzahl als ruhiges Feld: Zahl groß, Bedeutung klein darunter. */
function Wert({ zahl, text, to }: { zahl: number | string; text: string; to?: string }) {
  const klasse = 'block rounded-[1.1rem] bg-[var(--surface-2)] px-3 py-3 sm:px-4'
  const inhalt = (
    <>
      <span className="block text-xl font-semibold tracking-tight tabular-nums">{zahl}</span>
      <span className="mt-0.5 block text-xs leading-snug text-muted">{text}</span>
    </>
  )
  return to ? (
    <Link to={to} className={`${klasse} transition hover:bg-[var(--surface-3)]`}>
      {inhalt}
    </Link>
  ) : (
    <div className={klasse}>{inhalt}</div>
  )
}
