import { useEffect, useState } from 'react'
import Klappe from './Klappe'
import { faecher } from '../lib/content'
import { holeConfig, ladeFaecher, sendeAlles, setzeConfig, useLernzeitStatus, type TrackerFach } from '../lib/lernzeit'
import { useSyncStatus } from '../lib/sync'

/** Schaltet ein, ob die Lernzeit automatisch im Lern-Tracker landet. */
export default function TrackerPanel() {
  const sync = useSyncStatus()
  const status = useLernzeitStatus()
  const [cfg, setCfg] = useState(holeConfig())
  const [trackerFaecher, setFaecher] = useState<TrackerFach[]>([])
  const angemeldet = !!sync.email && sync.phase !== 'abgemeldet' && sync.phase !== 'aus'

  useEffect(() => {
    if (angemeldet) void ladeFaecher().then(setFaecher).catch(() => setFaecher([]))
  }, [angemeldet])

  function aendere(teil: Partial<typeof cfg>) {
    setCfg({ ...cfg, ...teil })
    setzeConfig(teil)
  }

  return (
    <section className="mt-12">
      <h2 className="font-medium">Lern-Tracker</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Trägt deine aktive Lernzeit automatisch beim passenden Fach ein.
      </p>

      <label className="mt-2 flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" checked={cfg.an} onChange={(e) => aendere({ an: e.target.checked })} className="size-4 accent-current" />
        Lernzeit an den Tracker senden
      </label>

      {cfg.an && !angemeldet && (
        <p className="text-sm text-muted">Dafür musst du oben angemeldet sein. Bis dahin wird die Zeit gesammelt.</p>
      )}

      {cfg.an && (
        <p className="mt-1 text-xs text-muted" role="status">
          {status.wartend > 0 ? `${status.wartend === 1 ? '1 Eintrag wartet' : `${status.wartend} Einträge warten`} auf das Senden. ` : ''}
          {status.fach && status.wartend === 0 ? `Zuletzt gesendet an „${status.fach}“. ` : ''}
          {status.meldung && <span className="text-s1">{status.meldung}</span>}
          {status.wartend > 0 && angemeldet && (
            <button type="button" onClick={() => void sendeAlles()} className="ml-1 underline hover:text-ink">
              Jetzt senden
            </button>
          )}
        </p>
      )}

      {cfg.an && angemeldet && (
        <div className="mt-4 border-b border-line">
          <Klappe titel="Fächer zuordnen">
            <div className="grid gap-4 sm:grid-cols-2">
              {faecher.map((fach) => (
                <label key={fach.id} className="block text-sm">
                  {fach.titel}
                  <select
                    value={cfg.faecher[fach.id] ?? ''}
                    onChange={(e) => aendere({ faecher: { ...cfg.faecher, [fach.id]: e.target.value } })}
                    className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-muted"
                  >
                    <option value="">Automatisch erkennen</option>
                    {trackerFaecher.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </Klappe>
        </div>
      )}
    </section>
  )
}
