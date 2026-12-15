import { config, kiUrl, ANBIETER } from './config.mjs'

// Einheitliche Schnittstelle für alle KI-Anbieter.
// Claude spricht die Anthropic-API, alle anderen die OpenAI-kompatible Chat-API.

const ANTHROPIC = 'https://api.anthropic.com/v1'

function anthropicHeader() {
  return {
    'x-api-key': config.api_schluessel,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json'
  }
}

function openaiHeader() {
  const h = { 'content-type': 'application/json' }
  if (config.api_schluessel) h.Authorization = `Bearer ${config.api_schluessel}`
  return h
}

export const kannBatch = () => !!ANBIETER[config.ki_anbieter].batch

export function anthropicAnfrage(system, text, maxTokens = 600) {
  return {
    model: config.modell,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: text }]
  }
}

function openaiAnfrage(system, text, maxTokens) {
  const body = {
    model: config.modell,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: text }
    ]
  }
  if (config.ki_anbieter === 'chatgpt') {
    body.max_completion_tokens = Math.max(maxTokens, 2000) // Denk-Token zählen mit
    body.reasoning_effort = 'low'
  } else if (config.ki_anbieter === 'gemini') {
    body.max_tokens = Math.max(maxTokens, 2000)
    body.reasoning_effort = 'low'
  } else {
    body.max_tokens = maxTokens
  }
  return body
}

async function fehlertext(res) {
  const t = await res.text()
  try {
    const j = JSON.parse(t)
    return j.error?.message || j.message || t.slice(0, 300)
  } catch {
    return t.slice(0, 300)
  }
}

// Eine Frage stellen, Antwort als Text
export async function frage(system, text, maxTokens = 600) {
  if (config.ki_anbieter === 'claude') {
    const res = await fetch(`${ANTHROPIC}/messages`, {
      method: 'POST', headers: anthropicHeader(), body: JSON.stringify(anthropicAnfrage(system, text, maxTokens))
    })
    if (!res.ok) throw new Error(`Claude ${res.status}: ${await fehlertext(res)}`)
    const j = await res.json()
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('')
  }
  const res = await fetch(`${kiUrl()}/chat/completions`, {
    method: 'POST', headers: openaiHeader(), body: JSON.stringify(openaiAnfrage(system, text, maxTokens)),
    signal: AbortSignal.timeout(180_000)
  })
  if (!res.ok) throw new Error(`${ANBIETER[config.ki_anbieter].name} ${res.status}: ${await fehlertext(res)}`)
  const j = await res.json()
  return j.choices?.[0]?.message?.content || ''
}

// ---------- Batch (nur Claude, halber Preis) ----------

export async function batchStarten(anfragen) {
  const res = await fetch(`${ANTHROPIC}/messages/batches`, {
    method: 'POST', headers: anthropicHeader(), body: JSON.stringify({ requests: anfragen })
  })
  if (!res.ok) throw new Error(`Batch ${res.status}: ${await fehlertext(res)}`)
  return (await res.json()).id
}

// Gibt null zurück, solange der Batch läuft, sonst [{custom_id, text}]
export async function batchErgebnis(id) {
  const res = await fetch(`${ANTHROPIC}/messages/batches/${id}`, { headers: anthropicHeader() })
  if (res.status === 404) return []
  if (!res.ok) throw new Error(`Batch-Status ${res.status}: ${await fehlertext(res)}`)
  const batch = await res.json()
  if (batch.processing_status !== 'ended') return null
  const erg = await fetch(batch.results_url, { headers: anthropicHeader() })
  if (!erg.ok) throw new Error(`Batch-Ergebnis ${erg.status}`)
  return (await erg.text()).split('\n').filter(Boolean).map(z => {
    try {
      const e = JSON.parse(z)
      if (e.result?.type !== 'succeeded') return { custom_id: e.custom_id, text: null }
      return { custom_id: e.custom_id, text: e.result.message.content.filter(b => b.type === 'text').map(b => b.text).join('') }
    } catch {
      return { custom_id: null, text: null }
    }
  })
}

// Verbindungstest für die Oberfläche
export async function testen() {
  const start = Date.now()
  const antwort = await frage('Antworte nur mit dem Wort OK.', 'Test', 50)
  return { ok: /ok/i.test(antwort), antwort: antwort.trim().slice(0, 80), dauer: Date.now() - start }
}
