# Condor Customer Care — zwei Apps, ein Case-Workflow

Stand: 30. Oktober 2026. Umsetzung des vom Nutzer beschriebenen Zwei-App-Modells und des bereitgestellten Prozessdiagramms `mermaid-diagram.png`. Referenzdateien bleiben außerhalb des Repositorys.

## Start und Aufbau

Node.js 24. `npm start` startet zwei lokale HTTP-Listener für lokale Entwicklung:

- `http://127.0.0.1:4181`: Kunden-App unter `apps/customer/`.
- `http://127.0.0.1:4180`: Mitarbeiter-App unter `apps/internal/`.
- `apps/shared/`: gemeinsame Condor-Tokens, Grundelemente und Dateieingabe.
- `server/`: HTTP-APIs, SQLite-Speicher, Intake, automatische Job-Queue, LLM-Anbindung und Regeln.

Ports sind über `PORT` und `CUSTOMER_PORT` konfigurierbar. SQLite liegt standardmäßig in `.data/care.sqlite`; `DATABASE_PATH` kann den Ort ändern. `.env.example` dokumentiert die Variablen. `OPENAI_API_KEY` und optional `OPENAI_MODEL` aktivieren die Live-KI. Ohne Key ist die Verarbeitung eine klar gekennzeichnete lokale Demo.

## Hosting auf Vercel

Für Vercel gibt es einen Function-Adapter und Neon/Postgres-Speicherung. Kunden-App: `/`; Mitarbeiter-App und ihre APIs: `/internal/` mit verpflichtendem Basic-Zugang. Die lokale SQLite-Datenbank bleibt erhalten. Einrichtung, Unterschiede und Grenzen sind in [vercel-deployment.md](vercel-deployment.md) beschrieben.

## Kundeneingang

Nur Nachricht oder Datei und Kontakt-E-Mail sind erforderlich. Name und Buchung sind optional. Unterstützt werden TXT, EML, CSV, JSON, PDF, PNG, JPEG und WebP. Maximal fünf Dateien je Einreichung. Fotos bis 20 MB werden im Browser verkleinert; Originaldateien eines Falls zusammen höchstens 50 MB. Andere Dateiformate maximal 4 MB. Die aufbereitete Übertragung bleibt auf 8 MB je Einreichung begrenzt. Texte maximal 100.000 Zeichen je Datei. Ein Fall kann nach Antworten bis zu zehn Dateien / 16 MB und 40.000 Zeichen Nachrichten enthalten. Andere Formate werden sichtbar abgewiesen; universelle Dateierkennung ist nicht implementiert.

JSON wird syntaktisch geparst, CSV in Zeilen und Spalten gelesen. Text wird als Kontext verwendet. PDFs und Bilder werden im Live-Modus als multimodale Eingaben an die Responses API übergeben. Im Demo-Modus werden sie als ungelesen markiert und erfordern eine Übergabe. EML wird als Rohtext verarbeitet; verschachtelte MIME-Anhänge werden nicht gesondert extrahiert. Extrahierte Buchungsangaben bleiben unbestätigte Kundenangaben. Kundendaten können keine Verifikationsflags, Reviews oder Freigaben setzen.

## Automatischer Ablauf

1. Nachricht und Anhänge speichern; Annahme sofort bestätigen.
2. Einlesen und normalisieren. Lesefehler dokumentieren.
3. Alle Anliegen identifizieren und mit hinterlegten Lösungen sowie qualitätsfreigegebenen Referenzfällen abgleichen.
4. Vollständigkeit, Widersprüche, Umfang und aktuelle Regeln prüfen.
5. Empfehlung und Antwortentwurf erzeugen.
6. Je nach Ergebnis automatisch weiterarbeiten oder den gesamten Fall übergeben.

Zustände: `queued → reading → matching → checking → drafting`. Danach:

- `waiting_customer`: eine gezielte Nachforderung wurde im Demo-Postfach bereitgestellt. Eine authentisierte Kundenantwort ergänzt denselben Fall und stellt ihn erneut in die Queue.
- `needs_human`: Konflikte, komplexe Fälle, offene interne Prüfungen, schwache Zuordnung oder fehlende freigegebene Richtlinien. Die Empfehlung, Quellen und Antwort liegen bereit.
- `failed`: technischer Fehler. Die Automatik stoppt sichtbar. Erneuter Versuch oder manuelle Übernahme sind möglich; keine stille Demo-Umschaltung nach Live-Fehlern.
- `manual`: Mitarbeiter hat den Fall übernommen. Antwort bearbeiten, Rückfrage zustellen oder eskalieren.
- `quality_review`: eine Antwort wurde im lokalen Postfach bereitgestellt; fachliche Qualitätsprüfung steht aus.
- `closed`: Qualitätsreview abgeschlossen, Ergebnis entweder als Referenz freigegeben oder ausschließlich im Verlauf behalten.

Die Queue läuft auf dem Server, nicht im Browser. Einfache Fälle werden ohne Klick verarbeitet. Checkpoints, Zeitpunkte und Fehler stehen in SQLite; noch laufende Jobs werden beim Neustart wieder aufgenommen. Pro Fall verhindert eine Sperre konkurrierende Verarbeitung. Versionen schützen manuelle Aktionen vor veralteten Daten. Fortschritt in der Mitarbeiter-App wird alle 1,5 Sekunden vom Server gelesen, ohne fiktive Laufzeiten oder animierte Erfolgsmeldungen. Es wird sequenziell verarbeitet; für einen Produktionsbetrieb wären belastbare Job-Leases und ein separater Worker nötig.

## Versand, Freigaben und Lernschleife

Der Zustelladapter ist ein **lokales Demo-Postfach**. Er speichert die Nachricht im Fall und macht sie ausschließlich mit dem zugehörigen zufälligen Übermittlungsschlüssel in der Kunden-App sichtbar. Kein SMTP, keine externe E-Mail und keine Zahlung werden ausgelöst. Bereits angenommene Einreichungen und Kundenantworten werden über IDs dedupliziert. Kundenschlüssel werden nicht an das LLM übergeben.

Demo-Fälle können die automatische Antwort bzw. eine vorgegebene gezielte Nachforderung demonstrieren. Im Live-Modus enthalten die mitgelieferten Lösungen keine intern freigegebenen Finanzregeln; entsprechende Entscheidungen werden an Menschen übergeben. Fehlende Informationen werden vor einer Anspruchsentscheidung behandelt. Live-Nachforderungen benötigen derzeit menschliche Freigabe. Ein ähnlicher Referenzfall darf keine Richtlinie ersetzen.

Bei Übernahme eines fehlgeschlagenen Falls wird eine konservative manuelle Textvorlage erstellt. Reviews speichern Wortlaut, Prüfername, Korrektur und Bearbeitungsaufwand. Ein Qualitätsreview muss ausdrücklich `approve` oder `history_only` wählen und begründen. Nur `approve` schreibt einen Fall mit Ergebnis, Antwort, extrahierten Angaben, Korrekturhinweisen, Quellen und Qualitätsbegründung in `reference_cases`. Diese Informationen fließen in folgende LLM-Zuordnungen ein, erteilen aber keine neuen Zahlungsrechte. Synthetische Referenzen bleiben als solche gekennzeichnet. Die lokale Referenzbibliothek anonymisiert Inhalte noch nicht automatisch.

## APIs und Grenzen

Kunden-Listener: `POST /api/intake`, `POST /api/customer/status`, `POST /api/customer/reply`. Die Postfach-Endpunkte erfordern Fall-ID und zufälligen Übermittlungsschlüssel; sie liefern nur kundensichtbare Nachrichten. `/api/cases`, Regeln, Referenzen und Reviews sind auf diesem Listener gesperrt. Wiederherstellung eines verlorenen Postfachschlüssels ist im Prototyp nicht implementiert.

Mitarbeiter-Listener: Fallliste und Detail, History, Anhänge, `.eml`-Export, Wissensbasis, Referenzen sowie `POST /api/cases/:id/{claim,retry,review,quality,escalate}` und `PUT .../draft`. Ältere interne Analyse-/Edit-Endpunkte bleiben für Kompatibilität verfügbar. Der Kunden-Listener bietet sie nicht an.

Beide Listener binden ausschließlich Loopback und prüfen Host/Origin. Das ist **keine produktive Mitarbeiter-Authentifizierung**. Vor externer Bereitstellung werden Rollen, verifizierte Identitäten, sichere Sessionverwaltung, Datenschutz-/Aufbewahrungsregeln, Verschlüsselung und ein manipulationssicherer Audit-Trail benötigt. Prüfernamen sind im lokalen Prototyp Selbstauskünfte. Buchungs- und Zahlungsledger sind noch nicht integriert.

## Validierung

`npm test` führt die vorhandenen Prüfungen, zwei Hosting-Checks und drei gezielte Workflow-Checks aus: getrennte Kunden-API, idempotente Einreichung, Rückfrage-/Antwortschleife, menschliche Übernahme, Qualitätsfreigabe und Referenz-Ausschluss sowie nicht lesbare / strukturierte Eingaben. `npm run check` prüft JavaScript-Syntax. Live-API-Aufrufe werden ohne konfigurierten Schlüssel nicht als getestet bezeichnet.

## Quellen

- [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [OpenAI File inputs](https://developers.openai.com/api/docs/guides/file-inputs)
- [Condor Gepäckunregelmäßigkeiten](https://www.condor.com/eu/flight-preparation/baggage-and-animals/delayed-or-damaged-baggage.jsp)
- [Condor EU261-Formular](https://www.condor.com/eu/help-contact/contact/complaint-form-eu261.jsp)
- [Condor GTBC vom 27. März 2026](https://www.condor.com/eu/fileadmin/dam/pdf/AGB/AGB_Englisch_UK_Maerz_2026_II.pdf)
- Gemeinsame Gestaltung: [ui-design.md](ui-design.md).

## Korrigierte Demo-Automatik

Die Workflow-Engine verwendet `simulation-workflow-2`, unabhängig vom KI-Modus (`live` oder lokale Stichwort-Demo). Kunden müssen keine internen Prüfbestätigungen erfüllen. Live-KI extrahiert Zahlungsnachweise mit Transaktions-ID, Buchung, Leistung, Betrag, Währung und einer nachvollziehbaren Quelle; JSON-Zahlungsnachweise können auch lokal gelesen werden. Diese Angaben werden nicht als verifizierte Ledgerdaten gespeichert.

- `missing`: exakte Kundenangaben automatisch im Demo-Postfach anfordern, `waiting_customer`; eine Antwort setzt denselben Fall fort. Nach drei erfolglosen Rückfragen folgt eine menschliche Klärung.
- `ready`: zwei unterschiedliche, übereinstimmende Zahlungsnachweise derselben Buchung/Leistung bis 500 EUR erlauben einen simulierten Erstattungsvorschlag. Andere klare Kategorien erhalten eine informative Standardantwort, keine finanzielle Zusage. Danach Qualitätsreview.
- `specialist`: widersprüchliche, mehrdeutige, verknüpfte oder unbekannte Fälle, frühere Erstattung, Ausnahme oder ungelesene Binärdateien ohne Live-KI. Fehlende Belege allein sind kein Spezialistenfall.

Die echten Freigabeflags der Wissensbasis bleiben unverändert. `decide()` bleibt für den alten Analyse-Endpunkt streng; der aktuelle Workflow nutzt `workflowDecision()`. Es werden ausschließlich Nachrichten im Demo-Postfach erzeugt. Referenzen aus dieser Ausführung sind synthetisch gekennzeichnet. Alte unübernommene `needs_human`-Fälle werden beim Laden der Vorgänge einmalig neu bewertet (höchstens zwei zugleich); manuell übernommene oder bereits geprüfte Fälle bleiben erhalten.

Geprüft: 28 gezielte Engine-/API-/Workflow-Tests, Browserablauf Eingang → Rückfrage → JSON-Belege nachreichen → automatische Antwort sowie echte Live-KI-Auswertung mit `gpt-6.1-terra` für vollständige, unvollständige und komplexe Fälle.

Pitch-Szenario: `My bag is damaged.` mit Kontakt-E-Mail genügt für eine automatische, nicht finanzielle Gepäckschadens-Eingangsbestätigung. Keine Buchung oder PIR ist für diesen Erfassungsschritt erforderlich. Der Antworttext erscheint ausschließlich intern; die Kundenansicht zeigt Bestätigung und Referenz. Andere Fälle behalten bei fehlenden Angaben ihr Rückfrageformular. Die lokale Zuordnung erkennt auch `bag`, `suitcase`, `Koffer`, `broken` und `kaputt`. Bei einem technischen KI-Fehler darf ausschließlich diese eindeutige Textmeldung regelbasiert bestätigt werden; der Verlauf kennzeichnet den Fallback und es wird keine KI-Auswertung vorgetäuscht.
