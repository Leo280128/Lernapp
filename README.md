# Abi Lernapp (Vorlage)

Karten und Übungsaufgaben fürs Abitur, nach Themen sortiert, mit Selbsteinschätzung
(*kann ich nicht* / *mittelmäßig* / *sicher*). Läuft als PWA auf Handy und Laptop, auch offline.

Diese Vorlage enthält nur ein kleines **Beispielfach** mit drei Themen. Es zeigt alle
Funktionen: Karten mit Formeln, Aufgaben mit Lösungsweg, Versuche, Lehrplan, Links und
Grundlagen-Themen. Ersetze es durch deine eigenen Inhalte.

## Loslegen

1. [Node.js](https://nodejs.org) installieren (LTS-Version).
2. Im Ordner dieser Vorlage ein Terminal öffnen und einmalig `npm install` ausführen.
3. `npm run dev` starten und http://localhost:5173 öffnen.

## Befehle

| Befehl | Was er tut |
|---|---|
| `npm run dev` | App lokal starten (http://localhost:5173) |
| `npm run check` | Alle Inhaltsdateien prüfen (Pflichtfelder, doppelte IDs, Formeln, Bilder, Links) |
| `npm run build` | Prüfen + Produktions-Build nach `dist/` |
| `npm run icons` | App-Icons neu erzeugen |

## Eigene Inhalte

```
content/subjects/<fach>/meta.json           Fach + Themenreihenfolge
content/subjects/<fach>/themen/<id>.json    ein Thema: Karten, Aufgaben, Versuche
public/assets/<fach>/...                    Skizzen/Diagramme (im JSON als "bild": "<fach>/datei.svg")
material/                                   Rohmaterial (PDFs, Fotos) – nicht in git, nicht deployt
```

So fängst du an:

1. Ordner `content/subjects/beispiel` kopieren und umbenennen, z. B. in `chemie`.
2. In `meta.json` die `id` (= Ordnername) und den `titel` anpassen und die Themen in
   Lernreihenfolge eintragen.
3. Pro Thema eine Datei in `themen/` anlegen. Am einfachsten eine Beispieldatei kopieren.
4. Das Beispielfach löschen. Gibt es nur ein Fach, öffnet die App es direkt.
5. Optional in `src/lib/themenoptik.ts` jedem Thema eine Farbe und ein Symbol geben.
6. `npm run check` sagt dir, ob alles stimmt.

Regeln:

- Themen-ID = Dateiname, nur `a-z 0-9 -`. Karten-, Aufgaben- und Versuchs-IDs beginnen mit
  der Themen-ID (z. B. `ableitungen-k01`).
- Jede Karte, Aufgabe und jeder Versuch braucht eine `quelle` (z. B. `"Skript S. 42"`).
- Formeln: Das Feld `formel` ist reines LaTeX (abgesetzt). Im Fließtext steht Mathe zwischen `$...$`.
  In JSON jeden Backslash verdoppeln: `"\\frac{U}{d}"`.
- Jedes Thema hat `baustein` (`"pflicht"` / `"wahlpflicht"`) und optional `lehrplan`
  (Inhalte + Hinweise, erscheint im Tab *Lehrplan*). Format siehe `src/types.ts`.
- Optional pro Thema: `versuche` (Ziel, Aufbau, Ablauf, Ergebnis). Sie erscheinen im Tab
  *Versuche* und auf der Seite *Versuche*. Karten, Aufgaben und Versuche können `links` haben
  (`https://` Pflicht).
- `"grundlagen": true` markiert Themen der Einführungsphase: eigener Bereich „Grundlagen üben“,
  standardmäßig nicht ausgewählt.

Tipp: Inhalte lassen sich gut mit einer KI aus Heft-PDFs oder Skripten erzeugen. Gib ihr
`src/types.ts` und eine Beispieldatei als Vorlage mit, und prüfe das Ergebnis mit `npm run check`.

## Themenauswahl

Auf der Übersicht lassen sich Themen an- und abhaken (Schnellwahl: Alle Abi-Themen /
Nur Pflicht / Nur Wahlpflicht / Nur Grundlagen / Keine). *Weiterlernen* und *Schwachstellen*
nutzen nur die ausgewählten Themen. Die Auswahl liegt pro Gerät im `localStorage`.

## Lernstand

Liegt im `localStorage` des Browsers, pro Gerät. Übertragen über
*Einstellungen → Exportieren / Importieren*; beim Import gewinnt pro Eintrag die jüngere Bewertung.

## Online stellen

Statisch, z. B. auf Vercel: Repository verbinden, fertig. `vercel.json` leitet alle Pfade auf
`index.html` (Client-Routing). Danach lässt sich die App auf dem Handy über
„Zum Startbildschirm hinzufügen“ installieren.
