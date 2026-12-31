import { useSyncExternalStore } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { auswahlStore, type Auswahlen } from './auswahl'
import { durchgangStore, ohneAlte, type Durchgaenge } from './durchgang'
import { zieleStore, type Lernziele } from './einstellungen'
import { logStore, type Log } from './log'
import { eigeneStore, type EigeneStand } from './eigene'
import { notizenStore, type NotizenStand } from './notizen'
import { progressStore, type Progress } from './progress'
import { setsStore, type SetsStand } from './sets'
import { beiAenderung } from './store'
import { STANDARD_SUPABASE } from './sync-config'
import { zeitStore, type Zeit } from './zeit'

/** Geräte-Sync über Supabase: Ein Konto, eine Zeile mit dem gesamten Lernstand.
 *  Beim Abgleich wird pro Eintrag die jüngere Fassung genommen, es geht also
 *  nichts verloren, wenn zwei Geräte zwischendurch offline gelernt haben. */

// ---- Zugangsdaten --------------------------------------------------------

export interface Zugang {
  url: string
  anonKey: string
}
const ZUGANG_KEY = 'abi-lernapp:supabase'

export function holeZugang(): Zugang | null {
  try {
    const roh = localStorage.getItem(ZUGANG_KEY)
    if (roh) {
      const z = JSON.parse(roh) as Zugang
      if (z.url && z.anonKey) return z
    }
  } catch {
    // weiter mit den Build-Werten
  }
  const url = import.meta.env.VITE_SUPABASE_URL || STANDARD_SUPABASE.url
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || STANDARD_SUPABASE.anonKey
  return url && anonKey ? { url, anonKey } : null
}

export function speichereZugang(z: Zugang | null) {
  try {
    if (z) localStorage.setItem(ZUGANG_KEY, JSON.stringify(z))
    else localStorage.removeItem(ZUGANG_KEY)
  } catch {
    // ignorieren
  }
  client = null
  clientZugang = null
  void starte()
}

// ---- Zusammenführen ------------------------------------------------------

export interface Stand {
  v: 1
  progress: Progress
  log: Log
  notizen: NotizenStand
  eigene?: EigeneStand
  sets?: SetsStand
  zeit?: Zeit
  durchgaenge?: Durchgaenge
  auswahl?: Auswahlen
  ziele: Lernziele
}

export function aktuellerStand(): Stand {
  return {
    v: 1,
    progress: progressStore.get(),
    log: logStore.get(),
    notizen: notizenStore.get(),
    eigene: eigeneStore.get(),
    sets: setsStore.get(),
    zeit: zeitStore.get(),
    durchgaenge: durchgangStore.get(),
    auswahl: auswahlStore.get(),
    ziele: zieleStore.get(),
  }
}

function neuere<T>(a: Record<string, T>, b: Record<string, T>, zeit: (x: T) => number): Record<string, T> {
  const aus = { ...a }
  for (const [k, v] of Object.entries(b)) if (!aus[k] || zeit(v) > zeit(aus[k])) aus[k] = v
  return aus
}

export function fuehreZusammen(a: Stand, b: Partial<Stand>): Stand {
  return {
    v: 1,
    progress: neuere(a.progress, b.progress ?? {}, (e) => e.zuletzt),
    // Pro Tag und Gerät wächst der Zähler nur; der größere Wert ist der aktuellere.
    log: neuere(a.log, b.log ?? {}, (t) => t.n),
    notizen: {
      notizen: neuere(a.notizen.notizen, b.notizen?.notizen ?? {}, (x) => x.t),
      marken: neuere(a.notizen.marken, b.notizen?.marken ?? {}, (x) => x.t),
    },
    eigene: {
      karten: neuere(a.eigene?.karten ?? {}, b.eigene?.karten ?? {}, (x) => x.t),
      themen: neuere(a.eigene?.themen ?? {}, b.eigene?.themen ?? {}, (x) => x.t),
      geaendert: neuere(a.eigene?.geaendert ?? {}, b.eigene?.geaendert ?? {}, (x) => x.t),
      weg: neuere(a.eigene?.weg ?? {}, b.eigene?.weg ?? {}, (x) => x.t),
    },
    sets: { sets: neuere(a.sets?.sets ?? {}, b.sets?.sets ?? {}, (x) => x.t) },
    zeit: neuere(a.zeit ?? {}, b.zeit ?? {}, (ms) => ms),
    durchgaenge: ohneAlte(neuere(a.durchgaenge ?? {}, b.durchgaenge ?? {}, (x) => x.t)),
    // Bei gleichem Alter gilt der Server, sonst überschreiben sich zwei Geräte ständig gegenseitig.
    auswahl: neuere(b.auswahl ?? {}, a.auswahl ?? {}, (x) => x.t),
    ziele: (b.ziele?.t ?? 0) > a.ziele.t ? { ...a.ziele, ...b.ziele } : a.ziele,
  }
}

/** Vergleich unabhängig von der Schlüsselreihenfolge (jsonb sortiert Schlüssel um). */
function gleich(a: unknown, b: unknown): boolean {
  const norm = (x: unknown): unknown =>
    Array.isArray(x)
      ? x.map(norm)
      : x && typeof x === 'object'
        ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1)).map(([k, v]) => [k, norm(v)]))
        : x
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b))
}

function uebernehmen(s: Stand) {
  progressStore.ersetze(s.progress)
  logStore.ersetze(s.log)
  notizenStore.ersetze(s.notizen)
  if (s.eigene) eigeneStore.ersetze(s.eigene)
  if (s.sets) setsStore.ersetze(s.sets)
  if (s.zeit) zeitStore.ersetze(s.zeit)
  if (s.durchgaenge) durchgangStore.ersetze(s.durchgaenge)
  if (s.auswahl) auswahlStore.ersetze(s.auswahl)
  zieleStore.ersetze(s.ziele)
}

// ---- Status --------------------------------------------------------------

export type Phase = 'aus' | 'abgemeldet' | 'laeuft' | 'synchron' | 'offline' | 'fehler'
export interface SyncStatus {
  phase: Phase
  email: string | null
  zuletzt: number | null
  meldung: string | null
}

let status: SyncStatus = { phase: 'aus', email: null, zuletzt: null, meldung: null }
const hoerer = new Set<() => void>()
function setzeStatus(teil: Partial<SyncStatus>) {
  status = { ...status, ...teil }
  hoerer.forEach((f) => f())
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (f) => {
      hoerer.add(f)
      return () => hoerer.delete(f)
    },
    () => status,
  )
}

// ---- Verbindung ----------------------------------------------------------

let client: SupabaseClient | null = null
let clientZugang: Zugang | null = null

export async function holeClient(): Promise<SupabaseClient | null> {
  const z = holeZugang()
  if (!z) return null
  if (!client || clientZugang?.url !== z.url || clientZugang?.anonKey !== z.anonKey) {
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(z.url, z.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'abi-lernapp:auth' },
    })
    clientZugang = z
  }
  return client
}

export async function anmelden(email: string, passwort: string, neuesKonto: boolean): Promise<string | null> {
  const c = await holeClient()
  if (!c) return 'Zugangsdaten fehlen.'
  const r = neuesKonto
    ? await c.auth.signUp({ email, password: passwort })
    : await c.auth.signInWithPassword({ email, password: passwort })
  if (r.error) return r.error.message
  if (neuesKonto && !r.data.session) return 'Bestätige die E-Mail, die Supabase dir geschickt hat, und melde dich dann an.'
  await starte()
  return null
}

export async function abmelden() {
  const c = await holeClient()
  await c?.auth.signOut()
  setzeStatus({ phase: 'abgemeldet', email: null, meldung: null })
}

const TABELLE = 'lernapp_zustand'
let laeuft = false
let nochmal = false

/** Holt den Stand vom Server, führt ihn mit dem lokalen zusammen und schreibt
 *  das Ergebnis zurück, falls der Server noch etwas Neues braucht. */
export async function syncen(): Promise<void> {
  if (laeuft) {
    nochmal = true
    return
  }
  const c = await holeClient()
  if (!c) return setzeStatus({ phase: 'aus' })
  const { data: auth } = await c.auth.getSession()
  const session: Session | null = auth.session
  if (!session) return setzeStatus({ phase: 'abgemeldet', email: null })
  if (!navigator.onLine) return setzeStatus({ phase: 'offline', email: session.user.email ?? null })

  laeuft = true
  setzeStatus({ phase: 'laeuft', email: session.user.email ?? null, meldung: null })
  try {
    const { data, error } = await c.from(TABELLE).select('daten').eq('user_id', session.user.id).maybeSingle()
    if (error) throw error
    const remote = (data?.daten ?? {}) as Partial<Stand>
    const lokal = aktuellerStand()
    const gemeinsam = fuehreZusammen(lokal, remote)
    if (!gleich(gemeinsam, lokal)) uebernehmen(gemeinsam)
    // Zurückschreiben, wenn der Server nicht schon genau diesen Stand hat.
    if (!data || !gleich(gemeinsam, remote)) {
      const { error: e2 } = await c
        .from(TABELLE)
        .upsert({ user_id: session.user.id, daten: gemeinsam, updated_at: new Date().toISOString() })
      if (e2) throw e2
    }
    setzeStatus({ phase: 'synchron', zuletzt: Date.now() })
  } catch (e) {
    const text = e instanceof Error ? e.message : (e as { message?: string })?.message ?? 'Unbekannter Fehler'
    setzeStatus({
      phase: navigator.onLine ? 'fehler' : 'offline',
      meldung: /relation .* does not exist|schema cache/i.test(text)
        ? 'Die Tabelle „lernapp_zustand“ fehlt noch in Supabase (supabase/schema.sql ausführen).'
        : text,
    })
  } finally {
    laeuft = false
    if (nochmal) {
      nochmal = false
      void syncen()
    }
  }
}

// ---- Auslöser ------------------------------------------------------------

/** Sofort nachsehen, was auf dem Server liegt. */
export function gleicheAb() {
  if (holeZugang()) void syncen()
}

let gestartet = false
let verzoegerung: ReturnType<typeof setTimeout> | undefined

async function starte() {
  const c = await holeClient()
  if (!c) return setzeStatus({ phase: 'aus', email: null })
  await syncen()
}

/** Einmal beim App-Start: gleicht ab und hält die Geräte danach aktuell. */
export function starteSync() {
  if (gestartet) return
  gestartet = true
  void starte()

  // Nach jeder eigenen Änderung kurz warten und dann abgleichen.
  beiAenderung(() => {
    if (!holeZugang()) return
    clearTimeout(verzoegerung)
    verzoegerung = setTimeout(hochladen, 2500)
  })
  function hochladen() {
    clearTimeout(verzoegerung)
    verzoegerung = undefined
    void syncen()
  }
  // Beim Verlassen der App nicht auf die Wartezeit warten, sonst fehlen die letzten Karten.
  const beimVerlassen = () => verzoegerung !== undefined && hochladen()
  window.addEventListener('pagehide', beimVerlassen)
  // Beim Zurückkehren in die App und beim Wiederkommen des Netzes.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') beimVerlassen()
    else gleicheAb()
  })
  window.addEventListener('online', () => holeZugang() && void syncen())
  // Falls die App lange offen liegt: ab und zu nachsehen, was das andere Gerät gemacht hat.
  setInterval(() => {
    if (document.visibilityState === 'visible' && holeZugang()) void syncen()
  }, 60_000)
}
