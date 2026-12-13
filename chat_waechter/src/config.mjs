import fs from 'node:fs'
import path from 'node:path'

export const DATA_DIR = process.env.DATA_DIR || '/data'
export const TIMEZONE = process.env.TZ || 'Europe/Berlin'

const defaults = {
  anthropic_api_key: '',
  benachrichtigung: 'notify.mobile_app_dein_iphone',
  kind_name: 'Kind',
  modell: 'claude-haiku-5-5',
  taegliche_analyse: '20:00',
  mindest_risiko: 'mittel',
  speicherdauer_stunden: 24,
  eigene_stichwoerter: []
}

function load() {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'options.json'), 'utf8'))
    return { ...defaults, ...raw }
  } catch {
    return { ...defaults }
  }
}

export const config = load()
config.eigene_stichwoerter = (config.eigene_stichwoerter || []).filter(Boolean)

export const RISIKO_STUFE = { keins: 0, niedrig: 1, mittel: 2, hoch: 3 }

// Uhrzeit und Datum in der lokalen Zeitzone
export function lokal(date = new Date()) {
  const teile = new Intl.DateTimeFormat('de-DE', {
    timeZone: TIMEZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(date)
  const get = t => teile.find(p => p.type === t)?.value
  return {
    datum: `${get('year')}-${get('month')}-${get('day')}`,
    uhrzeit: `${get('hour')}:${get('minute')}`,
    anzeige: `${get('day')}.${get('month')}. ${get('hour')}:${get('minute')}`
  }
}
