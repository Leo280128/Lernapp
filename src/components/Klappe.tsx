import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

/** Aufklappbare Zeile in den Einstellungen: hält Seltenes aus dem Weg. */
export default function Klappe({ titel, info, children }: { titel: string; info?: string; children: ReactNode }) {
  return (
    <details className="group border-t border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-3 text-sm [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{titel}</span>
        {info && <span className="shrink-0 text-muted tabular-nums">{info}</span>}
        <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  )
}
