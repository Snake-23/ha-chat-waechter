import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { DATA_DIR, config } from './config.mjs'

const PUFFER = path.join(DATA_DIR, 'puffer.json')
const WARNUNGEN = path.join(DATA_DIR, 'warnungen.json')
const STATUS = path.join(DATA_DIR, 'status.json')
const KONTAKTE = path.join(DATA_DIR, 'kontakte.json')
export const BEWEISE_DIR = path.join(DATA_DIR, 'beweise')

function lese(datei, fallback) {
  try { return JSON.parse(fs.readFileSync(datei, 'utf8')) } catch { return fallback }
}

function schreibe(datei, daten) {
  const tmp = datei + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(daten))
  fs.renameSync(tmp, datei)
}

// Chats werden unter "kindId|chatId" gespeichert:
// { kind, chatId, name, gruppe, kontakt, imAdressbuch, nachrichten: [{id, t, von, text, ich}], treffer, letzteSofortanalyse }
export const puffer = lese(PUFFER, { chats: {} })
export const warnungen = lese(WARNUNGEN, [])
// status: { letzteTagesanalyse, letzteTagesanalyseZeit, offenerBatch, nachtGemeldet: {kindId: nachtSchluessel} }
export const status = lese(STATUS, {})
// kontakte: { [kindId]: { bekannt: {jid: zeit}, adressbuch: {jid: name}, lernphaseBis } }
export const kontakte = lese(KONTAKTE, {})

// Daten aus Version 1 (ohne Kind-Zuordnung) dem ersten Kind zuordnen
const erstesKind = config.kinder[0].id
for (const [schluessel, chat] of Object.entries(puffer.chats)) {
  if (!schluessel.includes('|')) {
    delete puffer.chats[schluessel]
    puffer.chats[`${erstesKind}|${schluessel}`] = { ...chat, kind: erstesKind, chatId: schluessel }
  }
}
for (const w of warnungen) if (!w.kind) w.kind = erstesKind

let speicherTimer = null
export function speichern() {
  if (speicherTimer) return
  speicherTimer = setTimeout(() => {
    speicherTimer = null
    try {
      schreibe(PUFFER, puffer)
      schreibe(WARNUNGEN, warnungen)
      schreibe(STATUS, status)
      schreibe(KONTAKTE, kontakte)
    } catch (e) {
      console.error('Speichern fehlgeschlagen:', e.message)
    }
  }, 2000)
}

export const chatSchluessel = (kind, chatId) => `${kind}|${chatId}`

export function nachrichtHinzufuegen(kind, chatId, meta, nachricht) {
  const schluessel = chatSchluessel(kind, chatId)
  const chat = puffer.chats[schluessel] ||= { kind, chatId, nachrichten: [], gruppe: false }
  if (meta.name && (!chat.name || meta.ueberschreiben)) chat.name = meta.name
  if (meta.kontakt && !chat.kontakt) chat.kontakt = meta.kontakt
  if (meta.imAdressbuch !== undefined) chat.imAdressbuch = meta.imAdressbuch
  chat.gruppe = !!meta.gruppe
  chat.nachrichten.push(nachricht)
  chat.nachrichten.sort((a, b) => a.t - b.t)
  speichern()
  return chat
}

export function kontaktDaten(kind) {
  return kontakte[kind] ||= { bekannt: {}, adressbuch: {}, lernphaseBis: 0 }
}

export function warnungSpeichern(warnung) {
  warnungen.unshift(warnung)
  if (warnungen.length > 300) warnungen.length = 300
  speichern()
}

// ---------- Beweissicherung ----------

export function beweisSpeichern(warnung, chat) {
  fs.mkdirSync(BEWEISE_DIR, { recursive: true })
  const id = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
  const daten = {
    id,
    gespeichert: Date.now(),
    warnung,
    chat: { name: chat.name, kontakt: chat.kontakt, gruppe: chat.gruppe },
    // Nur Text, niemals Bilder oder Sprachnachrichten
    nachrichten: chat.nachrichten.slice(-500).map(n => ({ t: n.t, von: n.von, text: n.text }))
  }
  schreibe(path.join(BEWEISE_DIR, `${id}.json`), daten)
  return id
}

export function beweisLesen(id) {
  if (!/^[0-9]+_[0-9a-f]{8}$/.test(id)) return null
  return lese(path.join(BEWEISE_DIR, `${id}.json`), null)
}

// ---------- Aufräumen (Datenschutz) ----------

export function aufraeumen() {
  const grenze = Date.now() - config.speicherdauer_stunden * 3600_000
  let geloescht = 0
  for (const [schluessel, chat] of Object.entries(puffer.chats)) {
    const vorher = chat.nachrichten.length
    chat.nachrichten = chat.nachrichten.filter(n => n.t >= grenze)
    geloescht += vorher - chat.nachrichten.length
    if (chat.nachrichten.length === 0 && !chat.treffer) delete puffer.chats[schluessel]
  }

  // Beweise nach Ablauf löschen, abgeschaltete Beweissicherung löscht nichts automatisch
  if (fs.existsSync(BEWEISE_DIR)) {
    const beweisGrenze = Date.now() - config.beweise_aufbewahren_tage * 86400_000
    for (const datei of fs.readdirSync(BEWEISE_DIR)) {
      const zeit = Number(datei.split('_')[0])
      if (zeit && zeit < beweisGrenze) {
        fs.rmSync(path.join(BEWEISE_DIR, datei), { force: true })
        for (const w of warnungen) if (w.beweisId === datei.replace('.json', '')) delete w.beweisId
      }
    }
  }
  if (geloescht) speichern()
  return geloescht
}
