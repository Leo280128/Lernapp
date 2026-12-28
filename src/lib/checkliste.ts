import { notizenStore } from './notizen'

/** Schreib-Checkliste: eine kleine Auswahl aus den Karten eines Fachs, geordnet
 *  nach dem Platz im Text. Kein Thema, zählt also nicht als Lernmaterial.
 *  Die Häkchen liegen bei den Lesezeichen und gleichen sich so zwischen Geräten ab. */
export interface Formulierung {
  /** Fest, sonst gehen Häkchen verloren. */
  id: string
  text: string
  deutsch: string
  /** Die Formulierung selbst steht zwischen Sternchen. */
  beispiel: string
  /** Nur bei Grammatikfallen. */
  achtung?: string
}

export interface Abschnitt {
  titel: string
  /** So viele davon gehören in einen Text. */
  ziel: number
  eintraege: Formulierung[]
}

const englisch: Abschnitt[] = [
  {
    titel: 'Einleitung',
    ziel: 1,
    eintraege: [
      { id: 'often-claimed', text: 'It is often claimed that …', deutsch: 'Es wird oft behauptet, dass …', beispiel: '*It is often claimed that* social media harms democracy.' },
      { id: 'question-arises', text: 'So the question arises whether …', deutsch: 'Deshalb stellt sich die Frage, ob …', beispiel: '*So the question arises whether* stricter laws are needed.' },
    ],
  },
  {
    titel: 'Argumente anführen',
    ziel: 2,
    eintraege: [
      { id: 'to-begin-with', text: 'To begin with, …', deutsch: 'Zunächst …', beispiel: '*To begin with,* the plan would cost far too much.' },
      { id: 'another-aspect', text: 'Another aspect worth considering is …', deutsch: 'Ein weiterer bedenkenswerter Aspekt ist …', beispiel: '*Another aspect worth considering is* the economic impact.' },
      { id: 'equally-significant', text: 'Equally significant is the fact that …', deutsch: 'Ebenso bedeutsam ist die Tatsache, dass …', beispiel: '*Equally significant is the fact that* voter turnout is falling.' },
      { id: 'not-only', text: 'Not only … but also …', deutsch: 'nicht nur …, sondern auch …', beispiel: '*Not only does* social media shape opinions, *but it also* deepens divisions.', achtung: 'Am Satzanfang wie eine Frage bauen: does / is / has vor das Subjekt.' },
    ],
  },
  {
    titel: 'Ursache und Folge',
    ziel: 2,
    eintraege: [
      { id: 'given-that', text: 'Given that …', deutsch: 'angesichts dessen, dass …', beispiel: '*Given that* resources are limited, priorities must be set.' },
      { id: 'attributed-to', text: 'can be attributed to', deutsch: 'lässt sich zurückführen auf', beispiel: 'The decline *can* largely *be attributed to* automation.' },
      { id: 'consequently', text: 'Consequently, …', deutsch: 'folglich, infolgedessen', beispiel: 'Rents keep rising. *Consequently,* many families cannot afford housing.' },
      { id: 'which-in-turn', text: '…, which in turn …', deutsch: 'was wiederum', beispiel: 'Isolation leads to frustration, *which in turn* fuels extremism.' },
      { id: 'thereby', text: '…, thereby + -ing', deutsch: 'wodurch', beispiel: 'The law raises fees, *thereby excluding* poorer students.', achtung: 'Danach steht immer die -ing-Form.' },
    ],
  },
  {
    titel: 'Beispiele und Belege',
    ziel: 2,
    eintraege: [
      { id: 'case-in-point', text: 'A case in point is …', deutsch: 'Ein typisches Beispiel ist …', beispiel: '*A case in point is* the Brexit referendum.' },
      { id: 'exemplified-by', text: 'This is exemplified by …', deutsch: 'Dies zeigt sich beispielhaft an …', beispiel: '*This is exemplified by* the speaker’s use of repetition.' },
      { id: 'borne-out-by', text: 'This is borne out by …', deutsch: 'Dies wird bestätigt durch …', beispiel: '*This is borne out by* recent statistics.' },
    ],
  },
  {
    titel: 'Gegenargument und Kontrast',
    ziel: 2,
    eintraege: [
      { id: 'admittedly', text: 'Admittedly, … However, …', deutsch: 'Zugegeben, … Allerdings …', beispiel: '*Admittedly,* tourism creates jobs. *However,* most of them are badly paid.' },
      { id: 'while-true', text: 'While it is true that …, …', deutsch: 'Zwar stimmt es, dass …, doch …', beispiel: '*While it is true that* technology connects people, it can also isolate them.' },
      { id: 'nevertheless', text: 'Nevertheless, …', deutsch: 'trotzdem, dennoch', beispiel: 'The risks are high. *Nevertheless,* the project deserves support.' },
      { id: 'whereas', text: '…, whereas …', deutsch: 'während, wohingegen', beispiel: 'Older voters favour stability, *whereas* younger ones demand change.' },
      { id: 'contrary-belief', text: 'Contrary to popular belief, …', deutsch: 'Entgegen der landläufigen Meinung …', beispiel: '*Contrary to popular belief,* a ban would change very little.' },
    ],
  },
  {
    titel: 'Betonen',
    ziel: 1,
    eintraege: [
      { id: 'striking', text: 'What is particularly striking is …', deutsch: 'Besonders auffällig ist …', beispiel: '*What is particularly striking is* the emotional tone of the speech.' },
      { id: 'precisely', text: 'It is precisely … that …', deutsch: 'Genau … ist es, was …', beispiel: '*It is precisely* this fear *that* the speaker exploits.' },
      { id: 'only-by', text: 'Only by + -ing can …', deutsch: 'Nur durch … kann …', beispiel: '*Only by investing* in education *can* inequality be reduced.', achtung: 'can steht vor dem Subjekt.' },
      { id: 'not-least', text: '…, not least because …', deutsch: 'nicht zuletzt, weil …', beispiel: 'The reform failed, *not least because* it lacked funding.' },
    ],
  },
  {
    titel: 'Eigene Meinung',
    ziel: 1,
    eintraege: [
      { id: 'would-argue', text: 'I would argue that …', deutsch: 'Ich würde argumentieren, dass …', beispiel: '*I would argue that* the benefits outweigh the risks.' },
      { id: 'compelling-case', text: 'There is a compelling case for …', deutsch: 'Es gibt gute Gründe für …', beispiel: '*There is a compelling case for* lowering the voting age.' },
      { id: 'could-be-argued', text: 'It could be argued that …', deutsch: 'Man könnte argumentieren, dass …', beispiel: '*It could be argued that* the media share the blame.' },
    ],
  },
  {
    titel: 'Schluss',
    ziel: 1,
    eintraege: [
      { id: 'weighing-up', text: 'Weighing up the arguments, I …', deutsch: 'Wägt man die Argumente ab, …', beispiel: '*Weighing up the arguments, I* come to the conclusion that the ban goes too far.', achtung: 'Danach muss I stehen, denn du wägst ab.' },
      { id: 'all-considered', text: 'All things considered, …', deutsch: 'Alles in allem betrachtet …', beispiel: '*All things considered,* the reform is overdue.' },
      { id: 'ultimately', text: 'Ultimately, …', deutsch: 'Letztlich …', beispiel: '*Ultimately,* it is up to each individual to decide.' },
    ],
  },
]

const listen: Record<string, Abschnitt[]> = { englisch }
export const checklisteVon = (fachId: string): Abschnitt[] | undefined => listen[fachId]

export const hakenId = (fachId: string, id: string) => `checkliste:${fachId}:${id}`

/** Alle Häkchen auf einmal weg. Sie werden auf „aus“ gesetzt statt gelöscht,
 *  sonst holt der Abgleich sie von einem anderen Gerät zurück. */
export function neuerText(fachId: string) {
  const s = notizenStore.get()
  const t = Date.now()
  const marken = { ...s.marken }
  for (const a of listen[fachId] ?? [])
    for (const e of a.eintraege) {
      const id = hakenId(fachId, e.id)
      if (marken[id]?.an) marken[id] = { an: false, t }
    }
  notizenStore.setze({ ...s, marken })
}
