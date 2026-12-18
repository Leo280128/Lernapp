import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Verteilung } from '../lib/progress'
import { BALKEN_REIHENFOLGE, STUFEN } from '../lib/stufen'
import type { Schwierigkeit, Stufe } from '../types'

// ---- Knöpfe --------------------------------------------------------------
//
// Pill-Form (rounded-full) und Akzent-Tönung wie `.btn--primary` aus
// index.css: getöntes Glas, kein Farbklotz. Sekundärknopf bleibt Glas
// mit heller Kante; beim Überfahren wird die Kante sichtbar (CSS).

const knopf =
  'inline-flex h-11 select-none items-center justify-center rounded-full px-5 text-sm font-medium transition active:scale-[0.98] disabled:opacity-40'
export const knopfPrimaer = `${knopf} border border-accent/30 bg-accent-soft text-accent-ink hover:bg-accent/20`
export const knopfSekundaer = `${knopf} border border-line bg-surface`

// ---- Seitenrahmen --------------------------------------------------------

export function Seite({ children, breit = false }: { children: ReactNode; breit?: boolean }) {
  return (
    <div className={`mx-auto w-full ${breit ? 'max-w-5xl' : 'max-w-2xl'} px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)] sm:px-5`}>
      <div className="view lese">{children}</div>
    </div>
  )
}

/** Seitentitel wie `.page-head h1` im Lern-Tracker. */
export const titelKlasse = 'text-[clamp(2.1rem,4.8vw,3rem)] leading-[1.04] font-medium tracking-[-0.042em] text-balance'

export function Kopf({
  zurueck,
  zurueckText = 'Zurück',
  titel,
  unter,
}: {
  zurueck: string
  zurueckText?: string
  titel: string
  unter?: ReactNode
}) {
  return (
    <header className="pt-6 pb-7">
      <Link
        to={zurueck}
        className="-ml-1 inline-flex items-center gap-1 py-2 pr-3 text-[0.8rem] text-muted hover:text-ink"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {zurueckText}
      </Link>
      <h1 className={`mt-2 ${titelKlasse}`}>{titel}</h1>
      {unter && <div className="mt-2 text-[0.9rem] text-muted">{unter}</div>}
    </header>
  )
}

export function NichtGefunden() {
  return (
    <Seite>
      <Kopf zurueck="/" zurueckText="Zur Übersicht" titel="Nicht gefunden" />
      <p className="text-muted">Diese Seite gibt es nicht (mehr).</p>
    </Seite>
  )
}

// ---- Stufen-Anzeigen -----------------------------------------------------

export function Punkt({ stufe, className = '' }: { stufe: Stufe; className?: string }) {
  return (
    <span
      className={`inline-block size-2 shrink-0 rounded-full ${STUFEN[stufe].punkt} ${className}`}
      title={STUFEN[stufe].label}
    />
  )
}

export function Balken({ v, className = '', spur = 'bg-s0' }: { v: Verteilung; className?: string; spur?: string }) {
  const gesamt = v[0] + v[1] + v[2] + v[3]
  return (
    <div
      className={`flex h-1.5 gap-px overflow-hidden rounded-full ${spur} ${className}`}
      role="img"
      aria-label={BALKEN_REIHENFOLGE.map((s) => `${v[s]} ${STUFEN[s].kurz}`).join(', ')}
    >
      {gesamt > 0 &&
        BALKEN_REIHENFOLGE.filter((s) => s !== 0 && v[s] > 0).map((s) => (
          <div key={s} className={STUFEN[s].punkt} style={{ width: `${(v[s] / gesamt) * 100}%` }} />
        ))}
    </div>
  )
}

export function Legende({ v, className = '' }: { v: Verteilung; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted ${className}`}>
      {BALKEN_REIHENFOLGE.filter((s) => v[s] > 0).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <Punkt stufe={s} />
          {v[s]} {STUFEN[s].kurz}
        </span>
      ))}
    </div>
  )
}

/** Die drei Bewertungsknöpfe. Tastatur (1/2/3) steuert der jeweilige Screen. */
export function StufenKnoepfe({
  onWahl,
  aktuell,
}: {
  onWahl: (s: 1 | 2 | 3) => void
  aktuell?: Stufe
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {([1, 2, 3] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onWahl(s)}
          className={`flex h-14 select-none flex-col items-center justify-center rounded-xl border px-1 text-center text-sm leading-tight font-medium transition active:scale-[0.98] ${STUFEN[s].text} ${
            aktuell === s ? STUFEN[s].aktiv : 'border-line bg-surface hover:border-current'
          }`}
        >
          {STUFEN[s].label}
          <span className="mt-0.5 hidden text-[11px] font-normal text-muted sm:block">Taste {s}</span>
        </button>
      ))}
    </div>
  )
}

export function SchwierigkeitsPunkte({ wert }: { wert: Schwierigkeit }) {
  const text = ['', 'leicht', 'mittel', 'schwer'][wert]
  return (
    <span className="inline-flex items-center gap-0.5" title={`Schwierigkeit: ${text}`} aria-label={`Schwierigkeit: ${text}`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-2.5 w-1 rounded-full ${i <= wert ? 'bg-ink' : 'bg-s0'}`} />
      ))}
    </span>
  )
}

/** Kennzeichnet Wahlpflichtbausteine; Pflicht ist der Normalfall und bleibt unmarkiert. */
export function BausteinMarke({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[11px] leading-none font-medium whitespace-nowrap text-accent ${className}`}
    >
      Wahlpflicht
    </span>
  )
}

export function Bild({ pfad }: { pfad?: string }) {
  if (!pfad) return null
  // Heller Hintergrund, damit Diagramme mit weißem Grund auch im Dark Mode lesbar sind.
  return <img src={`${import.meta.env.BASE_URL}assets/${pfad}`} alt="" className="my-4 max-h-72 w-full rounded-xl bg-white object-contain p-2" />
}

export function Quelle({ children }: { children: string }) {
  return <p className="mt-6 text-xs text-muted">Quelle: {children}</p>
}