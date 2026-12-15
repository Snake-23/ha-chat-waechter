# Chat-Wächter

![Chat-Wächter](https://raw.githubusercontent.com/Snake-23/ha-chat-waechter/main/.github/assets/hero.webp)

**KI-Kinderschutz für WhatsApp, direkt in Home Assistant.** Der Chat-Wächter prüft die Chats deines Kindes im Hintergrund und schickt dir nur dann eine Push-Nachricht, wenn es wirklich wichtig ist. Du liest nicht mit, du bekommst nur eine kurze Warnung mit Tipp.

## So funktioniert es

![Ablauf](https://raw.githubusercontent.com/Snake-23/ha-chat-waechter/main/.github/assets/ablauf.webp)

| | |
| --- | --- |
| 📱 **WhatsApp** | Meldet sich wie WhatsApp Web als verknüpftes Gerät an |
| 🔍 **Vorfilter** | Sucht Warnsignale auf deinem Server, kostenlos |
| 🧠 **KI-Prüfung** | Versteht den Zusammenhang, sofort bei Verdacht und jeden Abend |
| 📲 **Warnung** | Nur bei echter Gefahr, bei hohem Risiko auch bei Stummschaltung |

## Erkennt

🎣 Grooming · 😢 Cybermobbing · 💸 Erpressung und Sextortion · 🆘 Selbstverletzung · 💊 Drogen · 🎭 Betrug · 📍 Treffen mit Fremden

## Deine Wahl bei der KI

| Anbieter | Gut zu wissen |
| --- | --- |
| **Claude** (Anthropic) | Empfohlen. Tagesanalyse zum halben Preis |
| **ChatGPT** (OpenAI) | Wenn du schon einen OpenAI-Schlüssel hast |
| **Gemini** (Google) | Mit kostenlosem Kontingent |
| **Eigener Server** | Z. B. Ollama im Heimnetz, nichts verlässt dein Zuhause |

## Extras zum Einschalten

| Extra | Was es macht |
| --- | --- |
| 👨‍👩‍👧 **Mehrere Kinder** | Jedes Kind mit eigenem WhatsApp, einzeln gekoppelt |
| 📲 **Mehrere Empfänger** | Warnungen an beide Elternteile |
| 📇 **Neue Kontakte** | Meldung, wenn eine unbekannte Nummer zum ersten Mal schreibt oder das Kind in eine neue Gruppe kommt |
| 🌙 **Nachtaktivität** | Meldung, wenn während der Nachtruhe viel geschrieben wird |
| 🖼️ **Bilderkennung** | Erkennt sexuelle Bilder lokal auf deinem Server. Bilder werden nie gespeichert oder verschickt |
| 📎 **Beweissicherung** | Bei hohem Risiko wird der Chattext gesichert, z. B. für Polizei oder Schule |

## Warnstufen

| Stufe | Bedeutung |
| --- | --- |
| 🔵 **Niedrig** | Leicht auffällig, z. B. Kettenbrief oder grober Ton. Beobachten reicht |
| 🟡 **Mittel** | Du solltest nachfragen, z. B. Mobbing oder ein Fremder mit vielen Fragen |
| 🔴 **Hoch** | Akute Gefahr. Klingelt auch bei Stummschaltung |

## So sieht es aus

![Oberfläche](https://raw.githubusercontent.com/Snake-23/ha-chat-waechter/main/.github/assets/oberflaeche.png)

Alle Schritte zur Einrichtung findest du im Reiter **Dokumentation**.
