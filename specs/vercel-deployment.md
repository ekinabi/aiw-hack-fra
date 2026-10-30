# Vercel + Neon: Bereitstellung

Der frühere Stand war ein lokaler Node-Server mit SQLite. Ein reiner Upload der HTML-Dateien liefert keine API; ein falsches Ausgabeverzeichnis führt zu `404 NOT_FOUND`. Dieser Stand enthält einen Vercel-Build, API-Routing und dauerhafte Speicherung in Neon/Postgres.

## Einmalige Einrichtung in Vercel

1. Das bestehende GitHub-Projekt `ekinabi/aiw-hack-fra` verwenden, Branch `main`. **Root Directory: Repository-Wurzel (`.`), nicht `public`, `apps/customer` oder `apps/internal`.** Framework Preset: **Other**. Die versionierte `vercel.json` setzt Build Command und Output Directory (`dist`). Node-Version: **24.x**.
2. Unter **Storage / Marketplace** eine **Neon Postgres**-Datenbank mit dem Projekt verbinden. Den Connection String als serverseitige Variable **`DATABASE_URL`** für die benötigten Umgebungen (Production und ggf. Preview) bereitstellen. Keine Datenbank-Zugangsdaten in Browsercode oder Git eintragen.
3. **`INTERNAL_USERNAME`** und **`INTERNAL_PASSWORD`** in Vercel setzen. Einen langen zufälligen Passwortwert wählen. Ohne diese Werte bleibt der Mitarbeiterbereich gesperrt.
4. Optional **`OPENAI_API_KEY`**, **`OPENAI_MODEL`** (Standard `gpt-4.1-mini`) und **`SEED_DEMO_CASES=true`** für die synthetischen Beispiele setzen. Ohne OpenAI-Key funktioniert die lokale Regel-Demo auch auf Vercel; Bild-/PDF-Auswertung braucht den Key.
5. Den neuesten Commit erneut deployen. Neue Umgebungsvariablen werden erst mit einem neuen Deployment aktiv. Für Production und Preview getrennte Datenbanken/Neon-Branches verwenden, wenn ihre Daten getrennt bleiben sollen.

`pnpm install` und `pnpm build` bzw. `npm run build` erzeugen die öffentliche Kunden-App in `dist/`. Der Install Command pinnt pnpm und installiert das Lockfile. Der Build benötigt weder Datenbankverbindung noch API-Key. Tabellen und Indizes werden beim ersten API-Aufruf idempotent erstellt; der Datenbanknutzer braucht hierfür DDL-Rechte.

## Adressen

- `/`: Kunden-App; öffentliche, reduzierte Eingabe.
- `/internal/`: Mitarbeiter-App mit HTTP-Basic-Zugang über HTTPS.
- `/api/health`: Kunden-API; liefert JSON bei konfigurierter Datenbank.
- `/internal/api/health`: Mitarbeiter-API; verlangt denselben Mitarbeiterzugang.

Der Mitarbeiterbereich und sämtliche internen APIs werden durch dieselbe Funktion geschützt. Kundenzugriffe auf `/api/cases` bleiben gesperrt. Basic Auth ist ein geteilter Prototyp-Zugang, keine persönliche Rollenverwaltung. Kundennachrichten sind zusätzlich an den zufälligen Fall-Schlüssel gebunden.

## Speicherung und Verarbeitung

Vercel verwendet `api/dispatch.mjs` statt dauerhaft lauschender HTTP-Server. `server/postgres-store.mjs` speichert Fälle, Nachrichten, Prüfhistorie und freigegebene Referenzen in Neon. Lokale Entwicklung mit `npm start` bleibt bei SQLite auf Ports 4180/4181; vorhandene lokale Daten werden nicht automatisch in die Cloud kopiert.

Optimistische Versionsprüfungen verhindern das Überschreiben konkurrierender Änderungen. Die Einreichungs-ID ist in Postgres eindeutig. Qualitätsentscheidung und Aufnahme/Ausschluss aus der Referenzbibliothek sind atomar. `waitUntil` hält die Verarbeitung nach der Empfangsbestätigung am Leben. Die Function ist auf 300 Sekunden begrenzt (Fluid Compute); ein nicht abgeschlossener Durchlauf wird nach Ablauf seiner 330-Sekunden-Sperre beim nächsten Öffnen/Aktualisieren der Mitarbeiter-Fallliste als unterbrochen markiert. Danach sind Wiederholung oder manuelle Übernahme möglich. Dies ist eine Prototyp-Verarbeitung innerhalb einer Function, kein unbegrenzt laufender Jobdienst.

In der gehosteten Demo sind **2 MB Unterlagen pro Fall insgesamt** erlaubt, einschließlich späterer Antworten. Die kleinere Grenze berücksichtigt Vercels 4,5-MB-Limit für Function-Anfragen und -Antworten und die Base64-Kodierung. Lokal gelten weiterhin die bisherigen Uploadgrenzen. Für größere Unterlagen wäre direkter Objekt-Storage-Upload nötig.

Zustellung bleibt im Demo-Postfach. Es gibt keinen externen E-Mail-Versand und keine Zahlungsanbindung. Bei aktiviertem OpenAI-Key werden die zur Bearbeitung benötigten Falldaten an OpenAI übergeben; Datenbank-Zugang und Postfachschlüssel werden nicht mitgesendet.

## Fehler zuordnen

| Fehler | Prüfen |
| --- | --- |
| `404 NOT_FOUND` auf `/` | Neuester Commit deployt? Repository-Wurzel gewählt? Build erfolgreich, `dist/index.html` erzeugt? |
| HTML statt JSON bei `/api/health` | Root Directory und `vercel.json` prüfen; keine alte SPA-Rewrite-Regel aus einem früheren Deployment verwenden. |
| `503` mit `DATABASE_URL` | Neon verbinden, Variable für die richtige Umgebung setzen, redeployen. |
| `503` Datenbank nicht erreichbar | Vollständigen Neon-Connection-String, Netzwerk-/Neon-Status und DDL-Rechte prüfen. |
| `401` unter `/internal/` | Mit den konfigurierten Mitarbeiterdaten anmelden. |
| `503` Mitarbeiterzugang fehlt | Beide `INTERNAL_*`-Variablen setzen und redeployen. |
| `413` | Weniger/kleinere Anhänge; insgesamt maximal 2 MB in der gehosteten Demo. |

## Geprüft und noch offen

Build und bestehende lokale Tests sowie zwei gezielte Hosting-Checks: Postgres-SQL mit PGlite, eindeutige Einreichungen, Versionskonflikte, atomare Qualitätsentscheidungen, geschützte interne Routen, Vercel-kompatible JSON-Bodies und JSON-Konfigurationsfehler. PGlite prüft die SQL-Semantik lokal; eine tatsächliche Neon-Netzwerkverbindung und das Vercel-Deployment sind ohne Projektzugang/Verbindungsdaten noch nicht verifiziert.

Quellen: [Vercel und SQLite](https://vercel.com/kb/guide/is-sqlite-supported-in-vercel), [Vercel-Konfiguration](https://vercel.com/docs/project-configuration/vercel-json), [Function-Limits](https://vercel.com/docs/functions/limitations), [waitUntil](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package), [Neon HTTP Driver](https://neon.com/docs/serverless/serverless-driver).
