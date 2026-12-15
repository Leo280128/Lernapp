import katex from 'katex'
import { Fragment, useMemo } from 'react'

/** Abgesetzte Formel (eigene Zeile, zentriert). */
export function Formel({ tex, className = '' }: { tex: string; className?: string }) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: true, throwOnError: false }),
    [tex],
  )
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

type Teil = { mathe: boolean; text: string }

function zerlege(s: string): Teil[] {
  const teile: Teil[] = []
  let letzte = 0
  for (const m of s.matchAll(/\$([^$]+)\$/g)) {
    const start = m.index ?? 0
    if (start > letzte) teile.push({ mathe: false, text: s.slice(letzte, start) })
    teile.push({ mathe: true, text: m[1] })
    letzte = start + m[0].length
  }
  if (letzte < s.length) teile.push({ mathe: false, text: s.slice(letzte) })
  return teile
}

/** Fließtext, in dem $...$ als Formel gesetzt wird. */
export function Text({ children, className }: { children?: string; className?: string }) {
  const teile = useMemo(() => zerlege(children ?? ''), [children])
  return (
    <span className={className}>
      {teile.map((t, i) =>
        t.mathe ? (
          <span
            key={i}
            dangerouslySetInnerHTML={{ __html: katex.renderToString(t.text, { throwOnError: false }) }}
          />
        ) : (
          <Fragment key={i}>{t.text}</Fragment>
        ),
      )}
    </span>
  )
}
