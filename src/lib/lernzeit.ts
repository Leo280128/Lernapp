import { useSyncExternalStore } from 'react'
import { datumVon } from './log'
import { holeClient } from './sync'

/** Verbindung zum Lern-Tracker: Die Lernapp misst, wie lange du aktiv Karten
 *  bearbeitest, und trägt die Zeit als Eintrag in die Tabelle `sessions` des
 *  Trackers ein (gleiches Supabase-Konto). Der Tracker holt sie beim nächsten
 *  Abgleich von selbst und zeigt sie beim passenden Fach an. */

const KEY_BLOCK = 'abi-lernapp:lernzeit:block'
const KEY_QUEUE = 'abi-lernapp:lernzeit:queue'
const KEY_CFG = 'abi-lernapp:lernzeit:cfg'

/** Zwischen zwei Bewertungen zählt höchstens so viel als Lernzeit. */
const MAX_LUECKE = 120_000
/** Wer so lange nichts tut, beginnt einen neuen Block. */
const PAUSE = 10 * 60_000
/** Für die allererste Karte eines Blocks, deren Lesezeit nicht gemessen ist. */
const ERSTE_KARTE = 45_000

export interface TrackerConfig {
  an: boolean
  /** Pro Lernapp-Fach das Tracker-Fach. Fehlt ein Eintrag, wird es am Namen erkannt. */
  faecher: Record<string, string>
}

/** Namensanfänge, an denen ein Tracker-Fach erkannt wird. */
const NAMEN: Record<string, string[]> = {
  biologie: ['bio'],
  erdkunde: ['erd', 'geo'],
  'erdkunde-lernzettel': ['erd', 'geo'],
  englisch: ['engl'],
}

interface Block {
  fach: string
  start: number
  last: number
  ms: number
  n: number
}
export interface Eintrag {
  id: string
  fach: string
  datum: string
  start: number
  ende: number
  minuten: number
  n: number
}

function lies<T>(key: string, std: T): T {
  try {
    const r = localStorage.getItem(key)
    return r ? (JSON.parse(r) as T) : std
  } catch {
    return std
  }
}
function schreib(key: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(v))
  } catch {
    // ohne Speicher gilt nur diese Sitzung
  }
}

export const holeConfig = (): TrackerConfig => ({ an: true, faecher: {}, ...lies<Partial<TrackerConfig>>(KEY_CFG, {}) })
export function setzeConfig(c: Partial<TrackerConfig>) {
  schreib(KEY_CFG, { ...holeConfig(), ...c })
  setzeStatus({})
  void sendeAlles()
}

// ---- Messen --------------------------------------------------------------

/** Das Fach der gerade offenen Seite (erstes Pfadstück hinter dem Basispfad). */
function aktuellesFach(): string | null {
  const rest = location.pathname.slice(import.meta.env.BASE_URL.length - 1).split('/')[1]
  return rest && rest !== 'einstellungen' ? rest : null
}

// ---- Läuft der Tracker-Timer? -------------------------------------------

/** Zuletzt bekannter Zustand des Timers im Tracker (liegt in dessen `settings`). */
let timerLaeuft = false
let timerGeprueft = 0

async function pruefeTimer(): Promise<void> {
  try {
    const c = await holeClient()
    if (!c || !navigator.onLine) return
    const { data: auth } = await c.auth.getSession()
    const user = auth.session?.user
    if (!user) return
    const { data, error } = await c.from('settings').select('timer').eq('user_id', user.id).maybeSingle()
    if (error) return
    const t = (data as { timer?: { running?: boolean } | null } | null)?.timer
    timerLaeuft = !!t && t.running === true
    timerGeprueft = Date.now()
    if (timerLaeuft) {
      // Läuft der Timer, zählt die Lernapp nichts: offenen Block wegwerfen.
      schreib(KEY_BLOCK, null)
    }
  } catch {
    // ohne Verbindung gilt der letzte bekannte Stand
  }
}

/** Bei jeder Bewertung aufrufen: verbucht die Zeit seit der letzten Aktion. */
export function aktivitaet(jetzt = Date.now()) {
  if (!holeConfig().an) return
  // Stand ggf. neu holen; gilt für die nächste Bewertung.
  if (jetzt - timerGeprueft > 20_000) void pruefeTimer()
  if (timerLaeuft) {
    schreib(KEY_BLOCK, null)
    return
  }
  const fach = aktuellesFach()
  if (!fach) return
  let b = lies<Block | null>(KEY_BLOCK, null)
  if (b && (jetzt - b.last > PAUSE || b.fach !== fach)) {
    abschliessen(b)
    b = null
  }
  if (!b) b = { fach, start: jetzt, last: jetzt, ms: ERSTE_KARTE, n: 1 }
  else b = { ...b, ms: b.ms + Math.min(jetzt - b.last, MAX_LUECKE), last: jetzt, n: b.n + 1 }
  schreib(KEY_BLOCK, b)
}

function abschliessen(b: Block) {
  const minuten = Math.round(b.ms / 60_000)
  if (b.ms < 30_000 || minuten < 1) return
  const q = lies<Eintrag[]>(KEY_QUEUE, [])
  q.push({ id: crypto.randomUUID(), fach: b.fach, datum: datumVon(b.start), start: b.start, ende: b.last, minuten, n: b.n })
  schreib(KEY_QUEUE, q.slice(-300))
}

/** Aktuellen Block beenden, z. B. wenn die App verlassen wird. */
export function beendeBlock() {
  const b = lies<Block | null>(KEY_BLOCK, null)
  if (b) {
    abschliessen(b)
    schreib(KEY_BLOCK, null)
  }
  void sendeAlles()
}

// ---- Senden --------------------------------------------------------------

export interface LernzeitStatus {
  wartend: number
  fach: string | null
  meldung: string | null
}
let status: LernzeitStatus = { wartend: lies<Eintrag[]>(KEY_QUEUE, []).length, fach: null, meldung: null }
const hoerer = new Set<() => void>()
function setzeStatus(t: Partial<LernzeitStatus>) {
  status = { ...status, ...t, wartend: lies<Eintrag[]>(KEY_QUEUE, []).length }
  hoerer.forEach((f) => f())
}
export const useLernzeitStatus = () =>
  useSyncExternalStore(
    (f) => {
      hoerer.add(f)
      return () => hoerer.delete(f)
    },
    () => status,
  )

export interface TrackerFach {
  id: string
  name: string
}

/** Fächer des Trackers, damit man das richtige wählen kann. */
export async function ladeFaecher(): Promise<TrackerFach[]> {
  const c = await holeClient()
  if (!c) return []
  const { data } = await c.from('subjects').select('id,name').is('deleted_at', null).eq('archived', false).order('sort_order')
  return (data ?? []) as TrackerFach[]
}

function findeFach(faecher: TrackerFach[], appFach: string): TrackerFach | null {
  const gewaehlt = holeConfig().faecher[appFach]
  if (gewaehlt) {
    const f = faecher.find((x) => x.id === gewaehlt)
    if (f) return f
  }
  const anfaenge = NAMEN[appFach] ?? [appFach.slice(0, 4)]
  return faecher.find((f) => anfaenge.some((a) => f.name.trim().toLowerCase().startsWith(a))) ?? null
}

let laeuft = false
export async function sendeAlles(): Promise<void> {
  void pruefeTimer()
  const q = lies<Eintrag[]>(KEY_QUEUE, [])
  setzeStatus({})
  if (laeuft || q.length === 0 || !holeConfig().an || !navigator.onLine) return
  laeuft = true
  try {
    const c = await holeClient()
    if (!c) return
    const { data: auth } = await c.auth.getSession()
    const user = auth.session?.user
    if (!user) return
    const trackerFaecher = await ladeFaecher()
    const jetzt = new Date().toISOString()
    const fehlend = new Set<string>()
    const bereit: Eintrag[] = []
    const zeilen = []
    let letztes: string | null = null
    for (const e of q) {
      const fach = findeFach(trackerFaecher, e.fach ?? 'biologie')
      if (!fach) {
        fehlend.add(e.fach ?? 'biologie')
        continue
      }
      letztes = fach.name
      bereit.push(e)
      zeilen.push({
        id: e.id,
        user_id: user.id,
        subject_id: fach.id,
        date: e.datum,
        minutes: e.minuten,
        topic: `Karteikarten · ${e.n} ${e.n === 1 ? 'Bewertung' : 'Bewertungen'}`,
        note: 'Automatisch aus der Lernapp',
        focus: null,
        source: 'manual',
        started_at: new Date(e.start).toISOString(),
        ended_at: new Date(e.ende).toISOString(),
        created_at: jetzt,
        updated_at: jetzt,
        deleted_at: null,
      })
    }
    const hinweis = fehlend.size
      ? `Kein passendes Tracker-Fach für ${[...fehlend].join(', ')}. Wähle es in den Einstellungen aus.`
      : null
    if (zeilen.length === 0) {
      setzeStatus({ meldung: hinweis })
      return
    }
    // Gleiche id ergibt keinen zweiten Eintrag, falls ein Versuch halb durchging.
    const { error } = await c.from('sessions').upsert(zeilen, { onConflict: 'id' })
    if (error) throw error
    const ids = new Set(bereit.map((e) => e.id))
    schreib(KEY_QUEUE, lies<Eintrag[]>(KEY_QUEUE, []).filter((e) => !ids.has(e.id)))
    setzeStatus({ fach: letztes, meldung: hinweis })
  } catch (e) {
    setzeStatus({ meldung: e instanceof Error ? e.message : ((e as { message?: string })?.message ?? 'Senden fehlgeschlagen') })
  } finally {
    laeuft = false
  }
}

export function starteLernzeit() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') beendeBlock()
    else void sendeAlles()
  })
  window.addEventListener('pagehide', beendeBlock)
  window.addEventListener('online', () => void sendeAlles())
  setInterval(() => void sendeAlles(), 120_000)
  setInterval(() => void pruefeTimer(), 30_000)
  void pruefeTimer()
  void sendeAlles()
}
