import { useEffect } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { NichtGefunden, Seite } from './components/ui'
import { faecher } from './lib/content'
import AufgabeDetail from './screens/AufgabeDetail'
import Einstellungen from './screens/Einstellungen'
import KartenLernen from './screens/KartenLernen'
import Schwachstellen from './screens/Schwachstellen'
import Statistik from './screens/Statistik'
import Suche from './screens/Suche'
import ThemaSeite from './screens/ThemaSeite'
import Uebersicht from './screens/Uebersicht'
import Versuche from './screens/Versuche'

/** Mit nur einem Fach direkt dorthin, sonst Fachauswahl. */
function Start() {
  if (faecher.length === 1) return <Navigate to={`/${faecher[0].id}`} replace />
  return (
    <Seite>
      <h1 className="pt-10 pb-8 text-3xl font-semibold tracking-tight">Abi</h1>
      <ul>
        {faecher.map((f) => (
          <li key={f.id} className="border-b border-line last:border-0">
            <Link to={`/${f.id}`} className="block py-4 font-medium hover:text-accent">
              {f.titel}
            </Link>
          </li>
        ))}
      </ul>
    </Seite>
  )
}

// Komponenten bei neuer URL frisch aufbauen, damit kein Zustand der
// vorherigen Runde bzw. Aufgabe hängen bleibt.
function LernenNeu() {
  return <KartenLernen key={useLocation().search} />
}
function AufgabeNeu() {
  return <AufgabeDetail key={useParams().aufgabe} />
}

function NachObenBeiSeitenwechsel() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <NachObenBeiSeitenwechsel />
      <Routes>
        <Route path="/" element={<Start />} />
        <Route path="/einstellungen" element={<Einstellungen />} />
        <Route path="/:fach" element={<Uebersicht />} />
        <Route path="/:fach/lernen" element={<LernenNeu />} />
        <Route path="/:fach/schwachstellen" element={<Schwachstellen />} />
        <Route path="/:fach/versuche" element={<Versuche />} />
        <Route path="/:fach/statistik" element={<Statistik />} />
        <Route path="/:fach/suche" element={<Suche />} />
        <Route path="/:fach/:thema" element={<ThemaSeite />} />
        <Route path="/:fach/:thema/aufgabe/:aufgabe" element={<AufgabeNeu />} />
        <Route path="*" element={<NichtGefunden />} />
      </Routes>
    </BrowserRouter>
  )
}
