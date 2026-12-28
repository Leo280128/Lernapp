import { useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Kopf, knopfSekundaer, NichtGefunden, Seite } from '../components/ui'
import { checklisteVon, hakenId, neuerText, type Formulierung } from '../lib/checkliste'
import { findeFach } from '../lib/content'
import { hatMarke, schalteMarke, useNotizen } from '../lib/notizen'

/** Formulierungen zum Abhaken beim Schreiben eines Übungstextes. */
export default function Checkliste() {
  const fach = findeFach(useParams().fach)
  const stand = useNotizen()
  const abschnitte = fach && checklisteVon(fach.id)
  if (!fach || !abschnitte) return <NichtGefunden />

  const an = (e: Formulierung) => hatMarke(stand, hakenId(fach.id, e.id))
  const anzahl = abschnitte.flatMap((a) => a.eintraege).filter(an).length

  return (
    <Seite>
      <Kopf
        zurueck={`/${fach.id}`}
        zurueckText={fach.titel}
        titel="Schreib-Checkliste"
        unter="Such dir vor dem Schreiben aus jedem Abschnitt etwas aus. Hake es ab, sobald es in deinem Text steht."
      />

      {abschnitte.map((a) => {
        const fertig = a.eintraege.filter(an).length
        return (
          <section key={a.titel} className="mb-8">
            <div className="mb-2 flex items-baseline justify-between gap-4 px-1">
              <h2 className="text-lg font-semibold tracking-tight">{a.titel}</h2>
              <span className={`shrink-0 text-sm tabular-nums ${fertig >= a.ziel ? 'font-semibold text-accent-ink' : 'text-muted'}`}>
                {fertig} von {a.ziel}
              </span>
            </div>
            <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
              {a.eintraege.map((e) => (
                <li key={e.id} className="border-b border-line last:border-0">
                  <Zeile e={e} an={an(e)} onWechsel={() => schalteMarke(hakenId(fach.id, e.id))} />
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      <button type="button" disabled={anzahl === 0} onClick={() => neuerText(fach.id)} className={`${knopfSekundaer} w-full`}>
        Neuer Text: alle Haken entfernen
      </button>
    </Seite>
  )
}

function Zeile({ e, an, onWechsel }: { e: Formulierung; an: boolean; onWechsel: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={an}
      onClick={onWechsel}
      className="flex w-full cursor-pointer items-start gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[var(--surface-2)]"
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border transition ${
          an ? 'border-transparent bg-[var(--pill)] text-[var(--pill-ink)]' : 'border-muted/60 text-transparent'
        }`}
      >
        <Check className="size-3.5" strokeWidth={3} />
      </span>
      <span className={`min-w-0 flex-1 transition-opacity ${an ? 'opacity-55' : ''}`}>
        <span className="block font-semibold" lang="en">{e.text}</span>
        <span className="block text-sm text-muted">{e.deutsch}</span>
        <span className="mt-1.5 block text-[0.95rem]" lang="en">
          {e.beispiel.split('*').map((teil, i) =>
            i % 2 ? <strong key={i} className="font-semibold text-accent-ink">{teil}</strong> : teil,
          )}
        </span>
        {e.achtung && <span className="mt-1 block text-sm text-muted">Achtung: {e.achtung}</span>}
      </span>
    </button>
  )
}
