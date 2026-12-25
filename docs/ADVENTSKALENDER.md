# Adventskalender 2026 – so war er gebaut

Zum Wiederverwenden. Code: `js/advent.js`, Styles: `app.css` (Klassen `adv…`), Regeln: `firestore.rules` (advent…).
Team-Seite: `#advent-team` (seit v292 keine Kachel mehr, Adresse geht noch). Stand vor dem Umbau: Commit 244f2e3.

## Prinzip
- 1.–24. Dezember, jedes Türchen ab 8 Uhr (prüfen die Firestore-Regeln mit Serverzeit, kein Schummeln über die Handy-Uhr).
- Am Tag selbst geöffnet (8 bis 8 Uhr) = 1 Los, erledigte Challenge = Extra-Los.
- Anmeldung mit Name, Studiengang, Matrikel. Ein Konto pro Person, doppelte werden vor der Ziehung zusammengelegt.
- Hauptpreis: Airfryer, Ziehung am 24.12. durch das Team in der App, Abholung im Club mit Abhol-Code.
- Glückstürchen: festgelegte Öffner-Plätze gewinnen (nicht einfach die ersten 5).

## Extras
- Türchen-Arten: Start, Glückstürchen, Quiz, Challenge (Minispiel, Wunsch, Teilen, Abzeichen, geheimes Spiel), Versteck, Inhalt, Lose-Rad, Glühwein-Bingo, Finale; dazu Rubbelfeld, Meme, Scherz-Türchen.
- Extraleben für Beerpong, Busfahrer, Zapfmeister (höchstens 4, bis 24.12., ❤️ in der Bestenliste).
- Abzeichen „Adventskalender“ (1/5/12/20 Türchen) und Regenbogen-Abzeichen „Heiligabend“.
- Verlosungs-Popup mit Kranz bis Silvester, Balken unter der Advent-Kachel.
- Team: Vorlage einspielen, Türchen bearbeiten, Einlösungen abhaken, Lose-Topf, Ziehung.
- Testen ohne Datenbank: `?zeit=…` (mit `&neu=1` zurücksetzen).

## Datenbank
`advent/t1…t24` Inhalte · `adventT` Lose (nur Zeiten) · `adventName` Anmeldungen (nur Team) · `adventEinl` Einlösungen · `adventZiehung`, `adventGewinn` Ziehung.

## Fürs nächste Jahr
- `ADV_Y` in `js/advent.js` und die Daten in den Regeln anpassen, alte Sammlungen vorher leeren.
- Die Tabelle unten ist die Vorlage aus dem Code. Was im Team-Bereich geändert wurde, steht nur in Firestore (`advent`).

## Türchen-Vorlage
| Tag | Art | Titel | Aufgabe |
|---|---|---|---|
| 1 | start | Willkommen im ExMa-Adventskalender! |  · Extraleben |
| 2 | glueck | Heute ist X-Mas! 🎄 | 1 Freigetränk |
| 3 | challenge | Schau dir die X-Mas-Fotos an | drive |
| 4 | challenge | Busfahrer für den Heimweg | busfahrer ab 20 · Extraleben |
| 5 | inhalt | Unsere X-Mas-Drinks zum Nachmixen |  |
| 6 | versteck | Wir haben etwas versteckt … |  |
| 7 | quiz | Näher dran … | quiz |
| 8 | inhalt | Morgen ist Club! |  |
| 9 | glueck | Letzter Club vor den Prüfungen | 1 Freigetränk |
| 10 | inhalt | Viel Erfolg beim Lernen! 📚 |  |
| 11 | challenge | Zapfmeister in der Lernpause | zapfmeister ab 900 · Extraleben |
| 12 | inhalt | Hinter den Kulissen |  |
| 13 | quiz | Quiz für die Lernpause | quiz |
| 14 | challenge | Dein Wunsch, unser Plan | wunsch |
| 15 | challenge | Beerpong-Challenge | beerpong ab 15 · Extraleben |
| 16 | inhalt | Heute gibt’s 10 Gratislose! 🎁 |  |
| 17 | quiz | Was kostet eigentlich so ein Clubabend? | quiz |
| 18 | rad | Das Lose-Rad | rad |
| 19 | bingo | Glühwein-Bingo | bingo |
| 20 | challenge | Schick die App weiter 📲 | teilen |
| 21 | inhalt | Plätzchen aus dem Airfryer |  |
| 22 | challenge | Sammelfieber | abzeichen |
| 23 | challenge | Das geheime Spiel | geheim |
| 24 | finale | Frohe Weihnachten! 🌈 |  |

## Teilnahmebedingungen
- Teilnahme: alle Gäste der ExMa Bar, ausgenommen das Clubteam. Für die Verlosung sind Name, Studiengang und Matrikel Pflicht. Pro Person zählt ein Konto – Anmeldungen mit gleichem Namen und gleicher Matrikel werden vor der Ziehung zusammengelegt.
- Lose: Jedes Türchen, das am Tag selbst (8 Uhr bis 8 Uhr am Folgetag) geöffnet wird, gibt 1 Los. Challenges geben Extra-Lose.
- Glückstürchen: Es gewinnen die Türchenöffner auf festgelegten Plätzen (z. B. der 3., 7. und 12.). Ob du gewonnen hast, siehst du direkt nach dem Öffnen.
- Ziehung: am 24. Dezember 2026 per Zufall in der App durch das Clubteam. Der Gewinn wird in der App angezeigt; Vorname und Matrikel geben wir ggf. auf Instagram bekannt.
- Abholung: im Club gegen Abhol-Code und Studentenausweis (der Name muss übereinstimmen). Keine Barauszahlung.
- Daten: Name, Studiengang und Matrikel sieht nur das Clubteam. Wir nutzen sie nur für den Adventskalender und löschen sie nach der Abholung.
