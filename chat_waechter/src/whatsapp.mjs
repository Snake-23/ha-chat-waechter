import fs from 'node:fs'
import path from 'node:path'
import pino from 'pino'
import makeWASocket, {
  Browsers, DisconnectReason, useMultiFileAuthState, normalizeMessageContent, downloadMediaMessage,
  isJidGroup, isJidBroadcast, isJidStatusBroadcast, isJidNewsletter, isPnUser, jidDecode
} from 'baileys'
import { config, DATA_DIR } from './config.mjs'
import { puffer, nachrichtHinzufuegen, kontaktDaten, speichern, chatSchluessel } from './store.mjs'
import { pruefe } from './filter.mjs'
import { benachrichtigen } from './ha.mjs'
import { bildPruefen } from './bilder.mjs'

const logger = pino({ level: 'error' }) // keine Chatinhalte ins Protokoll
const LERNPHASE = 48 * 3600_000

function nummer(...jids) {
  for (const jid of jids) if (jid && isPnUser(jid)) return '+' + jidDecode(jid).user
  return ''
}

function textAus(msg) {
  const m = normalizeMessageContent(msg.message)
  if (!m) return null
  if (m.reactionMessage || m.protocolMessage) return null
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
  const umfrage = m.pollCreationMessage || m.pollCreationMessageV3
  if (umfrage) return `[Umfrage] ${umfrage.name || ''}`
  return null
}

export class Konto {
  constructor(kind, hooks) {
    this.kind = kind
    this.hooks = hooks
    this.authDir = path.join(DATA_DIR, 'kinder', kind.id, 'auth')
    this.zustand = { verbindung: 'verbinde', qr: null, seit: Date.now(), warVerbunden: false, offlineGemeldet: false, manuell: false }
    this.gruppenNamen = new Map()
    this.sock = null

    // Kopplung aus Version 1 übernehmen
    const alt = path.join(DATA_DIR, 'auth')
    if (kind.id === config.kinder[0].id && fs.existsSync(alt) && !fs.existsSync(this.authDir)) {
      fs.mkdirSync(path.dirname(this.authDir), { recursive: true })
      fs.renameSync(alt, this.authDir)
      console.log(`Bestehende Kopplung für ${kind.name} übernommen`)
    }
  }

  setze(verbindung) {
    if (this.zustand.verbindung !== verbindung) {
      this.zustand.verbindung = verbindung
      this.zustand.seit = Date.now()
    }
    this.hooks.zustandGeaendert()
  }

  bekannt(ids) {
    const k = kontaktDaten(this.kind.id)
    return ids.some(id => id && (k.bekannt[id] || k.adressbuch[id]))
  }

  imAdressbuch(ids) {
    const k = kontaktDaten(this.kind.id)
    return ids.some(id => id && k.adressbuch[id])
  }

  adressbuchName(ids) {
    const k = kontaktDaten(this.kind.id)
    for (const id of ids) if (id && k.adressbuch[id]) return k.adressbuch[id]
    return null
  }

  inLernphase() {
    return Date.now() < (kontaktDaten(this.kind.id).lernphaseBis || 0)
  }

  async gruppenName(jid) {
    if (this.gruppenNamen.has(jid)) return this.gruppenNamen.get(jid)
    try {
      const meta = await this.sock.groupMetadata(jid)
      this.gruppenNamen.set(jid, meta.subject)
      return meta.subject
    } catch {
      return null
    }
  }

  async verarbeite(msg) {
    const key = msg.key || {}
    const chatId = key.remoteJid
    if (!chatId || isJidBroadcast(chatId) || isJidStatusBroadcast(chatId) || isJidNewsletter(chatId)) return
    const text = textAus(msg)
    if (!text) return

    const t = Number(msg.messageTimestamp || 0) * 1000 || Date.now()
    if (t < Date.now() - config.speicherdauer_stunden * 3600_000) return

    const schluessel = chatSchluessel(this.kind.id, chatId)
    const vorhanden = puffer.chats[schluessel]
    if (vorhanden?.nachrichten.some(n => n.id === key.id)) return

    const gruppe = isJidGroup(chatId)
    const ich = !!key.fromMe
    const kontaktIds = gruppe ? [key.participant, key.participantAlt] : [chatId, key.remoteJidAlt]
    const absenderNummer = nummer(...kontaktIds)
    const buchName = this.adressbuchName(kontaktIds)
    const von = ich ? this.kind.name : (buchName || msg.pushName || absenderNummer || 'Unbekannt')

    const meta = { gruppe }
    if (gruppe) {
      meta.name = await this.gruppenName(chatId)
      meta.ueberschreiben = true
    } else {
      meta.kontakt = absenderNummer
      meta.imAdressbuch = this.imAdressbuch(kontaktIds)
      if (buchName) { meta.name = buchName; meta.ueberschreiben = true }
      else if (!ich && msg.pushName) { meta.name = msg.pushName; meta.ueberschreiben = !vorhanden?.name || vorhanden.name === absenderNummer }
      else if (!vorhanden?.name) meta.name = absenderNummer || 'Unbekannt'
    }

    // Neuer Kontakt: jemand Unbekanntes schreibt zum ersten Mal
    if (!gruppe) {
      const k = kontaktDaten(this.kind.id)
      const neu = !this.bekannt(kontaktIds)
      for (const id of kontaktIds) if (id) k.bekannt[id] = k.bekannt[id] || Date.now()
      if (neu && !ich && config.neue_kontakte_melden && !this.inLernphase() && Date.now() - t < 3600_000) {
        const wer = [msg.pushName, absenderNummer].filter(Boolean).join(', ') || 'Unbekannte Nummer'
        await benachrichtigen(`📇 Neuer Kontakt bei ${this.kind.name}`,
          `${wer} schreibt zum ersten Mal. Die Nummer steht nicht im Adressbuch.`, 'dringend', { gruppe: 'chat-waechter-kontakte' })
      }
      speichern()
    }

    const chat = nachrichtHinzufuegen(this.kind.id, chatId, meta, { id: key.id, t, von, text, ich })

    const treffer = pruefe(text)
    if (treffer) {
      chat.treffer = { zeit: Date.now(), kategorie: treffer }
      console.log(`Vorfilter (${this.kind.name}): Auffälligkeit (${treffer}), Prüfung folgt`)
      speichern()
    }

    // Lokale Bilderkennung
    const inhalt = normalizeMessageContent(msg.message)
    const bild = inhalt?.imageMessage
    if (config.bilder_pruefen && bild && !text.startsWith('[Einmal') && /jpe?g/i.test(bild.mimetype || 'image/jpeg')) {
      bildPruefen(
        () => downloadMediaMessage(msg, 'buffer', {}, { logger, reuploadRequest: this.sock.updateMediaMessage }),
        async ({ einstufung }) => {
          if (!einstufung) return
          const c = puffer.chats[schluessel]
          const n = c?.nachrichten.find(x => x.id === key.id)
          const label = einstufung === 'explizit' ? 'sexuell explizit' : 'freizügig'
          if (n) n.text = n.text.replace(/^\[Bild\]/, `[Bild, lokal als ${label} eingestuft]`)
          if (c) c.treffer = { zeit: 0, kategorie: 'bild' } // Chat sofort mitprüfen
          speichern()
          console.log(`Bilderkennung (${this.kind.name}): ${label}`)
          if (einstufung === 'explizit') await this.hooks.bildWarnung(schluessel, ich)
        }
      )
    }
  }

  async verbinden() {
    fs.mkdirSync(this.authDir, { recursive: true })
    const { state, saveCreds } = await useMultiFileAuthState(this.authDir)
    const sock = this.sock = makeWASocket({
      auth: state,
      logger,
      browser: Browsers.ubuntu('Chat-Wächter'),
      markOnlineOnConnect: false,      // das Kind bekommt weiter normale Benachrichtigungen aufs Handy
      syncFullHistory: false,
      shouldSyncHistoryMessage: () => false,
      generateHighQualityLinkPreview: false
    })

    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
      if (sock !== this.sock) return
      if (qr) {
        this.zustand.qr = qr
        this.setze('warte_auf_qr')
      }
      if (connection === 'open') {
        this.zustand.qr = null
        this.zustand.warVerbunden = true
        const k = kontaktDaten(this.kind.id)
        if (!k.lernphaseBis) { k.lernphaseBis = Date.now() + LERNPHASE; speichern() }
        this.setze('verbunden')
        if (this.zustand.offlineGemeldet) {
          this.zustand.offlineGemeldet = false
          await benachrichtigen(`✅ Chat-Wächter: ${this.kind.name} wieder verbunden`, 'Die Verbindung zu WhatsApp steht wieder.')
        }
        console.log(`${this.kind.name}: mit WhatsApp verbunden`)
      }
      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode
        if (code === DisconnectReason.loggedOut) {
          console.log(`${this.kind.name}: von WhatsApp abgemeldet, neue Kopplung nötig`)
          fs.rmSync(this.authDir, { recursive: true, force: true })
          this.zustand.warVerbunden = false
          this.setze('getrennt')
          if (this.zustand.manuell) this.zustand.manuell = false
          else await benachrichtigen(`🔴 Chat-Wächter: ${this.kind.name} abgemeldet`,
            `Die Kopplung mit WhatsApp wurde beendet. Bitte im Chat-Wächter neu koppeln.`, 'dringend')
          setTimeout(() => this.verbinden(), 3000)
        } else {
          if (this.zustand.verbindung === 'verbunden') this.setze('getrennt')
          console.log(`${this.kind.name}: Verbindung getrennt (Code ${code}), verbinde neu …`)
          setTimeout(() => this.verbinden(), code === DisconnectReason.restartRequired ? 500 : 5000)
        }
      }
    })

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify' && type !== 'append') return
      for (const msg of messages) {
        try { await this.verarbeite(msg) } catch (e) { console.error('Nachricht:', e.message) }
      }
    })

    // Adressbuch des Kindes (Namen, die es selbst gespeichert hat)
    const kontakteMerken = liste => {
      const k = kontaktDaten(this.kind.id)
      let geaendert = false
      for (const c of liste) {
        if (!c.name) continue
        for (const id of [c.id, c.lid, c.phoneNumber]) {
          if (id && k.adressbuch[id] !== c.name) { k.adressbuch[id] = c.name; geaendert = true }
        }
      }
      if (geaendert) speichern()
    }
    sock.ev.on('contacts.upsert', kontakteMerken)
    sock.ev.on('contacts.update', kontakteMerken)

    // Zu einer neuen Gruppe hinzugefügt
    sock.ev.on('groups.upsert', async gruppen => {
      for (const g of gruppen) {
        if (g.subject) this.gruppenNamen.set(g.id, g.subject)
        if (!config.neue_kontakte_melden || this.inLernphase()) continue
        const anzahl = g.participants?.length ? ` (${g.participants.length} Mitglieder)` : ''
        await benachrichtigen(`👥 ${this.kind.name} ist in einer neuen Gruppe`,
          `${this.kind.name} wurde zur Gruppe „${g.subject || 'ohne Namen'}“ hinzugefügt${anzahl}.`, 'normal', { gruppe: 'chat-waechter-kontakte' })
      }
    })
  }

  async neuKoppeln() {
    this.zustand.manuell = true
    try {
      await this.sock.logout()
    } catch {
      this.zustand.manuell = false
      fs.rmSync(this.authDir, { recursive: true, force: true })
      try { this.sock.end(undefined) } catch {}
    }
  }
}
