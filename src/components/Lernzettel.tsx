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
                  <li key={j}>
                    <Zeile>{p}</Zeile>
                  </li>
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
            return <Bild key={i} pfad={b.bild} />
        }
      })}
    </article>
  )
}
