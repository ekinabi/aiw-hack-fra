# AIW Hack Frankfurt

Projekt-Repository: https://github.com/ekinabi/aiw-hack-fra

## Status

**Condor Customer Care** ist eine gemeinsame Demo-App mit zwei getrennten Ansichten: einer reduzierten Kunden-Eingabe und einem internen Workflow-Monitor. Oben rechts wechselt „Kunde | Mitarbeiter“ zwischen beiden Experiences. Beschwerden durchlaufen automatisch Eingang, Auswertung, Referenzabgleich und Antworterstellung. Rückfragen, menschliche Übernahme und Qualitätsreview folgen dem vereinbarten Case-Workflow. Node.js, SQLite und eine optionale OpenAI-Anbindung laufen lokal.

## Care Studio starten

Voraussetzung: Node.js 24. Für Hosting und Prüfungen zunächst `pnpm install` ausführen. Der lokale Server bleibt ohne Cloud-Zugang nutzbar.

```sh
npm start
```

Die gemeinsame Demo-App ist unter http://127.0.0.1:4180 erreichbar. Beim ersten Aufruf startet sie als Kunde, danach merkt sie sich die zuletzt gewählte Rolle. Eingaben, Anhänge und geöffnete Fälle bleiben beim Umschalten erhalten. Der Profilwechsel ist eine Demo-Funktion ohne Benutzerverwaltung. Die bisherige separate Kundenansicht unter http://127.0.0.1:4181 bleibt ebenfalls erreichbar; ihr Listener stellt keine internen Fall-, Regel- oder Review-APIs bereit.

Ohne API-Key läuft der gekennzeichnete Demo-Modus. Für die Live-KI `.env.example` nach `.env` kopieren, `OPENAI_API_KEY` setzen und neu starten. Die mitgelieferten Zahlungsregeln sind noch keine intern freigegebenen Condor-Policies. Zustellung erfolgt ausschließlich in einem lokalen Demo-Postfach, nicht per externer E-Mail.

Architektur, API, Formate und Grenzen stehen in [specs/care-studio.md](specs/care-studio.md). Oberflächen liegen in `apps/customer/` und `apps/internal/`, gemeinsame Gestaltung und Dateieingabe in `apps/shared/`, Backend und Workflow-Engine in `server/`.

## Hosting

Die gemeinsame App ist auf **ChatGPT Sites** verfügbar: [Condor Customer Care](https://condor-care-ekin-1030.statworx-par-2884.chatgpt.site/). Beide Rollen sind oben rechts auswählbar. Der bisherige Link `/internal` führt zur Mitarbeiteransicht der gemeinsamen App. Die Anmeldung wird von Sites übernommen. Architektur, eigener Sites-Quellcode und Grenzen stehen in [specs/sites-deployment.md](specs/sites-deployment.md).

Vercel-Konfiguration und Neon/Postgres-Anbindung sind enthalten. Im Vercel-Projekt die Repository-Wurzel als Root Directory verwenden, Neon verbinden und `DATABASE_URL`, `INTERNAL_USERNAME` sowie `INTERNAL_PASSWORD` setzen. Danach den neuesten Commit deployen. Die Kunden-App liegt unter `/`, die geschützte Mitarbeiter-App unter `/internal/`. Die genaue Einrichtung und Fehlerhilfe stehen in [specs/vercel-deployment.md](specs/vercel-deployment.md).

## Lokal arbeiten

```sh
git clone https://github.com/ekinabi/aiw-hack-fra.git
cd aiw-hack-fra
git switch main
git pull --ff-only origin main
```

Zwei Developer arbeiten parallel direkt auf `main`, ohne Feature-Branches oder Pull Requests. Vor jeder neuen Entwicklungsaufgabe den Status prüfen und immer `git pull --ff-only origin main` ausführen. Die verbindlichen Regeln stehen in [AGENTS.md](AGENTS.md).

Jedes fertige Feature gezielt prüfen, committen und sofort synchronisieren:

```sh
git add <dateien>
git commit -m "Describe change"
git pull --rebase origin main
git push origin main
```

## Projektstruktur

- [apps/kiosk/](apps/kiosk/): gemeinsamer Frontend-Einstieg und Demo-Profilwechsel.
- [apps/customer/](apps/customer/): Kundenbereich.
- [apps/internal/](apps/internal/): Bereich für interne Mitarbeiter.
- [specs/](specs/): Anforderungen, Dokumente, Design und Implementierungs-Guidelines.

## Gemeinsamer Condor-UI-Skill

Der Skill [condor-ui-design](.agents/skills/condor-ui-design/SKILL.md) ist im Repository unter `.agents/skills/` versioniert und wird mit `git pull` an alle Developer verteilt. Codex kann ihn im Repository automatisch auswählen; explizit lässt er sich mit `$condor-ui-design` aufrufen. Falls er nach dem Pull nicht erscheint, Codex neu starten. Eine globale Installation ist nicht nötig.

Beispiel: `Use $condor-ui-design to build the customer booking overview.`

Enthalten sind gemeinsame CSS-Tokens, Vorgaben für Kunden- und Mitarbeiteroberflächen sowie dokumentierte Condor-Quellen. Die Tokenwerte sind Prototyp-Konventionen und keine offizielle Corporate-Design-Spezifikation.

## Konfiguration

- Geheimnisse und lokale Zugangsdaten gehören in eine nicht versionierte `.env`-Datei.
- Benötigte Variablen sind ohne echte Zugangsdaten in `.env.example` dokumentiert.
- `.editorconfig` definiert UTF-8, LF-Zeilenenden und zwei Leerzeichen für die Einrückung.
- GitHub verwaltet den Quellcode. Vercel-Hosting ist vorbereitet; die projektbezogenen Datenbank- und Zugangswerte müssen in Vercel konfiguriert werden.
