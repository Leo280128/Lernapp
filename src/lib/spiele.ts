import type { Karte, Stufe } from '../types'

/** Mini-Spiele für „Kopf müde?“. Alles entsteht aus den vorhandenen Karten,
 *  neue und selbst angelegte Karten sind also automatisch dabei. */

export type Spiel =
  | { art: 'luecke'; karten: Karte[]; frage: string; /** Text um die Lücken herum, einer mehr als `richtig`. */ texte: string[]; richtig: string[]; optionen: string[] }
  | { art: 'bauen'; karten: Karte[]; titel: string; hinweis: string; wort: string; teile: string[]; optionen: string[] }
  | { art: 'blasen'; karten: Karte[]; titel: string; hinweis: string; optionen: string[]; richtig: string[] }
  | { art: 'stimmt'; karten: Karte[]; begriff: string; aussage: string; wahr: boolean; richtig: string }
  | { art: 'paare'; karten: Karte[]; paare: { a: string; b: string }[] }
  | { art: 'folge'; karten: Karte[]; frage: string; schritte: string[] }
type Art = Spiel['art']

export function mische<T>(liste: readonly T[]): T[] {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ---- Begriffe, die eine Karte erklärt --------------------------------------

/** Begriff mit kurzer Erklärung. `gruppe`: Begriffe derselben Gruppe sind sich zu
 *  ähnlich, um gegeneinander zu stehen (z.B. zwei Wörter für „jedoch“). */
interface Begriff {
  karte: Karte
  wort: string
  hinweis: string
  gruppe: string
}

/** Punkte in Abkürzungen beenden keinen Satz. */
const ABKUERZUNG = /\b(z|v|d|u|o|i|s|ca|bzw|Mio|Mrd|Jh|Chr|St|inkl|evtl|ggf|usw|vgl|Nr|Dr|B|a|h|S|sog|max|min|Std|Tsd|\d+)\.$/

function saetze(text: string): string[] {
  const aus: string[] = []
  for (const zeile of text.split('\n')) {
    let satz = ''
    for (const teil of zeile.replace(/^\s*(?:[•–→-]|\d+\.)\s*/, '').split(/(?<=[.!?])\s+/)) {
      satz = satz ? `${satz} ${teil}` : teil
      if (!ABKUERZUNG.test(satz)) {
        aus.push(satz.trim())
        satz = ''
      }
    }
    if (satz) aus.push(satz.trim())
  }
  return aus.filter(Boolean)
}

/** Verschwundene Klammer deutet auf einen zerschnittenen Satz hin. */
const klammernOk = (s: string) => (s.match(/\(/g)?.length ?? 0) === (s.match(/\)/g)?.length ?? 0)

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const stamm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 6)

/** Den gesuchten Begriff im Hinweis unkenntlich machen. */
function ohneBegriff(text: string, wort: string): string {
  let aus = text
  for (const w of wort.split(/[\s/()-]+/).filter((x) => x.length >= 4))
    aus = aus.replace(new RegExp(`[\\p{L}\\p{N}-]*${escape(w.slice(0, Math.max(4, w.length - 2)))}[\\p{L}\\p{N}-]*`, 'giu'), '…')
  return aus
}

const DEFINITION = /^Was (?:ist|sind|bedeutet|besagt|beschreibt|versteht man unter) (der |die |das |dem |den |ein |eine |einem |einer )?([^?,]{3,38})\?$/

/** Stilmittel, die auf dasselbe Beispiel passen können. */
const VERWANDT = [
  ['synecdoche', 'symbol', 'metaphor', 'personification', 'simile'],
  ['alliteration', 'assonance', 'onomatopoeia', 'rhyme'],
  ['anaphora', 'epistrophe', 'parallelism', 'repetition', 'triple', 'enumeration', 'climax', 'anticlimax', 'chiasm', 'parataxis', 'asyndeton', 'inversion', 'hypotaxis', 'ellipsis'],
  ['irony', 'hyperbole', 'understatement', 'euphemism', 'pun', 'paradox', 'oxymoron', 'antithesis'],
]
const stilGruppe = (name: string) => `stil${VERWANDT.findIndex((g) => g.some((x) => name.toLowerCase().startsWith(x)))}`

function begriffVon(k: Karte): Begriff | null {
  const absaetze = k.antwort.split(/\n\s*\n/)
  // Vokabel: englisches Wort, deutsche Übersetzung; dieselbe Funktion = dieselbe Gruppe.
  if (k.umgekehrt) {
    if (k.frage.length > 45 || absaetze[0].length > 70) return null
    return { karte: k, wort: k.frage, hinweis: absaetze[0], gruppe: (absaetze[1] ?? '').replace(/\s*\(.*/, '') }
  }
  if (/\nWhich stylistic device\?$/.test(k.frage)) {
    const wort = absaetze[0].split(' – ')[0]
    return { karte: k, wort, hinweis: k.frage.split('\n\n')[0], gruppe: stilGruppe(wort) }
  }
  if (k.antwort.includes('\n\nEffect: ') && k.frage.length < 40 && absaetze[1]?.length < 160) {
    const hinweis = ohneBegriff(absaetze[1], k.frage.replace(/\s*\(.*/, ''))
    return (hinweis.match(/…/g)?.length ?? 0) > 1 ? null : { karte: k, wort: k.frage.replace(/\s*\(.*/, ''), hinweis, gruppe: stilGruppe(k.frage) }
  }

  const m = k.frage.match(DEFINITION)
  if (!m || / und |Zusammenhang|rote Faden|Kritik|^(Problem|Nachteil|Vorteil|Ergebnis|Ziel|Aufgabe|Hauptaussage|Idee|Unterschied)/.test(m[2])) return null
  // Ohne Artikel gebeugt: „das natürliche System“ → „natürliches System“.
  const beugung = m[1] === 'der ' ? 'er' : m[1] === 'das ' ? 'es' : 'e'
  const wort = m[2].trim().replace(/^(\p{Ll}[\p{L}-]*)e(?= \p{Lu})/u, `$1${beugung}`)
  const erster = saetze(k.antwort)[0] ?? ''
  const hinweis = ohneBegriff(erster, wort)
  if (erster.length < 20 || erster.length > 170 || !klammernOk(erster) || /:$/.test(erster)) return null
  // Bleibt nach dem Verdecken kaum etwas übrig, ist der Hinweis wertlos.
  if ((hinweis.match(/…/g)?.length ?? 0) > 1) return null
  return { karte: k, wort, hinweis, gruppe: stamm(wort) }
}

// ---- Lücken ------------------------------------------------------------------

/** Großgeschriebene Wörter ohne eigenen Inhalt taugen nicht als Lücke. */
const LEERWORT =
  /^(Beispiele?|Folgen?|Ursachen?|Menschen|Prozent|Länder[ns]?|Deutschland|Merkmale?|Bedeutung|Begriff|Teile?n?|Zahl|Anzahl|Punkte?|Seiten?|Arten?|Formen?|Dinge|Jahren?|Jahrhundert|Stelle|Ergebnis|Unterschiede?|Gründe?|Grund|Stoffe?n?|Bereiche?n?|Nachteile?|Vorteile?|Probleme?|Kernaussage|Definition|Idee|Ziele?|Dollar|Milliarden|Millionen|Lösungen?|Entwicklung|Verbindung|Hilfe|Rolle|Weise|Möglichkeit(en)?|Aufgaben?|Regel|Material|Abbildung)$/

interface Wort {
  wort: string
  davor: string
  karte: Karte
  satz: string
}

function woerter(k: Karte): Wort[] {
  const aus: Wort[] = []
  for (const satz of saetze(k.antwort)) {
    if (satz.length < 35 || satz.length > 190 || !klammernOk(satz)) continue
    for (const m of satz.matchAll(/(?<![\p{L}\p{N}-])([\p{L}(„“"]+[,)“"]?) (\p{Lu}[\p{L}\p{N}₀-₉⁺⁻]*(?:-\p{L}[\p{L}\p{N}-]*)?)(?![\p{L}\p{N}₀-₉⁺⁻-]| \p{Lu})/gu)) {
      const [, davor, wort] = m
      // Nach Satzzeichen könnte auch ein großgeschriebenes Eigenschaftswort stehen.
      if (wort.length < 6 || LEERWORT.test(wort) || /[)“",]$/.test(davor)) continue
      // Aufzählungen und „kein …“ lassen oft mehrere richtige Wörter zu.
      if (/^(keine?[nmrs]?|wie|ohne)$/i.test(davor)) continue
      if (stamm(k.frage).includes(stamm(wort)) || k.frage.toLowerCase().includes(stamm(wort).slice(0, 5))) continue
      if (satz.toLowerCase().split(wort.toLowerCase().slice(0, 6)).length > 2) continue
      aus.push({ wort, davor: davor.toLowerCase().replace(/[(,„]/g, ''), karte: k, satz })
    }
  }
  return aus
}

/** Karten desselben Themas teilen den Anfang ihrer ID. */
const themaVon = (k: Karte) => k.id.replace(/-[^-]*$/, '')
const endung = (w: string) => w.slice(-2)

/** Inhaltliche Nähe zweier Karten über gemeinsame Wortstämme, 0 bis 1. */
const stammSatz = new WeakMap<Karte, Set<string>>()
function staemme(k: Karte): Set<string> {
  let s = stammSatz.get(k)
  if (!s) {
    s = new Set((`${k.frage} ${k.antwort}`.toLowerCase().match(/\p{L}{5,}/gu) ?? []).map((w) => w.slice(0, 6)))
    stammSatz.set(k, s)
  }
  return s
}
function naehe(a: Karte, b: Karte): number {
  const x = staemme(a)
  const y = staemme(b)
  let n = 0
  for (const w of x) if (y.has(w)) n++
  return n / Math.sqrt(x.size * y.size || 1)
}

/** Falsche Wörter, die grammatisch möglichst auch in die Lücke passen. */
function falscheWoerter(w: Wort, alle: Wort[], n: number): string[] {
  const text = `${w.karte.frage} ${w.karte.antwort}`.toLowerCase()
  const gesehen = new Set([stamm(w.wort)])
  return mische(alle)
    .filter((x) => !text.includes(stamm(x.wort).slice(0, 5)))
    .map((x) => ({
      wort: x.wort,
      punkte:
        (themaVon(x.karte) === themaVon(w.karte) ? 3 : 0) +
        naehe(x.karte, w.karte) * 8 +
        (x.davor === w.davor ? 4 : 0) +
        (endung(x.wort) === endung(w.wort) ? 3 : x.wort.at(-1) === w.wort.at(-1) ? 1 : 0) -
        Math.abs(x.wort.length - w.wort.length) / 6,
    }))
    .sort((a, b) => b.punkte - a.punkte)
    .filter((x) => !gesehen.has(stamm(x.wort)) && gesehen.add(stamm(x.wort)))
    .slice(0, n)
    .map((x) => x.wort)
}

// ---- Reihenfolgen ------------------------------------------------------------

function schritteVon(k: Karte): string[] | null {
  const nummern = k.antwort.split('\n').flatMap((z) => z.match(/^\d+\.\s+(.*)/)?.[1] ?? [])
  let schritte: string[] = nummern
  if (schritte.length < 3) {
    // „Ursache → Wirkung → Folge“ in einem Satz, ohne das Stichwort davor („Entwicklung: …“).
    // Oder je Zeile ein Schritt, der mit „→“ beginnt; sonst ist so eine Zeile ein Fazit.
    const text = k.antwort.replace(/^[^→\n]+(?:\n\s*→[^→\n]+){2,}$/gm, (x) => x.replace(/\n\s*→/g, ' →'))
    const kette = saetze(text).find((s) => s.split('→').length >= 4)
    if (!kette) return null
    schritte = kette.replace(/^[^→:]{3,45}:\s+/, '').split('→')
  }
  schritte = schritte.map((s) => s.trim().replace(/[.,;]$/, ''))
  if (schritte.length > 6) {
    const ab = Math.floor(Math.random() * (schritte.length - 5))
    schritte = schritte.slice(ab, ab + 6)
  }
  // Zahlenreihen sind keine Abläufe.
  if (schritte.filter((s) => /\d (Mio|Mrd)/.test(s)).length > 1) return null
  const gut = schritte.every((s) => s.length > 1 && s.length <= 110 && klammernOk(s) && !s.includes(': '))
  return gut && new Set(schritte).size === schritte.length ? schritte : null
}

// ---- Mehrere Stilmittel finden ------------------------------------------------

/** Redeausschnitt, in dem mehrere Stilmittel stecken. */
function stilmittelSuche(k: Karte, fach: Vorrat): Spiel | null {
  const richtig = k.antwort
    .split('\n')[0]
    .replace(/\s*\([^)]*\)/g, '')
    .split(/[;,]/)
    .map((x) => x.trim())
    .filter(Boolean)
  const hinweis = k.frage.split(/\n\n(?=Which stylistic)/)[0]
  if (richtig.length < 1 || richtig.length > 4 || richtig.some((x) => x.length > 30) || hinweis.length > 320) return null
  // Verwandte Mittel fallen weg, sie könnten im Ausschnitt ebenfalls stecken.
  const gruppen = new Set(richtig.map(stilGruppe))
  const namen = [...new Set(fach.begriffe.filter((x) => x.gruppe.startsWith('stil')).map((x) => x.wort.replace(/\s*\(.*/, '')))]
  const falsch = mische(namen.filter((x) => !gruppen.has(stilGruppe(x)))).slice(0, 6 - richtig.length)
  if (richtig.length + falsch.length < 4 || falsch.length < 1) return null
  const titel = richtig.length > 1 ? `Hier stecken ${richtig.length} Stilmittel drin.` : 'Welches Stilmittel ist das?'
  return { art: 'blasen', karten: [k], titel, hinweis, richtig, optionen: mische([...richtig, ...falsch]) }
}

// ---- Begriff bauen ------------------------------------------------------------

const SILBE = /[^aeiouäöüy]*[aeiouäöüy]+(?:[^aeiouäöüy]*$|[^aeiouäöüy](?=[^aeiouäöüy]))?/gi

/** Begriff grob in Silben teilen, höchstens sieben Stücke; Wortgrenzen bleiben erhalten. */
function zerlege(begriff: string): string[] {
  const teile = begriff.split(/(?<=[ -])/).flatMap((w) => {
    const silben = w.match(SILBE) ?? []
    return silben.join('') === w ? silben : [w]
  })
  // Kürzeste Nachbarn verschmelzen, einzelne Buchstaben immer.
  for (;;) {
    let best = -1
    for (let i = 0; i < teile.length - 1; i++) {
      if (/[ -]$/.test(teile[i])) continue
      if (best < 0 || teile[i].length + teile[i + 1].length < teile[best].length + teile[best + 1].length) best = i
    }
    if (best < 0 || (teile.length <= 7 && !teile.some((t, i) => t.length < 2 && (i === best || i === best + 1)))) return teile
    teile.splice(best, 2, teile[best] + teile[best + 1])
  }
}

// ---- Runde -------------------------------------------------------------------

/** Müde festigt man besser, was man schon mal gesehen hat: bewertete, wacklige Karten eher. */
const GEWICHT: Record<Stufe, number> = { 0: 2, 1: 5, 2: 5, 3: 2 }

export interface Vorrat {
  karten: Karte[]
  begriffe: Begriff[]
  woerter: Wort[]
}

/** `englisch`: Lückensätze gibt es nur für deutsche Texte. */
export function vorratAus(karten: Karte[], englisch: boolean): Vorrat {
  // Karten mit Bild in der Frage ergeben ohne das Bild keinen Sinn.
  const brauchbar = karten.filter((k) => !k.frageBild && !k.antwort.includes('$') && !k.frage.includes('$'))
  return {
    karten: brauchbar,
    begriffe: brauchbar.flatMap((k) => begriffVon(k) ?? []),
    woerter: englisch ? [] : brauchbar.flatMap(woerter),
  }
}

/** Baut aus dieser Karte ein Spiel der gewünschten Art, wenn sie sich eignet.
 *  `fach` liefert falsche Antworten, wenn das Thema selbst zu klein ist. */
export function baueSpiel(art: Art, k: Karte, v: Vorrat, fach: Vorrat): Spiel | null {
  const b = v.begriffe.find((x) => x.karte.id === k.id)
  const andere = (n: number): Begriff[] => {
    if (!b) return []
    const wahl: Begriff[] = []
    const sprache = !!b.karte.umgekehrt
    // Inhaltlich Ähnliches zuerst, mit etwas Zufall: So muss man wirklich unterscheiden.
    // Bei Vokabeln könnte Ähnliches auch stimmen, dort zählt nur das Thema.
    const sortiert = (liste: Begriff[]) =>
      liste
        .map((x) => ({
          x,
          p: (themaVon(x.karte) === themaVon(k) ? 0.25 : 0) + (sprache ? 0 : naehe(x.karte, k)) + Math.random() * 0.15,
        }))
        .sort((x, y) => y.p - x.p)
        .map((e) => e.x)
    for (const x of [...sortiert(v.begriffe), ...sortiert(fach.begriffe)]) {
      if (wahl.length === n) break
      if (!!x.karte.umgekehrt !== sprache || x.gruppe === b.gruppe || stamm(x.wort) === stamm(b.wort)) continue
      if (x.hinweis === b.hinweis || wahl.some((y) => y.gruppe === x.gruppe || stamm(y.wort) === stamm(x.wort))) continue
      // Kommt der andere Begriff in der Karte vor, könnte er auch stimmen.
      if (!sprache && k.antwort.toLowerCase().includes(stamm(x.wort).slice(0, 5))) continue
      wahl.push(x)
    }
    return wahl.length === n ? wahl : []
  }

  if (art === 'folge') {
    const schritte = schritteVon(k)
    return schritte && { art, karten: [k], frage: k.frage, schritte }
  }

  if (art === 'luecke') {
    const eigene = mische(v.woerter.filter((w) => w.karte.id === k.id)).sort(
      (x, y) => Math.min(14, y.wort.length) - Math.min(14, x.wort.length),
    )
    const w = eigene[0]
    if (!w) return null
    // In Aufzählungen wären zwei Wörter vertauschbar, dort bleibt es bei einer Lücke.
    const aufzaehlung = (w.satz.match(/,/g)?.length ?? 0) > 1
    const zweites = aufzaehlung ? undefined : eigene.find((x) => x.satz === w.satz && x.davor !== w.davor && stamm(x.wort) !== stamm(w.wort))
    const ortVon = (wort: string) => w.satz.search(new RegExp(`(?<![\\p{L}\\p{N}-])${escape(wort)}(?![\\p{L}\\p{N}-])`, 'u'))
    // Zwei Lücken nur, wenn dazwischen und drum herum genug Satz zum Erschließen bleibt.
    const vertauschbar = zweites && / (und|oder|sowie|bzw\.) /.test(w.satz.slice(...[ortVon(w.wort), ortVon(zweites.wort)].sort((x, y) => x - y)))
    const abstand = zweites && !vertauschbar ? Math.abs(ortVon(w.wort) - ortVon(zweites.wort)) : 0
    const luecken = (zweites && w.satz.length >= 60 && abstand >= 25 ? [w, zweites] : [w]).sort((x, y) => ortVon(x.wort) - ortVon(y.wort))
    const n = luecken.length === 2 ? 3 : 4
    const sammle = (pool: Wort[]) => {
      const je = luecken.map((l) => falscheWoerter(l, pool, n))
      const aus: string[] = []
      for (let i = 0; i < n; i++)
        for (const liste of je) if (liste[i] && !aus.some((x) => stamm(x) === stamm(liste[i]))) aus.push(liste[i])
      return aus.slice(0, n)
    }
    let falsch = sammle(v.woerter)
    if (falsch.length < n) falsch = sammle(fach.woerter)
    if (falsch.length < n) return null
    const texte: string[] = []
    let ab = 0
    for (const l of luecken) {
      const ort = ortVon(l.wort)
      texte.push(w.satz.slice(ab, ort))
      ab = ort + l.wort.length
    }
    texte.push(w.satz.slice(ab))
    const richtig = luecken.map((l) => l.wort)
    return { art, karten: [k], frage: k.frage, texte, richtig, optionen: mische([...richtig, ...falsch]) }
  }

  if (art === 'blasen' && /Which stylistic device\(s\)\?/.test(k.frage)) return stilmittelSuche(k, fach)

  if (!b) return null
  const titel = k.umgekehrt ? 'Wie heißt das auf Englisch?' : k.frage.includes('Which stylistic device') ? 'Welches Stilmittel ist das?' : 'Welcher Begriff ist gemeint?'
  if (art === 'bauen') {
    // Hier steht der Begriff nirgends: Er muss einem selbst einfallen.
    const wort = b.wort.replace(/\s*\(.*?\)/g, '').trim()
    if (wort.length < 6 || wort.length > 26 || !/^[\p{L} -]+$/u.test(wort)) return null
    const teile = zerlege(wort)
    const fremd = mische(andere(2).flatMap((x) => zerlege(x.wort.replace(/\s*\(.*?\)/g, '').trim())))
      .filter((t) => /^[\p{L} -]+$/u.test(t) && !teile.some((x) => x.trim().toLowerCase() === t.trim().toLowerCase()))
      .slice(0, 2)
    if (teile.length < 3 || fremd.length === 0) return null
    return { art, karten: [k], titel, hinweis: b.hinweis, wort, teile, optionen: mische([...teile, ...fremd]) }
  }
  if (art === 'blasen') {
    const falsch = andere(3)
    if (falsch.length < 3) return null
    return { art, karten: [k], titel, hinweis: b.hinweis, richtig: [b.wort], optionen: mische([b.wort, ...falsch.map((x) => x.wort)]) }
  }

  if (art === 'stimmt') {
    const wahr = Math.random() < 0.5
    const gezeigt = wahr ? b : andere(1)[0]
    if (!gezeigt) return null
    // Der gezeigte falsche Begriff würde sich im Hinweis nicht verraten, der richtige ist verdeckt.
    return { art, karten: [k], begriff: gezeigt.wort, aussage: b.hinweis, wahr, richtig: b.wort }
  }

  const kurz = (x: Begriff) => x.hinweis.length <= 100
  if (!kurz(b)) return null
  const partner = [b, ...andere(10).filter(kurz)].slice(0, 5)
  const genug = partner.length >= 3 ? partner : [b, ...andere(3).filter(kurz)]
  if (genug.length < 3) return null
  return { art: 'paare', karten: genug.map((x) => x.karte), paare: genug.map((x) => ({ a: x.wort, b: x.hinweis })) }
}

export function baueRunde(v: Vorrat, fach: Vorrat, stufe: (id: string) => Stufe, anzahl: number): Spiel[] {
  const stapel = v.karten
    .map((k) => ({ k, s: Math.pow(Math.random(), 1 / GEWICHT[stufe(k.id)]) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.k)
  const benutzt = new Set<string>()
  const runde: Spiel[] = []
  // Reihum durch alle Arten, damit sich nichts zweimal hintereinander wiederholt.
  let arten = mische<Art>(['luecke', 'bauen', 'blasen', 'stimmt', 'paare', 'folge'])
  let i = 0
  while (runde.length < anzahl && arten.length > 0) {
    const art = arten[i % arten.length]
    let spiel: Spiel | null = null
    for (const k of stapel) {
      if (benutzt.has(k.id)) continue
      spiel = baueSpiel(art, k, v, fach)
      if (spiel) break
    }
    if (spiel) {
      spiel.karten.forEach((k) => benutzt.add(k.id))
      runde.push(spiel)
      i++
    } else {
      arten = arten.filter((a) => a !== art)
      if (arten.length) i = i % arten.length
    }
  }
  return runde
}
