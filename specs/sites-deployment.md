# Condor Customer Care auf ChatGPT Sites

Seit 30. Oktober 2026 ist zusätzlich zur lokalen App eine separate Sites-Version veröffentlicht:

- Kunden-App: https://condor-care-ekin-1030.statworx-par-2884.chatgpt.site/
- Mitarbeiter-App: https://condor-care-ekin-1030.statworx-par-2884.chatgpt.site/internal
- Site-ID: `appgprj_6ae4981feb048191bdd1c027165ff3bb`

Die Site ist für die in Sites freigegebenen Teammitglieder zugänglich (bei Veröffentlichung Ekin und Michael), mit ChatGPT-Anmeldung. Beide Oberflächen und die internen Fall-APIs sind für diese Personen erreichbar. Es gibt noch keine getrennten Kunden- und Mitarbeiterrollen innerhalb der Site. Vor einer Freigabe an echte Kunden muss diese Zugriffstrennung ergänzt werden.

## Architektur und Daten

Die Portierung basiert auf GitHub-Commit `af579c2`. Vinext stellt `/` und `/internal` bereit; die vorhandene Fall-, Entscheidungs- und Workflow-Logik läuft in einem Cloudflare Worker. D1 (`DB`) speichert Fälle, Ereignisse und freigegebene Referenzen. R2 (`BUCKET`) speichert Anhänge; Downloads laufen durch die angemeldete App. Die Eingabe ist auf insgesamt 2 MB Anhänge pro Fall begrenzt, einschließlich nachgereichter Dateien.

`OPENAI_API_KEY` ist als geschütztes Sites-Secret hinterlegt; `OPENAI_MODEL` ist `gpt-6.1-terra`. Schlüssel stehen weder in Quellcode noch Deployment-Archiv. Lokale Daten und `.env` wurden nicht übernommen. Die Site initialisiert drei synthetische Beispielfälle. Audio-Eingabe ist noch nicht implementiert.

Die Verarbeitung bleibt innerhalb des aktiven HTTP-Requests, damit Worker-Hintergrundlimits den Ablauf nicht abbrechen. Die Eingangsbestätigung kann daher auf die Modellantwort warten. Unterbrochene Fälle können im Mitarbeiterbereich erneut gestartet werden. Antworten werden ausschließlich im Prototyp-Postfach zugestellt; es werden keine externen E-Mails oder Zahlungen ausgelöst.

## Quellcode und weitere Änderungen

Die Sites-Version hat ein eigenes, von Sites verwaltetes Quellcode-Repository. Der aktuelle lokale Checkout liegt im ignorierten `tmp/condor-care-sites/`; er ist nicht Teil dieses GitHub-Repositories. Maßgeblich für Wiederherstellung und weitere Veröffentlichung ist das Sites-Repository über die oben genannte Site-ID und den Sites-Skill. Die App nicht erneut registrieren.

GitHub bleibt die Quelle der lokalen Node/SQLite-App. Änderungen an deren Geschäftslogik oder Oberflächen werden noch nicht automatisch in die Sites-Version übertragen. Bei weiterer Entwicklung die betroffenen Module bewusst abgleichen. Der Sites-Adapter liegt dort in `app/[[...path]]/route.ts`, `lib/care/http-app.mjs` und `lib/care/d1-store.mjs`.

Für Sites-Änderungen: bestehenden Quellcode mit dem Sites-Source-Helper öffnen, anpassen, gezielt prüfen, bauen, mit demselben Helper pushen und paketieren, anschließend über Sites veröffentlichen. Die bestehende Freigabe erhalten. Secrets nur über Sites-Umgebungsvariablen ändern.

## Prüfung der Portierung

Der Produktionsbuild ist erfolgreich. Kundeneingang und Kundenantwort wurden in der lokalen Sites-Vorschau geprüft. Ein gezielter Speichertest prüft 2-MB-Anhänge im Objektspeicher, Wiederladen, die Erkennung wiederholter Übermittlungen und den Schutz freigegebener Referenzen gegen veraltete Qualitätsreviews. Sites hat die Veröffentlichung erfolgreich bestätigt; die Live-URL zeigt die erwartete ChatGPT-Anmeldung. Ein angemeldeter Live-Durchlauf auf der Site steht noch aus.
