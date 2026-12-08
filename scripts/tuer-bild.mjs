/* Hinterlegt ein Bild bei einem Adventstürchen (Feld „bild“ in advent/t<Nr>) – über Actions › Türchen-Bild › Run workflow.
   Das Bild selbst liegt im Repository, z. B. bilder/advent8.jpg. Ändert sonst nichts am Türchen. */
import admin from "firebase-admin";
const nr = +process.env.TUER, bild = (process.env.BILD || "").trim();
if (!(nr >= 1 && nr <= 24) || !bild) throw new Error("Türchen (1–24) und Bild angeben");
const roh = process.env.FIREBASE_SA.trim(), a = roh.indexOf("{");
let sa; for (let i = roh.indexOf("}", a); i >= 0 && !sa; i = roh.indexOf("}", i + 1)) { try { const o = JSON.parse(roh.slice(a, i + 1)); if (o.private_key) sa = o; } catch {} }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const ref = admin.firestore().doc(`advent/t${nr}`);
if (!(await ref.get()).exists) throw new Error(`Türchen ${nr} gibt es noch nicht`);
await ref.update({ bild });
console.log(`Türchen ${nr}: Bild = ${bild}`);
