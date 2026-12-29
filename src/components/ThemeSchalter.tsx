import { useState } from 'react'
import { setzeHintergrund, useHintergrund } from '../lib/hintergrund'
import { getTheme, setTheme, type Theme } from '../lib/theme'

const OPTIONEN: { wert: Theme; label: string }[] = [
  { wert: 'system', label: 'System' },
  { wert: 'light', label: 'Hell' },
  { wert: 'dark', label: 'Dunkel' },
]

/** „Darstellung“ in den Einstellungen: je Zeile links der Name, rechts die Auswahl. */
export default function ThemeSchalter() {
  const [theme, setState] = useState<Theme>(getTheme)
  const hintergrund = useHintergrund()

  return (
    <section className="mt-12">
      <h2 className="font-medium">Darstellung</h2>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-sm">Farben</span>
        <div role="group" aria-label="Farben" className="inline-flex rounded-full bg-s0 p-1">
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
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-sm">Bewegter Hintergrund</span>
        <div role="group" aria-label="Bewegter Hintergrund" className="inline-flex rounded-full bg-s0 p-1">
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
      </div>
    </section>
  )
}