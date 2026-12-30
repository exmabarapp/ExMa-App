/* ================= Eigene Abende (vom Team angelegt) =================
   Alle liegen in EINEM Dokument inhalte/abende { json, ki, at } – 1 Lesezugriff pro App-Start, Kopie auf dem Gerät.
   Der Block zwischen DATEN-ANFANG und DATEN-ENDE wird auch von scripts/push.mjs gelesen (keine Browser-Funktionen darin). */
/* DATEN-ANFANG */
/* Aus der Hauptfarbe wird das ganze Farbschema (dunkler Hintergrund, helle Schrift, zwei passende Nachbarfarben) */
function farbenAus(farbe) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(farbe.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min, l = (max + min) / 2;
  const h = !c ? 0 : 60 * (max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4);
  const s = c ? c / (1 - Math.abs(2 * l - 1)) : 0, bunt = s < .12 ? 0 : 1;
  const hsl = (hh, ss, ll) => { const k = (n) => (n + (hh + 360) / 30) % 12, a = ss * Math.min(ll, 1 - ll);
    return "#" + [0, 8, 4].map((n) => Math.round(255 * (ll - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, "0")).join(""); };
  return { night: hsl(h, .5 * bunt, .05), night2: hsl(h, .5 * bunt, .13), a1: hsl(h, s, Math.min(.8, Math.max(.6, l))),
    a2: hsl(h + 45, .65 * bunt, .42), a3: hsl(h - 45, .9 * bunt, bunt ? .6 : .75) };
}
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
  const f = /^#[0-9a-f]{6}$/i.test(d.farbe) ? farbenAus(d.farbe) : d.farben || {};
  const farben = { night: hex(f.night, "#0b0818"), night2: hex(f.night2, "#1a1233"), a1: hex(f.a1, "#ffcf4a"), a2: hex(f.a2, "#6a35c9"), a3: hex(f.a3, "#ff3f8e") };
  const thema = ["disco", "neon", "strand", "fasching", "ostern", "roulette", "halloween", "apres", "pong", "eis", "miami", "xmas", "neujahr"].includes(d.vorlage) ? d.vorlage : "disco";
  const alt = { longdrink: "sprudel", kelch: "cocktail" };
  const specials = (Array.isArray(d.specials) ? d.specials : []).slice(0, 4).filter((s) => s && txt(s.name, 30)).map((s) => ({
    name: txt(s.name, 30), info: txt(s.info, 80), preis: zahl(s.preis), farbe: hex(s.farbe, "#ff9f2e"),
    glas: ["shot", "sprudel", "cocktail", "bier", "wein"].includes(alt[s.glas] || s.glas) ? alt[s.glas] || s.glas : "sprudel" }));
  specials.forEach((s) => { s.bild = `x-${s.glas}-${s.farbe.slice(1)}`; });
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

/* ---- Oberdesigns: alle Szenen nehmen die Farben aus der Hauptfarbe. [Kürzel, Name, Startfarbe] ---- */
const VORLAGEN = [["neon", "Neon", "#2ff3e0"], ["strand", "Strand", "#ffb23e"], ["disco", "Disco", "#c86bff"], ["fasching", "Fasching", "#ffd23e"], ["ostern", "Ostern", "#8fe36b"],
  ["roulette", "Casino", "#e8b84a"], ["halloween", "Halloween", "#ff8a1f"], ["apres", "Après-Ski", "#6fc6ff"], ["pong", "Beerpong", "#ff4d5e"]];
const SV = (s) => `<g>${s}</g>`, unten = (y, s) => `<g transform="translate(0 ${y})">${s}</g>`;
const dreh = (cx, cy, dur) => anim(`<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="${dur}s" repeatCount="indefinite"/>`);
const v = (name, op = 1) => `style="fill:var(--${name});fill-opacity:${op}"`;
const vs = (name, w, op = 1) => `fill="none" style="stroke:var(--${name});stroke-width:${w};stroke-opacity:${op}" stroke-linecap="round"`;
const grund = () => `<rect width="400" height="760" ${v("night")}/><ellipse cx="200" cy="330" rx="330" ry="300" ${v("night-2")}/>`;
const punkte = (n, s) => Array.from({ length: n }, (_, i) => `<circle class="twinkle" cx="${(i * 97 + s) % 390 + 5}" cy="${(i * 173 + s * 7) % 560 + 20}" r="${1.5 + (i % 3)}" style="fill:var(--${["a1", "a3", "frost"][i % 3]});fill-opacity:.7;animation-delay:${(-i * .37).toFixed(2)}s"/>`).join("");
function sceneDisco() {
  const strahl = [[-60, "a3"], [-25, "a1"], [20, "a2"], [55, "a3"]].map(([w, f]) => `<g transform="rotate(${w} 200 300)"><path class="pulse" d="M200 300 L150 760 H250 Z" ${v(f, .2)}/></g>`).join("");
  let kugel = `<line x1="200" y1="0" x2="200" y2="232" ${vs("dim", 2, .7)}/><circle cx="200" cy="304" r="72" ${v("frost", .2)}/>`;
  for (let r = -5; r <= 5; r++) for (let c = -5; c <= 5; c++) { const x = c * 13, y = r * 13; if (x * x + y * y < 68 * 68) kugel += `<rect x="${194 + x}" y="${298 + y}" width="11" height="11" rx="2" class="${(r + c * 3) % 4 ? "" : "pulse"}" ${v(["frost", "a1", "a3", "frost", "a2"][(r * 3 + c * 5 + 90) % 5], .45 + ((r * r + c) % 3) * .2)}/>`; }
  const tanz = Array.from({ length: 11 }, (_, i) => `<circle cx="${i * 40}" cy="${615 + (i % 3) * 14}" r="${17 + (i % 2) * 5}" fill="#000" fill-opacity=".8"/>`).join("") + `<rect y="630" width="400" height="130" fill="#000" fill-opacity=".8"/>`;
  return [grund() + unten(110, strahl) + punkte(40, 11), unten(110, kugel), SV(tanz), ""];
}
function sceneNeonV() {
  let gitter = "";
  for (let i = -6; i <= 6; i++) gitter += `<line x1="${200 + i * 14}" y1="470" x2="${200 + i * 90}" y2="760" ${vs("a2", 1.6, .8)}/>`;
  for (let i = 0; i < 9; i++) { const y = 470 + i * i * 4.4; gitter += `<line x1="0" y1="${y}" x2="400" y2="${y}" ${vs("a2", 1.6, .8)}/>`; }
  const ring = (r, f) => `<circle cx="200" cy="322" r="${r}" ${vs(f, 10, .18)}/><circle cx="200" cy="322" r="${r}" ${vs(f, 3)}/>`;
  const zacken = `<path d="M40 420 L90 380 L130 420 L180 360" ${vs("a1", 3)}/><path d="M250 250 L300 210 L330 245 L372 205" ${vs("a3", 3)}/>`;
  return [grund() + punkte(30, 29), unten(90, `<g class="pulse">${ring(92, "a3")}</g>${ring(62, "a1")}`) + unten(60, gitter), unten(60, `<g class="pulse">${zacken}</g>`), ""];
}
function scenePong() {
  const becher = (x, y) => `<path d="M${x - 17} ${y} H${x + 17} L${x + 12} ${y + 44} H${x - 12} Z" ${v("a3")}/><ellipse cx="${x}" cy="${y}" rx="17" ry="5.5" ${v("frost")}/><ellipse cx="${x}" cy="${y + 1}" rx="13" ry="3.6" ${v("a1")}/><path d="M${x - 14} ${y + 14} H${x + 14}" ${vs("frost", 2, .6)}/>`;
  let cups = "";
  [[4, 392], [3, 420], [2, 448], [1, 476]].forEach(([n, y]) => { for (let i = 0; i < n; i++) cups += becher(200 + (i - (n - 1) / 2) * 40, y); });
  const tisch = `<path d="M96 380 H304 L392 640 H8 Z" ${v("a2", .45)}/><path d="M96 380 H304 L392 640 H8 Z" ${vs("frost", 2, .7)}/><line x1="200" y1="530" x2="200" y2="640" ${vs("frost", 2, .5)}/>`;
  const ball = `<path d="M40 560 Q110 180 196 372" ${vs("frost", 2, .5)} stroke-dasharray="3 9"/><circle cx="40" cy="560" r="14" ${v("frost")}>${floatAnim(1.4, 26)}</circle>`;
  return [grund() + punkte(26, 53), unten(70, tisch), unten(70, cups + ball), ""];
}
function sceneStrand() {
  const palme = (x, s) => `<g transform="translate(${x} 540) scale(${s} 1)"><path d="M0 40 Q14 -40 4 -120" ${vs("a2", 11)}/>${[[-62, -108], [-50, -160], [4, -182], [56, -156], [62, -104]].map(([a, b]) => `<path d="M4 -120 Q${a * .5 + 4} ${b - 14} ${a + 4} ${b + 10} Q${a * .45} ${b + 6} 4 -120 Z" ${v("a2")}/>`).join("")}</g>`;
  const sonne = `<circle class="pulse" cx="200" cy="420" r="96" ${v("a1", .25)}/><circle cx="200" cy="420" r="72" ${v("a1")}/>` + [430, 450, 468].map((y, i) => `<rect x="120" y="${y}" width="160" height="${4 + i * 2}" ${v("night-2")}/>`).join("");
  const meer = `<rect y="486" width="400" height="274" ${v("a2", .5)}/>` + Array.from({ length: 6 }, (_, i) => `<path class="pulse" d="M${40 + i * 12} ${502 + i * 16} h${110 - i * 6} m40 0 h${70 + i * 8}" ${vs("a1", 3, .6 - i * .07)}/>`).join("");
  const sand = `<path d="M0 600 Q140 566 400 606 V760 H0 Z" ${v("night", .85)}/><path d="M250 590 L262 650" ${vs("frost", 4)}/><path d="M206 600 Q250 548 300 588 Q276 578 268 592 Q252 578 238 594 Q228 586 206 600 Z" ${v("a3")}/>`;
  return [grund() + punkte(20, 7), SV(sonne), SV(meer + sand + palme(52, 1) + palme(356, -.9)), ""];
}
function sceneFasching() {
  const wimpel = (y, s) => `<path d="M0 ${y} Q200 ${y + 60} 400 ${y}" ${vs("frost", 2, .7)}/>` + Array.from({ length: 11 }, (_, i) => { const x = 8 + i * 36, t = (x + 13) / 400, yy = y + 120 * t * (1 - t); return `<path d="M${x} ${yy - 2} h26 l-13 30 z" ${v(["a1", "a3", "a2", "frost"][(i + s) % 4])}/>`; }).join("");
  const konfetti = Array.from({ length: 60 }, (_, i) => `<g class="xm-snow" style="animation-delay:${(-i * .6).toFixed(1)}s"><rect x="${(i * 89 + 17) % 396}" y="${(i * 151 + 40) % 620 + 40}" width="9" height="4" rx="1" transform="rotate(${i * 47 % 180} ${(i * 89 + 17) % 396} ${(i * 151 + 40) % 620 + 40})" ${v(["a1", "a3", "a2", "frost"][i % 4], .8)}/></g>`).join("");
  const feder = (a, f) => `<path d="M200 452 Q178 372 200 330 Q222 372 200 452 Z" transform="rotate(${a} 200 470)" ${v(f)}/>`;
  const maske = feder(-34, "a2") + feder(34, "a2") + feder(0, "a3") + `<path d="M86 452 Q120 412 200 446 Q280 412 314 452 Q318 522 262 530 Q224 532 200 500 Q176 532 138 530 Q82 522 86 452 Z" ${v("a1")}/><ellipse cx="147" cy="478" rx="30" ry="16" ${v("night")}/><ellipse cx="253" cy="478" rx="30" ry="16" ${v("night")}/><path d="M100 450 Q140 430 196 456 M204 456 Q260 430 300 450" ${vs("frost", 4, .8)}/>`;
  return [grund() + konfetti, SV(wimpel(366, 0)), unten(70, `<g>${maske}${floatAnim(4, 8)}</g>`), ""];
}
function sceneOstern() {
  const ei = (x, y, s, f, m) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -62 C26 -62 44 -18 44 10 C44 42 24 56 0 56 C-24 56 -44 42 -44 10 C-44 -18 -26 -62 0 -62 Z" ${v(f)}/><path d="M-41 -8 l14 12 l13 -12 l14 12 l13 -12 l14 12 l13 -12" ${vs(m, 7)}/><path d="M-36 26 Q0 40 36 26" ${vs("frost", 5, .8)}/><ellipse cx="-18" cy="-32" rx="7" ry="13" ${v("frost", .45)}/></g>`;
  const huegel = `<path d="M0 560 Q100 470 230 545 Q320 500 400 540 V760 H0 Z" ${v("a2", .55)}/><path d="M0 605 Q150 545 400 615 V760 H0 Z" ${v("a2", .85)}/>`;
  const gras = Array.from({ length: 40 }, (_, i) => `<path d="M${i * 10 + 4} 612 q${(i % 3) * 3 - 3} -14 ${(i % 5) - 2} -${16 + (i % 4) * 5}" ${vs("a1", 2.5, .7)}/>`).join("");
  const hase = `<g ${v("frost")}><ellipse cx="200" cy="470" rx="34" ry="30"/><ellipse cx="185" cy="420" rx="10" ry="36" transform="rotate(-10 185 420)"/><ellipse cx="216" cy="420" rx="10" ry="36" transform="rotate(12 216 420)"/></g><ellipse cx="185" cy="422" rx="4" ry="24" transform="rotate(-10 185 422)" ${v("a3")}/><ellipse cx="216" cy="422" rx="4" ry="24" transform="rotate(12 216 422)" ${v("a3")}/>`;
  return [grund() + punkte(24, 17) + huegel, SV(`<g>${hase}${floatAnim(2.2, 14)}</g>`), SV(ei(112, 540, 1, "a3", "frost") + ei(200, 552, 1.25, "a1", "a2") + ei(290, 544, .95, "a3", "a1") + gras), ""];
}
function sceneRoulette() {
  const rad = Array.from({ length: 24 }, (_, i) => { const p = (w, r) => `${(200 + r * Math.cos(w)).toFixed(1)} ${(470 + r * Math.sin(w)).toFixed(1)}`, a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12; return `<path d="M200 470 L${p(a, 128)} A128 128 0 0 1 ${p(b, 128)} Z" ${v(i % 2 ? "night" : "a3")}/>`; }).join("")
    + `<circle cx="200" cy="470" r="128" ${vs("a1", 9)}/><circle cx="200" cy="470" r="80" ${v("night-2")}/><circle cx="200" cy="470" r="80" ${vs("a1", 4)}/><path d="M200 430 V510 M160 470 H240" ${vs("a1", 6)}/><circle cx="200" cy="470" r="14" ${v("frost")}/><circle cx="264" cy="366" r="10" ${v("frost")}/>`;
  const chips = (x, y, n, f) => Array.from({ length: n }, (_, i) => `<g transform="translate(${x} ${y - i * 11})"><ellipse rx="34" ry="12" ${v(f)}/><ellipse rx="34" ry="12" fill="none" style="stroke:var(--frost);stroke-width:4" stroke-dasharray="10 12"/><ellipse rx="18" ry="6" ${v("night", .35)}/></g>`).join("");
  const karte = (w, z, f) => `<g transform="translate(200 640) rotate(${w}) translate(-30 -96)"><rect width="60" height="86" rx="8" ${v("frost")}/><text x="9" y="24" font-size="20" font-weight="800" ${v(f)}>${z}</text><path d="M30 36 l15 20 -15 20 -15 -20 z" ${v(f)}/></g>`;
  return [grund() + punkte(22, 41), SV(`<g>${rad}${dreh(200, 470, 24)}</g>`), SV(karte(-26, "A", "a2") + karte(0, "K", "a3") + karte(26, "Q", "a2") + chips(62, 612, 6, "a3") + chips(338, 612, 4, "a2")), ""];
}
function sceneHalloween() {
  const fleder = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 Q14 -18 28 -6 Q30 -16 34 -18 L37 -10 L40 -18 Q44 -16 46 -6 Q60 -18 74 0 Q62 -4 56 8 Q48 0 37 14 Q26 0 18 8 Q12 -4 0 0 Z" ${v("night")}/>`;
  const mond = `<circle class="pulse" cx="200" cy="385" r="118" ${v("a1", .22)}/><circle cx="200" cy="385" r="94" ${v("frost", .92)}/><circle cx="232" cy="352" r="17" ${v("a1", .18)}/><circle cx="168" cy="418" r="11" ${v("a1", .18)}/>`;
  const kuerbis = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 -48 q2 -22 20 -24 l3 9 q-12 4 -11 17 z" ${v("a2")}/><ellipse cx="-30" cy="0" rx="34" ry="46" ${v("a1")}/><ellipse cx="30" cy="0" rx="34" ry="46" ${v("a1")}/><ellipse rx="38" ry="52" ${v("a1")}/><path d="M-22 -50 Q-40 0 -22 50 M22 -50 Q40 0 22 50" ${vs("night", 3, .3)}/><path d="M-34 -14 l12 -18 12 18 z M10 -14 l12 -18 12 18 z M-36 10 l12 8 10 -9 14 10 14 -10 10 9 12 -8 q-12 32 -36 32 t-36 -32 z" ${v("night")}/></g>`;
  const boden = `<path d="M0 590 Q120 552 250 584 Q330 560 400 580 V760 H0 Z" ${v("night")}/>`;
  return [grund() + punkte(34, 3), SV(mond), SV(`<g>${fleder(56, 330, 1)}${floatAnim(3, 18)}</g><g>${fleder(270, 290, .8)}${floatAnim(2.3, 14)}</g><g>${fleder(286, 440, 1.1)}${floatAnim(3.6, 22)}</g>` + boden + kuerbis(200, 556, 1.2) + kuerbis(82, 584, .72) + kuerbis(322, 582, .8)), ""];
}
function sceneApres() {
  const berg = (x, y, w, f) => `<path d="M${x - w} 600 L${x} ${y} L${x + w} 600 Z" ${v(f, .75)}/><path d="M${x - w * .28} ${y + (600 - y) * .28} L${x} ${y} L${x + w * .28} ${y + (600 - y) * .28} l-${w * .11} -8 -${w * .15} 14 -${w * .14} -14 z" ${v("frost")}/>`;
  const huette = `<path d="M130 520 H270 V600 H130 Z" ${v("night")}/><path d="M112 524 L200 462 L288 524 Z" ${v("night")}/><path d="M108 524 L200 458 L292 524" ${vs("frost", 9)}/>` + [146, 184, 222].map((x, i) => i === 1 ? `<path d="M${x} 600 v-48 h32 v48 z" ${v("a1")}/>` : `<rect x="${x}" y="540" width="32" height="28" rx="3" ${v("a1")}/><path d="M${x + 16} 540 v28 M${x} 554 h32" ${vs("night", 3)}/>`).join("");
  const ski = (x, w) => `<g transform="rotate(${w} ${x} 555)"><path d="M${x} 612 V506 q0 -16 9 -20" ${vs("a3", 9)}/></g>`;
  const schnee = `<path d="M0 596 Q130 570 260 598 Q330 586 400 594 V760 H0 Z" ${v("frost", .9)}/><path d="M0 640 Q160 610 400 650 V760 H0 Z" ${v("night", .85)}/>`;
  const flocken = Array.from({ length: 45 }, (_, i) => `<circle class="xm-snow" cx="${(i * 83 + 29) % 396}" cy="${(i * 137 + 11) % 560 + 20}" r="${1.5 + (i % 3)}" style="fill:var(--frost);fill-opacity:.8;animation-delay:${(-i * .45).toFixed(2)}s"/>`).join("");
  return [grund() + berg(92, 372, 150, "a2") + berg(300, 344, 175, "a2"), SV(schnee + huette + ski(326, -18) + ski(340, 18)), SV(flocken), ""];
}
Object.assign(SCENES, { disco: sceneDisco, neon: sceneNeonV, pong: scenePong, strand: sceneStrand, fasching: sceneFasching, ostern: sceneOstern, roulette: sceneRoulette, halloween: sceneHalloween, apres: sceneApres });

/* ---- Drink-Bilder aus Glas und Farbe (Schlüssel x-<glas>-<farbe>) ---- */
function eigenerDrink(key) {
  const m = /^x-(shot|sprudel|cocktail|bier|wein)-([0-9a-f]{6})$/i.exec(key);
  if (!m) return null;
  const [, glas, hex] = m, c = "#" + hex, p = "dk" + (++drinkUid) + "_";
  const [form, top] = { shot: ["M58 100 H102 L97 180 Q96 186 90 186 H70 Q64 186 63 180 Z", 118],
    sprudel: ["M50 46 H110 L104 180 Q103 186 97 186 H63 Q57 186 56 180 Z", 70],
    cocktail: ["M42 58 H118 C117 104 100 124 80 124 C60 124 43 104 42 58 Z", 72],
    bier: ["M42 56 H108 V178 Q108 186 100 186 H50 Q42 186 42 178 Z", 74],
    wein: ["M50 46 C44 92 58 122 80 124 C102 122 116 92 110 46 Z", 78] }[glas];
  const stiel = (y) => `<path d="M80 ${y} V180" stroke="#fff" stroke-opacity=".65" stroke-width="3.5"/><ellipse cx="80" cy="184" rx="27" ry="5" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-opacity=".6"/>`;
  const eis = `<g fill="#fff" fill-opacity=".26" stroke="#fff" stroke-opacity=".75"><rect x="59" y="${top + 4}" width="20" height="20" rx="4" transform="rotate(-12 69 ${top + 14})"/><rect x="83" y="${top + 16}" width="18" height="18" rx="4" transform="rotate(14 92 ${top + 25})"/></g>`;
  const blasen = [[66, 160, 2.6], [78, 140, 2], [92, 166, 3], [86, 120, 1.8], [70, 108, 2.2], [96, 96, 1.6], [74, 176, 1.6], [62, 130, 1.5]].map(([x, y, r]) => `<circle class="bub" style="animation-delay:${(-r * 1.1).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".8"/>`).join("");
  const zitrone = `<g transform="translate(108 46)"><circle r="18" fill="#e8b80c"/><circle r="15" fill="#ffe45c"/>${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="0" x2="${(13 * Math.cos(i * Math.PI / 4)).toFixed(1)}" y2="${(13 * Math.sin(i * Math.PI / 4)).toFixed(1)}" stroke="#fffbe8" stroke-width="1.5"/>`).join("")}</g>`;
  const halm = `<path d="M90 112 L68 24 L52 18" fill="none" stroke="#ff4d6d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  const schirm = `<path d="M98 66 L120 20" stroke="#c9a26b" stroke-width="2.5"/><g transform="translate(120 20) rotate(27)"><path d="M-27 6 Q0 -30 27 6 Q18 0 9 6 Q0 0 -9 6 Q-18 0 -27 6 Z" fill="#ffcf4a"/><path d="M-9 6 Q-5 -13 0 -12 Q5 -13 9 6 Q0 0 -9 6 Z" fill="#ff5c8a"/><circle cy="-13" r="2.5" fill="#c9a26b"/></g>`;
  const schaum = `<g fill="#fffaf0"><rect x="42" y="60" width="66" height="18"/><circle cx="50" cy="58" r="12"/><circle cx="68" cy="51" r="15"/><circle cx="88" cy="55" r="13"/><circle cx="101" cy="60" r="10"/><rect x="94" y="66" width="9" height="30" rx="4.5"/></g>`;
  return `<svg viewBox="0 0 160 200" aria-hidden="true"><defs><clipPath id="${p}in"><path d="${form}"/></clipPath></defs>
    <circle class="pulse" cx="80" cy="112" r="68" fill="${c}" fill-opacity=".22"/><circle class="pulse" style="animation-delay:-1.6s" cx="80" cy="112" r="46" fill="${c}" fill-opacity=".22"/>
    ${[[18, 170, 4], [34, 120, 2.5], [128, 176, 3], [142, 132, 4.5], [24, 84, 3], [136, 90, 2.5], [48, 182, 2], [116, 156, 2]].map(([x, y, r], i) => `<circle class="bub" style="animation-delay:${(-i * .41).toFixed(2)}s" cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-opacity=".6"/>`).join("")}
    ${star(22, 40, 1, 8)}${star(142, 56, 4, 6)}${star(132, 24, 6, 5)}
    <ellipse cx="80" cy="190" rx="40" ry="5" fill="#000" opacity=".4"/>
    ${glas === "wein" ? stiel(122) : glas === "cocktail" ? stiel(124) : ""}
    ${glas === "bier" ? `<path d="M108 88 H122 Q134 88 134 102 V136 Q134 150 122 150 H108" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="7"/>` : ""}
    <path d="${form}" fill="#fff" fill-opacity=".07"/>
    <g clip-path="url(#${p}in)"><rect x="36" y="${top}" width="88" height="130" fill="${c}" fill-opacity=".9"/><ellipse cx="80" cy="${top}" rx="36" ry="3.5" fill="#fff" fill-opacity=".45"/>
    ${glas === "sprudel" ? blasen : glas === "cocktail" ? eis : glas === "bier" ? blasen : ""}</g>
    <path d="${form}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>
    <path d="M${glas === "shot" ? "67 110 L71 170" : glas === "bier" ? "52 86 L52 170" : "57 60 L63 92"}" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
    ${glas === "sprudel" ? zitrone : glas === "cocktail" ? halm + schirm : glas === "bier" ? schaum : ""}</svg>`;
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
