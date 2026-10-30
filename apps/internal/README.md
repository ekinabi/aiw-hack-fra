# Interner Mitarbeiterbereich

Hier entstehen Oberflächen und Arbeitsabläufe für interne Mitarbeiter. Technologie und Umsetzung werden anhand der Anforderungen in `specs/` festgelegt.

## Condor Care Studio

Die Mitarbeiter-App wird hier implementiert und standardmäßig auf Port 4180 ausgeliefert:

- `index.html`, `app.js`, `style.css`: Workflow-Monitor, Ausnahme-Warteschlange, manuelle Übernahme, Antwortprüfung, Qualitätsreview und Referenzbibliothek.
- [`../shared/`](../shared/): gemeinsame Condor-Tokens, UI-Grundelemente und Hilfsfunktionen.
- [`server/`](../../server/): HTTP-API, LLM-Zuordnung, regelbasierte Entscheidung und SQLite-Persistenz.
- [`tests/`](../../tests/): vorhandene Prüfungen der Entscheidungslogik und API.

Vom Repository-Root mit `npm start` starten. Die Kunden-App läuft separat auf Port 4181. Details: [Care-Studio-Spezifikation](../../specs/care-studio.md). Der interne Listener ist ausschließlich lokal gebunden; vor externem Einsatz werden authentifizierte Mitarbeiterrollen benötigt.
