import { useState } from 'react'
import { knopfPrimaer, knopfSekundaer } from './ui'
import { abmelden, anmelden, holeZugang, speichereZugang, syncen, useSyncStatus } from '../lib/sync'

const feld =
  'mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-muted'

const phasenText: Record<string, string> = {
  aus: 'Nicht eingerichtet',
  abgemeldet: 'Nicht angemeldet',
  laeuft: 'Gleicht ab …',
  synchron: 'Auf dem neuesten Stand',
  offline: 'Offline – wird nachgeholt, sobald du wieder Netz hast',
  fehler: 'Fehler beim Abgleich',
}

export default function SyncPanel() {
  const status = useSyncStatus()
  const zugang = holeZugang()
  const [url, setUrl] = useState(zugang?.url ?? '')
  const [key, setKey] = useState(zugang?.anonKey ?? '')
  const [email, setEmail] = useState('')
  const [passwort, setPasswort] = useState('')
  const [bearbeiten, setBearbeiten] = useState(false)
  const [busy, setBusy] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)

  async function login(neu: boolean) {
    setBusy(true)
    setFehler(null)
    const f = await anmelden(email.trim(), passwort, neu)
    setFehler(f)
    if (!f) setPasswort('')
    setBusy(false)
  }

  const angemeldet = status.email && status.phase !== 'abgemeldet' && status.phase !== 'aus'

  return (
    <section className="mt-12">
      <h2 className="font-medium">Geräte abgleichen</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Mit demselben Konto angemeldet, ist dein Lernstand auf iPad, Handy und Computer gleich.
      </p>

      {!zugang || bearbeiten ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            speichereZugang({ url: url.trim().replace(/\/$/, ''), anonKey: key.trim() })
            setBearbeiten(false)
          }}
        >
          <label className="block text-sm">
            Supabase-URL
            <input className={feld} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xyz.supabase.co" inputMode="url" />
          </label>
          <label className="block text-sm">
            anon-Key
            <input className={feld} value={key} onChange={(e) => setKey(e.target.value)} placeholder="eyJ…" />
          </label>
          <p className="text-xs text-muted">Beides steht in Supabase unter Project Settings → API.</p>
          <div className="flex gap-2">
            <button type="submit" disabled={!url.trim() || !key.trim()} className={knopfPrimaer}>
              Speichern
            </button>
            {bearbeiten && (
              <button type="button" onClick={() => setBearbeiten(false)} className={knopfSekundaer}>
                Abbrechen
              </button>
            )}
          </div>
        </form>
      ) : angemeldet ? (
        <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm">
          <p className="break-all font-medium">{status.email}</p>
          <p className={`mt-1 ${status.phase === 'fehler' ? 'text-s1' : 'text-muted'}`} role="status">
            {phasenText[status.phase]}
            {status.zuletzt && status.phase === 'synchron' && (
              <> · zuletzt {new Date(status.zuletzt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</>
            )}
          </p>
          {status.meldung && <p className="mt-2 text-s1">{status.meldung}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => void syncen()} disabled={status.phase === 'laeuft'} className={knopfSekundaer}>
              Jetzt abgleichen
            </button>
            <button type="button" onClick={() => void abmelden()} className={knopfSekundaer}>
              Abmelden
            </button>
          </div>
        </div>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            void login(false)
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            <label className="block text-sm">
              E-Mail
              <input className={feld} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="block text-sm">
              Passwort
              <input className={feld} type="password" autoComplete="current-password" value={passwort} onChange={(e) => setPasswort(e.target.value)} />
            </label>
          </div>
          {fehler && (
            <p role="alert" className="text-sm text-s1">
              {fehler}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || !email.trim() || passwort.length < 6} className={knopfPrimaer}>
              Anmelden
            </button>
            <button
              type="button"
              disabled={busy || !email.trim() || passwort.length < 6}
              onClick={() => void login(true)}
              className={knopfSekundaer}
            >
              Konto erstellen
            </button>
          </div>
        </form>
      )}

      {zugang && !bearbeiten && !angemeldet && (
        <button type="button" onClick={() => setBearbeiten(true)} className="mt-3 text-xs text-muted hover:text-ink hover:underline">
          Zugangsdaten ändern
        </button>
      )}
    </section>
  )
}
