import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Check } from 'lucide-react'
import HeuteKarte, { kachel, kachelTitel } from '../components/HeuteKarte'
import { Magnet } from '../components/Magnet'
import { FachTitel } from '../components/Navigation'
import { Karte3D, Karte3DEintrag, Karte3DRaster } from '../components/Karte3D'
import { RundenLink, RundenStand, VonVorn } from '../components/RundenStart'
import { Balken, knopfPrimaer, knopfSekundaer, Legende, NichtGefunden, Seite } from '../components/ui'
import { setzeAuswahl, umschalten, useAuswahl } from '../lib/auswahl'
import { checklisteVon } from '../lib/checkliste'
import { alleItems, findeFach, kartenItems } from '../lib/content'
import { legeThemaAn } from '../lib/eigene'
import { useProgress, verteilung } from '../lib/progress'
import { themenOptik } from '../lib/themenoptik'
import { setzeRichtung, useRichtung, type Richtung } from '../lib/richtung'
import { itemId, type Thema } from '../types'

/** Gruppiert in Reihenfolge des ersten Auftretens. */
function gruppiere<T>(liste: T[], schluessel: (x: T) => string): [string, T[]][] {
  const gruppen = new Map<string, T[]>()
  for (const x of liste) gruppen.set(schluessel(x), [...(gruppen.get(schluessel(x)) ?? []), x])
  return [...gruppen]
}

const sachgebiet = (t: Thema) => themenOptik(t.id, t.bereich).titel

function ThemaNeu({ fach }: { fach: string }) {
  const [offen, setOffen] = useState(false)
  const [titel, setTitel] = useState('')
  const navigate = useNavigate()
  if (!offen)
    return (
      <button type="button" onClick={() => setOffen(true)} className={`${knopfSekundaer} mt-6`}>
        + Eigenes Thema
      </button>
    )
  return (
    <form
      className="mt-6 flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!titel.trim()) return
        navigate(`/${fach}/${legeThemaAn(fach, titel)}`)
      }}
    >
      <input
        value={titel}
        onChange={(e) => setTitel(e.target.value)}
        placeholder="Name des Themas"
        autoFocus
        className="min-w-60 rounded-lg border border-line bg-transparent px-3 py-2 text-sm outline-none focus:border-ink"
      />
      <button type="submit" disabled={!titel.trim()} className={`${knopfPrimaer} disabled:opacity-40`}>
        Anlegen
      </button>
      <button type="button" onClick={() => setOffen(false)} className={knopfSekundaer}>
        Abbrechen
      </button>
    </form>
  )
}

export default function Uebersicht() {
  const fach = findeFach(useParams().fach)
  const auswahl = useAuswahl(fach)
  const progress = useProgress()
  const richtung = useRichtung()
  if (!fach) return <NichtGefunden />

  const gewaehlt = new Set(auswahl.map((t) => t.id))
  const anzahlKarten = kartenItems(auswahl).length
  const gesamt = verteilung(progress, alleItems(auswahl).map(itemId))
  const abiThemen = fach.themen.filter((t) => !t.grundlagen)
  const alleAbi = auswahl.length === abiThemen.length && auswahl.every((t) => !t.grundlagen)

  // Nummer innerhalb der Phase (E1, E2, … / Q1, Q2, …)
  const nummer = new Map<string, string>()
  for (const [, themen] of gruppiere(fach.themen, (t) => t.bereich))
    themen.forEach((t, i) => nummer.set(t.id, `${t.grundlagen ? 'E' : 'Q'}${i + 1}`))

  const karte = (t: Thema) => {
    const an = gewaehlt.has(t.id)
    const { thema } = themenOptik(t.id, t.bereich)
    const leer = t.karten.length + t.aufgaben.length === 0
    return (
      <Karte3DEintrag key={t.id}>
        <Karte3D
          titel={t.titel}
          to={`/${fach.id}/${t.id}`}
          thema={thema}
          gedimmt={!an}
          oben={
            <>
              <span className="-ml-0.5 text-[3.25rem] leading-none font-semibold tracking-[-0.06em] text-white/25">{nummer.get(t.id)}</span>
              {t.baustein === 'wahlpflicht' && (
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] tracking-wider uppercase">
                  Wahlpflicht
                </span>
              )}
            </>
          }
          beschreibung={
            leer
              ? t.lernzettel ? 'Lernzettel zum Lesen' : 'Noch kein Material'
              : t.lernzettel
                ? `Lernzettel · ${t.karten.length} Karten`
                : `${t.karten.length} Karten · ${t.aufgaben.length} Aufgaben${t.versuche?.length ? ` · ${t.versuche.length} Versuche` : ''}`
          }
          unten={leer ? undefined : <Balken v={verteilung(progress, alleItems([t]).map(itemId))} spur="bg-white/20" />}
          aktion={
            <button
              type="button"
              role="checkbox"
              aria-checked={an}
              aria-label={`${t.titel} lernen`}
              title={an ? 'Wird mitgelernt' : 'Zum Lernen auswählen'}
              onClick={() => umschalten(fach, t.id)}
              className={`grid size-8 cursor-pointer place-items-center rounded-full ring-1 backdrop-blur-sm transition ${
                an ? 'bg-white text-slate-900 ring-white' : 'bg-white/10 text-transparent ring-white/50 hover:bg-white/20'
              }`}
            >
              <Check className="size-4" strokeWidth={3} />
            </button>
          }
        />
      </Karte3DEintrag>
    )
  }

  const phasen = gruppiere(fach.themen, (t) => t.bereich)

  return (
    <MotionConfig reducedMotion="user">
      <Seite breit>
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 pt-10 pb-8">
          <FachTitel id={fach.id} titel={fach.titel} />
        </header>

        <HeuteKarte fach={fach} themen={auswahl}>
          <Magnet zug={5} className="*:h-full">
            <section className={kachel}>
              <h2 className={kachelTitel}>Weiterlernen</h2>
              <div className="flex flex-1 flex-col justify-center py-5">
                <p className="text-xl font-semibold tracking-tight">
                  {auswahl.length === 0
                    ? 'Kein Thema ausgewählt'
                    : alleAbi
                      ? 'Alle Abi-Themen'
                      : `${auswahl.length} ${auswahl.length === 1 ? 'Thema' : 'Themen'}`}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {anzahlKarten > 0
                    ? 'Gemischt, Lücken zuerst'
                    : auswahl.length === 0
                      ? 'Hake unten die Themen an, die du lernen willst.'
                      : 'In deiner Auswahl gibt es noch keine Karten.'}
                </p>
                {anzahlKarten > 0 && (
                  <>
                    <Balken v={gesamt} className="mt-5 h-2.5" spur="bg-[var(--track)]" />
                    <Legende v={gesamt} className="mt-3" />
                    <p className="flex items-center gap-3 text-sm text-muted tabular-nums">
                      <RundenStand fach={fach} runde={{}} />
                      <VonVorn fach={fach} runde={{}} className="py-1.5 underline hover:text-ink" />
                    </p>
                  </>
                )}
              </div>
              {anzahlKarten > 0 ? (
                <Magnet zug={9} className="-m-4 p-4">
                  <RundenLink fach={fach} runde={{}} weiter={() => 'Weiter'} className={`${knopfPrimaer} w-full`}>
                    Start
                  </RundenLink>
                </Magnet>
              ) : (
                <span className={`${knopfPrimaer} pointer-events-none w-full opacity-40`} aria-disabled="true">
                  Start
                </span>
              )}
            </section>
          </Magnet>
        </HeuteKarte>

        {checklisteVon(fach.id) && (
          <section className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold tracking-tight">Schreib-Checkliste</h2>
              <p className="mt-0.5 text-sm text-muted">Formulierungen zum Abhaken beim Schreiben</p>
            </div>
            <Link to={`/${fach.id}/checkliste`} className={`${knopfSekundaer} min-w-22 shrink-0 sm:min-w-28`}>
              Öffnen
            </Link>
          </section>
        )}

        {fach.themen.some((t) => t.karten.some((k) => k.umgekehrt)) && (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-muted">Vokabeln abfragen:</span>
            <div role="radiogroup" aria-label="Richtung der Vokabelkarten" className="flex rounded-full border border-line p-0.5">
              {(
                [
                  ['vor', 'Englisch → Deutsch'],
                  ['rueck', 'Deutsch → Englisch'],
                  ['gemischt', 'Gemischt'],
                ] as [Richtung, string][]
              ).map(([wert, label]) => (
                <button
                  key={wert}
                  type="button"
                  role="radio"
                  aria-checked={richtung === wert}
                  onClick={() => setzeRichtung(wert)}
                  className={`rounded-full px-3.5 py-1.5 transition ${richtung === wert ? 'bg-ink text-bg' : 'text-muted hover:text-ink'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {fach.themen.length === 0 && <p className="mt-8 text-muted">Noch keine Themen angelegt.</p>}
        <ThemaNeu fach={fach.id} />

        {phasen.map(([bereich, themen]) => {
          const gebiete = gruppiere(themen, sachgebiet)
          const grundlagenPhase = themen.every((t) => t.grundlagen)
          const alleAn = themen.every((t) => gewaehlt.has(t.id))
          // Nur die Themen dieses Abschnitts umschalten, die übrige Auswahl bleibt.
          const schalteAbschnitt = () => {
            const hier = new Set(themen.map((t) => t.id))
            setzeAuswahl(fach, alleAn ? auswahl.filter((t) => !hier.has(t.id)) : [...auswahl, ...themen])
          }
          return (
            <section key={bereich} className="mt-12">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight">
                  {grundlagenPhase ? 'Einführungsphase · Grundlagen üben' : bereich}
                </h2>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={alleAn}
                  aria-label={`Alle Themen in ${bereich} lernen`}
                  title={alleAn ? 'Alle abwählen' : 'Alle auswählen'}
                  onClick={schalteAbschnitt}
                  className={`mr-4 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full ring-1 transition ${
                    alleAn ? 'bg-ink text-bg ring-ink' : 'text-transparent ring-muted/50 hover:ring-muted'
                  }`}
                >
                  <Check className="size-4" strokeWidth={3} />
                </button>
              </div>
              {grundlagenPhase && (
                <p className="mt-1 text-sm text-muted">
                  Nicht direkt Abi-Stoff, aber gut zum Wiederholen. Mit dem Häkchen lernst du sie mit.
                </p>
              )}
              {gebiete.map(([gebiet, liste]) => (
                <div key={gebiet} className="mt-6">
                  {gebiete.length > 1 && (
                    <h3 className="mb-3 text-xs font-medium tracking-wider text-muted uppercase">{gebiet}</h3>
                  )}
                  <Karte3DRaster>{liste.map(karte)}</Karte3DRaster>
                </div>
              ))}
            </section>
          )
        })}
      </Seite>
    </MotionConfig>
  )
}
