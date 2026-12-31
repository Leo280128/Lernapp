import { useRef, useState } from 'react'
import Klappe from '../components/Klappe'
import { Text } from '../components/Mathe'
import SyncPanel from '../components/SyncPanel'
import ThemeSchalter from '../components/ThemeSchalter'
import TrackerPanel from '../components/TrackerPanel'
import { Kopf, knopfSekundaer, Seite } from '../components/ui'
import { alleItems, entfernteKarten, faecher } from '../lib/content'
import { stelleKarteWiederHer, useEigene } from '../lib/eigene'
import { setzeZiele, useZiele } from '../lib/einstellungen'
import { exportieren, importieren, stufeVon, useProgress, zuruecksetzen } from '../lib/progress'
import { SCHRIFTGROESSEN, setzeSchrift, useSchrift } from '../lib/schrift'
import { itemId } from '../types'

export default function Einstellungen() {
  const progress = useProgress()
  const datei = useRef<HTMLInputElement>(null)
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null)
  const entfernt = entfernteKarten(useEigene())
  const ziele = useZiele()
  const schrift = useSchrift()
  // Zurücksetzen bietet nur Themen an, in denen es etwas zurückzusetzen gibt.
  const bewertet = faecher.flatMap((fach) => {
    const themen = fach.themen.flatMap((t) => {
      const ids = alleItems([t]).map(itemId)
      const n = ids.filter((id) => stufeVon(progress, id) > 0).length
      return n > 0 ? [{ id: t.id, titel: t.titel, ids, n }] : []
    })
    return themen.length > 0 ? [{ id: fach.id, titel: fach.titel, themen }] : []
  })
  const anzahl = Object.keys(progress).filter((id) => progress[id].stufe > 0).length

  function exportStarten() {
    const url = URL.createObjectURL(exportieren())
    const a = document.createElement('a')
    a.href = url
    a.download = `abi-lernstand-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function importStarten(f: File | undefined) {
    if (!f) return
    try {
      const n = importieren(await f.text())
      setMeldung({
        ok: true,
        text: n === 0 ? 'Nichts Neues in der Datei, dein Stand war schon aktueller.' : `${n} Bewertungen übernommen.`,
      })
    } catch (e) {
      setMeldung({ ok: false, text: e instanceof Error ? e.message : 'Datei konnte nicht gelesen werden.' })
    }
    if (datei.current) datei.current.value = ''
  }

  return (
    <Seite>
      <Kopf zurueck="/" zurueckText="Übersicht" titel="Einstellungen" />

      <section>
        <h2 className="font-medium">Lernziele</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Karten und Aufgaben pro Tag
            <input
              type="number"
              min={1}
              max={500}
              value={ziele.tagesziel}
              onChange={(e) => setzeZiele({ tagesziel: Math.min(500, Math.max(1, Number(e.target.value) || 1)) })}
              className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none"
            />
          </label>
          <label className="block text-sm">
            Prüfungsdatum
            <input
              type="date"
              value={ziele.pruefung}
              onChange={(e) => setzeZiele({ pruefung: e.target.value })}
              className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none"
            />
          </label>
        </div>
      </section>

      <ThemeSchalter />

      <section className="mt-12">
        <h2 className="font-medium">Schriftgröße der Karteikarten</h2>
        <div role="radiogroup" aria-label="Schriftgröße der Karteikarten" className="mt-4 flex flex-wrap gap-2">
          {SCHRIFTGROESSEN.map((g) => (
            <button
              key={g.faktor}
              type="button"
              role="radio"
              aria-checked={schrift === g.faktor}
              onClick={() => setzeSchrift(g.faktor)}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition ${schrift === g.faktor ? 'border-ink bg-ink text-bg' : 'border-line text-muted hover:text-ink'}`}
            >
              {g.name}
            </button>
          ))}
        </div>
        <p className="mt-4 rounded-2xl border border-line bg-surface p-5 leading-relaxed" style={{ fontSize: `${schrift}rem` }}>
          So groß steht der Text auf deinen Karten.
        </p>
      </section>

      <SyncPanel />

      <TrackerPanel />

      <section className="mt-12">
        <h2 className="font-medium">Lernstand</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {anzahl === 1 ? '1 Bewertung' : `${anzahl} Bewertungen`} auf diesem Gerät. Als Datei kannst du sie sichern oder auf
          ein anderes Gerät mitnehmen.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={exportStarten} className={knopfSekundaer}>
            Exportieren
          </button>
          <button type="button" onClick={() => datei.current?.click()} className={knopfSekundaer}>
            Importieren
          </button>
          <input
            ref={datei}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => importStarten(e.target.files?.[0])}
          />
        </div>
        {meldung && (
          <p role="status" className={`mt-3 text-sm ${meldung.ok ? 'text-s3' : 'text-s1'}`}>
            {meldung.text}
          </p>
        )}

        <div className="mt-5 border-b border-line">
          {entfernt.length > 0 && (
            <Klappe titel="Entfernte Karten" info={String(entfernt.length)}>
              <ul>
                {entfernt.map((k) => (
                  <li key={k.key} className="flex items-center justify-between gap-4 py-2 text-sm">
                    <span className="min-w-0">
                      <Text>{k.frage}</Text>
                      <span className="block text-xs text-muted">{k.ausSet ? 'Aus einem Set entfernt' : 'Gelöscht'}</span>
                    </span>
                    <button type="button" onClick={() => stelleKarteWiederHer(k.key)} className="shrink-0 py-2 hover:underline">
                      Zurückholen
                    </button>
                  </li>
                ))}
              </ul>
            </Klappe>
          )}
          <Klappe titel="Themen zurücksetzen">
            <p className="text-sm text-muted">
              {bewertet.length > 0
                ? 'Setzt alle Bewertungen eines Themas wieder auf „neu“.'
                : 'Du hast noch kein Thema bewertet.'}
            </p>
            {bewertet.map((fach) => (
              <div key={fach.id}>
                <h3 className="mt-5 text-xs font-medium tracking-wider text-muted uppercase">{fach.titel}</h3>
                <ul className="mt-1">
                  {fach.themen.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-4 text-sm">
                      <span className="min-w-0">
                        {t.titel}
                        <span className="ml-2 text-xs whitespace-nowrap text-muted tabular-nums">{t.n} bewertet</span>
                      </span>
                      <button
                        type="button"
                        aria-label={`${t.titel} zurücksetzen`}
                        onClick={() => {
                          if (confirm(`Alle ${t.n} Bewertungen in „${t.titel}“ zurücksetzen?`)) zuruecksetzen(t.ids)
                        }}
                        className="shrink-0 py-2.5 text-s1 hover:underline"
                      >
                        Zurücksetzen
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Klappe>
        </div>
      </section>
    </Seite>
  )
}