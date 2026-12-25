/* ================= Adventskalender (1.–24. Dezember) =================
   Inhalte:    advent/t1 … advent/t24 – schreibt nur das Team; lesbar erst ab 8 Uhr des Tages (prüfen die Regeln, Serverzeit).
   Teilnahme:  adventT/<Konto>    = { o: { "7": Zeit }, c: { "4": { at, ref } } }   (öffentlich lesbar, ohne Namen)
               adventName/<Konto> = { name, mat }                                    (nur Besitzer und Team)
   Lose:       jedes am Tag selbst (8 Uhr bis 8 Uhr) geöffnete Türchen + jede erledigte Challenge = 1 Los.
   Erste 5:    Abfrage adventT orderBy("o.<Tag>") limit 5 – kein eigener Zähler nötig.
   Einlösen:   das Team markiert adventEinl/<Konto>_<Tag> (Liste im Team-Bereich).
   Finale:     Team zieht ein Los → adventZiehung/finale (einmalig) + adventGewinn/<Konto> (Code: nur Gewinner und Team).
   Kosten:     ~1 Schreibvorgang pro Person und Tag, 1 Lesezugriff pro neuem Türchen. */
const ADV_Y = 2026, ADV_H = 8;
const ADV_SPIEL = { beerpong: ["Beerpong", "cups", "Becher"], busfahrer: ["Busfahrer", "score", "Karten"], zapfmeister: ["Zapfmeister", "score", "Punkte"], polnischen: ["Polnischen", "dm", "dm"], drive: ["Google Drive", "", "Ordner"] };
const ADV_ART = { start: "Start", glueck: "Glückstürchen", bingo: "Glühwein-Bingo", rad: "Lose-Rad", erste5: "Erste 5", quiz: "Quizfrage", challenge: "Challenge", inhalt: "Für dich", versteck: "Versteck", finale: "Finale" };
/* Grobgerüst – im Team-Bereich mit „Vorlage einspielen“ in die Datenbank, danach dort frei änderbar */
/* ================= Extraleben (aus dem Adventskalender) =================
   Manche Türchen schenken Extraleben (Feld „leben“). Gibt es nur am Tag des Türchens, gilt bis Heiligabend,
   liegt nur auf dem Handy. Beim Game over in Beerpong, Busfahrer und Zapfmeister: einmal pro Runde weiterspielen.
   Ergebnisse mit Extraleben bekommen in der Bestenliste ein ❤️ (Feld „xl“). */
const Leben = (() => {
  const MAX = 4;   /* mehr Extraleben kann niemand gleichzeitig haben */
  const key = () => advK("exmaLeben");
  const ende = () => new Date(ADV_Y, 11, 25).getTime();   /* gültig bis 24.12., 23:59 */
  const read = () => { try { const s = JSON.parse(localStorage.getItem(key()) || "null"); return s && Array.isArray(s.t) ? s : { n: 0, t: [] }; } catch { return { n: 0, t: [] }; } };
  const write = (s) => { try { localStorage.setItem(key(), JSON.stringify(s)); } catch {} };
  const anzahl = () => Date.now() < ende() ? Math.min(MAX, Math.max(0, read().n | 0)) : 0;
  function gib(tuer, k) { const s = read(); if (s.t.includes(tuer)) return false; s.t.push(tuer); s.n = Math.min(MAX, Math.max(0, s.n | 0) + Math.max(1, k | 0)); write(s); return true; }
  const hat = (tuer) => read().t.includes(tuer);
  function nimm() { if (anzahl() < 1) return false; const s = read(); s.n = anzahl() - 1; write(s); return true; }
  /* Beim Game over fragen: ja() spielt weiter, nein() zeigt das normale Ende */
  function frage(box, ja, nein) {
    const k = anzahl();
    box.hidden = false;
    box.innerHTML = `<div class="bp-card xl-card" role="dialog" aria-label="Extraleben">
      <div class="xl-herz" aria-hidden="true">❤️</div>
      <h3>Extraleben einsetzen?</h3>
      <p class="bus-res">Du hast noch ${k} Extraleben aus dem Adventskalender. Damit spielst du genau da weiter, wo du gerade bist.</p>
      <div class="row2"><button class="ghost" type="button" data-xl="0">Beenden</button><button class="primary" type="button" data-xl="1">❤️ Weiterspielen</button></div>
      <p class="note">Ein Extraleben pro Runde. Ergebnisse damit bekommen in der Bestenliste ein ❤️.</p></div>`;
    box.querySelector('[data-xl="1"]').addEventListener("click", () => { if (!nimm()) { nein(); return; } box.hidden = true; box.innerHTML = ""; ja(); }, { once: true });
    box.querySelector('[data-xl="0"]').addEventListener("click", () => nein(), { once: true });
  }
  return { anzahl, gib, hat, frage };
})();
const xlMark = (e) => e && e.xl ? `<i class="xl-mk" title="mit Extraleben" aria-label="mit Extraleben">❤️</i>` : "";

const ADV_VORLAGE = {
  1: { art: "start", leben: 1, titel: "Willkommen im ExMa-Adventskalender!", text: "Ab heute geht hier jeden Morgen um 8 Uhr ein Türchen auf – bis Heiligabend.\n\nSo geht’s: Jedes Türchen, das du am selben Tag öffnest, ist ein Los. Manche Türchen haben eine kleine Aufgabe – die gibt ein Extra-Los. An den Clubabenden warten Glückstürchen mit Freigetränken.\n\nUnd am 24. verlosen wir unter allen Losen einen Airfryer. Dein erstes Los hast du hiermit schon sicher. 🎟️" },
  2: { art: "glueck", titel: "Heute ist X-Mas! 🎄", text: "Weihnachtsmarkt ab 18 Uhr, Club ab 21 Uhr. Heute verlosen wir unter allen, die dieses Türchen öffnen, 5 Freigetränke für den Abend – ob du dabei bist, siehst du sofort.", preis: "1 Freigetränk", plaetze: [3, 7, 12, 14, 19], btnT: "Infos zum Abend", btnL: "#exma-xmas", meme: { oben: "Wenn du dachtest, heute ist dein Glückstag", unten: "und dann doch wieder selbst zahlst", art: "geld" } },
  3: { art: "challenge", titel: "Schau dir die X-Mas-Fotos an", text: "Die ersten Bilder von gestern sind online. Öffne unseren Fotoordner auf Google Drive – dafür gibt’s ein Extra-Los.", belohnung: "1 Extra-Los", ch: { spiel: "drive", min: 0 }, btnT: "Google Drive öffnen", btnL: "https://drive.google.com/drive/folders/1C5orHPw4jBbj7t3EH7HZjYtHBYrCbyEd?usp=sharing" },
  4: { art: "challenge", leben: 1, titel: "Busfahrer für den Heimweg", text: "Uniwoche geschafft! Für die Fahrt nach Hause: Schaff im Busfahrer mindestens 20 Karten und speicher dein Ergebnis.", belohnung: "1 Extra-Los", ch: { spiel: "busfahrer", min: 20 }, btnT: "Busfahrer spielen", btnL: "#busfahrer" },
  5: { art: "inhalt", titel: "Unsere X-Mas-Drinks zum Nachmixen", text: "Christmas Spritz\n100 ml Prosecco, 4 cl Aperol (oder 2 cl Zimtsirup), ein Schuss Soda, Eis. Mit einem Rosmarinzweig und ein paar Granatapfelkernen servieren.\n\nLebkuchen Espresso Martini\n4 cl Wodka, 3 cl Kaffeelikör, 3 cl frischer Espresso, 1–2 cl Lebkuchensirup. Mit viel Eis kräftig shaken, ins gekühlte Glas abseihen, drei Kaffeebohnen obendrauf." },
  6: { art: "versteck", titel: "Wir haben etwas versteckt …", text: "Irgendwo auf dem Campus wartet eine Überraschung auf dich. Hier ist der erste Hinweis: der Umkreis, in dem es liegt. Wer es findet, darf es behalten!\n\nMorgen gibt’s ein genaueres Bild." },
  7: { art: "quiz", ch: { spiel: "quiz", min: 0 }, titel: "Näher dran …", text: "Noch nicht gefunden? Hier ist ein genaueres Bild vom Versteck. Und eine Quizfrage für ein Extra-Los:", belohnung: "1 Extra-Los", quiz: { frage: "Frage eintragen", opts: ["Antwort A", "Antwort B", "Antwort C", "Antwort D"], ok: 0 } },
  8: { art: "inhalt", titel: "Morgen ist Club!", text: "Der letzte Clubabend vor den Prüfungen steht an – hier kommt das Motto: …" },
  9: { art: "glueck", titel: "Letzter Club vor den Prüfungen", text: "Heute verlosen wir unter allen, die dieses Türchen öffnen, nochmal 5 Freigetränke für den Abend – ob du dabei bist, siehst du sofort.", preis: "1 Freigetränk", plaetze: [2, 6, 11, 15, 23], meme: { oben: "Ich: öffne das Glückstürchen", unten: "Das Freigetränk:", art: "renner" } },
  10: { art: "inhalt", titel: "Viel Erfolg beim Lernen! 📚", text: "Ab heute ist Prüfungsphase – wir drücken euch alle Daumen.\n\nTipp: 25 Minuten lernen, 5 Minuten Pause. Und für die Pause: …" },
  11: { art: "challenge", leben: 1, titel: "Zapfmeister in der Lernpause", text: "Kurz den Kopf frei kriegen: Zapf mindestens 900 Punkte und speicher dein Ergebnis.", belohnung: "1 Extra-Los", ch: { spiel: "zapfmeister", min: 900 }, btnT: "Zapfmeister spielen", btnL: "#zapfmeister" },
  12: { art: "inhalt", titel: "Hinter den Kulissen", text: "So entsteht ein Clubabend – vom Aufbau bis zum letzten Glas." },
  13: { art: "quiz", ch: { spiel: "quiz", min: 0 }, titel: "Quiz für die Lernpause", text: "Kurze Frage, Extra-Los bei richtiger Antwort:", belohnung: "1 Extra-Los", quiz: { frage: "Wie viele Rentiere ziehen den Schlitten des Weihnachtsmanns – Rudolph nicht mitgezählt?", opts: ["6", "8", "9", "12"], ok: 1 } },
  14: { art: "challenge", titel: "Dein Wunsch, unser Plan", text: "Was soll es nächstes Semester geben – ein Drink, ein Motto, ein Spiel? Das Los gibt’s heute nur für einen Wunsch.", belohnung: "1 Los fürs Finale", ch: { spiel: "wunsch", min: 0 }, nurAufgabe: true, btnT: "Wunsch abgeben", btnL: "#wuensche" },
  15: { art: "challenge", leben: 1, titel: "Beerpong-Challenge", text: "Triff mindestens 15 Becher und speicher dein Ergebnis.", belohnung: "1 Extra-Los", ch: { spiel: "beerpong", min: 15 }, btnT: "Beerpong spielen", btnL: "#beerpong" },
  16: { art: "inhalt", titel: "Heute gibt’s 10 Gratislose! 🎁", text: "Weil ihr so fleißig lernt: Hol dir mit einem Tipp 10 Gratislose für den Airfryer.", btnT: "🎁 10 Gratislose abholen", btnL: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", streich: true },
  17: { art: "quiz", ch: { spiel: "quiz", min: 0 }, titel: "Was kostet eigentlich so ein Clubabend?", text: "Für jeden Clubabend kaufen wir vorher ein – Getränke, Deko, alles. Rate mal:", belohnung: "1 Extra-Los", quiz: { frage: "Was haben unsere letzten 3 Einkäufe für die Clubabende zusammen gekostet?", opts: ["… €", "… €", "… €", "… €"], ok: 0 } },
  18: { art: "rad", ch: { spiel: "rad", min: 0 }, titel: "Das Lose-Rad", text: "Heute suchst du dir deine Lose selbst aus: Dreh das Rad auf eine Zahl und nimm sie. Es gibt nur einen Versuch.", belohnung: "Lose deiner Wahl", rad: {} },
  19: { art: "bingo", ch: { spiel: "bingo", min: 0 }, titel: "Glühwein-Bingo", text: "Unter den 9 Feldern verstecken sich 3 Glühweine. Deck so lange Felder auf, wie du willst – findest du alle drei, bevor die 6 leeren Felder aufgedeckt sind, bekommst du ein Extra-Los. Nur ein Spiel pro Person!", belohnung: "1 Extra-Los", bingo: {} },
  20: { art: "challenge", ch: { spiel: "teilen", min: 0 }, titel: "Schick die App weiter 📲", text: "4. Advent – und bald sind alle über die Feiertage weg. Schick die ExMa-App an Leute aus deinem Studiengang, die sie noch nicht haben. Fürs Teilen gibt’s ein Extra-Los.", belohnung: "1 Extra-Los", teilen: true },
  21: { art: "inhalt", titel: "Plätzchen aus dem Airfryer", text: "Damit ihr wisst, was ihr mit dem Hauptpreis anstellt:\n\n250 g Mehl, 125 g kalte Butter, 100 g Zucker, 1 Ei, 1 Päckchen Vanillezucker, 1 Prise Salz zu einem Teig kneten und 30 Minuten kalt stellen. Ausrollen, ausstechen und auf Backpapier in den Airfryer legen. Bei 160 °C etwa 6–8 Minuten backen, bis die Ränder leicht goldig sind. Auskühlen lassen, verzieren, fertig." },
  22: { art: "challenge", titel: "Sammelfieber", text: "Hol dir heute ein neues Abzeichen – egal welches. Dafür gibt’s ein Extra-Los.", belohnung: "1 Extra-Los", ch: { spiel: "abzeichen", min: 0 }, btnT: "Meine Abzeichen", btnL: "#abzeichen" },
  23: { art: "challenge", titel: "Das geheime Spiel", text: "In der App versteckt sich ein Spiel, das nirgends im Menü steht. Hinweis: Manchmal muss man einfach hartnäckig sein – tipp ein paar Mal ganz schnell auf etwas, das du oben auf fast jeder Seite siehst. Wer es heute findet, bekommt ein Extra-Los.", belohnung: "1 Extra-Los", ch: { spiel: "geheim", min: 0 } },
  24: { art: "finale", titel: "Frohe Weihnachten! 🌈", text: "Danke, dass ihr 24 Tage dabei wart. Als Geschenk gibt’s heute ein besonderes Abzeichen für alle, die dieses Türchen öffnen.\n\nUnd heute um 12 Uhr ziehen wir den Gewinner des Airfryers – schau dann nochmal rein!" },
};
/* Vorlage eines Türchens im Format der Datenbank (wie „Vorlage in leere Türchen einspielen“) */
function advVorlage(n) {
  if (!ADV_VORLAGE[n]) return null;
  const v = JSON.parse(JSON.stringify(ADV_VORLAGE[n]));
  if (v.ch) v.ch.feld = ADV_SPIEL[v.ch.spiel] ? ADV_SPIEL[v.ch.spiel][1] : "";
  return v;
}
const ADV_BED = `Teilnahme: alle Gäste der ExMa Bar, ausgenommen das Clubteam. Für die Verlosung sind Name, Studiengang und Matrikel Pflicht. Pro Person zählt ein Konto – Anmeldungen mit gleichem Namen und gleicher Matrikel werden vor der Ziehung zusammengelegt.
Lose: Jedes Türchen, das am Tag selbst (8 Uhr bis 8 Uhr am Folgetag) geöffnet wird, gibt 1 Los. Challenges geben Extra-Lose.
Glückstürchen: Es gewinnen die Türchenöffner auf festgelegten Plätzen (z. B. der 3., 7. und 12.). Ob du gewonnen hast, siehst du direkt nach dem Öffnen.
Ziehung: am 24. Dezember ${ADV_Y} per Zufall in der App durch das Clubteam. Der Gewinn wird in der App angezeigt; Vorname und Matrikel geben wir ggf. auf Instagram bekannt.
Abholung: im Club gegen Abhol-Code und Studentenausweis (der Name muss übereinstimmen). Keine Barauszahlung.
Daten: Name, Studiengang und Matrikel sieht nur das Clubteam. Wir nutzen sie nur für den Adventskalender und löschen sie nach der Abholung.`;

const advParts = (d = new Date()) => {
  const p = Object.fromEntries(berlin({ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, +x.value || 0]));
  return { y: p.year, m: p.month, d: p.day, h: p.hour };
};
/* Türchen, für das es gerade ein Los gibt (8 Uhr bis 8 Uhr) – 0 außerhalb */
function advHeute(d = new Date()) {
  const s = advParts(new Date(d.getTime() - ADV_H * 3600e3));
  return s.y === ADV_Y && s.m === 12 && s.d <= 24 ? s.d : 0;
}
/* Ist Türchen n schon offen (ab 8 Uhr seines Tages)? */
function advOffen(n, d = new Date()) {
  const p = advParts(d);
  if (p.y !== ADV_Y || p.m < 12) return p.y > ADV_Y;
  return p.d > n || (p.d === n && p.h >= ADV_H);
}
const advZeit = () => { const p = advParts(); return p.y === ADV_Y && p.m === 12 && p.d <= 24; };
const advCode = (uid, n) => {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", str = `${uid}|${n}|exma`; let h = 2166136261, out = "";
  for (let r = 0; r < 6; r++) { for (const ch of str + r) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } out += A[h % 32]; }
  return out.slice(0, 3) + "-" + out.slice(3);
};

/* Zeit-Vorschau (?zeit=…): eigener Speicher, nichts geht in die Datenbank. Türchen-Inhalt kommt aus der Datenbank,
   wenn das Gerät im Team angemeldet ist (die Regeln erlauben dem Team alles), sonst aus der Vorlage. */
const ADV_PV = !!window.__zeitVorschau;
const advK = (k) => (ADV_PV ? k + "V" : k);
const Advent = (() => {
  const PV = ADV_PV;
  const K_ME = advK("exmaAdvMe"), K_SEEN = advK("exmaAdvSeen"), K_T = (n) => advK("exmaAdvT" + n);
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let me = jget(K_ME, { o: [], c: [], name: "", stg: "", mat: "" }), loaded = false;
  /* Vorschau mit &neu=1: Lose und Rad-Versuch bei jedem Laden zurücksetzen (Anmeldung bleibt), zum mehrfachen Ausprobieren */
  if (PV && /[?&]neu(=|&|$)/.test(location.search)) { me.o = []; me.c = []; me.cn = {}; me.qf = []; me.qa = {}; jset(K_ME, me); try { Object.keys(localStorage).filter((k) => /^exmaAdv(R|B|G|T)\d+V?$/.test(k) || k === "exmaAdvSeenV").forEach((k) => localStorage.removeItem(k)); } catch {} }
  if (me.name && !me.stg) me.name = "";   /* ältere Anmeldung ohne Studiengang: einmal neu anmelden */
  const seen = () => new Set(jget(K_SEEN, []));
  const markSeen = (n) => { const s = seen(); s.add(n); jset(K_SEEN, [...s]); };
  const lose = () => me.o.length + me.c.filter((n) => !(me.qf || []).includes(n)).reduce((a, n) => a + ((me.cn || {})[n] || 1), 0);
  const uid = () => FB.user && FB.user.uid;
  /* Kurz auf die Verbindung warten (App direkt im Kalender geöffnet, z. B. über eine Benachrichtigung): sonst fehlen Lose und Inhalt */
  const bereit = () => new Promise((res) => {
    const t0 = Date.now();
    (function w() { if ((Live.remote && uid()) || FB.off || Date.now() - t0 > 8000) res(); else setTimeout(w, 150); })();
  });

  async function load() {
    if (PV || loaded) return me;
    await bereit();
    if (!Live.remote || !uid() || loaded) return me;
    try {
      const [t, nm] = await Promise.all([FB.db.doc("adventT/" + uid()).get(), FB.db.doc("adventName/" + uid()).get()]);
      if (t.exists) {
        const d = t.data(); me.o = Object.keys(d.o || {}).map(Number); me.c = Object.keys(d.c || {}).map(Number); Badges.tuer(me.o.length);
        me.cn = {}; for (const [k, v] of Object.entries(d.c || {})) { const m = v && typeof v.ref === "string" && /^r:[1-5]$/.exec(v.ref); if (m) me.cn[k] = +m[0].slice(2); }
        me.qa = {}; me.qf = [];
        for (const [k, v] of Object.entries(d.c || {})) if (v && v.ref === "b:0") me.qf.push(+k);
        for (const [k, v] of Object.entries(d.c || {})) if (v && typeof v.ref === "string" && v.ref.startsWith("q:")) {
          const i = +v.ref.slice(2), cd = jget(K_T(k), null); me.qa[k] = i;
          if (cd && cd.d && cd.d.quiz && cd.d.quiz.ok !== i) me.qf.push(+k);
        }
      }
      if (!t.exists) { me.o = []; me.c = []; }
      if (nm.exists) { const v = nm.data(); me.name = v.name; me.stg = v.stg || ""; me.mat = v.mat; }
      else me.name = "";   /* dieses Konto ist nicht angemeldet (z. B. nach Team-Login): Anmeldung zeigen statt stumm scheitern */
      loaded = true; jset(K_ME, me);
    } catch (e) { console.warn("Advent laden", e); }
    return me;
  }
  /* Inhalt eines Türchens: einmal laden, dann vom Handy (2 h, damit spätere Korrekturen ankommen) */
  async function inhalt(n) {
    if (PV) {
      const tpl = ADV_VORLAGE[n] ? { ...ADV_VORLAGE[n], vorschau: true, nurVorlage: true } : null;
      if (!Live.remote) return tpl;
      try { const s = await FB.db.doc("advent/t" + n).get(); return s.exists ? { ...s.data(), vorschau: true } : tpl; } catch { return tpl; }
    }
    const c = jget(K_T(n), null);
    if (c && Date.now() - c.t >= 0 && Date.now() - c.t < 2 * 3600e3) return c.d;
    await bereit();
    if (!Live.remote) return c ? c.d : null;
    try {
      const s = await FB.db.doc("advent/t" + n).get();
      const d = s.exists ? s.data() : advVorlage(n);   /* noch nichts eingespielt: Vorlage zeigen statt „Hier kommt gleich noch was rein“ */
      jset(K_T(n), { t: s.exists ? Date.now() : Date.now() - 105 * 60e3, d }); return d;
    } catch (e) {
      if (e && e.code === "permission-denied") return { zu: true };
      console.warn("Türchen laden", e);
      /* Ladefehler (offline, Datenbank überlastet …) ist etwas anderes als „noch kein Inhalt“ */
      return c ? c.d : { fehler: (e && e.code) || "unbekannt" };
    }
  }
  async function anmelden(name, stg, mat) {
    if (PV) { me.name = name; me.stg = stg; me.mat = mat; jset(K_ME, me); return; }
    await FB.db.doc("adventName/" + uid()).set({ name, stg, mat });
    me.name = name; me.stg = stg; me.mat = mat; jset(K_ME, me);
  }
  /* Los speichern: Gibt es noch kein Los-Dokument, wird es neu angelegt. Ein „update“ auf ein fehlendes
     Dokument lehnen die Regeln mit „keine Berechtigung“ ab (nicht mit „nicht gefunden“) – darum vorher nachsehen. */
  async function losSchreiben(feld, n, v) {
    const ref = FB.db.doc("adventT/" + uid());
    const neu = () => ref.set(feld === "o" ? { o: { [n]: v }, c: {} } : { o: {}, c: { [n]: v } });
    const dazu = () => ref.update({ [feld + "." + n]: v });
    const da = (await ref.get()).exists;
    try { await (da ? dazu() : neu()); }
    catch (e) { await (da ? neu() : dazu()); }   /* falls ein zweites Gerät gerade dasselbe Dokument angelegt hat */
  }
  /* Los für das heutige Türchen (nur am Tag selbst, nur einmal) */
  async function oeffnen(n) {
    markSeen(n);
    if (PV) { if (!me.name || n !== advHeute() || me.o.includes(n)) return false; me.o.push(n); jset(K_ME, me); Badges.tuer(me.o.length); return true; }
    await bereit(); await load();
    if (!Live.remote || !uid() || !me.name || n !== advHeute() || me.o.includes(n)) return false;
    await losSchreiben("o", n, FB.fv.serverTimestamp());
    me.o.push(n); jset(K_ME, me); Badges.tuer(me.o.length); return true;
  }
  async function challenge(n, refId) {
    if (PV) { if (!me.name || n !== advHeute() || me.c.includes(n)) return false; me.c.push(n); jset(K_ME, me); toastAdv(`Challenge geschafft – Extra-Los für Türchen ${n}! 🎟️ (Vorschau)`); const st = $("advChSt"); if (st) { st.textContent = "✓ geschafft"; st.className = "st ok"; } advProg(); return true; }
    if (!Live.remote || !uid() || !me.name || n !== advHeute() || me.c.includes(n)) return false;
    await losSchreiben("c", n, { at: FB.fv.serverTimestamp(), ref: refId || "" });
    /* erst jetzt (Speichern hat geklappt) als vergeben anzeigen */
    me.c.push(n); jset(K_ME, me); advMelden(`Challenge geschafft – Extra-Los für Türchen ${n} gesichert! 🎟️`);
    const st = $("advChSt"); if (st) { st.textContent = "✓ geschafft"; st.className = "st ok"; }
    const rw = document.querySelector(`.adv-grid .dr[data-n="${n}"] .rw`); if (rw && typeof advIcon === "function") rw.innerHTML = advIcon("stern");
    if (typeof advProg === "function") advProg(); return true;
  }
  /* Extra-Los für das heutige Türchen n speichern und das Ergebnis immer sichtbar melden.
     Gibt true nur zurück, wenn das Los wirklich in der Datenbank steht. Wirft nie. */
  async function extraLos(n) {
    if (PV) return challenge(n, "");
    if (n !== advHeute() || me.c.includes(n)) return false;
    await bereit(); await load();
    if (me.c.includes(n)) return false;
    if (!Live.remote || !uid()) { advMelden(`Keine Verbindung – dein Extra-Los für Türchen ${n} ist noch nicht gespeichert. Versuch es gleich nochmal.`, true); return false; }
    if (!me.name) { advMelden(`Für das Extra-Los erst im Adventskalender anmelden (Türchen ${n} öffnen).`, true); return false; }
    try { return await challenge(n, ""); }
    catch (e) { console.warn("Extra-Los", e); advMelden(advFehler(e), true); return false; }
  }
  /* Nach jedem gespeicherten Spielstand: passt er zur heutigen Challenge? */
 async function spielstand(spiel, wert, refId) {
  const n = advHeute();
  if (!n || me.c.includes(n) || !me.name) return;

  const d = jget(K_T(n), null);
  const ch = d && d.d && d.d.ch;

  if (!ch || ch.spiel !== spiel || wert < ch.min) return;

  try {
    await challenge(n, refId);
  } catch (e) {
    console.warn("Challenge", e);
    advMelden(advFehler(e), true);   /* Spielstand ist gespeichert, das Extra-Los nicht: sichtbar machen */
  }
}

/* Aufgabe ohne Spielstand: „wunsch“, „foto“, „teilen“, „abzeichen“, „geheim“, „drive“ (oder „frei“ = Wunsch).
   Zählt nur, wenn das heutige Türchen genau diese Aufgabe hat – sonst passiert still nichts
   (z. B. ein neues Abzeichen an einem Tag ohne Abzeichen-Challenge). Fehler beim Speichern werden gemeldet. */
async function aufgabe(kind) {
  const n = advHeute();
  if (!n || me.c.includes(n)) return false;
  const d = await inhalt(n);
  const ch = d && d.ch;
  if (!ch || !(ch.spiel === kind || (kind === "wunsch" && ch.spiel === "frei"))) return false;
  return extraLos(n);
}
window.__advAufgabe = aufgabe;
  /* Quiz: eine Antwort pro Türchen (die Regeln verbieten Änderungen). Nur die richtige gibt ein Los. */
  async function quiz(n, i, ok) {
    if (PV) { if (!me.name || n !== advHeute() || me.c.includes(n)) return false; me.qa = me.qa || {}; me.qa[n] = i; if (i !== ok) me.qf = [...new Set([...(me.qf || []), n])]; me.c.push(n); jset(K_ME, me); return true; }
    if (!Live.remote || !uid() || !me.name || n !== advHeute() || me.c.includes(n)) return false;
    me.qa = me.qa || {}; me.qa[n] = i;
    if (i !== ok) { me.qf = [...new Set([...(me.qf || []), n])]; }
    const ref = FB.db.doc("adventT/" + uid()), v = { at: FB.fv.serverTimestamp(), ref: "q:" + i };
    await losSchreiben("c", n, v);
    me.c.push(n); jset(K_ME, me); return true;
  }
  async function platz(n) {
    if (!Live.remote || !uid()) return null;
    try {
      const q = await FB.db.collection("adventT").orderBy("o." + n).limit(5).get();
      const i = q.docs.findIndex((d) => d.id === uid());
      if (i >= 0) return i + 1;
      return me.o.includes(n) ? 6 : null;
    } catch (e) { console.warn("Erste 5", e); return null; }
  }
  /* Glückstürchen: Es gewinnen die Türchenöffner auf den Plätzen aus dem Türchen. Ergebnis sofort, einmal geprüft und gemerkt. */
  async function glueck(n, d) {
    if (PV) { const pl = ((d && d.plaetze) || [1]).map(Number); return { plaetze: pl, platz: new URLSearchParams(location.search).has("gewinn") ? pl[0] : 0 }; }
    const K = "exmaAdvG" + n, c = jget(K, null); if (c) return c;
    if (!Live.remote || !uid()) return null;
    const pl = ((d && d.plaetze) || []).map(Number).filter((x) => x > 0).sort((a, b) => a - b);
    if (!me.o.includes(n) || !pl.length) { const r = { plaetze: pl, platz: 0 }; jset(K, r); return r; }
    try {
      const q = await FB.db.collection("adventT").orderBy("o." + n).limit(pl[pl.length - 1]).get();
      const i = q.docs.findIndex((d) => d.id === uid());
      const r = { plaetze: pl, platz: i >= 0 ? i + 1 : 0 }; jset(K, r); return r;
    } catch (e) { console.warn("Glückstürchen", e); return null; }
  }
  /* Glühwein-Bingo: Ergebnis einmalig speichern – b:1 gewonnen (Los), b:0 verloren (kein Los, aber gesperrt) */
  async function bingo(n, gewonnen) {
    if (PV) { if (!me.name || n !== advHeute() || me.c.includes(n)) return false; if (!gewonnen) me.qf = [...new Set([...(me.qf || []), n])]; me.c.push(n); jset(K_ME, me); return true; }
    if (!Live.remote || !uid() || !me.name || n !== advHeute() || me.c.includes(n)) return false;
    if (!gewonnen) me.qf = [...new Set([...(me.qf || []), n])];
    const ref = FB.db.doc("adventT/" + uid()), v = { at: FB.fv.serverTimestamp(), ref: gewonnen ? "b:1" : "b:0" };
    await losSchreiben("c", n, v);
    me.c.push(n); jset(K_ME, me); return true;
  }
  /* Lose-Rad: gewählte Zahl → 1–5 Lose (1–5), 2 (6–20), 3 (21–30), 1 (darüber, zu gierig). Einmalig gespeichert als ref „r:<Lose>“ */
  const radLose = (z) => (z <= 5 ? z : z <= 20 ? 2 : z <= 30 ? 3 : 1);
  async function rad(n, zahl) {
    const k = radLose(zahl);
    if (PV) { if (!me.name || n !== advHeute() || me.c.includes(n)) return 0; me.c.push(n); (me.cn = me.cn || {})[n] = k; jset(K_ME, me); return k; }
    if (!Live.remote || !uid() || !me.name || n !== advHeute() || me.c.includes(n)) return 0;
    await losSchreiben("c", n, { at: FB.fv.serverTimestamp(), ref: "r:" + k });
    me.c.push(n); (me.cn = me.cn || {})[n] = k; jset(K_ME, me); return k;
  }
  async function eingeloest(n) {
    if (PV) return false;
    try { return (await FB.db.doc(`adventEinl/${uid()}_${n}`).get()).exists; } catch { return false; }
  }
  async function finale() {
    if (PV || Date.now() < new Date(ADV_Y, 11, 24, 12, 0)) return { offen: true };
    if (!Live.remote || !uid()) return null;
    try {
      const g = await FB.db.doc("adventGewinn/" + uid()).get();
      if (g.exists) return { ich: true, ...g.data() };
      const z = await FB.db.doc("adventZiehung/finale").get();
      return z.exists ? { ich: false, ...z.data() } : { offen: true };
    } catch (e) { console.warn("Finale", e); return null; }
  }
  return { me: () => me, load, inhalt, anmelden, oeffnen, challenge, extraLos, spielstand, aufgabe, quiz, bingo, rad, radLose, platz, glueck, eingeloest, finale, seen, lose, uid };
})();
function toastAdv(t, ms = 3200) {
  let el = $("advToast");
  if (!el) { el = document.createElement("div"); el.id = "advToast"; el.className = "adv-toast"; document.body.appendChild(el); }
  el.textContent = t; el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
  clearTimeout(toastAdv.t); toastAdv.t = setTimeout(() => el.classList.remove("show"), ms);
}
/* Hinweis, der auch ankommt, wenn man gerade in einer anderen App ist (z. B. Google Drive):
   Ist die App im Hintergrund, erscheint er erst, wenn man zurückkommt. Fehler bleiben länger stehen. */
function advMelden(t, fehler) {
  const zeigen = () => toastAdv(t, fehler ? 6500 : 3600);
  if (!document.hidden) { zeigen(); return; }
  const f = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", f); setTimeout(zeigen, 500); };
  document.addEventListener("visibilitychange", f);
}
/* Verständliche Meldung zu einem Firebase-Fehler beim Speichern */
function advFehler(e, was = "Extra-Los") {
  const c = e && e.code;
  if (c === "resource-exhausted") return `Die Datenbank ist gerade überlastet – dein ${was} ist noch nicht gespeichert. Versuch es später nochmal (bis morgen 8 Uhr).`;
  if (c === "permission-denied") return `Dein ${was} wurde von der Datenbank nicht angenommen – sag dem Clubteam kurz Bescheid.`;
  return `Dein ${was} ist noch nicht gespeichert – prüf dein Internet und versuch es nochmal.`;
}

/* ---------- Kachel im Hauptmenü (1.–26.12.): Lichterkette im Nachthimmel, Dorf in der Ferne ---------- */
let advDorfSvg = "";
function advDorf() {
  if (advDorfSvg) return advDorfSvg;
  const W = 390; let x = -6, houses = "", wins = "", snow = "", rnd = 7;
  const R = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
  while (x < W + 10) {
    const w = 20 + R() * 26, h = 16 + R() * 24, base = 78, roof = 7 + R() * 10, top = base - h;
    if (R() < .14) { const cx = x + w / 2; houses += `<path d="M${x.toFixed(1)} ${base}V${top.toFixed(1)}L${(cx - 4).toFixed(1)} ${(top - 4).toFixed(1)}L${cx.toFixed(1)} ${(top - 22).toFixed(1)}L${(cx + 4).toFixed(1)} ${(top - 4).toFixed(1)}L${(x + w).toFixed(1)} ${top.toFixed(1)}V${base}Z" fill="#2a2347"/>`; wins += `<rect x="${(cx - 1.2).toFixed(1)}" y="${(top - 8).toFixed(1)}" width="2.4" height="3" fill="#ffcf7a" opacity=".85"/>`; }
    else {
      houses += `<path d="M${x.toFixed(1)} ${base}V${top.toFixed(1)}L${(x + w / 2).toFixed(1)} ${(top - roof).toFixed(1)}L${(x + w).toFixed(1)} ${top.toFixed(1)}V${base}Z" fill="${R() < .5 ? "#2a2347" : "#231d3c"}"/>`;
      snow += `<path d="M${(x - 1).toFixed(1)} ${(top + .5).toFixed(1)}L${(x + w / 2).toFixed(1)} ${(top - roof - .5).toFixed(1)}L${(x + w + 1).toFixed(1)} ${(top + .5).toFixed(1)}L${(x + w / 2).toFixed(1)} ${(top - roof + 2.2).toFixed(1)}Z" fill="#e4def5" opacity=".7"/>`;
      const nw = Math.floor(w / 8);
      for (let k = 0; k < nw; k++) if (R() < .75) { const wx = x + 4 + k * 8, wy = top + 4 + R() * (h - 10); wins += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="3" height="3.8" rx=".5" fill="${R() < .2 ? "#ff8a5a" : "#ffcf7a"}" opacity="${(.6 + R() * .4).toFixed(2)}"/>`; }
    }
    x += w + 2 + R() * 6;
  }
  const tiny = Array.from({ length: 28 }, (_, i) => `<circle cx="${(i * 14.3 + 5).toFixed(1)}" cy="${(36 + Math.sin(i * 1.7) * 4).toFixed(1)}" r=".9" fill="${["#ffd27a", "#ff6a5a", "#9fe0ff", "#fff0c4"][i % 4]}" opacity=".7"/>`).join("");
  advDorfSvg = `<svg class="dorf" viewBox="0 0 ${W} 78" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="advDn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2140" stop-opacity="0"/><stop offset="1" stop-color="#3a2f5a" stop-opacity=".55"/></linearGradient><filter id="advDg"><feGaussianBlur stdDeviation="1.6"/></filter></defs>
    <rect x="0" y="16" width="${W}" height="62" fill="url(#advDn)"/>${houses}${snow}<g filter="url(#advDg)">${wins}</g>${wins}${tiny}<rect x="0" y="72" width="${W}" height="6" fill="#e4def5" opacity=".22"/></svg>`;
  return advDorfSvg;
}
function advTile() {
  if (!advZeit()) return "";
  const p = advParts(), seen = Advent.seen(), heute = advHeute();
  const n = heute || Math.min(24, p.d), offen = advOffen(n), weih = p.d > 24;
  const neu = offen && !weih && !seen.has(n);
  const k = [...seen].filter((x) => x <= 24).length;
  const W = 390, pts = Array.from({ length: 24 }, (_, i) => [14 + i * ((W - 28) / 23), 12 + 14 * Math.sin(Math.PI * (i / 23)) + (i % 2 ? 3 : 0)]);
  const wire = "M0 10 " + pts.map(([x, y]) => `L${x.toFixed(1)} ${(y - 6).toFixed(1)}`).join(" ") + ` L${W} 10`;
  const bulbs = pts.map(([x, y], i) => {
    const t = neu && i + 1 === n, lit = seen.has(i + 1);
    const col = t ? "#ff5a4a" : lit ? ["#ffd27a", "#e9b77c", "#fff0c4"][i % 3] : "#3a3550";
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${t ? `<circle class="adv-puls" r="13" fill="${col}" opacity=".35"/>` : lit ? `<circle r="9" fill="${col}" opacity=".28"/>` : ""}<rect x="-2.2" y="-8" width="4.4" height="4" rx="1" fill="#141020"/><ellipse cy="${t ? 1.5 : .5}" rx="${t ? 4.6 : 3.4}" ry="${t ? 6.4 : 5}" fill="${col}"/></g>`;
  }).join("");
  const nxt = Math.min(24, n + 1);
  const [ttl, sub, tur] = weih ? ["Frohe <em>Weihnachten</em>", "Wer hat den Airfryer gewonnen?", 24]
    : !offen ? [`Türchen <em>${n}</em> kommt`, "Heute um 8 Uhr geht’s los", n]
    : neu ? [`Türchen <em>${n}</em> leuchtet`, k ? `${k} ${k === 1 ? "Licht" : "Lichter"} an · noch ${24 - n} bis Heiligabend` : `Noch ${24 - n} Türchen bis Heiligabend`, n]
    : n === 24 ? ["Heute ist <em>Finale</em>", "Der Airfryer wird verlost", 24]
    : [`Türchen <em>${nxt}</em> kommt`, `${p.d === n + 1 ? "Heute" : "Morgen"} um 8 Uhr${k ? ` · ${k} ${k === 1 ? "Licht" : "Lichter"} an` : ""}`, nxt];
  return `<a class="adv-tile${neu ? "" : " zu"}" href="#advent" aria-label="Adventskalender"><svg class="k" viewBox="0 0 ${W} 56" preserveAspectRatio="none" aria-hidden="true"><path d="${wire}" fill="none" stroke="#06050a" stroke-width="1.6"/>${bulbs}</svg>${advDorf()}
    <span class="tx"><span class="lab">Adventskalender</span><span class="ttl">${ttl}</span><span class="sub">${sub}</span></span>
    <span class="sp" aria-hidden="true"></span><span class="md" aria-hidden="true"><span class="fr"></span><span class="l"></span><span class="d"><b>${tur}</b></span></span></a>`;
}

/* ---------- Kalender-Seite ---------- */
const ADV_LAYOUT = [[14], [3], [24, "big"], [19], [8], [11], [6, "wide"], [21], [1], [16], [9], [22], [5], [12], [18], [2], [20], [7], [13], [4], [10], [23], [15], [17]];
const ADV_ROT = [2, 6, 9, 24], ADV_GRUEN = [3, 16, 20, 21], ADV_GELB = [11, 12, 15, 22];
const ADV_IC = {
  los: '<path d="M4 8h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 8v10" stroke-dasharray="2 2"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  stern: '<path d="M12 4l2.2 5 5.3.5-4 3.6 1.2 5.2L12 15.6 7.3 18.3l1.2-5.2-4-3.6 5.3-.5z"/>',
};
const advIcon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ADV_IC[k]}</svg>`;
function renderAdvent() {
  const me = Advent.me(), seen = Advent.seen(), heute = advHeute();
  const X = EVENTS.find((e) => e.thema === "xmas") || EVENTS[EVENTS.length - 1];
  const scene = (SCENES.xmas || sceneXmas)().slice(0, 3).map((l, k) => `<svg viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice">${prefixIds(l, "adv" + k + "_")}</svg>`).join("");
  const door = ([n, sp]) => {
    const open = seen.has(n) || me.o.includes(n), today = !open && advOffen(n) && n === heute;
    const cls = ["dr", ADV_ROT.includes(n) ? "r" : ADV_GRUEN.includes(n) ? "g" : ADV_GELB.includes(n) ? "y" : "", sp || "", open ? "open" : today ? "today" : advOffen(n) ? "" : "fut"].join(" ");
    const sub = { 2: "Club", 9: "Club", 6: "Nikolaus", 24: "Finale" }[n];
    const ic = me.c.includes(n) ? "stern" : me.o.includes(n) ? "los" : "ok";
    return `<button type="button" class="${cls}" data-n="${n}" aria-label="Türchen ${n}"><span class="pn"><span>${n}</span>${sub ? `<em>${sub}</em>` : ""}</span>${open ? `<span class="rw">${advIcon(ic)}</span>` : ""}</button>`;
  };
  const L = Advent.lose(), N = Math.max(seen.size, me.o.length);
  pageShell("adv-page t-xmas", "Adventskalender", `
    <div class="adv-prog"><span><b id="advN">${N}</b> von 24 geöffnet</span><span class="bar"><i id="advBar" style="width:${(100 * N / 24).toFixed(1)}%"></i></span><span class="adv-lose">${advIcon("los")} <b id="advLose">${L}</b> <span id="advLoseW">${L === 1 ? "Los" : "Lose"}</span></span></div>
    <div class="adv-board" style="${themeStyle(X.th)}"><div class="adv-bg" aria-hidden="true">${scene}</div><div class="adv-grid">${ADV_LAYOUT.map(door).join("")}</div></div>
    <p class="adv-hint">Jedes Türchen öffnet um 8 Uhr. Ein Los gibt’s nur am Tag selbst – hinter offenen Türchen wächst das Winterbild zusammen.</p>
    <details class="adv-bed"><summary>Teilnahmebedingungen</summary><p>${esc(ADV_BED).replace(/\n/g, "<br>")}</p></details>`);
  document.querySelectorAll(".adv-bg svg").forEach((s) => s.pauseAnimations && s.pauseAnimations());
  document.querySelectorAll(".adv-grid .dr").forEach((b) => b.addEventListener("click", () => advTap(b)));
  const vorher = JSON.stringify([me.o, me.c, me.name]);
  Advent.load().then((m) => {
    advProg();
    /* Daten kamen erst jetzt aus der Datenbank (neues Gerät): Türchen neu zeichnen, solange keine Karte offen ist */
    if (JSON.stringify([m.o, m.c, m.name]) !== vorher && location.hash === "#advent" && !$("advSheet")) renderAdvent();
  });
}
function advProg() {
  const me = Advent.me(), N = new Set([...Advent.seen(), ...me.o]).size, L = Advent.lose();
  if ($("advN")) { $("advN").textContent = N; $("advBar").style.width = (100 * N / 24).toFixed(1) + "%"; }
  if ($("advLose")) { $("advLose").textContent = L; $("advLoseW").textContent = L === 1 ? "Los" : "Lose"; }
}
function advTap(b) {
  const n = +b.dataset.n;
  if (!advOffen(n)) {
    b.classList.remove("wig"); void b.offsetWidth; b.classList.add("wig");
    const p = advParts();
    toastAdv(p.m === 12 || p.y > ADV_Y ? `Türchen ${n} geht am ${n}.12. um 8 Uhr auf` : `Der Kalender startet am 1. Dezember um 8 Uhr`);
    return;
  }
  if (b.classList.contains("open")) { advSheet(n); return; }
  b.classList.add("opening");
  setTimeout(() => { b.classList.remove("opening", "today"); b.classList.add("open"); advSheet(n); }, 720);
}
addEventListener("hashchange", () => { if ($("advSheet")) advClose(); });   /* Türchen-Karte schließt bei jedem Seitenwechsel, auch mit der Zurück-Geste */
function advClose() { const s = $("advSheet"); if (!s) return; s.classList.add("out"); $("advSheetBg").classList.add("out"); setTimeout(() => { s.remove(); $("advSheetBg") && $("advSheetBg").remove(); }, 260); }
/* Streich-Türchen: Licht kommt aus dem Knopf, man zoomt durchs Licht hinein, dann erscheint das Bild */
const STREICH_BILD = "streich.png";
function advStreich(src, knopf) {
  if (document.getElementById("advStreich")) return;
  const sheet = $("advSheet"), r = knopf.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const ov = document.createElement("div"); ov.id = "advStreich"; ov.className = "adv-st";
  ov.innerHTML = `<div class="licht" style="left:${cx}px;top:${cy}px"></div><img alt="" src="${esc(src)}">`;
  document.body.appendChild(ov);
  if (sheet) {
    const s = sheet.getBoundingClientRect();
    sheet.style.transformOrigin = `${cx - s.left}px ${cy - s.top}px`;
    sheet.style.transition = "transform 1.5s cubic-bezier(.55,0,.85,.4), opacity .9s ease-in .6s";
    requestAnimationFrame(() => { sheet.style.transform = "scale(9)"; sheet.style.opacity = "0"; });
  }
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("an")));
  setTimeout(() => ov.classList.add("weiss"), 1100);
  setTimeout(() => ov.classList.add("zeig"), 1400);
  ov.addEventListener("click", () => {
    if (!ov.classList.contains("zeig")) return;
    ov.remove();
    if (sheet) { sheet.style.transition = "none"; sheet.style.transform = ""; sheet.style.opacity = ""; sheet.style.transformOrigin = ""; }
  });
}
async function advSheet(n) {
  advClose();
  const p = new Date(ADV_Y, 11, n).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  document.body.insertAdjacentHTML("beforeend", `<div class="adv-sheet-bg" id="advSheetBg"></div><div class="adv-sheet t-xmas" id="advSheet" role="dialog" aria-label="Türchen ${n}"><div class="grip"></div>
    <div class="hd"><span class="num">${n}</span><span><small>${esc(p)}</small><b id="advTitel">…</b></span></div><div id="advBody"><p class="adv-load">Lädt …</p></div></div>`);
  $("advSheetBg").addEventListener("click", advClose);
  const d = await Advent.inhalt(n);
  const body = $("advBody"); if (!body) return;
  if (d && d.fehler) {   /* Ladefehler – nicht mit „noch kein Inhalt“ verwechseln */
    $("advTitel").textContent = "Konnte nicht laden";
    body.innerHTML = `<p>${d.fehler === "resource-exhausted" ? "Die Datenbank ist gerade überlastet. Das Türchen ist da – versuch es in ein paar Minuten nochmal." : "Das Türchen konnte gerade nicht geladen werden. Prüf dein Internet und versuch es nochmal."}</p>
      <button type="button" class="adv-btn" id="advRetry">Nochmal versuchen</button>`;
    $("advRetry").addEventListener("click", () => { ["advSheet", "advSheetBg"].forEach((id) => { const el = $(id); if (el) el.remove(); }); advSheet(n); });
    return;
  }
  if (!d || d.zu) { $("advTitel").textContent = d && d.zu ? "Noch zu" : "Gleich da"; body.innerHTML = `<p>${d && d.zu ? "Dieses Türchen geht erst um 8 Uhr auf." : Live.remote ? "Hier kommt gleich noch was rein – schau später nochmal vorbei." : "Der Adventskalender braucht eine Internetverbindung."}</p>`; return; }
  $("advTitel").textContent = d.titel || "Türchen " + n;
  const me = Advent.me(), heute = n === advHeute();
  const ext = /^https?:/.test(d.btnL || "");
  const btn = d.teilen ? `<button type="button" class="adv-btn" id="advShare">📲 App teilen</button>`
    : d.streich ? `<button type="button" class="adv-btn" data-advgo>${esc(d.btnT || "Los geht’s")}</button>`
    : d.btnL ? `<a class="adv-btn" href="${esc(d.btnL)}"${ext ? ` target="_blank" rel="noopener"` : ""} data-advgo>${esc(d.btnT || "Los geht’s")}${ext ? "" : " →"}</a>` : "";
  const ch = d.ch || (d.quiz ? { spiel: "quiz" } : null), chDone = me.c.includes(n);
  const radK = (me.cn || {})[n] || 1, chSt = !chDone ? (heute ? "offen" : "vorbei") : (me.qf || []).includes(n) ? (d.bingo ? "✗ verloren" : "✗ falsch") : d.rad ? `✓ ${radK} ${radK === 1 ? "Los" : "Lose"}` : "✓ geschafft";
  body.innerHTML = `
    ${d.vorschau ? `<p class="adv-pv">Vorschau – hier wird nichts gespeichert, Lose zählen nicht.</p>` : ""}
    ${d.nurVorlage ? `<p class="adv-pv">Nur die eingebaute Vorlage – dein Inhalt aus der Datenbank ist vor dem Tag nur im Team-Bereich sichtbar.</p>` : ""}
    <span class="chip">✦ ${esc(ADV_ART[d.art] || "Türchen")}</span>
    ${d.bild ? `<img class="adv-img" src="${esc(d.bild)}" alt="">` : ""}
    ${d.text ? `<p>${esc(d.text).replace(/\n/g, "<br>")}</p>` : ""}
    <div id="advExtra"></div>
    <div class="adv-rew" id="advRew"${d.nurAufgabe ? " hidden" : ""}><span class="ic">${advIcon("los")}</span><div><b>1 Los fürs Finale</b><span>${heute ? "fürs Öffnen – nur heute bis morgen 8 Uhr" : "gab es am " + n + ". Dezember"}</span></div><span class="st" id="advSt">…</span></div>
    ${ch ? `<div class="adv-rew"><span class="ic">${advIcon(d.nurAufgabe ? "los" : "stern")}</span><div><b>${esc(d.belohnung || "1 Extra-Los")}</b><span>${d.quiz ? "für die richtige Antwort" : d.bingo ? "wenn du alle 3 Glühweine findest" : d.rad ? "such dir am Rad deine Lose aus" : d.nurAufgabe ? "nur mit der Aufgabe" : "für die Challenge"}${heute ? " – nur heute" : ""}</span></div><span class="st${chDone && !(me.qf || []).includes(n) ? " ok" : chDone ? " bad" : ""}" id="advChSt">${chSt}</span></div>` : ""}
    ${d.leben ? `<div class="adv-rew"><span class="ic xl">❤️</span><div><b>${d.leben} Extraleben</b><span>für Beerpong, Busfahrer &amp; Zapfmeister${heute ? " – nur heute, gilt bis Heiligabend" : ""}</span></div><span class="st${Leben.hat(n) ? " ok" : ""}" id="advLebSt">${Leben.hat(n) ? "✓ gesichert" : heute ? "…" : "vorbei"}</span></div>` : ""}
    ${btn}`;
  if (d.leben && heute && Leben.gib(n, d.leben)) {
    const ls = $("advLebSt"); if (ls) { ls.textContent = "✓ gesichert"; ls.className = "st ok"; }
    setTimeout(() => toastAdv(`❤️ ${d.leben} Extraleben gesichert!`), 900);
  }
  const sh = $("advShare");
  if (sh) sh.addEventListener("click", () => {
    const url = location.origin + location.pathname, text = "Hol dir die ExMa-App – Adventskalender, Minispiele und alles zu den Clubabenden:";
    const done = () => { if (window.__advAufgabe) window.__advAufgabe("teilen"); };
    if (navigator.share) navigator.share({ title: "ExMa Bar", text, url }).then(done).catch(() => {});
    else { window.open(`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`, "_blank", "noopener"); done(); }
  });
    body.querySelectorAll("[data-advgo]").forEach((el) => el.addEventListener("click", () => {
    if (d.streich) { advStreich(d.streichBild || STREICH_BILD, el); return; }

    /* Drive-Challenge: Karte sofort schließen (Drive öffnet sich im neuen Tab), das Extra-Los im Hintergrund speichern.
       Ob es geklappt hat, meldet extraLos – auch erst, wenn man aus Drive zurückkommt. Hat es nicht geklappt,
       bleibt die Challenge „offen“ und ein erneuter Tipp auf den Knopf versucht es nochmal. */
    if (d.ch && d.ch.spiel === "drive") {
      advClose();
      if (heute && !Advent.me().c.includes(n)) Advent.extraLos(n);
    }
  }));
  if (!me.name && (Live.remote || ADV_PV)) { advAnmeldung(n, d); return; }
  await advLos(n, d);
}
function advAnmeldung(n, d) {
  const rew = $("advRew"); if (!rew) return;
  const mats = ["24", "25", "26", "andere"];
  rew.insertAdjacentHTML("afterend", `<form class="adv-form" id="advForm">
    <b>Einmal anmelden für die Lose</b>
    <input id="advName" maxlength="30" autocomplete="name" placeholder="Vor- und Nachname" value="${esc(Advent.me().name || playerName())}">
    <input id="advStg" maxlength="40" placeholder="Studiengang" value="${esc(Advent.me().stg || "")}">
    <div class="adv-mats">${mats.map((m) => `<button type="button" data-mat="${m}" aria-pressed="${store.get("exmaMatrikel") === m}">${m === "andere" ? "andere" : m + "er"}</button>`).join("")}</div>
    <button type="submit" class="adv-btn">Los sichern</button><small>Pflicht für die Verlosung, damit wir den Gewinn eindeutig zuordnen können. Sieht nur das Clubteam. Siehe Teilnahmebedingungen.</small></form>`);
  $("advSt").textContent = "offen";
  let mat = store.get("exmaMatrikel") || "";
  $("advForm").querySelectorAll("[data-mat]").forEach((b) => b.addEventListener("click", () => { mat = b.dataset.mat; $("advForm").querySelectorAll("[data-mat]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
  $("advForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("advName").value.trim().replace(/\s+/g, " ");
    if (name.length < 3 || !name.includes(" ")) { toastAdv("Bitte Vor- und Nachname eintragen"); $("advName").focus(); return; }
    const stg = $("advStg").value.trim().replace(/\s+/g, " ");
    if (stg.length < 2) { toastAdv("Bitte deinen Studiengang eintragen"); $("advStg").focus(); return; }
    if (!mat) { toastAdv("Bitte deine Matrikel wählen"); return; }
    try { await Advent.anmelden(name, stg, mat); $("advForm").remove(); await advLos(n, d); }
    catch (err) { console.warn(err); toastAdv("Speichern hat nicht geklappt – Internet?"); }
  });
}
async function advLos(n, d) {
  const st = $("advSt"), me = Advent.me();
  let neu = false;
  if (n === 24 && advOffen(24) && typeof Badges !== "undefined") Badges.unlock("regenbogen");
  try { neu = d.nurAufgabe ? (advMarkSeen(n), false) : await Advent.oeffnen(n); } catch (e) { console.warn("Los", e); if (st) { st.textContent = "nicht gespeichert"; st.className = "st bad"; } if (n === advHeute()) advMelden(advFehler(e, "Los"), true); }
  if (st && !st.classList.contains("bad")) {
    const has = me.o.includes(n);
    st.textContent = has ? "✓ im Topf" : n === advHeute() ? "offen" : "verpasst";
    st.className = "st" + (has ? " ok" : "");
    if (neu) { advProg(); toastAdv("Los gesichert! 🎟️"); const b = document.querySelector(`.dr[data-n="${n}"] .rw`); if (!b) { const dr = document.querySelector(`.dr[data-n="${n}"]`); dr && dr.insertAdjacentHTML("beforeend", `<span class="rw">${advIcon("los")}</span>`); } }
  }
  const ex = $("advExtra"); if (!ex) return;
  if (d.quiz) advQuiz(n, d);
  if (d.bingo) advBingo(n, d);
  if (d.rad) advRad(n, d);
  if (d.art === "erste5") {
    const pl = await Advent.platz(n);
    if (!$("advExtra")) return;
    if (pl && pl <= 5) {
      ex.innerHTML = advTicket("Glückwunsch – du warst schnell genug!", d.preis || "Gewinn", advCode(Advent.uid(), n), n === advHeute() ? "nur heute an der Bar" : "Gewinn");
      advClock(); if (await Advent.eingeloest(n)) advTicketDone();
      advKonfetti();
    } else if (pl) ex.innerHTML = `<p class="adv-miss">Diesmal waren 5 andere schneller. Dein Los fürs Finale hast du trotzdem.</p>`;
  }
  if (d.art === "glueck" && me.o.includes(n)) {
    const g = await Advent.glueck(n, d); if (!$("advExtra") || !g) return;
    const win = !!(g.platz && g.plaetze.includes(g.platz));
    const inner = win ? advTicket(`Glückwunsch – einer von ${g.plaetze.length} Gewinnern!`, d.preis || "Gewinn", advCode(Advent.uid(), n), n === advHeute() ? "Glückstürchen · heute an der Bar" : "Glückstürchen")
      : advMeme(d.meme) + `<p class="adv-miss">Diesmal kein Freigetränk – dein Los fürs Finale hast du trotzdem.</p>`;
    const fertig = async (neu) => { if (!win) return; advClock(); if (await Advent.eingeloest(n)) advTicketDone(); if (neu) advKonfetti(); };
    advRubbel(ex, inner, advK("exmaAdvRub" + n), fertig, win ? .30 : .10);
  }
  if (d.art === "finale" && advOffen(24)) {
    const f = await Advent.finale(); if (!$("advExtra") || !f) return;
    if (f.ich) { ex.innerHTML = advTicket("Du hast gewonnen!", f.preis || "Airfryer", f.code, "abholen im Club", f.name); advClock(); if (f.abgeholt) advTicketDone(); advKonfetti(); }
    else if (!f.offen) ex.innerHTML = `<p class="adv-miss">Gezogen! Der Airfryer geht an <b>${esc(f.name || "")}</b>${f.mat ? ` (${ADV_SIEG_KURS}, Matrikel ${esc(f.mat)})` : ""}. ${f.gesamt ? `${f.gesamt} Lose von ${f.teilnehmer} Leuten waren im Topf.` : ""} Danke fürs Mitmachen und frohe Weihnachten!</p>`;
    else ex.innerHTML = `<p class="adv-miss">Die Ziehung ist heute um 12 Uhr. Schau dann nochmal rein!</p>`;
  }
}
function advMarkSeen(n) { try { const k = advK("exmaAdvSeen"), a = new Set(JSON.parse(localStorage.getItem(k) || "[]")); a.add(n); localStorage.setItem(k, JSON.stringify([...a])); } catch {} }
/* Quiz mit Auswahl: eine Antwort, richtige gibt ein Extra-Los */
function advQuiz(n, d) {
  const ex = $("advExtra"), q = d.quiz, me = Advent.me(); if (!ex || !q) return;
  const heute = n === advHeute(), done = me.c.includes(n), mine = me.qa ? me.qa[n] : undefined;
  const show = done || !heute;
  ex.innerHTML = `<div class="adv-quiz"><b>${esc(q.frage || "")}</b>${(q.opts || []).map((o, i) => `<button type="button" data-q="${i}" class="${show && i === q.ok ? "ok" : ""}${show && i === mine && i !== q.ok ? " bad" : ""}"${show ? " disabled" : ""}><span>${"ABCD"[i]}</span>${esc(o)}</button>`).join("")}
    ${show && !done ? `<small>Richtig war ${"ABCD"[q.ok]}. Antworten ging nur am ${n}. Dezember.</small>` : ""}</div>`;
  if (show) return;
  ex.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", async () => {
    if (!me.name) { toastAdv("Bitte erst anmelden"); return; }
    const i = +b.dataset.q;
    ex.querySelectorAll("[data-q]").forEach((x) => { x.disabled = true; });
    try { await Advent.quiz(n, i, q.ok); } catch (e) { console.warn("Quiz", e); toastAdv(e && e.code === "permission-denied" ? "Antwort nicht gespeichert – bitte App neu öffnen und neu anmelden" : "Antwort nicht gespeichert – Internet?"); ex.querySelectorAll("[data-q]").forEach((x) => { x.disabled = false; }); return; }
    ex.querySelectorAll("[data-q]").forEach((x) => { const k = +x.dataset.q; x.classList.toggle("ok", k === q.ok); x.classList.toggle("bad", k === i && i !== q.ok); });
    const st = $("advChSt"); if (st) { st.textContent = i === q.ok ? "✓ richtig" : "✗ falsch"; st.className = "st " + (i === q.ok ? "ok" : "bad"); }
    if (i === q.ok) { toastAdv("Richtig! Extra-Los 🎟️"); advKonfetti(); } else toastAdv(`Leider falsch – richtig war ${"ABCD"[q.ok]}`);
    advProg();
  }));
}
/* Rubbellos: Ergebnis liegt unter einer goldenen Rubbelschicht; ab ca. 45 % freigerubbelt wird alles aufgedeckt (einmal pro Türchen) */
function advRubbel(box, inner, key, fertig, schwelle = .45) {
  if (store.get(key) === "1") { box.innerHTML = inner; fertig(false); return; }
  box.innerHTML = `<div class="adv-rub"><div class="adv-rub-in">${inner}</div><canvas class="adv-rub-cv" aria-label="Rubbellos – zum Aufdecken rubbeln"></canvas><span class="adv-rub-hint">✦ Hier rubbeln ✦</span></div>`;
  const wrap = box.querySelector(".adv-rub"), cv = wrap.querySelector("canvas"), hint = wrap.querySelector(".adv-rub-hint");
  /* erst messen, wenn Bilder geladen sind – sonst ist die Rubbelfläche zu klein */
  const warte = Promise.all([...wrap.querySelectorAll("img")].map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
  Promise.race([warte, new Promise((r) => setTimeout(r, 2500))]).then(() => requestAnimationFrame(() => {
    const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const c = cv.getContext("2d"); c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, r.width, r.height);
    g.addColorStop(0, "#c99a4a"); g.addColorStop(.35, "#f3d48a"); g.addColorStop(.6, "#b7832f"); g.addColorStop(1, "#e9c36f");
    c.fillStyle = g; c.fillRect(0, 0, r.width, r.height);
    c.globalAlpha = .18; c.fillStyle = "#6d4a12";
    for (let y = 8; y < r.height; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < r.width; x += 16) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = "#3d0d14"; c.font = "400 26px Gloock, serif"; c.textAlign = "center"; c.fillText("Rubbellos", r.width / 2, r.height / 2 - 4);
    c.font = "700 13px 'Bricolage Grotesque', sans-serif"; c.fillText("Mit dem Finger freirubbeln", r.width / 2, r.height / 2 + 20);
    c.globalCompositeOperation = "destination-out";
    let down = false, last = null, moves = 0, done = false;
    const pos = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const scratch = (p) => { c.lineWidth = 34; c.lineCap = "round"; c.beginPath(); c.moveTo(...(last || p)); c.lineTo(...p); c.stroke(); last = p; };
    const check = () => {
      const d = c.getImageData(0, 0, cv.width, cv.height).data; let clear = 0, tot = 0;
      for (let i = 3; i < d.length; i += 4 * 64) { tot++; if (d[i] < 40) clear++; }
      if (clear / tot > schwelle) reveal();
    };
    const reveal = () => { if (done) return; done = true; cv.style.transition = "opacity .5s"; cv.style.opacity = "0"; hint.remove(); setTimeout(() => cv.remove(), 520); store.set(key, "1"); fertig(true); };
    cv.addEventListener("pointerdown", (e) => { down = true; last = null; cv.setPointerCapture(e.pointerId); hint.style.opacity = "0"; scratch(pos(e)); });
    cv.addEventListener("pointermove", (e) => { if (!down) return; scratch(pos(e)); if (++moves % 6 === 0) check(); });
    cv.addEventListener("pointerup", () => { down = false; check(); });
    cv.addEventListener("pointercancel", () => { down = false; });
  }));
}
/* Glühwein-Bingo: 3 Glühweine unter 9 Feldern, begrenzte Versuche, ein Spiel pro Person */
const ADV_GW = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 16h20v16a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z" fill="#c4362f" stroke="#1f2a44" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 20c7 0 7 10 0 10" fill="none" stroke="#1f2a44" stroke-width="5"/><path d="M32 20c7 0 7 10 0 10" fill="none" stroke="#c4362f" stroke-width="2.4"/><path d="M14 20h16" stroke="#8e2420" stroke-width="3"/><path d="M17 12c-2-3 2-4 0-7M23 12c-2-3 2-4 0-7M29 12c-2-3 2-4 0-7" stroke="#f3ead8" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="25" cy="29" r="3" fill="#f3d48a"/></svg>`;
function advBingo(n, d) {
  const ex = $("advExtra"), me = Advent.me(); if (!ex) return;
  const heute = n === advHeute(), done = me.c.includes(n);
  let h = 2166136261; for (const ch of `${Advent.uid() || "x"}|${n}|bingo`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const gw = new Set(); while (gw.size < 3) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; gw.add(h % 9); }
  const K = advK("exmaAdvB" + n); let flips = []; try { flips = JSON.parse(localStorage.getItem(K) || "[]"); } catch {}
  const render = () => {
    const found = flips.filter((i) => gw.has(i)).length, leer = flips.length - found, verloren = leer >= 6, over = done || found === 3 || verloren || !heute;
    ex.innerHTML = `<div class="adv-bingo"><div class="adv-bgrid">${Array.from({ length: 9 }, (_, i) => {
      const open = flips.includes(i) || over;
      const isG = gw.has(i);
      return `<button type="button" data-b="${i}" class="${open ? "open" : ""}${open && isG ? " g" : ""}${flips.includes(i) ? " mine" : ""}"${open || over ? " disabled" : ""}><span class="bk"></span><span class="fr">${isG ? ADV_GW : "<i>❄</i>"}</span></button>`; }).join("")}</div>
      <p class="adv-bst">${!heute && !done ? "Gespielt werden konnte nur am " + n + ". Dezember." : found === 3 ? "Alle 3 Glühweine gefunden! 🎉" : verloren || (done && (me.qf || []).includes(n)) ? "Alle leeren Felder aufgedeckt – diesmal nicht." : `Glühweine: <b>${found}/3</b> · leere Felder: <b>${leer}/6</b>`}</p></div>`;
    if (over) return;
    ex.querySelectorAll("[data-b]").forEach((b) => b.addEventListener("click", async () => {
      if (!me.name) { toastAdv("Bitte erst anmelden"); return; }
      const i = +b.dataset.b; if (flips.includes(i)) return;
      flips.push(i); try { localStorage.setItem(K, JSON.stringify(flips)); } catch {}
      const f = flips.filter((x) => gw.has(x)).length, l = flips.length - f;
      if (f === 3 || l >= 6) {
        try { await Advent.bingo(n, f === 3); } catch (e) { console.warn("Bingo", e); toastAdv("Ergebnis nicht gespeichert – Internet?"); }
        const st = $("advChSt"); if (st) { st.textContent = f === 3 ? "✓ geschafft" : "✗ verloren"; st.className = "st " + (f === 3 ? "ok" : "bad"); }
        if (f === 3) { toastAdv("Bingo! Extra-Los 🎟️"); advKonfetti(); } else toastAdv("Leider nicht – morgen gibt’s ein neues Türchen");
        advProg();
      }
      render();
    }));
  };
  render();
}
/* Lose-Rad: gebogenes Lineal zum Schieben (Daumenrad). Zahl 1–40, ein Versuch. */
const RAD_MAX = 100, RAD_BILD = "santa-greedy.gif";
function advRad(n, d) {
  const ex = $("advExtra"), me = Advent.me(); if (!ex) return;
  const heute = n === advHeute(), K = advK("exmaAdvR" + n);
  const done = me.c.includes(n); let pick = 0; try { pick = +localStorage.getItem(K) || 0; } catch {}
  const ergebnis = () => {
    const k = (me.cn || {})[n] || 1, gierig = pick > 5, lw = k === 1 ? "Los" : "Lose";
    const t = !pick ? `Du hast ${k} ${lw} aus dem Rad.` : gierig ? `Bei ${pick} gibt’s <b>${k} ${lw}</b>` : `${pick} gewählt – ${k} ${lw} gesichert.`;
    ex.innerHTML = `<div class="adv-rad res">${gierig ? `<img class="adv-santa" src="${RAD_BILD}" alt="">` : `<div class="big">${k}</div>`}<p class="adv-bst${gierig ? " rt" : ""}">${t}</p></div>`;
  };
  if (done || !heute) { if (done) ergebnis(); else ex.innerHTML = `<p class="adv-bst">Das Rad gab es nur am ${n}. Dezember.</p>`; return; }
  const tick = Array.from({ length: RAD_MAX }, (_, i) => `<i class="t${(i + 1) % 5 ? "" : " l"}" data-i="${i + 1}"><b>${i + 1}</b></i>`).join("");
  ex.innerHTML = `<div class="adv-rad"><div class="rd-num" id="rdNum">1</div>
    <div class="rd-wheel" id="rdWheel" role="slider" aria-label="Anzahl Lose" aria-valuemin="1" aria-valuemax="${RAD_MAX}" aria-valuenow="1" tabindex="0"><span class="rd-pt"></span><div class="rd-in" id="rdIn">${tick}</div></div>
    <p class="rd-hint">Zum Drehen wischen oder die Pfeile nutzen</p>
    <div class="rd-row"><button type="button" class="rd-ar" id="rdM" aria-label="eins weniger">‹</button><button type="button" class="adv-btn" id="rdGo">Diese Zahl nehmen</button><button type="button" class="rd-ar" id="rdP" aria-label="eins mehr">›</button></div>
    <p class="adv-hint">Nur ein Versuch.</p></div>`;
  const wheel = $("rdWheel"), els = [...ex.querySelectorAll("#rdIn i")], num = $("rdNum");
  let v = 1, last = 1, raf = 0, drag = null, lock = false, anim = false;
  const klemm = (x) => Math.max(1, Math.min(RAD_MAX, x)), gummi = (x) => 1.7 * (1 - Math.exp(-x / 1.7));   /* Gummiband: über die Enden hinaus nur mit Widerstand */
  const back = (p) => { const c = 2.2, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };   /* schnellt über das Ziel und federt zurück */
  const R = 118, STEP = 9.5 * Math.PI / 180;
  const draw = () => {
    els.forEach((el, k) => {
      const a = (k + 1 - v) * STEP, c = Math.cos(a);
      if (Math.abs(a) > 1.5) { el.style.visibility = "hidden"; return; }
      el.style.visibility = "visible";
      el.style.transform = `translateX(${(R * Math.sin(a)).toFixed(1)}px) scaleX(${c.toFixed(3)}) scaleY(${(0.72 + 0.28 * c).toFixed(3)})`;
      el.style.opacity = (Math.pow(c, 1.6)).toFixed(2);
      el.classList.toggle("on", Math.round(v) === k + 1);
    });
    const r = Math.round(klemm(v)); if (r !== last) { last = r; num.textContent = r; wheel.setAttribute("aria-valuenow", r); if (!anim) { try { navigator.vibrate && navigator.vibrate(6); } catch {} } }
  };
  const to = (target, ms = 220, ease) => {
    cancelAnimationFrame(raf); target = klemm(Math.round(target));
    const v0 = v, t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / ms), e = ease ? ease(p) : 1 - Math.pow(1 - p, 3); v = v0 + (target - v0) * e; draw(); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  };
  const PX = 21;   /* Pixel pro Zahl in der Mitte */
  wheel.addEventListener("pointerdown", (e) => { if (lock) return; cancelAnimationFrame(raf); drag = { x: e.clientX, v0: v, x0: e.clientX, t: performance.now(), vel: 0, lx: e.clientX }; wheel.setPointerCapture(e.pointerId); });
  wheel.addEventListener("pointermove", (e) => {
    if (!drag) return; const now = performance.now();
    const raw = drag.v0 - (e.clientX - drag.x0) / PX;
    v = raw < 1 ? 1 - gummi(1 - raw) : raw > RAD_MAX ? RAD_MAX + gummi(raw - RAD_MAX) : raw; draw();
    drag.vel = (drag.lx - e.clientX) / PX / Math.max(1, now - drag.t) * 16; drag.lx = e.clientX; drag.t = now;
  });
  const end = () => { if (!drag) return; const vel = drag.vel; drag = null; if (v < 1 || v > RAD_MAX) to(klemm(v), 520, back); else to(v + vel * 16, 520); };
  wheel.addEventListener("pointerup", end); wheel.addEventListener("pointercancel", end);
  wheel.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { to(v - 1); e.preventDefault(); } if (e.key === "ArrowRight") { to(v + 1); e.preventDefault(); } });
  $("rdM").addEventListener("click", () => { if (!lock) to(Math.round(v) - 1, 160); });
  $("rdP").addEventListener("click", () => { if (!lock) to(Math.round(v) + 1, 160); });
  draw();
  $("rdGo").addEventListener("click", async () => {
    if (!me.name) { toastAdv("Bitte erst anmelden"); return; }
    const z = Math.round(klemm(v)), b = $("rdGo"); b.disabled = true;
    let k = 0;
    try { k = await Advent.rad(n, z); } catch (e) { console.warn("Rad", e); }
    if (!k) { b.disabled = false; toastAdv("Nicht gespeichert – Internet?"); return; }
    pick = z; try { localStorage.setItem(K, String(z)); } catch {}
    /* Anzeige, Meldung und Ergebnis erst nach dem Zurückschnellen – nichts verrät vorher, dass Gier bestraft wird */
    const zeigen = () => {
      anim = false;
      const st = $("advChSt"); if (st) { st.textContent = `✓ ${k} ${k === 1 ? "Los" : "Lose"}`; st.className = "st ok"; }
      if (z > 5) toastAdv("Not so greedy … 🎅"); else { toastAdv(`${k} ${k === 1 ? "Los" : "Lose"} gesichert! 🎟️`); if (k >= 3) advKonfetti(); }
      advProg(); ergebnis();
    };
    if (z > 5) { lock = true; anim = true; $("rdM").disabled = $("rdP").disabled = true; to(1, 1200, back); setTimeout(zeigen, 1450); }   /* Rad schnellt zurück auf 1 */
    else zeigen();
  });
}
/* Meme für alle ohne Gewinn: eigenes Bild (Link) oder gezeichnete Szene mit Text oben/unten */
const ADV_MEME_ART = {
  geld: `<svg viewBox="0 0 200 120" aria-hidden="true"><rect x="52" y="44" width="96" height="62" rx="10" fill="#5a3a22" stroke="#1d120a" stroke-width="3"/><path d="M52 60h96" stroke="#1d120a" stroke-width="3"/><rect x="118" y="62" width="30" height="20" rx="5" fill="#7a5231" stroke="#1d120a" stroke-width="3"/><circle cx="130" cy="72" r="3" fill="#e9b77c"/>
    <g transform="translate(96 30)"><ellipse cx="-11" cy="-4" rx="12" ry="8" fill="#d8cfc0" stroke="#1d120a" stroke-width="2.5" transform="rotate(-25 -11 -4)"/><ellipse cx="11" cy="-4" rx="12" ry="8" fill="#d8cfc0" stroke="#1d120a" stroke-width="2.5" transform="rotate(25 11 -4)"/><ellipse cx="0" cy="2" rx="4" ry="9" fill="#6b5a48" stroke="#1d120a" stroke-width="2"/><path d="M-2 -7l-5-7M2 -7l5-7" stroke="#1d120a" stroke-width="2" stroke-linecap="round"/></g>
    <path d="M70 34c-6-4-10-1-12 3M136 30c5-3 9 0 11 4" stroke="#f3ead8" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/></svg>`,
  renner: `<svg viewBox="0 0 200 120" aria-hidden="true"><path d="M20 98h70" stroke="#f3ead8" stroke-width="3" stroke-linecap="round" opacity=".35"/><path d="M28 84h46M34 70h34" stroke="#f3ead8" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    <g transform="translate(122 20)"><path d="M0 0h40l-6 52H6z" fill="#ffd27a" fill-opacity=".85" stroke="#1d120a" stroke-width="3" stroke-linejoin="round"/><path d="M2 14h36" stroke="#fff3cf" stroke-width="4" opacity=".8"/><circle cx="14" cy="24" r="3" fill="#1d120a"/><circle cx="27" cy="24" r="3" fill="#1d120a"/><path d="M14 34q6 5 13 0" stroke="#1d120a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M10 52l-10 22M30 52l14 18" stroke="#1d120a" stroke-width="4" stroke-linecap="round"/><path d="M-4 76h10M42 72l8-4" stroke="#1d120a" stroke-width="4" stroke-linecap="round"/><path d="M0 18l-16 10M40 18l14-12" stroke="#1d120a" stroke-width="4" stroke-linecap="round"/></g></svg>`,
};
function advMeme(m) {
  if (!m) return "";
  const pic = m.bild ? `<img src="${esc(m.bild)}" alt="">` : (ADV_MEME_ART[m.art] || ADV_MEME_ART.geld);
  return `<div class="adv-meme">${m.oben ? `<b class="o">${esc(m.oben)}</b>` : ""}<div class="pic">${pic}</div>${m.unten ? `<b class="u">${esc(m.unten)}</b>` : ""}</div>`;
}
const advTicket = (head, preis, code, sub, name) => `<div class="tk" id="advTk"><small>${esc(sub)}</small><b>${esc(preis)}</b><span class="who">${esc(head)}</span>
  <div class="row"><span class="clk" id="advClk"></span><span class="tk-r"><span class="live">LIVE</span><span class="code">${esc(code || "")}</span><span class="nm">${esc(name || Advent.me().name || "")}</span></span></div></div>
  <p class="adv-tkhint">An der Bar live in der App zeigen – Screenshots gelten nicht. Das Team hakt den Gewinn in seiner Liste ab.</p>`;
function advClock() {
  const tick = () => { const el = $("advClk"); if (!el) return; const t = berlin({ hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date()).split(":"); el.innerHTML = `${t[0]}:${t[1]}<span>:${t[2]}</span>`; setTimeout(tick, 1000); };
  tick();
}
function advTicketDone() { const tk = $("advTk"); if (!tk) return; tk.classList.add("done"); tk.querySelector(".live").textContent = "EINGELÖST ✓"; }
function advKonfetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div"); box.className = "adv-konf";
  const C = ["#e2554b", "#e9c36f", "#2f6a45", "#f6ead0"];
  box.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${C[i % 4]};animation-delay:${(i % 9) * 60}ms;animation-duration:${1300 + (i % 5) * 180}ms"></i>`).join("");
  document.body.appendChild(box); setTimeout(() => box.remove(), 2600);
  try { navigator.vibrate && navigator.vibrate(40); } catch {}
}

/* ---------- Team: Adventskalender verwalten ---------- */
let advTeamN = 0;
function renderAdventTeam() {
  if (!teamAuthed) { location.hash = "team"; return; }
  const n0 = advTeamN || Math.max(1, Math.min(24, advHeute() || advParts().d || 1));
  advTeamN = n0;
  pageShell("adv-team team-page", "Advent · Team", `
    <section class="cbox team"><h3>Türchen bearbeiten</h3>
      <div class="advt-days">${Array.from({ length: 24 }, (_, i) => `<button type="button" data-tn="${i + 1}" aria-pressed="${i + 1 === n0}">${i + 1}</button>`).join("")}</div>
      <div id="advEd">${skelRows(2)}</div>
      <div class="team-row"><button type="button" id="advSeed">Vorlage in leere Türchen einspielen</button><button type="button" id="advExp">Alle Texte kopieren</button></div>
      <textarea id="advExpBox" rows="6" readonly hidden></textarea>
      <p class="prost-small">Türchen gehen um 8 Uhr auf – Änderungen bitte bis zum Vorabend.</p></section>
    <section class="cbox team"><h3>Stand</h3><p class="prost-small">Zählt alle Lose im Topf (1 Lesezugriff pro Teilnehmer).</p>
      <div class="team-row"><button type="button" id="advStand">Lose zählen</button></div><div id="advStandBox"></div></section>
    <section class="cbox team"><h3>Gewinner des Tages · einlösen</h3>
      <div class="advt-row"><select id="advE5">${[2, 9].concat(Array.from({ length: 24 }, (_, i) => i + 1).filter((x) => x !== 2 && x !== 9)).map((x) => `<option value="${x}">Türchen ${x}</option>`).join("")}</select><button type="button" id="advE5Go">Laden</button></div>
      <div id="advE5List"></div></section>
    <section class="cbox team"><h3>Finale · Airfryer</h3>
      <div id="advFin">${skelRows(2)}</div></section>`);
  document.querySelectorAll("[data-tn]").forEach((b) => b.addEventListener("click", () => { advTeamN = +b.dataset.tn; document.querySelectorAll("[data-tn]").forEach((x) => x.setAttribute("aria-pressed", x === b)); advEditor(advTeamN); }));
  $("advSeed").addEventListener("click", advSeed);
  $("advExp").addEventListener("click", async () => {
    const b = $("advExp"), box = $("advExpBox"); b.disabled = true; b.textContent = "Lädt …";
    try {
      const s = await Promise.all(Array.from({ length: 24 }, (_, i) => FB.db.doc("advent/t" + (i + 1)).get()));
      box.value = JSON.stringify(Object.fromEntries(s.map((d, i) => [i + 1, d.exists ? d.data() : null])), null, 1); box.hidden = false; box.select();
      try { await navigator.clipboard.writeText(box.value); b.textContent = "Kopiert ✓"; } catch { b.textContent = "Text unten markieren und kopieren"; }
    } catch (e) { b.textContent = "Fehler: " + (e.code || e.message); }
    b.disabled = false;
  });
  $("advE5Go").addEventListener("click", () => advErste5($("advE5").value));
  $("advStand").addEventListener("click", async () => { const t = await advTopf("advStandBox"); if (t) advTopfZeigen(t, "advStandBox"); });
  advEditor(n0); advFinTeam();
}
async function advEditor(n) {
  const box = $("advEd"); if (!box) return;
  let d = null;
  try { const s = await FB.db.doc("advent/t" + n).get(); d = s.exists ? s.data() : null; } catch (e) { box.innerHTML = `<p class="prost-small">Fehler beim Laden (${esc(e.code || "")}). Sind die neuen Firestore-Regeln veröffentlicht?</p>`; return; }
  const v = d || ADV_VORLAGE[n] || {}, ch = v.ch || {};
  box.innerHTML = `<p class="prost-small">${d ? "Gespeichert in der Datenbank." : "Noch leer – Vorschlag aus der Vorlage:"}</p>
    <label>Art<select id="aeArt">${Object.entries(ADV_ART).map(([k, t]) => `<option value="${k}"${v.art === k ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label>Titel<input id="aeTitel" maxlength="80" value="${esc(v.titel || "")}"></label>
    <label>Text<textarea id="aeText" rows="5" maxlength="1200">${esc(v.text || "")}</textarea></label>
    <label>Bild (Link, optional)<input id="aeBild" placeholder="https://… oder bilder/advent6.jpg" value="${esc(v.bild || "")}"></label>
    <label>Belohnung der Challenge<input id="aeBel" maxlength="60" value="${esc(v.belohnung || "1 Extra-Los")}"></label>
    <div class="advt-2"><label>Knopf-Text<input id="aeBtnT" maxlength="40" value="${esc(v.btnT || "")}"></label><label>Knopf-Link<input id="aeBtnL" placeholder="#busfahrer" value="${esc(v.btnL || "")}"></label></div>
    <div class="advt-2"><label>Challenge<select id="aeSp"><option value="">keine</option>${[["wunsch", "Wunsch abgeben"], ["foto", "Foto teilen"], ["teilen", "App teilen (Knopf im Türchen)"], ["abzeichen", "neues Abzeichen"], ["geheim", "geheimes Spiel finden"]].map(([k, t]) => `<option value="${k}"${ch.spiel === k || (k === "wunsch" && ch.spiel === "frei") ? " selected" : ""}>${t}</option>`).join("")}${Object.entries(ADV_SPIEL).map(([k, x]) => `<option value="${k}"${ch.spiel === k ? " selected" : ""}>${x[0]} (${x[2]})</option>`).join("")}</select></label><label>Mindestens<input id="aeMin" type="number" min="0" value="${ch.min || ""}"></label></div>
    <label>Extraleben für die Minispiele (gibt es nur am Tag selbst)<select id="aeLeben">${[0, 1, 2, 3].map((k) => `<option value="${k}"${(v.leben || 0) === k ? " selected" : ""}>${k ? k + " Extraleben" : "keins"}</option>`).join("")}</select></label>
    <label class="advt-chk"><input type="checkbox" id="aeNur"${v.nurAufgabe ? " checked" : ""}> Los nur für die Aufgabe (Öffnen allein gibt kein Los)</label>
    <label class="advt-chk"><input type="checkbox" id="aeStreich"${v.streich ? " checked" : ""}> Streich-Knopf (nach dem Tippen: Licht aus dem Knopf, dann Bild)</label>
    <fieldset class="advt-q"><legend>Quiz (nur bei Art „Quizfrage“)</legend>
      <label>Frage<input id="aeQf" maxlength="200" value="${esc((v.quiz && v.quiz.frage) || "")}"></label>
      ${[0, 1, 2, 3].map((i) => `<label class="advt-opt"><input type="radio" name="aeQok" value="${i}"${v.quiz && v.quiz.ok === i ? " checked" : ""} aria-label="richtig"> <span>${"ABCD"[i]}</span><input id="aeQ${i}" maxlength="80" value="${esc((v.quiz && v.quiz.opts && v.quiz.opts[i]) || "")}"></label>`).join("")}
      <small>Den Kreis vor der richtigen Antwort antippen.</small></fieldset>
    <fieldset class="advt-q"><legend>Meme ohne Gewinn (nur Glückstürchen)</legend>
      <label>Text oben<input id="aeMo" maxlength="80" value="${esc((v.meme && v.meme.oben) || "")}"></label>
      <label>Text unten<input id="aeMu" maxlength="80" value="${esc((v.meme && v.meme.unten) || "")}"></label>
      <div class="advt-2"><label>Bild<select id="aeMa"><option value="geld"${v.meme && v.meme.art === "geld" ? " selected" : ""}>Leeres Portemonnaie</option><option value="renner"${v.meme && v.meme.art === "renner" ? " selected" : ""}>Weglaufendes Glas</option></select></label><label>oder eigenes Bild (Link)<input id="aeMb" value="${esc((v.meme && v.meme.bild) || "")}"></label></div></fieldset>
    <label>Preis (Glückstürchen / Erste 5)<input id="aePreis" maxlength="40" placeholder="z. B. 1 Freigetränk" value="${esc(v.preis || "")}"></label>
    <label>Glücksplätze (nur bei Glückstürchen)<input id="aePl" placeholder="3, 7, 12, 14, 19" value="${esc((v.plaetze || []).join(", "))}"></label>
    <div class="team-row"><button type="button" id="aeZuf">5 Plätze zufällig wählen (1–30)</button></div>
    <div class="team-row"><button type="button" id="aeSave">Türchen ${n} speichern</button></div>`;
  $("aeZuf").addEventListener("click", () => {
    const set = new Set(); while (set.size < 5) { const r = new Uint32Array(1); crypto.getRandomValues(r); set.add(1 + (r[0] % 30)); }
    $("aePl").value = [...set].sort((a, b) => a - b).join(", ");
  });
  $("aeSave").addEventListener("click", async () => {
    const pl = $("aePl").value.split(/[^0-9]+/).map(Number).filter((x) => x > 0 && x <= 500);
    if ($("aeArt").value === "glueck" && !pl.length) { alertTeam("Bitte die Glücksplätze eintragen."); return; }
    const sp = $("aeSp").value, out = { art: $("aeArt").value, titel: $("aeTitel").value.trim(), text: $("aeText").value.trim(), bild: $("aeBild").value.trim(), belohnung: $("aeBel").value.trim(), btnT: $("aeBtnT").value.trim(), btnL: $("aeBtnL").value.trim(), preis: $("aePreis").value.trim() };
    if (out.art === "glueck") out.plaetze = [...new Set(pl)].sort((x, y) => x - y);
    if (out.art === "bingo") { out.bingo = {}; out.ch = { spiel: "bingo", feld: "", min: 0 }; }
    if (out.art === "rad") { out.rad = {}; out.ch = { spiel: "rad", feld: "", min: 0 }; }
    if (out.ch && out.ch.spiel === "teilen") out.teilen = true;
    if ($("aeNur").checked) out.nurAufgabe = true;
    if (+$("aeLeben").value > 0) out.leben = +$("aeLeben").value;
    if ($("aeStreich").checked) out.streich = true;
    if (out.art === "quiz") {
      out.ch = { spiel: "quiz", feld: "", min: 0 };
      const opts = [0, 1, 2, 3].map((i) => $("aeQ" + i).value.trim()).filter(Boolean), okEl = document.querySelector('input[name="aeQok"]:checked');
      if (!$("aeQf").value.trim() || opts.length < 2 || !okEl) { alertTeam("Quiz: Frage, mindestens zwei Antworten und die richtige Antwort angeben."); return; }
      out.quiz = { frage: $("aeQf").value.trim(), opts, ok: Math.min(+okEl.value, opts.length - 1) };
    }
    if ($("aeMo").value.trim() || $("aeMu").value.trim() || $("aeMb").value.trim()) out.meme = { oben: $("aeMo").value.trim(), unten: $("aeMu").value.trim(), art: $("aeMa").value, bild: $("aeMb").value.trim() };
    if (sp) out.ch = { spiel: sp, feld: ADV_SPIEL[sp] ? ADV_SPIEL[sp][1] : "", min: +$("aeMin").value || 0 };
    try {
      await FB.db.doc("advent/t" + n).set(out);
      try { localStorage.removeItem("exmaAdvT" + n); } catch {} toastAdv(`Türchen ${n} gespeichert`); advEditor(n);
    }
    catch (e) { alertTeam(`Speichern fehlgeschlagen (${e.code || e.message}).`); }
  });
}
async function advSeed() {
  const b = $("advSeed"); b.disabled = true; let k = 0;
  try {
    for (let n = 1; n <= 24; n++) {
      const ref = FB.db.doc("advent/t" + n);
      if ((await ref.get()).exists) continue;
      const v = { ...ADV_VORLAGE[n] }; if (v.ch) v.ch = { ...v.ch, feld: ADV_SPIEL[v.ch.spiel] ? ADV_SPIEL[v.ch.spiel][1] : "" };
      await ref.set(v); k++;
    }
    toastAdv(k ? `${k} Türchen aus der Vorlage eingespielt` : "Alle Türchen sind schon gefüllt");
    advEditor(advTeamN);
  } catch (e) { alertTeam(`Vorlage einspielen fehlgeschlagen (${e.code || e.message}).`); }
  b.disabled = false;
}
async function advErste5(n) {
  const box = $("advE5List"); box.innerHTML = `${skelRows(2)}`;
  try {
    const ds = await FB.db.doc("advent/t" + n).get(), dv = ds.exists ? ds.data() : advVorlage(n) || {};
    const pl = dv.art === "glueck" && dv.plaetze && dv.plaetze.length ? dv.plaetze.map(Number).sort((a, b) => a - b) : [1, 2, 3, 4, 5];
    const q = await FB.db.collection("adventT").orderBy("o." + n).limit(pl[pl.length - 1] || 5).get();
    if (!q.docs.length) { box.innerHTML = `<p class="prost-small">Türchen ${n} hat noch niemand geöffnet.</p>`; return; }
    const hits = q.docs.map((d, i) => [d, i]).filter(([, i]) => pl.includes(i + 1));
    if (!hits.length) { box.innerHTML = `<p class="prost-small">${q.docs.length} haben geöffnet – noch keiner auf einem Glücksplatz (${pl.join(", ")}).</p>`; return; }
    const rows = await Promise.all(hits.map(async ([d, i]) => {
      const [nm, ei] = await Promise.all([FB.db.doc("adventName/" + d.id).get(), FB.db.doc(`adventEinl/${d.id}_${n}`).get()]);
      const t = d.data().o[n], ts = t && t.toDate ? t.toDate() : new Date(t);
      const nv = nm.exists ? nm.data() : {};
      return { uid: d.id, nr: i + 1, name: nv.name || "?", mat: [nv.stg, nv.mat ? nv.mat + "er" : ""].filter(Boolean).join(" · "), zeit: berlin({ hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(ts), code: advCode(d.id, n), done: ei.exists };
    }));
    box.innerHTML = `<div class="advt-list">${rows.map((r) => `<div class="advt-it${r.done ? " done" : ""}"><b>${r.nr}</b><span>${esc(r.name)}<small>${r.mat ? esc(r.mat) + " · " : ""}${r.zeit} Uhr · Code ${r.code}</small></span>${r.done ? `<em>eingelöst ✓</em>` : `<button type="button" data-einl="${r.uid}">Einlösen</button>`}</div>`).join("")}</div>`;
    box.querySelectorAll("[data-einl]").forEach((b) => b.addEventListener("click", async () => {
      if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Sicher?"; return; }
      try { await FB.db.doc(`adventEinl/${b.dataset.einl}_${n}`).set({ at: FB.fv.serverTimestamp(), n: +n }); advErste5(n); }
      catch (e) { alertTeam(`Einlösen fehlgeschlagen (${e.code || e.message}).`); }
    }));
  } catch (e) { box.innerHTML = `<p class="prost-small">Fehler (${esc(e.code || e.message)}).</p>`; }
}
async function advFinTeam() {
  const box = $("advFin"); if (!box) return;
  let z = null;
  try { const s = await FB.db.doc("adventZiehung/finale").get(); z = s.exists ? s.data() : null; } catch (e) { box.innerHTML = `<p class="prost-small">Fehler (${esc(e.code || "")}).</p>`; return; }
  if (z) {
    let g = null, iv = {}; try { iv = (await FB.db.doc("adventZiehung/intern").get()).data() || {}; const s = await FB.db.doc("adventGewinn/" + iv.uid).get(); g = s.exists ? s.data() : null; } catch {}
    const at = z.at && z.at.toDate ? z.at.toDate() : null;
    box.innerHTML = `<div class="advt-win"><small>Gezogen${at ? " am " + berlin({ day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(at) : ""}</small><b>${esc(iv.voll || z.name)}</b><span>${esc([iv.stg, z.mat ? z.mat + "er" : ""].filter(Boolean).join(" · "))}</span><span>${z.lose} von ${z.gesamt} Losen · ${z.teilnehmer} Leute</span><span>Abhol-Code <b>${esc(g ? g.code : "–")}</b></span></div>
      ${g && g.abgeholt ? `<p class="prost-small">Abgeholt ✓</p>` : `<div class="team-row"><button type="button" id="advAbg">Als abgeholt markieren</button></div>`}`;
    $("advAbg") && $("advAbg").addEventListener("click", async (e) => { const b = e.currentTarget; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Sicher? Nochmal tippen"; return; }
      try { await FB.db.doc("adventGewinn/" + iv.uid).update({ abgeholt: FB.fv.serverTimestamp() }); advFinTeam(); } catch (err) { alertTeam(`Fehlgeschlagen (${err.code || err.message}).`); } });
    return;
  }
  let prev = null; try { prev = JSON.parse(localStorage.getItem("exmaAdvPrev")); } catch {}
  if (prev) {   /* gezogen, aber noch geheim: liegt nur auf diesem Gerät */
    box.innerHTML = `<div class="advt-win"><small>Gezogen – noch geheim, nur auf diesem Gerät</small><b>${esc(prev.win.name)}</b><span>${esc([prev.win.stg, prev.win.mat ? prev.win.mat + "er" : ""].filter(Boolean).join(" · "))}</span><span>${prev.win.lose} von ${prev.gesamt} Losen · ${prev.teilnehmer} Leute</span></div>
      <p class="prost-small">„Veröffentlichen“ zeigt den Gewinner allen und lässt sich nicht rückgängig machen.</p>
      <div class="team-row"><button type="button" id="advNeu">Nochmal ziehen</button><button type="button" class="danger" id="advPub">Jetzt veröffentlichen</button></div>`;
    $("advNeu").addEventListener("click", (e) => { const b = e.currentTarget; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Wirklich verwerfen?"; return; }
      localStorage.removeItem("exmaAdvPrev"); advFinTeam(); });
    $("advPub").addEventListener("click", async (e) => {
      const b = e.currentTarget; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Sicher? Nochmal tippen"; return; }
      b.disabled = true; const { win } = prev;
      try {
        const batch = FB.db.batch();
        batch.set(FB.db.doc("adventZiehung/finale"), { name: win.name.split(" ")[0] + " " + (win.name.split(" ").slice(-1)[0] || "").slice(0, 1) + ".", mat: win.mat, lose: win.lose, gesamt: prev.gesamt, teilnehmer: prev.teilnehmer, at: FB.fv.serverTimestamp() });
        batch.set(FB.db.doc("adventZiehung/intern"), { uid: win.uid, voll: win.name, stg: win.stg, at: FB.fv.serverTimestamp() });
        batch.set(FB.db.doc("adventGewinn/" + win.uid), { preis: "Airfryer", code: prev.code, name: win.name, at: FB.fv.serverTimestamp() });
        await batch.commit(); localStorage.removeItem("exmaAdvPrev"); advKonfetti(); advFinTeam();
      } catch (err) { alertTeam(`Veröffentlichen fehlgeschlagen (${err.code || err.message}).`); b.disabled = false; }
    });
    return;
  }
  box.innerHTML = `<p class="prost-small">Lädt alle Teilnehmer (1 Lesezugriff pro Person) und zieht ein Los. Wer mehr Lose hat, hat eine höhere Chance. Das Ergebnis bleibt geheim, bis du es veröffentlichst.</p>
    <label>Ausschließen (Clubteam, ein Name pro Zeile)<textarea id="advEx" rows="4" placeholder="Vor- und Nachname">${esc(store.get("exmaAdvEx") || "")}</textarea></label>
    <div class="team-row"><button type="button" id="advPrev">Topf ansehen</button><button type="button" class="danger" id="advDraw">Geheim ziehen</button></div><div id="advTopf"></div>`;
  $("advEx").addEventListener("input", (e) => store.set("exmaAdvEx", e.target.value));
  $("advPrev").addEventListener("click", async () => { const t = await advTopf(); if (t) advTopfZeigen(t); });
  $("advDraw").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true;
    const t = await advTopf(); if (!t || !t.gesamt) { b.disabled = false; return; }
    const r = new Uint32Array(1); crypto.getRandomValues(r);
    let x = r[0] % t.gesamt, win = t.liste[0];
    for (const p of t.liste) { if (x < p.lose) { win = p; break; } x -= p.lose; }
    try { localStorage.setItem("exmaAdvPrev", JSON.stringify({ win, gesamt: t.gesamt, teilnehmer: t.liste.filter((p) => p.lose > 0).length, code: advCode(win.uid, "finale" + r[0]) })); }
    catch { alertTeam("Speichern auf dem Gerät klappt nicht."); b.disabled = false; return; }
    advFinTeam();
  });
}

/* ---------- Sieger-Pop-up (ab 24.12.): Kranz → Airfryer → Lostrommel → Gewinner ---------- */
let advSieg = null, advSiegAb = null, advSiegZu = false;   /* zu: pro App-Start nur einmal aufpoppen */
const ADV_SIEG_KURS = "WI";   /* Kurs zur Ziehung 2026; steht nicht im öffentlichen Ziehungsdokument */
const ADV_AB = new Date(ADV_Y, 11, 24, 12, 0);   /* vorher bleibt das Ergebnis verborgen */
let advSiegUhr = 0;
try { if (!ADV_PV) advSieg = JSON.parse(localStorage.getItem("exmaAdvSieg")); if (advSieg && !advSieg.gesamt) advSieg = null; } catch {}
/* Balken unter der Adventskachel, sobald aufgedeckt */
function advSiegBalken() {
  const g = $("menuGrid"); if (!g || !advSieg || $("advSbar")) return;
  const html = `<div class="adv-sbar" id="advSbar"><span aria-hidden="true">${ADV_FRYER}</span><p><small>Airfryer-Siegerin</small><b>${esc(advSieg.name || "")}</b><em>${ADV_SIEG_KURS}${advSieg.mat ? ` · Matrikel ${esc(advSieg.mat)}` : ""}${advSieg.gesamt ? ` · ${+advSieg.lose} von ${+advSieg.gesamt} Losen` : ""}</em></p></div>`;
  const k = g.querySelector(".adv-tile");
  if (k) { k.insertAdjacentHTML("afterend", html); const b = $("advSbar"); b.style.marginTop = (parseFloat(getComputedStyle(b).marginTop) + k.getBoundingClientRect().bottom - b.getBoundingClientRect().top - 26) + "px"; } else g.insertAdjacentHTML("afterbegin", html);
}

function advSiegStart() {
  const p = advParts();
  if (!(p.y === ADV_Y && p.m === 12 && p.d >= 24)) return;
  if (ADV_PV && new Date(Date.now()) >= new Date(ADV_Y, 11, 24, 12, 0)) advSieg = { name: "Max M.", mat: "24", lose: 21, gesamt: 640 };   /* Vorschau: Beispiel */
  if (advSieg) {
    const rest = ADV_AB - Date.now();
    if (rest > 0) { clearTimeout(advSiegUhr); advSiegUhr = setTimeout(advSiegStart, rest + 200); return; }
    let gesehen = false; try { gesehen = !ADV_PV && localStorage.getItem("exmaAdvSiegGesehen") === "1"; } catch {}
    if (!gesehen) advSiegPop(); else advSiegBalken();
    return;
  }
  if (ADV_PV || advSiegAb) return;
  advSiegAb = () => {};
  const warte = () => {
    if (!(FB.db && Live.remote && FB.user)) { if (!FB.off) setTimeout(warte, 1000); return; }
    advSiegAb = FB.db.doc("adventZiehung/finale").onSnapshot((d) => {
      if (!d.exists) return;
      const z = d.data(); advSieg = { name: z.name, mat: z.mat, lose: z.lose, gesamt: z.gesamt };
      try { localStorage.setItem("exmaAdvSieg", JSON.stringify(advSieg)); } catch {}
      advSiegAb(); advSiegStart();
    }, (e) => console.warn("Finale", e));
  };
  warte();
}

function advKranz() {
  let s = "";
  const blatt = ["#14482c", "#1d6b3f", "#2a8a52", "#0f3a24"];
  for (let i = 0; i < 150; i++) {
    const a = i * 2.4, r = 122 + ((i * 7) % 22) - 11, x = 160 + r * Math.cos(a * Math.PI / 75 * 1.0), y = 160 + r * Math.sin(a * Math.PI / 75 * 1.0);
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="19" ry="6" fill="${blatt[i % 4]}" transform="rotate(${(a * 180 / 75 + (i % 2 ? 55 : 125)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  for (let i = 0; i < 12; i++) {
    const w = i * Math.PI / 6 + 0.26, x = 160 + 124 * Math.cos(w), y = 160 + 124 * Math.sin(w);
    s += i % 3 === 2 ? `<circle cx="${x}" cy="${y}" r="9" fill="#f6c453" stroke="#8a5a0c"/><circle cx="${x - 3}" cy="${y - 3}" r="2.5" fill="#fff6d5"/>`
      : `<circle cx="${x}" cy="${y}" r="7" fill="#c8102e"/><circle cx="${x + 9}" cy="${y + 6}" r="5.5" fill="#e0243f"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#ffd7dc"/>`;
  }
  s += `<g transform="translate(160 36)" fill="#c8102e" stroke="#7a0a1c" stroke-width="1.5"><path d="M0 0C-18-24-46-18-40 0S-14 14 0 0Z"/><path d="M0 0C18-24 46-18 40 0S14 14 0 0Z"/><path d="M-4 4L-24 40l13-4 7 10L4 6Z"/><path d="M4 4L24 40l-13-4-7 10L-4 6Z"/><circle r="9"/></g>`;
  return `<svg class="asp-kranz" viewBox="0 0 320 320" aria-hidden="true">${s}</svg>`;
}
const ADV_FRYER = `<svg class="asp-fryer" viewBox="0 0 120 130" aria-hidden="true"><path d="M22 20Q60 2 98 20L106 112Q60 128 14 112Z" fill="#23232b" stroke="#000" stroke-width="2"/><path d="M28 24Q60 11 92 24L94 42Q60 34 26 42Z" fill="#3a3a46"/><circle cx="60" cy="31" r="8" fill="#111" stroke="#f6c453" stroke-width="2"/><rect x="24" y="56" width="72" height="50" rx="10" fill="#0b0604"/><ellipse class="asp-glut" cx="60" cy="84" rx="30" ry="18" fill="#ffc63d"/><g class="asp-lade"><rect x="24" y="56" width="72" height="50" rx="10" fill="#30303a" stroke="#000" stroke-width="2"/><rect x="44" y="70" width="32" height="12" rx="6" fill="#d9d9e2"/></g></svg>`;

/* Trommelwirbel und Fanfare ohne Audiodateien */
function advTon(ctx, dauer) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  for (let t = 0; t < dauer; t += 0.055) {
    const q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = buf; g.gain.value = 0.12 + 0.5 * (t / dauer);
    q.connect(g).connect(ctx.destination); q.start(t0 + t);
  }
  [[523, 0, .16], [523, .18, .16], [523, .36, .16], [659, .54, .34], [784, .9, 1.1], [1047, .9, 1.1], [659, .9, 1.1]].forEach(([f, ab, len]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = t0 + dauer + ab;
    o.type = "sawtooth"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.11, s + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, s + len);
    o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + len + 0.05);
  });
}

function advSiegPop() {
  if ($("advSiegPop") || !advSieg || advSiegZu) return;
  advSiegZu = true;
  const el = document.createElement("div");
  el.id = "advSiegPop"; el.className = "asp"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Airfryer-Verlosung");
  el.innerHTML = `<button type="button" class="asp-zu" aria-label="Schließen">×</button>
    <div class="asp-rund">${advKranz()}<button type="button" class="asp-mitte">${ADV_FRYER}<span>Tippen zum<br>Auslosen</span></button></div><div class="asp-text" aria-live="polite"></div>`;
  document.body.appendChild(el);
  let timer = [], ctx = null;
  el.querySelector(".asp-zu").addEventListener("click", () => { timer.forEach(clearTimeout); if (ctx) ctx.close().catch(() => {}); el.remove(); });
  const mitte = el.querySelector(".asp-mitte");
  mitte.addEventListener("click", () => {
    mitte.disabled = true;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch {}
    const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const spaeter = (ms, f) => timer.push(setTimeout(f, ruhig ? 50 : ms));
    el.classList.add("auf");                       /* Lade geht auf, dann Zoom */
    spaeter(1500, () => {
      const lose = [...Array(22)].map((_, i) => `<i style="--x:${(i * 37) % 78}%;--y:${(i * 53) % 74}%;--d:${-(i % 7) / 10}s;--f:${["#c8102e", "#1d6b3f", "#fff6d5", "#f6c453"][i % 4]}"></i>`).join("");
      mitte.innerHTML = `<div class="asp-trommel">${lose}</div>`; el.classList.remove("auf"); el.classList.add("lauf");
      advTon(ctx, ruhig ? 0.3 : 4);
      spaeter(4900, () => {
        el.classList.remove("lauf"); el.classList.add("sieg");
        try { if (!ADV_PV) localStorage.setItem("exmaAdvSiegGesehen", "1"); } catch {}
        advSiegBalken();
        mitte.innerHTML = `<div class="asp-name"><small>Der Airfryer geht an</small><b>${esc(advSieg.name || "")}</b>${advSieg.mat ? `<em>${ADV_SIEG_KURS} · Matrikel ${esc(advSieg.mat)}</em>` : ""}${advSieg.gesamt ? `<em>${+advSieg.lose} von ${+advSieg.gesamt} Losen</em>` : ""}</div>`;
        el.querySelector(".asp-text").innerHTML = `<h3>Herzlichen Glückwunsch! 🎉</h3><p>Komm im Club vorbei und hol dir deinen Airfryer: am <b>4. Januar um 18 Uhr</b> beim Clubmeeting oder einfach beim nächsten Clubabend, wenn du an der Uni bist. Das ganze Team weiß Bescheid.</p><div class="asp-ich"></div>`;
        advKonfetti(); spaeter(900, advKonfetti);
        Advent.finale().then((f) => {
          const ich = el.querySelector(".asp-ich"); if (!ich || !f || !f.ich) return;
          ich.innerHTML = `<a class="adv-btn" href="#advent">Das bist du! Abhol-Code in Türchen 24</a>`;
          ich.querySelector("a").addEventListener("click", () => el.remove());
        });
      });
    });
  });
}

/* Alle Lose laden, Team ausschließen, doppelte Namen zusammenlegen */
async function advTopf(boxId = "advTopf") {
  const box = $(boxId); if (box) box.innerHTML = `${skelRows(2)}`;
  try {
    const [ts, ns, ds] = await Promise.all([FB.db.collection("adventT").get(), FB.db.collection("adventName").get(), FB.db.collection("advent").get()]);
    const qok = {};
    for (let k = 1; k <= 24; k++) { const v = advVorlage(k); if (v && v.quiz) qok[k] = "q:" + v.quiz.ok; }   /* nicht eingespielte Türchen: Vorlage */
    ds.docs.forEach((d) => { const v = d.data(); if (v.quiz) qok[d.id.slice(1)] = "q:" + v.quiz.ok; });
    const names = Object.fromEntries(ns.docs.map((d) => [d.id, d.data()]));
    const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
    const ex = new Set(($("advEx") ? $("advEx").value : "").split("\n").map(norm).filter(Boolean));
    const by = new Map();
    ts.docs.forEach((d) => {
      const nm = names[d.id]; if (!nm || d.id === Advent.uid()) return;
      if (ex.has(norm(nm.name))) return;
      const key = norm(nm.name) + "|" + (nm.mat || "");   /* gleicher Name + gleiche Matrikel = eine Person */
      const v = d.data(), l = Object.keys(v.o || {}).length + Object.entries(v.c || {}).filter(([k, x]) => (!qok[k] || (x && x.ref === qok[k])) && !(x && x.ref === "b:0")).reduce((a, [, x]) => { const m = x && typeof x.ref === "string" && /^r:[1-5]$/.exec(x.ref); return a + (m ? +m[0].slice(2) : 1); }, 0); if (!l) return;
      const cur = by.get(key);
      if (cur) { cur.lose += l; cur.konten++; if (l > cur.max) { cur.max = l; cur.uid = d.id; } }
      else by.set(key, { uid: d.id, name: nm.name, mat: nm.mat, stg: nm.stg || "", lose: l, max: l, konten: 1 });
    });
    /* Mehrere Konten: 5 Lose Abzug je zusätzlichem Konto (2 Konten −5, 3 Konten −10 …) */
    const liste = [...by.values()].map((p) => { const abzug = 5 * (p.konten - 1); return { ...p, abzug, lose: Math.max(0, p.lose - abzug) }; })
      .sort((a, b) => b.lose - a.lose);
    return { liste, gesamt: liste.reduce((s, p) => s + p.lose, 0) };   /* wer bei 0 ist, bleibt sichtbar, kann aber nicht gezogen werden */
  } catch (e) { if (box) box.innerHTML = `<p class="prost-small">Fehler (${esc(e.code || e.message)}).</p>`; return null; }
}
function advTopfZeigen(t, boxId = "advTopf") {
  const box = $(boxId); if (!box) return;
  box.innerHTML = `<p class="prost-small"><b>${t.gesamt}</b> Lose von <b>${t.liste.filter((p) => p.lose > 0).length}</b> Leuten im Topf.</p><div class="advt-list">${t.liste.slice(0, 600).map((p, i) => `<div class="advt-it"><b>${i + 1}</b><span>${esc(p.name)}<small>${esc([p.stg, p.mat ? p.mat + "er" : ""].filter(Boolean).join(" · "))}${p.konten > 1 ? ` · ${p.konten} Konten zusammengelegt, −${p.abzug} Lose` : ""}</small></span><em>${p.lose} ${p.lose === 1 ? "Los" : "Lose"}</em></div>`).join("")}</div>`;
}
