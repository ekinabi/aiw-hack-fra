# AIW Hack Frankfurt

Projekt-Repository: https://github.com/ekinabi/aiw-hack-fra

## Status

Die Git-Projektbasis ist eingerichtet. Anwendung, Technologie-Stack und Deployment werden mit der fachlichen Projektidee festgelegt.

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

- [apps/customer/](apps/customer/): Kundenbereich.
- [apps/internal/](apps/internal/): Bereich für interne Mitarbeiter.
- [specs/](specs/): Anforderungen, Dokumente, Design und Implementierungs-Guidelines.

## Konfiguration

- Geheimnisse und lokale Zugangsdaten gehören in eine nicht versionierte `.env`-Datei.
- Benötigte Variablen werden später ohne echte Zugangsdaten in `.env.example` dokumentiert.
- `.editorconfig` definiert UTF-8, LF-Zeilenenden und zwei Leerzeichen für die Einrückung.
- GitHub verwaltet den Quellcode. Ein Hosting der Anwendung ist noch nicht eingerichtet.
