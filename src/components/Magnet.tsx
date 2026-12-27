import type { PointerEvent, ReactNode } from 'react'
import { motion, useReducedMotion, useSpring } from 'framer-motion'

const feder = { stiffness: 220, damping: 20, mass: 0.6 }

/** Zieht den Inhalt sanft zum Mauszeiger und lässt ihn beim Verlassen
 *  zurückfedern. Gemessen wird an der ruhenden Hülle, bewegt nur der Inhalt,
 *  sonst schaukelt sich beides auf. Finger und Stift lösen nichts aus. */
export function Magnet({
  children,
  zug,
  className = '',
}: {
  children: ReactNode
  /** Größter Ausschlag in Pixeln, erreicht am Rand der Hülle. */
  zug: number
  className?: string
}) {
  const ruhig = useReducedMotion()
  const x = useSpring(0, feder)
  const y = useSpring(0, feder)

  const folge = (e: PointerEvent<HTMLDivElement>) => {
    if (ruhig || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    x.set(((e.clientX - r.left) / r.width - 0.5) * 2 * zug)
    y.set(((e.clientY - r.top) / r.height - 0.5) * 2 * zug)
  }
  const los = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <div className={className} onPointerMove={folge} onPointerLeave={los} onPointerCancel={los}>
      <motion.div style={{ x, y }}>
        {children}
      </motion.div>
    </div>
  )
}
