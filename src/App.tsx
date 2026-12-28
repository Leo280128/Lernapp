import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { GlassFold } from './components/GlassFold'
import { FARBEN, KORN, SCHLEIER, TEMPO, useDunkel, useHintergrund } from './lib/hintergrund'
import { Seitenleiste, Tabbar } from './components/Navigation'
import { NichtGefunden } from './components/ui'
import { aktualisiereInhalt, faecher } from './lib/content'
import { useEigene } from './lib/eigene'
import { letztesFach } from './lib/fachwahl'
import AufgabeDetail from './screens/AufgabeDetail'
import Checkliste from './screens/Checkliste'
import Einstellungen from './screens/Einstellungen'
import KartenLernen from './screens/KartenLernen'
import Schwachstellen from './screens/Schwachstellen'
import { SetDetail, SetsListe } from './screens/Sets'
import Spielen from './screens/Spielen'
import Statistik from './screens/Statistik'
import Suche from './screens/Suche'
import ThemaSeite from './screens/ThemaSeite'
import Uebersicht from './screens/Uebersicht'
import Versuche from './screens/Versuche'

/** Startet im zuletzt geöffneten Fach. */
function Start() {
  const ziel = faecher.find((f) => f.id === letztesFach()) ?? faecher[0]
  return ziel ? <Navigate to={`/${ziel.id}`} replace /> : <NichtGefunden />
}

// Komponenten bei neuer URL frisch aufbauen, damit kein Zustand der
// vorherigen Runde bzw. Aufgabe hängen bleibt.
function LernenNeu() {
  return <KartenLernen key={useLocation().search} />
}
function AufgabeNeu() {
  return <AufgabeDetail key={useParams().aufgabe} />
}

function Inhalt({ children }: { children: ReactNode }) {
  const inLernrunde = /\/(lernen|spielen)$/.test(useLocation().pathname)
  return <main className={`min-w-0 flex-1 min-[1100px]:pb-0 ${inLernrunde ? '' : 'pb-[calc(env(safe-area-inset-bottom)+5.75rem)]'}`}>{children}</main>
}

function NachObenBeiSeitenwechsel() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  // Eigene Karten/Themen: Inhalt neu aufbauen und alles darunter neu zeichnen.
  aktualisiereInhalt(useEigene())
  const hintergrund = useHintergrund()
  const farben = useDunkel() ? FARBEN.dunkel : FARBEN.hell
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <NachObenBeiSeitenwechsel />
      <MotionConfig reducedMotion="user">
        <div className="app-shell min-h-dvh min-[1100px]:flex">
          {hintergrund.an && (
            <div className="backdrop" aria-hidden="true" style={{ '--veil': SCHLEIER } as CSSProperties}>
              <GlassFold {...farben} speed={TEMPO} scale={1} noise={KORN} />
            </div>
          )}
          <Seitenleiste />
          <Inhalt>
            <Routes>
              <Route path="/" element={<Start />} />
              <Route path="/einstellungen" element={<Einstellungen />} />
              <Route path="/:fach" element={<Uebersicht />} />
              <Route path="/:fach/lernen" element={<LernenNeu />} />
              <Route path="/:fach/spielen" element={<Spielen />} />
              <Route path="/:fach/schwachstellen" element={<Schwachstellen />} />
              <Route path="/:fach/versuche" element={<Versuche />} />
              <Route path="/:fach/statistik" element={<Statistik />} />
              <Route path="/:fach/suche" element={<Suche />} />
              <Route path="/:fach/checkliste" element={<Checkliste />} />
              <Route path="/:fach/sets" element={<SetsListe />} />
              <Route path="/:fach/sets/:set" element={<SetDetail />} />
              <Route path="/:fach/:thema" element={<ThemaSeite />} />
              <Route path="/:fach/:thema/aufgabe/:aufgabe" element={<AufgabeNeu />} />
              <Route path="*" element={<NichtGefunden />} />
            </Routes>
          </Inhalt>
          <Tabbar />
        </div>
      </MotionConfig>
    </BrowserRouter>
  )
}
