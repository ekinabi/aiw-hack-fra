export const KNOWLEDGE_VERSION = '2026-10-30.2';
export const solutions = [
  {
    id: 'SOL-001', title: 'Doppelte Zusatzleistung', category: 'duplicate_charge',
    kind: 'Demo-Regel', approved: false, version: 'demo-1',
    description: 'Zwei verschiedene, bestätigte Zahlungen für dieselbe Zusatzleistung derselben Buchung. Nach Prüfung eine Zahlung zur Erstattung vorschlagen.',
    requirements: ['Buchung bestätigt', 'Zwei unterschiedliche, gebuchte Zahlungsvorgänge', 'Gleiche Leistung, Betrag und Währung', 'Keine frühere Erstattung', 'Ein einziges Anliegen'],
    source: 'Synthetische Regel für den Hackathon; keine freigegebene Condor-Richtlinie.', url: null,
    example: { id: 'EX-001', synthetic: true, title: 'Gepäckgebühr zweimal abgebucht', facts: 'Zwei bestätigte Zahlungen zu je 45 EUR für ein Gepäckstück derselben Buchung. Keine Erstattung vorhanden.', resolution: 'Eine Zahlung von 45 EUR zur manuellen Freigabe vorschlagen.' }
  },
  {
    id: 'SOL-002', title: 'Verspätetes oder beschädigtes Gepäck', category: 'baggage',
    kind: 'Öffentliche Orientierung', approved: false, version: 'checked-2026-10-30',
    description: 'PIR, Gepäckanhänger, Flugdaten und Belege sammeln. Schaden und Verspätung unterscheiden; Anspruch und Fristen fachlich prüfen.',
    requirements: ['PIR-Referenz', 'Gepäckanhänger', 'Flugnachweis', 'Zeitpunkt der Gepäckauslieferung', 'Belege / Schadensnachweise'],
    source: 'Condor: Damaged or delayed baggage', url: 'https://www.condor.com/eu/flight-preparation/baggage-and-animals/delayed-or-damaged-baggage.jsp', example: null
  },
  {
    id: 'SOL-003', title: 'Sitzplatz nicht wie gebucht', category: 'seat',
    kind: 'Öffentliche Orientierung', approved: false, version: 'GTBC-2026-03-27',
    description: 'Gebuchten und tatsächlichen Sitzplatz sowie Grund der Änderung prüfen. §5.1.7 behandelt Änderungen des Flugzeugtyps. Keine pauschale Erstattungsentscheidung.',
    requirements: ['Buchungsbestätigung', 'Bordkarte', 'Zahlungsnachweis', 'Grund der Sitzplatzänderung'],
    source: 'Condor GTBC, §5', url: 'https://www.condor.com/eu/fileadmin/dam/pdf/AGB/AGB_Englisch_UK_Maerz_2026_II.pdf', example: null
  },
  {
    id: 'SOL-004', title: 'Flugverspätung oder Annullierung', category: 'disruption',
    kind: 'Öffentliche Orientierung', approved: false, version: 'checked-2026-10-30',
    description: 'Flugverlauf, Ankunftsverspätung, Strecke und Ursache prüfen. EU261-Entschädigung, Ticketerstattung und Auslagen getrennt beurteilen. Fachliche Prüfung erforderlich.',
    requirements: ['Buchung und Flugnummer', 'Reisedatum und Strecke', 'Tatsächliche Ankunft', 'Störungsursache', 'Auslagenbelege'],
    source: 'Condor EU261-Formular', url: 'https://www.condor.com/eu/help-contact/contact/complaint-form-eu261.jsp', example: null
  }
];

export const seedCases = [
  {
    id: 'CC-1042', name: 'Emma Weber', email: 'emma.weber@example.com', booking: 'DEMO01', flight: 'DE 1402', route: 'Frankfurt → Palma', travelDate: '2026-10-24', language: 'de', subject: 'Gepäckgebühr doppelt abgebucht',
    message: 'Guten Tag, für meinen Flug DE 1402 von Frankfurt nach Palma habe ich ein Gepäckstück hinzugebucht. Die Gebühr von 45 Euro wurde zweimal abgebucht. Beide Zahlungen sind auf meiner Abrechnung bestätigt. Bitte erstatten Sie mir die doppelte Zahlung. Vielen Dank, Emma Weber',
    context: 'Demo: Buchung und Zahlungsledger wurden manuell geprüft. Beide Zahlungen beziehen sich auf ein Gepäckstück.',
    amount: 45, currency: 'EUR', payments: [
      { id: 'PAY-101', booking: 'DEMO01', service: 'Checked bag', amount: 45, currency: 'EUR', settled: true },
      { id: 'PAY-102', booking: 'DEMO01', service: 'Checked bag', amount: 45, currency: 'EUR', settled: true }
    ], attachments: [], scopeConfirmed: true, bookingVerified: true, refundChecked: true, priorRefund: false, linked: false, conflict: false, exception: false
  },
  {
    id: 'CC-1043', name: 'Lukas Fischer', email: 'lukas.fischer@example.com', booking: 'DEMO02', flight: 'DE 1510', route: 'Hamburg → Teneriffa', travelDate: '2026-10-25', language: 'de', subject: 'Zweite Zahlung noch ungeklärt',
    message: 'Hallo, mein Gepäck wurde vermutlich doppelt berechnet. Ich habe bislang nur einen Zahlungsbeleg über 45 Euro gefunden. Können Sie das prüfen und den zweiten Betrag erstatten?', context: '', amount: 45, currency: 'EUR',
    payments: [{ id: 'PAY-201', booking: 'DEMO02', service: 'Checked bag', amount: 45, currency: 'EUR', settled: true }], attachments: [], scopeConfirmed: true, bookingVerified: true, refundChecked: true, priorRefund: false, linked: false, conflict: false, exception: false
  },
  {
    id: 'CC-1044', name: 'Sofia Martin', email: 'sofia.martin@example.com', booking: 'DEMO03', flight: 'DE 1582', route: 'München → Funchal', travelDate: '2026-10-26', language: 'de', subject: 'Doppelte Gebühr und Flugverspätung',
    message: 'Meine Gepäckgebühr wurde doppelt abgebucht. Außerdem hatte mein Flug sechs Stunden Verspätung. Ich möchte die doppelte Gebühr zurück und eine Entschädigung für die Verspätung. Bitte bearbeiten Sie beide Anliegen zusammen.', context: 'Zwei Anliegen im selben Fall. Fachliche Gesamtprüfung nötig.', amount: 45, currency: 'EUR', payments: [], attachments: [], scopeConfirmed: true, bookingVerified: true, refundChecked: false, priorRefund: false, linked: false, conflict: false, exception: false
  }
];
