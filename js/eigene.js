/* ================= Eigene Abende (vom Team angelegt) =================
   Alle liegen in EINEM Dokument inhalte/abende { json, ki, at } – 1 Lesezugriff pro App-Start, Kopie auf dem Gerät.
   Der Block zwischen DATEN-ANFANG und DATEN-ENDE wird auch von scripts/push.mjs gelesen (keine Browser-Funktionen darin). */
/* DATEN-ANFANG */
function abendAusDaten(id, d) {
  const txt = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
  const uhr = (v, s) => (/^([01]?\d|2[0-3]):[0-5]\d$/.test(v) ? v : s);
  const zahl = (v) => { const n = parseFloat(String(v).replace(",", ".")); return n >= 0 && n < 1000 ? n : null; };
  const hex = (v, s) => (/^#[0-9a-f]{6}$/i.test(v) ? v : s);
  if (!/^[a-z0-9-]{3,60}$/.test(id) || !d || !/^\d{4}-\d\d-\d\d$/.test(d.datum) || !txt(d.titel, 40)) return null;
  const tag = new Date(d.datum + "T12:00:00Z"); if (isNaN(tag)) return null;
  /* Sommer-/Winterzeit für dieses Datum */
  const zone = (t) => "+0" + (+new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Berlin" }).format(t) - 12) + ":00";
  const beginn = uhr(d.beginn, "21:00"), schluss = uhr(d.ende, "03:00");
  const endTag = schluss <= beginn.padStart(5, "0") ? new Date(+tag + 864e5) : tag;
  const iso = (t, z) => `${t.toISOString().slice(0, 10)}T${z.padStart(5, "0")}:00${zone(t)}`;
  const f = d.farben || {}, farben = { night: hex(f.night, "#0b0818"), night2: hex(f.night2, "#1a1233"), a1: hex(f.a1, "#ffcf4a"), a2: hex(f.a2, "#6a35c9"), a3: hex(f.a3, "#ff3f8e") };
  const thema = ["disco", "neon", "pong", "eis", "miami", "xmas", "neujahr"].includes(d.vorlage) ? d.vorlage : "disco";
  const specials = (Array.isArray(d.specials) ? d.specials : []).slice(0, 4).filter((s) => s && txt(s.name, 30)).map((s) => ({
    name: txt(s.name, 30), info: txt(s.info, 80), preis: zahl(s.preis), farbe: hex(s.farbe, "#ff9f2e"),
    glas: ["longdrink", "kelch", "shot"].includes(s.glas) ? s.glas : "longdrink", deko: ["zitrone", "limette", "minze", "ohne"].includes(s.deko) ? s.deko : "zitrone" }));
  specials.forEach((s) => { s.bild = `x-${s.glas}-${s.farbe.slice(1)}-${s.deko}`; });
  const h = d.hh || {}, hh = txt(h.name, 30) ? { von: uhr(h.von, "22:00"), bis: uhr(h.bis, "23:00"),
    angebote: [{ name: txt(h.name, 30), info: txt(h.info, 80), preis: zahl(h.preis), statt: zahl(h.statt), text: zahl(h.preis) == null ? "Aktion" : "" }] } : null;
  const zeilen = txt(d.ablauf, 600).split("\n").map((z) => z.match(/^\s*(\d{1,2}:\d\d)\s+(.+)$/)).filter(Boolean).slice(0, 8).map((m) => ({ zeit: m[1], was: m[2].slice(0, 80) }));
  const ablauf = [{ zeit: beginn, was: "Türen auf", kurz: "Türen auf" }, ...(hh ? [{ zeit: hh.von, was: "Happy Hour · " + hh.angebote[0].name, kurz: "Happy Hour" }] : []), ...zeilen]
    .sort((a, b) => { const n = (z) => { const [s, m] = z.split(":").map(Number); return (s < 12 ? s + 24 : s) * 60 + m; }; return n(a.zeit) - n(b.zeit); });
  const titel = txt(d.titel, 40).split(/\s+/);
  const link = /^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//.test(txt(d.link, 300)) ? txt(d.link, 300) : "";
  const turnier = !!d.turnier;
  const ab = /^\d{4}-\d\d-\d\d$/.test(d.ab) && !isNaN(new Date(d.ab)) ? iso(new Date(d.ab + "T12:00:00Z"), "00:00") : "";
  return { id, ab, eigen: true, thema, farben, turnier, titel: titel.length > 1 ? [titel[0], titel.slice(1).join(" ")] : titel,
    untertitel: txt(d.untertitel, 60), art: turnier ? "Beerpong-Turnier" : "", start: iso(tag, beginn), ende: iso(endTag, schluss), ort: "ExMa-Bar",
    ablauf, specials, happyHour: hh, kachelInfo: hh ? { zeit: `Happy Hour ${hh.von}–${hh.bis}`, text: hh.angebote[0].name } : null,
    anmeldung: link ? { link, text: turnier ? "Team anmelden" : "Jetzt anmelden" } : null, mitbringen: null, fotos: null };
}
function abendeAusJson(json) {
  let o; try { o = JSON.parse(json || "{}"); } catch { return []; }
  return Object.entries(o || {}).map(([id, d]) => { try { return abendAusDaten(id, d); } catch { return null; } }).filter(Boolean);
}
/* DATEN-ENDE */

/* ---- Vorlagen: drei neue Szenen, die die Farben des Abends nehmen; dazu die vier vorhandenen ---- */
const VORLAGEN = [["disco", "Disco"], ["neon", "Neon"], ["pong", "Beerpong"], ["eis", "Eis"], ["miami", "Strand"], ["xmas", "Winter"], ["neujahr", "Feuerwerk"]];
const PALETTEN = [
  ["Nacht & Gold", "#0b0818", "#1a1233", "#ffcf4a", "#6a35c9", "#ff3f8e"],
  ["Neon", "#07040f", "#150a2e", "#2ff3e0", "#7b2cff", "#ff2e88"],
  ["Sommer", "#1a0b14", "#33142a", "#ffd36e", "#ff8a4c", "#ff3f6e"],
  ["Eis", "#050816", "#0b1236", "#9fe3ff", "#2d6bff", "#ff3fc8"],
  ["Wald", "#08140f", "#12261c", "#b6e24a", "#2f8f5b", "#ffb627"],
  ["Rot", "#140607", "#2a0c10", "#ffb3a1", "#c3102f", "#ffcf4a"]
];
const SV = (s) => `<g>${s}</g>`, unten = (y, s) => `<g transform="translate(0 ${y})">${s}</g>`;
const v = (name, op = 1) => `style="fill:var(--${name});fill-opacity:${op}"`;
const vs = (name, w, op = 1) => `fill="none" style="stroke:var(--${name});stroke-width:${w};stroke-opacity:${op}" stroke-linecap="round"`;
const grund = () => `<rect width="400" height="760" ${v("night")}/><ellipse cx="200" cy="330" rx="330" ry="300" ${v("night-2")}/>`;
const punkte = (n, s) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97 + s) % 390 + 5}" cy="${(i * 173 + s * 7) % 560 + 20}" r="${1 + (i % 3)}" ${v(["a1", "a3", "frost"][i % 3], .55)}/>`).join("");
function sceneDisco() {
  const strahl = [[-60, "a3"], [-25, "a1"], [20, "a2"], [55, "a3"]].map(([w, f]) => `<path d="M200 300 L150 760 H250 Z" transform="rotate(${w} 200 300)" ${v(f, .16)}/>`).join("");
  let kugel = `<line x1="200" y1="0" x2="200" y2="232" ${vs("dim", 2, .7)}/><circle cx="200" cy="304" r="72" ${v("frost", .2)}/>`;
  for (let r = -5; r <= 5; r++) for (let c = -5; c <= 5; c++) { const x = c * 13, y = r * 13; if (x * x + y * y < 68 * 68) kugel += `<rect x="${194 + x}" y="${298 + y}" width="11" height="11" rx="2" ${v(["frost", "a1", "a3", "frost", "a2"][(r * 3 + c * 5 + 90) % 5], .45 + ((r * r + c) % 3) * .2)}/>`; }
  const tanz = Array.from({ length: 11 }, (_, i) => `<circle cx="${i * 40}" cy="${615 + (i % 3) * 14}" r="${17 + (i % 2) * 5}" fill="#000" fill-opacity=".8"/>`).join("") + `<rect y="630" width="400" height="130" fill="#000" fill-opacity=".8"/>`;
  return [grund() + unten(110, strahl) + punkte(40, 11), unten(110, kugel), SV(tanz), ""];
}
function sceneNeonV() {
  let gitter = "";
  for (let i = -6; i <= 6; i++) gitter += `<line x1="${200 + i * 14}" y1="470" x2="${200 + i * 90}" y2="760" ${vs("a2", 1.6, .8)}/>`;
  for (let i = 0; i < 9; i++) { const y = 470 + i * i * 4.4; gitter += `<line x1="0" y1="${y}" x2="400" y2="${y}" ${vs("a2", 1.6, .8)}/>`; }
  const ring = (r, f) => `<circle cx="200" cy="322" r="${r}" ${vs(f, 10, .18)}/><circle cx="200" cy="322" r="${r}" ${vs(f, 3)}/>`;
  const zacken = `<path d="M40 420 L90 380 L130 420 L180 360" ${vs("a1", 3)}/><path d="M250 250 L300 210 L330 245 L372 205" ${vs("a3", 3)}/>`;
  return [grund() + punkte(30, 29), unten(90, ring(92, "a3") + ring(62, "a1")) + unten(60, gitter), unten(60, zacken), ""];
}
function scenePong() {
  const becher = (x, y) => `<path d="M${x - 17} ${y} H${x + 17} L${x + 12} ${y + 44} H${x - 12} Z" ${v("a3")}/><ellipse cx="${x}" cy="${y}" rx="17" ry="5.5" ${v("frost")}/><ellipse cx="${x}" cy="${y + 1}" rx="13" ry="3.6" ${v("a1")}/><path d="M${x - 14} ${y + 14} H${x + 14}" ${vs("frost", 2, .6)}/>`;
  let cups = "";
  [[4, 392], [3, 420], [2, 448], [1, 476]].forEach(([n, y]) => { for (let i = 0; i < n; i++) cups += becher(200 + (i - (n - 1) / 2) * 40, y); });
  const tisch = `<path d="M96 380 H304 L392 640 H8 Z" ${v("a2", .45)}/><path d="M96 380 H304 L392 640 H8 Z" ${vs("frost", 2, .7)}/><line x1="200" y1="530" x2="200" y2="640" ${vs("frost", 2, .5)}/>`;
  const ball = `<path d="M40 560 Q110 180 196 372" ${vs("frost", 2, .5)} stroke-dasharray="3 9"/><circle cx="40" cy="560" r="14" ${v("frost")}/>`;
  return [grund() + punkte(26, 53), unten(70, tisch), unten(70, cups + ball), ""];
}
Object.assign(SCENES, { disco: sceneDisco, neon: sceneNeonV, pong: scenePong });

/* ---- Drink-Bilder aus Glas, Farbe und Deko (Schlüssel x-<glas>-<farbe>-<deko>) ---- */
function eigenerDrink(key) {
  const m = /^x-(longdrink|kelch|shot)-([0-9a-f]{6})-(zitrone|limette|minze|ohne)$/i.exec(key);
  if (!m) return null;
  const [, glas, hex, deko] = m, c = "#" + hex, p = "dk" + (++drinkUid) + "_";
  const form = { longdrink: { g: "M48 44 H112 L105 180 Q104 186 98 186 H62 Q56 186 55 180 Z", top: 70, rand: [110, 46] },
    kelch: { g: "M44 44 C42 96 56 128 80 132 C104 128 118 96 116 44 Z", top: 68, rand: [113, 46] },
    shot: { g: "M58 100 H102 L97 180 Q96 186 90 186 H70 Q64 186 63 180 Z", top: 118, rand: [100, 102] } }[glas];
  const [x, y] = form.rand;
  const scheibe = (a, b) => `<g transform="translate(${x} ${y})"><circle r="17" fill="${a}"/><circle r="14" fill="${b}"/>${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="0" x2="${(12 * Math.cos(i * Math.PI / 4)).toFixed(1)}" y2="${(12 * Math.sin(i * Math.PI / 4)).toFixed(1)}" stroke="#fffbe8" stroke-width="1.4"/>`).join("")}</g>`;
  const blatt = (r) => `<path d="M0 0 C7 -11 22 -11 29 0 C22 11 7 11 0 0 Z" fill="#4f9a45" transform="translate(${x - 26} ${y}) rotate(${r})"/>`;
  const garnitur = deko === "zitrone" ? scheibe("#e8b80c", "#ffe45c") : deko === "limette" ? scheibe("#5f9a18", "#b6e24a") : deko === "minze" ? blatt(-70) + blatt(-20) : "";
  return `<svg viewBox="0 0 160 200" aria-hidden="true"><defs><clipPath id="${p}in"><path d="${form.g}"/></clipPath></defs>
    <ellipse cx="80" cy="190" rx="38" ry="5" fill="#000" opacity=".4"/>
    ${glas === "kelch" ? `<path d="M80 132 V180" stroke="#fff" stroke-opacity=".6" stroke-width="3"/><ellipse cx="80" cy="184" rx="26" ry="5" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-opacity=".6"/>` : ""}
    <path d="${form.g}" fill="#fff" fill-opacity=".07"/>
    <g clip-path="url(#${p}in)"><rect x="36" y="${form.top}" width="88" height="130" fill="${c}" fill-opacity=".9"/><ellipse cx="80" cy="${form.top}" rx="36" ry="3.5" fill="#fff" fill-opacity=".45"/>
    ${glas === "shot" ? "" : `<g fill="#fff" fill-opacity=".24" stroke="#fff" stroke-opacity=".7"><rect x="60" y="${form.top + 8}" width="19" height="19" rx="4" transform="rotate(-12 70 ${form.top + 18})"/><rect x="85" y="${form.top + 20}" width="17" height="17" rx="4" transform="rotate(14 93 ${form.top + 28})"/></g>`}</g>
    <path d="${form.g}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>
    <path d="M${glas === "shot" ? "67 110 L71 170" : "57 56 L63 104"}" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
    ${garnitur}</svg>`;
}

/* ---- In die App einhängen ---- */
const Abende = (() => {
  const KEY = "exmaAbende", ref = () => FB.db.doc("inhalte/abende");
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  /* Ein Abend aus den Daten so vorbereiten wie die fest eingebauten */
  function fertig(ev) {
    const f = ev.farben;
    ev.th = { ...f, frost: "#f8f4ff", dim: "#b4accb", script: f.a1, verlauf: ["#f8f4ff", f.a1, f.a3, f.a2] };
    ev.startDate = new Date(ev.start); ev.endDate = new Date(ev.ende);
    ev.wd = berlin({ weekday: "short" }).format(ev.startDate).replace(".", "");
    ev.wdLong = berlin({ weekday: "long" }).format(ev.startDate);
    ev.dm = berlin({ day: "2-digit", month: "2-digit" }).format(ev.startDate);
    ev.time = berlin({ hour: "2-digit", minute: "2-digit" }).format(ev.startDate);
    (ev.specials || []).forEach((s) => { DRINKS[s.bild] = { glow: s.farbe, custom: true }; });
    return ev;
  }
  function einsetzen() {
    for (let i = EVENTS.length - 1; i >= 0; i--) if (EVENTS[i].eigen) EVENTS.splice(i, 1);
    const fest = new Set(EVENTS.map((e) => e.id));
    abendeAusJson(cache.json).filter((e) => !fest.has(e.id) && !(e.ab && new Date() < new Date(e.ab))).forEach((e) => EVENTS.push(fertig(e)));
    EVENTS.sort((a, b) => a.startDate - b.startDate);
  }
  function uebernehmen(json, ki) {
    const neu = json !== cache.json;
    cache = { json: json || "{}", ki: ki || "" };
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {}
    if (!neu) return;
    einsetzen();
    if (typeof tnWahl === "function") tnWahl(true);
    index = startIndex();
    buildMenu();
    /* offene Seite neu zeichnen (z. B. Link aus einer Benachrichtigung auf einen neuen Abend) */
    if (location.hash && !["#abend-neu", "#team", "#casino"].includes(location.hash)) route();
  }
  async function laden() {
    try { const s = await ref().get(); const d = s.exists ? s.data() : {}; uebernehmen(d.json, d.ki); }
    catch (e) { console.warn("Abende", e && e.code); }   /* Regeln noch nicht veröffentlicht: still weiter */
  }
  /* Team: Stand holen, ändern, ganz zurückschreiben (so verschwinden gelöschte Felder wirklich) */
  async function aendern(fn) {
    const s = await ref().get(), d = s.exists ? s.data() : {};
    const liste = JSON.parse(d.json || "{}"), ki = fn(liste);
    const neu = { json: JSON.stringify(liste), ki: typeof ki === "string" ? ki : d.ki || "", at: FB.fv.serverTimestamp() };
    await ref().set(neu);
    uebernehmen(neu.json, neu.ki);
  }
  einsetzen();
  return { laden, aendern, fertig, liste: () => { try { return JSON.parse(cache.json || "{}"); } catch { return {}; } }, ki: () => cache.ki || "" };
})();
