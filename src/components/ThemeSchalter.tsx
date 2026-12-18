import { useState } from 'react'
import { setzeHintergrund, useHintergrund } from '../lib/hintergrund'
import { getTheme, setTheme, type Theme } from '../lib/theme'

const OPTIONEN: { wert: Theme; label: string }[] = [
  { wert: 'system', label: 'System' },
  { wert: 'light', label: 'Hell' },
  { wert: 'dark', label: 'Dunkel' },
]

/** Drei Knöpfe unter „Darstellung“ in den Einstellungen. */
export default function ThemeSchalter() {
  const [theme, setState] = useState<Theme>(getTheme)
  const hintergrund = useHintergrund()

  return (
    <section className="mt-12">
      <h2 className="font-medium">Darstellung</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Hell, dunkel oder wie dein Gerät eingestellt ist.
      </p>
      <div className="mt-4 inline-flex rounded-full bg-s0 p-1">
        {OPTIONEN.map((o) => (
          <button
            key={o.wert}
            type="button"
            aria-pressed={theme === o.wert}
            onClick={() => {
              setTheme(o.wert)
              setState(o.wert)
            }}
            className={`rounded-full px-4 py-1.5 text-sm transition ${
              theme === o.wert
                ? 'bg-accent-soft text-accent-ink font-medium'
                : 'text-muted hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <h2 className="mt-8 font-medium">Bewegter Hintergrund</h2>
      <div className="mt-4 inline-flex rounded-full bg-s0 p-1">
        {([true, false] as const).map((an) => (
          <button
            key={String(an)}
            type="button"
            aria-pressed={hintergrund.an === an}
            onClick={() => setzeHintergrund(an)}
            className={`rounded-full px-4 py-1.5 text-sm transition ${
              hintergrund.an === an ? 'bg-accent-soft text-accent-ink font-medium' : 'text-muted hover:text-ink'
            }`}
          >
            {an ? 'An' : 'Aus'}
          </button>
        ))}
      </div>
    </section>
  )
}