import fs from 'node:fs'
import path from 'node:path'
import pino from 'pino'
import makeWASocket, {
  Browsers, DisconnectReason, useMultiFileAuthState, normalizeMessageContent,
  isJidGroup, isJidBroadcast, isJidStatusBroadcast, isJidNewsletter, isPnUser, jidDecode
} from 'baileys'
import { config, DATA_DIR, lokal } from './config.mjs'
import { puffer, status, warnungen, nachrichtHinzufuegen, aufraeumen, speichern } from './store.mjs'
import { pruefe } from './filter.mjs'
import { sofortAnalyse, tagesanalyseStarten, tagesanalysePruefen } from './analyse.mjs'
import { benachrichtigen, zustandSetzen } from './ha.mjs'
import { webServer } from './web.mjs'

const AUTH_DIR = path.join(DATA_DIR, 'auth')
const logger = pino({ level: 'error' }) // keine Chatinhalte ins Protokoll

const zustand = { verbindung: 'verbinde', qr: null, seit: Date.now(), offlineGemeldet: false, warVerbunden: false, manuell: false }
let sock = null
const gruppenNamen = new Map()

// ---------- Nachrichten lesen ----------

function textAus(msg) {
  const m = normalizeMessageContent(msg.message)
  if (!m) return null
  if (m.reactionMessage || m.protocolMessage || m.senderKeyDistributionMessage && Object.keys(m).length === 1) return null
  const einmal = !!(msg.message?.viewOnceMessage || msg.message?.viewOnceMessageV2 || msg.message?.viewOnceMessageV2Extension)
  const text = m.conversation || m.extendedTextMessage?.text
  if (text) return text
  if (m.imageMessage) return `[${einmal ? 'Einmal-Bild' : 'Bild'}]${m.imageMessage.caption ? ' ' + m.imageMessage.caption : ''}`
  if (m.videoMessage) return `[${einmal ? 'Einmal-Video' : 'Video'}]${m.videoMessage.caption ? ' ' + m.videoMessage.caption : ''}`
  if (m.audioMessage) return '[Sprachnachricht]'
  if (m.stickerMessage) return '[Sticker]'
  if (m.documentMessage) return `[Datei] ${m.documentMessage.fileName || ''}${m.documentMessage.caption ? ' ' + m.documentMessage.caption : ''}`
  if (m.liveLocationMessage) return '[Live-Standort geteilt]'
  if (m.locationMessage) return '[Standort geteilt]'
  if (m.contactMessage || m.contactsArrayMessage) return '[Kontakt geteilt]'
  if (m.pollCreationMessage || m.pollCreationMessageV3) return `[Umfrage] ${(m.pollCreationMessage || m.pollCreationMessageV3).name || ''}`
  return null
}

function nummer(...jids) {
  for (const jid of jids) {
    if (jid && isPnUser(jid)) return '+' + jidDecode(jid).user
  }
  return ''
}

async function gruppenName(jid) {
  if (gruppenNamen.has(jid)) return gruppenNamen.get(jid)
  try {
    const meta = await sock.groupMetadata(jid)
    gruppenNamen.set(jid, meta.subject)
    return meta.subject
  } catch {
    return null
  }
}

async function verarbeite(msg) {
  const key = msg.key || {}
  const chatId = key.remoteJid
  if (!chatId || isJidBroadcast(chatId) || isJidStatusBroadcast(chatId) || isJidNewsletter(chatId)) return
  const text = textAus(msg)
  if (!text) return

  const t = Number(msg.messageTimestamp || 0) * 1000 || Date.now()
  if (t < Date.now() - config.speicherdauer_stunden * 3600_000) return

  const gruppe = isJidGroup(chatId)
  const ich = !!key.fromMe
  const absenderNummer = gruppe ? nummer(key.participantAlt, key.participant) : nummer(key.remoteJidAlt, chatId)
  const von = ich ? config.kind_name : (msg.pushName || absenderNummer || 'Unbekannt')

  const vorhanden = puffer.chats[chatId]
  // Doppelte Nachrichten (z. B. nach Neuverbindung) überspringen
  if (vorhanden?.nachrichten.some(n => n.id === key.id)) return

  const meta = { gruppe }
  if (gruppe) {
    meta.name = await gruppenName(chatId)
    meta.ueberschreiben = true
  } else {
    meta.kontakt = absenderNummer
    if (!ich && msg.pushName) { meta.name = msg.pushName; meta.ueberschreiben = true }
    else if (!vorhanden?.name) meta.name = absenderNummer || 'Unbekannt'
  }

  const chat = nachrichtHinzufuegen(chatId, meta, { id: key.id, t, von, text, ich })

  const treffer = pruefe(text)
  if (treffer) {
    chat.treffer = { zeit: Date.now(), kategorie: treffer }
    console.log(`Vorfilter: Auffälligkeit (${treffer}) in einem Chat, Prüfung folgt`)
    speichern()
  }
}

// ---------- Verbindung ----------

async function verbinden() {
  fs.mkdirSync(AUTH_DIR, { recursive: true })
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR)
  sock = makeWASocket({
    auth: state,
    logger,
    browser: Browsers.ubuntu('Chat-Wächter'),
    markOnlineOnConnect: false,      // Das Kind bekommt weiter normale Benachrichtigungen aufs Handy
    syncFullHistory: false,
    shouldSyncHistoryMessage: () => false,
    generateHighQualityLinkPreview: false
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      zustand.qr = qr
      setzeVerbindung('warte_auf_qr')
    }
    if (connection === 'open') {
      zustand.qr = null
      zustand.warVerbunden = true
      setzeVerbindung('verbunden')
      if (zustand.offlineGemeldet) {
        zustand.offlineGemeldet = false
        await benachrichtigen('✅ Chat-Wächter wieder verbunden', 'Die Verbindung zu WhatsApp steht wieder.')
      }
      console.log('Mit WhatsApp verbunden')
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode
      if (code === DisconnectReason.loggedOut) {
        console.log('Von WhatsApp abgemeldet, neue Kopplung nötig')
        fs.rmSync(AUTH_DIR, { recursive: true, force: true })
        setzeVerbindung('getrennt')
        zustand.warVerbunden = false
        if (zustand.manuell) {
          zustand.manuell = false
        } else {
          await benachrichtigen('🔴 Chat-Wächter abgemeldet',
            `Die Kopplung mit ${config.kind_name}s WhatsApp wurde beendet. Bitte im Chat-Wächter neu koppeln.`, 'dringend')
        }
        setTimeout(verbinden, 3000)
      } else {
        if (zustand.verbindung === 'verbunden') setzeVerbindung('getrennt')
        console.log(`Verbindung getrennt (Code ${code}), verbinde neu …`)
        setTimeout(verbinden, code === DisconnectReason.restartRequired ? 500 : 5000)
      }
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify' && type !== 'append') return
    for (const msg of messages) {
      try { await verarbeite(msg) } catch (e) { console.error('Nachricht:', e.message) }
    }
  })
}

function setzeVerbindung(neu) {
  if (zustand.verbindung !== neu) {
    zustand.verbindung = neu
    zustand.seit = Date.now()
  }
  sensorenAktualisieren()
}

function sensorenAktualisieren() {
  const heute = lokal().datum
  const heuteWarnungen = warnungen.filter(w => lokal(new Date(w.zeit)).datum === heute)
  const letzte = warnungen[0]
  zustandSetzen('sensor.chat_waechter_verbindung', zustand.verbindung, {
    friendly_name: 'Chat-Wächter Verbindung',
    icon: zustand.verbindung === 'verbunden' ? 'mdi:shield-check' : 'mdi:shield-alert',
    seit: new Date(zustand.seit).toISOString(),
    puls: new Date().toISOString() // Lebenszeichen für die Überwachung in Home Assistant
  })
  zustandSetzen('sensor.chat_waechter_warnungen_heute', heuteWarnungen.length, {
    friendly_name: 'Chat-Wächter Warnungen heute',
    icon: 'mdi:alert-decagram',
    unit_of_measurement: 'Warnungen',
    letzte_warnung: letzte ? `${letzte.risiko}: ${letzte.kategorie} (${letzte.chat})` : 'keine',
    letzte_zeit: letzte ? new Date(letzte.zeit).toISOString() : null,
    letzte_zusammenfassung: letzte?.zusammenfassung || '',
    letzter_tipp: letzte?.tipp || ''
  })
}

// ---------- Zeitsteuerung ----------

const SOFORT_WARTEZEIT = 2 * 60_000   // erst etwas Zusammenhang sammeln
const SOFORT_ABSTAND = 30 * 60_000    // pro Chat höchstens alle 30 Minuten

async function minutenTakt() {
  // Sofortanalysen nach Vorfilter-Treffern
  for (const [chatId, chat] of Object.entries(puffer.chats)) {
    const tr = chat.treffer
    if (!tr) continue
    if (Date.now() - tr.zeit < SOFORT_WARTEZEIT) continue
    if (chat.letzteSofortanalyse && Date.now() - chat.letzteSofortanalyse < SOFORT_ABSTAND) continue
    delete chat.treffer
    chat.letzteSofortanalyse = Date.now()
    speichern()
    try { await sofortAnalyse(chatId) } catch (e) { console.error('Sofortanalyse:', e.message) }
  }

  // Tägliche Analyse
  const jetzt = lokal()
  if (jetzt.uhrzeit >= config.taegliche_analyse && status.letzteTagesanalyse !== jetzt.datum) {
    try { await tagesanalyseStarten() } catch (e) { console.error('Tagesanalyse:', e.message) }
  }

  // Keine Verbindung seit über 30 Minuten
  if (zustand.warVerbunden && zustand.verbindung !== 'verbunden' && !zustand.offlineGemeldet && Date.now() - zustand.seit > 30 * 60_000) {
    zustand.offlineGemeldet = true
    await benachrichtigen('🔴 Chat-Wächter ohne Verbindung',
      `Seit über 30 Minuten keine Verbindung zu ${config.kind_name}s WhatsApp. Ist das Handy länger offline oder wurde die Kopplung entfernt?`, 'dringend')
  }
}

// ---------- Start ----------

process.on('unhandledRejection', e => console.error('Unbehandelter Fehler:', e?.message || e))
console.log('Chat-Wächter startet')
if (!config.anthropic_api_key) console.log('Achtung: Kein Claude-API-Schlüssel eingetragen')

webServer(zustand, {
  jetztPruefen: async () => {
    status.letzteTagesanalyseZeit = 0
    delete status.letzteTagesanalyse
    await tagesanalyseStarten()
  },
  testNachricht: () => benachrichtigen('🛡️ Chat-Wächter Test', 'Benachrichtigungen funktionieren.'),
  neuKoppeln: async () => {
    zustand.manuell = true
    try {
      await sock.logout() // löst 'abgemeldet' aus, danach erscheint ein neuer QR-Code
    } catch {
      // War gar nicht verbunden: Anmeldedaten löschen und neu starten
      zustand.manuell = false
      fs.rmSync(AUTH_DIR, { recursive: true, force: true })
      try { sock.end(undefined) } catch {}
    }
  }
})

await verbinden()
setInterval(() => minutenTakt().catch(e => console.error(e.message)), 60_000)
setInterval(() => tagesanalysePruefen().catch(e => console.error('Batch:', e.message)), 3 * 60_000)
setInterval(() => { const n = aufraeumen(); if (n) console.log(`${n} alte Nachrichten gelöscht`) }, 30 * 60_000)
setInterval(sensorenAktualisieren, 5 * 60_000)
aufraeumen()
sensorenAktualisieren()
