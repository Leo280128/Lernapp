import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion'
import { Check, Flame, X } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { knopfPrimaer, knopfSekundaer, NichtGefunden } from '../components/ui'
import { aktuelleAuswahl } from '../lib/auswahl'
import { findeFach } from '../lib/content'
import { aktuellerStand, stufeVon } from '../lib/progress'
import { baueRunde, mische, vorratAus, type Spiel } from '../lib/spiele'
import type { Fach, Karte } from '../types'

/** „Kopf müde?“: kurze Runde aus Mini-Spielen zum Tippen und Wischen, wenn für
 *  Karteikarten die Konzentration fehlt. Der Lernstand bleibt unberührt:
 *  Wiedererkennen ist leichter als Wissen und soll nichts auf „sicher“ setzen. */

const RUNDE = 8

export default function Spielen() {
  const fach = findeFach(useParams().fach)
  if (!fach) return <NichtGefunden />
  return <Spielrunde key={fach.id} fach={fach} />
}

interface Eintrag {
  spiel: Spiel
  /** Kommt noch einmal, weil es beim ersten Mal nicht geklappt hat. */
  nochmal: boolean
}

function Spielrunde({ fach }: { fach: Fach }) {
  const [sp] = useSearchParams()
  const navigate = useNavigate()
  const themaId = sp.get('thema')
  const zurueck = themaId ? `/${fach.id}/${themaId}` : `/${fach.id}`

  const [vorrat] = useState(() => {
    const englisch = fach.id === 'englisch'
    const themen = themaId ? fach.themen.filter((t) => t.id === themaId) : aktuelleAuswahl(fach)
    const ganz = vorratAus(fach.themen.flatMap((t) => t.karten), englisch)
    return { ganz, wahl: vorratAus(themen.flatMap((t) => t.karten), englisch) }
  })
  const neu = (): Eintrag[] => {
    const stand = aktuellerStand()
    return baueRunde(vorrat.wahl, vorrat.ganz, (id) => stufeVon(stand, id), RUNDE).map((spiel) => ({ spiel, nochmal: false }))
  }
  const [runde, setRunde] = useState(neu)
  const [rundeNr, setRundeNr] = useState(0)
  /** Laufendes Spiel und sein Ergebnis, sobald es gelöst ist. */
  const [{ pos, geloest }, setLauf] = useState<{ pos: number; geloest: 'gut' | 'fehler' | null }>({ pos: 0, geloest: null })
  const [folge, setFolge] = useState(0)
  const [offen, setOffen] = useState<Karte[]>([])

  const eintrag = runde[pos]
  const gesamt = runde.filter((e) => !e.nochmal).length
  const gewusst = gesamt - runde.filter((e) => e.nochmal).length

  const fertig = useCallback(
    (fehler: boolean) => {
      setLauf((l) => ({ ...l, geloest: fehler ? 'fehler' : 'gut' }))
      setFolge((f) => (fehler ? 0 : f + 1))
      if (!fehler || !eintrag || eintrag.nochmal) return
      const s = eintrag.spiel
      const gemischt = 'optionen' in s ? { ...s, optionen: mische(s.optionen) } : s
      setRunde((r) => [...r, { spiel: gemischt, nochmal: true }])
      setOffen((o) => [...o, ...s.karten.filter((k) => !o.some((x) => x.id === k.id))])
    },
    [eintrag],
  )

  // Nur vom laufenden, gelösten Spiel aus: Das alte Feld ist beim Hinausgleiten
  // noch antippbar, ein zweiter Tipp würde sonst ein Spiel überspringen.
  const weiter = useCallback(() => setLauf((l) => (l.pos === pos && l.geloest ? { pos: pos + 1, geloest: null } : l)), [pos])

  // Richtig: läuft von selbst weiter. Nach einem Fehler bleibt Zeit zum Lesen.
  useEffect(() => {
    if (geloest !== 'gut') return
    const t = setTimeout(weiter, 1500)
    return () => clearTimeout(t)
  }, [geloest, weiter])

  useEffect(() => {
    function taste(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape') navigate(zurueck)
      else if (geloest && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        weiter()
      }
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [geloest, weiter, navigate, zurueck])

  if (runde.length === 0)
    return (
      <Rahmen zurueck={zurueck}>
        <div className="lese my-auto flex flex-col items-center py-10 text-center">
          <p className="text-lg font-medium">Hier gibt es noch nichts zum Spielen.</p>
          <p className="mt-1 text-muted">Hake in der Übersicht mehr Themen an oder lerne die Karten.</p>
          <Link to={zurueck} className={`${knopfSekundaer} mt-8`}>
            Zurück
          </Link>
        </div>
      </Rahmen>
    )

  if (!eintrag)
    return (
      <Rahmen zurueck={zurueck}>
        <div className="lese my-auto py-10">
          <div className="relative flex flex-col items-center text-center">
            <Funken viele />
            <motion.p
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
              className="text-6xl font-semibold tracking-tight tabular-nums"
            >
              {gewusst}
              <span className="text-3xl text-muted"> / {gesamt}</span>
            </motion.p>
            <p className="mt-3 text-xl font-semibold tracking-tight">Runde geschafft</p>
            <p className="mt-1 text-muted">{offen.length ? 'So viele hast du sofort gewusst.' : 'Alles sofort gewusst!'}</p>
          </div>
          {offen.length > 0 && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold">Diese Karten waren noch wacklig</h2>
              <ul className="mt-2">
                {offen.map((k) => (
                  <li key={k.id} className="border-b border-line last:border-0">
                    <details className="py-3">
                      <summary className="cursor-pointer text-sm whitespace-pre-line">{k.frage}</summary>
                      <p className="pt-2 text-sm whitespace-pre-line text-muted">{k.antwort}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className={knopfPrimaer}
              onClick={() => {
                setRunde(neu())
                setRundeNr((n) => n + 1)
                setLauf({ pos: 0, geloest: null })
                setFolge(0)
                setOffen([])
              }}
            >
              Noch eine Runde
            </button>
            <Link to={zurueck} className={knopfSekundaer}>
              Reicht für jetzt
            </Link>
          </div>
        </div>
      </Rahmen>
    )

  const s = eintrag.spiel
  return (
    <Rahmen zurueck={zurueck} anteil={(pos + (geloest ? 1 : 0)) / runde.length} folge={folge}>
      <AnimatePresence mode="wait">
        <motion.div
          key={`${rundeNr}-${pos}`}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          // Oben fest statt mittig: Sonst rutscht alles, sobald sich beim Tippen die Höhe ändert.
          className="lese mt-1 sm:mt-[8vh]"
        >
          {eintrag.nochmal && <p className="mb-2 text-xs font-medium text-accent">Noch einmal</p>}
          {s.art === 'luecke' && <Luecke s={s} onFertig={fertig} />}
          {s.art === 'bauen' && <Bauen s={s} onFertig={fertig} />}
          {s.art === 'blasen' && <Blasen s={s} onFertig={fertig} />}
          {s.art === 'stimmt' && <Stimmt s={s} onFertig={fertig} />}
          {s.art === 'paare' && <Paare s={s} onFertig={fertig} />}
          {s.art === 'folge' && <Folge s={s} onFertig={fertig} />}
          {/* Feste Höhe, damit beim Lösen nichts springt. */}
          <div className="mt-6 flex h-11 items-center justify-between gap-3" aria-live="polite">
            {geloest && (
              <>
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`font-semibold ${geloest === 'gut' ? 'text-s3' : 'text-ink'}`}
                >
                  {geloest === 'gut' ? 'Richtig!' : s.art === 'stimmt' ? 'Nicht ganz.' : 'Geschafft.'}
                </motion.span>
                <button type="button" onClick={weiter} className={knopfPrimaer}>
                  Weiter
                </button>
              </>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </Rahmen>
  )
}

// ---- Spiele ------------------------------------------------------------------

type Props<A extends Spiel['art']> = { s: Extract<Spiel, { art: A }>; onFertig: (fehler: boolean) => void }

const Anleitung = ({ children }: { children: ReactNode }) => <p className="text-xs font-medium text-muted">{children}</p>

const WACKELN = { x: [0, -9, 8, -5, 3, 0] }

const knopfFeld =
  'cursor-pointer select-none rounded-2xl border border-line bg-[var(--surface-2)] px-4 py-3 text-left text-[0.95rem] leading-snug font-medium break-words hyphens-auto transition-colors hover:border-accent disabled:cursor-default'

function Luecke({ s, onFertig }: Props<'luecke'>) {
  /** So viele Lücken sind gefüllt. */
  const [n, setN] = useState(0)
  const [falsch, setFalsch] = useState<string[]>([])
  const [fehler, setFehler] = useState(false)
  const da = n === s.richtig.length

  const waehle = (o: string) => {
    if (o !== s.richtig[n]) {
      setFehler(true)
      return setFalsch((f) => [...f, o])
    }
    // Für die nächste Lücke zählt alles wieder neu.
    setFalsch([])
    setN(n + 1)
    if (n + 1 === s.richtig.length) onFertig(fehler)
  }

  return (
    <>
      <Anleitung>{s.richtig.length > 1 ? 'Was fehlt? Fülle die Lücken der Reihe nach.' : 'Was fehlt?'}</Anleitung>
      <p className="mt-3 text-sm whitespace-pre-line text-muted">{s.frage}</p>
      <p className="mt-2 text-xl leading-relaxed font-medium sm:text-2xl sm:leading-relaxed">
        {s.texte.map((text, i) => (
          <Fragment key={i}>
            {text}
            {i < n ? (
              <motion.span
                initial={{ y: 26, scale: 0.8, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 20 }}
                className="relative inline-block max-w-full rounded-lg bg-[color-mix(in_srgb,var(--good)_20%,transparent)] px-1.5 break-words text-s3"
              >
                {s.richtig[i]}
                <Funken />
              </motion.span>
            ) : (
              i < s.richtig.length && (
                <span
                  className={`inline-block w-24 border-b-2 border-dashed align-baseline ${i === n ? 'border-accent' : 'border-line-strong'}`}
                  aria-label="Lücke"
                >
                  &nbsp;
                </span>
              )
            )}
          </Fragment>
        ))}
      </p>
      <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
        {s.optionen.map((o) => {
          const raus = falsch.includes(o)
          const benutzt = s.richtig.indexOf(o) >= 0 && s.richtig.indexOf(o) < n
          return (
            <motion.button
              key={o}
              type="button"
              onClick={() => waehle(o)}
              disabled={raus || benutzt || da}
              whileTap={{ scale: 0.95 }}
              animate={raus ? { ...WACKELN, opacity: 0.35 } : { x: 0, opacity: benutzt ? 0 : da ? 0.35 : 1 }}
              className={`${knopfFeld} ${raus ? 'text-s1 line-through' : ''}`}
            >
              {o}
            </motion.button>
          )
        })}
      </div>
    </>
  )
}

function Bauen({ s, onFertig }: Props<'bauen'>) {
  const [benutzt, setBenutzt] = useState<number[]>([])
  const [falsch, setFalsch] = useState<number | null>(null)
  const [fehler, setFehler] = useState(false)
  const n = benutzt.length
  const da = n === s.teile.length

  const tippe = (i: number) => {
    if (s.optionen[i].trim() !== s.teile[n].trim()) {
      setFehler(true)
      return setFalsch(i)
    }
    setFalsch(null)
    setBenutzt([...benutzt, i])
    if (n + 1 === s.teile.length) onFertig(fehler)
  }

  return (
    <>
      <Anleitung>{s.titel} Setze die Teile zusammen, nicht alle gehören dazu.</Anleitung>
      <p className="mt-3 text-lg leading-relaxed font-medium whitespace-pre-line sm:text-xl">{s.hinweis}</p>
      <div
        className={`relative mt-6 flex min-h-16 items-center justify-center rounded-2xl border-2 px-4 py-3 text-center text-2xl font-semibold tracking-tight break-words whitespace-pre-wrap transition-colors ${
          da ? 'border-s3 text-s3' : 'border-dashed border-line-strong'
        }`}
      >
        <span className="min-w-0 break-words">
          {s.teile.slice(0, n).join('')}
          {!da && <span className="text-muted">…</span>}
        </span>
        {da && <Funken viele />}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        {s.optionen.map((o, i) => {
          const weg = benutzt.includes(i)
          return (
            <motion.button
              key={i}
              type="button"
              onClick={() => tippe(i)}
              disabled={weg || da}
              whileTap={{ scale: 0.92 }}
              animate={falsch === i ? { ...WACKELN, opacity: 1 } : { x: 0, opacity: weg ? 0 : da ? 0.35 : 1 }}
              className={`${knopfFeld} min-w-14 text-center text-lg ${falsch === i ? 'border-s1' : ''}`}
            >
              {o.trim()}
            </motion.button>
          )
        })}
      </div>
    </>
  )
}

function Blasen({ s, onFertig }: Props<'blasen'>) {
  const [falsch, setFalsch] = useState<string[]>([])
  const [gefunden, setGefunden] = useState<string[]>([])
  const da = gefunden.length === s.richtig.length
  const viele = s.optionen.length > 4

  const waehle = (o: string) => {
    if (da || falsch.includes(o) || gefunden.includes(o)) return
    if (!s.richtig.includes(o)) return setFalsch([...falsch, o])
    setGefunden([...gefunden, o])
    if (gefunden.length + 1 === s.richtig.length) onFertig(falsch.length > 0)
  }

  return (
    <>
      <Anleitung>{s.titel} {s.richtig.length > 1 ? 'Lass alle passenden Blasen platzen.' : 'Lass die richtige Blase platzen.'}</Anleitung>
      <p className="mt-3 text-lg leading-relaxed font-medium whitespace-pre-line sm:text-xl">{s.hinweis}</p>
      <p className="mt-2 min-h-7 text-lg font-semibold text-s3">
        {gefunden.length > 0 && (
          <motion.span key={gefunden.length} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="block">
            {gefunden.join(' · ')}
          </motion.span>
        )}
      </p>
      <div className={`mx-auto mt-3 grid ${viele ? 'max-w-md grid-cols-3 gap-x-2 gap-y-4 sm:gap-4' : 'max-w-96 grid-cols-2 gap-3 sm:gap-5'}`}>
        {s.optionen.map((o, i) => {
          const raus = falsch.includes(o)
          const geplatzt = gefunden.includes(o)
          // Je Spalte versetzt, sonst stoßen Blasen untereinander zusammen.
          const versetzt = i % (viele ? 3 : 2) === 1
          return (
            <motion.div
              key={o}
              animate={{ y: [0, (versetzt ? 1 : -1) * (viele ? 5 : 9), 0] }}
              transition={{ duration: 3.4 + i * 0.5, repeat: Infinity, ease: 'easeInOut' }}
              className={`relative ${versetzt ? 'top-3' : ''}`}
            >
              {geplatzt && <Funken viele />}
              <motion.button
                type="button"
                onClick={() => waehle(o)}
                disabled={raus || geplatzt || da}
                initial={{ scale: 0 }}
                animate={
                  geplatzt
                    ? { scale: 1.35, opacity: 0 }
                    : raus
                      ? { ...WACKELN, scale: 0.86, opacity: 0.35 }
                      : { scale: 1, opacity: da ? 0.35 : 1 }
                }
                transition={geplatzt ? { duration: 0.22 } : raus ? { duration: 0.4 } : { type: 'spring', stiffness: 260, damping: 17, delay: da ? 0 : i * 0.06 }}
                whileTap={{ scale: 0.9 }}
                className={`blase ${viele ? 'p-1.5! text-[0.72rem] sm:text-[0.82rem]' : o.length > 30 ? 'text-[0.78rem]' : o.length > 17 ? 'text-[0.85rem]' : 'text-base'} ${raus ? 'text-s1' : ''}`}
              >
                {o}
              </motion.button>
            </motion.div>
          )
        })}
      </div>
    </>
  )
}

/** Ab hier zählt das Wischen als Antwort. */
const WISCH = 85

function Stimmt({ s, onFertig }: Props<'stimmt'>) {
  const [antwort, setAntwort] = useState<boolean | null>(null)
  const x = useMotionValue(0)
  const drehung = useTransform(x, [-220, 220], [-9, 9])
  const ja = useTransform(x, [20, WISCH], [0, 1])
  const nein = useTransform(x, [-WISCH, -20], [1, 0])

  const sage = useCallback(
    (a: boolean) => {
      if (antwort !== null) return
      setAntwort(a)
      onFertig(a !== s.wahr)
    },
    [antwort, onFertig, s.wahr],
  )

  useEffect(() => {
    function taste(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') sage(false)
      if (e.key === 'ArrowRight') sage(true)
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [sage])

  const passt = antwort === s.wahr
  return (
    <>
      <Anleitung>Passt das zusammen? Wische die Karte nach rechts für Ja, nach links für Nein.</Anleitung>
      <motion.div
        drag={antwort === null ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        dragSnapToOrigin
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) > WISCH) sage(info.offset.x > 0)
        }}
        style={{ x, rotate: drehung }}
        whileDrag={{ scale: 1.03 }}
        className={`relative mt-4 flex min-h-56 flex-col justify-center rounded-3xl border-2 bg-[var(--surface-solid)] px-6 py-8 text-center shadow-lg shadow-black/10 select-none ${
          antwort === null ? 'cursor-grab border-line active:cursor-grabbing' : passt ? 'border-s3' : 'border-s1'
        }`}
      >
        {antwort === null && (
          <>
            <motion.span aria-hidden="true" style={{ opacity: ja }} className="absolute top-4 left-4 grid size-10 place-items-center rounded-full bg-s3 text-white">
              <Check className="size-5" strokeWidth={3} />
            </motion.span>
            <motion.span aria-hidden="true" style={{ opacity: nein }} className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-s1 text-white">
              <X className="size-5" strokeWidth={3} />
            </motion.span>
          </>
        )}
        {antwort !== null && passt && <Funken viele />}
        <p className="text-2xl font-semibold tracking-tight break-words hyphens-auto">
          <span className={antwort !== null && !s.wahr ? 'text-muted line-through' : ''}>{s.begriff}</span>
          {antwort !== null && !s.wahr && (
            <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-1 block text-s3">
              {s.richtig}
            </motion.span>
          )}
        </p>
        <p className="mt-4 leading-relaxed whitespace-pre-line">{s.aussage}</p>
      </motion.div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" disabled={antwort !== null} onClick={() => sage(false)} className={`${knopfFeld} flex items-center justify-center gap-2 disabled:opacity-35`}>
          <X className="size-5 text-s1" strokeWidth={2.6} /> Nein
        </button>
        <button type="button" disabled={antwort !== null} onClick={() => sage(true)} className={`${knopfFeld} flex items-center justify-center gap-2 disabled:opacity-35`}>
          <Check className="size-5 text-s3" strokeWidth={2.6} /> Ja
        </button>
      </div>
    </>
  )
}

function Paare({ s, onFertig }: Props<'paare'>) {
  const [rechts] = useState(() => mische(s.paare.map((_, i) => i)))
  const [wahl, setWahl] = useState<{ seite: 'a' | 'b'; i: number } | null>(null)
  const [weg, setWeg] = useState<number[]>([])
  const [falsch, setFalsch] = useState<{ a: number; b: number } | null>(null)
  const [fehler, setFehler] = useState(false)

  const tippe = (seite: 'a' | 'b', i: number) => {
    if (weg.includes(i)) return
    setFalsch(null)
    if (!wahl || wahl.seite === seite) return setWahl(wahl?.seite === seite && wahl.i === i ? null : { seite, i })
    setWahl(null)
    if (wahl.i !== i) {
      setFehler(true)
      return setFalsch(seite === 'a' ? { a: i, b: wahl.i } : { a: wahl.i, b: i })
    }
    setWeg([...weg, i])
    if (weg.length + 1 === s.paare.length) onFertig(fehler)
  }

  const feld = (seite: 'a' | 'b', i: number) => {
    const da = weg.includes(i)
    const an = wahl?.seite === seite && wahl.i === i
    const rot = falsch?.[seite] === i
    return (
      <motion.button
        key={`${seite}${i}`}
        type="button"
        aria-pressed={an}
        disabled={da}
        onClick={() => tippe(seite, i)}
        whileTap={{ scale: 0.95 }}
        animate={rot ? { ...WACKELN, scale: 1 } : { x: 0, scale: an ? 1.03 : 1 }}
        className={`relative flex-1 cursor-pointer rounded-2xl border-2 px-3 py-3 text-left leading-snug break-words hyphens-auto transition-colors select-none ${
          seite === 'a' ? 'text-[0.92rem] font-semibold' : 'text-[0.82rem]'
        } ${
          da
            ? 'border-transparent bg-[color-mix(in_srgb,var(--good)_20%,transparent)]'
            : an
              ? 'border-accent bg-accent-soft'
              : rot
                ? 'border-s1 bg-[var(--surface-2)]'
                : 'border-transparent bg-[var(--surface-2)] hover:border-line-strong'
        }`}
      >
        {s.paare[i][seite]}
        {da && seite === 'a' && <Funken />}
      </motion.button>
    )
  }

  return (
    <>
      <Anleitung>Was gehört zusammen? Tippe links und rechts.</Anleitung>
      <div className="mt-4 grid grid-cols-[2fr_3fr] gap-2.5">
        <div className="flex flex-col gap-2.5">{s.paare.map((_, i) => feld('a', i))}</div>
        <div className="flex flex-col gap-2.5">{rechts.map((i) => feld('b', i))}</div>
      </div>
    </>
  )
}

function Folge({ s, onFertig }: Props<'folge'>) {
  // Nie schon in der richtigen Reihenfolge anbieten.
  const vorgelegt = useMemo(() => {
    const zahlen = s.schritte.map((_, i) => i)
    let m = mische(zahlen)
    while (m.every((x, i) => x === i)) m = mische(zahlen)
    return m
  }, [s])
  const [n, setN] = useState(0)
  const [falsch, setFalsch] = useState<number | null>(null)
  const [fehler, setFehler] = useState(false)

  const tippe = (i: number) => {
    if (i !== n) {
      setFehler(true)
      return setFalsch(i)
    }
    setFalsch(null)
    setN(n + 1)
    if (n + 1 === s.schritte.length) onFertig(fehler)
  }

  return (
    <>
      <Anleitung>Tippe die Schritte in der richtigen Reihenfolge an.</Anleitung>
      <p className="mt-3 text-lg leading-snug font-medium whitespace-pre-line sm:text-xl">{s.frage}</p>
      <ol className="mt-5 flex flex-col gap-2">
        {s.schritte.map((text, i) => (
          <li key={i} className="flex min-h-12 items-center gap-3">
            <span
              className={`relative grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums transition-colors ${
                i < n ? 'bg-s3 text-white' : i === n ? 'bg-accent-soft text-accent-ink ring-2 ring-accent' : 'bg-s0 text-muted'
              }`}
            >
              {i + 1}
              {i === n - 1 && <Funken />}
            </span>
            {i < n ? (
              <motion.span layoutId={`schritt-${i}`} className="flex-1 rounded-2xl bg-[color-mix(in_srgb,var(--good)_16%,transparent)] px-3.5 py-2 text-[0.92rem] leading-snug">
                {text}
              </motion.span>
            ) : (
              <span className="h-10 flex-1 rounded-2xl border border-dashed border-line-strong" />
            )}
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap gap-2">
        {vorgelegt
          .filter((i) => i >= n)
          .map((i) => (
            <motion.button
              key={i}
              layoutId={`schritt-${i}`}
              type="button"
              onClick={() => tippe(i)}
              whileTap={{ scale: 0.95 }}
              animate={falsch === i ? WACKELN : { x: 0 }}
              className={`${knopfFeld} py-2.5 ${falsch === i ? 'border-s1' : ''}`}
            >
              {s.schritte[i]}
            </motion.button>
          ))}
      </div>
    </>
  )
}

// ---- Drumherum -----------------------------------------------------------------

const FARBEN = ['var(--accent)', 'var(--good)', 'var(--warning)', 'var(--accent-2)']

/** Kleine Funken aus der Mitte des umgebenden Elements. */
function Funken({ viele = false }: { viele?: boolean }) {
  const n = viele ? 16 : 8
  return (
    <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 z-10 motion-reduce:hidden">
      {Array.from({ length: n }, (_, i) => {
        const winkel = (i / n) * Math.PI * 2 + (i % 2) * 0.2
        const weite = (viele ? 95 : 42) * (i % 2 ? 1 : 0.7)
        return (
          <motion.span
            key={i}
            className="absolute size-2 rounded-full"
            style={{ background: FARBEN[i % FARBEN.length] }}
            initial={{ x: -4, y: -4, scale: 1, opacity: 1 }}
            animate={{ x: Math.cos(winkel) * weite, y: Math.sin(winkel) * weite, scale: 0.2, opacity: 0 }}
            transition={{ duration: viele ? 0.75 : 0.55, ease: 'easeOut' }}
          />
        )
      })}
    </span>
  )
}

function Rahmen({ zurueck, anteil, folge = 0, children }: { zurueck: string; anteil?: number; folge?: number; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col overflow-x-clip px-3 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:px-5">
      <div className="flex h-16 items-center gap-4 px-2">
        <Link to={zurueck} aria-label="Runde beenden" className="-ml-2 p-2 text-muted hover:text-ink">
          <X className="size-5" />
        </Link>
        {anteil !== undefined && (
          <>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-s0" role="progressbar" aria-label="Fortschritt" aria-valuenow={Math.round(anteil * 100)}>
              <motion.div
                className="h-full rounded-full bg-accent"
                initial={false}
                animate={{ width: `${anteil * 100}%` }}
                transition={{ type: 'spring', stiffness: 170, damping: 22 }}
              />
            </div>
            <span className="flex w-10 justify-end">
              {folge >= 2 && (
                <motion.span
                  key={folge}
                  initial={{ scale: 1.7 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 12 }}
                  className="inline-flex items-center gap-1 text-sm font-semibold tabular-nums"
                  aria-label={`${folge} richtig in Folge`}
                >
                  <Flame className="size-4 text-[var(--serious)]" /> {folge}
                </motion.span>
              )}
            </span>
          </>
        )}
      </div>
      {children}
    </div>
  )
}
