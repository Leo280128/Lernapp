import { Link, useParams } from 'react-router-dom'
import { Text } from '../components/Mathe'
import { Kopf, knopfPrimaer, NichtGefunden, Punkt, Seite } from '../components/ui'
import { useAuswahl } from '../lib/auswahl'
import { alleItems, findeFach } from '../lib/content'
import { stufeVon, useProgress } from '../lib/progress'
import { STUFEN } from '../lib/stufen'
import { itemId, itemTitel } from '../types'

export default function Schwachstellen() {
  const fach = findeFach(useParams().fach)
  const auswahl = useAuswahl(fach)
  const progress = useProgress()
  if (!fach) return <NichtGefunden />

  const items = alleItems(auswahl)
  const alle = auswahl.length === fach.themen.length
  const gruppen = ([1, 2] as const).map((s) => ({
    stufe: s,
    items: items.filter((i) => stufeVon(progress, itemId(i)) === s),
  }))
  const schwacheKarten = gruppen.flatMap((g) => g.items).filter((i) => i.art === 'karte').length
  const leer = gruppen.every((g) => g.items.length === 0)

  return (
    <Seite>
      <Kopf
        zurueck={`/${fach.id}`}
        zurueckText={fach.titel}
        titel="Schwachstellen"
        unter={`Alles, was du als „kann ich nicht“ oder „mittelmäßig“ bewertet hast${
          alle ? '' : ` – nur in deinen ${auswahl.length} ausgewählten Themen`
        }.`}
      />

      {leer ? (
        <p className="text-muted">
          Noch nichts hier. Sobald du Karten oder Aufgaben als „kann ich nicht“ oder „mittelmäßig“ bewertest,
          tauchen sie an dieser Stelle auf.
        </p>
      ) : (
        <>
          {schwacheKarten > 0 && (
            <Link to={`/${fach.id}/lernen?nur=schwach`} className={knopfPrimaer}>
              {schwacheKarten} schwache Karten lernen
            </Link>
          )}

          {gruppen
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <section key={g.stufe} className="mt-10">
                <h2 className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted uppercase">
                  <Punkt stufe={g.stufe} />
                  {STUFEN[g.stufe].label} · {g.items.length}
                </h2>
                <ul className="mt-1">
                  {g.items.map((i) => {
                    const url =
                      i.art === 'aufgabe'
                        ? `/${fach.id}/${i.thema.id}/aufgabe/${i.aufgabe.id}`
                        : `/${fach.id}/lernen?thema=${i.thema.id}&nur=schwach`
                    return (
                      <li key={itemId(i)} className="border-b border-line last:border-0">
                        <Link to={url} className="group block py-3.5">
                          <span className="text-xs text-muted">
                            {i.thema.titel} · {i.art === 'karte' ? 'Karte' : 'Aufgabe'}
                          </span>
                          <span className="mt-0.5 block group-hover:text-accent">
                            <Text>{itemTitel(i)}</Text>
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
        </>
      )}
    </Seite>
  )
}
