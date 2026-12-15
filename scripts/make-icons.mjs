// Erzeugt die App-Icons (PNG + SVG) ohne externe Bildbibliothek.
// Motiv: drei Balken in den Stufenfarben auf dunklem Grund.
// Aufruf: npm run icons

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const OUT = path.resolve(import.meta.dirname, '..', 'public')
const HINTERGRUND = [0x18, 0x18, 0x1b]
// Balken: Breite relativ, Farbe (sicher / mittel / kann ich nicht)
const BALKEN = [
  { breite: 1.0, farbe: [0x05, 0x96, 0x69] },
  { breite: 0.68, farbe: [0xd9, 0x77, 0x06] },
  { breite: 0.4, farbe: [0xe1, 0x1d, 0x48] },
]
// Alles innerhalb der mittleren 60 %, damit es auch als "maskable" nicht abgeschnitten wird.
const X0 = 0.27
const X1 = 0.73
const Y0 = 0.33
const Y1 = 0.67
const DICKE = 0.085

function abdeckung(px, py) {
  const abstand = (Y1 - Y0 - DICKE) / (BALKEN.length - 1)
  for (let i = 0; i < BALKEN.length; i++) {
    const cy = Y0 + DICKE / 2 + i * abstand
    const r = DICKE / 2
    const xa = X0 + r
    const xe = X0 + (X1 - X0) * BALKEN[i].breite - r
    const nx = Math.min(Math.max(px, xa), xe)
    if ((px - nx) ** 2 + (py - cy) ** 2 <= r * r) return BALKEN[i].farbe
  }
  return null
}

function png(groesse) {
  const SS = 4 // Supersampling für glatte Kanten
  const zeilen = []
  for (let y = 0; y < groesse; y++) {
    const zeile = Buffer.alloc(1 + groesse * 3)
    for (let x = 0; x < groesse; x++) {
      let r = 0, g = 0, b = 0
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const c = abdeckung((x + (sx + 0.5) / SS) / groesse, (y + (sy + 0.5) / SS) / groesse) ?? HINTERGRUND
          r += c[0]; g += c[1]; b += c[2]
        }
      const n = SS * SS
      zeile.set([Math.round(r / n), Math.round(g / n), Math.round(b / n)], 1 + x * 3)
    }
    zeilen.push(zeile)
  }
  const chunk = (typ, daten) => {
    const laenge = Buffer.alloc(4)
    laenge.writeUInt32BE(daten.length)
    const td = Buffer.concat([Buffer.from(typ, 'ascii'), daten])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(zlib.crc32(td))
    return Buffer.concat([laenge, td, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(groesse, 0)
  ihdr.writeUInt32BE(groesse, 4)
  ihdr.set([8, 2, 0, 0, 0], 8) // 8 bit, RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(zeilen), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function svg() {
  const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
  const abstand = (Y1 - Y0 - DICKE) / (BALKEN.length - 1)
  const s = 100
  const balken = BALKEN.map((b, i) => {
    const y = (Y0 + i * abstand) * s
    const w = (X1 - X0) * b.breite * s
    return `<rect x="${X0 * s}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${DICKE * s}" rx="${(DICKE * s) / 2}" fill="${hex(b.farbe)}"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${hex(HINTERGRUND)}"/>${balken}</svg>\n`
}

for (const [name, groesse] of [['pwa-192.png', 192], ['pwa-512.png', 512], ['apple-touch-icon.png', 180]]) {
  fs.writeFileSync(path.join(OUT, name), png(groesse))
  console.log(`public/${name}`)
}
fs.writeFileSync(path.join(OUT, 'favicon.svg'), svg())
console.log('public/favicon.svg')
