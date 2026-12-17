/** Theme-Umschaltung: hell, dunkel oder System. Speichert in localStorage. */

export type Theme = 'light' | 'dark' | 'system'

const KEY = 'lernapp-theme'

export function getTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    // localStorage kann blockiert sein (Safari privat) — dann eben System.
  }
  return 'system'
}

export function applyTheme(theme: Theme) {
  const html = document.documentElement
  if (theme === 'system') html.removeAttribute('data-theme')
  else html.setAttribute('data-theme', theme)
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // egal — gilt dann nur für diese Sitzung
  }
  applyTheme(theme)
}