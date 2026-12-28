// 3D-Karte mit Neigung zur Maus, Lichtreflex und gestaffeltem Einblenden.
// Angepasst aus der Vorlage "animated-3d-card" (framer-motion): als Link
// aufs Thema, mit Platz für ein Auswahl-Häkchen und den Lernstand.
import { useState, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from 'framer-motion'

const KARTEN_THEMEN = {
  slate: { verlauf: 'from-slate-600 via-slate-700 to-slate-900', glow: 'rgba(100,116,139,0.55)' },
  blue: { verlauf: 'from-blue-600 via-blue-700 to-indigo-900', glow: 'rgba(59,130,246,0.55)' },
  teal: { verlauf: 'from-cyan-600 via-teal-700 to-teal-900', glow: 'rgba(20,184,166,0.5)' },
  violet: { verlauf: 'from-violet-600 via-purple-700 to-purple-900', glow: 'rgba(139,92,246,0.55)' },
  amber: { verlauf: 'from-amber-600 via-orange-700 to-orange-900', glow: 'rgba(245,158,11,0.5)' },
  rose: { verlauf: 'from-rose-600 via-rose-700 to-rose-900', glow: 'rgba(244,63,94,0.5)' },
} as const

export type KartenThema = keyof typeof KARTEN_THEMEN

// Spanne in Grad von Rand zu Rand: mx/my laufen von -0.5 bis 0.5, am Rand kippt
// die Karte also um 0,45° – so viel wie die Karten im Lern-Tracker.
const NEIGUNG = 0.9
const PERSPEKTIVE = 560 // px, wie im Lern-Tracker
const FEDER = { stiffness: 300, damping: 30, mass: 0.6 }

interface Karte3DProps {
  titel: string
  to: string
  thema?: KartenThema
  /** Kleine Zeile ganz oben links (z. B. Nummer, Baustein). */
  oben?: ReactNode
  beschreibung?: ReactNode
  /** Unterer Abschluss (z. B. Fortschrittsbalken). */
  unten?: ReactNode
  /** Bedienelement oben rechts, liegt über dem Link. */
  aktion?: ReactNode
  gedimmt?: boolean
}

export function Karte3D({ titel, to, thema = 'slate', oben, beschreibung, unten, aktion, gedimmt }: Karte3DProps) {
  const ruhig = useReducedMotion()
  const [hover, setHover] = useState(false)
  const { verlauf, glow } = KARTEN_THEMEN[thema]

  // Mausposition relativ zur Kartenmitte, -0.5 … 0.5
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotateY = useSpring(useTransform(mx, (v) => v * NEIGUNG), FEDER)
  const rotateX = useSpring(useTransform(my, (v) => -v * NEIGUNG), FEDER)
  const winkel = useTransform(mx, (v) => 120 + v * 70)
  const reflex = useMotionTemplate`linear-gradient(${winkel}deg, transparent 38%, rgba(255,255,255,0.2) 50%, transparent 62%)`

  const bewegen = (e: PointerEvent<HTMLDivElement>) => {
    if (ruhig || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  const verlassen = () => {
    setHover(false)
    mx.set(0)
    my.set(0)
  }

  return (
    <motion.div
      onPointerMove={bewegen}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={verlassen}
      whileTap={{ scale: 0.985 }}
      style={{ rotateX, rotateY, transformPerspective: PERSPEKTIVE }}
      className="group relative h-full rounded-2xl shadow-lg ring-1 ring-white/10 transition-shadow duration-500 hover:shadow-2xl has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent"
    >
      {/* Leuchten hinter der Karte */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-1 -z-10 rounded-3xl blur-xl"
        style={{ background: glow }}
        initial={false}
        animate={{ opacity: hover ? 0.55 : 0 }}
        transition={{ duration: 0.4 }}
      />

      {/* Hintergrund: Verlauf und Reflex (beschnitten) */}
      <div
        aria-hidden
        className={`absolute inset-0 overflow-hidden rounded-2xl transition-[filter,opacity] duration-300 ${gedimmt ? 'opacity-60 saturate-[.3]' : ''}`}
      >
        <motion.div
          className={`absolute inset-0 bg-gradient-to-br ${verlauf}`}
          initial={false}
          animate={{ scale: hover ? 1.03 : 1 }}
          transition={{ duration: 0.4 }}
        />
        {/* Abdunklung unten für lesbare Schrift */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
        <motion.div
          className="absolute -inset-full"
          style={{ background: reflex }}
          initial={false}
          animate={{ opacity: hover ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        />
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/15 via-transparent to-white/5" />
      </div>

      {/* Inhalt. Kein translateZ: das schob Text und Häkchen je nach Spalte zum Rand. */}
      <div
        className={`relative flex h-full min-h-44 flex-col justify-between gap-5 p-5 text-white transition-opacity duration-300 ${gedimmt ? 'opacity-70' : ''}`}
      >
        <div className="-mt-1 flex h-8 items-center gap-2 pr-10 text-[11px] font-medium tracking-wide text-white/75">{oben}</div>
        <div>
          <h3 className="text-[1.0625rem] leading-snug font-semibold tracking-tight text-balance drop-shadow-sm">
            {titel}
          </h3>
          {beschreibung && <p className="mt-1.5 text-sm text-white/80">{beschreibung}</p>}
          {unten && <div className="mt-4">{unten}</div>}
        </div>
      </div>

      {/* Die ganze Karte ist der Link; das Bedienelement liegt darüber. */}
      <Link
        to={to}
        aria-label={titel}
        className="absolute inset-0 rounded-2xl outline-none"
      />

      {aktion && (
        <div className="absolute top-4 right-4">{aktion}</div>
      )}
    </motion.div>
  )
}

const rasterVarianten: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}

const eintragVarianten: Variants = {
  hidden: { opacity: 0, y: 28, rotateX: -12, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 110, damping: 14, mass: 0.7 },
  },
}

/** Raster, das seine Karten beim ersten Sichtbarwerden gestaffelt einblendet. */
export function Karte3DRaster({ children }: { children: ReactNode }) {
  return (
    <motion.ul
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      style={{ perspective: 1500 }}
      variants={rasterVarianten}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
    >
      {children}
    </motion.ul>
  )
}

export function Karte3DEintrag({ children }: { children: ReactNode }) {
  return (
    <motion.li variants={eintragVarianten}>{children}</motion.li>
  )
}
