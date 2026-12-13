import { config } from './config.mjs'

// Lokaler Vorfilter: läuft kostenlos auf dem Pi und entscheidet nur,
// ob ein Chat sofort von der KI geprüft wird. Er bewertet selbst nichts.
const MUSTER = {
  treffen: [
    'treffen wir uns', 'lass uns (mal )?treffen', 'wollen wir uns treffen', 'komm (allein|alleine)',
    'wo wohnst du', 'deine adresse', 'schick (mir )?(deinen )?standort', 'ich hol dich ab',
    'wie alt bist du', 'bist du allein', 'sind deine eltern'
  ],
  geheimnis: [
    'sag(s|\'s)? (es )?(keinem|niemandem)', 'erz[äa]hl (es |das )?(keinem|niemandem)', 'unser geheimnis',
    'l[öo]sch (den |unseren )?chat', 'l[öo]sch die nachricht', 'deine eltern (d[üu]rfen|m[üu]ssen) nicht'
  ],
  bilder: [
    'schick (mir )?(mal )?(ein |nen |\'n )?(bild|foto|pic|selfie|video)', 'nackt', 'nudes?', 'oben ohne',
    'unterw[äa]sche', 'zeig (mir )?dich', 'kamera an', 'videocall', 'facetime', 'sexy'
  ],
  erpressung: [
    'paysafe', 'gutschein', '[üu]berweis', 'schick (mir )?geld', 'sonst (zeig|schick|stell|ver[öo]ffentlich)',
    'ich (zeig|schick) (das|die bilder|es) (allen|deinen)', 'alle werden (es|das) sehen'
  ],
  selbstgefaehrdung: [
    'umbringen', 'suizid', 'selbstmord', 'ritzen', 'nicht mehr leben', 'will sterben', 'tot sein',
    'kys(?!\\p{L})', 'bring dich um', 'h[äa]ng dich auf', 'keinen sinn mehr'
  ],
  mobbing: [
    'du opfer', 'keiner mag dich', 'niemand mag dich', 'hurensohn', 'missgeburt', 'fettsack',
    'verpiss dich', 'wir machen dich fertig', 'schlag dich'
  ],
  drogen: [
    'gras(?!\\p{L})', 'weed', 'kiffen', 'joint', 'pillen', 'koks', 'vape'
  ]
}

function escape(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const regeln = Object.entries(MUSTER).map(([kategorie, liste]) => ({
  kategorie,
  regex: new RegExp(`(?<!\\p{L})(?:${liste.join('|')})`, 'iu')
}))

if (config.eigene_stichwoerter.length) {
  regeln.push({
    kategorie: 'eigene',
    regex: new RegExp(`(?<!\\p{L})(?:${config.eigene_stichwoerter.map(escape).join('|')})`, 'iu')
  })
}

// Platzhalter für Medien, die zusammen mit Text auffällig sind
const MEDIEN_AUFFAELLIG = /^\[(Einmal-Bild|Einmal-Video|Standort geteilt|Live-Standort geteilt)\]/

export function pruefe(text) {
  if (!text) return null
  if (MEDIEN_AUFFAELLIG.test(text)) return 'medien'
  for (const r of regeln) if (r.regex.test(text)) return r.kategorie
  return null
}
