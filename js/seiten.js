/* ================= Abzeichen =================
   Alles bleibt auf dem Handy (localStorage): exmaBadges = { id: Zeitpunkt }, exmaBadgeLog = Besuche, Abende, Matrikel.
   Die Bilder stehen in abzeichen.svg (je ein <symbol id="b-…">) und werden erst bei Bedarf geladen. */
const BADGE_TIER = { 0: "#f6c344", 1: "#7bc86c", 2: "#4f7fe0", 3: "#ef6b5b", 4: "#8a6cf0" };
/* Gestufte Abzeichen: ein Chip-Stapel pro Gruppe, jede Stufe (Grün, Blau, Rot, Lila) zählt einzeln.
   sum: true = zählt über alle Spiele/Abende zusammen, sonst in einem einzigen Spiel. */
const fmtNum = (n) => Number(n).toLocaleString("de-DE");
const BADGE_STUFEN = {
  abende: { name: "Clubabende", unit: "Clubabende", need: [1, 3, 10, 25], sum: true, names: ["Neu hier", "Stammgast", "Inventar", "Legende"], txt: (n) => (n === 1 ? "Dein erster Clubabend mit der App." : `An ${n} Clubabenden dabei.`) },
  samm: { name: "Sammler", unit: "Abzeichen", need: [15, 25, 35, 45], sum: true, txt: (n) => `${n} Abzeichen gesammelt.` },
  bp: { name: "Beerpong", unit: "Becher", need: [5, 10, 20, 30], txt: (n) => `${n} Becher in einem Spiel getroffen.` },
  bpt: { name: "Becherregen", unit: "Becher", need: [200, 500, 1000, 2000], sum: true, txt: (n) => `Insgesamt ${fmtNum(n)} Becher getroffen.` },
  bus: { name: "Busfahrer", unit: "Karten", need: [5, 10, 20, 35], txt: (n) => `${n} Karten in einem Spiel richtig.` },
  bust: { name: "Vielfahrer", unit: "Karten", need: [200, 500, 1000, 2000], sum: true, txt: (n) => `Insgesamt ${fmtNum(n)} Karten richtig umgedreht.` },
  z: { name: "Zapfmeister", unit: "Gläser", need: [3, 5, 10, 15], txt: (n) => `${n} Gläser in einem Spiel gezapft.` },
  zt: { name: "Dauerzapfer", unit: "Gläser", need: [200, 500, 1000, 2000], sum: true, txt: (n) => `Insgesamt ${fmtNum(n)} Gläser gezapft.` },
  zock: { name: "Dauerzocker", unit: "Runden", need: [100, 500, 1000, 2500], sum: true, txt: (n) => `Insgesamt ${fmtNum(n)} Runden Minispiele gespielt.` },
  tuer: { name: "Adventskalender", unit: "Türchen", need: [1, 5, 12, 20], sum: true, names: ["Erstes Türchen", "Naschkatze", "Plätzchenprofi", "Adventsprofi"], txt: (n) => (n === 1 ? "Dein erstes Türchen am eigenen Tag geöffnet." : `${n} Türchen jeweils am eigenen Tag geöffnet.`) },
  high: { name: "Highroller", unit: "Chips", need: [10000, 100000, 1000000, 10000000], txt: (n) => `${fmtNum(n)} Chips im Casino gehabt.` },
  polt: { name: "Heimweg-Marathon", unit: "km", need: [2000, 5000, 10000, 21000], sum: true, km: true, txt: (n) => `Im Polnischen insgesamt ${n / 1000} km gelaufen.` }
};
const STUFE_FARBE = ["", "Grün", "Blau", "Rot", "Lila"];
/* Wert einer Gruppe lesbar: 1.000 Becher, 2 km, 3 Clubabende */
const stufeFmt = (g, n) => { const d = BADGE_STUFEN[g]; return d.km ? `${(Math.floor(n / 100) / 10).toLocaleString("de-DE")} km` : `${fmtNum(n)} ${n === 1 && g === "abende" ? "Clubabend" : d.unit}`; };
/* Abzeichen, die erst ab einem Zeitpunkt in der Liste auftauchen (vorher geheim) */
const BADGE_AB = { regenbogen: new Date(2026, 11, 24, 8, 0),   /* Heiligabend: ab Öffnung des 24. Türchens */
  bleigiesser: new Date(2026, 11, 27), prosit: new Date(2026, 11, 27),
  ...Object.fromEntries(["rad", "blackjack", "vollhaus", "schatz", "volltreffer", "nullnummer", "high-1", "high-2", "high-3", "high-4"].map((id) => [id, new Date(2027, 0, 4, 20, 0)])) };
const BADGE_LIST = [
  /* Gold – thematisch sortiert */
  {"id": "eiskalt", "name": "Eiskalt", "desc": "Bei der Vodka Night dabei.", "tier": 0, "cat": "Gold"},
  {"id": "miami", "name": "Miami Vice", "desc": "Bei Miami Vibes dabei.", "tier": 0, "cat": "Gold"},
  {"id": "xmas", "name": "Glühwein-Gang", "desc": "Bei ExMa X-Mas dabei.", "tier": 0, "cat": "Gold"},
  {"id": "volltanken", "name": "Vollgetankt", "desc": "Bei Volltanken dabei.", "tier": 0, "cat": "Gold"},
  {"id": "regenbogen", "name": "Heiligabend", "desc": "Das 24. Türchen im Adventskalender geöffnet.", "tier": 0, "cat": "Gold"},
  {"id": "champion", "name": "Champion", "desc": "Das Beerpong-Turnier gewonnen.", "tier": 0, "cat": "Gold"},
  {"id": "bpgold", "name": "Beerpong Gold", "desc": "50 Becher in einem Spiel getroffen.", "tier": 0, "cat": "Gold"},
  {"id": "endstation", "name": "Busfahrer Gold", "desc": "Alle 51 Karten richtig – Endstation!", "tier": 0, "cat": "Gold"},
  {"id": "zapfgold", "name": "Zapfmeister Gold", "desc": "Das Glas geschafft, bei dem 99 % gefordert sind.", "tier": 0, "cat": "Gold"},
  {"id": "sammgold", "name": "Sammler Gold", "desc": "Alle Abzeichen außer den goldenen gesammelt.", "tier": 0, "cat": "Gold"},
  {"id": "prosit", "name": "Prosit Neujahr", "desc": "Am 1.1.2027 zwischen 0 und 1 Uhr die App geöffnet.", "tier": 0, "cat": "Gold", "einmal": true},
  {"id": "neujahr", "name": "Neustart", "desc": "Bei der Neujahrsparty dabei.", "tier": 0, "cat": "Gold"},
  /* Am Abend – thematisch sortiert */
  {"id": "erste", "name": "Erste Runde", "desc": "Deinen ersten Drink eingetragen.", "tier": 1, "cat": "Am Abend"},
  {"id": "vorglueh", "name": "Vorglüher", "desc": "Vor 22 Uhr eingetragen.", "tier": 2, "cat": "Am Abend"},
  {"id": "happy", "name": "Happy-Hour-Jäger", "desc": "In der Happy Hour eingetragen.", "tier": 1, "cat": "Am Abend"},
  {"id": "lastcall", "name": "Letzte Runde", "desc": "Nach 1:15 noch eingetragen.", "tier": 2, "cat": "Am Abend"},
  {"id": "allround", "name": "Allrounder", "desc": "Bier, Mische und Shot an einem Abend.", "tier": 2, "cat": "Am Abend"},
  {"id": "mstolz", "name": "Matrikel-Stolz", "desc": "Deine Matrikel gewinnt das Duell.", "tier": 2, "cat": "Am Abend"},
  {"id": "comeback", "name": "Comeback", "desc": "Deine Matrikel lag hinten – und gewinnt.", "tier": 3, "cat": "Am Abend"},
  {"id": "dynastie", "name": "Matrikel-Dynastie", "desc": "Deine Matrikel gewinnt 3 deiner Abende.", "tier": 4, "cat": "Am Abend"},
  {"id": "wunsch", "name": "Wunschkonzert", "desc": "Einen Wunsch abgeschickt – Song, Drink oder Motto.", "tier": 1, "cat": "Am Abend"},
  {"id": "songlaeuft", "name": "Dein Song läuft!", "desc": "Der DJ hat deinen Musikwunsch gespielt.", "tier": 2, "cat": "Am Abend"},
  {"id": "feuer", "name": "Feuerteufel", "desc": "An einem Abend 10 Musikwünsche mit Feuer unterstützt.", "tier": 2, "cat": "Am Abend"},
  {"id": "trend", "name": "Trendsetter", "desc": "Dein Musikwunsch stand auf Platz 1 der Wunschliste.", "tier": 3, "cat": "Am Abend"},
  {"id": "stimmung", "name": "Stimmungsmacher", "desc": "Deine Musikrichtung lag nach Mitternacht vorn.", "tier": 2, "cat": "Am Abend"},
  {"id": "zocker", "name": "Zocker am Tresen", "desc": "Am Clubabend ein Minispiel gespielt.", "tier": 2, "cat": "Am Abend"},
  {"id": "spielkind", "name": "Spielkind", "desc": "Alle 3 Minispiele an einem Clubabend.", "tier": 3, "cat": "Am Abend"},
  {"id": "top10", "name": "Top 10", "desc": "Am Clubabend in eine Bestenliste.", "tier": 3, "cat": "Am Abend"},
  {"id": "koenig", "name": "Abendkönig", "desc": "Am Clubabend Platz 1 einer Bestenliste.", "tier": 4, "cat": "Am Abend"},
  /* Treue – thematisch sortiert */
  "@abende",
  "@tuer",
  {"id": "serie", "name": "Seriensieger", "desc": "3 Clubabende in Folge.", "tier": 3, "cat": "Treue"},
  {"id": "mottofan", "name": "Mottofan", "desc": "Bei 3 verschiedenen Mottos dabei.", "tier": 2, "cat": "Treue"},
  {"id": "hatapp", "name": "Hat die App", "desc": "App auf dem Startbildschirm.", "tier": 1, "cat": "Treue"},
  {"id": "einlader", "name": "Einlader", "desc": "Freunde per WhatsApp eingeladen.", "tier": 1, "cat": "Treue"},
  {"id": "angeber", "name": "Angeber", "desc": "Ein Abzeichen geteilt.", "tier": 1, "cat": "Treue"},
  "@samm",
  /* Minispiele – thematisch sortiert */
  {"id": "teilnehmer", "name": "Turnier-Teilnehmer", "desc": "Beim Beerpong-Turnier dabei.", "tier": 1, "cat": "Minispiele"},
  "@bp",
  "@bpt",
  {"id": "moving", "name": "Bewegliches Ziel", "desc": "Den beweglichen Becher getroffen.", "tier": 2, "cat": "Minispiele"},
  {"id": "blitz", "name": "Blitzwerfer", "desc": "10 Becher in unter 10 Sekunden.", "tier": 4, "cat": "Minispiele"},
  "@bus",
  "@bust",
  {"id": "gross", "name": "Größenwahn", "desc": "Bei König „Höher“ – und richtig.", "tier": 3, "cat": "Minispiele"},
  {"id": "tief", "name": "Tiefstapler", "desc": "Bei 3 „Tiefer“ – und richtig.", "tier": 3, "cat": "Minispiele"},
  {"id": "pechvogel", "name": "Pechvogel", "desc": "5-mal im Busfahrer schon an der ersten Karte gescheitert.", "tier": 2, "cat": "Minispiele"},
  "@z",
  "@zt",
  {"id": "milli", "name": "Millimeterarbeit", "desc": "Füllmenge über 99,900 %.", "tier": 4, "cat": "Minispiele"},
  {"id": "sauerei", "name": "Sauerei", "desc": "Beim Zapfmeister jede Glassorte einmal überlaufen lassen.", "tier": 3, "cat": "Minispiele"},
  "@zock",
  /* Casino (und Silvester) – zeitlich begrenzt, zählen nicht für Sammler Gold */
  {"id": "bleigiesser", "name": "Bleigießer", "desc": "An Silvester Blei gegossen.", "tier": 1, "cat": "Casino", "einmal": true},
  {"id": "rad", "name": "Glückskind", "desc": "Am Glücksrad gedreht.", "tier": 1, "cat": "Casino", "einmal": true},
  {"id": "blackjack", "name": "Blackjack!", "desc": "21 mit den ersten zwei Karten.", "tier": 2, "cat": "Casino", "einmal": true},
  {"id": "vollhaus", "name": "Volles Haus", "desc": "Full House oder besser im Bilderpoker.", "tier": 3, "cat": "Casino", "einmal": true},
  {"id": "schatz", "name": "Schatzsucher", "desc": "Mindestens ×10 im Diamantenfeld mitgenommen.", "tier": 3, "cat": "Casino", "einmal": true},
  {"id": "volltreffer", "name": "Volltreffer", "desc": "Eine Kugel ins ×16-Fach beim Plinko.", "tier": 4, "cat": "Casino", "einmal": true},
  {"id": "nullnummer", "name": "Grüne Null", "desc": "Beim Roulette auf die 0 gesetzt und getroffen.", "tier": 4, "cat": "Casino", "einmal": true},
  "@high",
  /* Geheim – thematisch sortiert */
  {"id": "abgang", "name": "Polnischer Abgang", "desc": "Das geheime Spiel gefunden.", "tier": 2, "cat": "Geheim"},
  {"id": "heim", "name": "Heimgekommen", "desc": "Im Polnischen die Haustür erreicht.", "tier": 3, "cat": "Geheim"},
  {"id": "vorbei", "name": "Dran vorbei", "desc": "Im Polnischen über 600 m.", "tier": 4, "cat": "Geheim"},
  {"id": "kotzbrocken", "name": "Kotzbrocken", "desc": "Im Polnischen 3-mal in einem Lauf gekotzt.", "tier": 3, "cat": "Geheim"},
  "@polt",
  {"id": "splitg", "name": "Split the G", "desc": "Das Guinness genau am G geteilt.", "tier": 4, "cat": "Geheim"},
  {"id": "nacht", "name": "Nachtschwärmer", "desc": "Die App zwischen 3 und 5 Uhr geöffnet.", "tier": 2, "cat": "Geheim"},
  {"id": "kleingedr", "name": "Kleingedrucktes", "desc": "Die Datenschutzerklärung bis ganz unten gelesen.", "tier": 3, "cat": "Geheim"}
].flatMap((b) => {
  if (typeof b !== "string") return [b];
  const g = b.slice(1), d = BADGE_STUFEN[g], cat = { abende: "Treue", samm: "Treue", tuer: "Treue", polt: "Geheim", high: "Casino" }[g] || "Minispiele";
  return d.need.map((n, k) => ({ id: `${g}-${k + 1}`, name: d.names ? d.names[k] : `${d.name} ${STUFE_FARBE[k + 1]}`, desc: d.txt(n), tier: k + 1, cat, grp: g, lv: k + 1, einmal: g === "high" }));
});
const BADGE_CATS = ["Gold", "Am Abend", "Treue", "Minispiele", "Casino", "Geheim"];
const Badges = (() => {
  const BMAP = Object.fromEntries(BADGE_LIST.map((b) => [b.id, b]));
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  let have = read("exmaBadges", {}), log = read("exmaBadgeLog", { visits: [], eve: {} });
  log.visits = log.visits || []; log.eve = log.eve || {};
  /* Zähler über alle Spiele: Becher, Karten, Gläser, Meter (Polnischen), Runden, Busfahrer-Fehlstarts */
  log.tot = { bp: 0, bus: 0, z: 0, pol: 0, runs: 0, bus0: 0, spill: [], ...(log.tot || {}) };
  /* Sauerei ist seit v88 schwerer (jede Glassorte überlaufen) – das alte, zu leichte Abzeichen wird einmalig zurückgesetzt */
  if (!log.tot.spillV2) { log.tot.spillV2 = 1; delete have.sauerei; try { localStorage.setItem("exmaBadges", JSON.stringify(have)); localStorage.setItem("exmaBadgeLog", JSON.stringify(log)); } catch {} }
  { const MIG = { bp1: "bp-1", bp2: "bp-2", treff: "bp-3", bus1: "bus-1", bus2: "bus-2", busfahrer: "bus-3", z1: "z-1", z2: "z-2", zapf: "z-3", neu: "abende-1", stamm: "abende-2", inventar: "abende-3", dauerzocker: "zock-1" }; let ch = false;
    for (const [o, nw] of Object.entries(MIG)) if (have[o]) { if (!have[nw]) have[nw] = have[o]; delete have[o]; ch = true; }
    for (const g of Object.keys(BADGE_STUFEN)) for (let k = 4; k > 1; k--) if (have[`${g}-${k}`]) for (let j = 1; j < k; j++) if (!have[`${g}-${j}`]) { have[`${g}-${j}`] = have[`${g}-${k}`] - (k - j); ch = true; }
    if (ch) try { localStorage.setItem("exmaBadges", JSON.stringify(have)); } catch {} }
  const save = () => { try { localStorage.setItem("exmaBadges", JSON.stringify(have)); localStorage.setItem("exmaBadgeLog", JSON.stringify(log)); } catch {} };
  const eve = (id) => log.eve[id] || (log.eve[id] = {});
  const queue = []; let showing = false, artP = null;

  /* Bilder einmal laden und unsichtbar ins Dokument hängen, damit <use href="#b-…"> funktioniert */
  /* Die Datei wird nur als Text geladen; ins Dokument kommen nur die Bilder, die gerade gezeigt werden
     (alle 80+ auf einmal einzubauen bremst den Start auf älteren Handys spürbar). */
  let syms = null, artBox = null; const want = new Set(); let flushQ = false;
  function art() {
    if (artP) return artP;
    artP = fetch("abzeichen.svg?v=" + APP_V).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((t) => {
      syms = {}; for (const m of t.matchAll(/<symbol id="b-([a-z0-9-]+)"[\s\S]*?<\/symbol>/g)) syms[m[1]] = m[0];   /* nur echte IDs – der Kommentar oben in der Datei zählt nicht */
      const box = document.createElement("div"); box.id = "badgeArt"; box.setAttribute("aria-hidden", "true");
      box.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
      box.innerHTML = `<svg width="0" height="0"><filter id="bdgGrey"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".42"/></feComponentTransfer></filter></svg><svg width="0" height="0" id="badgeSyms"></svg>`;
      document.body.appendChild(box); artBox = box.querySelector("#badgeSyms"); flush();
    }).catch((e) => { console.warn("Abzeichen-Bilder", e); artP = null; });
    return artP;
  }
  function flush() {
    flushQ = false; if (!syms) return;
    let add = ""; want.forEach((k) => { if (syms[k]) { add += syms[k]; delete syms[k]; } }); want.clear();
    if (add) artBox.insertAdjacentHTML("beforeend", add);
  }
  function need(k) { if (!syms || syms[k]) { want.add(k); if (syms && !flushQ) { flushQ = true; queueMicrotask(flush); } } }
  const stars = (t, grey) => t === 0 ? "" : Array.from({ length: t }, (_, i) => {
    const cx = (i - (t - 1) / 2) * 16, cy = 74, r = 6.5, ri = 2.9;
    const pts = Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5, rr = k % 2 ? ri : r; return `${(cx + rr * Math.sin(a)).toFixed(1)} ${(cy - rr * Math.cos(a)).toFixed(1)}`; }).join(" ");
    return `<polygon points="${pts}" fill="${grey ? "#c9cdd8" : BADGE_TIER[t]}" stroke="#1f2a44" stroke-width="1.8" stroke-linejoin="round"/>`;
  }).join("");
  const LOCK = `<g transform="translate(0 6)"><rect x="-13" y="-4" width="26" height="22" rx="5" fill="#8d93a8" stroke="#1f2a44" stroke-width="2.2"/><path d="M-7.5 -4v-6a7.5 7.5 0 0 1 15 0v6" fill="none" stroke="#1f2a44" stroke-width="5"/><path d="M-7.5 -4v-6a7.5 7.5 0 0 1 15 0v6" fill="none" stroke="#8d93a8" stroke-width="2.4"/><circle cy="6" r="2.6" fill="#1f2a44"/></g>`;
  function chip(id, opts = {}) {
    const b = BMAP[id], got = opts.force || !!have[id], secret = b.cat === "Geheim" && !got;
    need(secret ? "geheim" : id);
    const use = `<use href="#b-${secret ? "geheim" : id}" x="-80" y="-82" width="160" height="168"/>`;
    return `<svg class="bdg-svg" viewBox="-80 -82 160 168" aria-hidden="true">${got ? use : `<g filter="url(#bdgGrey)">${use}</g>${secret ? "" : LOCK}`}${stars(b.tier, !got)}</svg>`;
  }

  /* ---------- Freischalten ---------- */
  function unlock(id) {
    if (have[id] || !BMAP[id]) return;
    have[id] = Date.now(); save();
    store.set("exmaBadgeNew", "1");
    queue.push(id); updateTile();
    if (!showing) setTimeout(next, 400);
    if (id !== "regenbogen" && window.__advAufgabe) window.__advAufgabe("abzeichen");
    sammCheck();
  }
  /* Sammler: zählt alle Abzeichen außer den Sammler-Stufen; Gold = alles außer den goldenen */
  let sammBusy = false;
  function sammCheck() {
    if (sammBusy) return; sammBusy = true;
    try {
      stufe("samm", BADGE_LIST.filter((b) => have[b.id] && b.grp !== "samm").length);
      if (BADGE_LIST.every((b) => b.cat === "Gold" || b.einmal || have[b.id])) unlock("sammgold");
    } finally { sammBusy = false; }
  }
  /* Zähler hochsetzen und gestufte Gesamt-Abzeichen prüfen */
  const TOT_GRP = { bp: "bpt", bus: "bust", z: "zt", pol: "polt" };
  function tally(k, n) {
    if (!(n > 0)) return;
    log.tot[k] = (log.tot[k] || 0) + n; save();
    if (TOT_GRP[k]) stufe(TOT_GRP[k], log.tot[k]);
    if (k === "runs") stufe("zock", log.tot.runs);
    if (k === "bus0" && log.tot.bus0 >= 5) unlock("pechvogel");
  }
  const cur = (g) => g === "high" ? log.tot.high || 0 : g === "abende" ? log.visits.length : g === "samm" ? BADGE_LIST.filter((b) => have[b.id] && b.grp !== "samm").length : log.tot[{ bpt: "bp", bust: "bus", zt: "z", polt: "pol", zock: "runs" }[g]] || 0;
  function stufe(g, n) {
    const reach = BADGE_STUFEN[g].need.filter((x) => n >= x).length;
    for (let k = 1; k < reach; k++) { const id = `${g}-${k}`; if (!have[id]) { have[id] = Date.now() - (reach - k); save(); } }
    if (reach) unlock(`${g}-${reach}`);
  }
  /* Höchste geholte Stufe einer Gruppe (oder null) */
  const topLv = (g) => { for (let k = 4; k >= 1; k--) if (have[`${g}-${k}`]) return k; return 0; };
  const inGame = () => ["is-game", "is-bus", "is-zapf", "is-pol"].some((c) => app.classList.contains(c));
  function next() {
    if (!queue.length) { showing = false; return; }
    const ov = $("bdgOver");
    if (inGame() || document.hidden || (ov && !ov.hidden)) { showing = true; setTimeout(next, 1500); return; }
    showing = true;
    art().then(() => card(queue.shift(), true));
  }

  /* ---------- Karte: Freischalt-Moment oder Detail ---------- */
  function card(id, fresh) {
    const b = BMAP[id], got = !!have[id], secret = b.cat === "Geheim" && !got;
    let over = $("bdgOver");
    if (!over) { over = document.createElement("div"); over.id = "bdgOver"; over.className = "bdg-over"; document.body.appendChild(over); }
    const when = got ? new Date(have[id]).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : "";
    const prog = !got && !secret ? progress(id) : "";
    over.innerHTML = `<div class="bdg-card${fresh ? " fresh" : ""}" role="dialog" aria-label="${secret ? "Geheimes Abzeichen" : esc(b.name)}">
        ${fresh ? `<small class="bdg-kick">Abzeichen freigeschaltet!</small>` : ""}
        <div class="bdg-big">${chip(id)}</div>
        <h3>${secret ? "???" : esc(b.name)}</h3>
        <p>${secret ? "Ein geheimes Abzeichen. Finde selbst heraus, wie du es bekommst." : esc(b.desc)}</p>
        ${got ? `<p class="bdg-when">Geholt am ${when}</p>` : prog ? `<p class="bdg-when">${prog}</p>` : ""}
        ${got && b.grp && b.lv < 4 ? `<p class="bdg-next">${nextTxt(b)}</p>` : ""}
        <div class="row2">${got ? `<button class="ghost" type="button" data-share disabled>Lädt …</button>` : ""}<button class="primary" type="button" data-close>${fresh ? "Weiter" : "Schließen"}</button></div>
      </div>${fresh ? `<div class="bdg-confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * .6).toFixed(2)}s;--r:${Math.round(Math.random() * 360)}deg;--c:${["#f6c344", "#ff5d9e", "#4f7fe0", "#7bc86c", "#8a6cf0", "#ef6b5b"][i % 6]}"></i>`).join("")}</div>` : ""}`;
    over.hidden = false; requestAnimationFrame(() => over.classList.add("show"));
    const close = () => { over.classList.remove("show"); setTimeout(() => { over.hidden = true; over.innerHTML = ""; if (fresh) next(); }, 220); };
    over.querySelector("[data-close]").addEventListener("click", close);
    over.onclick = (e) => { if (e.target === over) close(); };
    const sh = over.querySelector("[data-share]"); if (sh) { sh.addEventListener("click", () => share(id, sh)); prepShare(id, sh); }
    if (fresh) { buzzOnce(); if ($("abzeichenPage")) renderBadgePage(); }
  }
  const buzzOnce = () => { try { navigator.vibrate && navigator.vibrate([30, 40, 90]); } catch {} };
  function nextTxt(b) {
    const d = BADGE_STUFEN[b.grp], need = d.need[b.lv], f = stufeFmt(b.grp, need);
    const st = d.sum ? ` · Stand: ${stufeFmt(b.grp, Math.min(cur(b.grp), need)).replace(/ [^ ]+$/, "")}` : "";
    return d.names ? `Nächste Stufe: ${d.names[b.lv]} (${f})${st}` : `Nächste Stufe (${STUFE_FARBE[b.lv + 1]}): ${f}${d.sum ? " insgesamt" : ""}${st}`;
  }
  function progress(id) {
    const wins = Object.values(log.eve).filter((e) => e.win && e.win === e.mat).length;
    if (id === "dynastie") return `${Math.min(wins, 3)} von 3 Siegen deiner Matrikel`;
    if (id === "mottofan") return `${Math.min(mottos().length, 3)} von 3 Mottos`;
    if (id === "sauerei") { const all = window.ZAPF_GLAESER || [], n = all.filter((g) => log.tot.spill.includes(g)).length; return `${n} von ${all.length} Glassorten übergelaufen`; }
    if (id === "pechvogel") return `${Math.min(log.tot.bus0, 5)} von 5`;
    const b = BMAP[id]; if (b && b.grp) { const d = BADGE_STUFEN[b.grp], need = d.need[b.lv - 1];
      return d.sum ? `${stufeFmt(b.grp, Math.min(cur(b.grp), need)).replace(/ [^ ]+$/, "")} von ${stufeFmt(b.grp, need)}` : `Ziel: ${stufeFmt(b.grp, need)} in einem Spiel`; }
    return "Noch nicht geschafft.";
  }
  const mottos = () => [...new Set(log.visits.map((id) => EVENTS.find((e) => e.id === id)).filter(Boolean).map((e) => (e.titel || [e.id]).join(" ").toLowerCase()))];

  /* ---------- Teilen: fertige Story-Grafik (1080 × 1920) ---------- */
  /* ---------- Story-Bild 1080×1920 (Instagram-sicher: Wichtiges zwischen 250 und 1670 px) ---------- */
  const STORY_QR = "1fc812a87f,104a901841,17494a8d5d,174ba9a65d,1756434e5d,104e8b8441,1fd555557f,18093f00,679b6aed0,899ac8a04,1ea673998,148285dd2c,1f71c5cedb,1e3d7dce57,c59526436,72b775103,10db967b2d,182e13ca45,1dfc8756a3,19355040db,16e51da592,1e1c04842c,8fbd11452,1c9a034fce,a4683e075,bcb7a1b1,f785fdf2e,10b6879583,1f6e146bff,16cbbd1d,1fdca30d5b,1044f5331a,17400365f9,1753908858,1757b00576,104b713a0c,1fcb6cf4ef".split(",").map((h) => parseInt(h, 16));
  const DARK_T = { 0: "#b8890f", 1: "#3f8a35", 2: "#2c4fa8", 3: "#b8392c", 4: "#5a3cc0" };
  const NAVY = "#1f2a44";
  function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function rnd(seed) { let t = 0; for (const ch of seed) t = (t * 31 + ch.charCodeAt(0)) | 0; return () => { t = (t + 0x6D2B79F5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  function fitFont(x, txt, max, size, fam) { do { x.font = `${size}px ${fam}`; size -= 2; } while (x.measureText(txt).width > max && size > 30); }
  function wrap(x, txt, max) { const out = []; let line = ""; for (const w of txt.split(" ")) { const t = line ? line + " " + w : w; if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
  function drawStory(x, b, img, logo) {
    const c = BADGE_TIER[b.tier], dk = DARK_T[b.tier], R = rnd(b.id), CX = 540, CY = 720;
    /* Samt + Rautenmuster */
    let g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, "#1c0824"); g.addColorStop(.5, "#2b0e38"); g.addColorStop(1, "#12061a");
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    x.save(); x.strokeStyle = "rgba(255,255,255,.04)"; x.lineWidth = 2;
    for (let k = -1920; k < 1080 + 1920; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 1920, 1920); x.moveTo(k, 1920); x.lineTo(k + 1920, 0); x.stroke(); }
    x.restore();
    /* Strahlen + Leuchten in Stufenfarbe */
    x.save(); x.translate(CX, CY); x.fillStyle = c; x.globalAlpha = .13;
    for (let k = 0; k < 24; k += 2) { const a1 = k * Math.PI / 12, a2 = (k + 1) * Math.PI / 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a1) * 1400, Math.sin(a1) * 1400); x.lineTo(Math.cos(a2) * 1400, Math.sin(a2) * 1400); x.closePath(); x.fill(); }
    x.restore();
    g = x.createRadialGradient(CX, CY, 60, CX, CY, 620); g.addColorStop(0, c + "aa"); g.addColorStop(.55, c + "33"); g.addColorStop(1, c + "00");
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    g = x.createRadialGradient(CX, 1920, 100, CX, 1920, 900); g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 1000, 1080, 920);
    /* Konfetti außerhalb der Mitte */
    const cols = [c, "#f6c344", "#ff5d9e", "#ffffff", "#5ad7c8"];
    for (let n = 0, tries = 0; n < 46 && tries < 400; tries++) {
      const px = R() * 1080, py = R() * 1500 + 40;
      if (Math.hypot(px - CX, py - CY) < 430 || (py > 1080 && py < 1500 && px > 70 && px < 1010)) continue;
      n++; x.save(); x.translate(px, py); x.rotate(R() * Math.PI); x.fillStyle = cols[Math.floor(R() * cols.length)]; x.globalAlpha = .55 + R() * .45;
      const t = R();
      if (t < .5) x.fillRect(-14, -6, 28, 12); else if (t < .8) { x.beginPath(); x.arc(0, 0, 8 + R() * 5, 0, 7); x.fill(); }
      else { x.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 6 : 17, a = k * Math.PI / 4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); }
      x.restore();
    }
    /* Kopf: Pille „Neues Abzeichen“ */
    x.font = '800 38px "Bricolage Grotesque", sans-serif'; const head = "NEUES ABZEICHEN"; try { x.letterSpacing = "4px"; } catch {}
    const hw = x.measureText(head).width + 80;
    rr(x, CX - hw / 2, 262, hw, 76, 38); x.fillStyle = NAVY; x.fill(); x.lineWidth = 4; x.strokeStyle = c; x.stroke();
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(head, CX, 302);
    try { x.letterSpacing = "0px"; } catch {}
    /* Chip */
    x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 50; x.shadowOffsetY = 24;
    x.drawImage(img, CX - 360, CY - 360, 720, 756); x.restore();
    /* Band mit Namen */
    const name = b.name.toUpperCase(), BY = 1150, BH = 128;
    fitFont(x, name, 760, 80, '"Dela Gothic One", sans-serif');
    const bw = Math.max(560, Math.min(880, x.measureText(name).width + 140)), L = CX - bw / 2, Rr = CX + bw / 2;
    x.lineJoin = "round"; x.lineWidth = 7; x.strokeStyle = NAVY;
    for (const s of [-1, 1]) { const ex = s < 0 ? L : Rr; x.beginPath(); x.moveTo(ex - s * 30, BY + 26); x.lineTo(ex + s * 70, BY + 26); x.lineTo(ex + s * 46, BY + 26 + BH / 2); x.lineTo(ex + s * 70, BY + 26 + BH); x.lineTo(ex - s * 30, BY + 26 + BH); x.closePath(); x.fillStyle = dk; x.fill(); x.stroke(); }
    x.beginPath(); x.moveTo(L, BY); x.lineTo(Rr, BY); x.lineTo(Rr, BY + BH); x.lineTo(L, BY + BH); x.closePath(); x.fillStyle = c; x.fill(); x.stroke();
    x.fillStyle = "rgba(255,255,255,.22)"; x.fillRect(L + 4, BY + 4, bw - 8, 16);
    x.textBaseline = "middle"; x.lineWidth = 12; x.strokeStyle = NAVY; x.strokeText(name, CX, BY + BH / 2 + 4); x.fillStyle = "#fff"; x.fillText(name, CX, BY + BH / 2 + 4);
    /* Beschreibung */
    x.font = '600 44px "Bricolage Grotesque", sans-serif'; x.fillStyle = "rgba(255,255,255,.92)"; x.textBaseline = "alphabetic";
    wrap(x, b.desc, 860).slice(0, 2).forEach((l, i) => x.fillText(l, CX, 1356 + i * 56));
    /* Pillen: Stufe + Sammlung */
    const lv = b.tier === 0 ? "★ Gold" : "★".repeat(b.tier) + " " + STUFE_FARBE[b.tier];
    const pills = [lv, `${BADGE_LIST.filter((q) => have[q.id]).length} von ${Badges.list().length} Abzeichen`];
    x.font = '800 34px "Bricolage Grotesque", sans-serif';
    const pw = pills.map((t) => x.measureText(t).width + 56), tot = pw[0] + pw[1] + 20; let px = CX - tot / 2;
    pills.forEach((t, i) => { rr(x, px, 1440, pw[i], 64, 32); x.fillStyle = i ? "rgba(255,255,255,.12)" : c; x.fill(); x.lineWidth = 3; x.strokeStyle = i ? "rgba(255,255,255,.35)" : NAVY; x.stroke();
      x.fillStyle = i ? "#fff" : NAVY; x.textBaseline = "middle"; x.fillText(t, px + pw[i] / 2, 1473); px += pw[i] + 20; });
    /* Fuß: Logo · Text · QR */
    rr(x, 70, 1515, 940, 180, 34); x.fillStyle = "rgba(255,255,255,.08)"; x.fill(); x.lineWidth = 2; x.strokeStyle = "rgba(246,195,68,.45)"; x.stroke();
    if (logo) { x.save(); x.beginPath(); x.arc(160, 1605, 54, 0, 7); x.clip(); x.drawImage(logo, 106, 1551, 108, 108); x.restore(); x.beginPath(); x.arc(160, 1605, 54, 0, 7); x.lineWidth = 3; x.strokeStyle = "rgba(255,255,255,.5)"; x.stroke(); }
    x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = "#fff"; x.font = '800 40px "Bricolage Grotesque", sans-serif'; x.fillText("Hol dir die ExMa-App", 240, 1596);
    x.font = '600 28px "Bricolage Grotesque", sans-serif'; x.fillStyle = "rgba(255,255,255,.75)"; x.fillText("ExMa Bar · DHSN Glauchau", 240, 1640);
    const Q = STORY_QR.length, cell = 3.8, qs = Q * cell + 32, qx = 1000 - qs - 2, qy = 1605 - qs / 2;
    rr(x, qx, qy, qs, qs, 12); x.fillStyle = "#fff"; x.fill(); x.fillStyle = NAVY;
    STORY_QR.forEach((row, r) => { for (let k = 0; k < Q; k++) if (Math.floor(row / 2 ** (Q - 1 - k)) % 2) x.fillRect(qx + 16 + k * cell, qy + 16 + r * cell, cell + .3, cell + .3); });
    x.textAlign = "center";
  }
  /* Story-Bild schon beim Öffnen der Karte vorbereiten: Beim Tippen auf „Teilen“ muss
     navigator.share sofort aufgerufen werden, sonst blockiert das Handy das Teilen-Menü. */
  const shots = new Map();
  function shot(id) {
    if (shots.has(id)) return shots.get(id);
    const b = BMAP[id];
    const p = (async () => {
      await art(); need(id); flush();
      if (document.fonts && document.fonts.load) await Promise.race([Promise.all(['84px "Dela Gothic One"', '800 40px "Bricolage Grotesque"', '600 40px "Bricolage Grotesque"'].map((f) => document.fonts.load(f).catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]);
      const sym = document.getElementById("b-" + id);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -82 160 168" width="800" height="840">${sym.innerHTML}${stars(b.tier, false)}</svg>`;
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const logo = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "logo.png"; });
      const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920;
      drawStory(cv.getContext("2d"), b, img, logo); URL.revokeObjectURL(url);
      const blob = await new Promise((ok, no) => cv.toBlob((bl) => (bl ? ok(bl) : no(new Error("toBlob"))), "image/jpeg", .9));
      return new File([blob], `exma-abzeichen-${id}.jpg`, { type: "image/jpeg" });
    })();
    p.catch(() => shots.delete(id));
    shots.set(id, p); return p;
  }
  function prepShare(id, btn) {
    btn.disabled = true; btn.textContent = "Lädt …";
    shot(id).then((file) => { btn.file = file; btn.disabled = false; btn.textContent = "Teilen"; })
      .catch((e) => { console.warn("Abzeichen-Bild", e); btn.disabled = false; btn.textContent = "Teilen"; });
  }
  function download(file) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  /* Wird direkt im Klick ausgeführt – kein await davor */
  function share(id, btn) {
    const file = btn.file;
    if (!file) { prepShare(id, btn); return; }
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).then(() => unlock("angeber")).catch((e) => { if (e && e.name !== "AbortError") { download(file); unlock("angeber"); } });
    } else { download(file); unlock("angeber"); }
  }

  /* ---------- Prüfstellen ---------- */
  /* Clubabend fürs Abzeichen: Live-Phase eines Abends und 21:00–1:30 Uhr */
  function clubNow(now = new Date()) {
    const ph = clubPhase(now); if (!ph || ph.phase !== "live") return null;
    const h = now.getHours() + now.getMinutes() / 60;
    return h >= 21 || h < 1.5 ? ph.ev : null;
  }
  function tick() {
    const now = new Date(), h = now.getHours();
    if (h >= 3 && h < 5) unlock("nacht");
    if (now.getFullYear() === 2027 && now.getMonth() === 0 && now.getDate() === 1 && h === 0) unlock("prosit");
    try { if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) unlock("hatapp"); } catch {}
    const ev = clubNow(now);
    if (ev) {
      if (!log.visits.includes(ev.id)) { log.visits.push(ev.id); save(); }
      if (ev.abzeichen) unlock(ev.abzeichen);
    }
    const v = log.visits;
    stufe("abende", v.length);
    if (mottos().length >= 3) unlock("mottofan");
    const idx = v.map((id) => EVENTS.findIndex((e) => e.id === id)).filter((i) => i >= 0).sort((a, b) => a - b);
    for (let i = 2; i < idx.length; i++) if (idx[i] - idx[i - 2] === 2) { unlock("serie"); break; }
    /* Abende ohne Rückblick-Zahlen mit dem letzten Stand nach 1:15 abschließen */
    const ph = clubPhase(now);
    v.forEach((id) => { const e = log.eve[id]; if (e && e.win === undefined && e.last && !(ph && ph.ev && ph.ev.id === id)) finalize(id, e.last); });
  }
  function onStats(st) {
    if (!st || !st.matrikel) return;
    const now = new Date(), mine = store.get("exmaMatrikel"), m = st.matrikel;
    const ev = clubNow(now);
    if (ev && mine && log.visits.includes(ev.id)) {
      const e = eve(ev.id); e.mat = mine;
      const lead = Math.max(...MATRIKEL.filter((x) => x !== mine).map((x) => m[x] || 0));
      if (lead - (m[mine] || 0) >= 10) e.behind = true;
      const h = now.getHours() + now.getMinutes() / 60;
      if (h >= 1.25 && h < 1.5) e.last = { ...m };
      save();
    }
    const ph = clubPhase(now);
    if (ph && ph.phase === "rueck" && ph.ev) finalize(ph.ev.id, m);
  }
  function finalize(id, m) {
    const e = log.eve[id]; if (!e || e.win !== undefined || !log.visits.includes(id)) return;
    const tot = MATRIKEL.map((x) => m[x] || 0), mx = Math.max(...tot);
    e.win = mx > 0 && tot.filter((t) => t === mx).length === 1 ? MATRIKEL[tot.indexOf(mx)] : null;
    save();
    if (e.win && e.win === e.mat) { unlock("mstolz"); if (e.behind) unlock("comeback"); }
    if (Object.values(log.eve).filter((x) => x.win && x.win === x.mat).length >= 3) unlock("dynastie");
  }
  function drink(kind) {
    unlock("erste");
    const now = new Date(), ev = clubNow(now); if (!ev) return;
    const hh = trHH(ev); if (hh && now >= hh.from && now < hh.to) unlock("happy");
    const h = now.getHours() + now.getMinutes() / 60;
    if (h >= 21 && h < 22) unlock("vorglueh");
    if (h >= 1.25 && h < 1.5) unlock("lastcall");
    const e = eve(ev.id); e.k = [...new Set([...(e.k || []), kind])]; save();
    if (e.k.length >= 3) unlock("allround");
  }
  function played(game) {
    tally("runs", 1);
    const ev = clubNow(); if (!ev) return;
    const e = eve(ev.id); e.g = [...new Set([...(e.g || []), game])]; save();
    unlock("zocker"); if (e.g.length >= 3) unlock("spielkind");
  }
  function board(list, id) {
    if (!id || !clubNow()) return;
    const i = list.findIndex((e) => e.id === id);
    if (i >= 0 && i < 10) unlock("top10");
    if (i === 0) unlock("koenig");
  }
  return {
    BMAP, chip, art, unlock,
    hoch(n) { if (n > (log.tot.high || 0)) { log.tot.high = n; save(); } stufe("high", n); }, drink, played, board, card, tick, tally, _shot: shot,
    /* Zapfmeister: diese Glassorte ist übergelaufen – Sauerei, wenn jede Sorte einmal dabei war */
    spill(name) {
      if (!log.tot.spill.includes(name)) { log.tot.spill.push(name); save(); }
      const all = window.ZAPF_GLAESER || [];
      if (all.length && all.every((g) => log.tot.spill.includes(g))) unlock("sauerei");
    },
    /* sichtbare Abzeichen: Abzeichen kommender Abende erst ab Beginn des Abends zeigen */
    list() { const now = new Date(); /* vergangene Abende: nicht geholte Abzeichen ausblenden */
      const weg = (b) => b.id === "eiskalt" || EVENTS.some((e) => e.abzeichen === b.id && isPast(e, now));
      return BADGE_LIST.filter((b) => have[b.id] || (!weg(b) && !EVENTS.some((e) => e.abzeichen === b.id && now < e.startDate) && !(BADGE_AB[b.id] && now < BADGE_AB[b.id]))); },
    /* Musikwünsche: Feuer verteilt, eigener Wunsch auf Platz 1, eigene Richtung vorn */
    musik(d, u, mineKs) {
      const all = Object.values(d.w || {});
      if (all.filter((w) => w.by !== u && (w.v || []).includes(u)).length >= 10) unlock("feuer");
      const open = all.filter((w) => w.st === "neu").map((w) => ({ ...w, n: (w.v || []).length, t0: w.at && w.at.toMillis ? w.at.toMillis() : +w.at || 0 })).sort((a, b) => b.n - a.n || a.t0 - b.t0);
      if (open.length >= 3 && open[0].by === u && open[0].n >= 3) unlock("trend");
      const m = d.m || {}, mine = m[u], vals = Object.values(m), h = new Date().getHours();
      if (mine && vals.length >= 5 && h < 6) { const c = (x) => vals.filter((y) => y === x).length, top = Math.max(...MOODS.map(([id]) => c(id)));
        if (c(mine) === top && MOODS.filter(([id]) => c(id) === top).length === 1) unlock("stimmung"); }
    },
    bp(n, ms, movingHit) { stufe("bp", n); if (n >= 50) unlock("bpgold"); if (n >= 10 && ms < 10000) unlock("blitz"); if (movingHit) unlock("moving"); },
    bus(n) { stufe("bus", n); if (n >= 51) unlock("endstation"); },
    /* Adventskalender: Türchen, die am eigenen Tag geöffnet wurden (= Lose) */
    tuer(n) { stufe("tuer", n); },
    zapf(n, level, split) { stufe("z", n); if (n >= 19) unlock("zapfgold"); if (level >= .999) unlock("milli"); if (split) unlock("splitg"); },
    turnier(st, mine) {
      if (!mine || !st.groups.length) return;
      if (st.groups.some((g) => st.d.gruppen[g].includes(mine))) unlock("teilnehmer");
      if (st.champ && st.champ === mine) unlock("champion");
    },
    count: () => BADGE_LIST.filter((b) => have[b.id]).length,
    visits: () => log.visits.length,
    runs: () => (log.tot && log.tot.runs) || 0,
    has: (id) => !!have[id],
    latest: () => Object.entries(have).sort((a, b) => b[1] - a[1]).map(([k]) => k).find((k) => BMAP[k]) || null,
    recent: (n) => [...new Set(Object.entries(have).sort((a, b) => b[1] - a[1]).map(([k]) => k).filter((k) => BMAP[k]).map((k) => BMAP[k].grp ? `${BMAP[k].grp}-${topLv(BMAP[k].grp)}` : k))].slice(0, n),
    topLv,
    init() {
      tick(); sammCheck(); setInterval(tick, 60000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
      Live.subscribe(onStats);
      if (Object.keys(have).length || store.get("exmaBadgeNew")) art();
    },
    _dbg: { have: () => have, log: () => log, reset: () => { have = {}; log = { visits: [], eve: {} }; save(); }, clubNow, onStats, finalize }
  };
})();
/* Abzeichen-Stand: neue Abzeichen zeigen einen Punkt am Ich-Knopf der Leiste */
function updateTile() { if (typeof tabSync === "function" && $("tabbar")) tabSync(); }
/* ================= Musikwünsche =================
   Ein Firestore-Dokument pro Clubabend: musik/<Abend-ID> = { w: { <Song-Schlüssel>: Wunsch }, m: { <Gerät>: Stimmung } }.
   Gäste lesen 1 Dokument (alle 5 Minuten, nur solange die Seite offen ist), der DJ alle 6 s.
   Sperren: musikSperre/<Schlüssel> (öffentlich, ohne Namen) + musikSperreInfo/<Schlüssel> (nur Team, mit Namen).
   Die Regeln lehnen Wünsche mit gesperrtem Song oder Interpret ab. Songsuche: iTunes-Suche von Apple (ohne Schlüssel). */
const MOODS = [["techno", "Techno"], ["charts", "Charts"], ["hiphop", "Hip-Hop"], ["party", "Party-Klassiker"]];
const MUSIK_PAUSE = 10 * 60000;
const NOTE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>`;
const hm = (d) => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const Musik = (() => {
  const night = (now = new Date()) => { const ph = clubPhase(now); return ph && ph.phase === "live" ? ph.ev : null; };
  const lastNight = () => { const ph = clubPhase(); if (ph && ph.phase === "rueck") return ph.ev; const p = EVENTS.filter((e) => isPast(e)); return p[p.length - 1] || null; };
  const nextNight = () => EVENTS.find((e) => !isPast(e)) || null;
  /* Schlüssel: gleiche Songs landen unabhängig von Schreibweise, „feat.“ oder (Remix) beim selben Eintrag */
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ß/g, "ss")
    .replace(/\(.*?\)|\[.*?\]/g, " ").replace(/\s(feat|ft|featuring|with)\b\.?.*$/, " ").replace(/[^a-z0-9]+/g, " ").trim();
  const mainArtist = (a) => norm(String(a || "").split(/,|&|\sx\s|\sund\s|\sfeat\.?\s|\sft\.?\s/i)[0]);
  async function sha(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join(""); }
  async function keys(t, a) { return { k: "s" + await sha(norm(a) + "|" + norm(t)), ak: "a" + await sha(mainArtist(a) || "-") }; }
  /* Verbindung: Firebase, sonst lokaler Modus (Vorschau/offline) */
  async function conn() { for (let i = 0; i < 60 && !FB.ready && !FB.off; i++) await new Promise((r) => setTimeout(r, 100)); return FB.ready && FB.db && FB.user ? FB.db : null; }
  const FP = (...p) => new firebase.firestore.FieldPath(...p);
  const localId = () => { let id = store.get("exmaMusikId"); if (!id) { id = "l" + Math.random().toString(36).slice(2, 12); store.set("exmaMusikId", id); } return id; };
  const me = () => (FB.user && FB.user.uid) || localId();
  const jget = (k, d) => { try { return JSON.parse(store.get(k)) ?? d; } catch { return d; } };
  const jset = (k, v) => store.set(k, JSON.stringify(v));
  const empty = () => ({ w: {}, m: {} });
  async function load(id) {
    const db = await conn();
    if (!db) return { ...empty(), ...jget("exmaMusik:" + id, {}) };
    const s = await db.doc("musik/" + id).get();
    return s.exists ? { ...empty(), ...s.data() } : empty();
  }
  async function ensure(db, id) { const r = db.doc("musik/" + id); const s = await r.get(); if (!s.exists) { try { await r.set(empty()); } catch {} } return r; }
  const localLoad = (id) => ({ ...empty(), ...jget("exmaMusik:" + id, {}) });
  async function isBlocked(k, ak) {
    const db = await conn();
    if (!db) { const b = jget("exmaMusikSperre", {}); return !!(b[k] || b[ak]); }
    const [x, y] = await Promise.all([db.doc("musikSperre/" + k).get(), db.doc("musikSperre/" + ak).get()]);
    return x.exists || y.exists;
  }
  const mine = (id) => jget("exmaMusikMine", {})[id] || [];
  function addMine(id, k) { const m = jget("exmaMusikMine", {}); m[id] = [...new Set([...(m[id] || []), k])]; jset("exmaMusikMine", m); }
  const pauseLeft = () => MUSIK_PAUSE - (Date.now() - (+store.get("exmaMusikPause") || 0));
  async function wish(ev, s) {
    const t = String(s.t || "").trim().slice(0, 100), a = String(s.a || "").trim().slice(0, 100), c = /^https:\/\//.test(s.c || "") ? s.c.slice(0, 300) : "";
    if (!t) return { r: "leer" };
    const { k, ak } = await keys(t, a);
    if (await isBlocked(k, ak)) return { r: "blocked" };
    const d = await load(ev.id), u = me();
    if (d.w[k] && d.w[k].st !== "weg") {
      if ((d.w[k].v || []).includes(u)) return { r: "schon", k };
      await vote(ev, k); return { r: "vote", k };
    }
    if (d.w[k] && d.w[k].st === "weg") return { r: "weg" };
    const wait = pauseLeft(); if (wait > 0) return { r: "pause", wait };
    const entry = { t, a, c, by: u, v: [u], st: "neu", ak };
    const db = await conn();
    if (db) {
      const r = await ensure(db, ev.id);
      try { await r.update(FP("w", k), { ...entry, at: FB.fv.serverTimestamp() }, "last", k); }
      catch (e) { return { r: e && e.code === "permission-denied" ? "blocked" : "err" }; }
    } else { const L = localLoad(ev.id); L.w[k] = { ...entry, at: Date.now() }; jset("exmaMusik:" + ev.id, L); }
    store.set("exmaMusikPause", String(Date.now())); addMine(ev.id, k);
    try { Badges.unlock("wunsch"); } catch {}
    return { r: "ok", k };
  }
  async function vote(ev, k) {
    const u = me(), db = await conn();
    if (db) { const r = await ensure(db, ev.id); await r.update(FP("w", k, "v"), FB.fv.arrayUnion(u), "last", k); }
    else { const L = localLoad(ev.id); const w = L.w[k]; if (w && !w.v.includes(u)) { w.v.push(u); jset("exmaMusik:" + ev.id, L); } }
  }
  async function mood(ev, m) {
    const u = me(), db = await conn();
    if (db) { const r = await ensure(db, ev.id); await r.update(FP("m", u), m); }
    else { const L = localLoad(ev.id); L.m[u] = m; jset("exmaMusik:" + ev.id, L); }
  }
  /* ---------- DJ / Team ---------- */
  async function setSt(ev, ks, st) {
    const db = await conn();
    if (db) { const pairs = ks.flatMap((k) => [FP("w", k, "st"), st]); await db.doc("musik/" + ev.id).update(...pairs); }
    else { const L = localLoad(ev.id); ks.forEach((k) => { if (L.w[k]) L.w[k].st = st; }); jset("exmaMusik:" + ev.id, L); }
  }
  async function block(ev, d, k, typ) {
    const w = d.w[k], h = typ === "artist" ? w.ak : k;
    const label = typ === "artist" ? (w.a || "Unbekannt") : `${w.t}${w.a ? " – " + w.a : ""}`;
    const db = await conn();
    if (db) {
      const b = db.batch();
      b.set(db.doc("musikSperre/" + h), { typ });
      b.set(db.doc("musikSperreInfo/" + h), { label, typ, at: FB.fv.serverTimestamp() });
      await b.commit();
    } else { const B = jget("exmaMusikSperre", {}); B[h] = { label, typ, at: Date.now() }; jset("exmaMusikSperre", B); }
    const hit = Object.keys(d.w).filter((x) => x === k || (typ === "artist" && d.w[x].ak === w.ak));
    await setSt(ev, hit, "weg");
  }
  async function blocks() {
    const db = await conn();
    if (!db) return Object.entries(jget("exmaMusikSperre", {})).map(([h, v]) => ({ h, ...v })).sort((a, b) => (b.at || 0) - (a.at || 0));
    const q = await db.collection("musikSperreInfo").get();
    return q.docs.map((x) => { const v = x.data(); return { h: x.id, label: v.label, typ: v.typ, at: v.at && v.at.toMillis ? v.at.toMillis() : +v.at || 0 }; }).sort((a, b) => b.at - a.at);
  }
  async function unblock(h) {
    const db = await conn();
    if (db) { const b = db.batch(); b.delete(db.doc("musikSperre/" + h)); b.delete(db.doc("musikSperreInfo/" + h)); await b.commit(); }
    else { const B = jget("exmaMusikSperre", {}); delete B[h]; jset("exmaMusikSperre", B); }
  }
  /* ---------- „Dein Song läuft!“ ---------- */
  function playedNew(ev, d) {
    const seen = jget("exmaMusikSeen", []), hits = mine(ev.id).filter((k) => d.w[k] && d.w[k].st === "gespielt" && !seen.includes(k));
    if (hits.length) { jset("exmaMusikSeen", [...seen, ...hits]); try { Badges.unlock("songlaeuft"); } catch {} }
    return hits.map((k) => d.w[k]);
  }
  const pending = (ev) => { const seen = jget("exmaMusikSeen", []); return mine(ev.id).some((k) => !seen.includes(k)); };
  /* ---------- Songsuche (iTunes, JSONP – ohne Schlüssel, ohne Konto) ---------- */
  let cbN = 0;
  function search(term) {
    return new Promise((res) => {
      const cb = "__exmaIt" + (++cbN), s = document.createElement("script"); let done = false;
      const fin = (v) => { if (done) return; done = true; window[cb] = () => {}; s.remove(); res(v); };
      window[cb] = (j) => fin(((j && j.results) || []).filter((r) => r.trackName).map((r) => ({ t: r.trackName, a: r.artistName || "", c: (r.artworkUrl100 || "").replace("100x100bb", "120x120bb") })));
      s.src = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=6&country=DE&callback=${cb}`;
      s.onerror = () => fin(null); setTimeout(() => fin(null), 5000);
      document.head.appendChild(s);
    });
  }
  return { night, lastNight, nextNight, load, wish, vote, mood, setSt, block, blocks, unblock, playedNew, pending, search, me, mine, pauseLeft, keys, norm };
})();

/* Sortierung: offene Wünsche nach Votes, dann zuerst gewünscht; Gespielte darunter */
function muSorted(d) {
  const all = Object.entries(d.w || {}).map(([k, w]) => ({ k, ...w, n: (w.v || []).length, t0: w.at && w.at.toMillis ? w.at.toMillis() : +w.at || 0 }));
  const open = all.filter((w) => w.st === "neu").sort((a, b) => b.n - a.n || a.t0 - b.t0);
  const done = all.filter((w) => w.st === "gespielt").sort((a, b) => b.t0 - a.t0);
  const weg = all.filter((w) => w.st === "weg");
  return { open, done, weg };
}
const muCover = (w) => `<span class="mu-cov">${w.c ? `<img src="${esc(w.c)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : NOTE_SVG}</span>`;
function muMoodsHTML(d, mineM, btn) {
  const vals = Object.values(d.m || {}), tot = vals.length;
  return MOODS.map(([id, l]) => { const n = vals.filter((x) => x === id).length, p = tot ? Math.round(100 * n / tot) : 0;
    return `<${btn ? `button type="button" data-mood="${id}" aria-pressed="${mineM === id}"` : "div"} class="mu-mood${mineM === id ? " on" : ""}"><span class="mu-mbar" style="width:${p}%"></span><b>${l}</b><i>${tot ? p + " %" : ""}</i></${btn ? "button" : "div"}>`; }).join("")
    + `<p class="mu-mtot">${tot ? `${tot} Stimme${tot === 1 ? "" : "n"}` : "Noch keine Stimmen"}</p>`;
}

/* ---------- Gäste-Seite ---------- */
let muTimer = null;
function renderMusikPage() {
  clearInterval(muTimer);
  const ev = Musik.night();
  if (!ev) {
    const nx = Musik.nextNight(), ln = Musik.lastNight();
    pageShell("musik-page", "Musikwünsche", `
      <div class="mu-card mu-closed"><span class="mu-closed-ico">${NOTE_SVG}</span><b>Wünschen geht am Clubabend</b>
        <span>${nx ? `${esc(nx.titel.join(" "))} · ${esc(nx.wd)} ${esc(nx.dm)} · ab ${hm(barWindow(nx)[0])} Uhr` : "Der nächste Abend wird bald angekündigt."}</span>
        <small>Dann kannst du hier Songs suchen, wünschen und mit 🔥 die Wünsche der anderen nach oben voten.</small></div>
      ${ln ? `<section class="mu-card"><h3>Top-Wünsche vom letzten Abend</h3><div class="mu-list" id="muTop">${skelRows(2)}</div></section>` : ""}`);
    if (ln) Musik.load(ln.id).then((d) => { const el = $("muTop"); if (!el) return; const { open, done } = muSorted(d); const top = [...open, ...done].sort((a, b) => b.n - a.n).slice(0, 5);
      el.innerHTML = top.length ? top.map((w, i) => `<div class="mu-row"><span class="mu-rank">${i + 1}</span>${muCover(w)}<span class="mu-tx"><b>${esc(w.t)}</b><small>${esc(w.a)}</small></span><span class="mu-n">🔥 ${w.n}</span></div>`).join("") : `<p class="mu-empty">Beim letzten Abend gab es keine Wünsche.</p>`; }).catch(() => {});
    return;
  }
  pageShell("musik-page", "Musikwünsche", `
    <div class="mu-head" style="${themeStyle(ev.th)}"><span class="mu-live"><i></i>Live</span><b>${esc(ev.titel.join(" "))}</b><small>Wünschen bis ${hm(barWindow(ev)[1])} Uhr</small></div>
    <div class="mu-played" id="muPlayed" hidden></div>
    <section class="mu-card mu-form">
      <label for="muQ" class="mu-lbl">Song wünschen</label>
      <div class="mu-search"><input id="muQ" type="search" placeholder="Titel oder Interpret suchen" autocomplete="off" maxlength="80" enterkeyhint="search"><div class="mu-sug" id="muSug" role="listbox" aria-label="Vorschläge"></div></div>
      <div class="mu-pick" id="muPick" hidden></div>
      <div class="mu-freebox" id="muFree" hidden><input id="muT" placeholder="Titel" maxlength="100"><input id="muA" placeholder="Interpret" maxlength="100"></div>
      <button class="mu-freebtn" id="muFreeBtn" type="button">Nicht gefunden? Selbst eintragen</button>
      <button class="mu-send" id="muSend" type="button" disabled>Wünschen</button>
      <p class="mu-msg" id="muMsg" role="status" aria-live="polite"></p>
    </section>
    <section class="mu-card"><h3>Was soll mehr laufen?</h3><div class="mu-moods" id="muMoods"></div></section>
    <section class="mu-card"><h3>Wunschliste <small id="muCount"></small></h3><p class="mu-hint">Mit 🔥 unterstützt du einen Wunsch – der DJ sieht, was am meisten gewünscht wird.</p><div class="mu-list" id="muList"><p class="mu-empty">Lädt …</p></div></section>`);
  let data = { w: {}, m: {} }, pick = null, free = false;
  const msg = (t, bad) => { const m = $("muMsg"); if (m) { m.textContent = t; m.classList.toggle("bad", !!bad); } };
  const u = () => Musik.me();
  function paint() {
    const list = $("muList"); if (!list) return;
    const { open, done } = muSorted(data), mineKs = Musik.mine(ev.id);
    $("muCount").textContent = open.length ? `${open.length} offen` : "";
    const row = (w, played) => `<div class="mu-row${mineKs.includes(w.k) ? " mine" : ""}${played ? " played" : ""}">${muCover(w)}<span class="mu-tx"><b>${esc(w.t)}</b><small>${esc(w.a)}${mineKs.includes(w.k) ? `<em>Dein Wunsch</em>` : ""}</small></span>${played ? `<span class="mu-done">Gespielt ✓</span>` : `<button type="button" class="mu-vote${(w.v || []).includes(u()) ? " on" : ""}" data-k="${w.k}" aria-pressed="${(w.v || []).includes(u())}" aria-label="${esc(w.t)} unterstützen, ${w.n} Stimmen">🔥<i>${w.n}</i></button>`}</div>`;
    list.innerHTML = open.length || done.length ? open.map((w) => row(w, false)).join("") + (done.length ? `<p class="mu-sub">Schon gespielt</p>` + done.map((w) => row(w, true)).join("") : "") : `<p class="mu-empty">Noch keine Wünsche – mach den Anfang!</p>`;
    list.querySelectorAll(".mu-vote").forEach((b) => b.addEventListener("click", async () => {
      if (b.classList.contains("on")) return;
      const w = data.w[b.dataset.k]; if (!w) return; w.v = [...(w.v || []), u()]; paint();
      try { await Musik.vote(ev, b.dataset.k); } catch { msg("Hat nicht geklappt – versuch es gleich nochmal.", true); }
    }));
    const mm = data.m && data.m[u()];
    $("muMoods").innerHTML = muMoodsHTML(data, mm, true);
    $("muMoods").querySelectorAll("[data-mood]").forEach((b) => b.addEventListener("click", async () => { data.m = { ...(data.m || {}), [u()]: b.dataset.mood }; paint(); try { await Musik.mood(ev, b.dataset.mood); } catch {} }));
    try { Badges.musik(data, u(), mineKs); } catch {}
    const pl = Musik.playedNew(ev, data), box = $("muPlayed");
    if (pl.length && box) { box.hidden = false; box.innerHTML = `<span>🎶</span><span><b>Dein Song läuft!</b><small>${pl.map((w) => esc(w.t)).join(", ")}</small></span>`; }
  }
  async function refresh() { try { data = await Musik.load(ev.id); paint(); } catch {} }
  refresh();
  muTimer = setInterval(() => { if (location.hash !== "#musik") { clearInterval(muTimer); return; } if (!document.hidden) refresh(); }, 300000);   /* alle 5 Minuten */
  /* Suche */
  const q = $("muQ"), sug = $("muSug"), send = $("muSend"); let tq = null, lastQ = "";
  const showPick = () => { const p = $("muPick"); p.hidden = !pick; if (pick) p.innerHTML = `${muCover(pick)}<span class="mu-tx"><b>${esc(pick.t)}</b><small>${esc(pick.a)}</small></span><button type="button" class="mu-x" aria-label="Auswahl entfernen">×</button>`;
    if (pick) p.querySelector(".mu-x").addEventListener("click", () => { pick = null; showPick(); upd(); q.focus(); }); };
  const upd = () => { send.disabled = !(pick || (free && $("muT").value.trim())); };
  q.addEventListener("input", () => {
    clearTimeout(tq); const v = q.value.trim(); if (v.length < 2) { sug.innerHTML = ""; return; }
    tq = setTimeout(async () => {
      lastQ = v; sug.innerHTML = `<p class="mu-sload">Suche …</p>`;
      const r = await Musik.search(v); if (lastQ !== v || !$("muSug")) return;
      if (r === null) { sug.innerHTML = `<p class="mu-sload">Suche gerade nicht erreichbar – trag den Song unten selbst ein.</p>`; return; }
      sug.innerHTML = r.length ? r.map((x, i) => `<button type="button" class="mu-srow" role="option" data-i="${i}">${muCover(x)}<span class="mu-tx"><b>${esc(x.t)}</b><small>${esc(x.a)}</small></span></button>`).join("") : `<p class="mu-sload">Nichts gefunden – trag den Song unten selbst ein.</p>`;
      sug.querySelectorAll(".mu-srow").forEach((b) => b.addEventListener("click", () => { pick = r[+b.dataset.i]; sug.innerHTML = ""; q.value = ""; free = false; $("muFree").hidden = true; showPick(); upd(); send.focus(); }));
    }, 350);
  });
  $("muFreeBtn").addEventListener("click", () => { free = true; pick = null; showPick(); $("muFree").hidden = false; $("muFreeBtn").hidden = true; sug.innerHTML = ""; if (q.value.trim()) $("muT").value = q.value.trim(); $("muT").focus(); upd(); });
  ["muT", "muA"].forEach((id) => $(id).addEventListener("input", upd));
  send.addEventListener("click", async () => {
    const s = pick || { t: $("muT").value, a: $("muA").value, c: "" };
    send.disabled = true; msg("");
    let r; try { r = await Musik.wish(ev, s); } catch { r = { r: "err" }; }
    const T = {
      ok: ["Dein Wunsch ist beim DJ! 🎶 Teil ihn mit deinen Leuten, damit er hochgevotet wird."],
      vote: ["Den Song hat schon jemand gewünscht – deine Stimme zählt jetzt mit 🔥"],
      schon: ["Den Song hast du schon unterstützt."],
      pause: [`Nächster eigener Wunsch in ${Math.ceil((r.wait || 0) / 60000)} Min. Bis dahin kannst du andere Songs mit 🔥 nach oben voten.`, true],
      blocked: ["Dieser Song kann hier nicht gewünscht werden.", true],
      weg: ["Der Song passt heute leider nicht – such dir einen anderen aus.", true],
      leer: ["Trag zuerst einen Titel ein.", true],
      err: ["Hat nicht geklappt – versuch es gleich nochmal.", true]
    }[r.r] || ["Hat nicht geklappt.", true];
    msg(...T);
    if (r.r === "ok" || r.r === "vote" || r.r === "schon") { pick = null; showPick(); $("muT").value = ""; $("muA").value = ""; $("muFree").hidden = true; $("muFreeBtn").hidden = false; free = false; refresh(); }
    upd();
  });
}

/* „Dein Song läuft!“ auch außerhalb der Seite melden (nur wenn man selbst etwas gewünscht hat) */
setInterval(async () => {
  const ev = Musik.night(); if (!ev || document.hidden || location.hash === "#musik" || !Musik.pending(ev)) return;
  try { const pl = Musik.playedNew(ev, await Musik.load(ev.id)); if (pl.length) muToast(`🎶 Dein Song läuft: ${pl.map((w) => w.t).join(", ")}`); } catch {}
}, 300000);   /* alle 5 Minuten */
function muToast(t) {
  let el = $("muToast"); if (!el) { el = document.createElement("a"); el.id = "muToast"; el.className = "mu-toast"; el.href = "#musik"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = t; el.classList.add("show"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 9000);
}

/* ---------- DJ-Pult (nur Team) ---------- */
let djTimer = null;
function renderDjPage() {
  clearInterval(djTimer);
  const ph = clubPhase(), ev = Musik.night() || (ph && ph.ev) || Musik.nextNight();
  pageShell("dj-page", "DJ-Pult", `<div id="djBody"></div>`);
  const body = $("djBody");
  if (!teamAuthed) { body.innerHTML = `<div class="tn-card tn-empty"><b>Nur für das Team.</b><span>Bitte zuerst im Team-Bereich mit der PIN anmelden, dann hierher zurück.</span><a class="tn-btn" href="#team">Zum Team-Login</a></div>`; return; }
  if (!ev) { body.innerHTML = `<div class="mu-card mu-closed"><b>Kein Clubabend eingetragen.</b></div>`; return; }
  const live = Musik.night() === ev;
  body.innerHTML = `
    <div class="mu-head" style="${themeStyle(ev.th)}">${live ? `<span class="mu-live"><i></i>Live</span>` : `<span class="mu-live off">Noch zu</span>`}<b>${esc(ev.titel.join(" "))}</b><small>${live ? `Gäste können bis ${hm(barWindow(ev)[1])} Uhr wünschen` : `Wünsche öffnen ${esc(ev.wd)} ${esc(ev.dm)} um ${hm(barWindow(ev)[0])} Uhr`}</small><small id="djAge">–</small></div>
    <section class="mu-card"><h3>Stimmung im Raum</h3><div class="mu-moods" id="djMoods"></div></section>
    <section class="mu-card"><h3>Wünsche <small>nach Votes</small></h3><div class="dj-list" id="djList">${skelRows(2)}</div></section>
    <section class="mu-card"><h3>Gespielt &amp; aussortiert</h3><div class="dj-list" id="djDone"></div></section>
    <section class="mu-card"><h3>Dauerhaft gesperrt</h3><p class="mu-hint">Gesperrte Songs oder Interpreten können nie wieder gewünscht werden – an keinem Abend.</p><div class="dj-list" id="djBlocks"><p class="mu-empty">Lädt …</p></div></section>`;
  let data = { w: {}, m: {} }, at = 0, asking = null;
  const ago = () => { const a = $("djAge"); if (a) a.textContent = at ? `aktualisiert vor ${Math.round((Date.now() - at) / 1000)} s` : "–"; };
  function paint() {
    if (!$("djList")) return;
    const { open, done, weg } = muSorted(data);
    $("djMoods").innerHTML = muMoodsHTML(data, null, false);
    $("djList").innerHTML = open.length ? open.map((w) => `<div class="dj-row" data-k="${w.k}">${muCover(w)}<span class="mu-tx"><b>${esc(w.t)}</b><small>${esc(w.a) || "–"}</small></span><span class="dj-n">🔥 ${w.n}</span>
        ${asking === w.k ? `<div class="dj-ask"><b>Dauerhaft sperren:</b><button type="button" data-blk="song">Nur diesen Song</button>${w.a ? `<button type="button" data-blk="artist">Alles von ${esc(w.a)}</button>` : ""}<button type="button" data-blk="no" class="ghost">Abbrechen</button></div>`
        : `<div class="dj-acts"><button type="button" data-st="gespielt" class="ok">✓ Gespielt</button><button type="button" data-st="weg">✕ Passt nicht</button><button type="button" data-ask class="bad">⛔ Sperren</button></div>`}</div>`).join("")
      : `<p class="mu-empty">${live ? "Noch keine offenen Wünsche." : "Die Wunschliste öffnet mit dem Clubabend."}</p>`;
    const back = [...done, ...weg];
    $("djDone").innerHTML = back.length ? back.map((w) => `<div class="dj-row small" data-k="${w.k}">${muCover(w)}<span class="mu-tx"><b>${esc(w.t)}</b><small>${w.st === "gespielt" ? "Gespielt" : "Aussortiert"} · 🔥 ${w.n}</small></span><button type="button" data-st="neu" class="ghost">Zurückholen</button></div>`).join("") : `<p class="mu-empty">Noch nichts.</p>`;
    body.querySelectorAll(".dj-row [data-st]").forEach((b) => b.addEventListener("click", async () => {
      const k = b.closest(".dj-row").dataset.k; data.w[k].st = b.dataset.st; asking = null; paint();
      try { await Musik.setSt(ev, [k], b.dataset.st); } catch { alertBad(); } refresh();
    }));
    body.querySelectorAll(".dj-row [data-ask]").forEach((b) => b.addEventListener("click", () => { asking = b.closest(".dj-row").dataset.k; paint(); }));
    body.querySelectorAll(".dj-row [data-blk]").forEach((b) => b.addEventListener("click", async () => {
      const k = b.closest(".dj-row").dataset.k, typ = b.dataset.blk; asking = null;
      if (typ === "no") { paint(); return; }
      b.disabled = true;
      try { await Musik.block(ev, data, k, typ); } catch { alertBad(); }
      refresh(); paintBlocks();
    }));
  }
  const alertBad = () => { const h = $("djAge"); if (h) h.textContent = "Speichern fehlgeschlagen – Verbindung prüfen"; };
  async function paintBlocks() {
    const el = $("djBlocks"); if (!el) return;
    let bl = []; try { bl = await Musik.blocks(); } catch { el.innerHTML = `<p class="mu-empty">Konnte die Sperrliste nicht laden.</p>`; return; }
    el.innerHTML = bl.length ? bl.map((b) => `<div class="dj-row small"><span class="dj-typ">${b.typ === "artist" ? "Interpret" : "Song"}</span><span class="mu-tx"><b>${esc(b.label)}</b></span><button type="button" class="ghost" data-unb="${b.h}">Entsperren</button></div>`).join("") : `<p class="mu-empty">Nichts gesperrt.</p>`;
    el.querySelectorAll("[data-unb]").forEach((b) => b.addEventListener("click", async () => { b.disabled = true; try { await Musik.unblock(b.dataset.unb); } catch {} paintBlocks(); }));
  }
  async function refresh() { try { data = await Musik.load(ev.id); at = Date.now(); if (!asking) paint(); ago(); } catch { alertBad(); } }
  refresh(); paintBlocks();
  djTimer = setInterval(() => { if (location.hash !== "#dj") { clearInterval(djTimer); return; } ago(); if (!document.hidden && Date.now() - at > 6000) refresh(); }, 1000);
}

/* ================= Pause zwischen Volltanken und Neujahr: Infotafel mit Sneak Peek =================
   klein: unter dem Adventskalender, solange Volltanken noch kommt
   groß:  ab Ende Volltanken bis zur Neujahrsparty – bis Heiligabend unter dem Adventskalender, danach oben */
const PAUSE = {
  ab: new Date("2026-12-10T03:00:00+01:00"),
  bis: new Date("2027-01-06T12:00:00+01:00"),
  peek: [
    { k: "neujahr", wann: "Mi 6. Januar", was: "Neujahrsparty", info: "Wir starten ins neue Jahr – mit Limoncello" },
    { k: "casino", wann: "ab 4. Januar", was: "ExMa Royale", info: "Unser Casino in der App – 5 Tische, Abzeichen als Chips" },
  ],
};
const pauseArt = {
  neujahr: `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#1f2a44" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M22 58 h20 M32 58 V40" fill="none"/><path d="M20 12 h24 l-3 20 q-1 8 -9 8 q-8 0 -9 -8z" fill="#fff1a8"/>
    <path d="M21.4 22 h21.2 l-1.6 10 q-1 6 -9 6 q-8 0 -9 -6z" fill="#f6d33c"/></g>
    <g fill="#ffd166"><circle cx="50" cy="12" r="2.4"/><circle cx="12" cy="18" r="2"/><circle cx="54" cy="28" r="1.6"/></g>
    <path d="M48 6 l1.2 2.6 2.8.4 -2 2 .5 2.8 -2.5 -1.4 -2.5 1.4 .5 -2.8 -2 -2 2.8-.4z" fill="#fff"/></svg>`,
  casino: `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#1f2a44" stroke-width="2" stroke-linejoin="round">
    <ellipse cx="32" cy="46" rx="20" ry="7" fill="#7A0C2E"/><path d="M12 40 v6 a20 7 0 0 0 40 0 v-6" fill="#5a0822"/><ellipse cx="32" cy="40" rx="20" ry="7" fill="#B00020"/>
    <path d="M12 32 v6 a20 7 0 0 0 40 0 v-6" fill="#8a6d22"/><ellipse cx="32" cy="32" rx="20" ry="7" fill="#C8A951"/>
    <ellipse cx="32" cy="32" rx="9" ry="3" fill="#EFE3C1"/></g>
    <g stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M14 32 h4 M46 32 h4 M30 25.4 h4 M30 38.6 h4"/></g>
    <g transform="translate(44 12) rotate(14)"><rect x="-8" y="-8" width="16" height="16" rx="3.6" fill="#EFE3C1" stroke="#1f2a44" stroke-width="2"/>
    <circle cx="-3.4" cy="-3.4" r="1.7" fill="#B00020"/><circle cx="3.4" cy="3.4" r="1.7" fill="#B00020"/><circle r="1.7" fill="#B00020"/></g></svg>`,
};
function pauseZeit(t) { return t < PAUSE.bis; }
const pauseIco = {
  buch: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7"/></svg>`,
  baum: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3 5h-2l4 6h-2.5l4 6H5.5l4-6H7l4-6H9z"/><path d="M12 19v3"/></svg>`,
  start: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="2.5"/></svg>`,
};
function pauseKlein(t) {
  if (!(t < PAUSE.ab)) return "";
  return `<div class="pz-klein" role="note">
    <div class="pz-k-top"><b>Danach: Pause bis Januar</b><small>Sneak Peek</small></div>
    <div class="pz-k-r">${PAUSE.peek.map((x) => `<span class="pz-k-p"><i>${pauseArt[x.k]}</i><span><b>${esc(x.was)}</b><small>${esc(x.wann)}</small></span></span>`).join("")}</div>
  </div>`;
}
function pauseGross(t) {
  if (!(t >= PAUSE.ab && t < PAUSE.bis)) return "";
  const vorWeih = t < new Date("2026-12-25T00:00:00+01:00");
  const tage = Math.max(0, Math.ceil((new Date("2027-01-06T00:00:00+01:00") - t) / 864e5));
  return `<section class="pz-tafel" aria-label="Pause bis Januar">
    <div class="pz-kopf"><div><small>Club macht Pause</small><b>Wir sehen uns<br><em>im Januar</em></b></div>
      <div class="pz-cd" aria-label="noch ${tage} Tage"><b>${tage}</b><span>${tage === 1 ? "Tag" : "Tage"}</span></div></div>
    <ol class="pz-weg">
      <li class="${vorWeih ? "jetzt" : "vorbei"}"><i>${pauseIco.buch}</i><b>Prüfungen</b><small>Viel Erfolg!</small></li>
      <li class="${vorWeih ? "" : "jetzt"}"><i>${pauseIco.baum}</i><b>Weihnachten</b><small>Erholt euch gut</small></li>
      <li><i>${pauseIco.start}</i><b>Neustart</b><small>Mi 6. Januar</small></li>
    </ol>
    <div class="pz-peek"><span class="pz-peek-l">Sneak Peek</span>
      <div class="pz-peek-g">${PAUSE.peek.map((x) => `<div class="pz-p pz-${x.k}"><i>${pauseArt[x.k]}</i><small>${esc(x.wann)}</small><b>${esc(x.was)}</b><em>${esc(x.info)}</em></div>`).join("")}</div>
    </div>
  </section>`;
}

/* ================= Fotowand: alle vergangenen Clubabende als Polaroids ================= */
/* Titel im Stil der Abend-Kacheln (Neon, Verlauf, Kontur, Schreibschrift), verkleinert fürs Polaroid */
/* Hintergrund wie auf den Abend-Kacheln: die gezeichnete Szene des Mottos */
const fwScene = (e) => `<span class="fw-scene" data-scene="${e.id}">${'<svg viewBox="0 120 400 440" preserveAspectRatio="xMidYMid slice"></svg>'.repeat(DEPTHS.length)}</span>`;
let fwSceneUid = 0;
/* Polaroid-Hintergründe erst einbauen, wenn das Handy nach dem Start Luft hat (nicht im Startmoment) */
const idle = (f) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 300));
function fwScenes(root = document) { idle(() => fwScenesNow(root)); }
function fwScenesNow(root) {
  root.querySelectorAll(".fw-scene:not([data-done])").forEach((el) => {
    el.dataset.done = "1"; const ev = EVENTS.find((e) => e.id === el.dataset.scene); if (!ev) return;
    const layers = (SCENES[ev.thema] || sceneXmas)(), u = fwSceneUid++;
    const vb = SCENE_VB[ev.thema] && SCENE_VB[ev.thema].fw;
    el.querySelectorAll("svg").forEach((svg, k) => { if (vb) svg.setAttribute("viewBox", vb); svg.innerHTML = layers[k] ? prefixIds(layers[k], `fw${u}l${k}_`) : ""; if (svg.pauseAnimations) svg.pauseAnimations(); });
  });
}
const fwMini = (e) => `<span class="fw-mini t-${e.thema}"><span class="tile-title">${titleHTML(e)}</span>${e.untertitel ? `<span class="tile-sub">${subHTML(e)}</span>` : ""}</span>`;
const PIN_COLORS = ["#ff4d6d", "#ffd23f", "#4dd6ff", "#7cf29a", "#c38bff"];
function fotowandTile() {
  const past = EVENTS.filter((e) => isPast(e)).reverse();
  /* vorne (fw-p2) liegt der neueste Abend */
  /* Polaroids: erst vergangene Abende (neuester vorne), freie Plätze mit den kommenden Mottos auffüllen */
  const shown = [...past, ...EVENTS.filter((e) => !isPast(e))].slice(0, 3);
  const pol = [0, 1, 2].map((k) => { const e = shown[[1, 2, 0][k]];
    return `<span class="fw-pol fw-p${k}" ${e ? `style="${themeStyle(e.th)}"${isPast(e) ? ` data-cover="${e.id}"` : ""}` : ""}><span class="fw-pic">${e ? fwScene(e) + fwMini(e) : ICON_CAM}</span><i class="fw-tape"></i></span>`; }).join("");
  const neu = past[0] && Date.now() - past[0].endDate < 7 * 864e5;
  return `<a class="tile-btn hm-fotowand" href="#fotowand" aria-label="Fotowand – Fotos aller Clubabende">
    <span class="fw-art" aria-hidden="true"><span class="fw-flash"></span>${pol}<i class="fw-sp sp1">✦</i><i class="fw-sp sp2">✦</i><i class="fw-sp sp3">✦</i></span>
    ${neu ? `<span class="soon-tag fw-new">Neue Fotos</span>` : ""}
    <span class="fw-txt"><b>Fotowand</b><small><span class="fw-nw">${past.length ? `Fotos von ${past.length} Clubabend${past.length === 1 ? "" : "en"}` : "Fotos aller Clubabende"}&nbsp;${ICON_ARROW}</span></small></span></a>`;
}
/* Mini-Titel so skalieren, dass sie ganz ins Polaroid passen */
function fitMinis(root = document) {
  root.querySelectorAll(".fw-mini").forEach((m) => {
    const pic = m.parentElement, W = pic.clientWidth, H = pic.clientHeight, w = m.offsetWidth, h = m.offsetHeight;
    if (!W || !H || !w || !h) return;
    m.style.setProperty("--s", Math.min(.86 * W / w, .5 * H / h).toFixed(3));
  });
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitMinis());
/* Titelbild: das erste Foto des Abends (nur mit Drive-Schlüssel) */
function fwCovers(root = document) {
  fwScenes(root); fitMinis(root);
  root.querySelectorAll("[data-cover]:not([data-done])").forEach(async (el) => {
    el.dataset.done = "1"; const ev = EVENTS.find((e) => e.id === el.dataset.cover); if (!Fotos.enabled(ev)) return;
    try { const fs = await Fotos.list(ev); const pic = el.querySelector(".fw-pic"); if (fs.length && pic) { pic.innerHTML = Fotos.img(fs[0], 400); el.classList.add("has-pic"); }
      const n = el.querySelector("[data-n]"); if (n) n.textContent = fs.length ? `${fs.length} Fotos` : "Fotos folgen"; } catch {}
  });
}
function renderFotowand() {
  const past = EVENTS.filter((e) => isPast(e)).reverse();
  pageShell("fotowand-page", "Fotowand", past.length ? `
    <p class="fw-lead">Tipp auf einen Abend und schau dir die Fotos an.</p>
    <div class="fw-grid">${past.map((e, k) => `
      <a class="fw-card" href="#fotos-${e.id}" data-cover="${e.id}" style="${themeStyle(e.th)};--rot:${[-2.5, 2, -1.5, 2.5, -2, 1.5][k % 6]}deg;--pin:${PIN_COLORS[k % PIN_COLORS.length]}">
        <i class="fw-pin" aria-hidden="true"></i>
        <span class="fw-pic"><span class="fw-ph">${fwScene(e)}${fwMini(e)}</span></span>
        <span class="fw-cap"><b>${esc(e.titel.join(" "))}</b><small>${esc(e.wd)} ${esc(e.dm)} · <span data-n>${e.fotos ? "Fotos" : "Fotos folgen"}</span></small></span>
      </a>`).join("")}</div>`
    : `<div class="hm-empty">${ICON_CAM}<span>Nach der ersten Party hängen hier die Fotos.</span></div>`);
  fwCovers($("detail"));
}

/* ================= Fotogalerie (Google-Drive-Ordner je Abend) =================
   Der Ordner muss auf „Jeder mit dem Link – Betrachter“ stehen. Die App liest die Liste über die
   Drive-API (DRIVE_KEY) und lädt die Bilder als Vorschaubilder direkt von Google. */
const Fotos = (() => {
  const fid = (url) => (String(url || "").match(/folders\/([\w-]{10,})/) || [])[1] || null;
  const enabled = (ev) => !!(DRIVE_KEY && ev && fid(ev.fotos));
  const mem = new Map(), TTL = 5 * 60000;
  async function folder(id, depth) {
    const out = []; let page = "";
    do {
      const q = encodeURIComponent(`'${id}' in parents and trashed=false`);
      const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType,createdTime,imageMediaMetadata(width,height,time))&pageSize=1000&key=${encodeURIComponent(DRIVE_KEY)}${page ? "&pageToken=" + encodeURIComponent(page) : ""}`);
      if (!r.ok) throw new Error("drive " + r.status);
      const j = await r.json();
      for (const f of j.files || []) {
        if (f.mimeType === "application/vnd.google-apps.folder") { if (depth < 2) out.push(...await folder(f.id, depth + 1)); }
        else if (/^image\//.test(f.mimeType)) out.push(f);
      }
      page = j.nextPageToken || "";
    } while (page);
    return out;
  }
  /* Aufnahmezeit aus den Bilddaten (EXIF), sonst Hochladezeit */
  const when = (f) => { const t = f.imageMediaMetadata && f.imageMediaMetadata.time; return t ? t.replace(/^(\d{4}):(\d\d):(\d\d)/, "$1-$2-$3") : f.createdTime || ""; };
  async function list(ev) {
    const id = fid(ev.fotos), key = "exmaFotos:" + id;
    const m = mem.get(id); if (m && Date.now() - m.at < TTL) return m.files;
    try { const c = JSON.parse(sessionStorage.getItem(key) || "null"); if (c && Date.now() - c.at < TTL) { mem.set(id, c); return c.files; } } catch {}
    const files = (await folder(id, 0)).map((f) => ({ id: f.id, name: f.name, w: (f.imageMediaMetadata || {}).width || 0, h: (f.imageMediaMetadata || {}).height || 0, t: when(f) }))
      .sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.name.localeCompare(b.name, "de", { numeric: true })));
    const c = { at: Date.now(), files }; mem.set(id, c);
    try { sessionStorage.setItem(key, JSON.stringify(c)); } catch {}
    return files;
  }
  const src = (id, w) => `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`;
  const alt = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
  /* Vorschaubild mit Ersatzadresse, falls Google die erste ablehnt */
  const img = (f, w, cls = "") => `<img class="${cls}" src="${src(f.id, w)}" data-alt="${alt(f.id, w)}" alt="" loading="lazy" decoding="async" onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.dataset.alt=''}else{this.classList.add('bad')}">`;
  /* Vorschau-Streifen auf der Abend-Seite */
  function strips() {
    document.querySelectorAll("[data-fgstrip]:not([data-done])").forEach(async (a) => {
      a.dataset.done = "1"; const ev = EVENTS.find((e) => e.id === a.dataset.fgstrip); if (!ev) return;
      const box = a.querySelector(".fg-strip-pics");
      try {
        const fs = await list(ev);
        if (!fs.length) { a.querySelector(".fg-strip-txt").innerHTML = `${ICON_CAM}Die Fotos folgen bald.`; a.classList.add("empty"); return; }
        const show = fs.slice(0, 4);
        box.innerHTML = show.map((f, k) => `<span>${img(f, 240)}${k === 3 && fs.length > 4 ? `<b>+${fs.length - 3}</b>` : ""}</span>`).join("");
        a.querySelector(".fg-strip-txt").innerHTML = `${ICON_CAM}${fs.length} Fotos vom Abend ${ICON_ARROW}`;
      } catch { a.classList.add("empty"); }
    });
  }
  /* ---------- Vollbild ---------- */
  let box = null, files = [], cur = 0, evNow = null;
  function open(list, i, ev) {
    files = list; cur = i; evNow = ev;
    if (!box) {
      box = document.createElement("div"); box.id = "fgBox"; box.className = "fg-box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Foto");
      box.innerHTML = `
        <div class="fg-top"><span class="fg-n" id="fgN"></span><button type="button" class="fg-x" data-fgx aria-label="Schließen">×</button></div>
        <div class="fg-stage" id="fgStage"><img class="fg-lo" id="fgLo" alt=""><img class="fg-hi" id="fgHi" alt=""></div>
        <button type="button" class="fg-nav prev" data-fgp aria-label="Vorheriges Foto">‹</button>
        <button type="button" class="fg-nav next" data-fgn aria-label="Nächstes Foto">›</button>
        <div class="fg-bar"><button type="button" data-fgshare>Teilen</button><a id="fgOrig" target="_blank" rel="noopener">Original</a><a id="fgDel" class="fg-del">Entfernen lassen</a></div>`;
      document.body.appendChild(box);
      box.querySelector("[data-fgx]").addEventListener("click", close);
      box.querySelector("[data-fgp]").addEventListener("click", () => go(-1));
      box.querySelector("[data-fgn]").addEventListener("click", () => go(1));
      box.querySelector("[data-fgshare]").addEventListener("click", shareCur);
      const st = box.querySelector("#fgStage"); let x0 = null, y0 = 0;
      st.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      st.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close(); });
      st.addEventListener("click", (e) => { if (e.target === st) close(); });
      document.addEventListener("keydown", (e) => { if (!box.classList.contains("show")) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); });
      window.addEventListener("hashchange", close);
    }
    document.body.classList.add("fg-open"); box.classList.add("show"); paint();
    setTimeout(() => box.querySelector("[data-fgx]").focus({ preventScroll: true }), 50);
  }
  function close() { if (!box || !box.classList.contains("show")) return; box.classList.remove("show"); document.body.classList.remove("fg-open"); }
  function go(d) { const n = cur + d; if (n < 0 || n >= files.length) return; cur = n; paint(); }
  function paint() {
    const f = files[cur], lo = $("fgLo"), hi = $("fgHi");
    $("fgN").textContent = `${cur + 1} / ${files.length}`;
    box.querySelector("[data-fgp]").disabled = cur === 0; box.querySelector("[data-fgn]").disabled = cur === files.length - 1;
    lo.src = src(f.id, 480); lo.onerror = () => { lo.onerror = null; lo.src = alt(f.id, 480); };
    hi.classList.remove("ok"); hi.onload = () => { if (files[cur] === f) hi.classList.add("ok"); };
    hi.onerror = () => { hi.onerror = null; hi.src = alt(f.id, 1600); };
    const want = src(f.id, 1600);
    if (hi.src === want && hi.complete && hi.naturalWidth) hi.classList.add("ok"); else hi.src = want;
    $("fgOrig").href = `https://drive.google.com/file/d/${f.id}/view`;
    $("fgDel").href = `mailto:${CLUB.email}?subject=${encodeURIComponent("Foto entfernen: " + f.name)}&body=${encodeURIComponent(`Hallo, bitte entfernt dieses Foto vom Abend „${evNow.titel.join(" ")}“:\n${f.name}\nhttps://drive.google.com/file/d/${f.id}/view\n\nDanke!`)}`;
    for (const k of [cur - 1, cur + 1]) if (files[k]) { const im = new Image(); im.src = src(files[k].id, 1600); }
  }
  function shareCur() {
    const f = files[cur], url = location.origin + location.pathname + "#fotos-" + evNow.id;
    const t = `Fotos vom Abend „${evNow.titel.join(" ")}“ in der ExMa-App`;
    if (navigator.share) navigator.share({ title: t, text: t, url }).then(() => window.__advAufgabe && window.__advAufgabe("foto")).catch(() => {});
    else { window.open(`https://wa.me/?text=${encodeURIComponent(t + " " + url)}`, "_blank", "noopener"); window.__advAufgabe && window.__advAufgabe("foto"); }
  }
  return { fid, enabled, list, img, strips, open, close };
})();

function renderFotoPage(ev) {
  const folderUrl = ev.fotos;
  pageShell("foto-page", "Fotos", `
    <div class="fg-head" style="${themeStyle(ev.th)}"><b>${esc(ev.titel.join(" "))}</b><span>${esc(ev.wd)} ${esc(ev.dm)}</span></div>
    <p class="fg-count" id="fgCount">Lädt …</p>
    <div class="fg-grid" id="fgGrid">${Array.from({ length: 9 }, () => `<span class="fg-sk"></span>`).join("")}</div>
    <div class="fg-foot">
      <a class="ph-btn" href="${esc(folderUrl)}" target="_blank" rel="noopener">Ordner in Google Drive öffnen ${ICON_EXT}</a>
      <p>Du bist auf einem Foto und willst es nicht online sehen? Tippe im Vollbild auf „Entfernen lassen“ oder schreib uns an <a href="mailto:${esc(CLUB.email)}">${esc(CLUB.email)}</a>. Wir löschen es sofort.</p>
    </div>`);
  const grid = $("fgGrid"), cnt = $("fgCount");
  if (!Fotos.enabled(ev)) { cnt.textContent = ev.fotos ? "Die Fotos findest du in unserem Google-Drive-Ordner." : "Die Fotos folgen bald."; grid.innerHTML = ""; if (!ev.fotos) document.querySelector(".fg-foot .ph-btn").remove(); return; }
  Fotos.list(ev).then((fs) => {
    if (!grid.isConnected) return;
    if (!fs.length) { cnt.textContent = "Noch keine Fotos – schau später nochmal vorbei."; grid.innerHTML = ""; return; }
    cnt.textContent = `${fs.length} Foto${fs.length === 1 ? "" : "s"}`;
    grid.innerHTML = fs.map((f, i) => `<button type="button" class="fg-t" data-i="${i}" aria-label="Foto ${i + 1} öffnen">${Fotos.img(f, 400)}</button>`).join("");
    grid.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => Fotos.open(fs, +b.dataset.i, ev)));
  }).catch(() => {
    if (!grid.isConnected) return;
    cnt.textContent = "Die Fotos konnten gerade nicht geladen werden. Über den Knopf unten kommst du direkt zum Ordner.";
    grid.innerHTML = "";
  });
}

function renderBadgePage() {
  store.set("exmaBadgeNew", "");
  const got = Badges.count(), VIS = Badges.list();
  const cats = BADGE_CATS.map((c) => {
    const list = VIS.filter((b) => b.cat === c), n = list.filter((b) => Badges.has(b.id)).length;
    const shown = [], seen = new Set();
    for (const b of list) {
      if (!b.grp) { shown.push(b); continue; }
      if (seen.has(b.grp)) continue; seen.add(b.grp);
      const lv = Badges.topLv(b.grp); shown.push(BADGE_LIST.find((x) => x.id === `${b.grp}-${Math.max(1, lv)}`));
    }
    return `<section class="bdg-shelf${c === "Gold" ? " gold" : ""}"><h3 class="bdg-h">${c} <small>${n} / ${list.length}</small></h3>
      <div class="bdg-grid">${shown.map((b) => { const secret = b.cat === "Geheim" && !Badges.has(b.id);
        return `<button type="button" class="bdg${Badges.has(b.id) ? "" : " locked"}" style="--tc:${BADGE_TIER[b.tier]}" data-b="${b.id}" aria-label="${secret ? "Geheimes Abzeichen" : esc(b.name)}${Badges.has(b.id) ? "" : " (noch gesperrt)"}">${Badges.chip(b.id)}<b>${secret ? "???" : esc(b.grp ? (BADGE_STUFEN[b.grp].names && Badges.has(b.id) ? b.name : BADGE_STUFEN[b.grp].name) : b.name)}</b>${b.grp ? `<span class="bdg-lv" aria-hidden="true">${[1, 2, 3, 4].map((k) => `<i class="${Badges.has(`${b.grp}-${k}`) ? "on" : ""}" style="--tc:${BADGE_TIER[k]}"></i>`).join("")}</span>` : ""}</button>`; }).join("")}</div></section>`;
  }).join("");
  pageShell("badge-page", "Abzeichen", `
    <div id="abzeichenPage">
      <div class="bdg-hero"><div class="bdg-top"><div class="bdg-count"><b>${got}</b><span>von ${VIS.length} Abzeichen</span></div>
        <button type="button" class="bdg-info" id="bdgInfo" aria-expanded="false" aria-controls="bdgNote" aria-label="Wo werden meine Abzeichen gespeichert?">i</button></div>
      <p class="bdg-note" id="bdgNote" hidden>Deine Abzeichen werden nur auf diesem Handy gespeichert – nicht online. Wenn du dein Handy wechselst, den Browserverlauf bzw. die Websitedaten löschst oder die App neu installierst, sind sie weg. Abzeichen rund um den Clubabend zählen von 21:00 bis 1:30 Uhr.</p>
      <div class="bdg-bar"><i style="width:${(100 * got / VIS.length).toFixed(1)}%"></i></div>
      <div class="bdg-tiers">${[0, 1, 2, 3, 4].map((t) => { const l = VIS.filter((b) => b.tier === t); return `<span style="--tc:${BADGE_TIER[t]}"><i></i>${l.filter((b) => Badges.has(b.id)).length}/${l.length}</span>`; }).join("")}</div></div>
      ${cats}
    </div>`);
  $("bdgInfo").addEventListener("click", (e) => { const n = $("bdgNote"); n.hidden = !n.hidden; e.currentTarget.setAttribute("aria-expanded", String(!n.hidden)); });
  document.querySelectorAll("#abzeichenPage [data-b]").forEach((b) => b.addEventListener("click", () => Badges.card(b.dataset.b, false)));
  Badges.art();
}

/* Kleine Demo für die Zapfmeister-Kachel: Glas füllt sich, Schaum steigt nach */
function zapfDemo() {
  if (isDezember()) {
    let girl = "";
    for (let x = -4; x <= 164; x += 6) { const y = 6 + Math.abs(Math.sin(x / 160 * Math.PI * 2)) * 7;
      for (let k = 0; k < 4; k++) { const a = (-70 + k * 45 + (x % 2) * 10) * Math.PI / 180; girl += `<path d="M${x} ${y.toFixed(1)} l${(Math.cos(a) * 6).toFixed(1)} ${(Math.sin(a) * 6).toFixed(1)}" stroke="${k % 2 ? "#2a5236" : "#3a6d4a"}" stroke-width="2.2" stroke-linecap="round"/>`; } }
    [[20, "#c4362f"], [60, "#e9b77c"], [100, "#c4362f"], [140, "#e9b77c"]].forEach(([x, c]) => { const y = 6 + Math.abs(Math.sin(x / 160 * Math.PI * 2)) * 7 + 7; girl += `<circle cx="${x}" cy="${y.toFixed(1)}" r="4" fill="${c}"/><circle cx="${x - 1.2}" cy="${(y - 1.2).toFixed(1)}" r="1.1" fill="#fff" opacity=".6"/>`; });
    for (let i = 0; i < 8; i++) { const x = 10 + i * 20, y = 6 + Math.abs(Math.sin(x / 160 * Math.PI * 2)) * 7 - 1; girl += `<circle cx="${x}" cy="${y.toFixed(1)}" r="4" fill="rgba(255,214,138,.4)"/><circle cx="${x}" cy="${y.toFixed(1)}" r="1.6" fill="#ffe7b0"/>`; }
    return `<span class="zd xm" aria-hidden="true"><svg class="zd-girl" viewBox="0 0 160 26" preserveAspectRatio="none">${girl}</svg><span class="zd-tap"></span><span class="zd-stream"></span><span class="zd-steam"><i></i><i></i></span><span class="zd-glass"><span class="zd-foam"></span><span class="zd-beer"></span><span class="zd-garn"><i class="o"></i><i class="z"></i></span></span><span class="zd-henkel"></span></span>`;
  }
  return zapfSzene();
}
/* Standard-Kachel Zapfmeister: Regal mit Flaschen, Neonleiste, Zapfhahn und Willibecher, der sich füllt */
function zapfSzene(wide = false) {
  const W = wide ? 320 : 160, dx = wide ? 125 : 0;   /* breit: Zapfhahn rechts, damit der Titel links nichts verdeckt */
  let sd = 3; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const cols = ["#3d7a3a", "#c98b2a", "#8a3a1e", "#e3d6b0", "#2e4f8a", "#a3263a", "#d8b24a", "#5b8a3a"];
  let bottles = "";
  [[60, 0], [104, 1]].forEach(([y, row]) => {
    let x = 4;
    while (x < W - 4) {
      const w = 7 + rnd() * 5, h = 18 + rnd() * 14, c = cols[Math.floor(rnd() * cols.length)], nw = w * .38;
      if (!(row === 1 && x > 64 + dx && x < 98 + dx)) {
        bottles += `<rect x="${x.toFixed(1)}" y="${(y - h * .62).toFixed(1)}" width="${w.toFixed(1)}" height="${(h * .62).toFixed(1)}" rx="1.6" fill="${c}"/><rect x="${(x + (w - nw) / 2).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${nw.toFixed(1)}" height="${(h * .4).toFixed(1)}" rx="1" fill="${c}"/><rect x="${(x + w * .18).toFixed(1)}" y="${(y - h * .4).toFixed(1)}" width="${(w * .64).toFixed(1)}" height="${(h * .16).toFixed(1)}" fill="#f6ecd2" opacity=".8"/><rect x="${(x + 1).toFixed(1)}" y="${(y - h * .58).toFixed(1)}" width="1.4" height="${(h * .5).toFixed(1)}" fill="#fff" opacity=".25"/>`;
      }
      x += w + 2 + rnd() * 3;
    }
  });
  return `<span class="zd zs" aria-hidden="true"><svg viewBox="${wide ? "0 4 320 150" : "0 0 160 200"}" preserveAspectRatio="${wide ? "xMidYMid" : "xMidYMin"} slice">
    <defs>
      <linearGradient id="zsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0d06"/><stop offset=".6" stop-color="#3a2210"/><stop offset="1" stop-color="#2a170a"/></linearGradient>
      <linearGradient id="zsChrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d838c"/><stop offset=".45" stop-color="#eef1f5"/><stop offset="1" stop-color="#8d939b"/></linearGradient>
      <linearGradient id="zsBeer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd25a"/><stop offset="1" stop-color="#e08a12"/></linearGradient>
      <clipPath id="zsGlass"><path d="M64 74 L96 74 L92 122 L68 122 Z"/></clipPath>
    </defs>
    <rect width="${W}" height="200" fill="url(#zsWall)"/>
    <circle cx="26" cy="20" r="16" fill="#ffb347" opacity=".14"/><circle cx="${136 + dx * 2}" cy="30" r="20" fill="#ff5fa2" opacity=".12"/><circle cx="${96 + dx}" cy="8" r="10" fill="#ffd23f" opacity=".14"/>${wide ? `<circle cx="150" cy="26" r="14" fill="#2ff3e0" opacity=".1"/>` : ""}
    ${bottles}
    <rect x="0" y="60" width="${W}" height="3" fill="#5a3a1c"/><rect x="0" y="63" width="${W}" height="1.6" fill="#2ff3e0" opacity=".75"/><rect x="0" y="62" width="${W}" height="5" fill="#2ff3e0" opacity=".12"/>
    <rect x="0" y="104" width="${W}" height="3" fill="#5a3a1c"/><rect x="0" y="107" width="${W}" height="1.6" fill="#ff5fa2" opacity=".75"/><rect x="0" y="106" width="${W}" height="5" fill="#ff5fa2" opacity=".12"/>
    <g transform="translate(${dx} 0)">
    <rect x="108" y="40" width="9" height="88" rx="2" fill="url(#zsChrome)"/>
    <rect x="76" y="36" width="41" height="8" rx="4" fill="url(#zsChrome)"/>
    <rect x="77" y="44" width="6" height="10" rx="1.5" fill="url(#zsChrome)"/>
    <g class="zs-handle"><rect x="77.5" y="12" width="5" height="25" rx="2.5" fill="#151517"/><rect x="77" y="16" width="6" height="11" rx="1.5" fill="#ffd23f"/></g>
    <circle cx="112.5" cy="70" r="9" fill="#151517" stroke="#ff5fa2" stroke-width="1.6"/><text x="112.5" y="72.6" text-anchor="middle" font-size="5.6" font-weight="700" fill="#fff" font-family="Georgia, serif">EXMA</text>
    <rect class="zs-stream" x="79" y="54" width="2.4" height="${122 - 54}" fill="#f3b130"/>
    <g clip-path="url(#zsGlass)">
      <rect x="60" y="74" width="40" height="48" fill="rgba(255,255,255,.08)"/>
      <rect class="zs-foam" x="60" y="74" width="40" height="48" fill="#fffaf0"/>
      <rect class="zs-beer" x="60" y="74" width="40" height="48" fill="url(#zsBeer)"/>
    </g>
    <path d="M64 74 L96 74 L92 122 L68 122 Z" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M67.5 80 L70.5 116" stroke="#fff" stroke-width="1.6" opacity=".35" stroke-linecap="round"/>
    </g>
    <rect x="0" y="122" width="${W}" height="6" fill="#8a5a2a"/><rect x="0" y="122" width="${W}" height="1.4" fill="#c88a4a"/><rect x="0" y="128" width="${W}" height="72" fill="#4a2c14"/>
    <rect x="${58 + dx}" y="120" width="44" height="4" rx="1.5" fill="#1f1f24"/>
  </svg></span>`;
}

/* Kleine Demo für die Busfahrer-Kachel */
function busDemo() {
  return `<span class="bd" aria-hidden="true">
    <svg class="bd-felt" viewBox="0 0 160 200" preserveAspectRatio="none"><defs><pattern id="bdWeave" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 3h6" stroke="#fff" stroke-width=".6" opacity=".05"/></pattern><radialGradient id="bdSpot" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#fff6c8" stop-opacity=".22"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient></defs>
      <rect width="160" height="200" fill="url(#bdWeave)"/><rect width="160" height="200" fill="url(#bdSpot)"/>
      <rect x="9" y="9" width="142" height="182" rx="16" fill="none" stroke="#ffd23f" stroke-width="1" opacity=".35"/>
      <ellipse cx="80" cy="66" rx="66" ry="44" fill="none" stroke="#ffd23f" stroke-width=".8" stroke-dasharray="3 3" opacity=".3"/></svg>
    <span class="bd-deck"><i></i><i></i><i></i></span>
    <span class="bd-card a red">7<i>♥</i></span>
    <span class="bd-card b">K<i>♠</i></span>
    <svg class="bd-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
    <svg class="bd-arrow dn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
  </span>`;
}

/* Dezember-Version der Beerpong-Kachel: Glühweintassen, Winternacht, Lichterkette */
function gameDemoXm() {
  const p = "gdx_";
  const mug = (cx, ty, w, k) => { const h = w * 1.08, b = w * .44, hp = `M${(cx + w * .44).toFixed(1)} ${(ty + h * .26).toFixed(1)} C${(cx + w * .86).toFixed(1)} ${(ty + h * .2).toFixed(1)} ${(cx + w * .86).toFixed(1)} ${(ty + h * .78).toFixed(1)} ${(cx + b).toFixed(1)} ${(ty + h * .82).toFixed(1)}`;
    const fx = cx - w * .02, fy = ty + h * .55, fr = w * .14;
    return `<path d="${hp}" fill="none" stroke="#5a0a16" stroke-width="${(w * .13).toFixed(1)}" stroke-linecap="round"/><path d="${hp}" fill="none" stroke="#b3202e" stroke-width="${(w * .05).toFixed(1)}" stroke-linecap="round"/>
      <path d="M${cx - w / 2} ${ty} L${cx + w / 2} ${ty} L${cx + b} ${ty + h - 2} Q${cx + b} ${ty + h} ${cx + b - 2} ${ty + h} L${cx - b + 2} ${ty + h} Q${cx - b} ${ty + h} ${cx - b} ${ty + h - 2} Z" fill="url(#${p}mug)"/>
      <path d="M${cx - w * .49} ${ty + h * .14} L${cx + w * .49} ${ty + h * .14}" stroke="#e9b77c" stroke-width="${(w * .05).toFixed(1)}"/>
      <path d="M${fx - fr} ${fy} L${fx + fr} ${fy} M${fx - fr * .5} ${fy - fr * .87} L${fx + fr * .5} ${fy + fr * .87} M${fx - fr * .5} ${fy + fr * .87} L${fx + fr * .5} ${fy - fr * .87}" stroke="#fff6e6" stroke-width=".9" stroke-linecap="round"/>
      <ellipse cx="${cx}" cy="${ty}" rx="${w / 2}" ry="${w * .24}" fill="#f3ead8" stroke="#7a0e1c" stroke-width=".6"/>
      <ellipse cx="${cx}" cy="${ty + w * .03}" rx="${w * .38}" ry="${w * .16}" fill="#6e0f20"/>
      ${k % 2 ? `<ellipse cx="${cx + w * .08}" cy="${ty + w * .03}" rx="${w * .14}" ry="${w * .07}" fill="#ffad3b" stroke="#e07a1f" stroke-width=".7"/>` : ""}`; };
  let cups = "";
  let n0 = 0;
  [[3, 52, 15], [2, 61, 16.5], [1, 71, 18]].forEach(([n, y, w]) => { for (let k = 0; k < n; k++) cups += mug(78 + (k - (n - 1) / 2) * w * 1.12, y, w, n0++); });
  const tree = (x, y, h, c) => { const w = h * .62; return `<path d="M${x} ${y - h} L${x + w / 2} ${y} L${x - w / 2} ${y} Z" fill="${c}"/><path d="M${x} ${y - h} L${x + w * .14} ${y - h * .7} L${x} ${y - h * .76} L${x - w * .14} ${y - h * .7} Z" fill="#eef3fa"/><path d="M${x - w / 2} ${y} Q${x} ${y - h * .12} ${x + w / 2} ${y} Z" fill="#eef3fa" opacity=".8"/>`; };
  let lights = "";
  const cols = ["#ff6b5e", "#ffd98a", "#8fe3a8", "#ffd98a", "#8ab8ff"];
  for (let i = 0; i < 9; i++) { const x = 6 + i * 18.5, q = (x / 160 * 2) % 1, y = 14 + Math.sin(q * Math.PI) * 9;
    lights += `<circle cx="${x.toFixed(1)}" cy="${(y + 2.5).toFixed(1)}" r="3" fill="${cols[i % 5]}" opacity=".3"/><ellipse cx="${x.toFixed(1)}" cy="${(y + 2.5).toFixed(1)}" rx="1.2" ry="1.7" fill="${cols[i % 5]}"/>`; }
  let snow = "";
  for (let i = 0; i < 22; i++) snow += `<circle cx="${((i * 37) % 160)}" cy="${((i * 53) % 128)}" r="${(.5 + (i % 3) * .4).toFixed(1)}" fill="#fff" opacity="${(.4 + (i % 4) * .12).toFixed(2)}"/>`;
  const anim = reduceMotion ? `<circle cx="96" cy="40" r="4" fill="#fff"/>` : `
    <g opacity="0"><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.6;.62;1" dur="3s" repeatCount="indefinite"/>
      <circle r="7" fill="#fff"><animate attributeName="r" values="8;4;4" keyTimes="0;.6;1" dur="3s" repeatCount="indefinite"/></circle>
      <animateMotion path="M118 128 Q100 0 78 70" keyPoints="0;1;1" keyTimes="0;.6;1" calcMode="linear" dur="3s" repeatCount="indefinite"/>
    </g>
    <g opacity="0"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.6;.63;.8;1" dur="3s" repeatCount="indefinite"/>
      <path d="M70 66 l-5 -5 M86 66 l5 -5 M78 63 v-7" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5">
      <path d="M62 46 q-3 -4 0 -8 q3 -4 0 -8"><animate attributeName="opacity" values="0;.8;0" dur="2.6s" repeatCount="indefinite"/></path>
      <path d="M94 46 q3 -4 0 -8 q-3 -4 0 -8"><animate attributeName="opacity" values="0;.8;0" dur="2.6s" begin="1.3s" repeatCount="indefinite"/></path>
    </g>`;
  return `<svg class="game-demo" viewBox="0 0 160 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1a33"/><stop offset=".6" stop-color="#1d3a64"/><stop offset="1" stop-color="#7a2f4a"/></linearGradient>
      <linearGradient id="${p}sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a6"/><stop offset=".6" stop-color="#ff9a62"/><stop offset="1" stop-color="#e2455b"/></linearGradient>
      <linearGradient id="${p}tab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1e3e"/><stop offset="1" stop-color="#3d3a78"/></linearGradient>
      <linearGradient id="${p}mug" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4f0812"/><stop offset=".3" stop-color="#c42a38"/><stop offset=".55" stop-color="#a11a2a"/><stop offset="1" stop-color="#45060f"/></linearGradient>
    </defs>
    <rect width="160" height="62" fill="url(#${p}sky)"/>
    <circle cx="80" cy="60" r="26" fill="url(#${p}sun)" opacity=".9"/>
    <path d="M54 48 H106 M52 52 H108" stroke="#1d3a64" stroke-width="1.4"/>
    ${tree(14, 58, 18, "#16294a")}${tree(30, 58, 13, "#16294a")}${tree(132, 58, 15, "#16294a")}${tree(148, 58, 20, "#16294a")}
    <path d="M44 56 L116 56 L170 130 L-10 130 Z" fill="url(#${p}tab)"/>
    <path d="M44 56 L-10 130 M116 56 L170 130" stroke="#ffdf9e" stroke-width="1.4"/>
    <path d="M-4 14 Q38 32 80 14 Q122 32 164 14" fill="none" stroke="#1d2a22" stroke-width=".8"/>
    ${lights}${snow}
    ${cups}
    ${anim}
  </svg>`;
}
/* Kleine Demo-Animation für die Minispiel-Kachel */
function gameDemo() {
  if (isDezember()) return gameDemoXm();
  const p = "gd_";
  const cupS = (cx, ty, w) => { const h = w * 1.12, b = w * .36;
    return `<ellipse cx="${cx + 1.5}" cy="${ty + h + .5}" rx="${b * 1.3}" ry="${w * .12}" fill="#000" opacity=".35"/>
      <path d="M${cx - w / 2} ${ty} L${cx + w / 2} ${ty} L${cx + b} ${ty + h} L${cx - b} ${ty + h} Z" fill="url(#${p}cup)"/>
      <path d="M${cx - w * .47} ${ty + h * .1} L${cx + w * .47} ${ty + h * .1} L${cx + w * .46} ${ty + h * .17} L${cx - w * .46} ${ty + h * .17} Z" fill="#fff" opacity=".85"/>
      <path d="M${cx - w * .3} ${ty + h * .25} L${cx - w * .24} ${ty + h * .9}" stroke="#fff" stroke-width="${(w * .07).toFixed(2)}" stroke-linecap="round" opacity=".45"/>
      <ellipse cx="${cx}" cy="${ty}" rx="${w / 2}" ry="${w * .24}" fill="#5c0014" stroke="#fff" stroke-width=".8"/>
      <ellipse cx="${cx}" cy="${ty + w * .03}" rx="${w * .36}" ry="${w * .16}" fill="#f2b33d"/>
      <ellipse cx="${cx - w * .1}" cy="${ty + w * .0}" rx="${w * .14}" ry="${w * .05}" fill="#fff3c4" opacity=".7"/>`; };
  let stars = "";
  for (let i = 0; i < 18; i++) stars += `<circle cx="${(i * 47) % 160}" cy="${((i * 29) % 40) + 2}" r="${(.4 + (i % 3) * .35).toFixed(2)}" fill="#fff" opacity="${(.35 + (i % 4) * .15).toFixed(2)}"/>`;
  let grid = "";
  for (let k = -6; k <= 6; k++) grid += `<path d="M${80 + k * 6} 56 L${80 + k * 30} 130" stroke="#ff5fd1" stroke-width=".6" opacity=".35"/>`;
  [60, 66, 74, 85, 100, 120].forEach((y) => { const t = (y - 56) / 74, x0 = 44 - 54 * t, x1 = 116 + 54 * t; grid += `<path d="M${x0.toFixed(1)} ${y} L${x1.toFixed(1)} ${y}" stroke="#ff5fd1" stroke-width=".6" opacity="${(.2 + t * .25).toFixed(2)}"/>`; });
  let cups = "";
  [[3, 52, 15], [2, 61, 16.5], [1, 71, 18]].forEach(([n, y, w]) => { for (let k = 0; k < n; k++) cups += cupS(80 + (k - (n - 1) / 2) * w * 1.05, y, w); });
  const anim = reduceMotion ? `<circle cx="96" cy="40" r="4" fill="#fff"/>` : `
    <g opacity="0"><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.6;.62;1" dur="3s" repeatCount="indefinite"/>
      <circle r="7" fill="#fff"><animate attributeName="r" values="8;4;4" keyTimes="0;.6;1" dur="3s" repeatCount="indefinite"/></circle>
      <animateMotion path="M118 128 Q100 0 80 70" keyPoints="0;1;1" keyTimes="0;.6;1" calcMode="linear" dur="3s" repeatCount="indefinite"/>
    </g>
    <path d="M118 128 Q100 0 80 70" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 5" opacity="0"><animate attributeName="opacity" values="0;.45;.45;0;0" keyTimes="0;.1;.55;.65;1" dur="3s" repeatCount="indefinite"/></path>
    <g opacity="0"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.6;.63;.8;1" dur="3s" repeatCount="indefinite"/>
      <circle cx="80" cy="68" r="9" fill="none" stroke="#ffd166" stroke-width="1.4"><animate attributeName="r" values="3;3;12;12" keyTimes="0;.6;.8;1" dur="3s" repeatCount="indefinite"/></circle>
      <path d="M72 66 l-5 -5 M88 66 l5 -5 M80 63 v-7" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <g opacity="0"><animate attributeName="opacity" values="0;.9;0;0" keyTimes="0;.05;.25;1" dur="3s" repeatCount="indefinite"/>
      <path d="M126 140 Q124 120 120 104" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" stroke-dasharray="3 5"/>
    </g>`;
  return `<svg class="game-demo" viewBox="0 0 160 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b0a4f"/><stop offset=".5" stop-color="#b0127a"/><stop offset="1" stop-color="#ff7a3d"/></linearGradient>
      <linearGradient id="${p}tab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e0838"/><stop offset="1" stop-color="#4a1a86"/></linearGradient>
      <linearGradient id="${p}cup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a0010"/><stop offset=".3" stop-color="#ff3b3b"/><stop offset="1" stop-color="#6a000e"/></linearGradient>
      <linearGradient id="${p}sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".55" stop-color="#ffb347"/><stop offset="1" stop-color="#ff5f6d"/></linearGradient>
    </defs>
    <rect width="160" height="62" fill="url(#${p}sky)"/>
    ${stars}
    <circle cx="80" cy="60" r="28" fill="#ff9a3d" opacity=".25"/>
    <circle cx="80" cy="60" r="26" fill="url(#${p}sun)"/>
    <path d="M52 47 H108 M50 51.5 H110 M48 55 H112" stroke="#b0127a" stroke-width="1.6"/>
    <path d="M-4 58 L14 44 L24 50 L36 38 L50 56 Z M110 56 L124 40 L134 48 L146 36 L164 58 Z" fill="#3a0d63" opacity=".9"/>
    <path d="M44 56 L116 56 L170 130 L-10 130 Z" fill="url(#${p}tab)"/>
    ${grid}
    <path d="M44 56 L-10 130 M116 56 L170 130 M44 56 L116 56" stroke="#2ff3e0" stroke-width="4" opacity=".18"/>
    <path d="M44 56 L-10 130 M116 56 L170 130" stroke="#2ff3e0" stroke-width="1.4"/>
    <path d="M44 56 L116 56" stroke="#2ff3e0" stroke-width=".9" opacity=".8"/>
    ${cups}
    ${anim}
  </svg>`;
}

const MUSIC_ART = `<span class="mu-art" aria-hidden="true">
  <span class="mu-vinyl"><i></i></span>
  <span class="mu-eq">${[0, 1, 2, 3, 4, 5, 6].map((k) => `<i style="animation-delay:-${(k * .17).toFixed(2)}s"></i>`).join("")}</span>
  <svg class="mu-note n1" viewBox="0 0 24 24"><path d="M9 17.5V5l10-2v12.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="17.5" r="2.8" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.8" fill="currentColor"/></svg>
  <svg class="mu-note n2" viewBox="0 0 24 24"><path d="M10 18V4l7 3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7.5" cy="18" r="2.8" fill="currentColor"/></svg>
</span>`;
const ICON_CAL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`;
const ICON_WA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9.2 9.6c.2 2.2 2.1 4.6 4.6 5.2.6.1 1.3-.4 1.5-1l-1.6-.9-.8.6c-.9-.4-1.8-1.3-2.1-2.1l.6-.8-.8-1.7c-.7.1-1.3.7-1.4 1.3z" fill="currentColor" stroke="none"/></svg>`;
const ICON_CAM = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
/* Clubabend-Phasen: „tag“ ab 15 Uhr bis Beginn, „live“ von Beginn bis 1:30, „rueck“ danach bis 12 Uhr am Folgetag */
function clubPhase(now = new Date()) {
  for (const ev of EVENTS) {
    const [open, close] = barWindow(ev);
    const from = new Date(open); from.setHours(15, 0, 0, 0);
    if (from > open - 3600e3) from.setTime(open - 3600e3);
    const noon = new Date(close); noon.setHours(12, 0, 0, 0);
    if (now >= from && now < open) return { phase: "tag", ev, open, close };
    if (now >= open && now <= close) return { phase: "live", ev, open, close, last: now >= close - 15 * 6e4 };
    if (now > close && now < noon) return { phase: "rueck", ev, open, close };
  }
  return null;
}
/* Turnier-Kachel im Menü erst ab 1 Stunde vor Turnierbeginn */
const tnOpen = (ev, now = new Date()) => now >= ev.startDate.getTime() - 3600e3;
const phaseKey = (ph, now = new Date()) => {
  if (!ph) return "none";
  const hh = trHH(ph.ev), h = !hh ? "-" : now < hh.from ? "soon" : now < hh.to ? "on" : "off";
  return [ph.phase, ph.ev.id, h, ph.last ? "last" : "", ph.ev.turnier && tnOpen(ph.ev, now) ? "tn" : ""].join("|");
};
/* Farben des Abends für die Abend-Kacheln (wie in der Tresen-Ansicht) */
const phaseStyle = (th) => {
  const v = th.verlauf || [th.a1, th.a3, th.a2];
  /* --tgbg: für Flächen mit weißer Schrift – ohne den hellsten Ton und leicht abgedunkelt, damit alles gut lesbar bleibt */
  const bg = v.length > 3 ? v.slice(1) : v;
  return themeStyle(th) + `;--tg:linear-gradient(120deg,${v.join(",")});--tgbg:linear-gradient(rgba(14,4,32,.28),rgba(14,4,32,.28)),linear-gradient(120deg,${bg.join(",")});--tgA:${v[0]};--tgM:${v[Math.floor(v.length / 2)]};--tgZ:${v[v.length - 1]}`;
};
function phSpecials(ev) {
  const list = ev.specials || []; if (!list.length) return "";
  /* große Querkacheln wie auf der Drinks-Seite */
  return `<h3 class="ph-h">Heute im Angebot</h3><div class="drinks sp-bigs">${list.map((sp) => {
    const d = DRINKS[sp.bild] || DRINKS.beach;
    return `<a class="drink sp-big" href="#drinks" style="--c:${d.glow}"><div class="drink-pic">${drinkArt(sp.bild)}</div><div class="drink-body"><h3>${esc(sp.name)}</h3>${sp.info ? `<p>${esc(sp.info)}</p>` : ""}<span class="price">${euro(sp.preis)}</span></div></a>`;
  }).join("")}</div>`;
}
function phHappy(ev, now) {
  const hh = trHH(ev); if (!hh || now >= hh.to) return "";
  const o = trOffer(ev), on = now >= hh.from, statt = trNormalPrice(o);
  const deal = o ? `${o.preis != null ? trEuro(o.preis) : ""}${o.zusatz ? " " + esc(o.zusatz) : ""}${statt != null ? ` <s>statt ${trEuro(statt)}</s>` : ""}` : "";
  return `<a class="ph-hh${on ? " on" : ""}" href="#${ev.id}">
      <span class="ph-hh-l"><small>${on ? "Happy Hour läuft" : `Happy Hour ${esc(ev.happyHour.von)}–${esc(ev.happyHour.bis)} Uhr`}</small><b>${o ? esc(o.name) : "Happy Hour"}</b><span>${deal}</span></span>
      <span class="ph-hh-r"><small>${on ? "noch" : "in"}</small><b data-cd="${(on ? hh.to : hh.from).getTime()}"></b></span>
      ${on ? `<i class="ph-bar"><i data-from="${hh.from.getTime()}" data-to="${hh.to.getTime()}"></i></i>` : ""}</a>`;
}
let phSub = null, phBuiltKey = null;
function phLive(st) {
  const total = st.heute.bier + st.heute.mische + st.heute.shot;
  const c = $("phCount"); if (c) c.textContent = total.toLocaleString("de-DE");
  const t = $("phThree"); if (t) t.textContent = `${st.heute.bier} Bier · ${st.heute.mische} Mische · ${st.heute.shot} Shots`;
  const order = [...MATRIKEL].sort((a, b) => st.matrikel[b] - st.matrikel[a]), max = Math.max(1, ...MATRIKEL.map((m) => st.matrikel[m]));
  const d = $("phDuel");
  if (d) d.innerHTML = order.map((m, i) => `<span class="${i === 0 && st.matrikel[m] > 0 ? "lead" : ""}"><b>M${esc(m)}</b><i><i style="width:${(100 * st.matrikel[m] / max).toFixed(1)}%"></i></i><em>${st.matrikel[m]}</em></span>`).join("");
  const l = $("phLead");
  if (l) l.innerHTML = st.matrikel[order[0]] > 0 ? `${CROWN_MINI}<span>Vorne im Matrikel-Duell: <b>Matrikel ${esc(order[0])}</b> mit ${st.matrikel[order[0]]}</span>` : "";
}
/* Countdowns und Balken im Menü jede Sekunde; bei Phasenwechsel das Menü neu bauen */
function phaseTick() {
  if (document.hidden) return;
  const now = new Date();
  /* Abend vorbei (eingetragenes Ende) oder neue Phase: Karussell kürzen, Menü samt Fotowand neu aufbauen */
  const m = minIndex();
  if (m !== prunedAt || phaseKey(clubPhase(now), now) !== phBuiltKey) { prunedAt = m; pruneSlides(); buildMenu(); return; }
  document.querySelectorAll("#menuGrid [data-cd]").forEach((el) => { el.textContent = trCountdown(+el.dataset.cd - now); });
  phSelfTick();
  document.querySelectorAll("#menuGrid [data-to]").forEach((el) => { el.style.width = (100 * (+el.dataset.to - now) / (+el.dataset.to - +el.dataset.from)).toFixed(1) + "%"; });
}
let prunedAt = minIndex();
/* Lange Kacheltitel (z. B. „Zapfmeister“, „Musikwünsche“) passend verkleinern, damit nichts über den Rand ragt */
function fitTileTitles() {
  document.querySelectorAll(".tile-btn b").forEach((e) => {
    if (!e.offsetWidth) return;
    const tile = e.closest(".tile-btn"), cs = getComputedStyle(tile);
    const limit = () => tile.getBoundingClientRect().right - parseFloat(cs.paddingRight) - (parseFloat(cs.borderRightWidth) || 0);
    /* nur der Text zählt (kleine Zusatz-Punkte o. Ä. im Titel nicht) */
    const right = () => { let m = -1e9; e.childNodes.forEach((n) => { if (n.nodeType === 3 && n.nodeValue.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) m = Math.max(m, r.right); } }); return m; };
    e.style.removeProperty("font-size");
    let fs = parseFloat(getComputedStyle(e).fontSize), k = 0;
    while (right() > limit() + .5 && fs > 9 && k++ < 40) { fs -= .5; e.style.setProperty("font-size", fs + "px", "important"); }
  });
}
if (document.fonts) { document.fonts.ready.then(fitTileTitles); document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", fitTileTitles); }
window.addEventListener("resize", () => { clearTimeout(fitTileTitles.t); fitTileTitles.t = setTimeout(fitTileTitles, 150); });
setInterval(phaseTick, 1000);
/* Dezember-Look schaltet sich am 1.12. um 0:00 von selbst ein (und am 1.1. wieder aus) – auch wenn die App gerade offen ist */
setInterval(() => { if ((typeof Casino !== "undefined" && Casino.aktiv()) !== !!document.querySelector(".cs-royal") || isDezember() !== app.classList.contains("dezember") || (window.Silvester && app.dataset.deko !== Silvester.state())) buildMenu(); }, 30000);
/* ================= Hauptmenü ================= */
/* ================= Dezember-Look (1.–31.12.): Menü geschmückt, Schnee ================= */
const isDezember = (d = new Date()) => berlin({ month: "numeric" }).format(d) === "12";
/* Tannengirlande mit Lichtern und Kugeln über dem Menükopf */
function dekoGirlande() {
  let g = "";
  const pts = [];
  for (let i = 0; i <= 40; i++) { const x = i * 10, y = 14 + Math.sin((x / 400) * Math.PI) * 22; pts.push([x, y]); }
  /* Zweige: viele kurze Nadelbüschel entlang der Kurve */
  pts.forEach(([x, y], i) => {
    for (let k = 0; k < 5; k++) {
      const a = (-70 + k * 35 + (i % 2) * 12) * Math.PI / 180, l = 9 + (k % 2) * 4;
      g += `<path d="M${x} ${y} l${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}" stroke="${k % 2 ? "#2f5a3c" : "#3f7350"}" stroke-width="3" stroke-linecap="round"/>`;
    }
  });
  const balls = [[38, "#c4362f"], [104, "#e9b77c"], [168, "#c4362f"], [232, "#f3ead8"], [296, "#e9b77c"], [360, "#c4362f"]];
  balls.forEach(([x, c]) => { const y = 14 + Math.sin((x / 400) * Math.PI) * 22 + 8;
    g += `<path d="M${x} ${y - 8} v6" stroke="#8a6a3a" stroke-width="1"/><circle cx="${x}" cy="${y + 4}" r="6.5" fill="${c}"/><circle cx="${x - 2}" cy="${y + 2}" r="1.8" fill="#fff" opacity=".6"/><rect x="${x - 2.4}" y="${y - 3}" width="4.8" height="2.6" fill="#c9a24a"/>`; });
  for (let i = 0; i < 13; i++) { const x = 15 + i * 30, y = 14 + Math.sin((x / 400) * Math.PI) * 22 - 4 + (i % 2) * 7;
    g += `<circle class="deko-li" style="animation-delay:${(-i * .45).toFixed(2)}s" cx="${x}" cy="${y}" r="6" fill="${i % 3 === 1 ? "rgba(226,85,75,.45)" : "rgba(255,214,138,.5)"}"/><circle cx="${x}" cy="${y}" r="2.6" fill="${i % 3 === 1 ? "#ff8a7a" : "#ffe7b0"}"/>`; }
  return `<svg class="deko-girl" viewBox="0 0 400 54" preserveAspectRatio="none" aria-hidden="true">${g}</svg>`;
}
/* Mütze für das Logo */
const DEKO_HUT = `<svg class="deko-hut" viewBox="0 0 60 48" aria-hidden="true"><path d="M8 36 C10 18 24 6 40 8 C48 9 54 14 56 22 C50 18 44 18 40 22 C36 28 34 34 34 38 Z" fill="#c4362f"/><path d="M40 8 C48 9 54 14 56 22" fill="none" stroke="#8e2420" stroke-width="2"/><rect x="2" y="32" width="38" height="12" rx="6" fill="#f3ead8"/><circle cx="56" cy="24" r="5.5" fill="#f3ead8"/></svg>`;
/* leichter Schneefall im Menü: wenige Flocken, nur per CSS-Transform (ruckelfrei) */
function dekoSchnee() {
  let f = "";
  for (let i = 0; i < 18; i++) {
    const x = (i * 53) % 100, d = 9 + (i % 5) * 2.2, s = 3 + (i % 3) * 1.6, delay = -((i * 1.7) % d);
    f += `<i style="left:${x}%;width:${s}px;height:${s}px;animation-duration:${d.toFixed(1)}s,${(d / 3).toFixed(1)}s;animation-delay:${delay.toFixed(1)}s,${delay.toFixed(1)}s;opacity:${(.45 + (i % 4) * .12).toFixed(2)}"></i>`;
  }
  return `<div class="deko-snow" aria-hidden="true">${f}</div>`;
}
function dekoApply() {
  if (window.Silvester && Silvester.deko(app)) return;
  const on = isDezember();
  app.classList.toggle("dezember", on);
  const head = document.querySelector(".menu-head");
  if (!head) return;
  if (on && !$("dekoGirl")) {
    head.insertAdjacentHTML("afterbegin", `<div id="dekoGirl">${dekoGirlande()}</div>`);
    const logo = head.querySelector(".logo"); if (logo) logo.insertAdjacentHTML("afterend", DEKO_HUT);
    $("menu").insertAdjacentHTML("afterbegin", `<div id="dekoSnow">${dekoSchnee()}</div>`);
  } else if (!on && $("dekoGirl")) {
    ["dekoGirl", "dekoSnow"].forEach((id) => $(id) && $(id).remove());
    const h = head.querySelector(".deko-hut"); if (h) h.remove();
  }
}

/* Nur Kacheln animieren, die gerade auf dem Bildschirm sind (spart auf älteren Handys viel Rechenzeit) */
const animIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
  /* nur Kacheln, die zu mindestens 60 % zu sehen sind, bewegen sich – der Rest bleibt ein stehendes Bild */
  const big = e.target.offsetHeight > innerHeight * .9, show = e.isIntersecting && (big || e.intersectionRatio >= .6);
  e.target.classList.toggle("anim-off", !show);
  /* SVG-eigene Animationen (Beerpong-Ball) laufen sonst weiter */
  e.target.querySelectorAll("svg.game-demo").forEach((sv) => { if (sv.pauseAnimations) show && !app.classList.contains("is-scrolling") ? sv.unpauseAnimations() : sv.pauseAnimations(); });
}), { threshold: [0, .3, .6, .9] }) : null;
function watchAnim(root) { if (animIO) root.querySelectorAll(".mtile, .hm-card, .tile-btn, .hm-sign, .tp-hero, .drink, .cs-royal").forEach((el) => animIO.observe(el)); }
function buildMenu() {
  const g = $("menuGrid");
  const now = startIndex();
  const evTile = (ev, label, big, cdTo) => {
    if (!ev) return `<div class="mtile tile-empty"><span>Nächster Abend<br>folgt bald</span></div>`;
    const i = EVENTS.indexOf(ev);
    if (big && ev.id === "neujahr" && !isPast(ev)) return `<div class="mtile tile-ev t-neujahr tile-nj" role="link" tabindex="0" data-ev="${i}" style="${themeStyle(ev.th)}" aria-label="${esc(label)}: ${esc(ev.titel.join(" "))}, ${esc(ev.wdLong)} ${esc(ev.dm)}, Happy Hour 22 bis 23 Uhr, 1 plus 1 Mische gratis – Infos öffnen"></div>`;
    const meta = ev.ablauf ? ev.ablauf.filter((a) => a.kachel !== false).map((a) => a.abgesagt ? `<s class="abg">${esc(a.zeit)} ${esc(a.kurz || a.was)}</s>` : `${esc(a.zeit)} ${esc(a.kurz || a.was)}`).join("<br>") : `${esc(ev.time)} Uhr`;
    const extra = ev.anmeldung && !isPast(ev)
      ? `<a class="tile-extra tile-reg" href="${esc(ev.anmeldung.link)}" target="_blank" rel="noopener" data-stop><span><b>Anmelden</b>${ev.art ? `<small>${esc(ev.art)}</small>` : ""}</span>${ICON_EXT}</a>`
      : ev.musik ? `<div class="tile-extra tile-dj">${ICON_HP}<span><b>${esc(ev.musik.zeit)}</b>${esc(ev.musik.text)}</span></div>`
      : ev.kachelInfo ? `<div class="tile-extra tile-dj">${ICON_MARKT}<span><b>${esc(ev.kachelInfo.zeit)}</b>${esc(ev.kachelInfo.text)}</span></div>` : "";
    return `<div class="mtile tile-ev t-${ev.thema}" role="link" tabindex="0" data-ev="${i}" style="${themeStyle(ev.th)}" aria-label="${esc(label)}: ${esc(ev.titel.join(" "))}, ${esc(ev.wdLong)} ${esc(ev.dm)} – Infos öffnen">
      <div class="tile-scene" aria-hidden="true">${[0, 1, 2].map(() => `<svg viewBox="0 0 400 760" preserveAspectRatio="xMidYMax slice"></svg>`).join("")}</div>
      <div>
        <div class="tile-label">${esc(label)}</div>
        ${chip(status(ev))}
        <h2 class="tile-title">${titleHTML(ev)}</h2>
        <p class="tile-sub">${subHTML(ev)}</p>
        ${ev.absage && !isPast(ev) ? `<div class="tile-absage" aria-label="${esc(ev.absage.was)} abgesagt"><b>${esc(ev.absage.was)}</b><small>Abgesagt</small></div>` : ""}
        ${ev.banner && !isPast(ev) ? `<div class="tile-banner" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v4a5 5 0 0 1-10 0z" fill="#ffd23f" stroke="#7a5200" stroke-width=".8"/><path d="M7 5H4v1.5A3.5 3.5 0 0 0 7.5 10M17 5h3v1.5a3.5 3.5 0 0 1-3.5 3.5" fill="none" stroke="#ffd23f" stroke-width="1.6"/><path d="M10.5 12h3v3.5h-3z" fill="#e6b52c"/><path d="M8 17h8l1 3H7z" fill="#ffd23f" stroke="#7a5200" stroke-width=".8"/></svg><span><b>${esc(ev.banner).replace("-", "-<br>")}</b>${ev.ablauf && ev.ablauf[0] ? `<small>ab ${esc(ev.ablauf[0].zeit)} Uhr</small>` : ""}</span></div>` : ""}
      </div>
      <div>
        <div class="tile-row">${cdTo ? `<div class="tile-date tile-cd"><b data-cd="${cdTo}"></b><span>bis Einlass · ${esc(ev.time)} Uhr</span></div>` : `<div class="tile-date"><b>${esc(ev.dm)}</b><span>${esc(ev.wd)} · ${meta}</span></div>`}${extra}</div>
        <div class="tile-go"><span>Drinks &amp; Infos</span>${big && !isPast(ev) ? `<button type="button" class="tile-cal" data-stop data-cal="${i}">${ICON_CAL}Kalender</button>` : ""}<i>${ICON_ARROW}</i></div>
      </div>
    </div>`;
  };
  const crown = CROWN_BIG.replace('class="crown-big"', "");
  const tNow = new Date(), ph = clubPhase(tNow);
  phBuiltKey = phaseKey(ph, tNow);
  /* im Rückblick zeigt die große Kachel schon den nächsten Abend */
  let evA = ph && ph.phase === "rueck" ? EVENTS.find((e) => e.startDate > tNow) || null : EVENTS[now];
  /* in der Pause: vergangener Abend weicht der Infotafel (außer Rückblick-Phase des Abends) */
  if (evA && isPast(evA) && !(ph && ph.phase) && pauseGross(tNow)) evA = null;
  const evB = evA ? EVENTS[EVENTS.indexOf(evA) + 1] : null;
  const nextStrip = (ev) => {
    const i = EVENTS.indexOf(ev);
    /* Vorschau bewusst knapp: nur Tag, Datum und Beginn – der Ablauf steht auf der Abend-Seite */
    const when = `${esc(ev.wd)} ${esc(ev.dm)} · ab ${esc(ev.time)} Uhr`;
    const tage = Math.round((new Date(isoDay(ev.startDate)) - new Date(isoDay(tNow))) / 864e5);
    const wann = tage <= 7 ? "Kommende Woche" : tage <= 14 ? "Übernächste Woche" : "Demnächst";
    const open = !isPast(ev);
    const sign = ev.banner && open ? `<div class="hm-sign"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v4a5 5 0 0 1-10 0z" fill="#ffd23f" stroke="#7a5200" stroke-width=".8"/><path d="M7 5H4v1.5A3.5 3.5 0 0 0 7.5 10M17 5h3v1.5a3.5 3.5 0 0 1-3.5 3.5" fill="none" stroke="#ffd23f" stroke-width="1.6"/><path d="M10.5 12h3v3.5h-3z" fill="#e6b52c"/><path d="M8 17h8l1 3H7z" fill="#ffd23f" stroke="#7a5200" stroke-width=".8"/></svg><span><b>${esc(ev.banner).replace("-", "-<br>")}</b>${ev.ablauf && ev.ablauf[0] ? `<small>ab ${esc(ev.ablauf[0].zeit)} Uhr</small>` : ""}</span></div>` : "";
    const reg = ev.anmeldung && open ? `<a class="hm-reg" href="${esc(ev.anmeldung.link)}" target="_blank" rel="noopener">${esc(ev.anmeldung.text || "Jetzt anmelden")} ${ICON_EXT}</a>` : "";
    return `<div class="hm-card t-${ev.thema}" style="${themeStyle(ev.th)}"><div class="hm-next" role="link" tabindex="0" data-ev="${i}" aria-label="${wann}: ${esc(ev.titel.join(" "))} – Infos öffnen">
      <div class="tile-scene" aria-hidden="true">${[0, 1, 2].map(() => `<svg viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice"></svg>`).join("")}</div>
      <div class="hm-next-txt">
        <div class="tile-label">${wann}</div>
        <h3>${esc(ev.titel.join(" "))}</h3>
        <span>${when}</span>
      </div>
      ${ev.thema === "tanke" ? `<svg class="hm-tank" viewBox="0 0 120 100" aria-hidden="true">
        <text x="4" y="42" style="filter:blur(.9px)" fill="#fff" fill-opacity=".38" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="12">−10%</text>
        <text x="9" y="61" style="filter:blur(.4px)" fill="#fff" fill-opacity=".62" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="14">−20%</text>
        <text x="12" y="84" fill="#FF3B3B" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="18">−50%</text>
        <g transform="translate(-26.5 -8) scale(1.22)"><rect x="88" y="80" width="8" height="12" fill="#3a3d44"/><rect x="88" y="84" width="8" height="8" fill="#FFD21F"/><path d="M88 86 l8 -2 M88 90 l8 -2" stroke="#141414" stroke-width="1.6"/>
        <rect x="66" y="10" width="52" height="72" rx="4" fill="#2b2e34" stroke="#555a63" stroke-width="1.5"/>
        <rect x="69" y="13" width="46" height="14" rx="2" fill="#FFD21F"/><text x="72" y="24.5" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="12" fill="#141414">ExMa</text><path d="M101 17 l10 0 M101 21 l10 0" stroke="#141414" stroke-width="1.4"/>
        <rect x="69" y="30" width="46" height="15" rx="1.5" fill="#0d0e11"/><path d="M72 35 l4 0 l-2 4 z" fill="#FF3B3B"/><text x="112" y="42.5" text-anchor="end" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="13" fill="#FFD21F">1,00</text><rect x="69" y="47" width="46" height="15" rx="1.5" fill="#0d0e11"/><path d="M72 52 l4 0 l-2 4 z" fill="#FF3B3B"/><text x="112" y="59.5" text-anchor="end" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="13" fill="#FFD21F">2,00</text><rect x="69" y="64" width="46" height="15" rx="1.5" fill="#0d0e11"/><path d="M72 69 l4 0 l-2 4 z" fill="#FF3B3B"/><text x="112" y="76.5" text-anchor="end" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="13" fill="#FFD21F">0,50</text></g>
      </svg>` : ""}
      ${sign || `<i class="hm-go">${ICON_ARROW}</i>`}
    </div>${reg}</div>`;
  };
  const quick = `<div class="hm-quick hm-rank1">
      <a class="tile-btn tile-rank" href="#ranking"><span class="rk-art" aria-hidden="true"><svg viewBox="0 0 120 78"><defs><linearGradient id="rkBeer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd25a"/><stop offset="1" stop-color="#e08a12"/></linearGradient></defs>
        ${[[8, 40, "#ff6b6b"], [44, 58, "#ffd23f"], [80, 30, "#ff9a5a"]].map(([x, h, c], i) => `<g><path d="M${x + 26} ${78 - h + 10} h5 a5 5 0 0 1 5 5 v${Math.max(4, h - 26)} a5 5 0 0 1 -5 5 h-5" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2.6"/>
          <rect x="${x}" y="${78 - h}" width="28" height="${h}" rx="4" fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.75)" stroke-width="1.6"/>
          <rect x="${x + 2}" y="${78 - h + 8}" width="24" height="${h - 10}" rx="2.5" fill="url(#rkBeer)"/>
          <path d="M${x - 1} ${78 - h + 9} q3.5 -7 7 -2 q3.5 -6 7 -1 q3.5 -6 7 -1 q3.5 -6 8 1 v3 h-29 z" fill="#fffaf0"/>
          <rect x="${x + 6}" y="${78 - h + 14}" width="3" height="${h - 20}" rx="1.5" fill="#fff" opacity=".35"/>
          <text x="${x + 14}" y="${78 - 6}" text-anchor="middle" font-size="9" font-weight="800" fill="#7a3d00" font-family="system-ui, sans-serif">${i + 1 === 2 ? 1 : i === 0 ? 2 : 3}</text></g>`).join("")}
        <g transform="translate(47 2) scale(.92)">${'<path d="M2 16 L0 4 L7 9 L12 0 L17 9 L24 4 L22 16 Z" fill="#ffd23f" stroke="#a87400" stroke-width="1.2" stroke-linejoin="round"/><circle cx="12" cy="11" r="2" fill="#ff5f5f"/>'}</g></svg></span><span><b>Sauf-<br>Ranking</b><small>Counter · Matrikel-Duell</small></span></a>
    </div>`;
  const games = `
    <h3 class="hm-sec">Minispiele <small>Rekord im ${esc(monatName())}</small></h3>
    <div class="hm-games">
           <div class="hm-game"><a class="tile-btn tile-game" href="#beerpong">${gameDemo()}<span class="mini-tag">Minispiel</span><span><b>Beerpong</b><small>Becher treffen</small></span><p class="hm-best" data-best="beerpong" aria-label="Platz 1 Beerpong"></p></a></div>
      <div class="hm-game"><a class="tile-btn tile-bus" href="#busfahrer">${busDemo()}<span class="mini-tag">Minispiel</span><span><b>Busfahrer</b><small>Höher oder tiefer</small></span><p class="hm-best" data-best="busfahrer" aria-label="Platz 1 Busfahrer"></p></a></div>
      <div class="hm-game"><a class="tile-btn tile-zapf" href="#zapfmeister">${zapfDemo()}<span class="mini-tag">Minispiel</span><span><b>Zapfmeister</b><small>Perfekt zapfen</small></span><p class="hm-best" data-best="zapfmeister" aria-label="Platz 1 Zapfmeister"></p></a></div>
    </div>`;
  const bar = `
    <h3 class="hm-sec">Rund um die Bar</h3>
    <div class="hm-fw-wide">${fotowandTile()}</div>
    <div class="hm-grid4 hm-grid2">
      <a class="tile-btn hm-wish" href="#wuensche"><span class="wish-art" aria-hidden="true"><svg viewBox="0 0 150 100">
        <g transform="rotate(-7 70 52)">
          <rect x="22" y="12" width="96" height="82" rx="5" fill="#000" opacity=".28" transform="translate(3 4)"/>
          <rect x="22" y="12" width="96" height="82" rx="5" fill="#fff6e0"/>
          <rect x="22" y="12" width="96" height="11" rx="5" fill="#ffcf4a"/><rect x="22" y="18" width="96" height="5" fill="#ffcf4a"/>
          ${[34, 50, 66, 82, 98].map((x) => `<circle cx="${x}" cy="12" r="3" fill="#2a1406"/><rect x="${x - 1.2}" y="6" width="2.4" height="7" rx="1.2" fill="#9aa0a8"/>`).join("")}
          <path d="M34 26 V90" stroke="#e8505b" stroke-width="1" opacity=".7"/>
          ${[40, 56, 72].map((y) => `<path d="M26 ${y + 3} H114" stroke="#9fc3e8" stroke-width=".8" opacity=".7"/>`).join("")}
          <text x="38" y="40" font-size="13" fill="#2a2a6a" style="font-family:var(--f-script)">Mojito?</text>
          <text x="38" y="56" font-size="12" fill="#2a2a6a" style="font-family:var(--f-script)">Motto: 2000er!</text>
          <text x="38" y="72" font-size="12" fill="#2a2a6a" style="font-family:var(--f-script)">mehr Pfeffi</text>
          <path d="M38 76 q20 4 44 -1" stroke="#e8505b" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        </g>
        <g transform="rotate(38 118 60)"><rect x="112" y="18" width="11" height="62" rx="2" fill="#ffcf4a"/><rect x="112" y="18" width="3.5" height="62" fill="#ffe08a"/><rect x="112" y="14" width="11" height="7" rx="2" fill="#ff8fa3"/><rect x="112" y="20" width="11" height="3" fill="#c9ced6"/><path d="M112 80 L117.5 92 L123 80 Z" fill="#f3d9b0"/><path d="M116 88.5 L117.5 92 L119 88.5 Z" fill="#2a2a2e"/></g>
        <path d="M128 18 l2.4 5 5.4.6 -4 3.7 1.1 5.3 -4.9 -2.7 -4.9 2.7 1.1 -5.3 -4 -3.7 5.4 -.6z" fill="#ffd23f" stroke="#a87400" stroke-width=".8"/>
      </svg></span><span class="hm-wish-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg></span><span><b>Wünsche</b><small>Drink oder Motto</small></span><i class="hm-go">${ICON_ARROW}</i></a>
      <a class="tile-btn hm-music" href="#musik" aria-label="Musikwünsche">${MUSIC_ART}${Musik.night() ? `<span class="soon-tag mu-livetag"><i></i>Live</span>` : `<span class="soon-tag">${Musik.nextNight() ? `Ab ${hm(barWindow(Musik.nextNight())[0])} Uhr` : "Bald"}</span>`}<span><b>Musikwünsche</b><small>${Musik.night() ? "Jetzt Song wünschen" : "Wünschen &amp; voten"}</small></span></a>
    </div>
    ${quick}`;
  const rest = `
    <a class="hm-aw" href="#awareness"><span aria-hidden="true">${ICON_AW}</span><b>Awareness</b><small>Hilfe, wenn du dich unwohl fühlst</small>${ICON_ARROW}</a>
    <div class="hm-contact">
      <a href="${esc(CLUB.instagram)}" target="_blank" rel="noopener">${ICON_IG}<span>Instagram</span></a>
      <a href="mailto:${esc(CLUB.email)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg><span>E-Mail</span></a>
    </div>`;
  /* ---- je nach Phase zusammensetzen ---- */
  const tnTile = (ev) => ev && ev.turnier && tnOpen(ev) ? `<a class="tn-link" href="#turnier"><span>🏆</span><span><b>Beerpong-Turnier</b><small>Gruppen, Spielplan &amp; Turnierbaum – live</small></span><i>${ICON_ARROW}</i></a>` : "";
  const hero = (label, cdTo) => evA ? `<div class="hm-hero">${evTile(evA, label, true, cdTo)}</div>${ph && ph.phase !== "rueck" ? "" : tnTile(evA)}` : pauseGross(tNow) || `<div class="tile-btn hm-nextsoon"><small>Nächster Abend</small><b>Folgt bald</b><span>Infos kommen hier und auf Instagram.</span></div>`;
  const next = evB ? nextStrip(evB) : "";
  /* Semester-Zeitstrahl: der letzte Abend (Fotos), der aktuelle und alle kommenden */
  const semester = (() => {
    const pastAll = EVENTS.filter((e) => isPast(e)), up = EVENTS.filter((e) => !isPast(e));
    const list = up.length ? [pastAll[pastAll.length - 1], ...up].filter(Boolean).slice(0, 5) : pastAll.slice(-3);
    if (list.length < 2) return "";
    const day = 864e5, t0 = new Date(tNow); t0.setHours(0, 0, 0, 0);
    const when = (e) => { const d = Math.round((new Date(e.startDate).setHours(0, 0, 0, 0) - t0) / day);
      return d <= 0 ? "Heute" : d === 1 ? "Morgen" : d < 7 ? `In ${d} Tagen` : d < 14 ? "Nächste Woche" : `In ${Math.round(d / 7)} Wochen`; };
    const row = (e) => {
      const past = isPast(e), now = !past && e === up[0];
      const w = when(e), lab = past ? "Rückblick" : now && (w === "Heute" || w === "Morgen" || /Tagen/.test(w)) ? "Diese Woche" : w;
      const a0 = e.ablauf && e.ablauf.find((a) => !a.abgesagt), info = a0 ? `${esc(a0.kurz || a0.was)} ${esc(a0.zeit)}` : `${esc(e.time)} Uhr`;
      const href = past && e.fotos ? `#fotos-${e.id}` : `#${e.id}`;
      return `<a class="sem-it${past ? " past" : ""}${now ? " now" : ""}" href="${href}" style="${themeStyle(e.th)}">
        <span class="sem-th"${past ? ` data-cover="${e.id}"` : ""}><span class="fw-pic">${fwScene(e)}${fwMini(e)}</span></span>
        <span class="sem-tx"><small>${lab}</small><b>${esc(e.titel.join(" "))}</b><span>${esc(e.wd)} ${esc(e.dm)} · ${past ? (e.fotos ? "Fotos ansehen" : "Fotos folgen") : info}</span></span>
        <span class="sem-go">${past && e.fotos ? "Fotos" : "Infos"}</span></a>`;
    };
    return `<h3 class="hm-sec">Semester <small>alle Abende</small></h3><div class="hm-sem">${list.map(row).join("")}</div>`;
  })();
  let html;
  if (ph && ph.phase === "tag") {
    const ev = ph.ev, i = EVENTS.indexOf(ev);
    html = `${hero("Heute Abend!", ph.open.getTime())}
      <div class="ph-block t-${ev.thema}" style="${phaseStyle(ev.th)}">
        ${tnTile(ev)}
        ${phSpecials(ev)}${phHappy(ev, tNow)}
        <div class="ph-row"><button type="button" class="ph-btn wa" data-share="${i}">${ICON_WA}Freunde einladen</button><a class="ph-btn" href="#${ev.id}">Drinks &amp; Preise</a></div>
      </div>
      ${advTile()}${pauseKlein(tNow)}${games}${bar}${next}${semester}${rest}`;
  } else if (ph && ph.phase === "live") {
    const ev = ph.ev;
    html = `<div class="ph-block t-${ev.thema}" style="${phaseStyle(ev.th)}">
        ${tnTile(ev)}
        <a class="ph-live-head${ph.last ? " last" : ""}" href="#${ev.id}"><span class="ph-dot"></span><b>${esc(ev.titel.join(" "))}</b><span>${ph.last ? "Letzte Runde! Schluss um" : "Live · Theke offen bis"} ${trClockFmt(ph.close)}</span></a>
        <div class="ph-count"><small>Heute über den Tresen</small><b id="phCount">–</b><span id="phThree"></span>
          <div class="ph-self" id="phSelf"></div>
          <a class="ph-more" href="#ranking">Zum Matrikel-Ranking ${ICON_ARROW}</a></div>
        ${phHappy(ev, tNow)}${phSpecials(ev)}
        <a class="ph-btn ph-karte" href="#drinks">Ganze Getränkekarte</a>
      </div>
      ${advTile()}${games}${bar}${hero("Heute", null)}${next}${rest}`;
  } else if (ph && ph.phase === "rueck") {
    const ev = ph.ev;
    html = `<div class="ph-block t-${ev.thema}" style="${phaseStyle(ev.th)}">
        <div class="ph-rueck"><small>${esc(ev.titel.join(" "))} · Endstand</small><h3>Danke fürs Kommen!</h3>
          <div class="ph-rn"><b id="phCount">–</b><span>Getränke über den Tresen</span></div>
          <p class="ph-lead" id="phLead"></p>
          ${ev.turnier ? `<div id="phChamp"></div>` : ""}
          ${ev.fotos ? `<a class="ph-btn" href="#fotos-${ev.id}">${ICON_CAM}Fotos vom Abend</a>` : `<p class="ph-note">${ICON_CAM}Fotos vom Abend folgen in der Fotowand.</p>`}
        </div>
      </div>
      ${!evA && pauseGross(tNow) ? advTile() + hero("Als Nächstes", null) : hero("Als Nächstes", null) + advTile()}${next}${games}${bar}${semester}${rest}`;
  } else {
    /* „Diese Woche“ nur, wenn der Abend wirklich in den nächsten Tagen ist (z. B. nicht in den Ferien) */
    const t0 = new Date(tNow); t0.setHours(0, 0, 0, 0);
    const tage = evA ? Math.round((new Date(evA.startDate).setHours(0, 0, 0, 0) - t0) / 864e5) : 0;
    const heroH = hero(tage < 7 ? "Diese Woche" : tage < 14 ? "Nächste Woche" : "Nächster Abend", null);
    html = !evA && pauseGross(tNow) ? `${advTile()}${heroH}${next}${games}${bar}${semester}${rest}`
      : `${heroH}${advTile()}${pauseKlein(tNow)}${next}${games}${bar}${semester}${rest}`;
  }
  if (typeof Casino !== "undefined" && Casino.aktiv()) html = Casino.tile() + html;
  g.innerHTML = html;
  advSiegStart();
  if (phSub) { phSub(); phSub = null; }
  if (ph && ph.phase !== "tag") phSub = Live.subscribe(phLive);
  Live.setMenu(ph && ph.phase === "live" ? 60000 : ph && ph.phase === "rueck" ? 30 * 60000 : 0);
  g.querySelectorAll("[data-share]").forEach((bt) => bt.addEventListener("click", () => shareWhatsApp(EVENTS[+bt.dataset.share])));
  tnHideIfEnded(g);
  if ($("phChamp")) {   /* ein einziger Lesezugriff */
    const fill = () => TStore.once().then((d) => { const st = tnState(d), el = $("phChamp"); if (!el || !st.champ) return;
      el.innerHTML = `<a class="ph-champ" href="#turnier"><span>🏆</span><span><small>Beerpong-Turniersieger</small><b>${esc(st.champ)}</b><em>Finale ${Math.max(...st.M.F.r.s)}:${Math.min(...st.M.F.r.s)} gegen ${esc(st.M.F.lose)}${st.M.P3.win ? ` · Platz 3: ${esc(st.M.P3.win)}` : ""}</em></span></a>`; }).catch(() => {});
    if (Live.remote || FB.off) fill(); else setTimeout(fill, 2500);
  }
  phSelfPick = false; renderPhSelf();
  updateTile();
  phaseTick();
  fillBest(g);
  g.querySelectorAll("[data-cal]").forEach((bt) => bt.addEventListener("click", (e) => { e.stopPropagation(); addToCalendar(EVENTS[+bt.dataset.cal]); }));
  g.querySelectorAll(".tile-ev, .hm-next").forEach((t) => {
    const ev = EVENTS[+t.dataset.ev];
    const layers = (SCENES[ev.thema] || sceneXmas)();
    const vb = t.classList.contains("hm-next") && SCENE_VB[ev.thema] && SCENE_VB[ev.thema].next;
    t.querySelectorAll(".tile-scene svg").forEach((svg, k) => { if (vb) svg.setAttribute("viewBox", vb); svg.innerHTML = prefixIds(layers[k], `mt${t.dataset.ev}l${k}_`); if (svg.pauseAnimations) svg.pauseAnimations(); });
    if (t.closest(".hm-hero")) fitHeroScene(t, ev);
    if (t.classList.contains("tile-nj")) NJ.mount(t);
    const openTile = () => {
      try { localStorage.setItem("exmaTileTapped", "1"); } catch {}
      location.hash = ev.id;
    };
    t.addEventListener("click", (e) => { if (e.target.closest("[data-stop]")) return; openTile(); });
    t.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openTile(); } });
  });
  fitMenu();
  watchAnim(g);
  dekoApply();
  fitTileTitles();
  tabSync();
}
function fitMenu() {
  document.querySelectorAll(".tile-title").forEach((el) => { if (!el.closest(".fw-mini")) fitTitle(el, el.closest(".hm-hero") ? (el.closest(".t-xmas") ? 84 : 58) : 34); });
  document.querySelectorAll(".hm-next h3").forEach((el) => {
    let fs = 24; el.style.fontSize = fs + "px";
    while (el.scrollWidth > el.clientWidth + 1 && fs > 13) { fs -= 1; el.style.fontSize = fs + "px"; }
  });
}
function setMenu(on) {
  app.classList.toggle("is-menu", on);
  if (!on) hideInstallTip();
  else { if (typeof showInstallTip === "function") setTimeout(() => showInstallTip(), 20000); }
  $("menu").setAttribute("aria-hidden", on ? "false" : "true");
  if (on) { document.querySelector('meta[name="theme-color"]').setAttribute("content", "#07060f"); requestAnimationFrame(fitTileTitles); fillBest(document); }
  else applyTheme(EVENTS[index]);
}

/* Verlauf: „Zurück“ führt immer dorthin, wo man herkam */
const navStack = [location.hash.slice(1)];
let navReplace = false;
function trackNav(id) {
  if (navReplace) { navStack[navStack.length - 1] = id; navReplace = false; return; }
  if (navStack.length > 1 && navStack[navStack.length - 2] === id) navStack.pop();
  else if (navStack[navStack.length - 1] !== id) navStack.push(id);
}
function goBack(fallback) {
  if (navStack.length > 1) history.back();
  else location.hash = fallback;
}

/* ================= Navigation ================= */
function show(detailOpen) {
  app.classList.toggle("is-detail", detailOpen);
  $("detail").setAttribute("aria-hidden", detailOpen ? "false" : "true");
  if (detailOpen) setTimeout(() => { const b = $("backBtn"); if (b) b.focus({ preventScroll: true }); }, 560);
}
function route() { if (location.hash !== "#casino") document.documentElement.classList.remove("cs-spiel"); routeInner(); afterRoute(); tabSync(); Fotos.strips(); fwCovers(); }
function routeInner() {
  const id = location.hash.slice(1);
  /* alte Links auf das frühere Karussell landen im Menü */
  if (id === "abende") { navReplace = true; location.replace("#"); return; }
  if (id !== "turnier" && id !== "turnier-team") tnStop();
  trackNav(id); Nutzung.seite(id);
  if (window.Silvester && Silvester.route(id)) return;
  if (id === "beerpong" || id === "beerpong2") { Bus.close(); Zapf.close(); Pol.close(); Game.open(id === "beerpong2" ? 2 : 1); return; }
  if (id === "busfahrer") { Game.close(); Zapf.close(); Pol.close(); Bus.open(); return; }
  if (id === "zapfmeister") { Game.close(); Bus.close(); Pol.close(); Zapf.open(); return; }
  if (id === "polnischen") { Game.close(); Bus.close(); Zapf.close(); Pol.open(); return; }
  Game.close(); Bus.close(); Zapf.close(); Pol.close();
  if (id === "ranking") { renderClub(); showClub(true); return; }
  showClub(false);
  if (id === "impressum" || id === "datenschutz") { renderLegal(id); show(true); return; }
  if (id === "paypal") { renderPay(); show(true); return; }
  if (id === "wuensche") { renderWishPage(); show(true); return; }
  if (id === "awareness") { setMenu(false); renderAwarenessPage(); show(true); return; }
  if (id === "abzeichen") { renderBadgePage(); show(true); return; }
  if (id.startsWith("fotos-")) { const ev = EVENTS.find((e) => "fotos-" + e.id === id); if (ev) { setMenu(false); renderFotoPage(ev); show(true); return; } }
  if (id === "team") { renderTeamPage(); show(true); return; }
  if (id === "advent") { setMenu(false); renderAdvent(); show(true); return; }
  if (id === "casino") { setMenu(false); Casino.open(); show(true); return; }
  if (id === "advent-team") { setMenu(false); renderAdventTeam(); show(true); return; }
  if (id === "abend-neu") { setMenu(false); renderAbendNeu(); show(true); return; }
  if (id === "casino-stat") { setMenu(false); renderCasinoStat(); show(true); return; }
  if (id === "nutzung") { setMenu(false); renderNutzungTeam(); show(true); return; }
  if (id === "turnier") { renderTurnier(); show(true); return; }
  if (id === "turnier-team") { renderTurnierAdmin(); show(true); return; }
  if (id === "fotowand") { setMenu(false); renderFotowand(); show(true); return; }
  if (id === "musik") { setMenu(false); renderMusikPage(); show(true); return; }
  if (id === "drinks") { setMenu(false); renderDrinksPage(); show(true); return; }
  if (id === "spiele") { setMenu(false); renderSpielePage(); show(true); return; }
  if (id === "ich") { setMenu(false); renderIchPage(); show(true); return; }
  if (id === "dj") { setMenu(false); renderDjPage(); show(true); return; }
  const i = EVENTS.findIndex((ev) => ev.id === id);
  /* Vorbei: Infos zum Abend braucht keiner mehr – direkt zu den Fotos */
  if (i >= 0 && isPast(EVENTS[i])) { navReplace = true; location.replace("#fotos-" + id); return; }
  if (i >= 0) {
    setMenu(false);
    if (i !== index) goTo(i, false);
    if (current !== EVENTS[i] || !app.classList.contains("is-detail")) renderDetail(EVENTS[i]);
    show(true);
    return;
  }
  show(false);
  setMenu(true);
}

/* ================= Schnellmenü unten (Glas-Leiste) und die Tab-Seiten Drinks · Spiele · Ich ================= */
const TAB_IDS = ["drinks", "spiele", "ich"];
const TAB_ICON = {
  start: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  drinks: '<path d="M5 4h14l-7 8zM12 12v7M8 20h8"/><path d="M16.5 4l2-2.5"/>',
  spiele: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.5" cy="11.2" r="1"/><circle cx="17.8" cy="13.6" r="1"/>',
  musik: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  ich: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13 7 21l5-2.5L17 21l-1.5-8"/>'
};
const TABS = [["start", "", "Start"], ["drinks", "drinks", "Drinks"], ["spiele", "spiele", "Spiele"], ["musik", "musik", "Musik"], ["ich", "ich", "Ich"]];
/* am Clubabend selbst (Beginn bis 1:30) sind Sauf-Ranking und PayPal wichtiger als die Spiele */
TAB_ICON.ranking = '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><path d="M5 21h14"/>';
TAB_ICON.paypal = '<path d="M7 21l2.2-14h5.3c2.7 0 4.2 1.5 3.7 4-.5 2.8-2.6 4.2-5.4 4.2h-2.3L9.6 21z"/><path d="M5.5 17.5L7.8 3h5.3c1.6 0 2.8.5 3.4 1.4"/>';
/* welcher Tab leuchtet bei welcher Seite */
function tabFor(id) {
  if (!id) return "start";
  if (["drinks", "paypal"].includes(id)) return "drinks";
  if (["spiele", "beerpong", "beerpong2", "busfahrer", "zapfmeister", "turnier"].includes(id)) return "spiele";
  if (["musik"].includes(id)) return "musik";
  if (["ich", "abzeichen"].includes(id)) return "ich";
  if (id === "advent" || id === "casino") return "start";
  return null;
}
const TAB_HIDE = ["team", "turnier-team", "advent-team", "abend-neu", "casino-stat", "nutzung", "dj", "polnischen"];
let tabMode = "", tabAva = "";
function tabbarRender() {
  const bar = $("tabbar"); if (!bar) return;
  const ph = clubPhase(), mode = ph && ph.phase === "live" ? "live" : "normal", av = avatarKey();
  if (mode === tabMode && av === tabAva) return;
  tabMode = mode; tabAva = av;
  const tab = ([k, h, t]) => `<a href="#${h}" data-tab="${k}">${k === "ich" && av ? `<span class="tab-ava">${avatarHTML()}</span>` : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TAB_ICON[k]}</svg>`}<span>${t}</span></a>`;
  bar.classList.toggle("live", mode === "live");
  if (mode === "live") {
    const T = Object.fromEntries(TABS.map((x) => [x[0], x]));
    bar.innerHTML = `<div class="tb-side l">${tab(T.start)}${tab(T.drinks)}</div>
      <a class="tb-fab" id="tbFab" href="${esc(CLUB.paypal)}" target="_blank" rel="noopener" aria-label="Mit PayPal bezahlen">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#003087" d="M7.5 21H4.3a.5.5 0 0 1-.5-.6L6.6 3.4A.8.8 0 0 1 7.4 2.7h6.1c3.3 0 5.3 1.7 4.8 4.9-.6 3.8-3.1 5.5-6.6 5.5H9.9a.8.8 0 0 0-.8.7z"/><path fill="#009cde" d="M19.3 7.9c-.7 3.9-3.3 5.7-6.9 5.7h-1.1a.8.8 0 0 0-.8.7l-1.1 6.8a.5.5 0 0 0 .5.6h2.8a.7.7 0 0 0 .7-.6l.6-3.8a.7.7 0 0 1 .7-.6h.5c3.1 0 5.4-1.3 6-4.9.3-1.6 0-2.9-.9-3.9z"/></svg>
        <span class="tb-fab-t">PayPal</span>
      </a>
      <div class="tb-side r">${tab(T.musik)}${tab(T.ich)}</div>`;
  } else bar.innerHTML = TABS.map(tab).join("");
  /* Start antippen, wenn man schon auf der Startseite ist: nach ganz oben */
  bar.querySelector('[data-tab="start"]').addEventListener("click", (e) => {
    if (!location.hash.slice(1)) { e.preventDefault(); $("menu").scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); }
  });
}
function tabbarInit() {
  if ($("tabbar")) return;
  app.insertAdjacentHTML("beforeend", `<nav class="tabbar" id="tabbar" aria-label="Schnellmenü"></nav>`);
  app.classList.add("has-tabbar");
  tabbarRender();
  /* Tastatur offen: Leiste weg, sonst verdeckt sie das Eingabefeld */
  document.addEventListener("focusin", (e) => { if (e.target.matches("input, textarea, select")) app.classList.add("kbd-open"); });
  document.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement || !document.activeElement.matches("input, textarea, select")) app.classList.remove("kbd-open"); }, 60));
  tabSync();
}
function tabSync() {
  const bar = $("tabbar"); if (!bar) return;
  tabbarRender();
  const id = location.hash.slice(1), on = tabFor(id);
  bar.querySelectorAll("[data-tab]").forEach((a) => { a.classList.toggle("on", a.dataset.tab === on); if (a.dataset.tab === on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const ich = bar.querySelector('[data-tab="ich"]'); if (ich) ich.classList.toggle("dot", !!store.get("exmaBadgeNew"));
  app.classList.toggle("tabbar-off", TAB_HIDE.includes(id));
  app.classList.toggle("tab-root", [...TAB_IDS, "musik"].includes(id));
}
/* welcher Abend gerade zählt: heute/live, sonst der nächste */
function drinksEvent() {
  const ph = clubPhase();
  if (ph && ph.ev && !isPast(ph.ev)) return { ev: ph.ev, label: ph.phase === "live" ? "Läuft gerade" : "Heute Abend" };
  const ev = EVENTS.find((e) => !isPast(e));
  return ev ? { ev, label: "Nächster Abend" } : null;
}
function renderDrinksPage() {
  const de = drinksEvent(), ev = de && de.ev, ph = clubPhase();
  const live = ph && ph.phase === "live";
  const hh = ev && ev.happyHour ? hhStatus(ev) : null;
  const hero = ev ? `<a class="tp-hero" href="#${ev.id}" aria-label="${esc(ev.titel.join(" "))} – Infos zum Abend">
      <div class="tile-scene" aria-hidden="true">${[0, 1, 2].map(() => `<svg viewBox="${(SCENE_VB[ev.thema] && SCENE_VB[ev.thema].fw) || "0 140 400 520"}" preserveAspectRatio="xMidYMid slice"></svg>`).join("")}</div>
      <div class="tp-hero-txt">
        <span class="tp-hero-lbl">${live ? '<i class="live-dot"></i>' : ""}${esc(de.label)}</span>
        <h2 class="tp-hero-t">${titleHTML(ev)}</h2>
        ${ev.untertitel ? `<p class="tp-hero-sub">${subHTML(ev)}</p>` : ""}
        <div class="tp-hero-row"><span>${esc(ev.wd)} ${esc(ev.dm)}</span><span>ab ${esc(ev.time)} Uhr</span>${hh && !hh.muted ? `<span class="hot">Happy Hour ${esc(ev.happyHour.von)}–${esc(ev.happyHour.bis)}</span>` : ""}</div>
      </div>
    </a>` : "";
  const blocks = ev ? drinkBlocks(ev) : drinkBlocks({ thema: "club" });
  pageShell("drinks-page" + (ev ? "" : " no-ev"), "Drinks", `
    ${hero}
    ${live ? `<a class="club-card" href="#ranking"><span class="club-card-live"><span class="live-dot"></span>Live</span><b>Sauf-Ranking</b><span>Trag ein, was du dir geholt hast</span><i>${ICON_ARROW}</i></a>` : ""}
    <div class="tp-drinks">${blocks}</div>
    <a class="pay-btn tp-pay" href="${esc(CLUB.paypal)}" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#003087" d="M7.5 21H4.3a.5.5 0 0 1-.5-.6L6.6 3.4A.8.8 0 0 1 7.4 2.7h6.1c3.3 0 5.3 1.7 4.8 4.9-.6 3.8-3.1 5.5-6.6 5.5H9.9a.8.8 0 0 0-.8.7z"/><path fill="#009cde" d="M19.3 7.9c-.7 3.9-3.3 5.7-6.9 5.7h-1.1a.8.8 0 0 0-.8.7l-1.1 6.8a.5.5 0 0 0 .5.6h2.8a.7.7 0 0 0 .7-.6l.6-3.8a.7.7 0 0 1 .7-.6h.5c3.1 0 5.4-1.3 6-4.9.3-1.6 0-2.9-.9-3.9z"/></svg>
      Mit PayPal bezahlen
    </a>`);
  if (!ev) return;
  /* Mottofarben und -schrift des Abends für die ganze Seite, Szene als Banner */
  const d = $("detail");
  d.classList.add("t-" + ev.thema);
  d.style.cssText = themeStyle(ev.th);
  const layers = (SCENES[ev.thema] || sceneXmas)();
  d.querySelectorAll(".tp-hero .tile-scene svg").forEach((svg, k) => { svg.innerHTML = prefixIds(layers[k], `dh${k}_`); });
  watchAnim(d);
  fitTitle(d.querySelector(".tp-hero-t"), 52);
}

const GAME_TABS = [
  { key: "beerpong", emo: "🏓", cls: "tile-game", name: "Beerpong", sub: "Becher treffen", art: () => gameDemo(), mine: () => { const b = parseInt(store.get("exmaBpBest") || "0", 10); return b ? `${b} Becher` : ""; } },
  { key: "busfahrer", emo: "🃏", cls: "tile-bus", name: "Busfahrer", sub: "Höher oder tiefer", art: () => busDemo(), mine: () => { const b = parseInt(store.get("exmaBusBest") || "0", 10); return b ? `${b} / 51` : ""; } },
  { key: "zapfmeister", emo: "🍺", cls: "tile-zapf", name: "Zapfmeister", sub: "Perfekt zapfen", art: () => zapfDemo(), mine: () => { const b = parseInt(store.get("exmaZapfBest") || "0", 10); return b ? `${(b / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Pkt.` : ""; } }
];
const GAME_VAL = { beerpong: (e) => e.cups, busfahrer: (e) => e.score, zapfmeister: (e) => e.score };
const gameFmt = (key, v) => BEST_SRC[key].fmt(key === "beerpong" ? { cups: v } : { score: v });
function renderSpielePage() {
  const tev = EVENTS.find((e) => e.turnier && !isPast(e));
  const tn = tev ? (tnOpen(tev) ? `<a class="tp-tn" href="#turnier"><span>🏆</span><span><b>Beerpong-Turnier</b><small>Gruppen, Spielplan &amp; Turnierbaum – live</small></span><i>${ICON_ARROW}</i></a>`
    : `<a class="tp-tn" href="#${tev.id}"><span>🏆</span><span><b>Beerpong-Turnier</b><small>${esc(tev.wd)} ${esc(tev.dm)} ab ${esc(tev.time)} Uhr · ${esc(tev.titel.join(" "))}</small></span><i>${ICON_ARROW}</i></a>`) : "";
  pageShell("spiele-page", "Spiele", `
    ${tn}
    ${GAME_TABS.map((g) => `<article class="tp-game">
      <a class="tile-btn ${g.cls} tp-art" href="#${g.key}" aria-label="${g.name} spielen">${g.key === "zapfmeister" && !isDezember() ? zapfSzene(true) : g.art()}<span class="tp-art-t"><b>${g.name}</b><small>${g.sub}</small></span></a>
      <div class="tp-lb">
        <div class="tp-lbh"><span>Top ${esc(monatName())}</span><span class="tp-at" data-at="${g.key}"></span></div>
        <div class="tp-rows" data-top="${g.key}">${skelRows(2)}</div>
        <div class="tp-you" data-you="${g.key}"></div>
        <div class="tp-foot"><button type="button" class="tp-prev" data-prev="${g.key}" aria-expanded="false">Vormonate <i aria-hidden="true">▾</i></button><span class="tp-plays">${g.key === "beerpong" ? `<a class="tp-play tp-two" href="#beerpong2">👥 Zu zweit</a>` : ""}<a class="tp-play" href="#${g.key}">Spielen ▸</a></span></div>
        <div class="tp-prevbox" data-prevbox="${g.key}" hidden></div>
      </div>
    </article>`).join("")}`);
  document.querySelectorAll("[data-prev]").forEach((b) => b.addEventListener("click", () => togglePrev(b)));
  watchAnim($("detail"));
  fillTops(0);
}
function fillTops(tries) {
  if (!Live.remote && !FB.off) { if (tries < 12) setTimeout(() => fillTops(tries + 1), 800); return; }
  document.querySelectorAll("[data-top]").forEach(async (el) => {
    const key = el.dataset.top, val = GAME_VAL[key];
    let l = [], best = null;
    try { [l, best] = await Promise.all([loadTop(key), loadTop(key, "alle", 1).then((x) => x[0] || null).catch(() => null)]); }
    catch { if (el.isConnected) el.innerHTML = `<p class="tp-wait">Gerade nicht erreichbar</p>`; return; }
    if (!el.isConnected) return;
    const top3 = l.slice(0, 3);
    el.innerHTML = top3.length ? top3.map((e, i) => `<p><em>${i + 1}</em><span>${esc(e.name)}${xlMark(e)}</span><small>${esc(BEST_SRC[key].fmt(e))}</small></p>`).join("")
      : `<p class="tp-wait">Platz 1 ist diesen Monat noch frei – hol ihn dir!</p>`;
    const at = document.querySelector(`[data-at="${key}"]`);
    /* Name kürzen, nie den Wert: sonst stand bei langen Namen und dreistelligen Rekorden (z. B. 129 Becher) nur „· …“ da */
    if (at) at.innerHTML = best ? `<span class="tp-at-n">👑 Allzeit <b>${esc(best.name)}${xlMark(best)}</b></span><span class="tp-at-v">· ${esc(BEST_SRC[key].fmt(best))}</span>` : "";
    const you = document.querySelector(`[data-you="${key}"]`); if (!you) return;
    const v = myMonat(key);
    if (v == null) { you.className = "tp-you off"; you.innerHTML = `<em>–</em><span class="tp-yava">${avatarHTML()}</span><b>Du</b><span class="tp-yv">noch kein Spiel im ${esc(monatName())}</span>`; return; }
    const above = l.filter((e) => val(e) > v).length, full = l.length >= 5 && v < val(l[4]);
    const rank = full ? "6+" : String(above + 1);
    you.className = "tp-you";
    you.innerHTML = `<em>${rank}</em><span class="tp-yava">${avatarHTML()}</span><b>Du</b><span class="tp-yv">${esc(gameFmt(key, v))}</span>`;
  });
}
async function togglePrev(btn) {
  const key = btn.dataset.prev, box = document.querySelector(`[data-prevbox="${key}"]`); if (!box) return;
  const open = box.hidden; box.hidden = !open; btn.setAttribute("aria-expanded", String(open));
  if (!open || box.dataset.done) return;
  const months = []; for (let m = monatPrev(monatKey()); m >= MONAT_START && months.length < 6; m = monatPrev(m)) months.push(m);
  if (!months.length) { box.innerHTML = `<p class="tp-wait">Die erste Monatswertung läuft gerade. Ab ${esc(monatName(monatKey(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1))))} stehen hier die Top 3 vom ${esc(monatName())}.</p>`; box.dataset.done = "1"; return; }
  box.innerHTML = `${skelRows(2)}`;
  const rows = [];
  for (const m of months) {
    let l = []; try { l = await loadTop(key, m, 3); } catch {}
    if (l.length) rows.push(`<div class="tp-pm"><b>${esc(monatName(m))}</b><span>${l.map((e, i) => `<i>${["🥇", "🥈", "🥉"][i]}</i>${esc(e.name)}${xlMark(e)} <small>${esc(BEST_SRC[key].fmt(e))}</small>`).join("")}</span></div>`);
  }
  box.innerHTML = rows.join("") || `<p class="tp-wait">Aus den Vormonaten gibt es noch keine Einträge.</p>`;
  box.dataset.done = "1";
}
/* Profilbild: eigenes Foto (verkleinert, nur auf dem Handy) oder ein Motiv aus der Auswahl */
const AVA_PRESETS = [["🍺", "#ffd25a", "#e08a12"], ["🍹", "#ff5fa2", "#ff9a3d"], ["🥂", "#f6e39a", "#c9a24a"], ["🎧", "#2d6bff", "#7c3aed"], ["🕺", "#ff2e88", "#7c3aed"], ["💃", "#ff4d6d", "#b0127a"],
  ["😎", "#2ff3e0", "#2d6bff"], ["🦄", "#f0abfc", "#7c3aed"], ["🐻", "#c98b2a", "#6b3a1e"], ["🔥", "#ffb347", "#ff2e88"], ["👑", "#ffd23f", "#ff8a3d"], ["🎲", "#5b8a3a", "#17885a"]];
const avatarKey = () => store.get("exmaAvatar") || "";
function avatarHTML() {
  const a = avatarKey(), name = playerName();
  if (a.startsWith("img:")) return `<img src="${a.slice(4)}" alt="">`;
  if (a.startsWith("emo:")) { const p = AVA_PRESETS[+a.slice(4)] || AVA_PRESETS[0]; return `<i style="background:linear-gradient(135deg,${p[1]},${p[2]})">${p[0]}</i>`; }
  return `<b>${esc((name || "?").trim().charAt(0).toUpperCase())}</b>`;
}
function avatarFromFile(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const S = 192, c = document.createElement("canvas"); c.width = c.height = S;
      const k = Math.min(img.naturalWidth, img.naturalHeight), x = (img.naturalWidth - k) / 2, y = (img.naturalHeight - k) / 2;
      c.getContext("2d").drawImage(img, x, y, k, k, 0, 0, S, S);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", .82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Bild")); };
    img.src = url;
  });
}
function renderIchPage() {
  const name = playerName(), mat = store.get("exmaMatrikel"), got = Badges.count(), N = Badges.list().length;
  const recent = Badges.recent(9).filter((id) => BADGE_LIST.some((b) => b.id === id));
  const best = GAME_TABS.map((g) => `<a class="tp-best" href="#${g.key}"><span class="tp-best-i ${g.cls}" aria-hidden="true">${g.emo}</span><b>${g.name}</b><em>${g.mine() ? esc(g.mine()) : "–"}</em></a>`).join("");
  pageShell("ich-page", "Ich", `
    <div class="tp-prof">
      <button type="button" class="tp-ava" id="tpAva" aria-label="Profilbild ändern">${avatarHTML()}<span class="tp-ava-cam" aria-hidden="true">${ICON_CAM}</span></button>
      <div><b id="tpName">${name ? esc(name) : "Noch ohne Namen"}</b>
        <span class="tp-tags">${mat ? `<span>Matrikel ${esc(String(mat).replace(/^M/i, ""))}</span>` : `<a href="#ranking">Matrikel wählen</a>`}<button type="button" id="tpEdit">Name ändern</button></span></div>
    </div>
    <div class="tp-avapick" id="tpAvaPick" hidden>
      <p>Profilbild wählen</p>
      <div class="tp-avagrid">${AVA_PRESETS.map((p, k) => `<button type="button" data-ava="emo:${k}" style="background:linear-gradient(135deg,${p[1]},${p[2]})" aria-label="Motiv ${p[0]}">${p[0]}</button>`).join("")}</div>
      <div class="tp-avaacts"><label class="tp-avafile">${ICON_CAM}Eigenes Foto<input type="file" accept="image/*" id="tpAvaFile"></label>${avatarKey() ? `<button type="button" data-ava="">Entfernen</button>` : ""}</div>
      <small>Dein Bild bleibt nur auf diesem Handy und wird nirgends hochgeladen.</small>
    </div>
    <form class="tp-nameform" id="tpForm" hidden><input id="tpInput" maxlength="16" autocomplete="nickname" placeholder="z. B. Lena M25" value="${esc(name)}"><button type="submit">Speichern</button></form>
    <div class="tp-stats"><div><b>${Badges.visits()}</b><small>Clubabende</small></div><div><b>${got}</b><small>Abzeichen</small></div><div><b>${Badges.runs()}</b><small>Runden gezockt</small></div></div>
    ${Push.karte()}
    <h3 class="tp-h">Deine Bestwerte</h3>
    <div class="tp-bests">${best}</div>
    <h3 class="tp-h">Zuletzt freigeschaltet</h3>
    ${recent.length ? `<div class="bdg-grid tp-bdg">${recent.map((id) => { const b = BADGE_LIST.find((x) => x.id === id);
      return `<button type="button" class="bdg" style="--tc:${BADGE_TIER[b.tier]}" data-b="${b.id}" aria-label="${esc(b.name)}">${Badges.chip(b.id)}<b>${esc(b.name)}</b></button>`; }).join("")}</div>`
      : `<p class="tp-empty">Noch keine Abzeichen – komm zum nächsten Clubabend oder zock eine Runde!</p>`}
    <a class="tp-all" href="#abzeichen">Alle Abzeichen ansehen <span>${got} / ${N}</span>${ICON_ARROW}</a>
    <p class="tp-note">Name, Bestwerte und Abzeichen sind nur auf diesem Handy gespeichert.</p>`);
  document.querySelectorAll(".ich-page [data-b]").forEach((b) => b.addEventListener("click", () => Badges.card(b.dataset.b, false)));
  Push.binden(renderIchPage);
  $("tpEdit").addEventListener("click", () => { const f = $("tpForm"); f.hidden = !f.hidden; if (!f.hidden) $("tpInput").focus(); });
  $("tpAva").addEventListener("click", () => { const p = $("tpAvaPick"); p.hidden = !p.hidden; });
  const setAva = (v) => { if (v) store.set("exmaAvatar", v); else { try { localStorage.removeItem("exmaAvatar"); } catch {} } renderIchPage(); tabSync(); };
  document.querySelectorAll("#tpAvaPick [data-ava]").forEach((b) => b.addEventListener("click", () => setAva(b.dataset.ava)));
  $("tpAvaFile").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { setAva("img:" + await avatarFromFile(f)); } catch { alert("Das Bild konnte nicht geladen werden."); }
  });
  $("tpForm").addEventListener("submit", (e) => { e.preventDefault(); const n = $("tpInput").value.trim().slice(0, 16); if (!n) return; setPlayerName(n); renderIchPage(); });
  Badges.art();
}
/* ================= Impressum & Datenschutz ================= */
function renderLegal(which) {
  current = null;
  const ev = EVENTS[index] || EVENTS[0];
  const adr = `${esc(CLUB.traeger)}<br>${CLUB.anschrift.map(esc).join("<br>")}`;
  const mail = `<a href="mailto:${esc(CLUB.email)}">${esc(CLUB.email)}</a>`;
  const d = $("detail");
  d.className = `view view-detail t-${ev.thema}`;
  d.style.cssText = themeStyle(ev.th);
  d.innerHTML = `
    <header class="d-head">
      <button class="back" id="backBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Zurück</button>
      <img class="logo" src="logo.png" alt="">
    </header>
    <nav class="jump" aria-label="Rechtliches">
      <button type="button" data-legal="impressum" aria-current="${which === "impressum"}">Impressum</button>
      <button type="button" data-legal="datenschutz" aria-current="${which === "datenschutz"}">Datenschutz</button>
    </nav>
    <div class="content legal">
      ${which === "impressum" ? `
      <h2 class="sec-title">Impressum</h2>
      <h3>Angaben gemäß § 5 DDG</h3>
      <p>${adr}</p>
      ${CLUB.vertreten ? `<p>Vertreten durch: ${esc(CLUB.vertreten)}</p>` : `<p>Vertreten durch die Clubleitung</p>`}
      <h3>Kontakt</h3>
      <p>E-Mail: ${mail}<br>Instagram: <a href="${esc(CLUB.instagram)}" target="_blank" rel="noopener">${esc(CLUB.handle)}</a></p>
      <h3>Inhalte und Links</h3>
      <p>Die Inhalte dieser App wurden mit Sorgfalt erstellt. Für Inhalte externer Seiten, auf die wir verlinken (z. B. Instagram, Google Formulare, PayPal), sind ausschließlich deren Betreiber verantwortlich.</p>
      <h3>Jugendschutz</h3>
      <p>${esc(KARTE.jugendschutz)}</p>
      ` : `
      <h2 class="sec-title">Datenschutz</h2>
      <p class="legal-lead">Kurz gesagt: Diese App setzt keine Cookies, nutzt kein Tracking und keine Analyse-Tools. Personenbezogene Daten fallen nur in dem Umfang an, der für den Abruf der Seite technisch nötig ist.</p>
      <h3>1. Verantwortlich</h3>
      <p>${adr}<br>E-Mail: ${mail}</p>
      <h3>2. Hosting und Server-Logfiles</h3>
      <p>Die App wird über GitHub Pages der GitHub, Inc. (USA) bereitgestellt. Beim Aufruf werden technisch notwendige Daten verarbeitet, insbesondere IP-Adresse, Datum und Uhrzeit, aufgerufene Seite sowie Browser- und Systeminformationen. Das dient der Auslieferung und der Sicherheit der App (Art. 6 Abs. 1 lit. f DSGVO). Dabei können Daten in die USA übermittelt werden. Weitere Informationen: <a href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">Datenschutzerklärung von GitHub</a>.</p>
      <h3>3. Schriftarten</h3>
      <p>Die verwendeten Schriftarten liegen auf dem Server der App selbst (Open-Font-License-Schriften). Dabei wird keine Verbindung zu Google oder anderen Schriftdiensten aufgebaut.</p>
      <h3>4. Speicherung auf Ihrem Gerät</h3>
      <p>Damit die App schnell lädt und auch offline funktioniert, legt Ihr Browser die Dateien der App (Texte, Bilder, Schriften) in einem lokalen Zwischenspeicher ab. Außerdem merkt sich die App auf Ihrem Gerät einige Einstellungen, etwa Ihre Matrikel, Ihre Rekorde in den Minispielen und den zuletzt eingegebenen Namen für die Bestenliste. Diese Angaben bleiben auf Ihrem Gerät und werden nicht an uns übertragen. Diese Speicherung ist für den von Ihnen gewünschten Dienst unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Sie können sie jederzeit über die Browser-Einstellungen löschen.</p>
      <h3>5. Externe Dienste und Links</h3>
      <p>Die App verlinkt auf Instagram, Google Formulare (Anmeldung zum Turnier) und PayPal. Kalender-Einträge und Bilder zum Teilen erstellt die App direkt auf Ihrem Gerät, dabei werden keine Daten an uns übertragen. Daten werden an diese Anbieter erst übertragen, wenn Sie den jeweiligen Link antippen. Ab dann gelten die Datenschutzbestimmungen des jeweiligen Anbieters. Für die Anmeldung über Google Formulare finden Sie die Hinweise direkt im Formular.</p>
      <h3>6. Sauf-Ranking, Bestenlisten und Wünsche (Google Firebase)</h3>
      <p>Für die gemeinsamen Zahlen, die Bestenlisten der Minispiele (Beerpong, Busfahrer, Zapfmeister und ein verstecktes Spiel) und die Wünsche nutzen wir Google Firebase (Google Ireland Limited). Die Daten werden in einem Rechenzentrum in Frankfurt am Main (Deutschland) gespeichert. Beim Öffnen der App lädt Ihr Browser die Firebase-Programmbibliothek von Google-Servern, dabei wird Ihre IP-Adresse übermittelt. Damit Einträge nicht beliebig oft gemacht werden können, erhält Ihr Gerät eine zufällige, anonyme Kennung (keine Anmeldung, kein Name). Gespeichert werden:</p>
      <p>· beim Eintragen eines Drinks: nur der Zeitpunkt Ihres letzten Eintrags zu dieser anonymen Kennung sowie die Erhöhung der Gesamtzähler (keine Angaben zu Ihrer Person);<br>· bei den Bestenlisten: der von Ihnen gewählte Name, Ihr Ergebnis (Beerpong: Becherzahl und Spielzeit; Busfahrer: Zahl der geschafften Karten; Zapfmeister: Punkte und Zahl der Gläser; verstecktes Spiel: Strecke und Zeit) und der Zeitpunkt;<br>· bei Wünschen: Ihr Wunsch und, falls angegeben, Name und Studiengang.</p>
      <p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (Betrieb der Funktionen) bzw. bei freiwilligen Angaben Art. 6 Abs. 1 lit. a DSGVO. Bestenliste und Wünsche löschen wir, sobald wir sie nicht mehr brauchen, spätestens zum Ende des Semesters. Google ist unter dem EU-US Data Privacy Framework zertifiziert. Weitere Informationen: <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener">Datenschutz bei Firebase</a>.</p>
      <p><b>Abzeichen:</b> Welche Abzeichen Sie freigeschaltet haben und die dafür nötigen Angaben (z. B. an welchen Clubabenden die App geöffnet war oder welche Matrikel an einem Abend vorne lag) werden ausschließlich lokal auf Ihrem Gerät gespeichert (Browser-Speicher) und nicht an uns oder Dritte übertragen. Sie können sie jederzeit löschen, indem Sie die Websitedaten im Browser löschen.</p>
      <p><b>Casino:</b> Wer im Casino mitspielt, steht mit dem gewählten Namen, Studiengang, Matrikel und Chip-Stand in der Rangliste. Außerdem zählt die App, wie gespielt wird (Spiel, Einsätze, Gewinne, genutzte Extras, Uhrzeit, Matrikel). Für die Auswertung werden Tages-Summen ohne Namen gespeichert. Zusätzlich wird pro Spieler ein Spielverlauf gespeichert (Start-Chips, Zu- und Abgänge, je Spiel Runden, Einsätze, Gewinne), um Manipulation zu erkennen. Beides sieht nur das Clubteam (Art. 6 Abs. 1 lit. f DSGVO). Auffällige Chip-Stände kann das Clubteam vom Gewinn ausschließen.</p>
      <p><b>Fotos der Clubabende:</b> Die Fotos eines Abends liegen in einem Ordner bei Google Drive (Google Ireland Limited). Wenn Sie die Fotos in der App ansehen, lädt Ihr Gerät die Bilder und die Liste der Fotos direkt von Servern von Google. Dabei wird Ihre IP-Adresse an Google übertragen. Wir erfahren nicht, wer welche Fotos ansieht. Wenn Sie auf einem Foto zu sehen sind und es entfernt haben möchten, tippen Sie im Vollbild auf „Entfernen lassen“ oder schreiben Sie an ${mail}. Wir löschen es umgehend (Art. 17 und Art. 21 DSGVO).</p>
      <p><b>Musikwünsche:</b> Wenn Sie am Clubabend einen Song wünschen, für einen Wunsch stimmen oder bei der Stimmung abstimmen, speichern wir Titel, Interpret, Albumbild-Adresse und die zufällige Kennung Ihres Geräts (kein Name, keine E-Mail) in unserer Datenbank (Google Firebase, Frankfurt). Die Wunschliste ist für alle Gäste sichtbar, ohne Angabe, wer gewünscht hat. Für die Songsuche wird Ihr Suchbegriff direkt an die iTunes-Suche von Apple (Apple Inc.) geschickt, dabei wird Ihre IP-Adresse an Apple übertragen; Albumbilder werden von Apple-Servern geladen.</p>
      <p><b>KI-Vorschläge (nur Clubteam):</b> Legt das Team in der App einen Abend an und nutzt dabei die KI-Vorschläge, werden Titel, Ideen und Getränkenamen an einen eigenen Dienst bei Cloudflare (Cloudflare, Inc., USA) geschickt und dort von einem KI-Modell verarbeitet. Zur Prüfung, ob die Anfrage vom Team kommt, wird der Anmeldeschlüssel des Teamkontos mitgeschickt. Daten von Gästen werden dabei nicht übertragen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO.</p>
      <p><b>Benachrichtigungen:</b> Nur wenn Sie auf der Ich-Seite „Benachrichtigungen erlauben“ antippen und zustimmen, meldet Ihr Browser die App bei Firebase Cloud Messaging (Google Ireland Limited) an. Dabei entsteht eine zufällige Empfangsadresse für Ihr Gerät, über die wir Hinweise zu Clubabenden schicken können. Damit diese Hinweise automatisch verschickt werden können (z. B. am Tag eines Clubabends oder bei einer Absage), speichern wir diese Adresse in Firebase – ohne Namen oder andere Angaben, wir erfahren also nicht, wer Sie sind. Den Versand übernimmt ein automatischer Ablauf bei GitHub (GitHub Inc., USA), der dafür auf diese Adressen zugreift. Ungültige Adressen löschen wir automatisch. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Abschalten können Sie die Benachrichtigungen jederzeit in den Einstellungen Ihres Handys bzw. Browsers.</p>
      <h3>7. Kontakt per E-Mail</h3>
      <p>Wenn Sie uns schreiben, verwenden wir Ihre Angaben nur, um Ihre Anfrage zu beantworten (Art. 6 Abs. 1 lit. f DSGVO), und löschen sie, wenn sie nicht mehr gebraucht werden.</p>
      <h3>8. Ihre Rechte</h3>
      <p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung Ihrer Daten sowie ein Widerspruchsrecht (Art. 15–21 DSGVO). Wenden Sie sich dafür an ${mail}. Außerdem können Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Sächsischen Datenschutz- und Transparenzbeauftragten.</p>
      <p>Ihre Daten von diesem Gerät (Name und Studiengang im Adventskalender, Casino-Stand, eigene Einträge in den Bestenlisten) können Sie hier selbst löschen. Die Lose im Adventskalender enthalten nur Zeiten und keinen Namen und bleiben bestehen, damit die Ziehung fair bleibt.</p>
      <button type="button" class="adv-btn" id="meineDaten" style="margin-top:6px">Meine Daten löschen</button>
      <p id="meineDatenMsg" style="margin-top:8px"></p>
      <p class="legal-date">Stand: Dezember 2026</p>
      `}
      <p class="foot">${esc(CLUB.name)} · ${esc(CLUB.sub)}</p>
    </div>`;
  $("backBtn").addEventListener("click", closeDetail);
  d.querySelectorAll("[data-legal]").forEach((b) => b.addEventListener("click", () => { navReplace = true; location.replace("#" + b.dataset.legal); }));
  const md = $("meineDaten");
  if (md) md.addEventListener("click", async () => {
    const msg = $("meineDatenMsg");
    if (md.dataset.ok !== "1") { md.dataset.ok = "1"; md.textContent = "Wirklich löschen? Nochmal tippen"; setTimeout(() => { md.dataset.ok = ""; md.textContent = "Meine Daten löschen"; }, 5000); return; }
    md.disabled = true; msg.textContent = "Lösche …";
    try {
      if (!FB.db || !FB.user) throw new Error("offline");
      const u = FB.user.uid;
      for (const p of ["adventName/" + u, "casino/" + u, "casinoTest/" + u, "casinoLog/" + u]) { try { await FB.db.doc(p).delete(); } catch {} }
      for (const c of ["beerpong", "busfahrer", "zapfmeister", "polnischen"]) {
        const q = await FB.db.collection(c).where("uid", "==", u).get();
        for (const x of q.docs) { try { await x.ref.delete(); } catch {} }
      }
      try { Object.keys(localStorage).filter((k) => /^exma(Casino|Adv|Leben)/i.test(k)).forEach((k) => localStorage.removeItem(k)); } catch {}
      msg.textContent = "Fertig. Deine Daten von diesem Gerät sind gelöscht.";
      md.style.display = "none";
    } catch { msg.textContent = "Das ging gerade nicht. Prüfe deine Verbindung und versuche es nochmal."; md.disabled = false; md.dataset.ok = ""; md.textContent = "Meine Daten löschen"; }
  });
  d.onscroll = null;
  d.scrollTop = 0;
  /* Geheim-Abzeichen: Datenschutz bis ganz unten gelesen (nicht beim bloßen Öffnen) */
  const end = which === "datenschutz" && d.querySelector(".legal-date"), t0 = Date.now();
  if (end) d.addEventListener("scroll", function f() {
    if (!end.isConnected) { d.removeEventListener("scroll", f); return; }
    if (Date.now() - t0 > 4000 && d.scrollTop > 300 && end.getBoundingClientRect().top < innerHeight) { Badges.unlock("kleingedr"); d.removeEventListener("scroll", f); }
  }, { passive: true });
}

function closeDetail() { goBack(""); }
window.addEventListener("hashchange", route);


/* ================= Kalender (Apple, Samsung, Google … über das Handy) und Teilen ================= */
const eventUrl = (ev) => location.origin + location.pathname + "#" + ev.id;
function eventText(ev) {
  const lines = [
    `${ev.titel.join(" ")} – ${ev.untertitel}`,
    `📅 ${ev.wdLong}, ${ev.dm} · ${ev.time} Uhr`,
    `📍 ${ev.ort}, ${CLUB.anschrift.join(", ")}`
  ];
  if (ev.ablauf && ev.ablauf.length > 1) lines.push(ev.ablauf.map((a) => a.abgesagt ? `${a.kurz || a.was} abgesagt` : `${a.zeit} ${a.kurz || a.was}`).join(" · "));
  if (ev.musik) lines.push(`🎧 ${ev.musik.zeit}${/uhr/i.test(ev.musik.zeit) ? "" : " Uhr"}: ${ev.musik.text}`);
  return lines.join("\n");
}
function icsText(ev) {
  const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const e = (t) => String(t).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const end = new Date(Math.min(ev.endDate, ev.startDate.getTime() + 8 * 3600e3));
  const title = `${ev.titel.join(" ")} – ${ev.untertitel} | ${CLUB.name}`;
  const raw = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ExMa Bar//App//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${ev.id}-${f(ev.startDate)}@exma-bar`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(ev.startDate)}`,
    `DTEND:${f(end)}`,
    `SUMMARY:${e(title)}`,
    `LOCATION:${e([ev.ort, ...CLUB.anschrift].join(", "))}`,
    `DESCRIPTION:${e(eventText(ev).replace(/^[^\n]*\n/, "") + "\n\nAlle Infos & App: " + eventUrl(ev))}`,
    `URL:${eventUrl(ev)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT3H", `DESCRIPTION:${e(title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"
  ];
  /* Zeilen nach 73 Byte umbrechen (Kalender-Standard) */
  const enc = new TextEncoder();
  const fold = (line) => {
    const out = []; let cur = "", n = 0;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      if (n + b > 73) { out.push(cur); cur = " "; n = 1; }
      cur += ch; n += b;
    }
    out.push(cur);
    return out.join("\r\n");
  };
  return raw.map(fold).join("\r\n") + "\r\n";
}
function addToCalendar(ev) {
  const ics = icsText(ev);
  const hint = $("calHint");
  if (isIOS) {
    /* iPhone/iPad: Safari öffnet den Termin direkt im Apple-Kalender („Hinzufügen“) */
    location.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
    return;
  }
  /* Android & PC: Termin-Datei laden – sie öffnet sich im Kalender des Geräts (Samsung, Google, Outlook …) */
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = `${ev.id}.ics`;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
  if (hint) { hint.hidden = false; hint.textContent = "Termin-Datei geladen – antippen und mit deinem Kalender öffnen."; }
}

/* Teilen: öffnet direkt WhatsApp mit Kontaktauswahl und fertigem Text samt Link */
function shareWhatsApp(ev) {
  Badges.unlock("einlader");
  const text = eventText(ev) + "\n\nAlle Infos, Drinks & App: " + eventUrl(ev);
  const url = "https://wa.me/?text=" + encodeURIComponent(text);
  const w = window.open(url, "_blank", "noopener");
  if (!w) location.href = url;
}

/* ================= Große Kachel: Hauptmotiv an die Kachelhöhe anpassen =================
   top = oberste Kante des Motivs, lip = Vorderkante des Pults (Koordinaten der Szene 400 × 760).
   Das Pult sitzt direkt über den Datums-Feldern, die Flasche möglichst unter dem Untertitel. */
const HERO_FIT = {};   /* je Motto: { layer, top, lip } – derzeit keins nötig */
function fitHeroScene(t, ev) {
  const f = HERO_FIT[ev.thema]; if (!f) return;
  const svg = t.querySelectorAll(".tile-scene svg")[f.layer]; if (!svg) return;
  const W = t.clientWidth, H = t.clientHeight; if (!W || !H) return;
  const span = f.lip - f.top;
  const s = Math.max(.5, Math.min(W / 400, (H - 300) / span));
  let lipY = H - 116;                                   /* knapp über den Datums-Feldern */
  if (lipY - span * s < 165) lipY = 165 + span * s;     /* Flasche nie in den Titel schieben */
  Object.assign(svg.style, { width: 400 * s + "px", height: 760 * s + "px", left: (W - 400 * s) / 2 + "px", right: "auto", top: lipY - f.lip * s + "px" });
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
}
let heroFitTimer = null;
addEventListener("resize", () => { clearTimeout(heroFitTimer); heroFitTimer = setTimeout(() => document.querySelectorAll(".hm-hero .tile-ev").forEach((t) => fitHeroScene(t, EVENTS[+t.dataset.ev])), 150); });

/* ================= Überschriften einzeilig einpassen (breite Club-Schrift) ================= */
function fitLine(el, min = 16) {
  if (!el || !el.isConnected) return;
  el.style.fontSize = "";
  let fs = parseFloat(getComputedStyle(el).fontSize), guard = 40;
  while (el.scrollWidth > el.clientWidth + 1 && fs > min && guard--) { fs -= 1; el.style.fontSize = fs + "px"; }
}
const fitTitles = (root) => root.querySelectorAll(".bp-card h3, .page-h").forEach((h) => fitLine(h, 16));
const watchOverlays = () => document.querySelectorAll(".bp-over").forEach((o) => new MutationObserver(() => { if (!o.hidden) requestAnimationFrame(() => fitTitles(o)); }).observe(o, { attributes: true, attributeFilter: ["hidden"], childList: true }));
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchOverlays); else watchOverlays();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitTitles(document));

/* ================= Spielername für alle Bestenlisten ================= */
const playerName = () => store.get("exmaPlayerName") || store.get("exmaZapfName") || store.get("exmaBusName") || "";
const setPlayerName = (n) => { store.set("exmaPlayerName", n); };

/* Top-10-Listen: 60 Sekunden auf dem Handy merken (mehrmals „Top 10“ tippen kostet nur einmal) */
[Top, BusTop, ZapfTop, PolTop].forEach((o) => {
  const list = o.list.bind(o), drop = () => { o._c = null; };
  /* Zeitraum (Monat oder „alle“) mitgeben und getrennt merken – sonst kam z. B. für „alle“ die Monatsliste zurück */
  o.list = async (scope = monatKey()) => {
    if (!Live.remote) return list(scope);
    if (o._c && o._c.s === scope && Date.now() - o._c.t < 60000) return o._c.l;
    const l = await list(scope); o._c = { t: Date.now(), s: scope, l }; return l;
  };
  ["add", "remove", "clear"].forEach((m) => { const f = o[m].bind(o); o[m] = async (...x) => { drop(); try { return await f(...x); } finally { drop(); } }; });
});

/* ================= Platz 1 unter den Minispiel-Kacheln ================= */
const BEST_SRC = {
  beerpong: { api: () => Top, col: "beerpong", field: "cups", fmt: (e) => `${e.cups} Becher` },
  busfahrer: { api: () => BusTop, col: "busfahrer", field: "score", fmt: (e) => `${e.score} / 51` },
  zapfmeister: { api: () => ZapfTop, col: "zapfmeister", field: "score", fmt: (e) => `${(e.score || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Pkt.` }
};
const BEST_TTL = 30 * 60 * 1000;   /* Rekorde höchstens alle 30 Minuten neu lesen (3 Spiele × 3 Lesezugriffe) */
/* scope: Monat „2026-11“ (Standard: laufender Monat) oder „alle“. Vergangene Monate ändern sich nicht mehr → dauerhaft gemerkt. */
async function loadTop(key, scope = monatKey(), n = 3) {   /* angezeigt werden höchstens 3 */
  const src = BEST_SRC[key], ck = `exmaBest2_${key}_${scope}`;   /* „2“: alte (leere) Zwischenstände von v103/v104 nicht mehr verwenden */
  if (!Live.remote) return (await src.api().list(scope)).slice(0, n);
  const past = scope !== "alle" && scope < monatKey();
  /* leere Liste nur 2 Minuten merken – vielleicht spielt gerade jemand die erste Runde */
  /* Zeit-Vorschau (?zeit=…) nie merken und nie Gemerktes nutzen: sonst steht dort ein Zeitstempel aus der „Zukunft“ und gilt tagelang als frisch */
  const alter = (c) => Date.now() - c.t;
  try { const c = !window.__zeitVorschau && JSON.parse(localStorage.getItem(ck) || "null");
    if (c && c.l && (past && c.l.length || (alter(c) >= 0 && alter(c) < (c.l.length ? BEST_TTL : 120000)))) return c.l; } catch {}
  const l = (await boardList(src.col, src.field, (x) => src.api().sort(x), () => [], scope, n)).slice(0, n).map(({ name, score, cups, ms, glasses, xl }) => ({ name, score, cups, ms, glasses, ...(xl ? { xl } : {}) }));
  if (!window.__zeitVorschau) try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), l })); } catch {}
  return l;
}
async function loadBest(key) { return (await loadTop(key))[0] || null; }
function fillBest(root) {
  if (!Live.remote && !FB.off) return;   /* Verbindung steht noch nicht fest: kommt gleich von selbst */
  root.querySelectorAll("[data-best]").forEach(async (el) => {
    const key = el.dataset.best;
    try {
      const e = await loadBest(key); if (!el.isConnected) return;
      el.innerHTML = e ? `${CROWN_MINI}<span><b>${esc(e.name)}${xlMark(e)}</b><em>${esc(BEST_SRC[key].fmt(e))}</em></span>` : `${CROWN_MINI}<span><b>1. Platz</b><em>noch frei</em></span>`;
      el.classList.add("on");
      /* lange Werte (z. B. „1.495,90 Pkt.“ oder „129 Becher“) etwas kleiner setzen statt mit „…“ abzuschneiden */
      requestAnimationFrame(() => el.querySelectorAll("em").forEach((x) => fitLine(x, 8)));
    } catch (e) { console.warn("Platz 1", key, e); el.innerHTML = `${CROWN_MINI}<span><b>Bestenliste</b><em>gerade offline</em></span>`; el.classList.add("on"); }
  });
}
const CROWN_MINI = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z" fill="currentColor"/></svg>`;
const clearBestCache = () => { ["beerpong", "busfahrer", "zapfmeister"].forEach((k) => ["alle", monatKey()].forEach((sc) => { try { localStorage.removeItem(`exmaBest2_${k}_${sc}`); } catch {} })); };
/* alte Zwischenspeicher-Einträge aufräumen */
try { Object.keys(localStorage).filter((k) => /^exmaBest_/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch {}
/* v112: Allzeit-Rekorde bei Gleichstand wurden falsch gewählt → gemerkte Allzeit-Werte einmal verwerfen */
try { if (localStorage.getItem("exmaBestFix") !== "112") { ["beerpong", "busfahrer", "zapfmeister"].forEach((k) => localStorage.removeItem(`exmaBest2_${k}_alle`)); localStorage.setItem("exmaBestFix", "112"); } } catch {}

/* ================= Eigene Seiten: Wünsche und Team ================= */
/* ================= Awareness ================= */
const ICON_AW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z"/><path d="M9.2 12.6l1.9 1.9 3.7-3.8"/></svg>`;
/* Satz, mit dem man am Tresen Hilfe holt – das ganze Team muss ihn kennen */
const AWARENESS = { satz: "Ich brauche Awareness" };
const AW_NUMMERN = [
  ["112", "Notruf", "Rettungsdienst & Feuerwehr"],
  ["110", "Polizei", "Wenn du bedroht wirst"],
  ["116016", "Hilfetelefon Gewalt gegen Frauen", "116 016 · rund um die Uhr, kostenlos, anonym"],
  ["08001239900", "Hilfetelefon Gewalt an Männern", "0800 123 99 00 · kostenlos"],
  ["08001110111", "Telefonseelsorge", "0800 111 0 111 · rund um die Uhr, kostenlos"],
  ["03012074182", "Heimwegtelefon", "030 120 74 182 · begleitet dich am Telefon nach Hause"]
];
function renderAwarenessPage() {
  pageShell("aw-page", "Awareness", `
    <section class="aw-hero">
      <span class="aw-hero-ico" aria-hidden="true">${ICON_AW}</span>
      <h3>Bei uns soll sich jede und jeder wohlfühlen.</h3>
      <p>Du fühlst dich unwohl, wirst bedrängt oder jemandem geht es nicht gut? Sag Bescheid – wir kümmern uns. Ohne Diskussion und ohne dass du dich erklären musst.</p>
    </section>
    <ol class="aw-steps">
      <li><b>Sprich uns an</b><span>Geh zum Tresen und sag: <q>${esc(AWARENESS.satz)}</q> Wir holen sofort jemanden vom Team und gehen mit dir an einen ruhigen Ort.</span></li>
      <li><b>Achte auf andere</b><span>Du siehst, dass jemand bedrängt wird oder es jemandem schlecht geht? Sprich die Person an oder hol uns dazu.</span></li>
      <li><b>Pass auf dein Getränk auf</b><span>Lass dein Glas nicht unbeobachtet. Wird dir plötzlich schwindelig oder komisch, sag sofort Bescheid.</span></li>
    </ol>
    <section class="aw-box">
      <h3>Bei uns gilt</h3>
      <div class="aw-rules"><span>Nein heißt Nein</span><span>Respekt vor allen</span><span>Kein Platz für Sexismus</span><span>Kein Platz für Rassismus</span><span>Kein Platz für Queerfeindlichkeit</span></div>
      <p>Wer das nicht respektiert, muss gehen.</p>
    </section>
    <section class="aw-box">
      <h3>Hilfe rund um die Uhr</h3>
      <div class="aw-tel">${AW_NUMMERN.map(([n, t, d], k) => `<a href="tel:${n}" class="${k < 2 ? "sos" : ""}"><b>${k < 2 ? n : ""}</b><span>${esc(t)}<small>${esc(d)}</small></span><em>Anrufen</em></a>`).join("")}</div>
    </section>
    <section class="aw-box">
      <h3>Lieber später erzählen?</h3>
      <p>Dir ist bei uns etwas passiert, das du lieber im Nachhinein meldest? Schreib uns – wir behandeln alles vertraulich.</p>
      <a class="aw-mail" href="mailto:${esc(CLUB.email)}?subject=${encodeURIComponent("Awareness")}">E-Mail an das Clubteam</a>
    </section>`);
}

function pageShell(cls, title, inner) {
  current = null;
  if (TAB_IDS.includes(location.hash.slice(1))) cls += " tab-page";
  const d = $("detail");
  d.className = "view view-detail clubby " + cls;
  d.style.cssText = themeStyle(THEMEN.club);
  d.innerHTML = `
    <header class="d-head">
      <button class="back" id="backBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Zurück</button>
      <img class="logo" src="logo.png" alt="">
    </header>
    <div class="club-wrap">
      <h2 class="page-h">${title}</h2>
      ${inner}
    </div>`;
  $("backBtn").addEventListener("click", closeDetail);
  d.onscroll = null; d.scrollTop = 0;
  requestAnimationFrame(() => fitLine(d.querySelector(".page-h"), 20));
}
function renderWishPage() {
  pageShell("wish-page", "Wünsche", `
      <section class="cbox wish" id="wishBox" aria-label="Wunsch abschicken">
        <p class="wish-intro">Was fehlt euch? Wünscht euch einen Specialdrink oder ein Motto für einen Clubabend.</p>
        <div id="wishForm">
          <div class="wish-toggle" role="group" aria-label="Art des Wunsches">
            <button type="button" data-type="Drink" aria-pressed="true">Specialdrink</button>
            <button type="button" data-type="Motto" aria-pressed="false">Motto</button>
          </div>
          <label for="wText" id="wLabel">Welchen Specialdrink sollen wir mixen?</label>
          <textarea id="wText" maxlength="400" placeholder="z. B. Blue Lagoon mit extra Eis"></textarea>
          <div class="two">
            <div><label for="wName">Name <small>(optional)</small></label><input id="wName" maxlength="60" autocomplete="name"></div>
            <div><label for="wStudy">Studiengang <small>(optional)</small></label><input id="wStudy" maxlength="60"></div>
          </div>
          <p class="hint">Name und Studiengang nur, falls wir Rückfragen haben.</p>
          <button class="send" id="wSend" type="button">Wunsch abschicken</button>
          <p class="err" id="wErr" hidden></p>
        </div>
      </section>`);
  document.querySelectorAll(".wish-toggle button").forEach((b) => b.addEventListener("click", () => setWishType(b.dataset.type)));
  $("wSend").addEventListener("click", sendWish);
  setWishType(wishType);
}
function renderTeamPage() {
  pageShell("team-page", "Team-Bereich", `<div id="teamArea" class="team-area"></div>`);
  renderTeam();
}
