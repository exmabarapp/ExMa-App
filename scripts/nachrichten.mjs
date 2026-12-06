/* Zusätzliche Benachrichtigungen mit festem Tag (alles, was nicht aus einem Clubabend kommt).
   Sie zählen mit zur Tagesgrenze (3 pro Tag, am Clubabend 4) und gehen jeweils nur einmal raus.

   tag:   Datum JJJJ-MM-TT
   zeit:  ab wann (Uhrzeit in Deutschland); bis 3 Stunden danach wird nachgeholt, falls GitHub spät dran ist
   titel, text: was auf dem Handy steht – kurz halten (Titel ca. 40, Text ca. 110 Zeichen)
   link:  optional, Seite in der App, z. B. "#advent" oder "#spiele" */
export const NACHRICHTEN = [
  { tag: "2026-12-14", zeit: "12:30", titel: "Prüfungsphase? Kurze Pause! ☕",
    text: "Ein Türchen, ein Minispiel, dann zurück an den Schreibtisch. Euer Rekord im Dezember wartet noch.", link: "#spiele" },
  { tag: "2026-12-19", zeit: "18:00", titel: "Psst … ExMa Royale 🎰",
    text: "Ab Januar gibt's ein Casino in der App: fünf Tische, und eure Abzeichen werden zu Chips.", link: "" },
  { tag: "2026-12-28", zeit: "17:00", titel: "Zwischen den Jahren 🎆",
    text: "Am 6. Januar starten wir mit der Neujahrsparty ins neue Jahr – und es gibt Limoncello.", link: "" }
];
