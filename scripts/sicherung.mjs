/* Wöchentliche Sicherung der Firestore-Daten (Casino, Adventskalender, Bestenlisten, Turnier, Zähler, Wünsche, Team-Liste).
   Das Repository ist öffentlich und Artefakte öffentlicher Repos sind herunterladbar – deshalb wird die Sicherung
   mit dem Passwort aus dem Secret BACKUP_KEY verschlüsselt (AES-256-GCM, scrypt). Ohne BACKUP_KEY wird nichts gesichert.
   Nicht enthalten: Push-Geräte (Tokens) und Push-Protokoll.
   Entschlüsseln: BACKUP_KEY=… node scripts/entschluesseln.mjs sicherung.enc > sicherung.json
   Kostet pro Lauf so viele Lesezugriffe wie Dokumente da sind (Spark: 50.000 pro Tag). Gibt nur Anzahlen aus, keine Inhalte. */
import { writeFile } from "node:fs/promises";
import { randomBytes, scryptSync, createCipheriv } from "node:crypto";

if (!process.env.BACKUP_KEY) { console.log("::notice::Kein Passwort (Secret BACKUP_KEY) – nichts gesichert."); process.exit(0); }
if (!process.env.FIREBASE_SA) { console.log("Kein Schlüssel (Secret FIREBASE_SA) – nichts gesichert."); process.exit(0); }
const { default: admin } = await import("firebase-admin");
const roh = process.env.FIREBASE_SA.trim(), a0 = roh.indexOf("{");
let sa; for (let i = roh.indexOf("}", a0); i >= 0; i = roh.indexOf("}", i + 1)) { try { sa = JSON.parse(roh.slice(a0, i + 1)); if (sa.private_key) break; } catch {} }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();

const SAMMLUNGEN = ["live", "advent", "adventName", "adventT", "adventEinl", "adventZiehung", "adventGewinn",
  "casino", "casinoTest", "beerpong", "busfahrer", "zapfmeister", "polnischen", "turnier", "musik", "musikSperre",
  "musikSperreInfo", "wuensche", "nutzung", "team", "inhalte"];
/* Zeitstempel und Sonderfelder in JSON-taugliche Werte umwandeln */
const roh2 = (v) => {
  if (v && typeof v.toDate === "function") return { __zeit: v.toDate().toISOString() };
  if (Array.isArray(v)) return v.map(roh2);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, roh2(x)]));
  return v;
};
const out = { erstellt: new Date().toISOString() };
for (const name of SAMMLUNGEN) {
  const snap = await db.collection(name).get();
  out[name] = snap.docs.map((d) => ({ id: d.id, ...roh2(d.data()) }));
  console.log(`${name}: ${out[name].length}`);
}
const salz = randomBytes(16), iv = randomBytes(12);
const key = scryptSync(process.env.BACKUP_KEY, salz, 32);
const c = createCipheriv("aes-256-gcm", key, iv);
const daten = Buffer.concat([c.update(JSON.stringify(out), "utf8"), c.final()]);
await writeFile("sicherung.enc", Buffer.concat([Buffer.from("EXMA1"), salz, iv, c.getAuthTag(), daten]));
console.log("sicherung.enc geschrieben");
