import { useEffect, useState } from 'react'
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
        Die Zeit, die du mit Karten und Aufgaben verbringst, wird automatisch im Lern-Tracker beim passenden Fach eingetragen.
        Gezählt wird nur aktives Lernen, lange Pausen nicht.
      </p>

      <label className="mt-4 flex items-center gap-3 text-sm">
        <input type="checkbox" checked={cfg.an} onChange={(e) => aendere({ an: e.target.checked })} className="size-4 accent-current" />
        Lernzeit an den Tracker senden
      </label>

      {cfg.an && !angemeldet && (
        <p className="mt-3 text-sm text-muted">Melde dich oben unter „Geräte abgleichen“ an. Bis dahin wird die Zeit gesammelt.</p>
      )}

      {cfg.an &&
        angemeldet &&
        faecher.map((fach) => (
          <label key={fach.id} className="mt-4 block text-sm">
            Tracker-Fach für {fach.titel}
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

      {cfg.an && (
        <p className="mt-3 text-xs text-muted" role="status">
          {status.wartend > 0 ? `${status.wartend} Einträge warten auf das Senden. ` : ''}
          {status.fach && status.wartend === 0 ? `Zuletzt gesendet an „${status.fach}“. ` : ''}
          {status.meldung && <span className="text-s1">{status.meldung}</span>}
          {status.wartend > 0 && angemeldet && (
            <button type="button" onClick={() => void sendeAlles()} className="ml-1 underline hover:text-ink">
              Jetzt senden
            </button>
          )}
        </p>
      )}
    </section>
  )
}
