import { useSyncExternalStore } from 'react'
import { erstelleStore } from './store'

/** Bewegter Hintergrund (gefaltete Glasscheiben wie im Lern-Tracker).
 *  Gehört dem Gerät und läuft nicht mit dem Sync: Was am Mac schön ist,
 *  kostet auf dem iPad Akku. */
export interface HintergrundWerte {
  an: boolean
}

const store = erstelleStore<HintergrundWerte>('abi-lernapp:hintergrund:v1', { an: true }, (r) => ({
  an: (r as Partial<HintergrundWerte> | null)?.an !== false,
}))

export const useHintergrund = store.use
/** `ersetze` statt `setze`: speichert, ohne den Sync anzustoßen. */
export const setzeHintergrund = (an: boolean) => store.ersetze({ an })

/** Farben aus dem Tracker; hell mit hellem Grund, dunkel mit Nachtblau. */
export const FARBEN = {
  hell: { color1: '#aeb8cc', color2: '#eef0f4', color3: '#ffffff' },
  dunkel: { color1: '#1e3cc8', color2: '#06081e', color3: '#96d7ff' },
}
export const TEMPO = 0.5
export const KORN = 0.12
export const SCHLEIER = 0.55

const dunkelFrage = () => window.matchMedia('(prefers-color-scheme: dark)')

function istDunkel(): boolean {
  const t = document.documentElement.getAttribute('data-theme')
  return t ? t === 'dark' : dunkelFrage().matches
}

function abonnieren(f: () => void) {
  const mq = dunkelFrage()
  mq.addEventListener('change', f)
  const obs = new MutationObserver(f)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => {
    mq.removeEventListener('change', f)
    obs.disconnect()
  }
}

export const useDunkel = () => useSyncExternalStore(abonnieren, istDunkel)
