# Übergabe: ExMa-Bar-App

Keine Passwörter oder Schlüssel in diese Datei schreiben (das Repo ist öffentlich). Passwörter nur persönlich weitergeben.

## Neuen Abend anlegen
1. In der App ins Team einloggen, Kachel „Neuer Abend“.
2. Titel, Datum, Oberdesign, Hauptfarbe, Specials (Glas und Farbe) und Happy Hour eintragen.
3. Beerpong-Turnier: Haken „Beerpong-Turnier einspielen“ setzen und den Link vom Google-Formular einfügen.
4. „Vorschau ansehen“, dann „Veröffentlichen“. Alle sehen den Abend beim nächsten Öffnen der App.

- Die Push-Nachrichten (5, 3 und 1 Tag vorher, am Tag selbst) kommen dann von allein. „In der App sichtbar ab“ setzen, wenn es geheim bleiben soll.
- Ändern und Löschen geht in derselben Liste. Ein Link muss mit `https://forms.gle/` oder `https://docs.google.com/forms` beginnen.
- Nicht über das Formular: Casino, Silvester, Adventskalender und eigene Animationen. Dafür muss programmiert werden.

## KI-Vorschläge einrichten (einmalig, freiwillig)
1. Konto auf dash.cloudflare.com anlegen (kostenloser Tarif).
2. Workers & Pages → Create → Worker, Name z. B. `ki-abend`, Deploy.
3. „Edit code“: alles durch den Inhalt von `worker/ki-abend.js` ersetzen, Deploy.
4. Beim Worker unter Bindings „Workers AI“ hinzufügen, Variablenname `AI`, Deploy.
5. Die Adresse `https://….workers.dev` in der App unter „Neuer Abend“ → „KI einrichten“ eintragen.

Freies Kontingent: 10.000 „Neuronen“ pro Tag. Die App funktioniert auch ohne KI.

## Konten übergeben
| Wo | Wofür | Übergabe |
|---|---|---|
| GitHub `exmabarapp/ExMa-App` | Code, Veröffentlichung, Push-Versand | Nachfolger als Collaborator oder Konto übergeben |
| Firebase `exma-bar-app` | Daten, Team-Logins, Regeln | Nachfolger als Inhaber hinzufügen |
| Cloudflare | KI-Vorschläge | Konto übergeben oder neu einrichten |

Neues Teammitglied: in Firebase unter Authentication einen Zugang anlegen und die E-Mail (klein geschrieben) in Firestore `team/liste`, Feld `mails`, eintragen.

## Jedes Jahr prüfen
- Matrikel 24, 25, 26 stehen fest im Code (`js/club.js`, `MATRIKEL_KEYS`) und in `firestore.rules`. Für neue Jahrgänge muss beides angepasst werden.

## Wenn etwas nicht geht
- „Veröffentlichen“ klappt nicht: Sind die aktuellen `firestore.rules` in der Firebase-Konsole veröffentlicht? Bist du im Team eingeloggt?
- Keine Push-Nachrichten: GitHub → Actions → „Benachrichtigungen“, letzten Lauf ansehen. GitHub schaltet Zeitpläne nach 60 Tagen ohne Änderung ab, dann dort wieder einschalten.
- KI antwortet nicht: einfach selbst ausfüllen.
