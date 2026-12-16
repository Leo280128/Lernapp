import { Bookmark } from 'lucide-react'
import { useState } from 'react'
import { hatMarke, notizVon, schalteMarke, setzeNotiz, useNotizen } from '../lib/notizen'

/** Lesezeichen-Knopf: merkt eine Karte oder Aufgabe zum späteren Nachsehen. */
export function MarkeKnopf({ id, className = '' }: { id: string; className?: string }) {
  const an = hatMarke(useNotizen(), id)
  return (
    <button
      type="button"
      aria-pressed={an}
      aria-label={an ? 'Lesezeichen entfernen' : 'Lesezeichen setzen'}
      title={an ? 'Gemerkt' : 'Merken'}
      onClick={(e) => {
        e.stopPropagation()
        schalteMarke(id)
      }}
      className={`inline-flex size-9 items-center justify-center rounded-lg transition hover:bg-s0/40 ${
        an ? 'text-accent' : 'text-muted hover:text-ink'
      } ${className}`}
    >
      <Bookmark className="size-[1.15rem]" fill={an ? 'currentColor' : 'none'} />
    </button>
  )
}

/** Eigene Notiz zu einer Karte oder Aufgabe, wird beim Tippen gespeichert. */
export function NotizFeld({ id }: { id: string }) {
  const gespeichert = notizVon(useNotizen(), id)
  // Während des Tippens gilt der lokale Text, sonst der gespeicherte (auch von anderen Geräten).
  const [tippt, setTippt] = useState<string | null>(null)
  const text = tippt ?? gespeichert

  return (
    <label className="mt-6 block" onClick={(e) => e.stopPropagation()}>
      <span className="text-xs font-medium tracking-wider text-muted uppercase">Meine Notiz</span>
      <textarea
        value={text}
        rows={text.includes('\n') || text.length > 60 ? 4 : 2}
        placeholder="Eselsbrücke, Beispiel, was du dir merken willst …"
        onChange={(e) => {
          setTippt(e.target.value)
          setzeNotiz(id, e.target.value)
        }}
        onBlur={() => setTippt(null)}
        className="mt-2 w-full resize-y rounded-xl border border-line bg-surface p-3 text-sm leading-relaxed outline-none placeholder:text-muted/70 focus:border-muted"
      />
    </label>
  )
}

/** Kleiner Hinweis in Listen: Lesezeichen und/oder Notiz vorhanden. */
export function NotizHinweis({ id }: { id: string }) {
  const s = useNotizen()
  const marke = hatMarke(s, id)
  const notiz = notizVon(s, id).trim() !== ''
  if (!marke && !notiz) return null
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-muted">
      {marke && <Bookmark className="size-3.5 text-accent" fill="currentColor" aria-label="Gemerkt" />}
      {notiz && <span className="text-[11px] leading-none rounded bg-s0/50 px-1.5 py-1">Notiz</span>}
    </span>
  )
}
