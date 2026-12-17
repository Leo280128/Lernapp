import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { faecher } from '../lib/content'
import { merkeFach } from '../lib/fachwahl'

/** Schmale Leiste oben, mit der man jederzeit zwischen den Fächern wechselt. */
export default function FachLeiste() {
  const { pathname } = useLocation()
  const erster = pathname.split('/')[1]
  const aktuell = faecher.find((f) => f.id === erster)?.id

  useEffect(() => {
    if (aktuell) merkeFach(aktuell)
  }, [aktuell])

  if (faecher.length < 2) return null
  return (
    <nav
      aria-label="Fach wählen"
      className="sticky top-0 z-30 border-b border-line bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
        {faecher.map((f) => (
          <NavLink
            key={f.id}
            to={`/${f.id}`}
            aria-current={f.id === aktuell ? 'page' : undefined}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              f.id === aktuell
                ? 'border border-accent/30 bg-accent-soft text-accent-ink'
                : 'text-muted hover:text-ink'
            }`}
          >
            {f.titel}
          </NavLink>
        ))}
        <NavLink
          to="/einstellungen"
          className={`ml-auto shrink-0 rounded-full px-3 py-1.5 text-sm transition ${
            pathname.startsWith('/einstellungen')
              ? 'border border-accent/30 bg-accent-soft text-accent-ink'
              : 'text-muted hover:text-ink'
          }`}
        >
          Einstellungen
        </NavLink>
      </div>
    </nav>
  )
}