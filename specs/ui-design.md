# Gemeinsame Condor-Gestaltung

Die zwei Apps verwenden `apps/shared/tokens.css`, initial aus dem repositoryweiten Condor-UI-Skill übernommen. Das ist die gemeinsame Arbeitsquelle für Farben, Schrift, Abstände, Controls und Status. `apps/shared/base.css` definiert wiederverwendete Grundelemente.

- Gelbe Hauptaktionen mit dunkler Schrift; Weiß auf neutraler Fläche.
- Kleine gelb-weiße Streifenfläche als Markenakzent; Text steht daneben.
- Plain-Text-Markenlabel „condor“, keine nachgezeichnete Bildmarke oder fremde Fontdateien.
- Systemschrift, sichtbare Eingabelabels, 48-px-Eingaben, mindestens 44-px-Aktionen, gemeinsame Fokusdarstellung.
- Kunden-App: ein Anliegen, Upload, Kontakt und Bestätigung; optionale Details eingeklappt. Im Folgeprozess nur eigene Nachrichten und Rückfrageformular.
- Mitarbeiter-App: kompakte Vorgangsliste, echte persistierte Prozessschritte, auffällige Übergaben; Bearbeitung erst nach Übernahme.

Die internen Status- und Zeitlabels nutzen 10–14 px für die verdichtete operative Darstellung. Kunden-Fließtext bleibt bei 16 px. Beide Apps stapeln sich mobil; Status und Aktionen bleiben sichtbar. Tokenwerte sind Prototyp-Konventionen, keine offizielle Corporate-Design-Spezifikation.
