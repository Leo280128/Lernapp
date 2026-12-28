import { Text } from './Mathe'
import { Bild } from './ui'
import type { LernzettelBlock } from '../types'

/** „Begriff: Erklärung“ – der Begriff wird hervorgehoben. */
function Zeile({ children }: { children: string }) {
  const m = children.match(/^([^:→]{2,60}):(\s[\s\S]*)?$/)
  if (!m) return <Text>{children}</Text>
  return (
    <>
      <strong className="font-semibold">
        <Text>{`${m[1]}:`}</Text>
      </strong>
      {m[2] && <Text>{m[2]}</Text>}
    </>
  )
}

/** Listenpunkt: „– “ rückt ein, „1. “ ersetzt den Punkt durch die Nummer. */
function Punkt({ children }: { children: string }) {
  const ebene = children.match(/^(?:– )*/)![0].length / 2
  const text = children.slice(ebene * 2)
  const nummer = text.match(/^(\d+\.)\s+/)
  const inhalt = nummer ? text.slice(nummer[0].length) : text
  return (
    <li
      style={ebene ? { marginLeft: `${ebene * 1.25}rem`, listStyleType: nummer ? undefined : 'circle' } : undefined}
      className={`${nummer ? 'relative list-none' : ''} ${inhalt.startsWith('→') ? 'text-muted' : ''}`}
    >
      {nummer && <span className="absolute right-full mr-1.5 text-muted tabular-nums">{nummer[1]}</span>}
      <Zeile>{inhalt}</Zeile>
    </li>
  )
}

/** Lernzettel zum Lesen. */
export function LernzettelAnsicht({ bloecke }: { bloecke: LernzettelBlock[] }) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-5 leading-relaxed sm:p-7 [&>*:first-child]:mt-0">
      {bloecke.map((b, i) => {
        switch (b.art) {
          case 'h2':
            return (
              <h2 key={i} className="mt-10 text-lg font-semibold tracking-tight">
                {b.text}
              </h2>
            )
          case 'h3':
            return (
              <h3 key={i} className="mt-6 text-xs font-semibold tracking-wider text-accent uppercase">
                {b.text}
              </h3>
            )
          case 'text':
            return (
              <p key={i} className={b.text.startsWith('→') ? 'mt-1 pl-4 text-muted' : 'mt-3'}>
                <Zeile>{b.text}</Zeile>
              </p>
            )
          case 'liste':
            return (
              <ul key={i} className="mt-2 list-disc space-y-1 pl-5 marker:text-muted">
                {b.punkte.map((p, j) => (
                  <Punkt key={j}>{p}</Punkt>
                ))}
              </ul>
            )
          case 'tabelle':
            return (
              <div key={i} className="mt-4 overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-s0/40">
                      {b.kopf.map((k, j) => (
                        <th key={j} scope="col" className="px-3 py-2 font-semibold">
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.zeilen.map((z, j) => (
                      <tr key={j} className="border-t border-line align-top">
                        {z.map((c, k) => (
                          <td key={k} className="px-3 py-2">
                            <Text>{c}</Text>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'bild':
            if (!b.text) return <Bild key={i} pfad={b.bild} />
            return (
              <figure key={i} className="my-5">
                {/* Heller Grund, damit die Skizzen auch im Dark Mode lesbar sind. */}
                <img
                  src={`${import.meta.env.BASE_URL}assets/${b.bild}`}
                  alt={b.text}
                  loading="lazy"
                  className="mx-auto max-h-[26rem] max-w-full rounded-xl bg-white object-contain p-2"
                />
                <figcaption className="mt-2 text-center text-xs text-muted">{b.text}</figcaption>
              </figure>
            )
        }
      })}
    </article>
  )
}
