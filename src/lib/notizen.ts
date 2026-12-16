import { erstelleStore } from './store'

/** Eigene Notizen und Lesezeichen zu Karten und Aufgaben. Jeder Eintrag trägt
 *  einen Zeitstempel, damit der Abgleich zwischen Geräten die jüngere Fassung wählt. */
export interface NotizenStand {
  notizen: Record<string, { text: string; t: number }>
  marken: Record<string, { an: boolean; t: number }>
}

export const notizenStore = erstelleStore<NotizenStand>(
  'abi-lernapp:notizen:v1',
  { notizen: {}, marken: {} },
  (r) => {
    const o = (r ?? {}) as Partial<NotizenStand>
    return { notizen: o.notizen ?? {}, marken: o.marken ?? {} }
  },
)
export const useNotizen = notizenStore.use

export function setzeNotiz(id: string, text: string) {
  const s = notizenStore.get()
  notizenStore.setze({ ...s, notizen: { ...s.notizen, [id]: { text, t: Date.now() } } })
}

export function schalteMarke(id: string) {
  const s = notizenStore.get()
  const an = !s.marken[id]?.an
  notizenStore.setze({ ...s, marken: { ...s.marken, [id]: { an, t: Date.now() } } })
}

export const hatMarke = (s: NotizenStand, id: string) => !!s.marken[id]?.an
export const notizVon = (s: NotizenStand, id: string) => s.notizen[id]?.text ?? ''
