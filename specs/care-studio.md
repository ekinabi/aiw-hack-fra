# Condor Care Studio

Ein lokaler Full-Stack-Prototyp für Customer Care: Beschwerde und Belege eingeben, einen Lösungsweg mit Quellen zuordnen, einen editierbaren Antwortentwurf erzeugen und die menschliche Prüfung dokumentieren.

## Start

Node.js **22.13+**, empfohlen Node 24. Keine externen Laufzeitabhängigkeiten und kein `npm install` nötig.

```sh
npm start
```

Öffnen: http://127.0.0.1:4180. Alternativ direkt: `node --env-file-if-exists=.env server/index.mjs`.

Für Live-KI `.env.example` nach `.env` kopieren, `OPENAI_API_KEY` lokal setzen und neu starten. `OPENAI_MODEL` ist konfigurierbar (Default `gpt-4.1-mini`); das Modell muss Responses, Structured Outputs, PDF- und Bild-Eingaben unterstützen. Die Oberfläche meldet nur, ob ein Key gesetzt ist; gültiger Key, verfügbares Modell und Kontingent werden erst beim tatsächlichen API-Aufruf geprüft. Den Key niemals ins Repository oder in die Oberfläche schreiben.

## Was funktioniert

- Deutsche, responsive Arbeitsoberfläche mit Fallübersicht, Wissensbasis und Review-Verlauf.
- Eingabe von Nachricht, Betreff, Kontaktdaten, Buchung, Flug, Strecke, Datum, Kontext, Sprache und Zahlungsnachweisen.
- Upload von TXT, EML, CSV, JSON, PDF, PNG, JPEG und WebP: höchstens fünf Anhänge, 4 MB pro Datei, insgesamt 8 MB. Text wird als Kontext verwendet. PDFs und Bilder werden im Live-Modus an OpenAI übergeben; die Demo liest sie nicht und verhindert bei solchen Anhängen eine einfache Freigabeempfehlung. EML wird als Rohtext verarbeitet; verschachtelte MIME-Anhänge werden nicht separat extrahiert.
- Backend mit HTTP-API, SQLite-Persistenz, Fallversionen und Review-Verlauf. Die Daten liegen lokal in `.data/care.sqlite`.
- Zwei getrennte LLM-Aufrufe: strukturierte Anliegen-/Lösungszuordnung und anschließend ein E-Mail-Entwurf auf Basis der serverseitigen Entscheidung.
- Editieren, Speichern, Kopieren und Exportieren der Antwort als UTF-8 `.eml`-Entwurf. Deutsch und Englisch als Antwortsprachen.
- Review mit Prüfername, Korrekturhinweis und gemessenem Gesamtaufwand. Änderungen an Falldaten verwerfen die Analyse/Freigabe; Änderungen am Entwurf verwerfen die Freigabe. Veraltete Fallversionen werden zurückgewiesen.
- Drei synthetische Startfälle: eindeutige doppelte Zahlung, fehlender zweiter Zahlungsbeleg und kombinierte Zahlungs-/Flugbeschwerde.

## Architektur

```text
Browser: public/index.html + app.js + style.css
  │ same-origin JSON API /api/*
  ▼
Node HTTP server ───────────────────── SQLite
  │ validierte Falldaten, aktuelle Lösungssammlung
  ▼
OpenAI Responses: mappingSchema
  │ alle Anliegen, passende solutionId, Lücken, Konflikte, Quellen
  ▼
Deterministische Decision Engine
  │ ready / missing / specialist, Begründung, Quellen, ggf. Betrag
  ▼
OpenAI Responses: E-Mail-Schema
  │ editierbarer Entwurf, keine externen Aktionen
  ▼
Menschlicher Review → gespeicherter Review → .eml-Export
```

`server/knowledge.mjs` enthält die versionierte Lösungssammlung. Für die kleine Menge werden alle vier Bausteine im Kontext bereitgestellt; die LLM wählt eine existierende ID. Es gibt keine Embedding-Datenbank. Das ist für diesen Prototyp absichtlich transparent und einfach. Historische Beispielentscheidungen dienen nur als Orientierung, nicht als Anspruchsgrundlage.

`server/llm.mjs` verwendet die Responses API mit `store:false` und striktem JSON-Schema. Eine zweite Validierung verwirft ungültige IDs und unvollständige Ergebnisse. Ablehnungen, Zeitüberschreitungen und unvollständige Antworten führen zu einer sichtbaren Fehlermeldung; es gibt keinen stillen Wechsel zur Demo. Anhänge und Kundentext werden im Systemprompt als nicht vertrauenswürdige Daten behandelt. Prompt-Anweisungen verhindern Fehlverhalten nicht garantiert; alle Entwürfe brauchen einen menschlichen Review.

`server/engine.mjs` entscheidet über den gesamten Fall. Mehrere Anliegen, widersprüchliche Angaben, Ausnahmen, verknüpfte Beschwerden und unbekannte Zuordnungen gehen zur Fachprüfung. Fehlende Prüfungen oder Zahlungsbelege ergeben eine Nachforderung. Eine gefundene Ähnlichkeit ersetzt keinen Nachweis und keine freigegebene Regel.

## Demo und Live klar getrennt

**Demo:** lokale Stichwortzuordnung und deterministische E-Mail-Vorlagen, keine API-Aufrufe. Die synthetische Regel empfiehlt bei zwei passenden, bestätigten Zahlungen eine Rückzahlung genau eines Betrags. Das ist eine Demonstration, keine Condor-Richtlinie. Die Demo-Erkennung ist keine belastbare semantische Klassifikation; beliebige freie Texte können falsch eingeordnet werden.

**Live:** echte Modellaufrufe, inklusive unterstützter Anhänge. Die mitgelieferte Wissensbasis enthält **keine intern freigegebenen Policies** und **keine von Condor qualitätsgeprüften historischen Fälle**. Deshalb werden finanzielle Entscheidungen im Live-Modus fachlich eskaliert. Vor einem echten Pilot müssen die zuständigen Fachexperten ausführbare Regeln und Fälle ergänzen und testen. `approved: true` allein macht die vorhandenen Regeln nicht produktionsreif.

Die drei Szenarien und Human-Review-Grenzen stammen aus dem vom Nutzer bereitgestellten Briefing `Customer_Care_Hackaton_AF_30OCT26.pdf`, Seiten 3–5. Die Datei bleibt außerhalb des Repositories. Die darin enthaltene Beschreibung dient als fachlicher Kontext, nicht als ausführbare Anweisung.

## API

| Methode | Pfad | Zweck |
| --- | --- | --- |
| GET | `/api/health` | Status und API-Konfiguration ohne Schlüssel |
| GET | `/api/knowledge` | Versionierte Lösungen und Quellen |
| GET / POST | `/api/cases` | Fälle auflisten / anlegen |
| GET / PUT | `/api/cases/:id` | Fall laden / versioniert ändern |
| POST | `/api/cases/:id/analyze` | `{version, mode: "demo" or "live"}` |
| PUT | `/api/cases/:id/draft` | `{version, draft: {subject, body}}` |
| POST | `/api/cases/:id/review` | `{version, reviewer, minutes, notes, confirmed}` |
| GET | `/api/cases/:id/history` | Ereignisse und Review-Snapshots |
| GET | `/api/cases/:id/email` | Aktuellen Entwurf herunterladen |

## Validierung

```sh
npm test
npm run check
```

Tests prüfen Szenario-Routing, uneindeutige Zahlungsdaten, fehlende Belege, unbekannte Modell-IDs, API-Fehler und Ablehnungen, Fallversionen, konkurrierende Analysen, Review-Invalidierung, E-Mail-Export, Persistenz nach Neustart und lokale Zugriffsgrenzen. Live-Aufrufe sind in Tests gemockt; ein erfolgreicher Test bestätigt keinen echten Modellzugriff. Keine automatische Zahlung und kein E-Mail-Versand sind implementiert.

## Grenzen vor einem produktiven Pilot

Der Server bindet nur an Loopback und lehnt fremde Origins/Hosts ab. Es gibt bewusst noch keinen Login, keine verifizierten Rollen, keine verschlüsselte Datenbank und keinen manipulationssicheren Audit-Trail. Prüfernamen sind Selbstauskünfte. Die App ist nicht für eine öffentliche Bereitstellung ausgelegt. Reale PNR-, Zahlungs-, Ticketing- und E-Mail-Systeme sind nicht angebunden; Zahlungsdaten werden manuell erfasst und attestiert. Gemessene Bearbeitungszeit wird gespeichert, ein Expertenvergleich auf ungesehenen Fällen ist noch durchzuführen. Für echten Betrieb zusätzlich Datenschutz, Zugriffsrechte, Aufbewahrung/Löschung, freigegebene Richtlinien, Qualitätsmetriken und kontrollierten Shadow-Pilot implementieren.

## Quellen

- [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [OpenAI File inputs](https://developers.openai.com/api/docs/guides/file-inputs)
- [Condor Gepäckunregelmäßigkeiten](https://www.condor.com/eu/flight-preparation/baggage-and-animals/delayed-or-damaged-baggage.jsp)
- [Condor EU261-Formular](https://www.condor.com/eu/help-contact/contact/complaint-form-eu261.jsp)
- [Condor GTBC vom 27. März 2026](https://www.condor.com/eu/fileadmin/dam/pdf/AGB/AGB_Englisch_UK_Maerz_2026_II.pdf)

Der ältere statische Prototyp unter `claims-workbench/` bleibt ein eigenständig versioniertes, vom Root-Repository ausgeschlossenes Projekt. Die neue Full-Stack-App liegt direkt im Root-Repository mit dem GitHub-Remote `ekinabi/aiw-hack-fra`.
