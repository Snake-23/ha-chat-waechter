# Changelog

## 2.0.0
- **KI frei wählbar:** Claude, ChatGPT, Gemini oder ein eigener Server im Heimnetz (z. B. Ollama)
- **Mehrere Kinder:** jedes Kind mit eigenem WhatsApp, einzeln gekoppelt
- **Mehrere Empfänger:** Warnungen an beide Elternteile
- **Extra Neue Kontakte:** Meldung, wenn eine unbekannte Nummer zum ersten Mal schreibt oder das Kind in eine neue Gruppe kommt
- **Extra Nachtaktivität:** Meldung, wenn während der Nachtruhe viel geschrieben wird
- **Extra Bilderkennung:** erkennt sexuelle Bilder lokal, ohne Bilder zu speichern oder zu verschicken
- **Extra Beweissicherung:** sichert bei hohem Risiko den Chattext, ansehen und herunterladen in der Oberfläche
- Warnstufen in Konfiguration und Oberfläche ausführlich erklärt
- Knopf „KI-Verbindung testen“
- Neue Info-Seite mit Animationen
- Hohe Warnungen klingeln auf Android über den Alarm-Kanal
- Einstellungen, Kopplung und Daten aus Version 1 werden automatisch übernommen

## 1.1.0
- Veröffentlichung als Home-Assistant-Repository
- Push-Nachrichten öffnen den Chat-Wächter direkt, egal unter welchem Slug er installiert ist
- Neutrale Standardwerte für Benachrichtigungsdienst und Namen

## 1.0.1
- Node.js-Basisimage fest im Dockerfile, damit der Build auf jedem Supervisor klappt

## 1.0.0
- Erste Version: WhatsApp-Kopplung, Vorfilter, Sofortanalyse, tägliche Batch-Analyse, Warnungen per Push
