import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import { knopfPrimaer, knopfSekundaer } from './ui'
import type { Karte } from '../types'

/** Unauffälliger Knopf oben rechts auf der Rückseite. Klappt die Aktionen
 *  darunter auf, statt sie über den Kartentext zu legen. */
export function KartenMenue({ onBearbeiten, onAusSet, onLoeschen }: {
  onBearbeiten: () => void
  /** Nur in einer Set-Runde. */
  onAusSet?: () => void
  onLoeschen: () => void
}) {
  const [offen, setOffen] = useState(false)
  const eintrag = 'h-9 rounded-full border border-line px-3.5 text-sm transition hover:bg-s0/40'
  return (
    <div className="contents" data-eigene-tasten>
      <button
        type="button"
        aria-expanded={offen}
        aria-label="Karte bearbeiten oder entfernen"
        onClick={() => setOffen((o) => !o)}
        className="-mt-2.5 -mr-2.5 grid size-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-s0/40 hover:text-ink"
      >
        <Ellipsis className="size-[1.1rem]" />
      </button>
      {offen && (
        <div className="mt-2 flex basis-full flex-wrap gap-2">
          <button type="button" onClick={onBearbeiten} className={eintrag}>
            Bearbeiten
          </button>
          {onAusSet && (
            <button type="button" onClick={onAusSet} className={eintrag}>
              Aus Set entfernen
            </button>
          )}
          <button type="button" onClick={onLoeschen} className={`${eintrag} text-s1`}>
            Löschen
          </button>
        </div>
      )}
    </div>
  )
}

/** Vorder- und Rückseite ändern. Bei Vokabeln folgt die Gegenrichtung von selbst. */
export function KarteBearbeiten({ karte, onSpeichern, onAbbrechen }: {
  karte: Karte
  onSpeichern: (frage: string, antwort: string) => void
  onAbbrechen: () => void
}) {
  const [frage, setFrage] = useState(karte.frage)
  const [antwort, setAntwort] = useState(karte.antwort)
  const ok = frage.trim() !== '' && antwort.trim() !== ''
  const vokabel = !!karte.umgekehrt
  // 16px Schrift, sonst zoomt das iPad beim Tippen hinein.
  const feld = 'mt-1.5 field-sizing-content w-full resize-none rounded-xl border border-line bg-transparent px-3 py-2.5 text-base leading-relaxed text-ink outline-none focus:border-ink'
  return (
    <form
      data-eigene-tasten
      className="flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) onSpeichern(frage, antwort)
      }}
    >
      <label className="block text-sm text-muted">
        {vokabel ? 'Englisch' : 'Vorderseite'}
        <textarea value={frage} onChange={(e) => setFrage(e.target.value)} rows={2} className={feld} />
      </label>
      <label className="mt-4 block text-sm text-muted">
        {vokabel ? 'Deutsch' : 'Rückseite'}
        <textarea value={antwort} onChange={(e) => setAntwort(e.target.value)} rows={6} className={feld} />
      </label>
      <div className="mt-5 flex gap-2">
        <button type="submit" disabled={!ok} className={`${knopfPrimaer} disabled:opacity-40`}>
          Speichern
        </button>
        <button type="button" onClick={onAbbrechen} className={knopfSekundaer}>
          Abbrechen
        </button>
      </div>
    </form>
  )
}
