import { useState, type FormEvent } from 'react'
import { Check, Layers, Plus } from 'lucide-react'
import { istWeg, useEigene } from '../lib/eigene'
import { istImSet, legeSetAn, schalteKarteImSet, setsVon, useSets } from '../lib/sets'

/** Knopf „Set“ an einer Karte: klappt eine kleine Liste der Sets dieses Fachs
 *  auf. Ein Tipp legt die Karte hinein oder nimmt sie heraus; unten lässt sich
 *  gleich ein neues Set mit dieser Karte anlegen. */
/** Liegt in einer umbrechenden Flex-Zeile: Der Knopf steht neben den anderen,
 *  die aufgeklappte Liste nimmt darunter die ganze Breite ein. */
export function SetKnopf({ fach, karte }: { fach: string; karte: string }) {
  const sets = setsVon(useSets(), fach)
  const eigene = useEigene()
  const [offen, setOffen] = useState(false)
  const [name, setName] = useState('')
  const drin = sets.filter(([, s]) => istImSet(s, karte)).length

  const neu = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    legeSetAn(fach, name, [karte])
    setName('')
  }

  return (
    <div className="contents" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-expanded={offen}
        onClick={() => setOffen((o) => !o)}
        className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm transition hover:bg-s0/40 ${
          drin > 0 ? 'text-accent' : 'text-muted hover:text-ink'
        }`}
      >
        <Layers className="size-[1.1rem]" />
        {drin > 0 ? `In ${drin} ${drin === 1 ? 'Set' : 'Sets'}` : 'Zu Set'}
      </button>

      {offen && (
        <div className="mt-2 basis-full rounded-2xl border border-line bg-surface p-2">
          {sets.length > 0 && (
            <ul className="mb-1">
              {sets.map(([id, s]) => {
                const an = istImSet(s, karte)
                return (
                  <li key={id}>
                    <button
                      type="button"
                      aria-pressed={an}
                      onClick={() => schalteKarteImSet(id, karte)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-s0/40"
                    >
                      <span
                        className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${
                          an ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line'
                        }`}
                      >
                        {an && <Check className="size-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{s.name}</span>
                      <span className="text-xs text-muted tabular-nums">{s.karten.filter((k) => !istWeg(eigene, k)).length}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="px-2 pt-1 text-xs text-muted">Neues Set</p>
          <form onSubmit={neu} className="flex gap-2 p-1">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Name für ein neues Set"
              className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={!name.trim()}
              aria-label="Set anlegen"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-muted transition hover:text-ink disabled:opacity-40"
            >
              <Plus className="size-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
