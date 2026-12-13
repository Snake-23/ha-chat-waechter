import fs from 'node:fs'
import path from 'node:path'
import { DATA_DIR, config } from './config.mjs'

const PUFFER = path.join(DATA_DIR, 'puffer.json')
const WARNUNGEN = path.join(DATA_DIR, 'warnungen.json')
const STATUS = path.join(DATA_DIR, 'status.json')

function lese(datei, fallback) {
  try { return JSON.parse(fs.readFileSync(datei, 'utf8')) } catch { return fallback }
}

function schreibe(datei, daten) {
  const tmp = datei + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(daten))
  fs.renameSync(tmp, datei)
}

// chats: { [chatId]: { name, gruppe, kontakt, nachrichten: [{t, von, text, ich}], letzteSofortanalyse, treffer } }
export const puffer = lese(PUFFER, { chats: {} })
export const warnungen = lese(WARNUNGEN, [])
// status: { letzteTagesanalyse: 'YYYY-MM-DD', offenerBatch: { id, zuordnung: {customId: chatId}, gestartet } }
export const status = lese(STATUS, {})

let speicherTimer = null
export function speichern() {
  if (speicherTimer) return
  speicherTimer = setTimeout(() => {
    speicherTimer = null
    try {
      schreibe(PUFFER, puffer)
      schreibe(WARNUNGEN, warnungen)
      schreibe(STATUS, status)
    } catch (e) {
      console.error('Speichern fehlgeschlagen:', e.message)
    }
  }, 2000)
}

export function nachrichtHinzufuegen(chatId, meta, nachricht) {
  const chat = puffer.chats[chatId] ||= { nachrichten: [], gruppe: false }
  if (meta.name && (!chat.name || meta.ueberschreiben)) chat.name = meta.name
  if (meta.kontakt && !chat.kontakt) chat.kontakt = meta.kontakt
  chat.gruppe = !!meta.gruppe
  chat.nachrichten.push(nachricht)
  chat.nachrichten.sort((a, b) => a.t - b.t)
  speichern()
  return chat
}

export function warnungSpeichern(warnung) {
  warnungen.unshift(warnung)
  if (warnungen.length > 300) warnungen.length = 300
  speichern()
}

// Alte Nachrichten löschen (Datenschutz)
export function aufraeumen() {
  const grenze = Date.now() - config.speicherdauer_stunden * 3600_000
  let geloescht = 0
  for (const [id, chat] of Object.entries(puffer.chats)) {
    const vorher = chat.nachrichten.length
    chat.nachrichten = chat.nachrichten.filter(n => n.t >= grenze)
    geloescht += vorher - chat.nachrichten.length
    if (chat.nachrichten.length === 0 && !chat.treffer) delete puffer.chats[id]
  }
  if (geloescht) speichern()
  return geloescht
}
