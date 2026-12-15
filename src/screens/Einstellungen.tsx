import { useRef, useState } from 'react'
import { Kopf, knopfPrimaer, knopfSekundaer, Seite } from '../components/ui'
import { alleItems, faecher } from '../lib/content'
import { exportieren, importieren, useProgress, zuruecksetzen } from '../lib/progress'
import { itemId } from '../types'

export default function Einstellungen() {
  const progress = useProgress()
  const datei = useRef<HTMLInputElement>(null)
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null)
  const anzahl = Object.keys(progress).length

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
        <h2 className="font-medium">Lernstand übertragen</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Dein Lernstand liegt nur in diesem Browser ({anzahl} Bewertungen). Exportiere ihn als Datei und importiere
          sie auf dem anderen Gerät. Beim Import gewinnt pro Karte die jüngere Bewertung, es geht also nichts
          verloren.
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

      <section className="mt-12">
        <h2 className="font-medium">Zurücksetzen</h2>
        <p className="mt-1 text-sm text-muted">Setzt alle Bewertungen eines Themas wieder auf „neu“.</p>
        {faecher.map((fach) => (
          <ul key={fach.id} className="mt-3">
            {fach.themen.map((t) => {
              const ids = alleItems([t]).map(itemId)
              const bewertet = ids.filter((id) => progress[id]).length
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
        ))}
      </section>
    </Seite>
  )
}
