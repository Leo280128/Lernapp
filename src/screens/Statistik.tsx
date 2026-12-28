import { Flame } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Balken, Kopf, NichtGefunden, Seite } from '../components/ui'
import { faecher, findeFach, kartenItems } from '../lib/content'
import { tageBis, useZiele } from '../lib/einstellungen'
import { datumVon, proTag, serie, useLog, type Tag } from '../lib/log'
import { useProgress, verteilung } from '../lib/progress'
import { faelligAm, jetzt, tagStart, TAG } from '../lib/wiederholung'
import { dauer, OHNE_FACH, useZeit, zeitProFach } from '../lib/zeit'
import { itemId, type Thema } from '../types'

const WOCHENTAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const lang = (d: Date) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })

function Zahl({ wert, label }: { wert: string | number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-2xl font-semibold tracking-tight tabular-nums">{wert}</div>
      <div className="mt-0.5 text-xs text-muted">{label}</div>
    </div>
  )
}

function stufeFarbe(n: number, ziel: number): string {
  if (n <= 0) return 'bg-s0/40'
  const q = n / Math.max(1, ziel)
  if (q < 0.25) return 'bg-accent/25'
  if (q < 0.5) return 'bg-accent/50'
  if (q < 1) return 'bg-accent/75'
  return 'bg-accent'
}

/** Wie lange die App offen und benutzt war: heute, diese Woche, gesamt und pro Fach. */
function ZeitInDerApp() {
  const zeit = useZeit()
  const summe = (z: Record<string, number>) => Object.values(z).reduce((a, ms) => a + ms, 0)
  const heute = tagStart(jetzt())
  const gesamt = zeitProFach(zeit)
  const zeilen = faecher.map((f) => ({ id: f.id, titel: f.titel, ms: gesamt[f.id] ?? 0 })).sort((a, b) => b.ms - a.ms)
  if (gesamt[OHNE_FACH]) zeilen.push({ id: OHNE_FACH, titel: 'Einstellungen', ms: gesamt[OHNE_FACH] })
  const max = Math.max(1, ...zeilen.map((z) => z.ms))

  return (
    <section className="mt-10">
      <h2 className="font-medium">Zeit in der App</h2>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Zahl wert={dauer(summe(zeitProFach(zeit, datumVon(heute))))} label="Heute" />
        <Zahl wert={dauer(summe(zeitProFach(zeit, datumVon(heute - 6 * TAG))))} label="Diese Woche" />
        <Zahl wert={dauer(summe(gesamt))} label="Insgesamt" />
      </div>
      <ul className="mt-5 space-y-3.5">
        {zeilen.map((z) => (
          <li key={z.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{z.titel}</span>
              <span className="shrink-0 text-muted tabular-nums">{dauer(z.ms)}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--track)]">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(z.ms / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Statistik() {
  const fach = findeFach(useParams().fach)
  const log = useLog()
  const progress = useProgress()
  const ziele = useZiele()
  if (!fach) return <NichtGefunden />

  const tage = proTag(log)
  const { aktuell, rekord } = serie(tage)
  const heute = tagStart(jetzt())
  const summe = (von: number, bis: number) => {
    let t: Tag = { n: 0, s: 0, m: 0, k: 0 }
    for (let ms = von; ms <= bis; ms += TAG) {
      const x = tage[datumVon(ms)]
      if (x) t = { n: t.n + x.n, s: t.s + x.s, m: t.m + x.m, k: t.k + x.k }
    }
    return t
  }
  const woche = summe(heute - 6 * TAG, heute)
  const gesamtBewertungen = Object.values(tage).reduce((a, t) => a + t.n, 0)
  const lerntage = Object.values(tage).filter((t) => t.n > 0).length
  const quote = woche.n > 0 ? Math.round((woche.s / woche.n) * 100) : null

  // Kalender: 18 Wochen, Montag zuerst, die aktuelle Woche ganz rechts.
  const wochentagHeute = (new Date(heute).getDay() + 6) % 7
  const WOCHEN = 18
  const start = heute - wochentagHeute * TAG - (WOCHEN - 1) * 7 * TAG
  const zellen = Array.from({ length: WOCHEN * 7 }, (_, i) => {
    const ms = start + i * TAG
    return { ms, n: tage[datumVon(ms)]?.n ?? 0, zukunft: ms > heute }
  })

  // Letzte 14 Tage als Balken.
  const balken = Array.from({ length: 14 }, (_, i) => {
    const ms = heute - (13 - i) * TAG
    return { ms, n: tage[datumVon(ms)]?.n ?? 0 }
  })
  const maxBalken = Math.max(ziele.tagesziel, ...balken.map((b) => b.n), 1)

  // Stand pro Leitthema.
  const abiThemen = fach.themen.filter((t) => !t.grundlagen)
  const mitInhalt = abiThemen.filter((t) => t.karten.length + t.aufgaben.length > 0)
  const gruppen = new Map<string, Thema[]>()
  for (const t of mitInhalt) gruppen.set(t.bereich, [...(gruppen.get(t.bereich) ?? []), t])
  const alleKarten = kartenItems(mitInhalt)
  const gesamt = verteilung(progress, alleKarten.map(itemId))
  const sicherAnteil = alleKarten.length ? Math.round((gesamt[3] / alleKarten.length) * 100) : 0

  // Prüfungsplan.
  const tageRest = tageBis(ziele.pruefung)
  const offen = gesamt[0] + gesamt[1] + gesamt[2]
  const proTagNoetig = tageRest && tageRest > 0 ? Math.ceil(offen / tageRest) : null

  // Fälligkeiten der nächsten 7 Tage.
  const faelligkeiten = Array.from({ length: 7 }, (_, i) => ({ ms: heute + i * TAG, n: 0 }))
  for (const it of alleKarten) {
    const e = progress[itemId(it)]
    if (!e || e.stufe === 0) continue
    const f = Math.max(faelligAm(e), heute)
    const idx = Math.round((f - heute) / TAG)
    if (idx >= 0 && idx < 7) faelligkeiten[idx].n++
  }
  const maxF = Math.max(1, ...faelligkeiten.map((f) => f.n))

  return (
    <Seite>
      <Kopf zurueck={`/${fach.id}`} zurueckText={fach.titel} titel="Statistik" unter="Dein Lernverlauf auf einen Blick." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Zahl wert={aktuell} label="Tage in Folge" />
        <Zahl wert={rekord} label="Längste Serie" />
        <Zahl wert={woche.n} label="Karten diese Woche" />
        <Zahl wert={quote === null ? '–' : `${quote} %`} label="Davon sicher" />
      </div>

      <ZeitInDerApp />

      <section className="mt-10">
        <h2 className="font-medium">Lerntage</h2>
        <p className="mt-1 text-sm text-muted">
          {lerntage} {lerntage === 1 ? 'Tag' : 'Tage'} gelernt, {gesamtBewertungen} Bewertungen insgesamt. Je kräftiger das Blau, desto näher am Tagesziel.
        </p>
        <div className="mt-4 flex gap-1.5">
          <div className="grid grid-rows-7 gap-[3px] pr-1 text-[10px] leading-none text-muted" aria-hidden="true">
            {WOCHENTAGE.map((t, i) => (
              <span key={t} className="grid h-full place-items-center" style={{ visibility: i % 2 === 0 ? 'visible' : 'hidden' }}>
                {t}
              </span>
            ))}
          </div>
          <div className="grid flex-1 grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label="Kalender der Lerntage">
            {zellen.map((z) => (
              <div
                key={z.ms}
                title={`${lang(new Date(z.ms))}: ${z.n}`}
                className={`aspect-square rounded-[3px] ${z.zukunft ? 'bg-transparent' : stufeFarbe(z.n, ziele.tagesziel)} ${
                  z.ms === heute ? 'ring-1 ring-ink' : ''
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-medium">Letzte 14 Tage</h2>
        <div className="mt-4 flex h-32 items-end gap-1.5" role="img" aria-label="Karten pro Tag">
          {balken.map((b) => (
            <div key={b.ms} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${lang(new Date(b.ms))}: ${b.n}`}>
              <div
                className={`w-full rounded-t-md ${b.n >= ziele.tagesziel ? 'bg-accent' : 'bg-accent/45'} ${b.n === 0 ? 'opacity-0' : ''}`}
                style={{ height: `${Math.max(4, (b.n / maxBalken) * 100)}%` }}
              />
              <span className="text-[10px] text-muted tabular-nums">{new Date(b.ms).getDate()}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Kräftiges Blau = Tagesziel von {ziele.tagesziel} erreicht.</p>
      </section>

      <section className="mt-10">
        <h2 className="font-medium">Wie sicher bist du?</h2>
        <p className="mt-1 text-sm text-muted">
          {sicherAnteil} % der {alleKarten.length} Karten in deinen Abi-Themen sitzen sicher.
        </p>
        <Balken v={gesamt} className="mt-3" />
        {[...gruppen].map(([bereich, themen]) => {
          const ids = kartenItems(themen).map(itemId)
          const v = verteilung(progress, ids)
          const p = ids.length ? Math.round((v[3] / ids.length) * 100) : 0
          return (
            <div key={bereich} className="mt-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-medium">{bereich}</h3>
                <span className="text-xs text-muted tabular-nums">{p} % sicher</span>
              </div>
              <Balken v={v} className="mt-2" />
              <ul className="mt-2 text-sm">
                {themen.map((t) => {
                  const vt = verteilung(progress, t.karten.map((k) => k.id))
                  const pt = t.karten.length ? Math.round((vt[3] / t.karten.length) * 100) : 0
                  return (
                    <li key={t.id}>
                      <Link to={`/${fach.id}/${t.id}`} className="flex items-center gap-3 py-1.5 text-muted hover:text-ink">
                        <span className="min-w-0 flex-1 truncate">{t.titel}</span>
                        <span className="text-xs tabular-nums">{t.karten.length > 0 ? `${pt} %` : '–'}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </section>

      <section className="mt-10">
        <h2 className="font-medium">Wiederholungen der nächsten Tage</h2>
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {faelligkeiten.map((f, i) => (
            <div key={f.ms} className="flex flex-col items-center gap-1.5">
              <div className="flex h-16 w-full items-end">
                <div className="w-full rounded-t-md bg-accent/70" style={{ height: `${f.n ? Math.max(8, (f.n / maxF) * 100) : 0}%` }} />
              </div>
              <span className="text-xs tabular-nums">{f.n}</span>
              <span className="text-[10px] text-muted">{i === 0 ? 'heute' : WOCHENTAGE[(new Date(f.ms).getDay() + 6) % 7]}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">„Heute“ enthält auch alles, was überfällig ist.</p>
      </section>

      <section className="mt-10 rounded-2xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-medium">
          <Flame className="size-4 text-s2" /> Countdown und Plan
        </h2>
        {tageRest === null ? (
          <p className="mt-2 text-sm text-muted">
            Setze in den{' '}
            <Link to="/einstellungen" className="text-ink underline">
              Einstellungen
            </Link>{' '}
            dein Prüfungsdatum, dann rechne ich dir aus, wie viel du pro Tag schaffen musst.
          </p>
        ) : (
          <div className="mt-3 space-y-1 text-sm">
            <p>
              <span className="text-2xl font-semibold tabular-nums">{tageRest}</span>{' '}
              <span className="text-muted">{tageRest === 1 ? 'Tag' : 'Tage'} bis zur Prüfung</span>
            </p>
            <p className="text-muted">
              {offen} Karten sind noch nicht „sicher“.
              {proTagNoetig !== null && (
                <>
                  {' '}
                  Dafür brauchst du im Schnitt <span className="font-medium text-ink">{proTagNoetig} pro Tag</span>
                  {proTagNoetig <= ziele.tagesziel ? ', das schaffst du mit deinem Tagesziel.' : `, mehr als dein Tagesziel von ${ziele.tagesziel}.`}
                </>
              )}
            </p>
            <p className="pt-1 text-xs text-muted">Rechnerisch ohne Wiederholungen; sicher bewertete Karten kommen später trotzdem wieder.</p>
          </div>
        )}
      </section>
    </Seite>
  )
}
