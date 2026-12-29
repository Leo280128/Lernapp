import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, Search, X } from 'lucide-react'
import { Text } from '../components/Mathe'
import { RundenLink, RundenStand, VonVorn } from '../components/RundenStart'
import { Kopf, knopfPrimaer, knopfSekundaer, NichtGefunden, Punkt, Seite } from '../components/ui'
import { findeFach, kartenItems } from '../lib/content'
import { hatMarke, useNotizen } from '../lib/notizen'
import { stufeVon, useProgress, type Progress } from '../lib/progress'
import {
  benenneSet,
  eigeneSets,
  festeSets,
  findeSetIn,
  legeSetAn,
  loescheSet,
  schalteKarteImSet,
  standKey,
  useSets,
  type SetEintrag,
} from '../lib/sets'
import { itemId, type Fach, type LernItem } from '../types'

const zaehleSicher = (s: SetEintrag, p: Progress) => s.karten.filter((k) => stufeVon(p, standKey(s, k)) === 3).length

// ---- Übersicht aller Sets --------------------------------------------------

export function SetsListe() {
  const fach = findeFach(useParams().fach)
  const stand = useSets()
  const progress = useProgress()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  if (!fach) return <NichtGefunden />

  const eigene = eigeneSets(stand, fach)
  const feste = festeSets(fach)
  const gruppen = [...new Set(feste.map((s) => s.thema ?? ''))]

  const neu = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const id = legeSetAn(fach.id, name)
    setName('')
    navigate(`/${fach.id}/sets/${id}`)
  }

  return (
    <Seite>
      <Kopf zurueck={`/${fach.id}`} zurueckText={fach.titel} titel="Sets" />

      <section>
        <h2 className="mb-2 text-xs font-medium tracking-wider text-muted uppercase">Meine Sets</h2>
        {eigene.length > 0 && (
          <ul className="mb-4">
            {eigene.map((s) => (
              <SetZeile key={s.id} fach={fach} set={s} sicher={zaehleSicher(s, progress)} />
            ))}
          </ul>
        )}
        <form onSubmit={neu} className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Name für ein neues Set"
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 outline-none"
          />
          <button type="submit" disabled={!name.trim()} className={`${knopfSekundaer} disabled:opacity-40`}>
            Set anlegen
          </button>
        </form>
      </section>

      {gruppen.map((g) => (
        <section key={g} className="mt-10">
          <h2 className="mb-2 text-xs font-medium tracking-wider text-muted uppercase">{g}</h2>
          <ul>
            {feste
              .filter((s) => s.thema === g)
              .map((s) => (
                <SetZeile key={s.id} fach={fach} set={s} sicher={zaehleSicher(s, progress)} />
              ))}
          </ul>
        </section>
      ))}
    </Seite>
  )
}

function SetZeile({ fach, set, sicher }: { fach: Fach; set: SetEintrag; sicher: number }) {
  const n = set.karten.length
  return (
    <li className="flex items-center gap-3 border-b border-line py-3 last:border-0">
      <Link to={`/${fach.id}/sets/${set.id}`} className="group min-w-0 flex-1">
        <span className="block truncate font-medium group-hover:text-accent">{set.name}</span>
        <span className="text-xs text-muted tabular-nums">
          <RundenStand fach={fach} runde={{ set: set.id }}>
            {n} {n === 1 ? 'Karte' : 'Karten'}
          </RundenStand>
          {n > 0 ? ` · ${sicher} sicher` : ''}
        </span>
      </Link>
      {n > 0 && (
        <RundenLink fach={fach} runde={{ set: set.id }} weiter={() => 'Weiter'} className={`${knopfPrimaer} h-9 px-4 text-sm`}>
          Lernen
        </RundenLink>
      )}
    </li>
  )
}

// ---- Ein Set ---------------------------------------------------------------

export function SetDetail() {
  const { fach: fachId, set: setId } = useParams()
  const fach = findeFach(fachId)
  const stand = useSets()
  const progress = useProgress()
  const navigate = useNavigate()
  const [umbenennen, setUmbenennen] = useState<string | null>(null)

  const alle = useMemo(() => (fach ? kartenItems(fach.themen) : []), [fach])
  const set = fach ? findeSetIn(fach, stand, setId) : undefined
  if (!fach || !set) return <NichtGefunden />

  const nachId = new Map(alle.map((i) => [itemId(i), i]))
  const karten = set.karten.flatMap((k) => nachId.get(k) ?? [])

  const speichereName = (e: FormEvent) => {
    e.preventDefault()
    if (umbenennen !== null) benenneSet(set.id, umbenennen)
    setUmbenennen(null)
  }

  return (
    <Seite>
      <Kopf
        zurueck={`/${fach.id}/sets`}
        zurueckText="Sets"
        titel={set.name}
        unter={`${karten.length} ${karten.length === 1 ? 'Karte' : 'Karten'}`}
      />

      <div className="flex flex-wrap gap-2">
        {karten.length > 0 && (
          <>
            <RundenLink fach={fach} runde={{ set: set.id }} weiter={(k, n) => `Weiter bei Karte ${k} von ${n}`} className={knopfPrimaer}>
              Set lernen
            </RundenLink>
            <VonVorn fach={fach} runde={{ set: set.id }} />
          </>
        )}
        {!set.fest && umbenennen === null && (
          <>
            <button type="button" onClick={() => setUmbenennen(set.name)} className={knopfSekundaer}>
              Umbenennen
            </button>
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(`Set „${set.name}“ löschen? Die Karten selbst bleiben erhalten.`)) return
                loescheSet(set.id)
                navigate(`/${fach.id}/sets`)
              }}
              className={knopfSekundaer}
            >
              Löschen
            </button>
          </>
        )}
      </div>

      {umbenennen !== null && (
        <form onSubmit={speichereName} className="mt-3 flex gap-2">
          <input
            autoFocus
            value={umbenennen}
            onChange={(e) => setUmbenennen(e.target.value)}
            aria-label="Neuer Name"
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 outline-none"
          />
          <button type="submit" className={knopfPrimaer}>
            Speichern
          </button>
        </form>
      )}

      {karten.length > 0 && (
        <ul className="mt-8">
          {karten.map((i) => {
            const id = itemId(i)
            return (
              <li key={id} className="flex items-start gap-3 border-b border-line py-3 last:border-0">
                <Punkt stufe={stufeVon(progress, standKey(set, id))} className="mt-[0.45rem]" />
                <div className="min-w-0 flex-1">
                  <Text>{i.art === 'karte' ? i.karte.frage : ''}</Text>
                  <p className="mt-0.5 text-sm text-muted">
                    {/* Nur die erste Zeile: bei Vokabeln die Übersetzung. */}
                    <Text>{i.art === 'karte' ? i.karte.antwort.split('\n')[0] : ''}</Text>
                  </p>
                </div>
                {!set.fest && (
                  <button
                    type="button"
                    onClick={() => schalteKarteImSet(set.id, id)}
                    aria-label="Aus dem Set nehmen"
                    className="-mr-2 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-s0/40 hover:text-ink"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {!set.fest && <KartenWahl alle={alle} set={set} progress={progress} />}
    </Seite>
  )
}

// ---- Karten in ein eigenes Set aufnehmen -----------------------------------

const glatt = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')

type Filter = 'alle' | 'nicht' | 'mittel' | 'gemerkt'

function KartenWahl({ alle, set, progress }: { alle: LernItem[]; set: SetEintrag; progress: Progress }) {
  const notizen = useNotizen()
  const [frage, setFrage] = useState('')
  const [filter, setFilter] = useState<Filter>('alle')
  const index = useMemo(
    () => alle.map((i) => ({ i, text: glatt(i.art === 'karte' ? `${i.karte.frage} ${i.karte.antwort}` : '') })),
    [alle],
  )

  const woerter = glatt(frage).split(/\s+/).filter(Boolean)
  const zeigen = woerter.length > 0 || filter !== 'alle'
  const treffer = zeigen
    ? index
        .filter(({ i, text }) => {
          const id = itemId(i)
          if (filter === 'nicht' && stufeVon(progress, id) !== 1) return false
          if (filter === 'mittel' && stufeVon(progress, id) !== 2) return false
          if (filter === 'gemerkt' && !hatMarke(notizen, id)) return false
          return woerter.every((w) => text.includes(w))
        })
        .map((x) => x.i)
    : []

  const chips: [Filter, string][] = [
    ['alle', 'Alle'],
    ['nicht', 'Kann ich nicht'],
    ['mittel', 'Mittelmäßig'],
    ['gemerkt', 'Gemerkt'],
  ]

  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xs font-medium tracking-wider text-muted uppercase">Karten hinzufügen</h2>
      <label className="relative block">
        <span className="sr-only">Karten suchen</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={frage}
          onChange={(e) => setFrage(e.target.value)}
          className="h-12 w-full rounded-xl border border-line bg-surface pr-4 pl-10 outline-none"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`h-8 rounded-full border px-3.5 text-sm transition ${
              filter === id ? 'border-accent/30 bg-accent-soft text-accent-ink' : 'border-line text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {zeigen &&
        (treffer.length === 0 ? (
          <p className="mt-6 text-muted">Nichts gefunden.</p>
        ) : (
          <>
            <p className="mt-6 text-xs text-muted">
              {treffer.length} Treffer{treffer.length > 60 ? ', die ersten 60 werden angezeigt' : ''}
            </p>
            <ul className="mt-1">
              {treffer.slice(0, 60).map((i) => {
                const id = itemId(i)
                const drin = set.karten.includes(id)
                return (
                  <li key={id} className="border-b border-line last:border-0">
                    <button
                      type="button"
                      aria-pressed={drin}
                      onClick={() => schalteKarteImSet(set.id, id)}
                      className="flex w-full items-start gap-3 py-3 text-left"
                    >
                      <span
                        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border ${
                          drin ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line'
                        }`}
                      >
                        {drin && <Check className="size-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Text>{i.art === 'karte' ? i.karte.frage : ''}</Text>
                        <span className="mt-0.5 block text-xs text-muted">{i.thema.titel}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        ))}
    </section>
  )
}
