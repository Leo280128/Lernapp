import { useSyncExternalStore } from 'react'

/** Wird bei jeder Änderung durch den Nutzer gemeldet (nicht bei Änderungen
 *  durch den Abgleich mit dem Server). Der Geräte-Sync hört hier mit. */
const aenderungen = new Set<() => void>()
export function beiAenderung(f: () => void): () => void {
  aenderungen.add(f)
  return () => aenderungen.delete(f)
}

/** Kleiner persistenter Speicher mit React-Anbindung. Liegt in localStorage,
 *  wird über Tabs hinweg aktuell gehalten. */
export function erstelleStore<T>(key: string, standard: T, normalisiere: (roh: unknown) => T = (r) => r as T) {
  function lesen(): T {
    try {
      const roh = localStorage.getItem(key)
      return roh ? normalisiere(JSON.parse(roh)) : standard
    } catch {
      return standard
    }
  }

  let stand = lesen()
  const hoerer = new Set<() => void>()
  const melde = () => hoerer.forEach((f) => f())

  function ablegen(neu: T) {
    stand = neu
    try {
      localStorage.setItem(key, JSON.stringify(neu))
    } catch {
      // Ohne Speicher gilt der Stand nur für diese Sitzung.
    }
    melde()
  }

  window.addEventListener('storage', (e) => {
    if (e.key === key) {
      stand = lesen()
      melde()
    }
  })

  const abonnieren = (f: () => void) => {
    hoerer.add(f)
    return () => hoerer.delete(f)
  }

  return {
    get: () => stand,
    /** Änderung durch den Nutzer: speichern und den Sync anstoßen. */
    setze(neu: T) {
      ablegen(neu)
      aenderungen.forEach((f) => f())
    },
    /** Stand vom Server übernehmen: speichern, aber keinen Sync anstoßen. */
    ersetze: ablegen,
    use: () => useSyncExternalStore(abonnieren, () => stand),
  }
}
