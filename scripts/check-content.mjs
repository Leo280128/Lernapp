// Prüft alle Inhaltsdateien unter content/ auf Fehler, bevor sie in die App gehen.
// Aufruf: npm run check
//
// Fehler (Exit-Code 1): kaputtes JSON, fehlende Pflichtfelder, doppelte IDs,
//   ungültige Formeln, fehlende Bilder, Themen in meta.json ohne Datei.
// Warnungen: Themen-Datei ohne Eintrag in meta.json, IDs ohne Themen-Präfix.

import fs from 'node:fs'
import path from 'node:path'
import katex from 'katex'

const ROOT = path.resolve(import.meta.dirname, '..')
const SUBJECTS = path.join(ROOT, 'content', 'subjects')
const ASSETS = path.join(ROOT, 'public', 'assets')

const fehler = []
const warnungen = []
const err = (ort, msg) => fehler.push(`${ort}: ${msg}`)
const warn = (ort, msg) => warnungen.push(`${ort}: ${msg}`)

const istText = (v) => typeof v === 'string' && v.trim().length > 0

function ladeJson(datei) {
  try {
    return JSON.parse(fs.readFileSync(datei, 'utf8'))
  } catch (e) {
    err(path.relative(ROOT, datei), `kein gültiges JSON (${e.message})`)
    return null
  }
}

function pruefeFormel(ort, tex) {
  try {
    katex.renderToString(tex, { throwOnError: true, displayMode: true })
  } catch (e) {
    err(ort, `Formel fehlerhaft: ${e.message.split('\n')[0]}`)
  }
}

// Inline-Mathe im Fließtext steht zwischen $...$
function pruefeText(ort, text) {
  if (typeof text !== 'string') return
  const anzahl = (text.match(/\$/g) ?? []).length
  if (anzahl % 2 !== 0) {
    err(ort, 'ungerade Anzahl $-Zeichen (Formel nicht geschlossen)')
    return
  }
  for (const m of text.matchAll(/\$([^$]+)\$/g)) {
    try {
      katex.renderToString(m[1], { throwOnError: true })
    } catch (e) {
      err(ort, `Inline-Formel "${m[1]}" fehlerhaft: ${e.message.split('\n')[0]}`)
    }
  }
}

function pruefeBild(ort, bild) {
  if (bild === undefined) return
  if (!istText(bild)) return err(ort, '"bild" muss ein Pfad sein')
  if (!fs.existsSync(path.join(ASSETS, bild))) err(ort, `Bild fehlt: public/assets/${bild}`)
}

const alleIds = new Map() // id -> ort

function pruefeId(ort, id, themaId) {
  if (!istText(id)) return err(ort, 'fehlende "id"')
  if (alleIds.has(id)) err(ort, `ID "${id}" doppelt (schon in ${alleIds.get(id)})`)
  else alleIds.set(id, ort)
  // Aus den Linking Words nach „Schluss“ verschobene Karten behalten ihre ID (Lernstand).
  const verschoben = themaId === 'en1-schluss' && id.startsWith('en1-linking-words-')
  if (!id.startsWith(`${themaId}-`) && !verschoben) warn(ort, `ID "${id}" beginnt nicht mit "${themaId}-"`)
}

function pruefeLinks(ort, links) {
  if (links === undefined) return
  if (!Array.isArray(links)) return err(ort, '"links" muss eine Liste sein')
  links.forEach((l, i) => {
    const lo = `${ort} link ${i + 1}`
    if (!l || !istText(l.titel)) err(lo, 'fehlender "titel"')
    if (!l || typeof l.url !== 'string' || !/^https:\/\/[^\s]+$/.test(l.url)) err(lo, '"url" muss mit https:// beginnen')
    const arten = ['animation', 'simulation', 'versuch', 'grundwissen', 'video', 'aufgaben']
    if (l?.art !== undefined && !arten.includes(l.art)) err(lo, `"art" muss eins von ${arten.join(', ')} sein`)
  })
}

function pruefeVersuch(ort, v, themaId) {
  pruefeId(ort, v.id, themaId)
  for (const f of ['titel', 'ziel', 'ergebnis', 'quelle']) if (!istText(v[f])) err(ort, `fehlendes "${f}"`)
  for (const f of ['aufbau', 'ablauf']) {
    if (!Array.isArray(v[f]) || v[f].length === 0 || !v[f].every(istText)) err(ort, `"${f}" muss eine nicht-leere Liste von Texten sein`)
    else v[f].forEach((t) => pruefeText(`${ort} ${f}`, t))
  }
  pruefeText(`${ort} ziel`, v.ziel)
  pruefeText(`${ort} beobachtung`, v.beobachtung)
  pruefeText(`${ort} ergebnis`, v.ergebnis)
  if (v.formel !== undefined) pruefeFormel(`${ort} formel`, v.formel)
  pruefeBild(ort, v.bild)
  pruefeLinks(ort, v.links)
}

function pruefeKarte(ort, k, themaId) {
  pruefeId(ort, k.id, themaId)
  if (!istText(k.frage)) err(ort, 'fehlende "frage"')
  if (!istText(k.antwort)) err(ort, 'fehlende "antwort"')
  if (!istText(k.quelle)) err(ort, 'fehlende "quelle"')
  pruefeText(`${ort} frage`, k.frage)
  pruefeText(`${ort} antwort`, k.antwort)
  if (k.umgekehrt !== undefined) {
    if (!istText(k.umgekehrt?.frage) || !istText(k.umgekehrt?.antwort)) err(ort, '"umgekehrt" braucht "frage" und "antwort"')
    else {
      pruefeText(`${ort} umgekehrt frage`, k.umgekehrt.frage)
      pruefeText(`${ort} umgekehrt antwort`, k.umgekehrt.antwort)
    }
  }
  if (k.formel !== undefined) pruefeFormel(`${ort} formel`, k.formel)
  pruefeBild(ort, k.bild)
  pruefeBild(ort, k.frageBild)
  pruefeLinks(ort, k.links)
  if (k.tags !== undefined && !(Array.isArray(k.tags) && k.tags.every(istText)))
    err(ort, '"tags" muss eine Liste von Texten sein')
}

function pruefeAufgabe(ort, a, themaId) {
  pruefeId(ort, a.id, themaId)
  if (!istText(a.titel)) err(ort, 'fehlender "titel"')
  if (!istText(a.aufgabe)) err(ort, 'fehlender Aufgabentext "aufgabe"')
  if (!istText(a.quelle)) err(ort, 'fehlende "quelle"')
  if (![1, 2, 3].includes(a.schwierigkeit)) err(ort, '"schwierigkeit" muss 1, 2 oder 3 sein')
  pruefeText(`${ort} aufgabe`, a.aufgabe)
  pruefeText(`${ort} gegeben`, a.gegeben)
  pruefeText(`${ort} ergebnis`, a.ergebnis)
  pruefeBild(ort, a.bild)
  pruefeLinks(ort, a.links)
  if (!Array.isArray(a.schritte) || a.schritte.length === 0) {
    err(ort, 'mindestens ein Lösungsschritt in "schritte" nötig')
    return
  }
  a.schritte.forEach((s, i) => {
    const so = `${ort} schritt ${i + 1}`
    if (!istText(s.titel)) err(so, 'fehlender "titel"')
    if (typeof s.inhalt !== 'string') err(so, '"inhalt" fehlt (darf leer sein, muss aber da sein)')
    if (!istText(s.inhalt) && s.formel === undefined) err(so, 'weder "inhalt" noch "formel"')
    pruefeText(so, s.inhalt)
    if (s.formel !== undefined) pruefeFormel(`${so} formel`, s.formel)
  })
}

let summeKarten = 0
let summeAufgaben = 0
let summeVersuche = 0
let summeThemen = 0

if (!fs.existsSync(SUBJECTS)) {
  err('content/subjects', 'Ordner fehlt')
} else {
  for (const fachId of fs.readdirSync(SUBJECTS)) {
    const fachDir = path.join(SUBJECTS, fachId)
    if (!fs.statSync(fachDir).isDirectory()) continue
    const metaOrt = `${fachId}/meta.json`
    const meta = ladeJson(path.join(fachDir, 'meta.json'))
    if (!meta) continue
    if (meta.id !== fachId) err(metaOrt, `"id" ist "${meta.id}", Ordner heißt "${fachId}"`)
    if (!istText(meta.titel)) err(metaOrt, 'fehlender "titel"')
    if (meta.setGroesse !== undefined && !(Number.isInteger(meta.setGroesse) && meta.setGroesse > 0))
      err(metaOrt, '"setGroesse" muss eine ganze Zahl größer 0 sein')
    if (!Array.isArray(meta.themen)) {
      err(metaOrt, '"themen" muss eine Liste sein')
      continue
    }

    const themenDir = path.join(fachDir, 'themen')
    const dateien = fs.existsSync(themenDir)
      ? fs.readdirSync(themenDir).filter((f) => f.endsWith('.json'))
      : []
    const gefunden = new Set()

    for (const datei of dateien) {
      const ort = `${fachId}/themen/${datei}`
      const t = ladeJson(path.join(themenDir, datei))
      if (!t) continue
      summeThemen++
      const erwartet = datei.replace(/\.json$/, '')
      if (t.id !== erwartet) err(ort, `"id" ist "${t.id}", Datei heißt "${erwartet}"`)
      gefunden.add(t.id)
      if (['lernen', 'schwachstellen', 'einstellungen', 'versuche', 'statistik', 'suche'].includes(t.id))
        err(ort, `"${t.id}" ist als Themen-ID reserviert (App-Pfad)`)
      if (typeof t.id === 'string' && !/^[a-z0-9-]+$/.test(t.id))
        err(ort, `Themen-ID "${t.id}" darf nur a-z, 0-9 und - enthalten (wird Teil der URL)`)
      if (!istText(t.titel)) err(ort, 'fehlender "titel"')
      if (!istText(t.bereich)) err(ort, 'fehlender "bereich"')
      if (t.lernzettel !== undefined) {
        if (!Array.isArray(t.lernzettel) || t.lernzettel.length === 0) err(ort, '"lernzettel" muss eine nicht-leere Liste sein')
        else t.lernzettel.forEach((b, i) => {
          const bo = `${ort} lernzettel ${i + 1}`
          if (['h2', 'h3', 'text'].includes(b?.art)) {
            if (!istText(b.text)) err(bo, 'fehlender "text"')
            else pruefeText(bo, b.text)
          } else if (b?.art === 'liste') {
            if (!Array.isArray(b.punkte) || !b.punkte.length || !b.punkte.every(istText)) err(bo, '"punkte" muss eine Liste von Texten sein')
            else b.punkte.forEach((p) => pruefeText(bo, p))
          } else if (b?.art === 'tabelle') {
            if (!Array.isArray(b.kopf) || !Array.isArray(b.zeilen) || !b.zeilen.every((z) => Array.isArray(z) && z.length === b.kopf.length))
              err(bo, 'jede Zeile braucht so viele Zellen wie "kopf"')
          } else if (b?.art === 'bild') {
            if (!istText(b.bild)) err(bo, 'fehlendes "bild"')
            else pruefeBild(bo, b.bild)
          } else err(bo, `unbekannte "art" "${b?.art}"`)
        })
      }
      if (t.sets !== undefined) {
        const ids = new Set((t.karten ?? []).map((k) => k.id))
        if (!Array.isArray(t.sets)) err(ort, '"sets" muss eine Liste sein')
        else t.sets.forEach((s, i) => {
          const so = `${ort} set ${s?.id ?? i + 1}`
          if (typeof s?.id !== 'string' || !/^[a-z0-9-]+$/.test(s.id)) err(so, '"id" fehlt oder enthält mehr als a-z, 0-9 und -')
          if (!istText(s?.titel)) err(so, 'fehlender "titel"')
          if (!Array.isArray(s?.karten) || s.karten.length === 0) err(so, '"karten" muss eine nicht-leere Liste sein')
          else s.karten.filter((k) => !ids.has(k)).forEach((k) => err(so, `Karte "${k}" gibt es in diesem Thema nicht`))
        })
      }
      if (t.setAnzahl !== undefined && !(Number.isInteger(t.setAnzahl) && t.setAnzahl > 0))
        err(ort, '"setAnzahl" muss eine ganze Zahl größer 0 sein')
      if (t.grundlagen !== undefined && typeof t.grundlagen !== 'boolean') err(ort, '"grundlagen" muss true oder false sein')
      if (t.versuche !== undefined) {
        if (!Array.isArray(t.versuche)) err(ort, '"versuche" muss eine Liste sein')
        else t.versuche.forEach((v, i) => pruefeVersuch(`${ort} versuch ${v?.id ?? i + 1}`, v, t.id))
      }
      if (!['pflicht', 'wahlpflicht'].includes(t.baustein))
        err(ort, '"baustein" muss "pflicht" oder "wahlpflicht" sein')
      if (t.lehrplan !== undefined) {
        const lp = t.lehrplan
        if (!istText(lp.quelle)) err(ort, 'lehrplan: fehlende "quelle"')
        if (!Array.isArray(lp.inhalte) || lp.inhalte.length === 0) err(ort, 'lehrplan: "inhalte" muss eine nicht-leere Liste sein')
        else
          lp.inhalte.forEach((p, i) => {
            const po = `${ort} lehrplan punkt ${i + 1}`
            if (istText(p)) return pruefeText(po, p)
            if (!p || !istText(p.text) || !Array.isArray(p.unter) || !p.unter.every(istText))
              return err(po, 'muss Text oder { text, unter: [...] } sein')
            pruefeText(po, p.text)
            p.unter.forEach((u) => pruefeText(po, u))
          })
        if (lp.hinweise !== undefined) {
          if (!Array.isArray(lp.hinweise) || !lp.hinweise.every(istText)) err(ort, 'lehrplan: "hinweise" muss eine Liste von Texten sein')
          else lp.hinweise.forEach((h, i) => pruefeText(`${ort} lehrplan hinweis ${i + 1}`, h))
        }
      }
      if (!meta.themen.includes(t.id)) warn(ort, 'steht nicht in meta.json -> erscheint am Ende der Liste')

      if (!Array.isArray(t.karten)) err(ort, '"karten" muss eine Liste sein (darf leer sein)')
      else t.karten.forEach((k, i) => pruefeKarte(`${ort} karte ${k?.id ?? i + 1}`, k, t.id))

      if (!Array.isArray(t.aufgaben)) err(ort, '"aufgaben" muss eine Liste sein (darf leer sein)')
      else t.aufgaben.forEach((a, i) => pruefeAufgabe(`${ort} aufgabe ${a?.id ?? i + 1}`, a, t.id))

      summeKarten += t.karten?.length ?? 0
      summeAufgaben += t.aufgaben?.length ?? 0
      summeVersuche += Array.isArray(t.versuche) ? t.versuche.length : 0
    }

    for (const id of meta.themen) {
      if (!gefunden.has(id)) err(metaOrt, `Thema "${id}" steht in meta.json, Datei themen/${id}.json fehlt`)
    }
  }
}

for (const w of warnungen) console.log(`  Warnung  ${w}`)
for (const f of fehler) console.log(`  FEHLER   ${f}`)
console.log(
  `\n${summeThemen} Themen, ${summeKarten} Karten, ${summeAufgaben} Aufgaben, ${summeVersuche} Versuche — ` +
    `${fehler.length} Fehler, ${warnungen.length} Warnungen`,
)
process.exit(fehler.length > 0 ? 1 : 0)
