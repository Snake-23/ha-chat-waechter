import { config } from './config.mjs'

const TOKEN = process.env.SUPERVISOR_TOKEN
const BASIS = 'http://supervisor/core/api'
// Der Containername ist der Add-on-Slug mit Bindestrichen, z. B. a1b2c3d4-chat-waechter
const SLUG = (process.env.HOSTNAME || 'local-chat-waechter').replace(/-/g, '_')
const INGRESS_PFAD = `/hassio/ingress/${SLUG}`

async function api(pfad, body) {
  if (!TOKEN) {
    console.log('[HA-Test]', pfad, JSON.stringify(body))
    return
  }
  const res = await fetch(BASIS + pfad, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!res.ok) throw new Error(`Home Assistant ${pfad}: ${res.status} ${await res.text()}`)
}

// Push-Nachricht über die Home-Assistant-App
// stufe: 'kritisch' klingelt auch bei Stummschaltung, 'dringend' kommt sofort, sonst normal
export async function benachrichtigen(titel, text, stufe = 'normal', extra = {}) {
  const push = { 'interruption-level': stufe === 'kritisch' ? 'critical' : stufe === 'dringend' ? 'time-sensitive' : 'active' }
  if (stufe === 'kritisch') push.sound = { name: 'default', critical: 1, volume: 1.0 }
  if (!config.empfaenger.length) console.log('Kein Empfänger eingetragen, Nachricht nicht verschickt:', titel)
  for (const empfaenger of config.empfaenger) {
    const [domain, dienst] = empfaenger.split('.')
    try {
      await api(`/services/${domain}/${dienst}`, {
        title: titel,
        message: text,
        data: { push, group: extra.gruppe || 'chat-waechter', url: INGRESS_PFAD, ...(stufe === 'kritisch' ? { ttl: 0, priority: 'high', channel: 'alarm_stream' } : {}) }
      })
    } catch (e) {
      console.error(`Benachrichtigung an ${empfaenger} fehlgeschlagen:`, e.message)
    }
  }
}

export async function zustandSetzen(entity, zustand, attribute = {}) {
  try {
    await api(`/states/${entity}`, { state: String(zustand), attributes: attribute })
  } catch (e) {
    console.error('Zustand setzen fehlgeschlagen:', e.message)
  }
}

export async function ereignis(name, daten) {
  try { await api(`/events/${name}`, daten) } catch (e) { console.error('Ereignis fehlgeschlagen:', e.message) }
}
