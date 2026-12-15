// Lokale Bilderkennung: läuft komplett auf dem Server.
// Bilder werden NIE gespeichert und NIE an eine KI im Internet geschickt.
// Grund: Ein Nacktbild eines Kindes darf nicht weitergegeben werden, auch nicht an einen KI-Dienst.

let modell = null
let ladeVersprechen = null
const warteschlange = []
let laeuft = false

async function modellLaden() {
  if (modell) return modell
  if (!ladeVersprechen) {
    ladeVersprechen = (async () => {
      const tf = await import('@tensorflow/tfjs')
      const nsfwjs = await import('nsfwjs')
      await tf.ready()
      modell = { tf, net: await nsfwjs.load('MobileNetV2Mid') }
      console.log('Bilderkennung geladen')
      return modell
    })()
  }
  return ladeVersprechen
}

// Gibt { einstufung: 'explizit'|'freizuegig'|null, werte } zurück
export async function einstufen(buffer) {
  const { tf, net } = await modellLaden()
  const jpeg = (await import('jpeg-js')).default
  const bild = jpeg.decode(buffer, { useTArray: true, formatAsRGBA: false, maxMemoryUsageInMB: 256 })
  const tensor = tf.tensor3d(bild.data, [bild.height, bild.width, 3], 'int32')
  try {
    const vorhersage = await net.classify(tensor, 5)
    const werte = Object.fromEntries(vorhersage.map(p => [p.className, p.probability]))
    const explizit = (werte.Porn || 0) + (werte.Hentai || 0)
    let einstufung = null
    if (explizit >= 0.7) einstufung = 'explizit'
    else if ((werte.Sexy || 0) + explizit >= 0.8) einstufung = 'freizuegig'
    return { einstufung, werte }
  } finally {
    tensor.dispose()
  }
}

// Bilder nacheinander prüfen, damit der Pi nicht überlastet wird
export function bildPruefen(laden, fertig) {
  if (warteschlange.length > 50) return // bei Bilderflut lieber auslassen
  warteschlange.push({ laden, fertig })
  abarbeiten()
}

async function abarbeiten() {
  if (laeuft) return
  laeuft = true
  while (warteschlange.length) {
    const { laden, fertig } = warteschlange.shift()
    try {
      let buffer = await laden()
      const ergebnis = await einstufen(buffer)
      buffer = null
      await fertig(ergebnis)
    } catch (e) {
      console.error('Bilderkennung:', e.message)
    }
  }
  laeuft = false
}

export function vorladen() {
  modellLaden().catch(e => console.error('Bilderkennung konnte nicht geladen werden:', e.message))
}
