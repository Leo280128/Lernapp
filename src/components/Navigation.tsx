import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BarChart3, ChevronDown, FlaskConical, House, Layers, Search, Settings, Target, type LucideIcon } from 'lucide-react'
import { faecher } from '../lib/content'
import { letztesFach, merkeFach } from '../lib/fachwahl'
import { datumVon, proTag, serie, useLog } from '../lib/log'
import { jetzt } from '../lib/wiederholung'
import { titelKlasse } from './ui'

/* Aufbau wie im Lern-Tracker: ab 1100px eine Seitenleiste, darunter (Handy,
   iPad) eine Leiste am unteren Rand; das Fach wechselt man
   dort über den Titel der Übersicht. */

interface Ziel {
  to: string
  label: string
  kurz: string
  Icon: LucideIcon
  aktiv: boolean
}

function useNavigationsziele() {
  const { pathname } = useLocation()
  const [, erster, zweiter] = pathname.split('/')
  const imFach = faecher.find((f) => f.id === erster)?.id
  const fach = imFach ?? faecher.find((f) => f.id === letztesFach())?.id ?? faecher[0]?.id
  const seite = imFach ? zweiter : erster
  const mitVersuchen = faecher.find((f) => f.id === (imFach ?? fach))?.themen.some((t) => (t.versuche?.length ?? 0) > 0) ?? false
  const unterseiten = ['sets', 'statistik', 'suche', 'versuche', 'schwachstellen', 'einstellungen']

  const ziele: Ziel[] = [
    { to: `/${fach}`, label: 'Übersicht', kurz: 'Übersicht', Icon: House, aktiv: !!imFach && !unterseiten.includes(seite ?? '') },
    { to: `/${fach}/sets`, label: 'Sets', kurz: 'Sets', Icon: Layers, aktiv: seite === 'sets' },
    { to: `/${fach}/statistik`, label: 'Statistik', kurz: 'Statistik', Icon: BarChart3, aktiv: seite === 'statistik' },
    { to: `/${fach}/suche`, label: 'Suche', kurz: 'Suche', Icon: Search, aktiv: seite === 'suche' },
    { to: `/${fach}/versuche`, label: 'Versuche', kurz: 'Versuche', Icon: FlaskConical, aktiv: seite === 'versuche' },
    { to: `/${fach}/schwachstellen`, label: 'Schwachstellen', kurz: 'Schwächen', Icon: Target, aktiv: seite === 'schwachstellen' },
    { to: '/einstellungen', label: 'Einstellungen', kurz: 'Optionen', Icon: Settings, aktiv: seite === 'einstellungen' },
  ]
  return { ziele: ziele.filter((z) => mitVersuchen || z.label !== 'Versuche'), imFach, inLernrunde: seite === 'lernen' }
}

const pille = 'absolute inset-0 rounded-[15px] border border-accent/35 bg-accent-soft'
const gleiten = { type: 'spring', stiffness: 420, damping: 36 } as const

/** Gleitende Markierung hinter dem gewählten Eintrag einer Liste mit gleich
 *  hohen Zeilen. Der Ort kommt aus dem Listenplatz statt aus einer Messung:
 *  Beim Wechsel springt die Seite nach oben, eine Messung läge dann daneben. */
function Marke({ platz, schritt, className }: { platz: number; schritt: number; className: string }) {
  return (
    <motion.span
      aria-hidden="true"
      className={`absolute ${className}`}
      initial={false}
      animate={{ y: Math.max(0, platz) * schritt, opacity: platz < 0 ? 0 : 1 }}
      transition={gleiten}
    />
  )
}

export function Seitenleiste() {
  const { ziele, imFach } = useNavigationsziele()
  const { aktuell: tage } = serie(proTag(useLog()), datumVon(jetzt()))

  return (
    <aside className="sticky top-0 hidden h-dvh w-[246px] shrink-0 flex-col gap-4 overflow-y-auto py-6 pr-3.5 pl-5 min-[1100px]:flex">
      <div className="flex items-center gap-2.5 p-2">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-[38px] shrink-0 rounded-[11px]" />
        <div className="min-w-0">
          <p className="truncate text-[0.9rem] font-semibold tracking-[-0.012em]">Abi Lernapp</p>
          <p className="text-[0.74rem] text-muted">{tage > 0 ? `${tage} ${tage === 1 ? 'Tag' : 'Tage'} in Folge` : 'Noch keine Serie'}</p>
        </div>
      </div>

      <nav aria-label="Fach wählen" className="relative flex flex-col gap-[4px] rounded-[18px] bg-[var(--track)] p-[4px] backdrop-blur-xl">
        <Marke
          platz={faecher.findIndex((f) => f.id === imFach)}
          schritt={44}
          className="inset-x-[4px] top-[4px] h-[40px] rounded-[14px] bg-[var(--surface-3)] shadow-[0_1px_3px_rgb(13_20_36/0.16)]"
        />
        {faecher.map((f) => (
          <Link
            key={f.id}
            to={`/${f.id}`}
            aria-current={f.id === imFach ? 'true' : undefined}
            className={`relative flex h-[40px] items-center rounded-[14px] px-3 text-[0.89rem] transition-colors ${f.id === imFach ? 'font-semibold text-ink' : 'font-[550] text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-ink'}`}
          >
            <span className="truncate">{f.titel}</span>
          </Link>
        ))}
      </nav>

      <nav aria-label="Hauptnavigation" className="relative flex flex-col gap-[4px]">
        <Marke
          platz={ziele.findIndex((z) => z.aktiv)}
          schritt={46}
          className="inset-x-0 top-0 h-[42px] rounded-[13px] bg-[var(--pill)] shadow-[var(--shadow)]"
        />
        {ziele.map((z) => (
          <Link
            key={z.label}
            to={z.to}
            aria-current={z.aktiv ? 'page' : undefined}
            className={`relative flex h-[42px] items-center gap-[11px] rounded-[13px] px-3 text-[0.89rem] font-[550] transition-colors ${z.aktiv ? 'font-semibold text-[var(--pill-ink)]' : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-ink'}`}
          >
            <z.Icon className="size-[18px] shrink-0" />
            <span className="truncate">{z.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  )
}

/** Titel der Übersicht. Ohne Seitenleiste (Handy, iPad hochkant) ist er zugleich
 *  die Fächerwahl: Darüber liegt ein unsichtbares Auswahlfeld, das die gewohnte Auswahl des Geräts öffnet. */
export function FachTitel({ id, titel }: { id: string; titel: string }) {
  const navigate = useNavigate()
  return (
    <div className="relative rounded-xl focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-accent">
      <h1 className={`${titelKlasse} flex items-center gap-2`}>
        {titel}
        {faecher.length > 1 && (
          <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink min-[1100px]:hidden" aria-hidden="true">
            <ChevronDown className="size-5" />
          </span>
        )}
      </h1>
      {faecher.length > 1 && (
        <select
          aria-label="Fach wechseln"
          value={id}
          onChange={(e) => navigate(`/${e.target.value}`)}
          className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0 min-[1100px]:hidden"
        >
          {faecher.map((f) => (
            <option key={f.id} value={f.id}>
              {f.titel}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

/** Leiste unten; in der Lernrunde ausgeblendet, dort stehen die Bewertungsknöpfe. */
export function Tabbar() {
  const { ziele, imFach, inLernrunde } = useNavigationsziele()

  // Zuletzt geöffnetes Fach merken; die Leiste ist auf jeder Seite eingebunden.
  useEffect(() => {
    if (imFach) merkeFach(imFach)
  }, [imFach])

  if (inLernrunde) return null
  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center gap-0.5 border-t border-line bg-bg/85 px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] backdrop-blur-md min-[1100px]:hidden"
    >
      {ziele.map((z) => (
        <Link
          key={z.label}
          to={z.to}
          aria-label={z.label}
          aria-current={z.aktiv ? 'page' : undefined}
          className={`relative flex min-h-11 max-w-[124px] flex-1 flex-col items-center justify-center gap-0.5 text-[0.66rem] font-medium ${z.aktiv ? 'text-accent' : 'text-muted'}`}
        >
          {z.aktiv && <motion.span layoutId="tab-pille" className={pille} transition={gleiten} />}
          <z.Icon className="relative size-[21px]" />
          <span className="relative">{z.kurz}</span>
        </Link>
      ))}
    </nav>
  )
}
