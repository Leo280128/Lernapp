import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Formel, Text } from '../components/Mathe'
import { MarkeKnopf, NotizFeld, NotizHinweis } from '../components/Notiz'
import { Kopf, NichtGefunden, Punkt, Seite } from '../components/ui'
import { alleItems, findeFach } from '../lib/content'
import { hatMarke, notizVon, useNotizen } from '../lib/notizen'
import { stufeVon, useProgress } from '../lib/progress'
import { itemId, itemTitel, type LernItem } from '../types'

const glatt = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')

function volltext(i: LernItem): string {
  if (i.art === 'karte') return `${i.karte.frage} ${i.karte.antwort} ${(i.karte.tags ?? []).join(' ')}`
  const a = i.aufgabe
  return `${a.titel} ${a.aufgabe} ${a.schritte.map((s) => `${s.titel} ${s.inhalt}`).join(' ')} ${a.ergebnis ?? ''}`
}

type Filter = 'alle' | 'gemerkt' | 'notiz'

export default function Suche() {
  const fach = findeFach(useParams().fach)
  const notizen = useNotizen()
  const progress = useProgress()
  const [frage, setFrage] = useState('')
  const [filter, setFilter] = useState<Filter>('alle')

  const index = useMemo(
    () => (fach ? alleItems(fach.themen).map((item) => ({ item, text: glatt(volltext(item)) })) : []),
    [fach],
  )
  if (!fach) return <NichtGefunden />

  const woerter = glatt(frage).split(/\s+/).filter(Boolean)
  const treffer = index
    .filter(({ item, text }) => {
      const id = itemId(item)
      if (filter === 'gemerkt' && !hatMarke(notizen, id)) return false
      if (filter === 'notiz' && notizVon(notizen, id).trim() === '') return false
      const alles = `${text} ${glatt(notizVon(notizen, id))}`
      return woerter.every((w) => alles.includes(w))
    })
    .map((x) => x.item)

  const zeigen = woerter.length > 0 || filter !== 'alle'
  const chips: [Filter, string][] = [
    ['alle', 'Alle'],
    ['gemerkt', 'Gemerkt'],
    ['notiz', 'Mit Notiz'],
  ]

  return (
    <Seite>
      <Kopf zurueck={`/${fach.id}`} zurueckText={fach.titel} titel="Suche" unter="Durch alle Karten und Aufgaben, auch deine Notizen." />

      <label className="relative block">
        <span className="sr-only">Suchbegriff</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
        <input
          autoFocus
          type="search"
          value={frage}
          onChange={(e) => setFrage(e.target.value)}
          placeholder="z. B. Helicase, Okazaki, Gendrift …"
          className="h-12 w-full rounded-xl border border-line bg-surface pr-4 pl-10 outline-none"
        />
      </label>

      <div className="mt-3 flex gap-2">
        {chips.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`h-8 rounded-full border px-3.5 text-sm transition ${
              filter === id
                ? 'border-accent/30 bg-accent-soft text-accent-ink'
                : 'border-line text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!zeigen ? (
        <p className="mt-8 text-muted">Tippe einen Begriff ein oder wähle „Gemerkt“, um deine Lesezeichen zu sehen.</p>
      ) : treffer.length === 0 ? (
        <p className="mt-8 text-muted">Nichts gefunden.</p>
      ) : (
        <>
          <p className="mt-6 text-xs text-muted">
            {treffer.length} {treffer.length === 1 ? 'Treffer' : 'Treffer'}
            {treffer.length > 60 ? ', die ersten 60 werden angezeigt' : ''}
          </p>
          <ul className="mt-1">
            {treffer.slice(0, 60).map((i) => {
              const id = itemId(i)
              return (
                <li key={id} className="border-b border-line last:border-0">
                  {i.art === 'karte' ? (
                    <details className="group py-3.5">
                      <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
                        <Punkt stufe={stufeVon(progress, id)} className="mt-[0.45rem]" />
                        <div className="min-w-0 flex-1">
                          <Text>{i.karte.frage}</Text>
                          <p className="mt-0.5 text-xs text-muted">{i.thema.titel}</p>
                        </div>
                        <NotizHinweis id={id} />
                      </summary>
                      <div className="pt-3 pl-5 text-muted">
                        <Text>{i.karte.antwort}</Text>
                        {i.karte.formel && <Formel tex={i.karte.formel} className="text-ink" />}
                        <div className="mt-3 flex items-center gap-2">
                          <MarkeKnopf id={id} className="-ml-2" />
                          <Link to={`/${fach.id}/${i.thema.id}`} className="text-sm hover:text-ink hover:underline">
                            Zum Thema
                          </Link>
                        </div>
                        <NotizFeld id={id} />
                      </div>
                    </details>
                  ) : (
                    <Link to={`/${fach.id}/${i.thema.id}/aufgabe/${i.aufgabe.id}`} className="group flex items-start gap-3 py-3.5">
                      <Punkt stufe={stufeVon(progress, id)} className="mt-[0.45rem]" />
                      <div className="min-w-0 flex-1">
                        <span className="group-hover:text-accent">{itemTitel(i)}</span>
                        <p className="mt-0.5 text-xs text-muted">Aufgabe · {i.thema.titel}</p>
                      </div>
                      <NotizHinweis id={id} />
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Seite>
  )
}