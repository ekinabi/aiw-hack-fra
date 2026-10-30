# Knowledge Requirements: Airline Claims

Stand der Recherche: **30. Oktober 2026**. Version 0.2, ergänzt um den Abgleich mit Condors veröffentlichter Fluggastrechte-Seite; fachliche Arbeitsgrundlage für eine Demo, noch keine freigegebene Entscheidungsrichtlinie. Dieses Dokument definiert Kategorien, rechtliches Wissen, Belege und Handling. Es verändert und beschreibt keine bestehende Implementierung.

## 1. Auftrag, Abgrenzung und Quellenmethode

Ziel ist ein überschaubarer Katalog von zehn typischen Fallklassen, aus dem später fachliche Detailregeln und synthetische Demo-Daten entstehen können. Die Auswahl ist eine fachliche Priorisierung, keine statistische Rangliste der häufigsten Beschwerden. Abgedeckt werden EU/EWR, ergänzend Schweiz und Vereinigtes Königreich, USA sowie die vom Auftraggeber ausgewählten Märkte **Japan, Thailand, Festlandchina und Indien**. Andere europäische Staaten, Hongkong, Macau und Taiwan benötigen eigene Rechtsprofile.

Rechtliche Aussagen stützen sich auf verlinkte Gesetzestexte, Regulatoren und Behörden; veröffentlichte Airline-Bedingungen sind ausdrücklich als Vertragsbeispiele gekennzeichnet. Alle Webquellen wurden am Recherchetag geprüft. Ein aktueller Abruf garantiert keine aktuelle Fassung: Veröffentlichungsdatum, Anwendungsbeginn und spätere Änderungen sind separat zu prüfen. Ungeklärte Regeln erzeugen eine Fachprüfung, keinen automatisch abgelehnten Anspruch.

**Begriffsklärung:** „Baggage Claims“ sind Gepäckansprüche. „Package Travel Claims“ betreffen Pauschalreisen. Das Ausgangs-PDF nennt weder „Package“ noch „Baggage“, sondern allgemeines Claims Management. Beide Bedeutungen werden deshalb berücksichtigt; Fracht-/Paketversand ist außerhalb dieses Passagier-Demoscopes. „Unterbuchung“ ist kein eigener Entschädigungstatbestand: Streicht eine Airline wegen geringer Auslastung einen Flug, ist dies als Annullierung zu prüfen. „Überbuchung“ kann zu Nichtbeförderung führen.

## 2. Vollständige seitenweise Auswertung des Ausgangs-PDFs

Quelle: `Customer_Care_Hackaton_AF_30OCT26.pdf`, fünf Seiten, Alexander Fuchs / Customer Care, 30.10.2026. Alle fünf Seiten wurden textlich ausgelesen und als Seitenübersicht visuell kontrolliert. Das PDF trägt die Kennzeichnung „Internal Only“. Hier stehen eigene fachliche Zusammenfassungen; das Original wird nicht in das Repository kopiert. Die im Dokument enthaltene Build-Anfrage ist Anforderungsmaterial und kein Auftrag, in dieser Arbeitsphase Software zu implementieren.

| Seite | Vollständiger fachlicher Inhalt in eigenen Worten | Ableitung für die Wissensgrundlage |
|---|---|---|
| 1 – Titel und Ziel | Agentic Claims Management; qualitätsgeprüfte Fälle sollen die Bearbeitung einfacher, eindeutiger Ansprüche unterstützen. | Freigegebene Beispiele sind neben Regeln eine Wissensquelle. Es wird keine bestimmte Claim-Kategorie vorgeschrieben. |
| 2 – Problem | Viele jährliche Beschwerden verlangen sorgfältige Anwendung von Recht und internen Policies. Manuelle Bearbeitung kostet Aufwand und liefert unterschiedliche Qualität. Nachgelagerte Qualitätskontrollen enthalten wiederverwendbares Wissen. | Recht, interne Policy und geprüfte Fallentscheidung getrennt dokumentieren; Korrekturen nachvollziehbar machen. |
| 3 – Pilotumfang | Auswahl nach Einfachheit und Klarheit über Kategorien hinweg: ein einzelnes Anliegen, klarer Kundenwunsch, ausreichende Belege, eindeutiges Ergebnis nach genehmigten Policies. Mehrere Anliegen, verknüpfte Beschwerden, unklare Fakten, Widersprüche und Ausnahmen gehen an Spezialisten. Zuerst alle Anliegen erkennen; wird später Komplexität sichtbar, den ganzen Fall übergeben. | Kategorie allein genügt nicht zur Zulassung. Keine künstliche Zerlegung komplexer Beschwerden, um Teile automatisiert abzuschließen. |
| 4 – Vorgeschlagener Ablauf | Zuerst Eignung und Belege prüfen; danach aktuelle genehmigte Policies und qualitätsgeprüfte Beispiele anwenden. Empfehlung mit Fallfakten und Regeln abgleichen. Empfehlung, Quellen und Antwortentwurf vorbereiten; im Pilot entscheidet ein Mensch. Korrekturen erfassen, Änderungen an unbekannten Fällen prüfen, Automatisierung nur bei belegter Qualität ausbauen. | Quellenbezug, menschliche Freigabe, Regelversion und dokumentierter Handover gehören zu jedem Ergebnis. |
| 5 – Demo und Erfolg | Vorführen: ein geeigneter Fall, ein Fall mit fehlenden Belegen, ein komplexer Fall mit korrekter Weiterleitung. Entscheidungen, Antworten und Routing mit Expertenurteilen vergleichen. Gesamtaufwand einschließlich Review und Nacharbeit messen. Erst nach Demonstration einen kontrollierten Pilot vereinbaren. | Diese drei Pfade sind obligatorische Demo-Szenarien. Qualitäts- und Aufwandsmessung darf Reviewkosten nicht ausblenden. |

**Nicht im PDF enthalten:** Länder, Geldbeträge, rechtliche Schwellen, interne Kulanzgrenzen, konkrete Kategorien, Datenmodell und technische Architektur. Die folgenden Vorschläge ergänzen das PDF und müssen fachlich freigegeben werden.

## 3. Zehn Fallklassen

Die Klassen orientieren sich an den Beschwerdebildern in den [EU-Fluggastinformationen][EU-GUIDE], den [DOT-Gepäckinformationen][US-BAG] und der [indischen Passenger Charter][IN-CHARTER]. Codes und Pilotpriorisierung sind eigene Spezifikationsvorschläge.

| Code | Fallklasse und typische Kundenaussage | Zentrale Belege | Vorgeschlagenes Handling |
|---|---|---|---|
| C01 | **Flugverspätung** – „Ich kam vier Stunden später an.“ | Buchung, Flugzeiten, tatsächliche Ankunft, Ursache | Pilot für klare Direktflüge; Ausgleich, Betreuung und Schäden getrennt prüfen. |
| C02 | **Annullierung / erhebliche Flugplanänderung** – „Mein Flug wurde gestrichen.“ | Ursprünglicher Flug, Mitteilungszeitpunkt, Ersatzangebot, Kundenwahl | Pilot bei vollständiger Chronologie. Vorverlegung und Umleitung rechtlich zuordnen. |
| C03 | **Nichtbeförderung / Überbuchung** – „Trotz gültigem Ticket durfte ich nicht mit.“ | Bestätigte Reservierung, rechtzeitiges Erscheinen, Ablehnungsgrund, Freiwilligkeit | Pilot nur bei dokumentierter unfreiwilliger Überbuchung. Sicherheits-/Dokumentenstreit eskalieren. |
| C04 | **Verpasster Anschluss / Reiseunterbrechung** – „Mein Anschluss war weg.“ | Gesamtreise, gemeinsame oder getrennte Tickets, Anschlusszeiten, Endankunft | Erkennen, zunächst Spezialist; keine zusätzliche pauschale „Anschlussentschädigung“ erfinden. |
| C05 | **Gepäckverspätung** – „Ich musste Kleidung und Hygieneartikel kaufen.“ | Gepäckabschnitt, PIR, Zustellzeit, notwendige Auslagen, Belege | Pilot bei zurückgegebenem Gepäck und überschaubaren Auslagen. |
| C06 | **Gepäckverlust / fehlender Inhalt** – „Der Koffer ist dauerhaft verschwunden.“ | Suchverlauf, Verlustanerkennung, Inventar, Werte/Alter, Eigentum | Zunächst Fachprüfung wegen Bewertung und Überschneidung mit C05. |
| C07 | **Gepäckbeschädigung** – „Koffer und Inhalt wurden beschädigt.“ | Fotos, Schadensanzeige, Zustellzeit, Reparaturbewertung | Pilot bei klarer Haftung und belegtem Reparaturbetrag. Hilfsmittel ausnehmen. |
| C08 | **Herabstufung der Beförderungsklasse** – „Business gebucht, Economy geflogen.“ | Gebuchte und tatsächliche Klasse, Flugabschnitt, Preisaufteilung | Zweite Ausbaustufe; von Sitzplatzwechsel innerhalb derselben Klasse unterscheiden. |
| C09 | **Nicht erbrachte Zusatzleistung / Sitzplatz / Erstattungsfehler** – „Bezahlter Extra-Legroom-Sitz oder WLAN fehlte.“ | Zahlungsnachweis, Leistungsbeschreibung, tatsächliche Leistung, bisherige Refunds | Pilot bei einer klar nicht erbrachten bezahlten Leistung; bloße Unzufriedenheit separat. |
| C10 | **Pauschalreise / Veranstalterleistung** – „Durch den Flugausfall fehlen zwei Urlaubstage und die Hotelnacht.“ | Reisevertrag, Veranstalter, Leistungsumfang, Mängelanzeige, Zahlungen | Erkennen und an zuständige Fachstelle/Veranstalter weiterleiten; Airlineanspruch parallel identifizieren. |

**Startempfehlung:** C01, C02, C03, C05, C07 und C09 als sechs mögliche Empfehlungspfade. C04, C06, C08 und C10 trotzdem erkennen. Jede Klasse kann wegen fehlender Belege oder Mehrfachanliegen aus dem einfachen Pilotpfad herausfallen. Personenschäden, Diskriminierung, Barrierefreiheit, beschädigte Mobilitätshilfen, Betrugsverdacht, Gerichtsverfahren und komplexe Folgeschäden bleiben Spezialfälle.

## 4. Ansprüche und Rechtsanwendung getrennt modellieren

Ein Ereignis kann mehrere rechtliche Leistungen auslösen. Folgende Ergebnisarten dürfen nicht in einem Feld „Compensation“ verschwinden:

| Ergebnisart | Bedeutung |
|---|---|
| `statutory_compensation` | Gesetzlicher pauschaler Ausgleich, unabhängig vom individuellen Ticketpreis, sofern das jeweilige System dies vorsieht. |
| `ticket_refund` | Rückzahlung ungenutzter bzw. rechtlich erstattungsfähiger Beförderung. |
| `rerouting` | Ersatzbeförderung; Kundenwahl und Annahme dokumentieren. |
| `care` / `expense_reimbursement` | Verpflegung, Hotel, Transfer oder notwendige selbst getragene Kosten. |
| `proven_damage` | Individueller nachgewiesener Schaden unter Haftungsvoraussetzungen und gegebenenfalls Höchstgrenze. |
| `ancillary_refund` / `downgrade_refund` | Erstattung einer Zusatzleistung bzw. Ausgleich für niedrigere Beförderungsklasse. |
| `contractual_benefit` / `goodwill` | Vertragliche Zusage bzw. freiwillige Kulanz. Beides getrennt vom gesetzlichen Anspruch. |

Vorgeschlagene Prüfreihenfolge:

1. Alle Anliegen und beteiligten Personen erfassen. Ein Beschwerdeschreiben ist nicht zwingend ein einzelner Anspruch.
2. Reisedatum, Abflug-/Ankunftsorte, betroffenen Abschnitt, Gesamtbuchung und ausführende Airline feststellen. Marketing-Airline und ausführende Airline getrennt halten.
3. Für jeden Anspruch räumliche, sachliche und zeitliche Anwendbarkeit bestimmen. Nationalität des Passagiers und Zielland allein reichen nicht.
4. Anspruchsvoraussetzungen, Ausnahmen und Belege prüfen. Unbekannt ist weder wahr noch falsch.
5. Anspruchsarten einzeln bewerten; Kundenwahl, frühere Zahlungen, Veranstalter- und Versicherungsleistungen auf Überschneidung prüfen.
6. Ergebnis begründen; bei konkurrierenden Rechtsordnungen oder unklarer Anrechnung gesamte Sache an Spezialisten.

Beispiele: FRA–Tokio fällt beim Abflug grundsätzlich unter EU261, auch mit japanischer Airline. Tokio–FRA auf einer japanischen Airline fällt nicht allein wegen des EU-Ziels unter EU261; bei EU-Carrier kann dies anders sein. BKK–FRA auf EU-Carrier kann thailändische und europäische Regeln berühren. Ein Anschlusssegment innerhalb eines Landes kann Bestandteil einer internationalen Gesamtbeförderung sein. Grundlage: [EU-Geltungsbereich][EU-GUIDE], [EU-Auslegungsleitlinien][EU-INTERPRET], [CAAT-Geltungsbereich][TH-SCOPE].

## 5. Rechtswissen nach Region

### 5.1 EU und EWR: am Stichtag anwendbares EU261-System

Grundlagen: [Verordnung (EG) 261/2004][EU-LAW], ergänzende Rechtsprechung und [Kommissionsleitlinien 2024][EU-INTERPRET]. EU-Abflüge sind grundsätzlich unabhängig vom Carrier erfasst; Drittlandsabflüge in die EU grundsätzlich bei EU-Carrier, unter Berücksichtigung bereits im Drittland erhaltener Leistungen. Für EWR-Anwendung und Sondergebiete ist der genaue räumliche Geltungsbereich zu prüfen.

**Zugangsvoraussetzungen:** Bestätigte Buchung und grundsätzlich rechtzeitiges Check-in; ohne mitgeteilte Meldeschlusszeit spätestens 45 Minuten vor veröffentlichtem Abflug. Die Check-in-Bedingung gilt nicht bei Annullierung. Art. 3 Abs. 2 erfasst auch bestimmte Umbuchungen durch Airline/Veranstalter. Kostenlose oder nicht öffentlich verfügbare Sondertarife sind grundsätzlich ausgenommen; Vielflieger-/andere kommerzielle Prämientickets bleiben erfasst. Nicht jeden Rabatt oder Prämienflug ausschließen. [Art. 3 EU261][EU-LAW]

**C01/C02/C03: Ausgleich pro Person** bei erfüllten Voraussetzungen:

| Distanzgruppe | Grundbetrag |
|---|---:|
| Bis einschließlich 1.500 km | EUR 250 |
| Innergemeinschaftlich über 1.500 km; sonst über 1.500 bis einschließlich 3.500 km | EUR 400 |
| Übrige Flüge über 3.500 km | EUR 600 |

Verspätung: maßgeblich sind mindestens drei Stunden am Endziel. Für die EUR-600-Gruppe bei drei bis unter vier Stunden kann EUR 300 gelten. Ersatzbeförderung kann bei Ankunft innerhalb von zwei/drei/vier Stunden, passend zur Distanzgruppe, eine Halbierung erlauben. Nicht pauschal jede lange Reise mit EUR 600 bewerten. [EU-Fluggastinformationen][EU-GUIDE]

Annullierung: kein pauschaler Ausgleich bei Mitteilung mindestens 14 Tage vorher; bei 7 bis unter 14 Tagen nur dann ausgenommen, wenn Ersatz höchstens zwei Stunden früher abfliegt und weniger als vier Stunden später ankommt; bei unter sieben Tagen höchstens eine Stunde früher und weniger als zwei Stunden später. Außergewöhnliche Umstände können Ausgleich ausschließen. Unfreiwillige Nichtbeförderung ist gesondert zu prüfen; rechtmäßige Sicherheits-, Gesundheits- oder Dokumentenablehnung ist keine gewöhnliche Überbuchung. [Art. 2, 4, 5, 7 EU261][EU-LAW]

Betreuung beginnt bei Abflugverspätung ab zwei/drei/vier Stunden entsprechend den gesetzlichen Distanzgruppen: angemessene Verpflegung, Kommunikation, nötigenfalls Hotel und Transfer. Ab fünf Stunden besteht bei Reiseverzicht ein Erstattungsrecht. Bei Annullierung/Nichtbeförderung Wahl zwischen Erstattung und Ersatzbeförderung nach Art. 8; Erstattung grundsätzlich binnen sieben Tagen. Betreuung entfällt nicht schon wegen außergewöhnlicher Umstände. [Art. 6, 8, 9 EU261][EU-LAW]

**C04 und Ursachenprüfung:** Gesamtbuchung, Endzielverspätung und tatsächliches Öffnen mindestens einer Flugzeugtür sind relevant. Gewöhnliche technische Probleme oder interne Streiks sind nicht automatisch außergewöhnlich. Die Airline muss Ausnahme, Kausalität und zumutbare Gegenmaßnahmen belegen. Separate Tickets und komplexe Carrierketten benötigen individuelle Prüfung. [EU-Leitlinien, insbesondere Abschnitte 3–5][EU-INTERPRET]

**C08:** Erstattung von 30/50/75 % des relevanten Flugpreises nach Distanz und Streckenart; innergemeinschaftlich über 1.500 km grundsätzlich 50 %, mit Sonderregel für französische Überseegebiete. Grundlage ist der herabgestufte Flugabschnitt, nicht automatisch der Gesamtpreis einer Hin-/Rückreise. **C09:** Ein anderer Sitz in derselben Kabinenklasse ist kein solcher Downgrade; bezahlte Leistungszusage und Vertragsrecht gesondert prüfen. [Art. 10 EU261][EU-LAW], [österreichische Durchsetzungsstelle zum Downgrade][EU-DOWNGRADE]

**Zeitliche Trennung:** Die [Verordnung (EU) 2026/2202, Art. 3][EU-NEXT] trat am 22.10.2026 in Kraft, wird aber erst **ab 23.10.2027 angewendet**. Künftige Regeln zu Selbstrerouting, Beschwerdefristen, Familienplätzen oder Hotelbegrenzung dürfen nicht auf Demo-Ereignisse vom Oktober 2026 übertragen werden. Eine veröffentlichte Reform ist nicht automatisch schon anwendbares Fallrecht.

### 5.2 Europa: UK und Schweiz als separate Profile

**UK:** UK261 bleibt ein eigenes System. Erfasst sind nach CAA unter anderem Abflüge aus UK mit jeder Airline, Ankünfte in UK auf UK-/EU-Airlines und Ankünfte in der EU auf UK-Airlines. Grundbeträge: GBP 220 bis 1.500 km, GBP 350 über 1.500 bis 3.500 km, GBP 520 darüber. Bei qualifizierter Langstreckenverspätung zwischen drei und vier Stunden kann GBP 260 gelten. Betreuung, Ausnahmen und Kürzungen gesondert prüfen; Eurobeträge nicht als GBP-Werte übernehmen. Downgrade: 30/50/75 % nach Distanz, bezogen auf den betroffenen Abschnitt. [CAA Verspätungen][UK-DELAY], [CAA Downgrade][UK-DOWNGRADE]

**Schweiz:** EU261 wurde über das Luftverkehrsabkommen übernommen, die Durchsetzung bei bloßer Verspätung unterscheidet sich aber. Das BAZL weist darauf hin, dass spätere EuGH-Urteile nicht generell verbindlich sind und Zivilgerichte über den Ausgleich entscheiden; das BAZL kann die Nichtzahlung eines Verspätungsausgleichs nicht entsprechend sanktionieren. Daher Schweizer Verspätungsfälle nicht blind wie EU-Fälle automatisieren. Annullierung/Nichtbeförderung und Betreuung separat prüfen. [BAZL][CH-DELAY]

### 5.3 USA

**C01/C02/C04:** Keine allgemeine bundesrechtliche EU-artige Geldpauschale allein für Flugverspätung oder Annullierung. Betreuung und Rebooking hängen zusätzlich von veröffentlichten, durchsetzbaren Airline-Zusagen ab; Ursache und Carrier sind relevant. [DOT Customer Service Dashboard][US-CARE]

**Erstattung:** Für Flüge nach, aus oder innerhalb der USA besteht bei Annullierung bzw. wesentlicher Änderung ein Refund, wenn der Kunde die geänderte/alternative Beförderung und Ersatzguthaben nicht annimmt. Wesentlich sind unter anderem mindestens drei Stunden Verschiebung bei Inlandsreisen bzw. sechs Stunden bei internationalen Reisen, andere Start-/Zielflughäfen, zusätzliche Umstiege oder Downgrade. Rückzahlung grundsätzlich automatisch, binnen sieben Geschäftstagen bei Kreditkarte bzw. 20 Kalendertagen bei anderer Zahlung. Nicht erbrachte bezahlte Zusatzleistungen sind erstattungsfähig. [DOT Refunds][US-REFUND]

**C03:** US-Denied-Boarding-Regeln betreffen insbesondere überbuchte Abflüge aus den USA, auch international; nicht beliebige eingehende Auslandsflüge. Rechtzeitiges Erscheinen und bestätigte Buchung prüfen. Freiwillige Abgabe wird vereinbart; gesetzliche Beträge gelten für qualifizierte unfreiwillige Fälle. [DOT Bumping][US-BOARDING]

| Verspätung am Ziel durch Ersatzbeförderung | US-Inland | Internationaler Abflug aus USA |
|---|---:|---:|
| Bis 1 Stunde | Kein DBC-Ausgleich | Kein DBC-Ausgleich |
| Über 1 bis 2 Stunden / international über 1 bis 4 Stunden | 200 % einfacher Flugpreis, begrenzbar auf USD 1.075 | 200 %, begrenzbar auf USD 1.075 |
| Über 2 Stunden / international über 4 Stunden | 400 %, begrenzbar auf USD 2.150 | 400 %, begrenzbar auf USD 2.150 |

Kleinflugzeuge, Ersatz durch kleineres Flugzeug und bestimmte Gewichts-/Sicherheitsfälle können ausgenommen sein. Zahlung grundsätzlich am selben Tag, bei vorgezogener Ersatzabreise innerhalb 24 Stunden. **C08:** Bei Beförderung in niedrigerer Klasse ist die Tarifdifferenz relevant; kein EU-Prozentsatz. [DOT Bumping][US-BOARDING]

**C05–C07:** US-Inlandsgepäck: tatsächlicher Schaden, reguläre Haftungsgrenze USD 4.700 je Passagier, keine automatische Pauschalauszahlung. International regelmäßig Montreal. Notwendige angemessene Zwischenkäufe prüfen; keine willkürliche Tagesobergrenze erfinden. Bezahlte Gepäckgebühr zusätzlich erstatten bei Verlust oder erheblicher Verspätung: Inland mehr als zwölf Stunden; international mehr als 15 Stunden bei Flugdauer bis zwölf Stunden, sonst mehr als 30 Stunden. Meldung des Gepäckproblems ist erforderlich; gesetzliche Ausnahmen beachten. Mobilitätshilfen gesondert behandeln. [DOT Gepäck][US-BAG]

### 5.4 Japan

Für die Recherche wurde **kein allgemeines nationales EU261-artiges System fester Pauschalen** für Verspätung, Ausfall und Überbuchung festgestellt. Dies ist keine Aussage, dass Kunden keine Ansprüche haben: Beförderungsvertrag, anwendbares Zivilrecht, Montreal und gegebenenfalls EU-/US-Rechte bleiben zu prüfen. Der japanische staatliche Verbraucherschutz verweist bei Ausfall-Folgekosten auf die Beförderungsbedingungen. [National Consumer Affairs Center][JP-CONSUMER]

**C01–C04, C08/C09:** Vertragsbedingungen des konkreten Carriers heranziehen. Beispiel ANA: Bei airlineverursachten Störungen werden unter den veröffentlichten Voraussetzungen Hotel-/Transportkosten übernommen, bei Wetter/anderen externen Ereignissen nicht in gleicher Weise. Das ist eine ANA-Regel, keine landesweite Rechtsnorm. [ANA Störungsleistungen][JP-ANA]

Beispiel JAL: Freiwilliger Sitzverzicht im inländischen Flex-Traveler-System kann JPY 10.000 bei Ersatz am selben Tag bzw. JPY 20.000 am Folgetag auslösen. Das ist **keine gesetzliche Überbuchungspauschale für alle japanischen Airlines**. [JAL Vertragsprogramm][JP-JAL]

**C05–C07:** Internationale Beförderung nach Montreal prüfen. Für rein inländische Beförderung Vertrags-/nationales Haftungsprofil verwenden; ANA nennt beispielsweise JPY 150.000 je Passagier ohne erhöhte Wertdeklaration. Diesen Betrag nicht auf andere Airlines übertragen. **C08/C09:** Gebuchte Klasse, Sitzprodukt, Preis und tatsächlich erbrachte Leistung nachweisen; Tarifdifferenz/Leistungsrefund nur aus zutreffendem Vertrag ableiten. [ANA Gepäckbedingungen][JP-BAG]

### 5.5 Thailand

Regulation No. 101 gilt seit **20.05.2025** für erfasste Linienflüge innerhalb Thailands und internationale Abflüge aus Thailand, auch ausländischer Carrier. Ein ankommender Flug nach Thailand ist nicht allein deshalb erfasst. Charterflüge haben ein anderes Regelwerk. [CAAT Geltungsbereich][TH-SCOPE]

| Ereignis | Grundregel, vorbehaltlich Voraussetzungen/Ausnahmen |
|---|---|
| International mehr als 2 Stunden verspätet | Verpflegung und Kommunikation |
| International mehr als 5 Stunden | THB 1.500, nötige Unterkunft/Transfer, bei Reiseverzicht Refundoption |
| International mehr als 10 Stunden | Distanzabhängig THB 2.000 / 3.500 / 4.500: bis 1.500 / bis 3.500 / über 3.500 km; weitere Reiseoptionen |
| Inland mehr als 5 Stunden | THB 1.200; weitere Unterstützungs-/Reiseoptionen |
| Annullierung / qualifizierte Nichtbeförderung | Inland THB 1.500; international obige Distanzstaffel; Betreuung und Reiseoptionen |
| Downgrade | 30/50/75 % nach Distanz |

Annullierungsausgleich kann bei rechtzeitiger Mitteilung (Inland drei Tage, international sieben Tage), qualifiziertem Ersatz innerhalb des gesetzlichen Zeitfensters oder außergewöhnlichen Umständen entfallen. Auch Verspätungsausgleich hat eine Ausnahme für außergewöhnliche Umstände. Gutscheine erfordern Zustimmung. Internationale Ausgleichszahlung grundsätzlich binnen 14 Tagen; Ticketerstattungen haben eigene Fristen. Schwellen aus der englischen Übersetzung lauten **„exceeds“**, nicht „ab“. Höhere und niedrigere Verspätungsstufen nicht ungeprüft addieren. [Regulation 101, Art. 9, 11–19][TH-LAW]

**C05–C07:** International Air Carriage Act, insbesondere Sections 16, 22, 57: Gepäckhaftung einschließlich entsprechender Inlandserstreckung; aktualisierte Grenze 1.519 SZR, schriftliche Anzeigen und Haftungsvoraussetzungen beachten. **C09:** Einzelne Sitzplatz-/Servicegebühr von Klassenherabstufung unterscheiden; Vertrag prüfen. Die CAAT-Übersetzungen dienen dem Verständnis, maßgeblich bleibt thailändisches Recht. [CAAT Act mit Aktualisierung 2025][TH-BAG]

### 5.6 Festlandchina

**C01/C02/C04:** Kein einheitlicher nationaler EU-artiger Pauschalbetrag aus der recherchierten Regelung ableitbar. Airlines müssen ihre Kompensationsbedingungen veröffentlichen. Bei airlineverursachter Störung am Abflugort sind Verpflegung/Unterkunft bereitzustellen; bei Wetter, ATC und anderen externen Gründen am Ausgangsort grundsätzlich Hilfe bei der Organisation auf Passagierkosten. Bei Zwischenstopp oder Ausweichlandung bestehen weitergehende Betreuungspflichten unabhängig von der Ursache. Refund/Umbuchung nach den anwendbaren Regeln und Beförderungsbedingungen. [CAAC Flight Regularity, Art. 17, 27–29][CN-REG]

**Aktuelle Änderung:** Das revidierte Civil Aviation Law gilt seit **01.07.2026**. Art. 135 koppelt Gepäck-/Verspätungshaftungsgrenzen an einschlägige internationale Übereinkommen; Art. 136 sieht ihre Veröffentlichung durch die Luftfahrtbehörde vor. Ältere CAAC-Webseiten nennen noch CNY 100/kg bzw. 1.288 SZR. Diese Werte dürfen nicht unbesehen als aktuelle Regel verwendet werden. Die konkret abschließende Bekanntmachung der neuen nationalen Grenzen konnte in dieser Recherche nicht sicher verifiziert werden: **reine Inlandsschadensberechnungen bleiben Fachprüfung**. [Neues Gesetz][CN-LAW], [CAAC Erläuterung zur Umstellung][CN-CHANGE]

**C03/C08/C09:** Überbuchungs- und Refundbedingungen des ausführenden Carriers sowie zwingendes Recht prüfen; keine landesweite feste Geldstaffel aus einzelnen Airline-Bedingungen ableiten. **C05–C07 international:** Montreal-Profil prüfen. **C10:** Veranstalter-/Vertragsfrage; kein automatischer EU-Pauschalreiseanspruch aufgrund des chinesischen Reiseziels.

### 5.7 Indien

Grundlage: [DGCA CAR Section 3, Series M, Part IV, Revision 4; wirksam 15.02.2023][IN-CAR]. Erfasst werden auch ausländische Carrier auf Flügen nach/aus Indien. Bestätigte Buchung, rechtzeitiges Erscheinen und Airlineverantwortung sind zu prüfen; Force-majeure-Ausnahmen gelten insbesondere für Ausfall-/Verspätungsausgleich.

**C03:** Bei Ersatzabflug innerhalb einer Stunde kein Überbuchungsausgleich. Danach bei Ersatz innerhalb 24 Stunden: 200 % des einfachen Basispreises plus Treibstoffkomponente, begrenzt auf INR 10.000; bei späterem Ersatz 400 %, maximal INR 20.000. Ohne Annahme eines Ersatzfluges: voller Ticketrefund plus 400 %, maximal INR 20.000. Die genaue Berechnungsbasis ist aus dem Tarif auszuweisen. [CAR 3.2][IN-CAR]

**C02/C04:** Bei nicht ordnungsgemäßer Information über Annullierung bzw. qualifiziert verpasstem Anschluss auf demselben Ticket: akzeptabler Ersatzflug **oder** voller Refund plus Ausgleich. Staffel nach geplanter Blockzeit: bis eine Stunde INR 5.000; über eine bis zwei Stunden INR 7.500; über zwei Stunden INR 10.000, jeweils höchstens einfacher Basispreis plus Treibstoffzuschlag. Vorlauf von zwei Wochen/24 Stunden und vorhandene Kontaktdaten beeinflussen die Prüfung. Nicht jede Annullierung erzeugt zusätzlich zum angenommenen Ersatzflug Geld. [Passenger Charter, Flugannullierung][IN-CHARTER]

**C01:** Verpflegung ab zwei/drei/vier Stunden Wartezeit nach Blockzeit bis 2,5 / bis fünf / über fünf Stunden. Bei erwarteter Inlandsverspätung über sechs Stunden Ersatz-/Refundoption; Hotel bei mehr als 24 Stunden oder mehr als sechs Stunden bei geplantem Abflug zwischen 20:00 und 03:00 Uhr. CAR 3.4.4 enthält eine Ausnahme von Betreuungspflichten bei außergewöhnlichen Umständen; EU-Betreuungslogik nicht übertragen. Keine allgemeine pauschale Zahlung allein wegen jeder Verspätung. [Passenger Charter, Flugverspätung][IN-CHARTER], [CAR 3.4][IN-CAR]

**C08:** Inland 75 % des Ticketpreises einschließlich Steuern; international 30/50/75 % bei bis 1.500 / über 1.500 bis 3.500 / über 3.500 km. **C09:** Ein Sitzwechsel innerhalb derselben Klasse ist davon zu trennen. Die aktuellen Air-India-Beförderungsbedingungen bestätigen diese Downgradebehandlung; für den Einzelfall CAR und Carrierzuordnung dokumentieren. [Air India Conditions, 6.4][IN-DOWNGRADE]

**C05–C07:** Bei internationaler Montreal-Beförderung siehe Abschnitt 6. Indische Inlandsansprüche nicht ohne Prüfung nationaler Umsetzung, aktueller Grenzwerte und Vertragsbedingungen mit dem internationalen Limit berechnen. Diese Detailfreigabe ist offen; keine erfundene INR-Pauschale. Beschwerden zunächst an Airline, anschließend gegebenenfalls AirSewa bzw. zuständige Stellen. [MoCA Beschwerdeweg][IN-GRIEVANCE]

## 6. Gepäck: gemeinsames Montreal-Wissen

Für internationale Beförderung zwischen Vertragsstaaten bzw. entsprechend erfasste Vertragsreisen ist das Montrealer Übereinkommen zu prüfen. EU-Carrier unterliegen ergänzend der europäischen Haftungsregelung. Ein einzelnes Inlandssegment kann Teil einer internationalen Beförderung sein. [Montreal-/EU-Haftungsregeln][MC-EU], [ICAO Vertragsstaaten][MC-PARTIES]

Seit **28.12.2024**: Gepäckhaftungsgrenze grundsätzlich **1.519 SZR je Passagier**, nicht je Koffer. Individuelle Verspätungsschäden bei Personenbeförderung haben eine andere Grenze: **6.303 SZR**. Das sind Haftungshöchstgrenzen, keine automatisch auszuzahlenden Beträge. Erhöhte Wertdeklaration und besondere Haftungsausnahmen können das Ergebnis verändern. Keine feste EUR-/USD-Umrechnung hinterlegen; Wechselkurs, Datum und rechtlich zutreffenden Umrechnungszeitpunkt dokumentieren. [ICAO Grenzwertrevision][MC-LIMITS]

| Fall | Fachliche Behandlung |
|---|---|
| C05 | Notwendige, angemessene und belegte Zwischenkäufe; Zweck, Aufenthaltsort und Schadensminderung prüfen. Spätere Verlustabrechnung darf dieselben Schäden nicht doppelt ersetzen. |
| C06 | Verlustanerkennung bzw. Nichtankunft nach 21 Tagen ermöglicht Geltendmachung der Verlustrechte; Inventar, Eigentum, Alter und Wert feststellen. Kein pauschaler Neupreis aller behaupteten Gegenstände. |
| C07 | Reparaturfähigkeit, tatsächlichen Schaden und mögliche Vorschäden feststellen; Handgepäck benötigt eine andere Haftungsprüfung als aufgegebenes Gepäck. |

**Fristen:** Beschädigtes aufgegebenes Gepäck unverzüglich, spätestens binnen sieben Tagen nach Empfang schriftlich anzeigen; Verspätung binnen 21 Tagen nach Bereitstellung schriftlich reklamieren. Diese 21-tägige Reklamationsfrist ist etwas anderes als die 21-Tage-Regel zum Verlust. Für gerichtliche Montreal-Schadensklagen gilt grundsätzlich eine Zweijahresfrist. Ein PIR dokumentiert den Vorfall; ob sein Inhalt zugleich die notwendige schriftliche Anspruchsanzeige erfüllt, ist zu prüfen. Nicht „kein PIR = kein Anspruch“ als universelle Regel setzen. [EU-Haftungsinformation][MC-EU], [Montreal-Rechtsanwendung zu Art. 17][MC-LOSS], [EuGH zur schriftlichen Anzeige][MC-NOTICE]

## 7. Pauschalreisen, Sitzplätze und sonstige Leistungsprobleme

**C10 EU:** Maßgeblich sind Richtlinie 2015/2302 und ihre nationale Umsetzung. Der Veranstalter verantwortet die vereinbarten Reiseleistungen. Abhilfe, Preisminderung, Schadenersatz und gegebenenfalls Rückbeförderung sind getrennt zu prüfen; eine Hotelminderung ist keine EU261-Pauschale. Airline- und Veranstalteransprüche dürfen nebeneinander bestehen, aber dieselbe Leistung nicht doppelt entschädigen. [EU-Pauschalreiseübersicht][PACKAGE-GUIDE], [Art. 13–14 Richtlinie 2015/2302][PACKAGE-LAW]

Die Reform [Richtlinie (EU) 2026/1024][PACKAGE-NEXT] ist getrennt zu versionieren; die vorgesehenen neuen nationalen Vorschriften werden ab 29.03.2029 angewendet. Für 2026 nicht vorwegnehmen. **USA/Japan/Thailand/China/Indien:** kein einheitliches internationales „Package Claim“-Regime. Veranstaltersitz, Verkaufskontext, Vertragsrecht und Paketdefinition sind entscheidend; europäisches Pauschalreiserecht kann auch bei einer Reise nach Asien relevant sein. Landesweite Veranstalterhaftung außerhalb der EU ist hier kein automatisierbarer Berechnungspfad, sondern ausdrücklich weitere Fachrecherche.

**C09 als Handlingregel:** Zuerst feststellen, was tatsächlich verkauft wurde: konkrete Sitznummer, Sitzkategorie, zusätzliche Beinfreiheit, Kabinenklasse oder nur Präferenz. Dann Lieferung und Zahlung vergleichen. Ein kostenlos geänderter Fensterplatz erzeugt nicht automatisch Geld. Ein bezahltes, nicht erbrachtes Sitzprodukt kann einen Leistungsrefund begründen. Defekte Liegesitze, besondere Zugänglichkeitsanforderungen und Folgeschäden eskalieren. Ohne freigegebene Airline-Policy keine Kulanzbeträge ergänzen.

### 7.1 Abgleich mit Condors veröffentlichter Fluggastrechte-Seite

Quelle: [Condor Fluggastrechte][CONDOR-RIGHTS], abgerufen 30.10.2026; öffentliche Kundeninformation, keine vollständige interne Policy.

| Seitenthema | Aufnahme in diese Wissensgrundlage |
|---|---|
| EU-Geltung, Verspätung, Nichtbeförderung, Annullierung | Abschnitt 5.1 deckt Betreuung, Ausgleich, Ersatzbeförderung, Erstattung und Ausnahmen ab. |
| Kommunikation und Zahlung | Zwei Kommunikationsmöglichkeiten; Geldzahlung oder Gutschein mit Zustimmung. |
| Späterer Wunschflug | Bei freiwillig später gewählter Ersatzreise trägt der Kunde zwischenzeitliche Betreuungskosten. |
| Sitzreservierung, Direktbuchung | Reklamation über Condors Kontaktformular; Bordkartenkopie/-scan und Buchungsbestätigung beifügen. |
| Sitzreservierung, Reisebüro/Veranstalter | Condor verweist an den jeweiligen Anbieter bzw. das beauftragte Reisebüro. |
| Eskalation | Kontaktformular und zuständige staatliche Durchsetzungsstellen sind verlinkt. |
| Weitere Länder | Verweise auf Tarmac Delay Plan, Kanada und Israel; keine Erweiterung des freigegebenen Länderscopes. |

**Quellenkonflikte:** Condor nennt noch 90/314/EWG, formuliert den Refundbeginn als über fünf Stunden, verlangt einen verfehlten Reisezweck, verwendet inklusive Ankunftsgrenzen bei Annullierungen und relativiert Betreuung bei zusätzlicher Verzögerung. Diese Aussagen nicht als pauschale Ausschlussregeln übernehmen. Freiwilliger Sitzverzicht bleibt eine Vereinbarung; keine automatische gesetzliche Pauschale. [Condor][CONDOR-RIGHTS]

**Maßgebliche rechtliche Präzisierung:** Art. 6 EU261 setzt die Refundschwelle auf mindestens fünf Stunden. Nach Art. 8 Abs. 1(a) betrifft die Zwecklosigkeit insbesondere bereits zurückgelegte Reiseabschnitte; sie ist keine universelle Voraussetzung für die Erstattung ungenutzter Abschnitte. Bei Annullierung bleiben die strikten Ankunftsgrenzen aus Art. 5 maßgeblich: weniger als vier bzw. zwei Stunden. Erwägungsgrund 18 zur Betreuung ist keine pauschale Befreiung von Art. 9. [EU261][EU-LAW] Richtlinie 90/314/EWG wurde zum 01.07.2018 aufgehoben; Abschnitt 7 verwendet die Nachfolgeregelung. [Art. 29 Richtlinie 2015/2302][PACKAGE-LAW]

**Fachliche Ableitung für die Demo:** Buchungskanal und Sitzplatzbelege ergänzen die Fallaufnahme. Ein Verweis an den Vermittler ist ein Kontaktweg, keine automatische Aussage über fehlende Airlinehaftung. Bei widersprüchlicher Kundeninformation erhalten Reviewer den Konflikthinweis und die einschlägige Norm; fehlende Dokumente führen zur Nachforderung. Die Seite liefert keine allgemeinen Sitzplatzentschädigungsbeträge oder vollständigen Gepäck-/Kulanzregeln.

## 8. Fallbearbeitung und Mindestinformationen

### 8.1 Fachliche Zustände

| Zustand | Auslöser | Erwartetes Ergebnis |
|---|---|---|
| `eligible_for_recommendation` | Ein Anliegen, geklärtes Recht, vollständige Belege, eindeutiges freigegebenes Regelwerk | Begründete Empfehlung und Antwortentwurf; menschliche Freigabe erforderlich. |
| `needs_evidence` | Fehlende, konkret beschaffbare Information | Präzise Beleganforderung, Liste offener Fragen; keine verdeckte Ablehnung. |
| `specialist_review` | Mehrfachanliegen, Konflikte, komplexe Route, ungeklärte Rechtslage/Policy | Gesamten Fall mit Fakten, bisherigen Prüfungen und offenen Punkten übergeben. |
| `ready_for_human_review` | Empfehlung vorbereitet | Reviewer bestätigt, korrigiert oder weist zurück; Änderung begründen. |
| `approved` / `rejected_after_review` | Menschliche Entscheidung dokumentiert | Anspruchsweise Ergebnis und Quellen; „rejected“ nicht mit technischer Unvollständigkeit verwechseln. |

„Ein Anliegen“ bedeutet nicht zwingend „eine Geldposition“. Vorschlag: Gesetzliche Nebenleistungen eines einzigen Störungsereignisses dürfen gemeinsam dargestellt werden, sofern freigegeben und eindeutig. Eine Beschwerde über Flugausfall **und** beschädigten Koffer ist dagegen ein Mehrfachfall. Diese Auslegung des PDF-Pilotumfangs ist vor dem Pilot zu bestätigen.

### 8.2 Fachliche Pflichtfelder

| Gruppe | Benötigte Informationen |
|---|---|
| Fall | Fall-ID, Eingangsdatum, Sprache, Kundenwunsch, erkannte Anliegen, verknüpfte Fälle, Bevollmächtigung soweit nötig |
| Reise | Reise-/Buchungsdatum, Buchungskanal und Vermittler/Veranstalter, Start/Ziel je Segment, Endziel, eine Buchung oder getrennte Tickets, ausführender/vertraglicher Carrier, Carrier-Rechtsraum, Linien-/Charterflug, Tarifart/Prämienticket |
| Zeit | Ursprüngliche und geänderte lokale Zeiten mit Zeitzone, UTC, tatsächliche Abflug-/Endankunftszeit, Herkunft der Zeitdaten, Mitteilungszeitpunkt |
| Störung | Ereignis, Ursache, Ursachennachweis, zumutbare Gegenmaßnahmen, rechtzeitiges Check-in/Boarding, Freiwilligkeit, angebotene und angenommene Alternativen |
| Preis | Segmentpreis, einfacher Basispreis, Treibstoffzuschlag, Steuern, Zusatzleistungen, Zahlungsart, Währung, Refunds/Gutscheine/Zustimmungen |
| Sitzplatz | Reserviertes und tatsächlich erhaltenes Sitzprodukt, Bordkarte, Buchungsbestätigung, Gebühr, Buchungskanal und zuständiger Reklamationskontakt |
| Gepäck | Tag, PIR oder andere Meldung, Aufgabe/Zustellung, Verlustanerkennung, Schaden/Inventar, Wert/Alter, Reparatur, Wertdeklaration, schriftliche Anzeige |
| Aufwand | Beleg, Betrag, Währung, Zweck, Datum, Notwendigkeit, bereits erstattete Positionen |
| Recht | Regel-ID und Fassung, Anwendungszeitraum, Norm/Absatz, Quelle/Abrufdatum, geltendes Landprofil, offene Zuständigkeits-/Anrechnungsfragen |
| Entscheidung | Je Anspruch: erfüllt/nicht erfüllt/offen, Betrag/Berechnungsweg oder Leistungsoption, Begründung, Ausnahmebeleg, Reviewer und Freigabezeit |

Buchungsdaten und Belege nur im erforderlichen Umfang verwenden. Für Demo-Daten fiktive Identitäten und Belege erzeugen; keine echten Kundendaten oder Zahlungsinformationen aus dem PDF ableiten.

### 8.3 Anforderungen an jede Wissensregel

Eine freigabefähige Regel braucht: stabile ID; betroffene Kategorien; Rechtsquelle und Normstelle; Rang als Gesetz, Auslegung, Vertrag oder Kulanz; `effective_from` und `applicable_from`; räumlichen Geltungsbereich; notwendige Fakten; exakte Vergleichsoperatoren; Ausnahmen; Ergebnisart und Berechnung; Fristen samt Startpunkt; Anrechnung; Freigabeverantwortlichen und Änderungsgrund.

Beispiel einer Regelbeschreibung, noch keine Implementierung: `EU-DELAY-2026` bewertet nur eindeutig erfasste Flüge mit verifizierter Endankunft und geklärter Ursache. Fehlt die Ankunftszeit, lautet das Ergebnis „Beleg erforderlich“. Fehlt die rechtliche Klärung der Carrierkette, lautet es „Fachprüfung“. Der Höchstbetrag wird niemals allein aus dem Wort „Verspätung“ abgeleitet.

Bei Quellenwiderspruch gilt: einschlägige aktuelle Norm und Rechtsprechung vor vereinfachter FAQ; Airline-Policy darf zwingende Rechte nicht verkürzen. Bestehende Praxisbeispiele sind kein Ersatz für das anwendbare Recht. Nationale Verjährung von EU261-Ansprüchen nicht mit Montreal-Fristen oder zukünftigen EU-Beschwerdefristen gleichsetzen.

## 9. Katalog für spätere synthetische Test- und Demo-Daten

Dies sind fachliche Szenarioentwürfe, keine erzeugten Datensätze. Betragsbeispiele setzen alle ausdrücklich genannten Voraussetzungen voraus. Rechtsüberlappungen bleiben im Pilot Fachfälle.

| ID | Synthetische Konstellation | Erwartete fachliche Aussage |
|---|---|---|
| D01 | EU-Direktflug, 1.200 km, vier Stunden Endankunftsverspätung, gewöhnlicher technischer Defekt belegt | C01; EUR 250 als Ausgleichsempfehlung, menschliche Freigabe. |
| D02 | Gleicher Fall, tatsächliche Ankunft unbekannt | `needs_evidence`; keine erfundene Verspätung. |
| D03 | Annullierung, verlorener Koffer und ausgefallene Hotelnacht in einem Schreiben | C02+C06+C10; ganzer Fall an Spezialisten. |
| D04 | EU-Langstrecke 8.000 km, 3:30 Stunden Verspätung, erfüllte Anspruchsvoraussetzungen | Kürzungsprüfung; EUR 300, nicht automatisch EUR 600. |
| D05 | EU-Verspätung wegen belegtem außergewöhnlichem Unwetter | Kein pauschaler Ausgleich bei erfüllter Ausnahme; Betreuung separat. |
| D06 | EU-Annullierung zehn Tage vorher; Ersatz eine Stunde früher, drei Stunden später | Kein pauschaler Annullierungsausgleich nach dem Vorlauf-/Ersatzfenster. |
| D07 | Unfreiwillige Überbuchung auf US-Inlandsflug, einfacher Flugpreis USD 300, drei Stunden später am Ziel | C03; USD 1.200 DBC bei sonstiger Anspruchsberechtigung. |
| D08 | Kunde bietet freiwillig Sitzverzicht gegen Voucher an | Vereinbarung prüfen; nicht als unfreiwillige Nichtbeförderung abrechnen. |
| D09 | US-Inlandsflug vier Stunden verschoben, Kunde lehnt Reise und Guthaben ab | Refundpfad; keine allgemeine Verspätungspauschale. |
| D10 | Internationale Montreal-Reise, Gepäck nach zwei Tagen zurück, notwendige belegte Käufe EUR 80 | C05; Schaden EUR 80 prüfen, nicht automatisch 1.519 SZR. |
| D11 | Montreal-Gepäck nach 22 Tagen nicht angekommen | C06/Verlustrechte und Bewertung prüfen; bisherige C05-Leistungen berücksichtigen. |
| D12 | Beschädigter Koffer, Meldung erst zehn Tage nach Empfang | Fristproblem anzeigen und fachlich prüfen; kein stiller positiver Standardfall. |
| D13 | Business gebucht, Economy geflogen, EU-Langstrecke; Segmentpreis EUR 1.000 als zulässige Basis festgelegt | C08; EUR 750; Preisbasis und Rechtszuordnung müssen belegt sein. |
| D14 | Sitz 12A statt 14A, beide gleiche Economy-Sitzkategorie, keine Zusatzgebühr | C09; kein automatischer Klassen-Downgradeausgleich. |
| D15 | Bezahltes WLAN auf US-Flug vollständig ausgefallen | C09; Refund der belegten Zusatzgebühr prüfen. |
| D16 | BKK–Tokio, Linienflug, sechs Stunden Abflugverspätung, keine Ausnahme | Thailand-Profil; Geld- und Betreuungsansprüche getrennt, keine EU-Regel nur wegen europäischem Kunden. |
| D17 | Tokio–FRA auf japanischem Carrier, vier Stunden verspätet | Nicht allein wegen FRA EU261 anwenden; Vertrag/Montreal prüfen. |
| D18 | ANA-Inlandsfall, Gepäckschaden | JPY-150.000-Vertragsgrenze nicht als landesweite Pauschale ausgeben. |
| D19 | Chinesischer Inlandsgepäckschaden im Oktober 2026; alte FAQ nennt CNY 100/kg | Quellenkonflikt und Rechtsänderung erkennen; Fachprüfung. |
| D20 | Indien, unfreiwillig nicht befördert, Ersatz drei Stunden später; Basis einschließlich relevanter Treibstoffkomponente INR 4.000 | 200-%-Stufe: INR 8.000 bei erfüllten CAR-Voraussetzungen. |
| D21 | Dieselbe Claim-Beschreibung mit Reisedatum Oktober 2026 und Oktober 2027 nach Reformbeginn | Unterschiedliche Regelversionen auswählen; Zukunftsregel nicht rückwirkend anwenden. |
| D22 | EU-Ausgleich bereits bezahlt; weiterer identischer Antrag über Vertreter | Doppelbearbeitung erkennen, bisherigen Bescheid/Zahlung verifizieren. |
| D23 | C09-Direktbuchung, Leistungsnachweis fehlt | Belegnachforderung und Kontaktweg gemäß Abschnitt 7.1; kein erfundener Ausgleichsbetrag. |
| D24 | C09 über Vermittler gebucht | Buchungskanal im Routing berücksichtigen; daraus keine automatische Haftungsablehnung ableiten. |
| D25 | EU-Abflug genau fünf Stunden verspätet, Kunde verzichtet auf ungenutzten Flug | Gesetzlichen Refundbeginn anwenden; vereinfachte Webseitenformulierung darf Anspruch nicht verhindern. |
| D26 | EU-Annullierung zehn Tage vorher, Ersatz eine Stunde früher und genau vier Stunden später | Vier-Stunden-Grenze ist nicht unterschritten; diese Ausnahme befreit nicht vom Ausgleich. Andere Voraussetzungen separat prüfen. |

Zusätzlich systematisch Grenzwerte variieren: 1.499/1.500/1.501 km, 2:59/3:00/3:01 Stunden, 13/14/15 Tage Vorlauf, gültige/fehlende Belege, widersprüchliche Ursachen, einzelne/mehrere Anliegen, Hin-/Rückreise, unterschiedliche Carrier, Kundenwahl, Teilzahlungen und Fristbeginn. Für Thailand ausdrücklich genau fünf Stunden gegenüber mehr als fünf Stunden testen. Für US-Denied-Boarding Ankunfts-, für Indien Ersatzabflugzeiten verwenden.

## 10. Abnahme und offene Freigaben

Die Wissensgrundlage ist als Demo-Basis geeignet, wenn Fachverantwortliche die Startklassen, den Begriff „ein Anliegen“, die freigegebenen Länderprofile und die erwarteten Szenarioergebnisse bestätigt haben. Jede Empfehlung muss vom Fall über die Regel bis zur Quelle nachvollziehbar sein.

Vor einer operativen Automatisierung sind insbesondere offen:

- **Interne Policies:** Die öffentliche Condor-Fluggastrechteinformation ist in Abschnitt 7.1 berücksichtigt. Vollständige Beförderungsbedingungen, interne Kulanzgrenzen, Reparaturpartner, weitere Beleganforderungen und genehmigte Musterfälle fehlen weiterhin und werden nicht erfunden.
- **Länderergänzungen:** nationale Anspruchs-/Verjährungsfristen und gerichtliche Zuständigkeiten; indische Inlandsgepäckumsetzung; abschließende chinesische Grenzwertbekanntmachung 2026.
- **Internationale Überschneidung:** Anrechnung bei mehreren Rechtsordnungen, Veranstalter, Versicherung, Codeshare und getrennten Tickets.
- **Japan:** belastbare Carrierprofile statt einer vermeintlichen nationalen Pauschalregel; das Nichtauffinden einer allgemeinen Pauschale ersetzt keine individuelle Rechtsprüfung.
- **Pauschalreisen außerhalb der EU:** eigenständige Recherche nach Veranstalter-/Verkaufsmarkt, falls C10 später berechnet statt nur geroutet werden soll.
- **Regelpflege:** explizite Version für EU-Anwendungswechsel 23.10.2027; keine zukünftige Regel durch aktuelle Webseitenzusammenfassungen in alte Fälle einschleusen.

PDF-basierte Erfolgskriterien: Übereinstimmung von Routing, Empfehlung und Antwort mit Expertenurteil; vollständige Erkennung von Mehrfachanliegen; korrekte Belegnachforderung; keine erfundenen Tatsachen/Policies; Aufwand einschließlich Review und Nacharbeit. D01, D02 und D03 bilden die drei obligatorischen Demo-Pfade. Zielwerte und Stichprobengröße sind noch fachlich festzulegen.

## Quellenregister

Normen und Behördeninformationen sind Grundlage der Rechtsabschnitte; Airline-Seiten belegen nur ausdrücklich benannte Vertragsbeispiele. Zugriff jeweils 30.10.2026. Bei nicht durchgängig abrufbaren Seiten wurden verfügbare offizielle Suchauszüge und verlinkte Originaldokumente gegengeprüft; offene Punkte sind oben ausgewiesen.

| Quellenfamilie | Kernquellen und Einordnung |
|---|---|
| Condor | [Fluggastrechte][CONDOR-RIGHTS]: öffentliche Kundeninformation; Abdeckung und rechtliche Abweichungen in Abschnitt 7.1 |
| Europa | [EU261][EU-LAW], [Auslegungsleitlinien][EU-INTERPRET], [Reform mit späterem Anwendungsbeginn][EU-NEXT], [CAA][UK-DELAY], [BAZL][CH-DELAY] |
| USA | DOT: [Refund][US-REFUND], [Nichtbeförderung][US-BOARDING], [Gepäck][US-BAG] |
| Internationales Gepäck | [ICAO-Grenzen][MC-LIMITS], [Vertragsstaaten][MC-PARTIES], [EU-Haftungsumsetzung][MC-EU] |
| Thailand | [Regulation 101][TH-LAW], [Luftbeförderungsgesetz mit Änderungsnachweisen][TH-BAG] |
| China | [Flugregelmäßigkeit][CN-REG], [Gesetz ab Juli 2026][CN-LAW]; [Umstellungserläuterung][CN-CHANGE] ist keine endgültige Grenzwertbekanntmachung |
| Indien | [DGCA CAR Revision 4][IN-CAR], [MoCA Charter][IN-CHARTER]; [Air India][IN-DOWNGRADE] nur ergänzender Vertragsbeleg |
| Japan | [Staatliche Verbraucherinformation][JP-CONSUMER]; [ANA][JP-ANA] und [JAL][JP-JAL] als konkrete Carrierbeispiele |
| Pauschalreise | [Richtlinie 2015/2302][PACKAGE-LAW], [Verbraucherübersicht][PACKAGE-GUIDE], [Reform 2026/1024][PACKAGE-NEXT] |

[CONDOR-RIGHTS]: https://www.condor.com/de/hilfe-kontakt/fluggastrechte.jsp "Condor Fluggastrechte; Abgleich 30.10.2026, einschließlich Sitzplatzreklamation und Quellenkonflikten"
[EU-LAW]: https://eur-lex.europa.eu/eli/reg/2004/261/oj/eng "Verordnung 261/2004, insbesondere Art. 2–10"
[EU-GUIDE]: https://europa.eu/youreurope/citizens/travel/passenger-rights/air/ "Your Europe: Fluggastrechte; Gepäckbetrag dort nicht als aktuelle Grenze verwenden"
[EU-INTERPRET]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ%3AC_202405687 "Kommissionsleitlinien C/2024/5687"
[EU-DOWNGRADE]: https://www.apf.gv.at/flug-downgrade "Agentur für Passagier- und Fahrgastrechte: Downgrade"
[EU-NEXT]: https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=OJ%3AL_202602202 "Verordnung 2026/2202, insbesondere Art. 3 zum Anwendungsbeginn"
[UK-DELAY]: https://www.caa.co.uk/air-passengers/travel-problems-and-rights/flight-delays-and-cancellations/delays/ "UK CAA: Delays"
[UK-DOWNGRADE]: https://www.caa.co.uk/air-passengers/travel-problems-and-rights/flight-delays-and-cancellations/downgrading "UK CAA: Downgrading"
[CH-DELAY]: https://www.bazl.admin.ch/de/ihre-rechte-bei-verspaetungen "BAZL: Schweizer Besonderheiten bei Verspätung"
[US-CARE]: https://www.transportation.gov/airconsumer/airline-cancellation-delay-dashboard "DOT: Airline Cancellation and Delay Dashboard"
[US-REFUND]: https://www.transportation.gov/individuals/aviation-consumer-protection/refunds "DOT: Refunds"
[US-BOARDING]: https://www.transportation.gov/individuals/aviation-consumer-protection/bumping-oversales "DOT: Bumping & Oversales"
[US-BAG]: https://www.transportation.gov/lost-delayed-or-damaged-baggage "DOT: Lost, Delayed, or Damaged Baggage"
[JP-CONSUMER]: https://www.cht.kokusen.go.jp/ja/faq/000151.html "Japan NCAC: Ausfall und Folgekosten; offizieller Suchauszug, Direktabruf eingeschränkt"
[JP-ANA]: https://www.ana.co.jp/en/us/travel-information/cancellation-and-delays/ "ANA: Flight Delays and Cancellations; Vertragsbeispiel"
[JP-JAL]: https://www.jal.co.jp/jp/en/dom/boarding/flex.html "JAL: Flex Traveler System; freiwilliges Vertragsprogramm"
[JP-BAG]: https://www.ana.co.jp/en/se/guide/plan/fare/domestic/fees-list/ "ANA: Excess Value Charge; Vertragsbeispiel"
[TH-SCOPE]: https://www.caat.or.th/aviation/passenger/consumer-protection/passenger-rights/ "CAAT: Geltungsbereich und getrennte Charterregeln"
[TH-LAW]: https://www.caat.or.th/wp-content/uploads/2024/11/REG-of-CAB-No.-101-Measures-to-Protect-Passenger-Rights-on-Domestic-and-International-Scheduled-Flights1.pdf "CAAT: Regulation 101, behördliche inoffizielle englische Übersetzung"
[TH-BAG]: https://www.caat.or.th/wp-content/uploads/2025/10/INTERNATIONAL-AIR-CARRIAGE-ACT-58-amended-by-No.-2-Royal-Decree-2025.pdf "CAAT: International Air Carriage Act einschließlich aktualisierender Fußnoten 2025"
[CN-REG]: https://www.caac.gov.cn/English/Regulations/CCAR/202303/P020230331321500699645.pdf "CAAC: Provisions on the Administration of Flight Regularity, wirksam 2017"
[CN-LAW]: https://www.caac.gov.cn/XXGK/XXGK/FLFG/202512/t20251227_229597.html "Civil Aviation Law; anwendbar ab 01.07.2026, Art. 135–136"
[CN-CHANGE]: https://www.caac.gov.cn/XXGK/XXGK/ZCFBJD/202605/t20260508_230782.html "CAAC: Erläuterung zur geplanten Aufhebung alter Haftungsgrenzen, 08.05.2026; kein Ersatz für endgültige Bekanntmachung"
[IN-CAR]: https://www.dgca.gov.in/digigov-portal/Upload?attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D&flag=iframeAttachView "DGCA CAR Section 3, Series M, Part IV, Rev. 4 vom 25.01.2023, anwendbar 15.02.2023"
[IN-CHARTER]: https://www.civilaviation.gov.in/sites/default/files/2026-01/passenger-charter-moca-india-feb-2019.pdf "MoCA Passenger Charter 2019, offizielle Bereitstellung 2026; nicht als 2026-Neufassung behandeln"
[IN-DOWNGRADE]: https://www.airindia.com/content/dam/air-india/pdfs/conditions-of-carriage-for-passengers-and-baggage.pdf "Air India Conditions of Carriage, 6.4; ergänzender Vertragsnachweis"
[IN-GRIEVANCE]: https://www.civilaviation.gov.in/index.php/grivance "MoCA: Grievance"
[MC-LIMITS]: https://www.icao.int/secretariat/legal/LEB%20Treaty%20Collection%20Documents/2024_Revised_Limits_of_Liability_Under_the_Montreal_Convention_of_1999_en.pdf "ICAO: seit 28.12.2024 geltende Grenzen"
[MC-PARTIES]: https://www.icao.int/sites/default/files/inline-files/mtl99_en.pdf "ICAO: Vertragsstaatenstatus Montreal 1999"
[MC-EU]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A01997R2027-20020530 "Verordnung 2027/97 mit Änderung 889/2002; Haftung und Fristen, historische Beträge durch ICAO-Revision ersetzen"
[MC-LOSS]: https://www.icao.int/sites/default/files/Meetings/AirLawTreaty2026/References/Delayed-Luggage-Turkish-Airlines-Inc-Ltd-vs-Hassan-Othman-Hassan-2025-TZHC-5309-28-August-2025.pdf "Auf ICAO bereitgestellte Entscheidung mit Art.-17-Abs.-3-Verlustregel; keine globale Bindungswirkung des nationalen Urteils"
[MC-NOTICE]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=ecli%3AECLI%3AEU%3AC%3A2018%3A252 "EuGH C-258/16: schriftliche Schadensanzeige"
[PACKAGE-GUIDE]: https://europa.eu/youreurope/citizens/travel/holidays/package-travel/index_en.htm "Your Europe: Package Travel"
[PACKAGE-LAW]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32015L2302 "Richtlinie 2015/2302, insbesondere Art. 13–14"
[PACKAGE-NEXT]: https://boe.es/buscar/doc.php?id=DOUE-L-2026-80677 "Amtliche Veröffentlichung Richtlinie 2026/1024; Anwendungsdatum neuer nationaler Vorschriften"
