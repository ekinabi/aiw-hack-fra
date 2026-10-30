# Gemeinsame Condor-Gestaltung

Die zwei Apps verwenden `apps/shared/tokens.css`, initial aus dem repositoryweiten Condor-UI-Skill übernommen. Das ist die gemeinsame Arbeitsquelle für Farben, Schrift, Abstände, Controls und Status. `apps/shared/base.css` definiert wiederverwendete Grundelemente.

`apps/kiosk/` bildet den gemeinsamen Frontend-Einstieg mit zwei direkt sichtbaren Profil-Schaltflächen oben rechts. Die beiden Experiences werden einmalig als Module eingebunden und bleiben beim Wechsel erhalten. Shadow DOM trennt ihre vorhandenen Styles und DOM-Selektoren; die gemeinsamen Condor-Tokens werden vererbt. Das ist UI-Isolation, keine Zugriffskontrolle. Aktives Profil: `aria-pressed`, gelbe Fläche, dunkler Rahmen und fetter Text. Die Kundenansicht ist der Erststart; danach gilt die lokal gespeicherte Rollenwahl. Es gibt keine zusätzliche Benutzerverwaltung.

- Gelbe Hauptaktionen mit dunkler Schrift; Weiß auf neutraler Fläche.
- Kleine gelb-weiße Streifenfläche als Markenakzent; Text steht daneben.
- Plain-Text-Markenlabel „condor“, keine nachgezeichnete Bildmarke oder fremde Fontdateien.
- Systemschrift, sichtbare Eingabelabels, 48-px-Eingaben, mindestens 44-px-Aktionen, gemeinsame Fokusdarstellung.
- Kunden-App: ein Anliegen, Upload, Kontakt und Bestätigung; optionale Details eingeklappt. Im Folgeprozess nur eigene Nachrichten und Rückfrageformular.
- Mitarbeiter-App: kompakte Vorgangsliste, echte persistierte Prozessschritte, auffällige Übergaben; Bearbeitung erst nach Übernahme.

Die internen Status- und Zeitlabels nutzen 10–14 px für die verdichtete operative Darstellung. Kunden-Fließtext bleibt bei 16 px. Beide Apps stapeln sich mobil; Status und Aktionen bleiben sichtbar. Tokenwerte sind Prototyp-Konventionen, keine offizielle Corporate-Design-Spezifikation.

Vorgangsliste und Detailüberschrift zeigen die vorhandene KI-Zusammenfassung des Anliegens, auf höchstens 200 Zeichen an einer Wortgrenze begrenzt. Der ursprüngliche Nachrichtentext bleibt im Bereich „Eingang & Belege“ erhalten.

Finaler Feinschliff: native Systemschrift (SF/Segoe UI/System UI), ruhigere Schriftgewichte und Zeilenabstände, tabellarische Kennzahlen. Rollenwechsel blenden 180 ms ein; Dialoge, Bestätigung und Controls nutzen kurze Übergänge. `prefers-reduced-motion` unterbindet die Bewegung. Die Profilzeile hat eine gemeinsame 80-px-Höhe für korrekte Sticky-Abstände. Die Vorgangsansicht rendert beim Polling nur bei geänderten Daten, damit Auswahl, Fokus und Leseposition stabil bleiben.
