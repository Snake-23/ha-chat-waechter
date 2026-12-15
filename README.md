<p align="center">
  <img src=".github/assets/hero.webp" alt="Chat-Wächter: KI-Kinderschutz für WhatsApp in Home Assistant" width="100%">
</p>

<p align="center">
  <a href="https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FSnake-23%2Fha-chat-waechter">
    <img src="https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg" alt="Repository zu Home Assistant hinzufügen">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-2.0.0-6EE7B7?style=flat-square" alt="Version 2.0.0">
  <img src="https://img.shields.io/badge/Home%20Assistant-Add--on-18BCF2?style=flat-square&logo=homeassistant&logoColor=white" alt="Home Assistant Add-on">
  <img src="https://img.shields.io/badge/Architektur-aarch64%20%7C%20amd64-22D3EE?style=flat-square" alt="aarch64 und amd64">
  <img src="https://img.shields.io/badge/KI-Claude%20%7C%20ChatGPT%20%7C%20Gemini%20%7C%20lokal-D97757?style=flat-square" alt="Claude, ChatGPT, Gemini oder lokal">
  <img src="https://img.shields.io/badge/Lizenz-MIT-8FA0BC?style=flat-square" alt="MIT-Lizenz">
</p>

<p align="center">
  <b>Der Chat-Wächter liest die WhatsApp-Chats deines Kindes im Hintergrund, lässt sie von einer KI auf Gefahren prüfen und schickt dir nur dann eine Push-Nachricht, wenn es wirklich wichtig ist.</b><br>
  Kein Mitlesen, kein Chatverlauf für die Eltern. Nur eine kurze Warnung mit Tipp, was du tun kannst.
</p>

---

## ✨ Was er kann

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🛡️ Erkennt echte Gefahren</h3>
      Grooming, Cybermobbing, Erpressung und Sextortion, Selbstverletzung, Drogen, Betrug und Treffen mit Fremden.
    </td>
    <td width="50%" valign="top">
      <h3>⚡ Schnell, wenn es eilt</h3>
      Ein lokaler Vorfilter erkennt Warnsignale sofort. Dann prüft die KI den Chat innerhalb von Minuten.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🌙 Gründlich jeden Abend</h3>
      Einmal am Tag gehen alle Chats in die Tiefenprüfung. So fallen auch schleichende Muster wie Mobbing auf.
    </td>
    <td valign="top">
      <h3>📲 Push direkt aufs Handy</h3>
      Über die Home-Assistant-App. Bei hohem Risiko als kritische Mitteilung, die auch bei Stummschaltung klingelt.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🔒 Datensparsam</h3>
      Nachrichten bleiben auf deinem Server und werden nach 24 Stunden gelöscht. Bilder verlassen nie dein Zuhause.
    </td>
    <td valign="top">
      <h3>💶 Günstig</h3>
      Ca. 1 bis 2 € im Monat für die KI, mit eigenem KI-Server sogar kostenlos.
    </td>
  </tr>
</table>

## 🧠 Deine Wahl bei der KI

| Anbieter | Einstellung | Gut zu wissen |
| --- | --- | --- |
| **Claude** (Anthropic) | `claude` | Empfohlen. Tagesanalyse über die Batch-Schnittstelle zum halben Preis |
| **ChatGPT** (OpenAI) | `chatgpt` | Wenn du schon einen OpenAI-Schlüssel hast |
| **Gemini** (Google) | `gemini` | Mit kostenlosem Kontingent |
| **Eigener Server** | `eigener_server` | Jede OpenAI-kompatible KI im Heimnetz, z. B. Ollama. Nichts verlässt dein Zuhause |

## 🧩 Extras zum Einschalten

Alle Extras sind aus, bis du sie in der Konfiguration einschaltest.

<table>
  <tr>
    <td width="50%" valign="top"><h3>👨‍👩‍👧 Mehrere Kinder</h3>Jedes Kind mit eigenem WhatsApp, einzeln gekoppelt. Warnungen zeigen, um wen es geht.</td>
    <td width="50%" valign="top"><h3>📲 Mehrere Empfänger</h3>Warnungen gehen an beide Elternteile oder an alle, die du einträgst.</td>
  </tr>
  <tr>
    <td valign="top"><h3>📇 Neue Kontakte</h3>Push, wenn eine Nummer zum ersten Mal schreibt, die nicht im Adressbuch steht, oder das Kind in eine neue Gruppe kommt.</td>
    <td valign="top"><h3>🌙 Nachtaktivität</h3>Push, wenn während der Nachtruhe viel geschrieben wird. Höchstens einmal pro Nacht.</td>
  </tr>
  <tr>
    <td valign="top"><h3>🖼️ Bilderkennung</h3>Erkennt sexuelle Bilder <b>lokal</b> auf deinem Server. Bilder werden nie gespeichert und nie an eine KI im Internet geschickt.</td>
    <td valign="top"><h3>📎 Beweissicherung</h3>Bei hohem Risiko wird der Chattext gesichert, zum Ansehen und Herunterladen, z. B. für Polizei oder Schule.</td>
  </tr>
</table>

## 🚦 Die Warnstufen

| Stufe | Bedeutung | Beispiel |
| --- | --- | --- |
| 🔵 **Niedrig** | Leicht auffällig, Beobachten reicht | Kettenbrief, grober Ton |
| 🟡 **Mittel** | Zeitnah nachfragen (empfohlen als Grenze für Push) | Mobbing in der Klassengruppe, Fremder mit vielen Fragen |
| 🔴 **Hoch** | Akute Gefahr, klingelt auch bei Stummschaltung | Treffen mit Fremden, Erpressung, sexuelle Annäherung, Selbstverletzung |

## 📸 So sieht es aus

<table>
  <tr>
    <th>Die Warnung auf deinem iPhone</th>
    <th>Der Chat-Wächter in Home Assistant</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src=".github/assets/benachrichtigung.png" alt="Push-Benachrichtigung auf dem Sperrbildschirm" width="300"></td>
    <td align="center" valign="top"><img src=".github/assets/oberflaeche.png" alt="Oberfläche des Chat-Wächters" width="320"></td>
  </tr>
</table>

<sub>Alle Namen, Nummern und Inhalte auf den Bildern sind ausgedacht.</sub>

## 🧭 So funktioniert es

<p align="center"><img src=".github/assets/ablauf.webp" alt="Ablauf: WhatsApp, Vorfilter, KI-Prüfung, Warnung" width="100%"></p>

1. Der Chat-Wächter meldet sich bei WhatsApp als **verknüpftes Gerät** an, genau wie WhatsApp Web.
2. Jede Nachricht läuft zuerst durch einen **kostenlosen Vorfilter** auf deinem Server (Treffen, Fotos, Geheimhaltung, Geld, Selbstverletzung und mehr).
3. Schlägt der Filter an, prüft die **KI deiner Wahl** den Chat nach 2 Minuten im Zusammenhang.
4. Jeden Abend werden **alle Chats des Tages** gründlich geprüft.
5. Ab der eingestellten Risikostufe bekommst du eine **Push-Nachricht** mit Zusammenfassung und Tipp.

## 🚀 Installation

> [!TIP]
> Am schnellsten geht es mit dem blauen Knopf ganz oben. Er öffnet deine Home-Assistant-Instanz und fügt das Repository direkt hinzu.

<details open>
<summary><b>1. Repository hinzufügen</b></summary>
<br>

**Einstellungen → Add-ons → Add-on-Store → ⋮ (oben rechts) → Repositories** und diese Adresse eintragen:

```
https://github.com/Snake-23/ha-chat-waechter
```

</details>

<details open>
<summary><b>2. Add-on installieren</b></summary>
<br>

Im Add-on-Store nach unten scrollen bis **Chat-Wächter Add-ons**, den **Chat-Wächter** öffnen und auf **Installieren** tippen. Das Add-on wird auf deinem Gerät gebaut. Auf einem Raspberry Pi dauert das ein paar Minuten.

</details>

<details open>
<summary><b>3. Einrichten</b></summary>
<br>

Unter **Konfiguration** die KI auswählen, den API-Schlüssel eintragen, die Kinder und die Empfänger eintragen, dann speichern und starten. **In Seitenleiste anzeigen** einschalten.

Schlüssel gibt es bei [Anthropic](https://console.anthropic.com), [OpenAI](https://platform.openai.com) oder [Google AI Studio](https://aistudio.google.com). Mit dem Knopf **KI-Verbindung testen** prüfst du in der Oberfläche, ob alles passt.

</details>

<details open>
<summary><b>4. WhatsApp koppeln</b></summary>
<br>

Chat-Wächter in der Seitenleiste öffnen. Für jedes Kind erscheint ein QR-Code. Auf dem Handy des Kindes:

**WhatsApp → Einstellungen → Verknüpfte Geräte → Gerät hinzufügen** und den Code scannen.

</details>

<details open>
<summary><b>5. Testen</b></summary>
<br>

Auf **Test-Benachrichtigung** tippen. Kommt die Nachricht an, ist alles bereit.

Damit Warnungen mit hohem Risiko auch bei Stummschaltung klingeln: auf deinem iPhone unter **Einstellungen → Mitteilungen → Home Assistant → Kritische Hinweise** erlauben.

</details>

## ⚙️ Einstellungen

| Option | Bedeutung | Standard |
| --- | --- | --- |
| `ki_anbieter` | `claude`, `chatgpt`, `gemini` oder `eigener_server` | `claude` |
| `api_schluessel` | Schlüssel des gewählten Anbieters | leer |
| `modell` | Eigenes Modell, leer für den Standard des Anbieters | leer |
| `server_adresse` | Nur für `eigener_server`, z. B. `http://192.168.178.50:11434/v1` | leer |
| `kinder` | Ein Eintrag pro Kind (`name`) | `Kind` |
| `empfaenger` | Benachrichtigungsdienste der Eltern, einer pro Zeile | `notify.mobile_app_dein_iphone` |
| `mindest_risiko` | Ab welcher Stufe eine Push-Nachricht kommt | `mittel` |
| `taegliche_analyse` | Uhrzeit der Tagesanalyse | `20:00` |
| `speicherdauer_stunden` | Nach wie vielen Stunden Nachrichten gelöscht werden | `24` |
| `eigene_stichwoerter` | Wörter oder Namen, bei denen sofort geprüft wird | leer |
| `neue_kontakte_melden` | Extra: neue Kontakte und Gruppen melden | `false` |
| `nachtaktivitaet_melden` | Extra: Nachtaktivität melden | `false` |
| `nachtruhe_beginn` / `nachtruhe_ende` | Zeitraum der Nachtruhe | `22:00` / `06:00` |
| `nacht_schwelle` | Ab so vielen Nachrichten in der Nachtruhe | `15` |
| `bilder_pruefen` | Extra: lokale Bilderkennung | `false` |
| `beweissicherung` | Extra: Chattext bei hohem Risiko sichern | `false` |
| `beweise_aufbewahren_tage` | Wie lange gesicherte Auszüge bleiben | `30` |

> [!NOTE]
> Deinen Benachrichtigungsdienst findest du unter **Entwicklerwerkzeuge → Aktionen**, wenn du `notify.` eintippst.

## 🏠 In Home Assistant

| Entität / Ereignis | Inhalt |
| --- | --- |
| `sensor.chat_waechter_verbindung` | `verbunden`, wenn alle Kinder verbunden sind, sonst `getrennt` |
| `sensor.chat_waechter_<kind>_verbindung` | Verbindung pro Kind, z. B. `sensor.chat_waechter_emma_verbindung` |
| `sensor.chat_waechter_warnungen_heute` | Anzahl der Warnungen heute, die letzte Warnung als Attribut |
| Ereignis `chat_waechter_warnung` | Wird bei jeder Warnung ausgelöst, ideal für eigene Automationen |

### 📍 Extra: Standort und SOS-Knopf

Im Ordner [`examples`](examples/kinderschutz.yaml) liegt ein fertiges Paket für Home Assistant:

- 🏫 Push, wenn dein Kind in der Schule ankommt oder sie verlässt
- 🏠 Push, wenn es zu Hause ankommt
- 🆘 **SOS-Skript** für ein Widget auf dem Handy des Kindes, das dir einen kritischen Alarm mit Standort schickt
- 🔴 Meldung, falls der Chat-Wächter ausfällt

Datei nach `/config/packages/` kopieren, die Namen oben in der Datei anpassen und in der `configuration.yaml` Pakete aktivieren:

```yaml
homeassistant:
  packages: !include_dir_named packages
```

## 💶 Kosten

| Posten | Kosten |
| --- | --- |
| Add-on, Home Assistant, Home-Assistant-App | kostenlos |
| KI in der Cloud (Sofortprüfung und Tagesanalyse) | ca. 1 bis 2 € im Monat, je nachdem, wie viel geschrieben wird |
| Eigener KI-Server oder Gemini-Gratiskontingent | kostenlos |
| Extras (Kontakte, Nacht, Bilder, Beweise) | kostenlos |

## 🔐 Datenschutz

- Nachrichten liegen **nur auf deinem Server** und werden nach der eingestellten Zeit gelöscht.
- Zur Prüfung geht nur der Text an die KI deiner Wahl. Mit eigenem KI-Server bleibt alles im Heimnetz.
- Bilder werden nur lokal geprüft und **nie gespeichert oder verschickt**. Sprachnachrichten werden nur als `[Sprachnachricht]` vermerkt.
- Gesicherte Chatauszüge (Extra) enthalten nur Text und werden nach der eingestellten Zeit gelöscht.
- Im Protokoll des Add-ons landen **keine Chatinhalte**.
- Die Eltern sehen **keinen Chatverlauf**, nur Warnungen mit Zusammenfassung.

## ⚠️ Bitte lesen

> [!IMPORTANT]
> **Für Eltern minderjähriger Kinder gedacht.** Sprich offen mit deinem Kind darüber, dass der Chat-Wächter läuft. Das Kind sieht unter „Verknüpfte Geräte“ ohnehin ein Gerät namens **Chat-Wächter**. Das Überwachen anderer Personen ohne deren Wissen ist nicht erlaubt und nicht der Zweck dieses Projekts.

> [!WARNING]
> Der Chat-Wächter nutzt mit [Baileys](https://github.com/WhiskeySockets/Baileys) eine **inoffizielle WhatsApp-Schnittstelle**. Das verstößt gegen die Nutzungsbedingungen von WhatsApp. In seltenen Fällen kann WhatsApp die Nummer sperren. Die Nutzung erfolgt auf eigenes Risiko.

> [!CAUTION]
> Die KI kann Gefahren übersehen oder falsch einschätzen. Der Chat-Wächter ersetzt keine Gespräche mit deinem Kind. Wie weit Eltern die Chats ihrer Kinder prüfen dürfen, hängt vom Alter ab. Das hier ist keine Rechtsberatung.

## ❓ Häufige Fragen

<details>
<summary><b>Wie trage ich mehrere Kinder ein?</b></summary>
<br>
In der Konfiguration unter <b>Kinder</b> einfach weitere Einträge mit Namen hinzufügen. Nach dem Neustart zeigt die Oberfläche für jedes Kind einen eigenen QR-Code.
</details>

<details>
<summary><b>Ich komme von Version 1. Muss ich neu koppeln?</b></summary>
<br>
Nein. Kopplung, Schlüssel, Name und Empfänger werden automatisch übernommen.
</details>

<details>
<summary><b>Bekommt mein Kind seine Nachrichten weiterhin aufs Handy?</b></summary>
<br>
Ja. Der Chat-Wächter meldet sich nicht als „online“ an und markiert nichts als gelesen.
</details>

<details>
<summary><b>Was passiert, wenn das Handy meines Kindes länger aus ist?</b></summary>
<br>
WhatsApp trennt verknüpfte Geräte, wenn das Haupthandy 14 Tage nicht online war. Dann bekommst du eine Push-Nachricht und koppelst im Chat-Wächter neu.
</details>

<details>
<summary><b>Kann ich auch Gruppenchats prüfen lassen?</b></summary>
<br>
Ja, Gruppen werden automatisch mitgeprüft, zum Beispiel die Klassengruppe.
</details>

<details>
<summary><b>Funktioniert das auch mit Android?</b></summary>
<br>
Beim Kind ja: Der Chat-Wächter braucht dort nur WhatsApp, egal ob iPhone oder Android. Bei den Eltern funktionieren iPhone und Android. Hohe Warnungen kommen auf dem iPhone als kritische Mitteilung und auf Android über den Alarm-Kanal.
</details>

<details>
<summary><b>Werden Bilder und Sprachnachrichten geprüft?</b></summary>
<br>
Bilder ja, wenn du das Extra **Bilderkennung** einschaltest. Das passiert lokal auf deinem Server, kein Bild verlässt dein Zuhause. Einmal-Bilder liefert WhatsApp nicht an verknüpfte Geräte aus, die werden nur vermerkt. Sprachnachrichten werden noch nicht inhaltlich geprüft.
</details>

---

<p align="center">
  <img src="chat_waechter/icon.png" width="56" alt=""><br>
  <sub>Gebaut mit ❤️ für Familien · <a href="LICENSE">MIT-Lizenz</a> · Nicht verbunden mit WhatsApp, Meta, Anthropic, OpenAI oder Google</sub>
</p>
