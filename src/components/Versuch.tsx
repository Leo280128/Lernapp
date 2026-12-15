import type { ReactNode } from 'react'
import type { Versuch, WebLink } from '../types'
import { Formel, Text } from './Mathe'
import { Bild, Quelle } from './ui'

const ART: Record<NonNullable<WebLink['art']>, string> = {
  animation: 'Animation',
  simulation: 'Simulation',
  versuch: 'Versuch',
  grundwissen: 'Erklärung',
  video: 'Video',
  aufgaben: 'Aufgaben',
}

/** Liste externer Links (z.B. LEIFIphysik), öffnet in neuem Tab. */
export function WebLinks({ links, className = '' }: { links?: WebLink[]; className?: string }) {
  if (!links || links.length === 0) return null
  return (
    <ul className={`mt-5 space-y-1.5 ${className}`}>
      {links.map((l) => (
        <li key={l.url}>
          <a
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-start gap-2 text-sm text-accent hover:underline"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="mt-[0.2rem] shrink-0">
              <path
                d="M9 3h4v4M13 3 7.5 8.5M12 9.5V13H3V4h3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>
              {l.titel}
              {l.art && <span className="ml-1.5 text-xs text-muted">· {ART[l.art]}</span>}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <div className="mt-5 first:mt-0">
      <h3 className="text-xs font-medium tracking-wider text-muted uppercase">{titel}</h3>
      <div className="mt-2">{children}</div>
    </div>
  )
}

/** Aufbau, Ablauf und Ergebnis eines Versuchs. */
export function VersuchInhalt({ versuch: v }: { versuch: Versuch }) {
  return (
    <div className="leading-relaxed">
      <Abschnitt titel="Ziel">
        <Text>{v.ziel}</Text>
      </Abschnitt>
      <Abschnitt titel="Aufbau">
        <ul className="space-y-1">
          {v.aufbau.map((a, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="text-muted" aria-hidden="true">
                –
              </span>
              <Text>{a}</Text>
            </li>
          ))}
        </ul>
      </Abschnitt>
      <Bild pfad={v.bild} />
      <Abschnitt titel="Ablauf">
        <ol className="space-y-1.5">
          {v.ablauf.map((a, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-4 shrink-0 text-right text-sm text-muted tabular-nums">{i + 1}</span>
              <Text>{a}</Text>
            </li>
          ))}
        </ol>
      </Abschnitt>
      {v.beobachtung && (
        <Abschnitt titel="Beobachtung">
          <Text>{v.beobachtung}</Text>
        </Abschnitt>
      )}
      <Abschnitt titel="Ergebnis">
        <Text>{v.ergebnis}</Text>
        {v.formel && <Formel tex={v.formel} className="mt-2" />}
      </Abschnitt>
      <WebLinks links={v.links} />
      <Quelle>{v.quelle}</Quelle>
    </div>
  )
}

/** Aufklappbare Liste von Versuchen. */
export function VersuchListe({ versuche, untertitel }: { versuche: Versuch[]; untertitel?: (v: Versuch) => string }) {
  return (
    <ul>
      {versuche.map((v) => (
        <li key={v.id} className="border-b border-line last:border-0">
          <details className="group py-4">
            <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
              <span className="flex-1">
                {untertitel && <span className="block text-xs text-muted">{untertitel(v)}</span>}
                <span className="font-medium group-hover:text-accent">{v.titel}</span>
              </span>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="mt-1 shrink-0 text-muted transition group-open:rotate-180">
                <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <div className="pt-4">
              <VersuchInhalt versuch={v} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  )
}
