import { config, lokal, minutenVon, ANBIETER, kiBereit } from './config.mjs'
import { puffer, status, warnungen, aufraeumen, speichern } from './store.mjs'
import { sofortAnalyse, tagesanalyseStarten, tagesanalysePruefen, warnen } from './analyse.mjs'
import { benachrichtigen, zustandSetzen } from './ha.mjs'
import { webServer } from './web.mjs'
import { Konto } from './whatsapp.mjs'
import { testen } from './ki.mjs'
import { vorladen } from './bilder.mjs'

process.on('unhandledRejection', e => console.error('Unbehandelter Fehler:', e?.message || e))

const SOFORT_WARTEZEIT = 2 * 60_000   // erst etwas Zusammenhang sammeln
const SOFORT_ABSTAND = 30 * 60_000    // pro Chat höchstens alle 30 Minuten

const hooks = {
  zustandGeaendert: () => sensorenAktualisieren(),
  bildWarnung: (schluessel, ich) => {
    const chat = puffer.chats[schluessel]
    const name = config.kinder.find(k => k.id === chat?.kind)?.name || 'Das Kind'
    return warnen(schluessel, {
      risiko: 'hoch',
      kategorie: 'Sexuelles Bild',
      zusammenfassung: `${ich ? `${name} hat` : 'Im Chat wurde'} ein Bild ${ich ? 'verschickt' : 'empfangen'}, das die Bilderkennung als sexuell explizit einstuft. Das Bild wurde weder gespeichert noch weitergegeben.`,
      tipp: 'Ruhig und ohne Vorwürfe ansprechen. Das Bild nicht abfotografieren oder weiterleiten. Bei Druck, Erpressung oder Fremden nicht zahlen und Polizei oder Beratung einschalten (Nummer gegen Kummer: 116 111).'
    }, 'bild')
  }
}

const konten = config.kinder.map(k => new Konto(k, hooks))

// ---------- Sensoren für Home Assistant ----------

function sensorenAktualisieren() {
  const heute = lokal().datum
  const puls = new Date().toISOString()
  for (const konto of konten) {
    const z = konto.zustand
    zustandSetzen(`sensor.chat_waechter_${konto.kind.id}_verbindung`, z.verbindung, {
      friendly_name: `Chat-Wächter ${konto.kind.name}`,
      icon: z.verbindung === 'verbunden' ? 'mdi:shield-check' : 'mdi:shield-alert',
      seit: new Date(z.seit).toISOString(),
      puls
    })
  }
  const alle = konten.every(k => k.zustand.verbindung === 'verbunden')
  zustandSetzen('sensor.chat_waechter_verbindung', alle ? 'verbunden' : 'getrennt', {
    friendly_name: 'Chat-Wächter Verbindung',
    icon: alle ? 'mdi:shield-check' : 'mdi:shield-alert',
    kinder: Object.fromEntries(konten.map(k => [k.kind.name, k.zustand.verbindung])),
    ki: ANBIETER[config.ki_anbieter].name,
    puls // Lebenszeichen für die Überwachung in Home Assistant
  })
  const heuteWarnungen = warnungen.filter(w => lokal(new Date(w.zeit)).datum === heute)
  const letzte = warnungen[0]
  zustandSetzen('sensor.chat_waechter_warnungen_heute', heuteWarnungen.length, {
    friendly_name: 'Chat-Wächter Warnungen heute',
    icon: 'mdi:alert-decagram',
    unit_of_measurement: 'Warnungen',
    letzte_warnung: letzte ? `${letzte.risiko}: ${letzte.kategorie} (${letzte.kindName || ''}, ${letzte.chat})` : 'keine',
    letzte_zeit: letzte ? new Date(letzte.zeit).toISOString() : null,
    letzte_zusammenfassung: letzte?.zusammenfassung || '',
    letzter_tipp: letzte?.tipp || ''
  })
}

// ---------- Nachtaktivität ----------

async function nachtPruefen() {
  if (!config.nachtaktivitaet_melden) return
  const jetzt = lokal()
  const beginn = minutenVon(config.nachtruhe_beginn)
  const laenge = ((minutenVon(config.nachtruhe_ende) - beginn + 1440) % 1440) || 1440
  const vergangen = (jetzt.minuten - beginn + 1440) % 1440
  if (vergangen >= laenge) return

  const start = Date.now() - vergangen * 60_000
  const nacht = lokal(new Date(start)).datum
  status.nachtGemeldet ||= {}
  for (const kind of config.kinder) {
    if (status.nachtGemeldet[kind.id] === nacht) continue
    let anzahl = 0
    let chats = 0
    for (const chat of Object.values(puffer.chats)) {
      if (chat.kind !== kind.id) continue
      const n = chat.nachrichten.filter(m => m.ich && m.t >= start).length
      if (n) { anzahl += n; chats++ }
    }
    if (anzahl >= config.nacht_schwelle) {
      status.nachtGemeldet[kind.id] = nacht
      speichern()
      await benachrichtigen(`🌙 ${kind.name} ist noch wach`,
        `${anzahl} Nachrichten seit ${config.nachtruhe_beginn} Uhr, in ${chats} ${chats === 1 ? 'Chat' : 'Chats'}.`, 'normal', { gruppe: 'chat-waechter-nacht' })
    }
  }
}

// ---------- Minutentakt ----------

async function minutenTakt() {
  for (const [schluessel, chat] of Object.entries(puffer.chats)) {
    const tr = chat.treffer
    if (!tr) continue
    if (Date.now() - tr.zeit < SOFORT_WARTEZEIT) continue
    if (chat.letzteSofortanalyse && Date.now() - chat.letzteSofortanalyse < SOFORT_ABSTAND) continue
    delete chat.treffer
    chat.letzteSofortanalyse = Date.now()
    speichern()
    try { await sofortAnalyse(schluessel) } catch (e) { console.error('Sofortanalyse:', e.message) }
  }

  const jetzt = lokal()
  if (jetzt.uhrzeit >= config.taegliche_analyse && status.letzteTagesanalyse !== jetzt.datum) {
    try { await tagesanalyseStarten() } catch (e) { console.error('Tagesanalyse:', e.message) }
  }

  try { await nachtPruefen() } catch (e) { console.error('Nachtaktivität:', e.message) }

  for (const konto of konten) {
    const z = konto.zustand
    if (z.warVerbunden && z.verbindung !== 'verbunden' && !z.offlineGemeldet && Date.now() - z.seit > 30 * 60_000) {
      z.offlineGemeldet = true
      await benachrichtigen(`🔴 Chat-Wächter: ${konto.kind.name} ohne Verbindung`,
        `Seit über 30 Minuten keine Verbindung zu WhatsApp. Ist das Handy länger offline oder wurde die Kopplung entfernt?`, 'dringend')
    }
  }
}

// ---------- Start ----------

console.log(`Chat-Wächter startet: ${config.kinder.map(k => k.name).join(', ')} · KI: ${ANBIETER[config.ki_anbieter].name} (${config.modell})`)
if (!kiBereit()) console.log('Achtung: Kein API-Schlüssel eingetragen')
if (!config.empfaenger.length) console.log('Achtung: Kein gültiger Empfänger eingetragen (Format: notify.mobile_app_...)')

webServer(konten, {
  jetztPruefen: async () => {
    status.letzteTagesanalyseZeit = 0
    delete status.letzteTagesanalyse
    await tagesanalyseStarten()
  },
  testNachricht: () => benachrichtigen('🛡️ Chat-Wächter Test', 'Benachrichtigungen funktionieren.'),
  kiTesten: () => testen(),
  neuKoppeln: id => konten.find(k => k.kind.id === id)?.neuKoppeln()
})

if (config.bilder_pruefen) vorladen()
for (const konto of konten) await konto.verbinden()
setInterval(() => minutenTakt().catch(e => console.error(e.message)), 60_000)
setInterval(() => tagesanalysePruefen().catch(e => console.error('Batch:', e.message)), 3 * 60_000)
setInterval(() => { const n = aufraeumen(); if (n) console.log(`${n} alte Nachrichten gelöscht`) }, 30 * 60_000)
setInterval(sensorenAktualisieren, 5 * 60_000)
aufraeumen()
sensorenAktualisieren()
