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
  /** Wo im Text die Formulierungen hingehören. */
  tipp: string
  eintraege: Formulierung[]
}

export interface Checkliste {
  abschnitte: Abschnitt[]
  /** Musterabsatz, Bausteine zwischen Sternchen. */
  muster: string
  /** [abgenutzt, besser] */
  statt: [string, string][]
  endkontrolle: { id: string; text: string }[]
}

const englisch: Checkliste = {
  abschnitte: [
    {
      titel: 'Einleitung',
      ziel: 1,
      tipp: 'Erster Satz: ins Thema führen. Letzter Satz der Einleitung: die Frage stellen.',
      eintraege: [
        { id: 'often-claimed', text: 'It is often claimed that …', deutsch: 'Es wird oft behauptet, dass …', beispiel: '*It is often claimed that* social media harms democracy.' },
        { id: 'it-is-a-well', text: 'It is a well-known fact that …', deutsch: 'Es ist allgemein bekannt, dass …', beispiel: '*It is a well-known fact that* teenagers spend hours online every day.' },
        { id: 'according-to', text: 'According to …', deutsch: 'Laut …', beispiel: '*According to* the author, the welfare state has failed.', achtung: 'Nie „according to me“, dafür: in my view.' },
        { id: 'question-arises', text: 'So the question arises whether …', deutsch: 'Deshalb stellt sich die Frage, ob …', beispiel: '*So the question arises whether* stricter laws are needed.' },
      ],
    },
    {
      titel: 'Text gliedern und überleiten',
      ziel: 2,
      tipp: 'Immer am Absatzanfang, damit man deinen Aufbau sofort erkennt.',
      eintraege: [
        { id: 'to-begin-with', text: 'To begin with, …', deutsch: 'Zunächst …', beispiel: '*To begin with,* the plan would cost far too much.' },
        { id: 'another-aspect', text: 'Another aspect worth considering is …', deutsch: 'Ein weiterer bedenkenswerter Aspekt ist …', beispiel: '*Another aspect worth considering is* the economic impact.' },
        { id: 'turning-to', text: 'Turning to …, …', deutsch: 'Was … betrifft, …', beispiel: '*Turning to* the stylistic devices, one notices the frequent use of irony.' },
        { id: 'having-examined-i-will', text: 'Having examined …, I will now …', deutsch: 'Nachdem ich … untersucht habe, …', beispiel: '*Having examined* the causes, *I will now* turn to possible solutions.' },
        { id: 'this-brings-us-to', text: 'This brings us to the question whether', deutsch: 'Daraus ergibt sich die Frage, ob …', beispiel: '*This brings us to the question whether* a ban would work at all.' },
      ],
    },
    {
      titel: 'Argumente ergänzen',
      ziel: 2,
      tipp: 'Beim zweiten oder dritten Argument, statt immer nur „also“ und „and“.',
      eintraege: [
        { id: 'moreover', text: 'Moreover, … / Furthermore, …', deutsch: 'außerdem, darüber hinaus', beispiel: '*Moreover,* the policy ignores rural areas.' },
        { id: 'in-addition-to', text: 'In addition to + -ing, …', deutsch: 'zusätzlich zu …', beispiel: '*In addition to raising* taxes, the state cut benefits.', achtung: 'Nach to steht hier die -ing-Form.' },
        { id: 'what-is-more', text: 'What is more, …', deutsch: 'hinzu kommt, außerdem', beispiel: '*What is more,* the costs are rising every year.' },
        { id: 'equally-significant', text: 'Equally significant is the fact that …', deutsch: 'Ebenso bedeutsam ist die Tatsache, dass …', beispiel: '*Equally significant is the fact that* voter turnout is falling.' },
        { id: 'not-only', text: 'Not only … but also …', deutsch: 'nicht nur …, sondern auch …', beispiel: '*Not only does* social media shape opinions, *but it also* deepens divisions.', achtung: 'Am Satzanfang wie eine Frage bauen: does / is / has vor das Subjekt.' },
      ],
    },
    {
      titel: 'Ursache nennen',
      ziel: 1,
      tipp: 'Direkt nach einer Behauptung: Warum ist das so?',
      eintraege: [
        { id: 'given-that', text: 'Given that …', deutsch: 'angesichts dessen, dass …', beispiel: '*Given that* resources are limited, priorities must be set.' },
        { id: 'due-to', text: 'due to / owing to', deutsch: 'aufgrund, wegen', beispiel: '*Owing to* its high cost, the project was dropped.', achtung: 'Danach ein Nomen, kein ganzer Satz.' },
        { id: 'attributed-to', text: 'can be attributed to', deutsch: 'lässt sich zurückführen auf', beispiel: 'The decline *can* largely *be attributed to* automation.' },
        { id: 'stem-from', text: 'stem from', deutsch: 'herrühren von', beispiel: 'Much of the frustration *stems from* a feeling of powerlessness.' },
        { id: 'the-root-cause-lies', text: 'The root cause lies in …', deutsch: 'Die eigentliche Ursache liegt in …', beispiel: '*The root cause lies in* decades of underfunding.' },
      ],
    },
    {
      titel: 'Folge zeigen',
      ziel: 2,
      tipp: 'Nach dem Argument: Wozu führt das? So wird aus einer Behauptung ein Gedankengang.',
      eintraege: [
        { id: 'consequently', text: 'Consequently, … / As a result, …', deutsch: 'folglich, infolgedessen', beispiel: 'Rents keep rising. *Consequently,* many families cannot afford housing.' },
        { id: 'which-in-turn', text: '…, which in turn …', deutsch: 'was wiederum', beispiel: 'Isolation leads to frustration, *which in turn* fuels extremism.' },
        { id: 'thereby', text: '…, thereby + -ing', deutsch: 'dadurch, womit', beispiel: 'The law raises fees, *thereby excluding* poorer students.', achtung: 'Danach steht immer die -ing-Form.' },
        { id: 'this-gives-rise-to', text: 'This gives rise to …', deutsch: 'Dies führt zu …', beispiel: '*This gives rise to* a dangerous sense of entitlement.' },
        { id: 'this-paves-the-way', text: 'This paves the way for …', deutsch: 'Dies ebnet den Weg für …', beispiel: '*This paves the way for* further privatisation.' },
        { id: 'it-follows-that', text: 'It follows that …', deutsch: 'Daraus folgt, dass …', beispiel: '*It follows that* the government must intervene.' },
      ],
    },
    {
      titel: 'Beispiele und Belege',
      ziel: 2,
      tipp: 'Zu jedem Argument mindestens ein Beispiel oder Beleg.',
      eintraege: [
        { id: 'such-as', text: '…, such as …', deutsch: 'wie etwa', beispiel: 'Many cities, *such as* Leeds, struggle with this issue.' },
        { id: 'case-in-point', text: 'A case in point is …', deutsch: 'Ein typisches Beispiel ist …', beispiel: '*A case in point is* the Brexit referendum.' },
        { id: 'a-prime-example-of', text: 'A prime example of this is …', deutsch: 'Ein Paradebeispiel dafür ist …', beispiel: '*A prime example of this is* Norway’s oil fund.' },
        { id: 'exemplified-by', text: 'This is exemplified by …', deutsch: 'Dies zeigt sich beispielhaft an …', beispiel: '*This is exemplified by* the speaker’s use of repetition.' },
        { id: 'borne-out-by', text: 'This is borne out by …', deutsch: 'Dies wird bestätigt durch …', beispiel: '*This is borne out by* recent statistics.' },
      ],
    },
    {
      titel: 'Vergleich und Kontrast',
      ziel: 2,
      tipp: 'Wenn du zwei Gruppen, Texte oder Positionen nebeneinanderstellst.',
      eintraege: [
        { id: 'whereas', text: '…, whereas …', deutsch: 'während, wohingegen', beispiel: 'Older voters favour stability, *whereas* younger ones demand change.' },
        { id: 'in-contrast-to', text: 'In contrast to …, …', deutsch: 'im Gegensatz zu', beispiel: '*In contrast to* Britain, Germany has a federal system.' },
        { id: 'by-contrast', text: 'By contrast, …', deutsch: 'im Gegensatz dazu, dagegen', beispiel: 'The first text is neutral. *By contrast,* the second is openly hostile.' },
        { id: 'similarly', text: 'Similarly, … / Likewise, …', deutsch: 'ähnlich, ebenso', beispiel: '*Similarly,* the second text appeals to emotions.' },
        { id: 'there-is-a-fundamental', text: 'There is a fundamental difference between … and …', deutsch: 'Es gibt einen wesentlichen Unterschied zwischen … und …', beispiel: '*There is a fundamental difference between* criticism *and* hate speech.' },
      ],
    },
    {
      titel: 'Gegenargument einräumen und entkräften',
      ziel: 2,
      tipp: 'Erst zugeben, dann widersprechen. Diese Kombination wirkt besonders stark.',
      eintraege: [
        { id: 'admittedly', text: 'Admittedly, … However, …', deutsch: 'Zugegeben, … Allerdings …', beispiel: '*Admittedly,* tourism creates jobs. *However,* most of them are badly paid.' },
        { id: 'while-true', text: 'While it is true that …, …', deutsch: 'Zwar stimmt es, dass …, doch …', beispiel: '*While it is true that* technology connects people, it can also isolate them.' },
        { id: 'although', text: 'Although … / Even though …', deutsch: 'obwohl', beispiel: '*Although* the measure is popular, it is unlikely to work.' },
        { id: 'despite', text: 'Despite …, …', deutsch: 'trotz', beispiel: '*Despite* its flaws, the system works.', achtung: 'Danach ein Nomen oder -ing. Nie „despite of“.' },
        { id: 'nevertheless', text: 'Nevertheless, …', deutsch: 'trotzdem, dennoch', beispiel: 'The risks are high. *Nevertheless,* the project deserves support.' },
        { id: 'that-said', text: 'That said, …', deutsch: 'dennoch, allerdings', beispiel: '*That said,* the author’s criticism is not entirely fair.' },
        { id: 'contrary-belief', text: 'Contrary to popular belief, …', deutsch: 'Entgegen der landläufigen Meinung …', beispiel: '*Contrary to popular belief,* a ban would change very little.' },
      ],
    },
    {
      titel: 'Bedingungen',
      ziel: 1,
      tipp: 'Für Folgen und Forderungen: Was passiert, wenn …?',
      eintraege: [
        { id: 'unless', text: 'Unless …, …', deutsch: 'es sei denn, wenn nicht', beispiel: '*Unless* action is taken, the crisis will worsen.', achtung: 'Kein zusätzliches not und kein will im unless-Satz.' },
        { id: 'provided-that', text: '…, provided that …', deutsch: 'vorausgesetzt, dass', beispiel: 'The plan can succeed, *provided that* it is properly funded.' },
        { id: 'should', text: 'Should + Subjekt + Verb, …', deutsch: 'Sollte …', beispiel: '*Should the government fail* to act, protests will grow.' },
        { id: 'otherwise', text: '…; otherwise, …', deutsch: 'andernfalls, sonst', beispiel: 'Reforms are needed; *otherwise,* trust will erode.' },
      ],
    },
    {
      titel: 'Betonen',
      ziel: 1,
      tipp: 'Für deinen wichtigsten Punkt. Sparsam einsetzen, sonst verliert es die Wirkung.',
      eintraege: [
        { id: 'striking', text: 'What is particularly striking is …', deutsch: 'Besonders auffällig ist …', beispiel: '*What is particularly striking is* the emotional tone of the speech.' },
        { id: 'precisely', text: 'It is precisely … that …', deutsch: 'Genau … ist es, was …', beispiel: '*It is precisely* this fear *that* the speaker exploits.' },
        { id: 'above-all', text: 'Above all, …', deutsch: 'vor allem', beispiel: '*Above all,* the text criticises hypocrisy.' },
        { id: 'not-least', text: '…, not least because …', deutsch: 'nicht zuletzt, weil …', beispiel: 'The reform failed, *not least because* it lacked funding.' },
        { id: 'only-by', text: 'Only by + -ing can …', deutsch: 'Nur durch … kann …', beispiel: '*Only by investing* in education *can* inequality be reduced.', achtung: 'can steht vor dem Subjekt.' },
        { id: 'under-no-circumstances-should', text: 'Under no circumstances should …', deutsch: 'Unter keinen Umständen sollte …', beispiel: '*Under no circumstances should* freedom of speech be restricted.', achtung: 'should steht vor dem Subjekt.' },
      ],
    },
    {
      titel: 'Vorsichtig formulieren und verdeutlichen',
      ziel: 1,
      tipp: 'Wenn etwas nicht hundertprozentig sicher ist oder du es genauer erklären willst.',
      eintraege: [
        { id: 'to-some-extent', text: 'To some extent, …', deutsch: 'in gewissem Maße', beispiel: '*To some extent,* the criticism is justified.' },
        { id: 'arguably', text: 'Arguably, …', deutsch: 'Man kann behaupten, dass …', beispiel: '*Arguably,* this is the most important point.' },
        { id: 'could-be-argued', text: 'It could be argued that …', deutsch: 'Man könnte argumentieren, dass …', beispiel: '*It could be argued that* the media share the blame.' },
        { id: 'it-remains-to-be', text: 'It remains to be seen whether …', deutsch: 'Es bleibt abzuwarten, ob …', beispiel: '*It remains to be seen whether* the law will have any effect.' },
        { id: 'in-other-words', text: 'In other words, …', deutsch: 'mit anderen Worten', beispiel: '*In other words,* the state has failed.' },
        { id: 'it-would-be-an', text: 'It would be an oversimplification to …', deutsch: 'Es wäre zu stark vereinfacht, zu …', beispiel: '*It would be an oversimplification to* blame social media alone.' },
      ],
    },
    {
      titel: 'Eigene Meinung',
      ziel: 1,
      tipp: 'Nur im Kommentar, nicht in Zusammenfassung oder Analyse. „I think“ höchstens einmal.',
      eintraege: [
        { id: 'would-argue', text: 'I would argue that …', deutsch: 'Ich würde argumentieren, dass …', beispiel: '*I would argue that* the benefits outweigh the risks.' },
        { id: 'i-take-the-view', text: 'I take the view that …', deutsch: 'Ich vertrete die Ansicht, dass …', beispiel: '*I take the view that* voting should be compulsory.' },
        { id: 'i-am-convinced-that', text: 'I am convinced that …', deutsch: 'Ich bin davon überzeugt, dass …', beispiel: '*I am convinced that* education is the key.' },
        { id: 'compelling-case', text: 'There is a compelling case for …', deutsch: 'Es gibt gute Gründe für …', beispiel: '*There is a compelling case for* lowering the voting age.' },
        { id: 'i-tend-to-side', text: 'I tend to side with those who …', deutsch: 'Ich neige dazu, denen zuzustimmen, die …', beispiel: '*I tend to side with those who* demand stricter rules.' },
      ],
    },
    {
      titel: 'Textanalyse',
      ziel: 2,
      tipp: 'Nur bei der Analyse: Stilmittel nennen, zitieren, Wirkung erklären.',
      eintraege: [
        { id: 'the-author-employs-in', text: 'The author employs … in order to …', deutsch: 'Der Autor verwendet …, um …', beispiel: '*The author employs* irony *in order to* ridicule the elite.' },
        { id: 'this-creates-the-impression', text: 'This creates the impression that …', deutsch: 'Dadurch entsteht der Eindruck, dass …', beispiel: '*This creates the impression that* there is no alternative.' },
        { id: 'this-underlines', text: 'This underlines …', deutsch: 'Dies unterstreicht …', beispiel: '*This underlines* the urgency of the problem.' },
        { id: 'the-speaker-appeals-to', text: 'The speaker appeals to …', deutsch: 'Der Redner appelliert an …', beispiel: '*The speaker appeals to* the audience’s sense of duty.' },
        { id: 'by', text: 'By + -ing …, the author …', deutsch: 'Indem der Autor …, …', beispiel: '*By using* rhetorical questions, *the author* involves the reader.' },
      ],
    },
    {
      titel: 'Schluss',
      ziel: 1,
      tipp: 'Abwägen, klar entscheiden, keine neuen Argumente mehr.',
      eintraege: [
        { id: 'weighing-up', text: 'Weighing up the arguments, I …', deutsch: 'Wägt man die Argumente ab, …', beispiel: '*Weighing up the arguments, I* come to the conclusion that the ban goes too far.', achtung: 'Danach muss I stehen, denn du wägst ab.' },
        { id: 'on-balance', text: 'On balance, …', deutsch: 'alles in allem, unter Abwägung', beispiel: '*On balance,* the advantages clearly prevail.' },
        { id: 'all-considered', text: 'All things considered, …', deutsch: 'Alles in allem betrachtet …', beispiel: '*All things considered,* the reform is overdue.' },
        { id: 'to-sum-up', text: 'To sum up, …', deutsch: 'zusammenfassend', beispiel: '*To sum up,* the text offers a one-sided view.' },
        { id: 'ultimately', text: 'Ultimately, …', deutsch: 'Letztlich …', beispiel: '*Ultimately,* it is up to each individual to decide.' },
      ],
    },
  ],
  muster:
    '*To begin with,* a ban on phones in class would help pupils to concentrate. *Given that* most teenagers receive dozens of messages a day, they are constantly distracted, *which in turn* affects their grades. *This is borne out by* the experience of schools that already have such a rule. *Admittedly,* phones can be useful for research. *However,* schools can provide tablets for this purpose. *On balance, I would argue that* the advantages of a ban clearly prevail.',
  statt: [
    ['I think …', 'I would argue that … / I take the view that …'],
    ['but', 'however / nevertheless / whereas'],
    ['because', 'given that / since / due to + Nomen'],
    ['so', 'consequently / as a result / therefore'],
    ['also, and', 'moreover / in addition / what is more'],
    ['for example (immer wieder)', 'a case in point is … / such as …'],
    ['The text says …', 'The author claims / argues / points out that …'],
    ['very important', 'crucial / essential / of great significance'],
    ['good / bad', 'beneficial / harmful'],
    ['a lot of', 'numerous / a great deal of'],
    ['show', 'illustrate / demonstrate / reveal'],
    ['problem', 'issue / challenge / drawback'],
  ],
  endkontrolle: [
    { id: 'ende-ueberleitung', text: 'Jeder Absatz beginnt mit einer Überleitung oder einem linking word.' },
    { id: 'ende-begruendung-beispiel', text: 'Zu jedem Argument gibt es eine Begründung und ein Beispiel.' },
    { id: 'ende-keine-wiederholung', text: 'Kein linking word kommt mehr als zweimal vor.' },
    { id: 'ende-komma', text: 'Nach However, Moreover, Consequently am Satzanfang steht ein Komma.' },
    { id: 'ende-however-punkt', text: 'However verbindet keine zwei Sätze nur mit Komma: Punkt oder Semikolon davor.' },
    { id: 'ende-kurzformen', text: 'Keine Kurzformen: do not statt don’t, it is statt it’s.' },
    { id: 'ende-he-she-it', text: 'He / she / it: Das s am Verb ist überall da.' },
    { id: 'ende-praesens', text: 'Analyse und Zusammenfassung stehen im Präsens.' },
    { id: 'ende-satzlaenge', text: 'Lange und kurze Sätze wechseln sich ab.' },
    { id: 'ende-umstellung', text: 'Mindestens einmal kommt eine Umstellung vor (Not only does …, Only by … can …).' },
  ],
}

const listen: Record<string, Checkliste> = { englisch }
export const checklisteVon = (fachId: string): Checkliste | undefined => listen[fachId]

export const hakenId = (fachId: string, id: string) => `checkliste:${fachId}:${id}`

/** Alle Häkchen auf einmal weg. Sie werden auf „aus“ gesetzt statt gelöscht,
 *  sonst holt der Abgleich sie von einem anderen Gerät zurück. */
export function neuerText(fachId: string) {
  const s = notizenStore.get()
  const t = Date.now()
  const marken = { ...s.marken }
  const l = listen[fachId]
  if (!l) return
  for (const e of [...l.abschnitte.flatMap((a) => a.eintraege), ...l.endkontrolle]) {
    const id = hakenId(fachId, e.id)
    if (marken[id]?.an) marken[id] = { an: false, t }
  }
  notizenStore.setze({ ...s, marken })
}
