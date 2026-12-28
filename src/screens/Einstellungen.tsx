import { useRef, useState } from 'react'
import { Text } from '../components/Mathe'
import SyncPanel from '../components/SyncPanel'
import ThemeSchalter from '../components/ThemeSchalter'
import TrackerPanel from '../components/TrackerPanel'
import { Kopf, knopfPrimaer, knopfSekundaer, Seite } from '../components/ui'
import { alleItems, entfernteKarten, faecher } from '../lib/content'
import { stelleKarteWiederHer, useEigene } from '../lib/eigene'
import { setzeZiele, useZiele } from '../lib/einstellungen'
import { exportieren, importieren, stufeVon, useProgress, zuruecksetzen } from '../lib/progress'
import { itemId } from '../types'

export default function Einstellungen() {
  const progress = useProgress()
  const datei = useRef<HTMLInputElement>(null)
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null)
  const entfernt = entfernteKarten(useEigene())
  const ziele = useZiele()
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
            Tagesziel (Karten und Aufgaben)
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
        <p className="mt-2 text-xs text-muted">Das Datum steuert den Countdown und den Tagesplan in der Statistik.</p>
      </section>

      <SyncPanel />

      <TrackerPanel />

      <section className="mt-12">
        <h2 className="font-medium">Lernstand als Datei sichern</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Als Sicherung oder ohne Konto: {anzahl} Bewertungen liegen in diesem Browser. Exportiere sie als Datei und
          importiere sie auf einem anderen Gerät. Beim Import gewinnt pro Karte die jüngere Bewertung.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={exportStarten} className={knopfPrimaer}>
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
      </section>

      {entfernt.length > 0 && (
        <section className="mt-12">
          <h2 className="font-medium">Entfernte Karten</h2>
          <ul className="mt-3">
            {entfernt.map((k) => (
              <li key={k.key} className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-0">
                <span className="min-w-0">
                  <Text>{k.frage}</Text>
                  <span className="block text-xs text-muted">{k.ausSet ? 'Aus einem Set entfernt' : 'Gelöscht'}</span>
                </span>
                <button type="button" onClick={() => stelleKarteWiederHer(k.key)} className="shrink-0 text-sm hover:underline">
                  Zurückholen
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="font-medium">Zurücksetzen</h2>
        <p className="mt-1 text-sm text-muted">Setzt alle Bewertungen eines Themas wieder auf „neu“.</p>
        {faecher.filter((f) => f.themen.length > 0).map((fach) => (
          <div key={fach.id}>
            {faecher.length > 1 && <h3 className="mt-6 text-xs font-medium tracking-wider text-muted uppercase">{fach.titel}</h3>}
          <ul className="mt-3">
            {fach.themen.map((t) => {
              const ids = alleItems([t]).map(itemId)
              const bewertet = ids.filter((id) => stufeVon(progress, id) > 0).length
              return (
                <li key={t.id} className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-0">
                  <span>
                    {t.titel}
                    <span className="ml-2 text-xs text-muted tabular-nums">{bewertet} bewertet</span>
                  </span>
                  <button
                    type="button"
                    disabled={bewertet === 0}
                    onClick={() => {
                      if (confirm(`Alle ${bewertet} Bewertungen in „${t.titel}“ zurücksetzen?`)) zuruecksetzen(ids)
                    }}
                    className="text-sm text-s1 hover:underline disabled:text-muted disabled:no-underline"
                  >
                    Zurücksetzen
                  </button>
                </li>
              )
            })}
          </ul>
          </div>
        ))}
      </section>

      <ThemeSchalter />
    </Seite>
  )
}