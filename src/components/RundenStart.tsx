import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { beendeDurchgang, frageVonVorn, rundenKey, rundenUrl, useAngefangen, type Runde } from '../lib/durchgang'
import type { Fach } from '../types'
import { knopfSekundaer } from './ui'

/** Startet eine Lernrunde. Ist sie schon angefangen, steht `weiter` auf dem Knopf. */
export function RundenLink({
  fach,
  runde,
  weiter,
  className,
  children,
}: {
  fach: Fach
  runde: Runde
  weiter: (karte: number, gesamt: number) => ReactNode
  className: string
  children: ReactNode
}) {
  const d = useAngefangen(rundenKey(fach, runde))
  return (
    <Link to={rundenUrl(fach, runde)} className={className}>
      {d ? weiter(d.pos + 1, d.stapel.length) : children}
    </Link>
  )
}

/** Setzt einen angefangenen Durchgang zurück; ohne angefangenen ist nichts zu sehen. */
export function VonVorn({ fach, runde, className = knopfSekundaer }: { fach: Fach; runde: Runde; className?: string }) {
  const key = rundenKey(fach, runde)
  if (!useAngefangen(key)) return null
  return (
    <button type="button" onClick={() => frageVonVorn() && beendeDurchgang(key)} className={className}>
      Von vorn
    </button>
  )
}

/** Text für einen angefangenen Durchgang, sonst `children`. */
export function RundenStand({ fach, runde, children }: { fach: Fach; runde: Runde; children?: ReactNode }) {
  const d = useAngefangen(rundenKey(fach, runde))
  return <>{d ? `Karte ${d.pos + 1} von ${d.stapel.length}` : children}</>
}
