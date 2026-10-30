# Condor Customer Care auf ChatGPT Sites

Seit 30. Oktober 2026 ist zusätzlich zur lokalen App eine separate Sites-Version veröffentlicht:

- Gemeinsame App: https://condor-care-ekin-1030.statworx-par-2884.chatgpt.site/
- Direkt zur Mitarbeiteransicht: https://condor-care-ekin-1030.statworx-par-2884.chatgpt.site/#workbench
- Site-ID: `appgprj_6ae4981feb048191bdd1c027165ff3bb`

Die Site ist über ihre bestehende Sites-Freigabe zugänglich (aktuell Workspace), mit ChatGPT-Anmeldung. Oben rechts wechselt „Kunde | Mitarbeiter“ ohne Seitenwechsel zwischen zwei getrennten Experiences. Erststart ist die Kundenansicht; danach wird die zuletzt verwendete Rolle lokal gemerkt. Formulare, Anhänge, Fallauswahl und ungespeicherte Antwortentwürfe bleiben beim Rollenwechsel erhalten. Beide Oberflächen und die internen Fall-APIs sind für die freigegebenen Personen erreichbar. Der Profilwechsel ist ausschließlich eine Demo-Funktion ohne Benutzerverwaltung oder rollenbasierte Zugriffskontrolle.

Ein HTML-Einstieg und `apps/kiosk/app.js` laden die Kunden- und Mitarbeitermodule in getrennte Shadow-DOM-Bereiche derselben Seite. Es werden keine separaten Sites, Browserfenster oder eingebetteten Seiten benötigt. `/internal` leitet auf `/#workbench` um. Die Module sprechen explizit `/customer/api/…` und `/internal/api/…` an; bisherige Kunden-API-Pfade bleiben kompatibel.

## Architektur und Daten

Die Portierung basiert auf GitHub-Commit `af579c2`. Vinext stellt `/` und `/internal` bereit; die vorhandene Fall-, Entscheidungs- und Workflow-Logik läuft in einem Cloudflare Worker. D1 (`DB`) speichert Fälle, Ereignisse und freigegebene Referenzen. R2 (`BUCKET`) speichert Anhänge; Downloads laufen durch die angemeldete App. Fotos dürfen vor der Aufbereitung bis zu 20 MB je Bild groß sein; alle Originaldateien eines Falls einschließlich Nachreichungen zusammen höchstens 50 MB. Der Browser verkleinert große JPG-, PNG- und WebP-Fotos auf höchstens 3072 Pixel an der längsten Seite und kodiert sie als JPEG mit begrenzter Dateigröße. Nur diese aufbereitete Fassung wird gespeichert und ausgewertet. PDF und Textformate bleiben auf 4 MB je Datei begrenzt. Pro Einreichung sind fünf Dateien möglich. Für den begrenzten Worker-Speicher gelten zusätzlich 8 MB aufbereitete Anhänge je Einreichung und 16 MB je Fall.

`OPENAI_API_KEY` ist als geschütztes Sites-Secret hinterlegt; `OPENAI_MODEL` ist `gpt-6.1-terra`. Schlüssel stehen weder in Quellcode noch Deployment-Archiv. Lokale Daten und `.env` wurden nicht übernommen. Die Site initialisiert drei synthetische Beispielfälle. Audio-Eingabe ist noch nicht implementiert.

Die Verarbeitung bleibt innerhalb des aktiven HTTP-Requests, damit Worker-Hintergrundlimits den Ablauf nicht abbrechen. Die Eingangsbestätigung kann daher auf die Modellantwort warten. Unterbrochene Fälle können im Mitarbeiterbereich erneut gestartet werden. Antworten werden ausschließlich im Prototyp-Postfach zugestellt; es werden keine externen E-Mails oder Zahlungen ausgelöst.

## Quellcode und weitere Änderungen

Die Sites-Version hat ein eigenes, von Sites verwaltetes Quellcode-Repository. Der aktuelle lokale Checkout liegt im ignorierten `tmp/condor-care-sites/`; er ist nicht Teil dieses GitHub-Repositories. Maßgeblich für Wiederherstellung und weitere Veröffentlichung ist das Sites-Repository über die oben genannte Site-ID und den Sites-Skill. Die App nicht erneut registrieren.

GitHub bleibt die Quelle der lokalen Node/SQLite-App. Änderungen an deren Geschäftslogik oder Oberflächen werden noch nicht automatisch in die Sites-Version übertragen. Bei weiterer Entwicklung die betroffenen Module bewusst abgleichen. Der Sites-Adapter liegt dort in `app/[[...path]]/route.ts`, `lib/care/http-app.mjs` und `lib/care/d1-store.mjs`.

Für Sites-Änderungen: bestehenden Quellcode mit dem Sites-Source-Helper öffnen, anpassen, gezielt prüfen, bauen, mit demselben Helper pushen und paketieren, anschließend über Sites veröffentlichen. Die bestehende Freigabe erhalten. Secrets nur über Sites-Umgebungsvariablen ändern.

## Prüfung der Portierung

Der Produktionsbuild ist erfolgreich. Kundeneingang und Kundenantwort wurden in der lokalen Sites-Vorschau geprüft. Ein gezielter Speichertest prüft 2-MB-Anhänge im Objektspeicher, Wiederladen, die Erkennung wiederholter Übermittlungen und den Schutz freigegebener Referenzen gegen veraltete Qualitätsreviews. Sites hat die Veröffentlichung erfolgreich bestätigt; die Live-URL zeigt die erwartete ChatGPT-Anmeldung. Ein angemeldeter Live-Durchlauf auf der Site steht noch aus.

Die gemeinsame Oberfläche wurde bei 1440 px und 375 px geprüft: Rollenwechsel, gemerkte Rolle bei erneutem Öffnen, Tastaturfokus, Kundeneingabe und Erhalt ungespeicherter Mitarbeiterentwürfe. Der zusätzliche Kiosk-Smoke-Test prüft beide Ansichtsvorlagen und die getrennten API-Namensräume auf einem lokalen Listener.

Die Fotogrenzen wurden mit einer synthetischen 12-Megapixel-JPEG-Datei (6,4 MB), einer gültigen 20-MB-Datei und der Ablehnung von 20 MB + 1 Byte im Browser geprüft. Zwei große Fotos wurden zusammen gespeichert und im Mitarbeiterbereich wieder geladen. Die 50-MB-Grenze zählt Nachreichungen mit; abgewiesene Nachreichungen verändern die bestehenden Anhänge nicht.

Die Engine nutzt seit der Reparatur `simulation-workflow-2`; die Regeln und der geprüfte Rückfrage-/Antwortablauf stehen in `care-studio.md`. Die Demo-Ausführung funktioniert auch mit Live-KI. Es wurden keine echten Condor-Zahlungsrichtlinien freigegeben.
