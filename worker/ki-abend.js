/* KI-Helfer für „Neuer Abend“ (Cloudflare Worker mit Workers-AI-Bindung „AI“).
   Er macht nur Vorschläge für das Formular, er veröffentlicht nichts. Einrichtung: docs/UEBERGABE.md
   Zugang nur für das Team: Der Anmeldeschlüssel muss die Team-Liste in Firestore lesen dürfen. */
const HERKUNFT = "https://exmabarapp.github.io";
const MODELL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const TEAMLISTE = "https://firestore.googleapis.com/v1/projects/exma-bar-app/databases/(default)/documents/team/liste";

const text = { type: "string" };
const obj = (p) => ({ type: "object", properties: p, required: Object.keys(p) });
const SCHEMA = obj({
  titel: text, untertitel: text, vorlage: text,
  farben: obj({ night: text, night2: text, a1: text, a2: text, a3: text }),
  specials: { type: "array", items: obj({ name: text, info: text, farbe: text, glas: text, deko: text }) },
  hh: obj({ name: text, info: text })
});

export default {
  async fetch(req, env) {
    const kopf = { "Access-Control-Allow-Origin": HERKUNFT, "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization", Vary: "Origin" };
    const antwort = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...kopf, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: kopf });
    if (req.method !== "POST") return antwort({ fehler: "Nur POST" }, 405);

    const auth = req.headers.get("Authorization") || "";
    if (!auth.startsWith("Bearer ") || !(await fetch(TEAMLISTE, { headers: { Authorization: auth } })).ok) return antwort({ fehler: "Nur für das Team" }, 403);

    let d;
    try { const roh = await req.text(); if (roh.length > 4000) throw 0; d = JSON.parse(roh); } catch { return antwort({ fehler: "Anfrage nicht lesbar" }, 400); }

    const vorlagen = (Array.isArray(d.vorlagen) ? d.vorlagen : []).map((v) => `${v[0]} (${v[1]})`).join(", ");
    try {
      const r = await env.AI.run(MODELL, {
        messages: [
          { role: "system", content: "Du planst Clubabende für einen Studentenclub. Antworte auf Deutsch. titel: höchstens 2 kurze Wörter. untertitel: höchstens 6 Wörter. " +
            "vorlage: genau ein Kürzel aus dieser Liste: " + vorlagen + ". farben: Hex-Werte wie #1a2b3c; night und night2 sehr dunkel, a1, a2, a3 leuchtend. " +
            "specials: genau 2 Getränke, info = Zutaten, farbe als Hex, glas: longdrink, kelch oder shot, deko: zitrone, limette, minze oder ohne. hh: eine Happy-Hour-Aktion. " +
            "Keine Marken, keine geschützten Figuren, nichts, was zum Wetttrinken auffordert." },
          { role: "user", content: JSON.stringify({ titel: d.titel, ideen: d.ideen, beerpongTurnier: !!d.turnier, vorhandeneGetraenke: d.specials }) }
        ],
        response_format: { type: "json_schema", json_schema: SCHEMA },
        max_tokens: 800
      });
      return antwort(typeof r.response === "string" ? JSON.parse(r.response) : r.response);
    } catch (e) {
      console.log(String(e));
      return antwort({ fehler: "Die KI ist gerade nicht erreichbar" }, 502);
    }
  }
};
