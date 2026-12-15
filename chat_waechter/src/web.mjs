import http from 'node:http'
import QRCode from 'qrcode'
import { lokal, config, ANBIETER, kiBereit } from './config.mjs'
import { puffer, warnungen, status, beweisLesen } from './store.mjs'

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const FARBE = { hoch: '#F87171', mittel: '#FBBF24', niedrig: '#60A5FA' }
const RISIKO_TEXT = { hoch: 'Hohes Risiko', mittel: 'Mittleres Risiko', niedrig: 'Niedriges Risiko' }
const QUELLE = { sofort: 'Sofortprüfung', 'täglich': 'Tagesanalyse', bild: 'Bilderkennung' }
const STATUS = {
  verbunden: ['Verbunden', 'gut'],
  warte_auf_qr: ['Wartet auf Kopplung', 'warn'],
  verbinde: ['Verbinde …', 'warn'],
  getrennt: ['Getrennt', 'schlecht']
}

const SCHILD = `<svg viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6EE7B7"/><stop offset="1" stop-color="#22D3EE"/></linearGradient></defs><path d="M64 8 L110 25 V58 C110 90 90 111 64 121 C38 111 18 90 18 58 V25 Z" fill="url(#g)"/><path d="M42 44 h44 a10 10 0 0 1 10 10 v20 a10 10 0 0 1 -10 10 h-22 l-12 10 v-10 h-10 a10 10 0 0 1 -10 -10 v-20 a10 10 0 0 1 10 -10z" fill="#0B1324"/><circle cx="52" cy="64" r="4.5" fill="#6EE7B7"/><circle cx="64" cy="64" r="4.5" fill="#4ADEC8"/><circle cx="76" cy="64" r="4.5" fill="#22D3EE"/></svg>`

const CSS = `
:root{--bg:#0B1324;--karte:#121C30;--rand:#1E2A44;--text:#E6EDF7;--leise:#8FA0BC;--mint:#6EE7B7;--cyan:#22D3EE}
*{box-sizing:border-box}
body{font-family:Inter,-apple-system,system-ui,sans-serif;background:var(--bg);color:var(--text);padding:20px 16px 40px;max-width:760px;margin:0 auto}
header{display:flex;align-items:center;gap:12px;margin-bottom:18px}
header svg{width:44px;height:44px;flex:none}
h1{font-size:22px;margin:0;letter-spacing:-.01em}
.unter{font-size:13px;color:var(--leise);margin-top:2px}
.status{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--leise)}
.punkt{width:8px;height:8px;border-radius:50%;flex:none}
.gut .punkt{background:#34D399;box-shadow:0 0 0 4px rgba(52,211,153,.15)}
.warn .punkt{background:#FBBF24;box-shadow:0 0 0 4px rgba(251,191,36,.15);animation:puls 1.6s infinite}
.schlecht .punkt{background:#F87171;box-shadow:0 0 0 4px rgba(248,113,113,.15)}
@keyframes puls{50%{opacity:.4}}
.kacheln{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 14px}
.kachel,.box,.karte,.kind{background:var(--karte);border:1px solid var(--rand);border-radius:14px}
.kachel{padding:12px 14px}.kachel b{display:block;font-size:22px;font-variant-numeric:tabular-nums}.kachel span{font-size:12px;color:var(--leise)}
.kinder{display:grid;gap:10px;margin:0 0 14px}
.kind{padding:14px 16px}
.kind .kopf{display:flex;justify-content:space-between;align-items:center;gap:8px}
.kind b{font-size:16px}
.qr{text-align:center;margin-top:10px}.qr img{background:#fff;border-radius:12px;padding:10px;width:250px;max-width:100%;margin-top:10px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
.chip{font-size:12.5px;padding:5px 10px;border-radius:99px;border:1px solid var(--rand);color:var(--leise)}
.chip.an{color:#0B1324;background:linear-gradient(135deg,var(--mint),var(--cyan));border:0;font-weight:600}
.info{font-size:13px;color:var(--leise);line-height:1.5;margin:0 0 14px}
.knoepfe{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px}
form{display:inline;margin:0}
button,.knopf{font:inherit;font-size:14px;font-weight:600;border-radius:10px;padding:10px 14px;cursor:pointer;border:1px solid var(--rand);background:var(--karte);color:var(--text);text-decoration:none;display:inline-block}
button.haupt{border:0;color:#06202A;background:linear-gradient(135deg,var(--mint),var(--cyan))}
button.klein{font-size:12.5px;padding:6px 10px}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--leise);margin:0 0 10px}
.karte{position:relative;padding:14px 16px 14px 20px;margin:0 0 10px;overflow:hidden;animation:rein .35s ease both}
.karte:before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--farbe)}
@keyframes rein{from{opacity:0;transform:translateY(6px)}}
.karte .kopf{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.pille{font-size:12px;font-weight:700;color:var(--farbe);background:color-mix(in srgb,var(--farbe) 16%,transparent);padding:3px 9px;border-radius:99px}
.zeit,.chat{font-size:12.5px;color:var(--leise)}
h3{margin:10px 0 2px;font-size:17px}
p{margin:8px 0 0;line-height:1.45;font-size:14.5px}
.tipp{color:#C7D2E4;background:rgba(110,231,183,.06);border:1px solid rgba(110,231,183,.14);border-radius:10px;padding:8px 10px}
.beweis{display:inline-block;margin-top:10px;font-size:13px;color:var(--cyan)}
.leer{color:var(--leise);text-align:center;padding:28px;border:1px dashed var(--rand);border-radius:16px}
.meldung{padding:10px 14px;border-radius:12px;margin:0 0 14px;font-size:14px}
.meldung.ok{background:rgba(52,211,153,.1);border:1px solid rgba(52,211,153,.3)}
.meldung.fehler{background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.3)}
details{background:var(--karte);border:1px solid var(--rand);border-radius:14px;padding:12px 16px;margin:0 0 18px}
summary{cursor:pointer;font-weight:600}
.stufen{display:grid;gap:8px;margin-top:10px;font-size:13.5px;line-height:1.4}
.stufen div{display:grid;grid-template-columns:90px 1fr;gap:8px}
.verlauf{font-size:14px;line-height:1.5}
.verlauf div{padding:6px 0;border-bottom:1px solid var(--rand)}
.verlauf span{color:var(--leise);font-size:12.5px;margin-right:6px}
`

function seite(titel, inhalt, aktualisieren = false) {
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${aktualisieren ? '<meta http-equiv="refresh" content="10">' : ''}
<title>${esc(titel)}</title><style>${CSS}</style></head><body>${inhalt}</body></html>`
}

let kiTest = null

export function webServer(konten, aktionen) {
  const server = http.createServer(async (req, res) => {
    const [pfad, query = ''] = req.url.split('?')
    const params = new URLSearchParams(query)
    const zurueck = () => res.writeHead(303, { Location: pfad.split('/').length > 2 ? '../' : './' }).end()
    try {
      if (pfad === '/health') return res.writeHead(200).end('ok')

      if (req.method === 'POST') {
        if (pfad === '/jetzt') await aktionen.jetztPruefen()
        else if (pfad === '/test') await aktionen.testNachricht()
        else if (pfad === '/neu-koppeln') await aktionen.neuKoppeln(params.get('kind'))
        else if (pfad === '/ki-test') {
          try {
            const r = await aktionen.kiTesten()
            kiTest = { ok: r.ok, text: r.ok ? `${ANBIETER[config.ki_anbieter].name} antwortet (${(r.dauer / 1000).toFixed(1)} s).` : `Unerwartete Antwort: ${r.antwort}` }
          } catch (e) {
            kiTest = { ok: false, text: e.message }
          }
        }
        return zurueck()
      }

      // Gesicherter Chatauszug
      const beweisTreffer = pfad.match(/^\/beweis\/([0-9]+_[0-9a-f]{8})(\.txt)?$/)
      if (beweisTreffer) {
        const b = beweisLesen(beweisTreffer[1])
        if (!b) return res.writeHead(404).end('Nicht gefunden')
        const zeilen = b.nachrichten.map(n => `[${lokal(new Date(n.t)).anzeige}] ${n.von}: ${n.text}`)
        if (beweisTreffer[2]) {
          const kopf = `Chat-Wächter · gesicherter Chatauszug\nGesichert: ${lokal(new Date(b.gespeichert)).anzeige}\nChat: ${b.chat.name}${b.chat.kontakt ? ' (' + b.chat.kontakt + ')' : ''}\nWarnung: ${b.warnung.risiko} · ${b.warnung.kategorie}\n${b.warnung.zusammenfassung}\n\n`
          res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': `attachment; filename="chatauszug_${b.id}.txt"` })
          return res.end(kopf + zeilen.join('\n'))
        }
        const html = `<a class="knopf" href="../">← Zurück</a>
<h1 style="margin:18px 0 4px">Gesicherter Chatauszug</h1>
<div class="unter">${esc(b.chat.name)}${b.chat.kontakt ? ' · ' + esc(b.chat.kontakt) : ''} · gesichert ${esc(lokal(new Date(b.gespeichert)).anzeige)} · wird nach ${config.beweise_aufbewahren_tage} Tagen gelöscht</div>
<p class="tipp" style="margin:14px 0"><b>${esc(RISIKO_TEXT[b.warnung.risiko] || b.warnung.risiko)} · ${esc(b.warnung.kategorie)}:</b> ${esc(b.warnung.zusammenfassung)}</p>
<p><a class="knopf" href="${esc(b.id)}.txt">Als Textdatei herunterladen</a></p>
<div class="verlauf" style="margin-top:16px">${b.nachrichten.map(n => `<div><span>${esc(lokal(new Date(n.t)).anzeige)}</span><b>${esc(n.von)}:</b> ${esc(n.text)}</div>`).join('')}</div>`
        return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(seite('Chatauszug', html))
      }

      if (pfad !== '/' && pfad !== '') return res.writeHead(404).end('Nicht gefunden')

      const chats = Object.values(puffer.chats)
      const anzahlNachrichten = chats.reduce((s, c) => s + c.nachrichten.length, 0)
      const heute = lokal().datum
      const heuteAnzahl = warnungen.filter(w => lokal(new Date(w.zeit)).datum === heute).length
      const mehrere = konten.length > 1

      const kinderHtml = (await Promise.all(konten.map(async k => {
        const z = k.zustand
        const [text, klasse] = STATUS[z.verbindung] || [z.verbindung, 'warn']
        const qr = z.qr ? await QRCode.toDataURL(z.qr, { margin: 1, width: 300 }) : null
        const anzahl = chats.filter(c => c.kind === k.kind.id).length
        return `<div class="kind">
  <div class="kopf"><div><b>${esc(k.kind.name)}</b><br><span class="status ${klasse}"><span class="punkt"></span>${esc(text)}</span></div>
  <div style="text-align:right"><span class="zeit">${anzahl} ${anzahl === 1 ? 'Chat' : 'Chats'}</span><br>
  <form method="post" action="neu-koppeln?kind=${esc(k.kind.id)}" onsubmit="return confirm('Kopplung von ${esc(k.kind.name)} trennen und neu koppeln?')"><button class="klein">Neu koppeln</button></form></div></div>
  ${qr ? `<div class="qr"><span class="info">Auf dem Handy von ${esc(k.kind.name)}: WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen, dann diesen Code scannen.</span><br><img src="${qr}" alt="QR-Code für ${esc(k.kind.name)}"></div>` : ''}
</div>`
      }))).join('')

      const chip = (an, text) => `<span class="chip${an ? ' an' : ''}">${an ? '✓' : '○'} ${esc(text)}</span>`
      const extras = [
        chip(config.neue_kontakte_melden, 'Neue Kontakte'),
        chip(config.nachtaktivitaet_melden, 'Nachtaktivität'),
        chip(config.bilder_pruefen, 'Bilderkennung'),
        chip(config.beweissicherung, 'Beweissicherung'),
        chip(config.empfaenger.length > 1, `${config.empfaenger.length} ${config.empfaenger.length === 1 ? 'Empfänger' : 'Empfänger'}`)
      ].join('')

      const liste = warnungen.slice(0, 50).map((w, i) => `
        <article class="karte" style="--farbe:${FARBE[w.risiko] || '#888'};animation-delay:${Math.min(i, 8) * 40}ms">
          <div class="kopf">
            <span class="pille">${esc(RISIKO_TEXT[w.risiko] || w.risiko)}</span>
            <span class="zeit">${esc(lokal(new Date(w.zeit)).anzeige)} · ${esc(QUELLE[w.quelle] || w.quelle)}</span>
          </div>
          <h3>${esc(w.kategorie)}</h3>
          <div class="chat">${mehrere && w.kindName ? `🧒 ${esc(w.kindName)} · ` : ''}${w.gruppe ? '👥' : '👤'} ${esc(w.chat)}${w.kontakt && !w.gruppe ? ' · ' + esc(w.kontakt) : ''}</div>
          <p>${esc(w.zusammenfassung)}</p>
          <p class="tipp"><b>Tipp:</b> ${esc(w.tipp)}</p>
          ${w.beweisId ? `<a class="beweis" href="beweis/${esc(w.beweisId)}">📎 Gesicherten Chatauszug ansehen</a>` : ''}
        </article>`).join('') || '<div class="leer">✨ Noch keine Warnungen. Das ist gut so.</div>'

      const kiMeldung = kiTest ? `<div class="meldung ${kiTest.ok ? 'ok' : 'fehler'}">${kiTest.ok ? '✅' : '❌'} ${esc(kiTest.text)}</div>` : ''
      kiTest = null
      const wartet = konten.some(k => k.zustand.verbindung !== 'verbunden')

      const html = `
<header>${SCHILD}<div><h1>Chat-Wächter</h1><div class="unter">KI: ${esc(ANBIETER[config.ki_anbieter].name)} · ${esc(config.modell)}</div></div></header>
${kiMeldung}
${kiBereit() ? '' : '<div class="meldung fehler">❌ Kein API-Schlüssel eingetragen. Bitte in der Konfiguration ergänzen.</div>'}
${config.empfaenger.length ? '' : '<div class="meldung fehler">❌ Kein gültiger Empfänger eingetragen (Format: notify.mobile_app_…).</div>'}
<div class="kinder">${kinderHtml}</div>
<div class="kacheln">
  <div class="kachel"><b>${chats.length}</b><span>Chats im Puffer</span></div>
  <div class="kachel"><b>${anzahlNachrichten}</b><span>Nachrichten</span></div>
  <div class="kachel"><b>${heuteAnzahl}</b><span>Warnungen heute</span></div>
</div>
<div class="chips">${extras}</div>
<p class="info">Nachrichten werden nach ${config.speicherdauer_stunden} Stunden gelöscht. Push ab <b>${esc(RISIKO_TEXT[config.mindest_risiko] || config.mindest_risiko)}</b>. Tagesanalyse um ${esc(config.taegliche_analyse)} Uhr, zuletzt: ${esc(status.letzteTagesanalyse || 'noch keine')}${status.offenerBatch ? ' (läuft gerade)' : ''}.</p>
<div class="knoepfe">
  <form method="post" action="jetzt"><button class="haupt">Jetzt alle Chats prüfen</button></form>
  <form method="post" action="test"><button>Test-Benachrichtigung</button></form>
  <form method="post" action="ki-test"><button>KI-Verbindung testen</button></form>
</div>
<details><summary>Was bedeuten die Warnstufen?</summary><div class="stufen">
  <div><b style="color:${FARBE.niedrig}">Niedrig</b><span>Leicht auffällig, zum Beispiel ein Kettenbrief oder ein grober Ton. Beobachten reicht meistens.</span></div>
  <div><b style="color:${FARBE.mittel}">Mittel</b><span>Du solltest zeitnah nachfragen, zum Beispiel bei Mobbing in der Klassengruppe oder einem Fremden, der viele Fragen stellt.</span></div>
  <div><b style="color:${FARBE.hoch}">Hoch</b><span>Akute Gefahr: Treffen mit Fremden, Erpressung, sexuelle Annäherung, Selbstverletzung. Klingelt auch bei Stummschaltung.</span></div>
</div></details>
<h2>Warnungen</h2>
${liste}`
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(seite('Chat-Wächter', html, wartet))
    } catch (e) {
      console.error('Webseite:', e.message)
      res.writeHead(500).end('Fehler: ' + esc(e.message))
    }
  })
  server.listen(8099, () => console.log('Oberfläche läuft auf Port 8099'))
  return server
}
