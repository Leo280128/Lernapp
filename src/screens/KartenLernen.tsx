import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { motion, MotionConfig, useMotionValue, useTransform, type MotionStyle } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Formel, Text } from '../components/Mathe'
import { WebLinks } from '../components/Versuch'
import { KarteBearbeiten, KartenMenue } from '../components/KartenMenue'
import { MarkeKnopf, NotizFeld } from '../components/Notiz'
import { SetKnopf } from '../components/SetWahl'
import { Bild, knopfPrimaer, knopfSekundaer, NichtGefunden, Punkt, StufenKnoepfe } from '../components/ui'
import { aktuelleAuswahl } from '../lib/auswahl'
import { aktualisiereInhalt, findeFach, kartenItems } from '../lib/content'
import { angefangen, beendeDurchgang, frageVonVorn, merkeDurchgang, rundenKey, useAngefangen } from '../lib/durchgang'
import { aendereKarte, loescheKarte } from '../lib/eigene'
import { datumVon, proTag, logStore } from '../lib/log'
import { zieleStore } from '../lib/einstellungen'
import { hatMarke, notizenStore } from '../lib/notizen'
import { istRueckwaerts, richtungStore } from '../lib/richtung'
import { useSchrift } from '../lib/schrift'
import { istFaellig, jetzt } from '../lib/wiederholung'
import { aktuellerStand, bewerten, stufeVon } from '../lib/progress'
import { lernReihenfolge } from '../lib/queue'
import { findeSetIn, nimmAusSet, setsStore, standImSet, standKey } from '../lib/sets'
import { gleicheAb } from '../lib/sync'
import { STUFEN } from '../lib/stufen'
import { itemId, type Fach, type LernItem } from '../types'

/** Karten pro Runde bei fälligen, schwachen, neuen und gemerkten Karten. Ausgewählte
 *  Themen und Sets werden dagegen immer ganz gelernt. */
const RUNDE = 20

type Modus = 'alle' | 'schwach' | 'neu' | 'faellig' | 'marken' | 'set'

function baueStapel(fach: Fach, themaId: string | null, modus: Modus, setId: string | null): LernItem[] {
  const stand = aktuellerStand()
  // Ein Set wird immer ganz gelernt, in neuer Reihenfolge, schwere Karten eher vorne.
  if (modus === 'set') {
    const set = findeSetIn(fach, setsStore.get(), setId)
    const ids = new Set(set?.karten ?? [])
    return lernReihenfolge(kartenItems(fach.themen).filter((i) => ids.has(itemId(i))), standImSet(stand, set))
  }
  // Ohne bestimmtes Thema: die auf der Übersicht ausgewählten Themen.
  const themen = themaId ? fach.themen.filter((t) => t.id === themaId) : aktuelleAuswahl(fach)
  let items = kartenItems(themen)
  if (modus === 'schwach') items = items.filter((i) => [1, 2].includes(stufeVon(stand, itemId(i))))
  if (modus === 'neu') items = items.filter((i) => stufeVon(stand, itemId(i)) === 0)
  if (modus === 'faellig') items = items.filter((i) => istFaellig(stand[itemId(i)]))
  if (modus === 'marken') items = kartenItems(fach.themen).filter((i) => hatMarke(notizenStore.get(), itemId(i)))
  const stapel = lernReihenfolge(items, stand)
  return modus === 'alle' ? stapel : stapel.slice(0, RUNDE)
}

interface Anfang {
  stapel: LernItem[]
  pos: number
  ergebnis: Record<1 | 2 | 3, number>
}
const NULL = { 1: 0, 2: 0, 3: 0 }

/** Angefangenen Durchgang fortsetzen, sonst einen neuen beginnen. */
function beginne(key: string, fach: Fach, themaId: string | null, modus: Modus, setId: string | null): Anfang {
  const frisch = baueStapel(fach, themaId, modus, setId)
  const neu = { stapel: frisch, pos: 0, ergebnis: NULL }
  const d = angefangen(key)
  if (!d) return neu
  // Themen und Sets können sich inzwischen geändert haben: Entferntes fällt weg,
  // Neues kommt hinten dazu. Die übrigen Runden behalten ihre Karten.
  const ganz = modus === 'alle' || modus === 'set'
  const da = new Map((ganz ? frisch : kartenItems(fach.themen)).map((i) => [itemId(i), i]))
  const stapel = d.stapel.flatMap((id) => da.get(id) ?? [])
  const pos = d.stapel.slice(0, d.pos).filter((id) => da.has(id)).length
  if (ganz) {
    const bekannt = new Set(d.stapel)
    stapel.push(...frisch.filter((i) => !bekannt.has(itemId(i))))
  }
  return pos < stapel.length ? { stapel, pos, ergebnis: d.ergebnis } : neu
}

/** Karte, die sich um die Hochachse dreht. Welche Seite zu sehen ist, hängt am
 *  tatsächlichen Winkel: Genau hochkant wird getauscht. So ist in jedem Bild eine
 *  Seite da, ohne preserve-3d und backface-visibility, die Safari beim Drehen
 *  unzuverlässig zeichnet. */
function DrehKarte({ offen, children }: { offen: boolean; children: (vorne: MotionStyle, hinten: MotionStyle) => ReactNode }) {
  const rotateY = useMotionValue(offen ? 180 : 0)
  const vorne = useTransform(rotateY, (w) => (w < 90 ? 'visible' : 'hidden'))
  const hinten = useTransform(rotateY, (w) => (w < 90 ? 'hidden' : 'visible'))
  return (
    <motion.div
      initial={false}
      animate={{ rotateY: offen ? 180 : 0 }}
      transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
      className="grid"
      style={{ rotateY }}
      // Schnelles Hin- und Herdrehen soll keinen Text markieren (Doppelklick).
      onMouseDown={(e) => {
        if (e.detail > 1 && !(e.target as HTMLElement).closest('textarea, input')) e.preventDefault()
      }}
    >
      {children({ gridArea: '1 / 1', visibility: vorne }, { gridArea: '1 / 1', visibility: hinten, scaleX: -1 })}
    </motion.div>
  )
}

export default function KartenLernen() {
  const fach = findeFach(useParams().fach)
  if (!fach) return <NichtGefunden />
  return <Lernrunde fach={fach} />
}

function Lernrunde({ fach }: { fach: Fach }) {
  const [sp] = useSearchParams()
  const navigate = useNavigate()
  const themaId = sp.get('thema')
  const nur = sp.get('nur')
  const setId = sp.get('set')
  const modus: Modus = setId ? 'set' : nur === 'schwach' || nur === 'neu' || nur === 'faellig' || nur === 'marken' ? nur : 'alle'
  const zurueck = setId ? `/${fach.id}/sets/${setId}` : themaId ? `/${fach.id}/${themaId}` : `/${fach.id}`

  // Reihenfolge wird nur zu Beginn einer Runde festgelegt, nicht nach jeder Bewertung.
  const [key] = useState(() => rundenKey(fach, { thema: themaId, nur: modus === 'alle' ? null : nur, set: setId }))
  const [anfang] = useState(() => beginne(key, fach, themaId, modus, setId))
  const [stapel, setStapel] = useState(anfang.stapel)
  const [pos, setPos] = useState(anfang.pos)
  // Richtung bei Vokabelkarten gilt für die ganze Runde.
  const [richtung] = useState(() => richtungStore.get())
  const [offen, setOffen] = useState(false)
  // Antwort schon gesehen? Dann ist bewerten auch möglich, wenn die Karte wieder umgedreht wurde.
  const [gesehen, setGesehen] = useState(false)
  const [bearbeiten, setBearbeiten] = useState(false)
  const [ergebnis, setErgebnis] = useState(anfang.ergebnis)
  const schrift = useSchrift()
  // Zeitstempel des Durchgangs, den diese Ansicht zuletzt selbst gesehen oder geschrieben hat.
  const gespeichert = useAngefangen(key)
  const bekannt = useRef(gespeichert?.t)

  const item = stapel[pos]
  const karte = item?.art === 'karte' ? item.karte : undefined
  const fertig = pos >= stapel.length
  const set = modus === 'set' ? findeSetIn(fach, setsStore.get(), setId) : undefined
  // Sets mit eigenem Lernstand bewerten unter einem eigenen Schlüssel.
  const bewertetAls = karte && standKey(set, karte.id)

  const waehle = useCallback(
    (s: 1 | 2 | 3) => {
      if (!bewertetAls) return
      bewerten(bewertetAls, s)
      setErgebnis((e) => ({ ...e, [s]: e[s] + 1 }))
      setOffen(false)
      setGesehen(false)
      setPos((p) => p + 1)
    },
    [bewertetAls],
  )

  /** Zur vorherigen oder nächsten Karte, ohne zu bewerten. */
  const gehe = useCallback((schritt: -1 | 1) => {
    setPos((p) => Math.max(0, p + schritt))
    setOffen(false)
    setGesehen(false)
  }, [])

  /** Karte ist gelöscht oder nicht mehr im Set: weiter mit der nächsten. */
  const nimmAusRunde = () => {
    setStapel((s) => s.filter((_, i) => i !== pos))
    setOffen(false)
    setGesehen(false)
  }

  const speichere = (id: string, frage: string, antwort: string) => {
    aendereKarte(id, frage, antwort)
    aktualisiereInhalt()
    const neu = kartenItems(findeFach(fach.id)?.themen ?? []).find((i) => itemId(i) === id)
    if (neu) setStapel((s) => s.map((i) => (itemId(i) === id ? neu : i)))
    setBearbeiten(false)
  }

  const neueRunde = () => {
    setStapel(baueStapel(fach, themaId, modus, setId))
    setPos(0)
    setOffen(false)
    setGesehen(false)
    setErgebnis(NULL)
  }

  // Nach jedem Schritt merken, damit der Durchgang auch beim Schließen der App erhalten bleibt.
  useEffect(() => {
    const begonnen = pos > 0 || ergebnis[1] + ergebnis[2] + ergebnis[3] > 0
    if (begonnen && pos < stapel.length) merkeDurchgang(key, { stapel: stapel.map(itemId), pos, ergebnis })
    else beendeDurchgang(key)
    bekannt.current = angefangen(key)?.t
  }, [key, stapel, pos, ergebnis])

  // Ist ein anderes Gerät inzwischen weiter, springt die offene Runde dorthin.
  useEffect(gleicheAb, [])
  useEffect(() => {
    if (!gespeichert || gespeichert.t === bekannt.current || bearbeiten) return
    bekannt.current = gespeichert.t
    const neu = beginne(key, fach, themaId, modus, setId)
    setStapel(neu.stapel)
    setPos(neu.pos)
    setErgebnis(neu.ergebnis)
    setOffen(false)
    setGesehen(false)
  }, [gespeichert, bearbeiten, key, fach, themaId, modus, setId])

  useEffect(() => {
    function taste(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Beim Tippen einer Notiz sollen Ziffern und Leertaste nichts bewerten.
      if ((e.target as HTMLElement | null)?.closest('textarea, input, [data-eigene-tasten]')) return
      if (bearbeiten) return
      if (e.key === 'Escape') return navigate(zurueck)
      if (fertig) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        gehe(e.key === 'ArrowLeft' ? -1 : 1)
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        setOffen((o) => !o)
        setGesehen(true)
      } else if (gesehen && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault()
        waehle(Number(e.key) as 1 | 2 | 3)
      }
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [bearbeiten, gesehen, fertig, waehle, gehe, navigate, zurueck])

  // ---- Leerer Stapel / Rundenende -----------------------------------------

  if (stapel.length === 0) {
    return (
      <Rahmen zurueck={zurueck}>
        <div className="lese my-auto flex flex-col items-center py-10 text-center">
          <p className="text-lg font-medium">{LEER[modus][0]}</p>
          <p className="mt-1 text-muted">{LEER[modus][1]}</p>
          <Link to={zurueck} className={`${knopfSekundaer} mt-8`}>
            Zurück
          </Link>
        </div>
      </Rahmen>
    )
  }

  if (fertig || !item || !karte) {
    return (
      <Rahmen zurueck={zurueck}>
        <div className="lese my-auto flex flex-col items-center py-10 text-center">
          <p className="text-2xl font-semibold tracking-tight">Runde geschafft</p>
          <p className="mt-1 text-muted">{stapel.length} Karten bewertet</p>
          <TagesStand />
          <div className="mt-8 flex gap-6">
            {([1, 2, 3] as const).map((s) => (
              <div key={s} className="flex flex-col items-center gap-1">
                <span className={`text-3xl font-semibold tabular-nums ${STUFEN[s].text}`}>{ergebnis[s]}</span>
                <span className="text-xs text-muted">{STUFEN[s].kurz}</span>
              </div>
            ))}
          </div>
          <div className="mt-10 flex gap-2">
            <button type="button" onClick={neueRunde} className={knopfPrimaer}>
              {modus === 'set' ? 'Set wiederholen' : 'Neue Runde'}
            </button>
            <Link to={zurueck} className={knopfSekundaer}>
              Fertig
            </Link>
          </div>
        </div>
      </Rahmen>
    )
  }

  // ---- Karte ----------------------------------------------------------------

  const stufe = stufeVon(aktuellerStand(), standKey(set, karte.id))
  const seite = karte.umgekehrt && istRueckwaerts(richtung, karte.id, pos) ? karte.umgekehrt : karte

  return (
    <Rahmen
      zurueck={zurueck}
      fortschritt={{ pos, gesamt: stapel.length }}
      onVonVorn={pos > 0 && !bearbeiten ? () => frageVonVorn() && neueRunde() : undefined}
    >
      <MotionConfig reducedMotion="user">
        <div className="flex flex-1 flex-col pb-2" style={{ perspective: '1600px', '--karten-schrift': schrift } as CSSProperties}>
          {/* key: neue Karte = neues Element, damit sie nie sichtbar zurückdreht und die nächste Antwort verrät */}
          <DrehKarte key={`${pos}-${karte.id}`} offen={offen}>
            {(vorne, hinten) => (
            <>
            {/* Vorderseite */}
            <motion.div
              aria-hidden={offen}
              onClick={() => {
                if (!offen) {
                  setOffen(true)
                  setGesehen(true)
                }
              }}
              className={`flip-face flex min-h-[22rem] flex-col rounded-3xl border border-line bg-surface p-6 shadow-lg shadow-black/10 sm:p-8 ${
                offen ? 'pointer-events-none' : 'cursor-pointer'
              }`}
              style={vorne}
            >
              <div className="flex items-center gap-2 text-xs text-muted">
                {!themaId && <span>{item.thema.titel}</span>}
                {stufe !== 0 && (
                  <span className="ml-auto inline-flex items-center gap-1.5">
                    <Punkt stufe={stufe} /> zuletzt: {STUFEN[stufe].kurz}
                  </span>
                )}
              </div>
              <h1 className="mt-6 text-[length:calc(1.25rem*var(--karten-schrift))] leading-snug font-medium whitespace-pre-line text-balance sm:text-[length:calc(1.5rem*var(--karten-schrift))]">
                <Text>{seite.frage}</Text>
              </h1>
              <Bild pfad={karte.frageBild} />
            </motion.div>

            {/* Rückseite */}
            <motion.div
              aria-hidden={!offen}
              onClick={(e) => {
                // Knöpfe, Notizfeld und Links behalten ihre eigene Funktion.
                if (!bearbeiten && !(e.target as HTMLElement).closest('button, a, textarea, label, input')) setOffen(false)
              }}
              className={`flip-face flex min-h-[22rem] flex-col rounded-3xl border border-line bg-surface p-6 shadow-lg shadow-black/10 sm:p-8 ${
                offen ? (bearbeiten ? '' : 'cursor-pointer') : 'pointer-events-none'
              }`}
              style={hinten}
            >
              {bearbeiten ? (
                <KarteBearbeiten
                  karte={karte}
                  onSpeichern={(f, a) => speichere(karte.id, f, a)}
                  onAbbrechen={() => setBearbeiten(false)}
                />
              ) : (
                <>
                <div className="flex flex-wrap items-start">
                  <p className="w-0 flex-1 text-[length:calc(0.75rem*var(--karten-schrift))] leading-snug whitespace-pre-line text-muted">
                    <Text>{seite.frage}</Text>
                  </p>
                  <KartenMenue
                    onBearbeiten={() => setBearbeiten(true)}
                    onAusSet={
                      set &&
                      (() => {
                        nimmAusSet(set, karte.id)
                        nimmAusRunde()
                      })
                    }
                    onLoeschen={() => {
                      if (!confirm('Diese Karte ganz aus der App löschen? In den Einstellungen kannst du sie zurückholen.')) return
                      loescheKarte(karte.id)
                      nimmAusRunde()
                    }}
                  />
                </div>
                <Bild pfad={karte.frageBild} />
                <div className="mt-4 border-t border-line pt-5 text-[length:calc(1rem*var(--karten-schrift))] leading-relaxed whitespace-pre-line">
                  <Text>{seite.antwort}</Text>
                  {karte.formel && <Formel tex={karte.formel} className="mt-3" />}
                  <Bild pfad={karte.bild} />
                  <WebLinks links={karte.links} />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4">
                  <div className="flex items-center gap-2">
                    <MarkeKnopf id={karte.id} className="-ml-2" />
                    <span className="text-xs text-muted">Merken</span>
                  </div>
                  <SetKnopf fach={fach.id} karte={karte.id} />
                </div>
                <NotizFeld id={karte.id} />
                </>
              )}
            </motion.div>
            </>
            )}
          </DrehKarte>
        </div>
      </MotionConfig>

      {!bearbeiten && (
        <Fussleiste>
          <div className="mb-3 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => gehe(-1)}
              disabled={pos === 0}
              aria-label="Vorherige Karte"
              className="rounded-lg px-3 py-2 text-muted transition hover:text-ink disabled:pointer-events-none disabled:opacity-30"
            >
              ← Zurück
            </button>
            <button
              type="button"
              onClick={() => gehe(1)}
              aria-label="Nächste Karte"
              className="rounded-lg px-3 py-2 text-muted transition hover:text-ink"
            >
              {pos + 1 >= stapel.length ? 'Runde beenden →' : 'Weiter →'}
            </button>
          </div>
          {gesehen ? (
            <StufenKnoepfe onWahl={waehle} />
          ) : (
            <button
              type="button"
              onClick={() => {
                setOffen(true)
                setGesehen(true)
              }}
              className="antwort-knopf"
            >
              Antwort zeigen
            </button>
          )}
        </Fussleiste>
      )}
    </Rahmen>
  )
}

const LEER: Record<Modus, [string, string]> = {
  alle: ['Hier gibt es noch keine Karten.', ''],
  schwach: ['Keine schwachen Karten mehr.', 'Alles auf „sicher“ oder noch neu.'],
  neu: ['Keine neuen Karten mehr.', 'Jede Karte hier hast du schon einmal bewertet.'],
  faellig: ['Nichts fällig.', 'Alle Wiederholungen für heute sind erledigt.'],
  marken: ['Noch nichts gemerkt.', 'Setze bei einer Karte das Lesezeichen, dann taucht sie hier auf.'],
  set: ['Das Set ist leer.', ''],
}

/** Auf dem Rundenende: wie weit das Tagesziel ist. */
function TagesStand() {
  const heute = proTag(logStore.get())[datumVon(jetzt())]?.n ?? 0
  const ziel = zieleStore.get().tagesziel
  return (
    <p className="mt-1 text-sm text-muted">
      Heute insgesamt {heute} von {ziel}
      {heute >= ziel ? ' – Tagesziel geschafft!' : ''}
    </p>
  )
}

/** Knöpfe am unteren Rand. Einen Verlauf bekommen sie nur, solange eine lange
 *  Karte darunter weiterläuft; sonst stünde er als Kasten neben dem Knopf. */
function Fussleiste({ children }: { children: ReactNode }) {
  const ende = useRef<HTMLDivElement>(null)
  const [verdeckt, setVerdeckt] = useState(false)
  useEffect(() => {
    const el = ende.current
    if (!el) return
    const beobachter = new IntersectionObserver(([e]) => setVerdeckt(!e.isIntersecting), { rootMargin: '0px 0px 4px 0px' })
    beobachter.observe(el)
    return () => beobachter.disconnect()
  }, [])
  return (
    <>
      <div className="sticky bottom-0 pt-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-linear-to-t from-bg/90 to-transparent transition-opacity ${verdeckt ? '' : 'opacity-0'}`}
        />
        <div className="relative">{children}</div>
      </div>
      {/* Seitenende: im Bild, wenn unter den Knöpfen nichts mehr kommt. */}
      <div ref={ende} aria-hidden="true" className="-mt-px h-px" />
    </>
  )
}

function Rahmen({
  zurueck,
  fortschritt,
  onVonVorn,
  children,
}: {
  zurueck: string
  fortschritt?: { pos: number; gesamt: number }
  onVonVorn?: () => void
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-5 pt-[env(safe-area-inset-top)]">
      <div className="flex items-center gap-4 py-4">
        <Link to={zurueck} aria-label="Lernrunde beenden" className="-ml-2 p-2 text-muted hover:text-ink">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="m4 4 10 10M14 4 4 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </Link>
        {fortschritt && (
          <>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-s0">
              <div
                className="h-full bg-ink transition-[width] duration-300"
                style={{ width: `${(fortschritt.pos / fortschritt.gesamt) * 100}%` }}
              />
            </div>
            <span className="text-xs text-muted tabular-nums">
              {fortschritt.pos + 1} / {fortschritt.gesamt}
            </span>
            {onVonVorn && (
              <button
                type="button"
                onClick={onVonVorn}
                aria-label="Von vorn beginnen"
                title="Von vorn beginnen"
                className="-mx-2 p-2 text-muted hover:text-ink"
              >
                <RotateCcw className="size-4" />
              </button>
            )}
          </>
        )}
      </div>
      {children}
    </div>
  )
}
