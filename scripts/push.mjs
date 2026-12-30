/* Automatische Benachrichtigungen – läuft alle 10 Minuten über GitHub Actions (.github/workflows/benachrichtigungen.yml).
   Liest die Abende (EVENTS) aus js/abende.js, die in der App angelegten aus Firestore „inhalte/abende“, die Türchen aus Firestore „advent“ und feste Nachrichten aus scripts/nachrichten.mjs.
   Geht an alle Geräte in Firestore „push“. Was verschickt wurde, steht in „pushlog“ – jede Nachricht nur einmal.

   Damit niemand zugespammt wird:
   - höchstens 3 Nachrichten pro Tag, am Tag eines Clubabends 4 (Absagen gehen immer raus)
   - pro Lauf höchstens eine Nachricht, also mindestens 10 Minuten Abstand
   - jede Nachricht hat ein Zeitfenster; ist es vorbei, fällt sie weg statt verspätet zu kommen

   Was wann kommt:
   Clubabend   12:00 „Heute: <Motto>“ · 3 Stunden vor Beginn Countdown · Start der Happy Hour (bzw. des Tankrabatts)
   Vorfreude   5, 3 und 1 Tag(e) vor einem Abend gegen 17:30 je eine Nachricht (DJ, Specials, Happy Hour, Motto – abwechselnd)
   Advent      1.–24.12. ab 8:05 Uhr: das neue Türchen
   Fest        alles aus scripts/nachrichten.mjs
   Absage      Feld „absage“ beim Abend, sobald es eingetragen ist (frühestens 3 Tage vorher)

   Umgebung: FIREBASE_SA = Dienstkonto-Schlüssel (GitHub-Secret), DRY=1 = nur anzeigen, JETZT = Testzeit,
             PLAN=7 = für die nächsten 7 Tage anzeigen, was wann käme (ohne Firebase, ohne Senden) */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { NACHRICHTEN } from "./nachrichten.mjs";

const SEITE = "https://exmabarapp.github.io/ExMa-App/";
const DRY = process.env.DRY === "1";
const PLAN = +process.env.PLAN || 0;
const NEU_AB = "2026-12-07";   /* Vorfreude, Advent, feste Nachrichten und 3-Stunden-Countdown erst ab diesem Tag */

const js = readFileSync(new URL("../js/abende.js", import.meta.url), "utf8");
const a = js.indexOf("const EVENTS = ["), b = js.indexOf("\n];", a);
if (a < 0 || b < 0) throw new Error("EVENTS nicht gefunden");
const ausCode = new Function("return " + js.slice(a + "const EVENTS = ".length, b + 2))();

/* Abende, die das Team in der App angelegt hat (Firestore „inhalte/abende“, öffentlich lesbar).
   Geprüft werden sie mit demselben Code wie in der App (js/eigene.js). Klappt das Laden nicht, gelten nur die Abende aus dem Code. */
async function teamAbende() {
  try {
    const q = readFileSync(new URL("../js/eigene.js", import.meta.url), "utf8");
    const block = q.slice(q.indexOf("/* DATEN-ANFANG */"), q.indexOf("/* DATEN-ENDE */"));
    const aus = new Function(block + "\nreturn abendeAusJson;")();
    const r = await fetch("https://firestore.googleapis.com/v1/projects/exma-bar-app/databases/(default)/documents/inhalte/abende",
      { signal: AbortSignal.timeout(15000) });
    if (r.status === 404) return [];
    if (!r.ok) throw new Error("HTTP " + r.status);
    return aus((await r.json()).fields?.json?.stringValue);
  } catch (e) { console.log(`Abende aus der App nicht geladen (${e.message})`); return []; }
}
const EVENTS = [...ausCode, ...(await teamAbende()).filter((t) => !ausCode.some((c) => c.id === t.id))]
  .filter((e) => !e.ab || Date.now() >= Date.parse(e.ab));

/* ---- Zeit in Deutschland ---- */
const tagVon = (d) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });            /* JJJJ-MM-TT */
const uhrVon = (d) => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
const versatz = (tag) => { const d = new Date(`${tag}T12:00:00Z`); const h = +d.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Europe/Berlin" }); return `+0${h - 12}:00`; };
const am = (tag, hhmm) => new Date(`${tag}T${hhmm.padStart(5, "0")}:00${versatz(tag)}`);
const plusTage = (tag, n) => tagVon(new Date(am(tag, "12:00").getTime() + n * 864e5));
const tageBis = (von, bis) => Math.round((am(bis, "12:00") - am(von, "12:00")) / 864e5);
const WT = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const wochentag = (tag) => WT[am(tag, "12:00").getUTCDay()];
/* Uhrzeit „HH:MM“ am Abend des Events (vor 6 Uhr = nach Mitternacht, also Folgetag) */
const um = (ev, hhmm) => { const t = am(tagVon(new Date(ev.start)), hhmm); return +hhmm.split(":")[0] < 6 ? new Date(t.getTime() + 864e5) : t; };

/* ["Voll", "tanken"] → „Volltanken“, ["Miami", "Vibes"] → „Miami Vibes“ */
const titel = (ev) => (Array.isArray(ev.titel) ? ev.titel.reduce((s, w) => s + (/^[a-zäöü]/.test(w) ? "" : " ") + w) : ev.titel || "Clubabend").replace(/\s+/g, " ");
const kurz = (x) => createHash("sha1").update(x).digest("hex").slice(0, 8);
const wahl = (liste, salz) => liste[parseInt(kurz(salz), 16) % liste.length];   /* fest pro Anlass, aber nicht immer derselbe Satz */
const happy = (ev) => ev.happyHour && ev.happyHour.von ? ev.happyHour : ev.tanke ? { von: "22:00", bis: "23:00", tanke: true } : null;

/* ---- Vorfreude-Bausteine eines Abends (Reihenfolge = Vorrang) ---- */
function vorfreude(ev, tage) {
  const t = titel(ev), wann = tage === 1 ? "morgen" : `am ${wochentag(tagVon(new Date(ev.start)))}`, Wann = wann[0].toUpperCase() + wann.slice(1);
  const ab = uhrVon(new Date(ev.start)), link = `${SEITE}#${ev.id}`, out = [];
  if (tage === 1) out.push({ teil: "morgen", title: wahl([`Morgen: ${t} 🍻`, `Morgen ist ${t}!`, `Nur noch einmal schlafen: ${t}`], ev.id),
    body: `${ev.untertitel ? ev.untertitel + " – " : ""}ab ${ab} Uhr in der ExMa-Bar. Sag deinen Leuten Bescheid!`, link });
  for (const p of ev.ablauf || []) {
    if (!/\bDJ\b/.test(p.was)) continue;
    const was = p.was.replace(/\s*·\s*/g, ", ");
    out.push({ teil: "dj-" + kurz(p.was), title: wahl([`🎧 ${Wann} legt jemand auf`, `🎧 Musik ${wann}`, `🎧 Schon was vor ${wann}?`], p.was),
      body: `${was} – ab ${p.zeit} Uhr bei „${t}“.`, link });
  }
  for (const s of ev.specials || []) out.push({ teil: "sp-" + kurz(s.name),
    title: wahl([`Lust auf einen ${s.name}? 🍹`, `🍹 ${s.name} ${wann}`, `Neu an der Bar: ${s.name}`], s.name),
    body: `${s.info ? s.info + " – " + wann : Wann} bei „${t}“${s.preis != null ? ` für ${s.preis.toFixed(2).replace(".", ",")} €` : ""}.`, link });
  const hh = happy(ev);
  if (hh) out.push({ teil: "hh", title: hh.tanke ? `⛽ ${Wann}: alles zum halben Preis` : `🍻 Happy Hour ${wann}`,
    body: hh.tanke ? `Bei „${t}“ gibt's von ${hh.von} bis ${hh.bis} Uhr Tankrabatt: −50 % auf alles.` : `Von ${hh.von} bis ${hh.bis} Uhr bei „${t}“${hh.angebote && hh.angebote[0] ? ": " + hh.angebote[0].name : ""}.`, link });
  out.push({ teil: "motto", title: `${Wann}: ${t}`, body: `${ev.untertitel ? ev.untertitel + ". " : ""}Ab ${ab} Uhr in der ExMa-Bar – alles Weitere in der App.`, link });
  return out;
}

/* ---- Alle Nachrichten, die zum Zeitpunkt „now“ fällig wären (Vorrang: kleine Zahl zuerst) ---- */
function faelligUm(now, tuer) {
  const heute = tagVon(now), neu = heute >= NEU_AB, list = [];
  const rein = (m) => { if (now >= m.von && now < m.bis) list.push(m); };
  for (const ev of EVENTS) {
    const start = new Date(ev.start), ende = new Date(ev.ende), link = `${SEITE}#${ev.id}`, evTag = tagVon(start);
    if (now > ende) continue;
    if (ev.absage && ev.absage.text && start - now < 3 * 864e5)
      rein({ prio: 0, immer: true, key: `${ev.id}_absage_${kurz(ev.absage.text)}`, von: new Date(0), bis: ende,
        title: ev.absage.was ? `⚠️ ${ev.absage.was} abgesagt` : `⚠️ Änderung: ${titel(ev)}`, body: ev.absage.text, link });
    if (evTag === heute) {
      rein({ prio: 2, key: `${ev.id}_tag`, von: am(heute, "12:00"), bis: am(heute, "15:00"), title: `Heute: ${titel(ev)} 🍻`,
        body: `${ev.untertitel ? ev.untertitel + " – " : ""}ab ${uhrVon(start)} Uhr in der ExMa-Bar`, link });
      if (neu) rein({ prio: 1, key: `${ev.id}_3h`, von: new Date(start - 3 * 3600e3), bis: new Date(start - 2 * 3600e3),
        title: wahl(["Noch 3 Stunden ⏳", "In 3 Stunden geht's los", "3 Stunden bis zum Club"], ev.id) ,
        body: `Um ${uhrVon(start)} Uhr öffnet die ExMa-Bar: ${titel(ev)}. Zeit, sich fertig zu machen!`, link });
    }
    const hh = happy(ev);
    if (hh) { const v = um(ev, hh.von), bis = um(ev, hh.bis);
      rein({ prio: 1, key: `${ev.id}_hh`, von: v, bis: new Date(Math.min(+bis, +v + 45 * 60e3)), title: "Happy Hour läuft! 🍻",
        body: `${hh.tanke ? "Tankrabatt: alles zum halben Preis" : (hh.angebote && hh.angebote[0] && hh.angebote[0].name) || "Jetzt zuschlagen"} – bis ${hh.bis} Uhr`, link }); }
    const tage = tageBis(heute, evTag);
    if (neu && [5, 3, 1].includes(tage)) rein({ prio: 4, key: `${ev.id}_vf${tage}`, vorfreude: vorfreude(ev, tage), ev,
      von: am(heute, "17:30"), bis: am(heute, "20:30") });
  }
  if (neu) {
    const [j, mo, d] = heute.split("-").map(Number);
    if (j === 2026 && mo === 12 && d <= 24) {
      const tt = tuer && tuer[d];
      rein({ prio: 2, key: `advent_${d}`, von: am(heute, "08:05"), bis: am(heute, "12:00"), link: `${SEITE}#advent`,
        title: d === 24 ? "🎄 Das letzte Türchen ist offen!" : `🎄 Türchen ${d} ist offen`,
        body: d === 24 ? `${tt ? tt + " – heute" : "Heute"} ist Finale. Hol dir dein letztes Los!` : `${tt ? tt + " – dein" : "Dein"} Los für heute wartet.` });
    }
    for (const n of NACHRICHTEN) if (n.tag === heute) { const v = am(heute, n.zeit);
      rein({ prio: 3, key: `fest_${n.tag}_${kurz(n.titel)}`, von: v, bis: new Date(+v + 3 * 3600e3), title: n.titel, body: n.text, link: SEITE + (n.link || "") }); }
  }
  return list.sort((x, y) => x.prio - y.prio);
}
const grenze = (tag) => (EVENTS.some((e) => tagVon(new Date(e.start)) === tag) ? 4 : 3);
/* Vorfreude (eine pro Tag): der erste Baustein dieses Abends, der noch nicht dran war („morgen“ steht immer vorn).
   schon = Schlüssel aus pushlog, teile = schon verschickte Bausteine als „<Abend>_<Baustein>“ */
const aufloesen = (m, schon, teile) => {
  if (schon.has(m.key)) return null;
  if (!m.vorfreude) return m;
  const t = m.vorfreude.find((x) => !teile.has(`${m.ev.id}_${x.teil}`));
  return t ? { ...m, teil: `${m.ev.id}_${t.teil}`, title: t.title, body: t.body, link: t.link } : null;
};

/* ---- Vorschau: was käme in den nächsten Tagen (Läufe alle 10 Minuten nachgespielt) ---- */
if (PLAN) {
  const schon = new Set(), teile = new Set(), proTag = {}, s0 = process.env.JETZT ? new Date(process.env.JETZT) : new Date();
  for (let t = +s0; t < +s0 + PLAN * 864e5; t += 10 * 60e3) {
    const now = new Date(t), tag = tagVon(now);
    for (const m0 of faelligUm(now, null)) {
      const m = aufloesen(m0, schon, teile); if (!m) continue;
      if (!m.immer && (proTag[tag] || 0) >= grenze(tag)) continue;
      schon.add(m.key); if (m.teil) teile.add(m.teil); proTag[tag] = (proTag[tag] || 0) + 1;
      console.log(`${wochentag(tag).slice(0, 2)} ${tag} ${uhrVon(now)}  ${m.title}\n                      ${m.body}`);
      break;
    }
  }
  process.exit(0);
}

const now = process.env.JETZT ? new Date(process.env.JETZT) : new Date(), heute = tagVon(now);
const kandidaten = faelligUm(now, null);
console.log(`Zeit ${now.toISOString()} – in Frage: ${kandidaten.length ? kandidaten.map((m) => m.key).join(", ") : "nichts"}`);
if (!kandidaten.length) process.exit(0);
if (!process.env.FIREBASE_SA) { console.log("Kein Schlüssel (Secret FIREBASE_SA) – nichts gesendet."); process.exit(0); }

const { default: admin } = await import("firebase-admin");
/* Schlüssel lesen – verträgt auch Text vor/hinter dem JSON (z. B. doppelt eingefügt) */
function schluessel(roh) {
  const t = roh.trim(), a = t.indexOf("{");
  for (let i = t.indexOf("}", a); i >= 0; i = t.indexOf("}", i + 1)) {
    try { const o = JSON.parse(t.slice(a, i + 1)); if (o.private_key) return o; } catch {}
  }
  throw new Error("FIREBASE_SA enthält keinen gültigen Dienstkonto-Schlüssel");
}
admin.initializeApp({ credential: admin.credential.cert(schluessel(process.env.FIREBASE_SA)) });
const db = admin.firestore();

/* Türchen-Titel nachladen (nur wenn ein Türchen dran ist) */
let liste = kandidaten;
if (liste.some((m) => m.key && m.key.startsWith("advent_"))) {
  const d = +heute.slice(8), doc = await db.doc(`advent/t${d}`).get();
  const tt = doc.exists && doc.get("titel") ? String(doc.get("titel")) : null;
  liste = faelligUm(now, { [d]: tt });
}
/* Nur lesen, was dieser Lauf braucht: die Protokolle von heute, die Einträge der fälligen Nachrichten und die schon
   verschickten Vorfreude-Bausteine. (Früher wurde bei jedem Lauf das ganze pushlog gelesen – alle 10 Minuten,
   und es wird jeden Tag länger. Das hat das Firestore-Tageskontingent mit aufgebraucht.) */
const logs = await db.collection("pushlog").where("tag", "==", heute).get();
const keys = [...new Set(liste.map((x) => x.key))];
const schon = new Set((keys.length ? await db.getAll(...keys.map((k) => db.doc(`pushlog/${k}`))) : []).filter((d) => d.exists).map((d) => d.id));
const moeglich = [...new Set(liste.filter((x) => x.vorfreude).flatMap((x) => x.vorfreude.map((t) => `${x.ev.id}_${t.teil}`)))];
const teile = new Set();
for (let i = 0; i < moeglich.length; i += 30)
  (await db.collection("pushlog").where("teil", "in", moeglich.slice(i, i + 30)).get()).docs.forEach((d) => teile.add(d.get("teil")));
const zaehlt = logs.docs.filter((d) => !d.get("immer")).length;
let m = null;
for (const m0 of liste) { const x = aufloesen(m0, schon, teile); if (!x) continue; if (!x.immer && zaehlt >= grenze(heute)) continue; m = x; break; }
console.log(`Heute schon ${zaehlt} von ${grenze(heute)} – als Nächstes: ${m ? m.key : "nichts"}`);
if (!m) process.exit(0);
if (DRY) { console.log(`[Probe] ${m.title}\n        ${m.body}\n        ${m.link}`); process.exit(0); }

const geraete = (await db.collection("push").get()).docs.map((d) => ({ id: d.id, t: d.get("t") })).filter((g) => g.t);
const logRef = db.doc(`pushlog/${m.key}`);
await logRef.set({ at: admin.firestore.FieldValue.serverTimestamp(), tag: heute, immer: !!m.immer, ...(m.teil ? { teil: m.teil } : {}), title: m.title, body: m.body, geraete: geraete.length });  /* zuerst eintragen: lieber einmal zu wenig als doppelt */
let ok = 0, weg = 0;
for (let i = 0; i < geraete.length; i += 500) {
  const teil = geraete.slice(i, i + 500);
  const r = await admin.messaging().sendEachForMulticast({
    tokens: teil.map((g) => g.t),
    notification: { title: m.title, body: m.body },
    data: { link: m.link },
    webpush: { fcmOptions: { link: m.link }, notification: { icon: SEITE + "icon-192.png", badge: SEITE + "badge-96.png" } }
  });
  ok += r.successCount;
  await Promise.all(r.responses.map((x, j) => {
    const c = x.error && x.error.code;
    if (c === "messaging/registration-token-not-registered" || c === "messaging/invalid-registration-token" || c === "messaging/invalid-argument") { weg++; return db.doc(`push/${teil[j].id}`).delete(); }
  }));
}
await logRef.set({ ok, entfernt: weg }, { merge: true });
console.log(`${m.key}: an ${ok} von ${geraete.length} Geräten gesendet, ${weg} alte Codes entfernt`);
