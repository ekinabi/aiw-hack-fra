# Zusammenarbeit und Projektstruktur

Diese Regeln gelten für das gesamte Repository und alle daran arbeitenden Codex-Sitzungen.

## Arbeitsweise

- Zwei Developer arbeiten parallel, jeweils in ihrer eigenen Codex-Sitzung und ihrem eigenen lokalen Checkout.
- Wir entwickeln einen Rapid Prototype: kleine Änderungen, kurze Synchronisationszyklen und pragmatische Umsetzung.
- Alle arbeiten direkt auf `main`. Keine Feature-Branches, zusätzlichen Worktrees oder Pull Requests für den normalen Entwicklungsablauf anlegen.

## Verbindlicher Git-Ablauf

1. Vor jeder neuen Entwicklungsaufgabe `git status --short --branch` prüfen und **immer `git pull --ff-only origin main` ausführen**, bevor Dateien geändert werden. Eingegangene Änderungen lesen und die Umsetzung daran ausrichten.
2. Falls lokale Änderungen einen Pull verhindern, diese zuerst zuordnen und sichern. Bestehende oder fremde Änderungen niemals verwerfen, überschreiben oder ungeprüft mitcommitten. Nicht automatisch stashes anlegen oder zurückspielen.
3. Kleine, abgeschlossene Features umsetzen. Unnötige Umformatierungen und Änderungen außerhalb der Aufgabe vermeiden, um Konflikte zu reduzieren.
4. Nur nötige Prüfungen ausführen und zur Aufgabe gehörende Dateien gezielt stagen (`git add <dateien>`). Jedes fertige Feature mit einer aussagekräftigen Nachricht committen; auch Dokumentations- und Konfigurationsänderungen zeitnah committen.
5. Direkt nach dem Commit `git pull --rebase origin main` ausführen, um zwischenzeitliche Änderungen des anderen Developers zu integrieren. Konflikte unter Erhalt beider Absichten lösen; bei fachlich unklaren Konflikten gezielt nachfragen. Betroffene Prüfungen nach relevanter Konfliktauflösung wiederholen.
6. Anschließend **immer sofort `git push origin main`** ausführen. Wird der Push wegen neuer Remote-Commits abgewiesen, erneut pullen/rebasen und pushen. Niemals Force-Push verwenden oder veröffentlichte Historie umschreiben.
7. Abschließend Git-Status prüfen und kurz mitteilen, was geändert, geprüft und gepusht wurde. Fehlgeschlagene Pushes als offen melden; die Arbeit dann nicht als vollständig synchronisiert bezeichnen.

## Minimale Qualitätssicherung

- Tests auf das für die konkrete Änderung unbedingt Nötige beschränken, etwa einen betroffenen Smoke-Test, eine gezielte Funktionsprüfung oder einen vorhandenen Build-/Typcheck.
- Keine umfangreichen Frontend-, Backend- oder End-to-End-Testsuiten für dieses Rapid Prototyping neu aufbauen.
- Für reine Dokumentationsänderungen reichen Inhaltsprüfung und `git diff --check`.
- Kritische Logik, Zugriffsrechte und mögliche Datenverluste gezielt prüfen. Keine bekannten Defekte oder Geheimnisse einchecken.

## Gemeinsamer UI-Design-Skill

Für Condor-Webfrontends den repositoryweiten Skill [condor-ui-design](.agents/skills/condor-ui-design/SKILL.md) verwenden: bei Layout, Styling, Komponenten und visueller Überarbeitung im Kunden- oder Mitarbeiterbereich. Expliziter Aufruf: `$condor-ui-design`. Für reine Backend-Aufgaben ist der Skill nicht erforderlich. Gemeinsame Tokens und Komponenten wiederverwenden; die Quellen und bewusst gewählten Prototyp-Konventionen stehen im Skill.

## Projektbereiche

- `apps/customer/`: User-Facing-Bereich für Kunden mit zugehörigen Oberflächen und Anwendungsfunktionen.
- `apps/internal/`: Bereich für interne Mitarbeiter mit internen Oberflächen und Arbeitsabläufen.
- `specs/`: Anforderungen, fachliche Spezifikationen, Dokumente, Design-Dokumente, Implementierungs-Guidelines und technische Entscheidungen.

Kunden- und Mitarbeiterfunktionen klar zuordnen. Die Ordneraufteilung ersetzt keine Zugriffskontrolle. Gemeinsamen Code erst bei tatsächlichem Bedarf auslagern; keine unnötige Infrastruktur oder Frameworks vorab einführen. Relevante Spezifikationen bei fachlichen oder architektonischen Änderungen knapp aktuell halten.
