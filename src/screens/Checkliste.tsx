import type { ReactNode } from 'react'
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
  const liste = fach && checklisteVon(fach.id)
  if (!fach || !liste) return <NichtGefunden />

  const an = (e: { id: string }) => hatMarke(stand, hakenId(fach.id, e.id))
  const wechsle = (e: { id: string }) => schalteMarke(hakenId(fach.id, e.id))
  const leer = ![...liste.abschnitte.flatMap((a) => a.eintraege), ...liste.endkontrolle].some(an)

  return (
    <Seite>
      <Kopf
        zurueck={`/${fach.id}`}
        zurueckText={fach.titel}
        titel="Schreib-Checkliste"
        unter="Such dir vor dem Schreiben aus jedem passenden Abschnitt etwas aus. Hake es ab, sobald es in deinem Text steht."
      />

      {liste.abschnitte.map((a, i) => (
        <Klappe key={a.titel} titel={a.titel} tipp={a.tipp} fertig={a.eintraege.filter(an).length} ziel={a.ziel} offen={i === 0}>
          <ul>
            {a.eintraege.map((e) => (
              <li key={e.id} className="border-t border-line">
                <Haken an={an(e)} onWechsel={() => wechsle(e)}>
                  <Inhalt e={e} />
                </Haken>
              </li>
            ))}
          </ul>
        </Klappe>
      ))}

      <Klappe
        titel="Endkontrolle"
        tipp="Die letzten fünf Minuten, wenn der Text fertig ist."
        fertig={liste.endkontrolle.filter(an).length}
        ziel={liste.endkontrolle.length}
      >
        <ul>
          {liste.endkontrolle.map((e) => (
            <li key={e.id} className="border-t border-line">
              <Haken an={an(e)} onWechsel={() => wechsle(e)}>
                {e.text}
              </Haken>
            </li>
          ))}
        </ul>
      </Klappe>

      <Klappe titel="Musterabsatz" tipp="Acht Bausteine in einem Absatz. Bau ihn mit deinem Thema nach.">
        <p className="border-t border-line px-4 py-4 leading-relaxed" lang="en">
          <Betont>{liste.muster}</Betont>
        </p>
      </Klappe>

      <Klappe titel="Statt … lieber …" tipp="Bessere Wörter für das, was man zu oft schreibt.">
        <dl>
          {liste.statt.map(([alt, neu]) => (
            <div key={alt} className="border-t border-line px-4 py-3">
              <dt className="text-sm text-muted">{alt}</dt>
              <dd className="font-semibold">{neu}</dd>
            </div>
          ))}
        </dl>
      </Klappe>

      <button type="button" disabled={leer} onClick={() => neuerText(fach.id)} className={`${knopfSekundaer} mt-5 w-full`}>
        Neuer Text: alle Haken entfernen
      </button>
    </Seite>
  )
}

function Klappe({ titel, tipp, fertig = 0, ziel, offen = false, children }: {
  titel: string
  tipp: string
  fertig?: number
  ziel?: number
  offen?: boolean
  children: ReactNode
}) {
  return (
    <details open={offen} className="group mb-3 overflow-hidden rounded-2xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--surface-2)] [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold tracking-tight">{titel}</h2>
          <span className="mt-0.5 hidden text-sm text-muted group-open:block">{tipp}</span>
        </span>
        {ziel !== undefined && (
          <span className={`mt-0.5 shrink-0 text-sm tabular-nums ${fertig >= ziel ? 'font-semibold text-accent-ink' : 'text-muted'}`}>
            {fertig} von {ziel}
          </span>
        )}
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="mt-1 shrink-0 text-muted transition group-open:rotate-180">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      {children}
    </details>
  )
}

function Haken({ an, onWechsel, children }: { an: boolean; onWechsel: () => void; children: ReactNode }) {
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
      <span className={`min-w-0 flex-1 self-center transition-opacity ${an ? 'opacity-55' : ''}`}>{children}</span>
    </button>
  )
}

function Inhalt({ e }: { e: Formulierung }) {
  return (
    <>
      <span className="block font-semibold" lang="en">{e.text}</span>
      <span className="block text-sm text-muted">{e.deutsch}</span>
      <span className="mt-1.5 block text-[0.95rem]" lang="en">
        <Betont>{e.beispiel}</Betont>
      </span>
      {e.achtung && <span className="mt-1 block text-sm text-muted">Achtung: {e.achtung}</span>}
    </>
  )
}

/** Hebt hervor, was zwischen Sternchen steht. */
function Betont({ children }: { children: string }) {
  return children.split('*').map((teil, i) =>
    i % 2 ? <strong key={i} className="font-semibold text-accent-ink">{teil}</strong> : teil,
  )
}
