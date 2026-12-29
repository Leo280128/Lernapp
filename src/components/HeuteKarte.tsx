import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { kartenItems } from '../lib/content'
import { tageBis, useZiele } from '../lib/einstellungen'
import { datumVon, proTag, serie, useLog } from '../lib/log'
import { useProgress } from '../lib/progress'
import { istFaellig, jetzt } from '../lib/wiederholung'
import { itemId, type Fach, type Thema } from '../types'
import { Magnet } from './Magnet'
import { RundenLink } from './RundenStart'
import { knopfSekundaer } from './ui'

export const kachel = 'flex h-full flex-col rounded-2xl border border-line bg-surface p-5 sm:p-6'
export const kachelTitel = 'text-[0.95rem] font-semibold tracking-tight'

/** Übersicht ganz oben, zweispaltig wie im Lern-Tracker: links das Tagesziel, rechts
 *  `children` (Weiterlernen), darunter über beide Spalten Serie, Fällige und Countdown. */
export default function HeuteKarte({ fach, themen, children }: { fach: Fach; themen: Thema[]; children: ReactNode }) {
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
    <div className="grid gap-4 md:grid-cols-[1.35fr_1fr]">
      <Magnet zug={5} className="*:h-full">
        <section className={kachel}>
          <h2 className={kachelTitel}>Tagesziel</h2>
          <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
            <div className="relative size-40" role="img" aria-label={`${heute} von ${ziele.tagesziel} Karten heute`}>
              <svg viewBox="0 0 36 36" className="size-full -rotate-90">
                <circle cx="18" cy="18" r="16.5" fill="none" strokeWidth="2.25" className="stroke-[var(--track)]" />
                {heute > 0 && (
                  <circle
                    cx="18"
                    cy="18"
                    r="16.5"
                    fill="none"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray={`${anteil * 100} 100`}
                    className={`${geschafft ? 'stroke-s3' : 'stroke-[var(--pill)]'} transition-[stroke-dasharray] duration-500`}
                  />
                )}
              </svg>
              <div className="absolute inset-0 grid place-content-center">
                <span className="text-4xl font-semibold tracking-tight tabular-nums">{heute}</span>
                <span className="text-xs text-muted tabular-nums">von {ziele.tagesziel} Karten</span>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">
              {geschafft
                ? heute > ziele.tagesziel
                  ? `Ziel erreicht, ${heute - ziele.tagesziel} darüber`
                  : 'Ziel erreicht'
                : `noch ${ziele.tagesziel - heute}`}
            </p>
          </div>
          {faellig > 0 && (
            <RundenLink fach={fach} runde={{ nur: 'faellig' }} weiter={(k, n) => `Fällige: weiter (${k}/${n})`} className={`${knopfSekundaer} w-full`}>
              Fällige wiederholen
            </RundenLink>
          )}
        </section>
      </Magnet>

      {children}

      <section className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface py-4 md:col-span-2">
        <Wert zahl={aktuell} text={aktuell === 1 ? 'Tag in Folge' : 'Tage in Folge'} />
        <Wert zahl={faellig} text={faellig === 1 ? 'Karte fällig' : 'Karten fällig'} />
        {tageBisPruefung === null ? (
          <Wert zahl="–" text="Prüfung festlegen" to="/einstellungen" />
        ) : tageBisPruefung === 0 ? (
          <Wert zahl="Heute" text="ist die Prüfung" to={`/${fach.id}/statistik`} />
        ) : (
          <Wert zahl={tageBisPruefung} text={`${tageBisPruefung === 1 ? 'Tag' : 'Tage'} bis zur Prüfung`} to={`/${fach.id}/statistik`} />
        )}
      </section>
    </div>
  )
}

/** Eine Kennzahl: Zahl groß, Bedeutung klein darunter. */
function Wert({ zahl, text, to }: { zahl: number | string; text: string; to?: string }) {
  const klasse = 'block px-4 sm:px-6'
  const inhalt = (
    <>
      <span className="block text-xl font-semibold tracking-tight tabular-nums">{zahl}</span>
      <span className="mt-0.5 block text-xs leading-snug text-muted">{text}</span>
    </>
  )
  return to ? (
    <Link to={to} className={`${klasse} transition hover:opacity-70`}>
      {inhalt}
    </Link>
  ) : (
    <div className={klasse}>{inhalt}</div>
  )
}
