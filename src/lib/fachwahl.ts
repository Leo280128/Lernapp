/** Merkt sich das zuletzt geöffnete Fach, damit die App dort startet. */
const KEY = 'abi-lernapp:letztes-fach'

export function letztesFach(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function merkeFach(id: string) {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    // egal
  }
}
