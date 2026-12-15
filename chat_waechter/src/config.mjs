import fs from 'node:fs'
import path from 'node:path'

export const DATA_DIR = process.env.DATA_DIR || '/data'
export const TIMEZONE = process.env.TZ || 'Europe/Berlin'

export const ANBIETER = {
  claude: { name: 'Claude (Anthropic)', modell: 'claude-haiku-5-5', batch: true },
  chatgpt: { name: 'ChatGPT (OpenAI)', modell: 'gpt-5-mini', url: 'https://api.openai.com/v1' },
  gemini: { name: 'Gemini (Google)', modell: 'gemini-flash-latest', url: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  eigener_server: { name: 'Eigener Server', modell: 'llama3.1:8b', url: 'http://homeassistant.local:11434/v1' }
}

const defaults = {
  ki_anbieter: 'claude',
  api_schluessel: '',
  modell: '',
  server_adresse: '',
  kinder: [{ name: 'Kind' }],
  empfaenger: ['notify.mobile_app_dein_iphone'],
  mindest_risiko: 'mittel',
  taegliche_analyse: '20:00',
  speicherdauer_stunden: 24,
  eigene_stichwoerter: [],
  neue_kontakte_melden: false,
  nachtaktivitaet_melden: false,
  nachtruhe_beginn: '22:00',
  nachtruhe_ende: '06:00',
  nacht_schwelle: 15,
  bilder_pruefen: false,
  beweissicherung: false,
  beweise_aufbewahren_tage: 30
}

export function kindId(name) {
  return String(name).toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'kind'
}

function load() {
  let raw = {}
  try { raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'options.json'), 'utf8')) } catch {}
  const c = { ...defaults, ...raw }

  // Übernahme aus Version 1.x
  if (!c.api_schluessel && raw.anthropic_api_key) c.api_schluessel = raw.anthropic_api_key
  const istStandard = (wert, standard) => JSON.stringify(wert || null) === JSON.stringify(standard) || !wert || !wert.length
  if (raw.benachrichtigung && istStandard(raw.empfaenger, defaults.empfaenger)) c.empfaenger = [raw.benachrichtigung]
  if (raw.kind_name && istStandard(raw.kinder, defaults.kinder)) c.kinder = [{ name: raw.kind_name }]

  const anbieter = ANBIETER[c.ki_anbieter] ? c.ki_anbieter : 'claude'
  c.ki_anbieter = anbieter
  c.modell = (c.modell || '').trim() || ANBIETER[anbieter].modell
  c.server_adresse = (c.server_adresse || '').trim().replace(/\/+$/, '')

  c.empfaenger = (c.empfaenger || []).map(s => String(s).trim()).filter(s => /^notify\.[a-z0-9_]+$/.test(s))
  c.eigene_stichwoerter = (c.eigene_stichwoerter || []).filter(Boolean)

  const gesehen = new Set()
  c.kinder = (c.kinder || []).map(k => ({ name: String(k.name || k).trim() })).filter(k => k.name)
    .map(k => {
      let id = kindId(k.name)
      while (gesehen.has(id)) id += '_2'
      gesehen.add(id)
      return { ...k, id }
    })
  if (!c.kinder.length) c.kinder = [{ name: 'Kind', id: 'kind' }]
  return c
}

export const config = load()

export function kiUrl() {
  if (config.ki_anbieter === 'eigener_server') return config.server_adresse || ANBIETER.eigener_server.url
  return ANBIETER[config.ki_anbieter].url
}

export const kiBereit = () => !!config.api_schluessel || config.ki_anbieter === 'eigener_server'

export const RISIKO_STUFE = { keins: 0, niedrig: 1, mittel: 2, hoch: 3 }

// Uhrzeit und Datum in der lokalen Zeitzone
export function lokal(date = new Date()) {
  const teile = new Intl.DateTimeFormat('de-DE', {
    timeZone: TIMEZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(date)
  const get = t => teile.find(p => p.type === t)?.value
  const stunde = get('hour') === '24' ? '00' : get('hour')
  return {
    datum: `${get('year')}-${get('month')}-${get('day')}`,
    uhrzeit: `${stunde}:${get('minute')}`,
    minuten: Number(stunde) * 60 + Number(get('minute')),
    anzeige: `${get('day')}.${get('month')}. ${stunde}:${get('minute')}`
  }
}

export const minutenVon = hhmm => {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}
