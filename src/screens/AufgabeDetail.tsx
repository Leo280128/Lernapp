import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Formel, Text } from '../components/Mathe'
import { WebLinks } from '../components/Versuch'
import {
  Bild,
  Kopf,
  knopfPrimaer,
  knopfSekundaer,
  NichtGefunden,
  Quelle,
  SchwierigkeitsPunkte,
  Seite,
  StufenKnoepfe,
} from '../components/ui'
import { findeFach, findeThema } from '../lib/content'
import { MarkeKnopf, NotizFeld } from '../components/Notiz'
import { bewerten, stufeVon, useProgress } from '../lib/progress'

export default function AufgabeDetail() {
  const params = useParams()
  const navigate = useNavigate()
  const progress = useProgress()
  const fach = findeFach(params.fach)
  const thema = findeThema(fach, params.thema)
  const index = thema?.aufgaben.findIndex((a) => a.id === params.aufgabe) ?? -1
  const aufgabe = thema?.aufgaben[index]

  /** Wie viele Lösungsschritte aufgeklappt sind. */
  const [sichtbar, setSichtbar] = useState(0)
  const [bewertet, setBewertet] = useState(false)

  const alleSichtbar = !!aufgabe && sichtbar >= aufgabe.schritte.length
  const naechste = thema?.aufgaben[index + 1]
  const listeUrl = fach && thema ? `/${fach.id}/${thema.id}?tab=aufgaben` : '/'
  const naechsteUrl = naechste && fach && thema ? `/${fach.id}/${thema.id}/aufgabe/${naechste.id}` : listeUrl

  useEffect(() => {
    if (!aufgabe) return
    function taste(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || !aufgabe) return
      if (e.key === 'Escape') return navigate(listeUrl)
      if ((e.key === ' ' || e.key === 'Enter') && !alleSichtbar) {
        e.preventDefault()
        setSichtbar((n) => n + 1)
      } else if (alleSichtbar && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault()
        bewerten(aufgabe.id, Number(e.key) as 1 | 2 | 3)
        setBewertet(true)
      } else if (bewertet && e.key === 'ArrowRight') {
        navigate(naechsteUrl)
      }
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [aufgabe, alleSichtbar, bewertet, navigate, listeUrl, naechsteUrl])

  if (!fach || !thema || !aufgabe) return <NichtGefunden />

  return (
    <Seite>
      <Kopf
        zurueck={listeUrl}
        zurueckText={thema.titel}
        titel={aufgabe.titel}
        unter={`Aufgabe ${index + 1} von ${thema.aufgaben.length}`}
      />

      <div className="-mt-3 mb-6 flex items-center gap-2 text-xs text-muted">
        <SchwierigkeitsPunkte wert={aufgabe.schwierigkeit} />
        {['', 'leicht', 'mittel', 'schwer'][aufgabe.schwierigkeit]}
      </div>

      <p className="leading-relaxed">
        <Text>{aufgabe.aufgabe}</Text>
      </p>
      <Bild pfad={aufgabe.bild} />

      {aufgabe.gegeben && (
        <div className="mt-5 rounded-xl bg-accent-soft px-4 py-3 text-sm leading-relaxed">
          <span className="font-medium">Gegeben: </span>
          <Text>{aufgabe.gegeben}</Text>
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-xs font-medium tracking-wider text-muted uppercase">Lösungsweg</h2>

        <ol className="mt-3">
          {aufgabe.schritte.slice(0, sichtbar).map((s, i) => (
            <li key={i} className="border-l-2 border-line py-2 pl-4">
              <p className="text-sm font-medium">
                <span className="mr-2 text-muted tabular-nums">{i + 1}.</span>
                {s.titel}
              </p>
              {s.inhalt && (
                <p className="mt-1 leading-relaxed text-muted">
                  <Text>{s.inhalt}</Text>
                </p>
              )}
              {s.formel && <Formel tex={s.formel} />}
            </li>
          ))}
        </ol>

        {!alleSichtbar ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setSichtbar((n) => n + 1)} className={knopfPrimaer}>
              {sichtbar === 0 ? 'Ersten Schritt zeigen' : 'Nächster Schritt'}
              <span className="ml-2 font-normal opacity-60 tabular-nums">
                {sichtbar + 1}/{aufgabe.schritte.length}
              </span>
            </button>
            <button type="button" onClick={() => setSichtbar(aufgabe.schritte.length)} className={knopfSekundaer}>
              Alles zeigen
            </button>
          </div>
        ) : (
          <>
            {aufgabe.ergebnis && (
              <div className="mt-4 rounded-xl border border-line bg-surface px-4 py-3">
                <span className="text-xs font-medium tracking-wider text-muted uppercase">Ergebnis</span>
                <p className="mt-1 leading-relaxed">
                  <Text>{aufgabe.ergebnis}</Text>
                </p>
              </div>
            )}

            <div className="mt-10">
              <p className="mb-3 text-sm text-muted">Wie lief es?</p>
              <StufenKnoepfe
                aktuell={stufeVon(progress, aufgabe.id)}
                onWahl={(s) => {
                  bewerten(aufgabe.id, s)
                  setBewertet(true)
                }}
              />
              {bewertet && (
                <Link to={naechsteUrl} className={`${knopfSekundaer} mt-3 w-full`}>
                  {naechste ? 'Nächste Aufgabe' : 'Zurück zur Liste'}
                  <span className="ml-2 hidden font-normal text-muted sm:inline">→</span>
                </Link>
              )}
            </div>
          </>
        )}
      </section>

      <WebLinks links={aufgabe.links} />
      <div className="mt-8 flex items-center gap-2">
        <MarkeKnopf id={aufgabe.id} className="-ml-2" />
        <span className="text-xs text-muted">Merken</span>
      </div>
      <NotizFeld id={aufgabe.id} />
      <Quelle>{aufgabe.quelle}</Quelle>
    </Seite>
  )
}
