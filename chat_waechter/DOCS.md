# Chat-Wächter

Der Chat-Wächter liest WhatsApp als verknüpftes Gerät mit und lässt die Chats von Claude auf Risiken prüfen. Du bekommst nur eine Warnung mit kurzer Zusammenfassung, nicht den ganzen Chatverlauf.

## So arbeitet er

1. **Vorfilter (kostenlos, auf dem Pi):** Jede Nachricht wird auf eindeutige Warnsignale geprüft, z. B. Treffen, Fotos, Geheimhaltung, Geld, Selbstverletzung.
2. **Sofortanalyse:** Schlägt der Filter an, prüft Claude den Chat nach 2 Minuten (höchstens alle 30 Minuten pro Chat).
3. **Tagesanalyse:** Zur eingestellten Uhrzeit gehen alle Chats des Tages über die Batch-API an Claude (halber Preis). Das Ergebnis kommt meist innerhalb einer Stunde.
4. **Warnung:** Ab der eingestellten Risikostufe kommt eine Push-Nachricht. Bei hohem Risiko klingelt sie auch bei Stummschaltung.

Nachrichten werden nach der eingestellten Speicherdauer gelöscht. Dauerhaft bleiben nur die Warnungen.

## Einrichtung

1. Claude-API-Schlüssel unter **Konfiguration** eintragen und speichern.
2. Add-on starten und **In Seitenleiste anzeigen** einschalten.
3. Chat-Wächter in der Seitenleiste öffnen. Es erscheint ein QR-Code.
4. Auf dem Handy des Kindes: WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen → Code scannen.
5. Auf **Test-Benachrichtigung** tippen und prüfen, ob die Nachricht ankommt.

## Gut zu wissen

- Das Handy des Kindes muss mindestens alle 14 Tage online sein, sonst trennt WhatsApp die Kopplung.
- Das Kind sieht unter „Verknüpfte Geräte“ ein Gerät namens **Chat-Wächter**.
- Der Chat-Wächter nutzt eine inoffizielle WhatsApp-Schnittstelle. WhatsApp kann die Nummer im Einzelfall sperren.
- Bilder und Sprachnachrichten werden noch nicht inhaltlich geprüft, nur als „[Bild]“ bzw. „[Sprachnachricht]“ mitgezählt.

## In Home Assistant

- `sensor.chat_waechter_verbindung`: verbunden, warte_auf_qr, verbinde oder getrennt
- `sensor.chat_waechter_warnungen_heute`: Anzahl der Warnungen heute, mit der letzten Warnung als Attribut
- Ereignis `chat_waechter_warnung`: wird bei jeder Warnung ausgelöst, z. B. für eigene Automationen
