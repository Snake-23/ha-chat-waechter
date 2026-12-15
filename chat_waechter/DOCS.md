# Chat-Wächter: Einrichtung

## 1. KI auswählen

Unter **Konfiguration** bei **KI-Anbieter** auswählen und den passenden Schlüssel eintragen:

| Anbieter | Schlüssel bekommst du bei | Standardmodell |
| --- | --- | --- |
| `claude` | [console.anthropic.com](https://console.anthropic.com) | `claude-haiku-5-5` |
| `chatgpt` | [platform.openai.com](https://platform.openai.com) | `gpt-5-mini` |
| `gemini` | [aistudio.google.com](https://aistudio.google.com) | `gemini-flash-latest` |
| `eigener_server` | kein Schlüssel nötig | `llama3.1:8b` |

Für `eigener_server` trägst du zusätzlich die **Adresse des eigenen Servers** ein, z. B. `http://192.168.178.50:11434/v1` für Ollama. Ein Raspberry Pi ist dafür zu schwach, nimm einen PC im Heimnetz.

Mit dem Knopf **KI-Verbindung testen** in der Oberfläche prüfst du, ob alles passt.

## 2. Kinder und Empfänger

- **Kinder:** ein Eintrag pro Kind, z. B. `name: Emma`. Jedes Kind wird einzeln gekoppelt.
- **Empfänger:** die Benachrichtigungsdienste der Eltern, z. B. `notify.mobile_app_iphone_mama`. Du findest sie unter **Entwicklerwerkzeuge → Aktionen**, wenn du `notify.` eintippst.

## 3. Koppeln

1. Add-on starten und **In Seitenleiste anzeigen** einschalten.
2. Chat-Wächter öffnen. Für jedes Kind erscheint ein QR-Code.
3. Auf dem Handy des Kindes: **WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen** und den Code scannen.
4. Auf **Test-Benachrichtigung** tippen.

Damit hohe Warnungen auch bei Stummschaltung klingeln: auf dem iPhone unter **Einstellungen → Mitteilungen → Home Assistant → Kritische Hinweise** erlauben.

## 4. Warnstufen

| Stufe | Bedeutung | Beispiel |
| --- | --- | --- |
| `niedrig` | Leicht auffällig, Beobachten reicht | Kettenbrief, grober Ton |
| `mittel` | Zeitnah nachfragen (empfohlen) | Mobbing in der Klassengruppe, Fremder mit vielen Fragen |
| `hoch` | Akute Gefahr, klingelt immer | Treffen mit Fremden, Erpressung, sexuelle Annäherung, Selbstverletzung |

Mit **Warnen ab Stufe** legst du fest, ab wann eine Push-Nachricht kommt. Alle Warnungen stehen trotzdem in der Oberfläche.

## 5. Extras

Alle Extras sind abgeschaltet, bis du sie einschaltest.

| Extra | Einstellung | Kosten |
| --- | --- | --- |
| Neue Kontakte | `neue_kontakte_melden` | kostenlos |
| Nachtaktivität | `nachtaktivitaet_melden`, `nachtruhe_beginn`, `nachtruhe_ende`, `nacht_schwelle` | kostenlos |
| Bilderkennung | `bilder_pruefen` | kostenlos, braucht Rechenleistung |
| Beweissicherung | `beweissicherung`, `beweise_aufbewahren_tage` | kostenlos |

**Neue Kontakte:** In den ersten 48 Stunden nach der Kopplung lernt der Chat-Wächter die bekannten Kontakte und meldet noch nichts. Als bekannt gilt, wer im Adressbuch des Kindes steht oder mit wem es schon geschrieben hat.

**Bilderkennung:** Läuft komplett auf deinem Server. Bilder werden weder gespeichert noch an eine KI im Internet geschickt, denn ein Nacktbild eines Kindes darf nicht weitergegeben werden. Bei einem eindeutig sexuellen Bild kommt sofort eine hohe Warnung. Einmal-Bilder kann WhatsApp an verknüpfte Geräte nicht ausliefern, die werden nur vermerkt.

**Beweissicherung:** Bei hoher Warnung wird der Chattext gesichert. In der Oberfläche siehst du ihn unter **Gesicherten Chatauszug ansehen** und kannst ihn als Textdatei herunterladen.

## In Home Assistant

| Entität / Ereignis | Inhalt |
| --- | --- |
| `sensor.chat_waechter_verbindung` | `verbunden`, wenn alle Kinder verbunden sind, sonst `getrennt` |
| `sensor.chat_waechter_<kind>_verbindung` | Verbindung pro Kind, z. B. `sensor.chat_waechter_emma_verbindung` |
| `sensor.chat_waechter_warnungen_heute` | Anzahl der Warnungen heute, die letzte als Attribut |
| Ereignis `chat_waechter_warnung` | Wird bei jeder Warnung ausgelöst |

## Gut zu wissen

- Das Handy des Kindes muss mindestens alle 14 Tage online sein, sonst trennt WhatsApp die Kopplung.
- Das Kind sieht unter „Verknüpfte Geräte“ ein Gerät namens **Chat-Wächter**. Sprich offen darüber.
- Der Chat-Wächter nutzt eine inoffizielle WhatsApp-Schnittstelle. WhatsApp kann die Nummer im Einzelfall sperren.
