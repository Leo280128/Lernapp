import { Link, useParams } from 'react-router-dom'
import { VersuchListe } from '../components/Versuch'
import { Kopf, NichtGefunden, Seite } from '../components/ui'
import { findeFach } from '../lib/content'

/** Alle Versuche eines Fachs, nach Thema sortiert – zum Anschauen von Aufbau und Ablauf. */
export default function Versuche() {
  const fach = findeFach(useParams().fach)
  if (!fach) return <NichtGefunden />

  const mitVersuchen = fach.themen.filter((t) => (t.versuche?.length ?? 0) > 0)
  const anzahl = mitVersuchen.reduce((n, t) => n + (t.versuche?.length ?? 0), 0)

  return (
    <Seite>
      <Kopf
        zurueck={`/${fach.id}`}
        zurueckText={fach.titel}
        titel="Versuche"
        unter={`${anzahl} ${anzahl === 1 ? 'Versuch' : 'Versuche'}: Aufbau, Ablauf und Ergebnis, dazu Animationen.`}
      />

      {mitVersuchen.length === 0 && <p className="text-muted">Noch keine Versuche angelegt.</p>}

      {mitVersuchen.map((t) => (
        <section key={t.id} className="mt-8 first:mt-0">
          <h2 className="text-xs font-medium tracking-wider text-muted uppercase">
            <Link to={`/${fach.id}/${t.id}?tab=versuche`} className="hover:text-ink">
              {t.titel}
            </Link>
          </h2>
          <VersuchListe versuche={t.versuche ?? []} />
        </section>
      ))}
    </Seite>
  )
}
