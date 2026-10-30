# Kundenbereich

Reduzierte Kunden-App für Nachricht, Dateien und Kontaktadresse. Eine Nachricht oder eine Datei genügt als Anliegen; Name und Buchung sind optional. Nach Übermittlung erscheint die Referenz und ein lokales Demo-Postfach. Auf Rückfragen können Kunden mit Text und weiteren Belegen antworten; die Antwort aktualisiert denselben Fall und startet dessen Verarbeitung erneut.

Start mit `npm start` im Repository-Root, dann http://127.0.0.1:4181 öffnen. Der Kunden-Listener stellt nur Intake und das eigene Postfach bereit. Der zufällige Übermittlungsschlüssel bleibt im Browser-Session-Speicher; ohne ihn lassen sich keine Nachrichten abrufen. Interne Falllisten, Regeln und Reviews werden hier nicht ausgeliefert.

Es gibt keinen externen E-Mail-Versand. Die Verknüpfung eines Postfachs mit einer verifizierten Kundenidentität ist vor einem echten Pilot zu ergänzen. Architektur: [specs/care-studio.md](../../specs/care-studio.md).
