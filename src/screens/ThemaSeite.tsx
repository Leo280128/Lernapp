import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LernzettelAnsicht } from '../components/Lernzettel'
import { Formel, Text } from '../components/Mathe'
import { MarkeKnopf, NotizFeld, NotizHinweis } from '../components/Notiz'
import { VersuchListe, WebLinks } from '../components/Versuch'
import { RundenLink, VonVorn } from '../components/RundenStart'
import {
  Balken,
  BausteinMarke,
  Bild,
  Kopf,
  knopfPrimaer,
  knopfSekundaer,
  Legende,
  NichtGefunden,
  Punkt,
  Quelle,
  SchwierigkeitsPunkte,
  Seite,
} from '../components/ui'
import { findeFach, findeThema } from '../lib/content'
import { legeKarteAn, loescheKarte, loescheThema } from '../lib/eigene'
import { stufeVon, useProgress, verteilung } from '../lib/progress'
import { istFaellig } from '../lib/wiederholung'
import type { Lehrplan } from '../types'

const feld = 'w-full rounded-lg border border-line bg-transparent px-3 py-2 text-sm outline-none focus:border-ink'

/** Formular für eine eigene Karte; bleibt nach dem Speichern offen für die nächste. */
function KarteNeu({ fach, thema }: { fach: string; thema: string }) {
  const [offen, setOffen] = useState(false)
  const [frage, setFrage] = useState('')
  const [antwort, setAntwort] = useState('')
  if (!offen)
    return (
      <button type="button" onClick={() => setOffen(true)} className={knopfSekundaer}>
        + Eigene Karte
      </button>
    )
  const ok = frage.trim() !== '' && antwort.trim() !== ''
  return (
    <form
      className="mt-1 w-full rounded-xl border border-line p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok) return
        legeKarteAn(fach, thema, frage, antwort)
        setFrage('')
        setAntwort('')
      }}
    >
      <label className="block text-xs text-muted">
        Vorderseite (Frage)
        <textarea value={frage} onChange={(e) => setFrage(e.target.value)} rows={2} className={`${feld} mt-1`} autoFocus />
      </label>
      <label className="mt-3 block text-xs text-muted">
        Rückseite (Antwort)
        <textarea value={antwort} onChange={(e) => setAntwort(e.target.value)} rows={3} className={`${feld} mt-1`} />
      </label>
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={!ok} className={`${knopfPrimaer} disabled:opacity-40`}>
          Karte speichern
        </button>
        <button type="button" onClick={() => setOffen(false)} className={knopfSekundaer}>
          Fertig
        </button>
      </div>
    </form>
  )
}

type Tab = 'lernzettel' | 'karten' | 'aufgaben' | 'versuche' | 'lehrplan'

export default function ThemaSeite() {
  const params = useParams()
  const fach = findeFach(params.fach)
  const thema = findeThema(fach, params.thema)
  const [sp, setSp] = useSearchParams()
  const progress = useProgress()
  const navigate = useNavigate()
  if (!fach || !thema) return <NichtGefunden />
  const eigenesThema = thema.id.startsWith('eigenes-thema-')

  // Ohne Inhalte ist der Lehrplan das Einzige, was es zu sehen gibt.
  const lernzettel = thema.lernzettel
  const standard: Tab = lernzettel ? 'lernzettel' : !eigenesThema && thema.karten.length === 0 && thema.aufgaben.length === 0 ? 'lehrplan' : 'karten'
  const gewuenscht = sp.get('tab')
  const versuche = thema.versuche ?? []
  const tabs: [Tab, string, number | null][] = [
    ...(lernzettel ? [['lernzettel', 'Lernzettel', null] as [Tab, string, null]] : []),
    ['karten', 'Karten', thema.karten.length],
    ...(lernzettel && thema.aufgaben.length === 0 ? [] : [['aufgaben', 'Aufgaben', thema.aufgaben.length] as [Tab, string, number]]),
    ...(versuche.length > 0 ? [['versuche', 'Versuche', versuche.length] as [Tab, string, number]] : []),
    ...(lernzettel && !thema.lehrplan ? [] : [['lehrplan', 'Lehrplan', null] as [Tab, string, null]]),
  ]
  const tab: Tab = tabs.find(([id]) => id === gewuenscht)?.[0] ?? standard
  const vKarten = verteilung(progress, thema.karten.map((k) => k.id))
  const vAufgaben = verteilung(progress, thema.aufgaben.map((a) => a.id))
  const schwacheKarten = vKarten[1] + vKarten[2]
  const faelligeKarten = thema.karten.filter((k) => istFaellig(progress[k.id])).length

  return (
    <Seite breit>
      <Kopf
        zurueck={`/${fach.id}`}
        zurueckText={fach.titel}
        titel={thema.titel}
        unter={
          <>
            {thema.bereich}
            {(!lernzettel || thema.lehrplan) && <> · {thema.baustein === 'pflicht' ? 'Pflichtbaustein' : <BausteinMarke className="align-[0.1em]" />}</>}
          </>
        }
      />

      <div role="tablist" className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-s0/40 p-1 [scrollbar-width:none]">
        {tabs.map(([id, label, n]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setSp(id === standard ? {} : { tab: id }, { replace: true })}
            className={`h-9 rounded-lg font-medium transition ${tabs.length > 4 ? 'shrink-0 grow px-1.5 text-[13px] sm:text-sm' : 'min-w-0 flex-1 truncate px-1 text-sm'} ${
              tab === id ? 'bg-surface shadow-[0_0_0_1px_var(--c-line)]' : 'text-muted hover:text-ink'
            }`}
          >
            {label}
            {n !== null && <span className="ml-1 hidden text-muted tabular-nums min-[420px]:inline">{n}</span>}
          </button>
        ))}
      </div>

      {tab === 'lernzettel' && lernzettel ? (
        <LernzettelAnsicht bloecke={lernzettel} />
      ) : tab === 'lehrplan' ? (
        <LehrplanAnsicht lehrplan={thema.lehrplan} />
      ) : tab === 'versuche' ? (
        <VersuchListe versuche={versuche} />
      ) : tab === 'karten' ? (
        <>
          {thema.karten.length > 0 ? (
            <>
              <Balken v={vKarten} />
              <Legende v={vKarten} className="mt-2.5" />
              <div className="mt-5 flex flex-wrap gap-2">
                <RundenLink fach={fach} runde={{ thema: thema.id }} weiter={(k, n) => `Weiter bei Karte ${k} von ${n}`} className={knopfPrimaer}>
                  Karten lernen
                </RundenLink>
                <VonVorn fach={fach} runde={{ thema: thema.id }} />
                {faelligeKarten > 0 && (
                  <RundenLink fach={fach} runde={{ thema: thema.id, nur: 'faellig' }} weiter={(k, n) => `Fällig: weiter (${k}/${n})`} className={knopfSekundaer}>
                    Fällig ({faelligeKarten})
                  </RundenLink>
                )}
                {schwacheKarten > 0 && (
                  <RundenLink fach={fach} runde={{ thema: thema.id, nur: 'schwach' }} weiter={(k, n) => `Schwache: weiter (${k}/${n})`} className={knopfSekundaer}>
                    Nur Schwache ({schwacheKarten})
                  </RundenLink>
                )}
                {vKarten[0] > 0 && (
                  <RundenLink fach={fach} runde={{ thema: thema.id, nur: 'neu' }} weiter={(k, n) => `Neue: weiter (${k}/${n})`} className={knopfSekundaer}>
                    Nur Neue ({vKarten[0]})
                  </RundenLink>
                )}
                {thema.karten.length >= 4 && (
                  <Link to={`/${fach.id}/spielen?thema=${thema.id}`} className={knopfSekundaer}>
                    Spielen
                  </Link>
                )}
                <KarteNeu fach={fach.id} thema={thema.id} />
              </div>
            </>
          ) : (
            <>
              <p className="mb-4 text-muted">Zu diesem Thema gibt es noch keine Karten.</p>
              <KarteNeu fach={fach.id} thema={thema.id} />
            </>
          )}
          {eigenesThema && (
            <button
              type="button"
              className="mt-4 block cursor-pointer text-xs text-muted underline hover:text-ink"
              onClick={() => {
                if (confirm(`Das Thema „${thema.titel}“ mit allen Karten löschen?`)) {
                  loescheThema(thema.id)
                  navigate(`/${fach.id}`)
                }
              }}
            >
              Dieses Thema löschen
            </button>
          )}

          <ul className="mt-8">
            {thema.karten.map((k) => (
              <li key={k.id} className="border-b border-line last:border-0">
                <details className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
                    <Punkt stufe={stufeVon(progress, k.id)} className="mt-[0.45rem]" />
                    <Text className="flex-1">{k.frage}</Text>
                    <NotizHinweis id={k.id} />
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="mt-1 shrink-0 text-muted transition group-open:rotate-180">
                      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </summary>
                  <div className="pt-3 pl-5 text-muted">
                    <Bild pfad={k.frageBild} />
                    <Text className="whitespace-pre-line">{k.antwort}</Text>
                    {k.formel && <Formel tex={k.formel} className="text-ink" />}
                    <Bild pfad={k.bild} />
                    <WebLinks links={k.links} />
                    <div className="mt-3 flex items-center gap-2">
                      <MarkeKnopf id={k.id} className="-ml-2" />
                      <span className="text-xs">Merken</span>
                    </div>
                    <NotizFeld id={k.id} />
                    <button
                      type="button"
                      className="mt-3 cursor-pointer text-xs underline hover:text-ink"
                      onClick={() => {
                        if (confirm('Diese Karte ganz aus der App löschen? In den Einstellungen kannst du sie zurückholen.'))
                          loescheKarte(k.id)
                      }}
                    >
                      Karte löschen
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {thema.aufgaben.length > 0 ? (
            <>
              <Balken v={vAufgaben} />
              <Legende v={vAufgaben} className="mt-2.5" />
            </>
          ) : (
            <p className="text-muted">Zu diesem Thema gibt es noch keine Aufgaben.</p>
          )}
          <ul className="mt-6">
            {thema.aufgaben.map((a, i) => (
              <li key={a.id} className="border-b border-line last:border-0">
                <Link
                  to={`/${fach.id}/${thema.id}/aufgabe/${a.id}`}
                  className="group flex items-center gap-3 py-4"
                >
                  <Punkt stufe={stufeVon(progress, a.id)} />
                  <span className="w-5 shrink-0 text-sm text-muted tabular-nums">{i + 1}</span>
                  <span className="flex-1 group-hover:text-accent">{a.titel}</span>
                  <NotizHinweis id={a.id} />
                  <SchwierigkeitsPunkte wert={a.schwierigkeit} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Seite>
  )
}

function LehrplanAnsicht({ lehrplan }: { lehrplan?: Lehrplan }) {
  if (!lehrplan) {
    return <p className="text-muted">Zu diesem Thema stehen in deinen Unterlagen keine Lehrplan-Details.</p>
  }
  return (
    <div className="leading-relaxed">
      <h2 className="text-xs font-medium tracking-wider text-muted uppercase">Das musst du können</h2>
      <ul className="mt-3 space-y-2.5">
        {lehrplan.inhalte.map((p, i) => {
          const text = typeof p === 'string' ? p : p.text
          return (
            <li key={i} className="flex gap-3">
              <span className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-ink" aria-hidden="true" />
              <div>
                <Text>{text}</Text>
                {typeof p !== 'string' && (
                  <ul className="mt-1.5 space-y-1 text-muted">
                    {p.unter.map((u, j) => (
                      <li key={j} className="flex gap-2.5">
                        <span aria-hidden="true">–</span>
                        <Text>{u}</Text>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {lehrplan.hinweise && lehrplan.hinweise.length > 0 && (
        <>
          <h2 className="mt-10 text-xs font-medium tracking-wider text-muted uppercase">Worauf es ankommt</h2>
          <ul className="mt-3 space-y-2.5 text-muted">
            {lehrplan.hinweise.map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-s0" aria-hidden="true" />
                <Text>{h}</Text>
              </li>
            ))}
          </ul>
        </>
      )}
      <Quelle>{lehrplan.quelle}</Quelle>
    </div>
  )
}
