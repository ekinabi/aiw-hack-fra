# AIW Hack Frankfurt

Projekt-Repository: https://github.com/ekinabi/aiw-hack-fra

## Status

Die Git-Projektbasis ist eingerichtet. Anwendung, Technologie-Stack und Deployment werden mit der fachlichen Projektidee festgelegt.

## Lokal arbeiten

```sh
git clone https://github.com/ekinabi/aiw-hack-fra.git
cd aiw-hack-fra
git switch -c codex/meine-aenderung
```

Änderungen committen, den Arbeitsbranch pushen und einen Pull Request nach `main` öffnen:

```sh
git add <dateien>
git commit -m "Describe change"
git push -u origin codex/meine-aenderung
```

## Konfiguration

- Geheimnisse und lokale Zugangsdaten gehören in eine nicht versionierte `.env`-Datei.
- Benötigte Variablen werden später ohne echte Zugangsdaten in `.env.example` dokumentiert.
- `.editorconfig` definiert UTF-8, LF-Zeilenenden und zwei Leerzeichen für die Einrückung.
- GitHub verwaltet den Quellcode. Ein Hosting der Anwendung ist noch nicht eingerichtet.
