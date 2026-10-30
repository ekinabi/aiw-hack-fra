# Interner Mitarbeiterbereich

Hier entstehen Oberflächen und Arbeitsabläufe für interne Mitarbeiter. Technologie und Umsetzung werden anhand der Anforderungen in `specs/` festgelegt.

## Condor Care Studio

Der importierte Full-Stack-Prototyp gehört zu diesem Bereich. Seine bestehende Implementierung liegt zunächst im Repository-Root:

- [`public/`](../../public/): Oberfläche zur Fallbearbeitung, Wissensbasis, Antwortentwurf und Review.
- [`server/`](../../server/): HTTP-API, LLM-Zuordnung, regelbasierte Entscheidung und SQLite-Persistenz.
- [`tests/`](../../tests/): vorhandene Prüfungen der Entscheidungslogik und API.

Vom Repository-Root mit `npm start` starten. Details: [Care-Studio-Spezifikation](../../specs/care-studio.md). Der Kundenbereich bleibt separat; diese Oberfläche ist ein lokales Werkzeug für Mitarbeiter.
