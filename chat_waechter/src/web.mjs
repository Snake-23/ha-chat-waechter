import http from 'node:http'
import QRCode from 'qrcode'
import { lokal, config } from './config.mjs'
import { puffer, warnungen, status } from './store.mjs'

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const FARBE = { hoch: '#F87171', mittel: '#FBBF24', niedrig: '#60A5FA' }

export function webServer(zustand, aktionen) {
  const server = http.createServer(async (req, res) => {
    const url = req.url.split('?')[0]
    try {
      if (url === '/health') {
        res.writeHead(200).end('ok')
        return
      }
      if (req.method === 'POST' && url === '/jetzt') {
        await aktionen.jetztPruefen()
        res.writeHead(303, { Location: './' }).end()
        return
      }
      if (req.method === 'POST' && url === '/test') {
        await aktionen.testNachricht()
        res.writeHead(303, { Location: './' }).end()
        return
      }
      if (req.method === 'POST' && url === '/neu-koppeln') {
        await aktionen.neuKoppeln()
        res.writeHead(303, { Location: './' }).end()
        return
      }
      if (url !== '/' && url !== '') {
        res.writeHead(404).end('Nicht gefunden')
        return
      }

      const qrBild = zustand.qr ? await QRCode.toDataURL(zustand.qr, { margin: 1, width: 320 }) : null
      const anzahlChats = Object.keys(puffer.chats).length
      const anzahlNachrichten = Object.values(puffer.chats).reduce((s, c) => s + c.nachrichten.length, 0)

      const status_ = {
        verbunden: ['Verbunden', 'gut'],
        warte_auf_qr: ['Wartet auf Kopplung', 'warn'],
        verbinde: ['Verbinde …', 'warn'],
        getrennt: ['Getrennt', 'schlecht']
      }[zustand.verbindung] || [zustand.verbindung, 'warn']

      const heute = lokal().datum
      const heuteAnzahl = warnungen.filter(w => lokal(new Date(w.zeit)).datum === heute).length
      const RISIKO_TEXT = { hoch: 'Hohes Risiko', mittel: 'Mittleres Risiko', niedrig: 'Niedriges Risiko' }

      const liste = warnungen.slice(0, 50).map(w => `
        <article class="karte" style="--farbe:${FARBE[w.risiko] || '#888'}">
          <div class="kopf">
            <span class="pille">${esc(RISIKO_TEXT[w.risiko] || w.risiko)}</span>
            <span class="zeit">${esc(lokal(new Date(w.zeit)).anzeige)} · ${w.quelle === 'sofort' ? 'Sofortprüfung' : 'Tagesanalyse'}</span>
          </div>
          <h3>${esc(w.kategorie)}</h3>
          <div class="chat">${w.gruppe ? '👥' : '👤'} ${esc(w.chat)}${w.kontakt && !w.gruppe ? ' · ' + esc(w.kontakt) : ''}</div>
          <p>${esc(w.zusammenfassung)}</p>
          <p class="tipp"><b>Tipp:</b> ${esc(w.tipp)}</p>
        </article>`).join('') || '<div class="leer">✨ Noch keine Warnungen. Das ist gut so.</div>'

      const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${zustand.verbindung !== 'verbunden' ? '<meta http-equiv="refresh" content="10">' : ''}
<title>Chat-Wächter</title>
<style>
:root{--bg:#0B1324;--karte:#121C30;--rand:#1E2A44;--text:#E6EDF7;--leise:#8FA0BC;--mint:#6EE7B7;--cyan:#22D3EE}
*{box-sizing:border-box}
body{font-family:Inter,-apple-system,system-ui,sans-serif;background:var(--bg);color:var(--text);margin:0;padding:20px 16px 40px;max-width:760px;margin:0 auto}
header{display:flex;align-items:center;gap:12px;margin-bottom:18px}
header svg{width:44px;height:44px;flex:none}
h1{font-size:22px;margin:0;letter-spacing:-.01em}
.status{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--leise);margin-top:2px}
.punkt{width:8px;height:8px;border-radius:50%}
.gut .punkt{background:#34D399;box-shadow:0 0 0 4px rgba(52,211,153,.15)}
.warn .punkt{background:#FBBF24;box-shadow:0 0 0 4px rgba(251,191,36,.15)}
.schlecht .punkt{background:#F87171;box-shadow:0 0 0 4px rgba(248,113,113,.15)}
.kacheln{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 14px}
.kachel{background:var(--karte);border:1px solid var(--rand);border-radius:14px;padding:12px 14px}
.kachel b{display:block;font-size:22px;font-variant-numeric:tabular-nums}
.kachel span{font-size:12px;color:var(--leise)}
.info{font-size:13px;color:var(--leise);line-height:1.5;margin:0 0 14px}
.box{background:var(--karte);border:1px solid var(--rand);border-radius:16px;padding:16px;margin:0 0 14px}
.qr{text-align:center}.qr img{background:#fff;border-radius:12px;padding:10px;width:260px;max-width:100%;margin-top:12px}
.knoepfe{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px}
button{font:inherit;font-size:14px;font-weight:600;border-radius:10px;padding:10px 14px;cursor:pointer;border:1px solid var(--rand);background:var(--karte);color:var(--text)}
button.haupt{border:0;color:#06202A;background:linear-gradient(135deg,var(--mint),var(--cyan))}
h2{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:var(--leise);margin:0 0 10px}
.karte{position:relative;background:var(--karte);border:1px solid var(--rand);border-radius:16px;padding:14px 16px 14px 20px;margin:0 0 10px;overflow:hidden}
.karte:before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--farbe)}
.kopf{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.pille{font-size:12px;font-weight:700;color:var(--farbe);background:color-mix(in srgb,var(--farbe) 16%,transparent);padding:3px 9px;border-radius:99px}
.zeit,.chat{font-size:12.5px;color:var(--leise)}
h3{margin:10px 0 2px;font-size:17px}
p{margin:8px 0 0;line-height:1.45;font-size:14.5px}
.tipp{color:#C7D2E4;background:rgba(110,231,183,.06);border:1px solid rgba(110,231,183,.14);border-radius:10px;padding:8px 10px}
.leer{color:var(--leise);text-align:center;padding:28px;border:1px dashed var(--rand);border-radius:16px}
.fehler{color:#F87171;font-weight:600}
</style></head><body>
<header>
  <svg viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6EE7B7"/><stop offset="1" stop-color="#22D3EE"/></linearGradient></defs><path d="M64 8 L110 25 V58 C110 90 90 111 64 121 C38 111 18 90 18 58 V25 Z" fill="url(#g)"/><path d="M42 44 h44 a10 10 0 0 1 10 10 v20 a10 10 0 0 1 -10 10 h-22 l-12 10 v-10 h-10 a10 10 0 0 1 -10 -10 v-20 a10 10 0 0 1 10 -10z" fill="#0B1324"/><circle cx="52" cy="64" r="4.5" fill="#6EE7B7"/><circle cx="64" cy="64" r="4.5" fill="#4ADEC8"/><circle cx="76" cy="64" r="4.5" fill="#22D3EE"/></svg>
  <div><h1>Chat-Wächter</h1><div class="status ${status_[1]}"><span class="punkt"></span>${esc(status_[0])}</div></div>
</header>
<div class="kacheln">
  <div class="kachel"><b>${anzahlChats}</b><span>Chats im Puffer</span></div>
  <div class="kachel"><b>${anzahlNachrichten}</b><span>Nachrichten</span></div>
  <div class="kachel"><b>${heuteAnzahl}</b><span>Warnungen heute</span></div>
</div>
<p class="info">Nachrichten werden nach ${config.speicherdauer_stunden} Stunden gelöscht. Tagesanalyse um ${esc(config.taegliche_analyse)} Uhr, zuletzt: ${esc(status.letzteTagesanalyse || 'noch keine')}${status.offenerBatch ? ' (läuft gerade)' : ''}.
${config.anthropic_api_key ? '' : '<br><span class="fehler">Kein Claude-API-Schlüssel eingetragen!</span>'}</p>
${qrBild ? `<div class="box qr"><b>Jetzt koppeln</b><br><span class="info">Auf dem Handy von ${esc(config.kind_name)}: WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen, dann diesen Code scannen.</span><br><img src="${qrBild}" alt="QR-Code"></div>` : ''}
<div class="knoepfe">
  <form method="post" action="jetzt"><button class="haupt">Jetzt alle Chats prüfen</button></form>
  <form method="post" action="test"><button>Test-Benachrichtigung</button></form>
  <form method="post" action="neu-koppeln" onsubmit="return confirm('Kopplung wirklich trennen und neu koppeln?')"><button>Neu koppeln</button></form>
</div>
<h2>Warnungen</h2>
${liste}
</body></html>`
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(html)
    } catch (e) {
      console.error('Webseite:', e.message)
      res.writeHead(500).end('Fehler: ' + esc(e.message))
    }
  })
  server.listen(8099, () => console.log('Oberfläche läuft auf Port 8099'))
  return server
}
