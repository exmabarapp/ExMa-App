/* ExMa Royale – Casino (aus der Beta übernommen, v198). Vorerst nur über den Team-Bereich erreichbar (#casino), keine Kachel im Menü.
   Alles bleibt auf dem Handy (localStorage "exmaCasino"), nichts geht in die Datenbank. */
/* ===== ExMa Royale – Casino =====
   Beta: alles bleibt auf dem Handy (localStorage "exmaCasino"), nichts geht in die Datenbank.
   Chips: Abzeichen zählen grün 10, blau 25, rot 50, lila 100, gold 250 – mindestens 100.
   Unter 100? Am nächsten Tag wird auf 100 aufgefüllt. Neue Abzeichen bringen ihren Wert dazu.
   Spielschluss 20.1.2027 um 22 Uhr. Gleichstand: wer den Stand zuerst hatte, liegt vorn. */
const BETA = /betaveraion/i.test(location.pathname) || /[?&]beta\b/.test(location.search);
const Casino = (() => {
  const ENDE = new Date("2027-01-20T22:00:00+01:00");
  const WERT = { 0: 250, 1: 10, 2: 25, 3: 50, 4: 100 };
  /* Chipfarben = Farben der Abzeichen-Stufen (grün, blau, rot, lila, gold) */
  const FARBE = { 10: "#7bc86c", 25: "#4f7fe0", 50: "#ef6b5b", 100: "#8a6cf0", 250: "#f6c344" };
  const CNEU = { "#C8A951": "#f6c344", "#B00020": "#ef6b5b", "#243B53": "#4f7fe0", "#5b2a5e": "#8a6cf0", "#3f6b4f": "#7bc86c", "#2f6b4f": "#7bc86c", "#C01028": "#ef6b5b" };
  const CDUNKEL = { "#f6c344": "#b8890f", "#7bc86c": "#3f8a35", "#4f7fe0": "#2c4fa8", "#ef6b5b": "#b8392c", "#8a6cf0": "#5a3cc0" };
  /* Casino-Chip im Look der Abzeichen: Stufenfarbe mit dunklem Rand, helle Randstriche, in der Mitte eine cremefarbene
     Scheibe mit Ring, Rauten und dem Wert (Gold: dunkle Mitte). Ohne Wert: nur das Muster. */
  const chipInner = (c, wert) => {
    c = CNEU[c] || c;
    const t = wert === undefined || wert === null || wert === "" ? "" : String(wert), fs = t.length <= 2 ? 21 : t.length === 3 ? 16 : 12.5;
    const dunkel = CDUNKEL[c] || "#141a26";
    /* wie im Pokerkoffer, nur schlicht: sechs weiße Randfelder, vier Tropfen mit den Kartenfarben, Wert in der Mitte */
    const rand = [0, 60, 120, 180, 240, 300].map((w) => `<g transform="rotate(${w})"><path d="M-10.5 -47.6 A48.7 48.7 0 0 1 -2.5 -48.7 L-2 -39.5 A39.5 39.5 0 0 0 -8.5 -38.6Z M2.5 -48.7 A48.7 48.7 0 0 1 10.5 -47.6 L8.5 -38.6 A39.5 39.5 0 0 0 2 -39.5Z" fill="#fff"/></g>`).join("");
    const farben = [["♦", 0, "#c4122f"], ["♥", 90, "#c4122f"], ["♣", 180, "#151515"], ["♠", 270, "#151515"]].filter(([, w]) => !t || w % 180 === 0).map(([z, w, f]) =>
      `<path d="M0 -12 C-6 -18 -16 -23 -12 -31 C-8 -37 8 -37 12 -31 C16 -23 6 -18 0 -12Z" fill="#fff" transform="rotate(${w})"/>
       <text x="${[0, 25, 0, -25][w / 90]}" y="${[-25, 0, 25, 0][w / 90]}" text-anchor="middle" dominant-baseline="central" font-size="15" fill="${f}">${z}\uFE0E</text>`).join("");
    if (wert === null) return `<circle r="49" fill="${c}" stroke="${dunkel}" stroke-width="2"/>${rand}<circle r="36" fill="#fffdf6" stroke="${dunkel}" stroke-width="2.5"/>`;
    return `<circle r="49" fill="${c}" stroke="${dunkel}" stroke-width="1.6"/>${rand}
      <circle r="39.5" fill="${dunkel}" stroke="#fff" stroke-width="1.4"/>${farben}
      <circle r="${t ? 20 : 11}" fill="#fffdf6" stroke="${c}" stroke-width="2.6"/>
      ${t ? `<text y=".8" text-anchor="middle" dominant-baseline="central" font-family="Dela Gothic One, Arial Black, sans-serif" font-size="${fs}" fill="#141a26">${t}</text>` : ""}
      <path d="M-35 -26 A44 44 0 0 1 -9 -43" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".35"/>`;
  };
  const ch = (c, wert, cls = "") => `<svg class="chp${cls ? " " + cls : ""}" viewBox="-50 -50 100 100" aria-hidden="true">${chipInner(c, wert)}</svg>`;
  const KEY = "exmaCasino";
  const ROT = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const KESSEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K", "A"], SUITS = ["♠", "♥", "♦", "♣"];
  let S = null, view = "lobby", bet = 0, tip = "", tipCls = "";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const now = () => new Date(Date.now() + ((S && S.off) || 0));
  const tag = () => now().toLocaleDateString("sv-SE");
  const vorbei = () => now() >= ENDE;
  const rnd = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const fmt = (n) => fmtNum(Math.floor(n));
  /* ab 6 Stellen kurz (123,4K · 1M · 2,5B); immer abgerundet, damit nie mehr dasteht als da ist */
  const kurz = (n) => { if (n < 100000) return fmt(n);
    const [t, z] = n < 1e6 ? [1e3, "K"] : n < 1e9 ? [1e6, "M"] : n < 1e12 ? [1e9, "B"] : [1e12, "T"];
    return String(Math.floor(n / (t / 10)) / 10).replace(".", ",") + z; };

  function ownBadges() { try { return Object.keys(JSON.parse(localStorage.getItem("exmaBadges")) || {}); } catch { return []; } }
  function wert(id) {
    const m = /^(.+)-(\d)$/.exec(id);
    if (m && m[1] !== "high" && BADGE_STUFEN[m[1]]) return WERT[+m[2]] || 0;
    const b = Badges.BMAP[id]; return b && b.cat !== "Casino" ? (WERT[b.tier] || 0) : 0;   /* Casino-Abzeichen geben keine Chips */
  }
  /* Startet beim ersten Öffnen, rechnet neue Abzeichen und das Nachfüllen ein. Gibt Meldungen zurück. */
  function sync() {
    const ids = ownBadges(), msgs = [];
    if (!S) S = read();
    if (!S) {
      const sum = Math.max(100, ids.reduce((a, i) => a + wert(i), 0));
      S = { chips: sum, seen: ids, tag: tag(), qr: [], off: 0, at: Date.now(), saison: !window.__zeitVorschau && now() >= START ? "27" : "" };
      kb(); save(); msgs.push(`Willkommen! Deine Abzeichen sind ${fmt(sum)} Chips wert.`); return msgs;
    }
    if (S.off && !beta()) S.off = 0;
    /* Zum Start fangen alle neu an (Testchips verfallen). Nicht in der Zeit-Vorschau. */
    if (!window.__zeitVorschau && now() >= START && S.saison !== "27") {
      S.saison = "27"; S.rad = {}; S.chips = Math.max(100, ids.reduce((a, i) => a + wert(i), 0)); S.seen = ids; S.at = now().getTime(); S.kb = kbNeu(); save(); melden();
      msgs.push(`ExMa Royale ist offen: du startest mit ${fmt(S.chips)} Chips.`);
    }
    const neu = ids.filter((i) => !S.seen.includes(i));
    if (neu.length) { S.seen.push(...neu); const plus = neu.reduce((a, i) => a + wert(i), 0); if (plus && !vorbei()) { chips(plus); msgs.push(`Neues Abzeichen: +${fmt(plus)} Chips`); } }
    if (S.tag !== tag()) { S.tag = tag(); if (S.chips < 100 && !vorbei()) { kb().p += 100 - S.chips; S.chips = 100; S.at = now().getTime(); msgs.push("Neuer Tag: wieder aufgefüllt auf 100 Chips"); } }
    save(); return msgs;
  }
  /* Kontobuch zur Prüfung: Start, alle Zu- und Abgänge und die Runden je Spiel. Muss immer zum Chip-Stand passen. */
  const kbNeu = () => ({ s: S.chips, p: 0, m: 0, g: {} });
  const kb = () => S.kb || (S.kb = kbNeu());
  function kontobuch(spiel, e, a) {
    if (!S) return;
    const g = kb().g, x = g[spiel] || (g[spiel] = { r: 0, e: 0, a: 0, max: 0 });
    x.r++; x.e += e; x.a += a; x.max = Math.max(x.max, a - e); save();
  }
  function chips(d) { const k = kb(); if (d > 0) k.p += Math.floor(d); else k.m += Math.ceil(-d);
    S.chips = Math.min(1e15, Math.max(0, Math.floor(S.chips + d)));   /* 1e15 nur technisch, wie in firestore.rules */ S.at = now().getTime(); save(); melden();
    clearTimeout(highT); highT = setTimeout(() => Badges.hoch(S.chips), 6000); }
  let highT = 0;
  const abz = (id, ms) => setTimeout(() => Badges.unlock(id), ms || 0);

  /* ---------- Live-Rangliste über Firebase ----------
     Ein Dokument pro Gerät: casino/{uid} = { name, mat, chips, at }. Sparsam:
     - Schreiben höchstens alle 20 s (und sofort, wenn man die App verlässt), nur bei angemeldeten Spielern.
     - Lesen nur, wenn Lobby oder Rangliste offen sind, höchstens einmal pro Minute: Top 10 (10 Lesezugriffe)
       + zwei Zählabfragen (je 1 Lesezugriff) für „Platz X von N“.
     Vor dem Start (4.1.) landet alles in „casinoTest“, damit Testläufe nicht in der echten Liste stehen.
     Ab dem Start spielt das Clubteam (Team-Login) außer Konkurrenz und wird nicht eingetragen. */
  const START = new Date("2027-01-04T20:00:00+01:00");
  const CS_BED = `Veranstalter ist die ExMa Bar (Studentenclub der DHSN Glauchau). Teilnehmen dürfen alle Gäste ab 18 Jahren, das Clubteam spielt außer Konkurrenz. Die Teilnahme ist kostenlos, Chips haben keinen Geldwert und können nicht gekauft werden.
Zeitraum: 4.1.2027, 20 Uhr, bis 20.1.2027, 22 Uhr. Es gewinnen die höchsten Chip-Stände bei Spielschluss, bei Gleichstand, wer den Stand zuerst hatte.
Preise: 1. Platz 10er-Getränkekarte und Pokerset, 2. Platz 5er-Getränkekarte und Rouletteset, 3. Platz 3er-Getränkekarte und Beerpong-Set. Abholung im Club, keine Barauszahlung.
Ein Konto pro Person, echter Name. Das Clubteam kann auffällige Chip-Stände prüfen und bei Verdacht auf Manipulation oder mehrfache Teilnahme vom Gewinn ausschließen.`;
  /* Bonus-Regel: fair = Auszahlung ohne Bonus, plus = Gewinn ohne Bonus der Treffer. Wer (fast) nicht verlieren kann, bekommt keinen Bonus.
     Bei einem einzelnen Feld bleibt die Quote genau wie vorher. */
  const mitBonus = (fair, plus, bonus, einsatz) => Math.floor(fair + bonus * (plus > 0 ? Math.max(0, Math.min(1, (fair - einsatz) / plus)) : 0) + 1e-6);
  const col = () => (now() < START ? "casinoTest" : "casino");
  const live = { top: [], n: 0, ueber: 0, t: 0, ok: false };
  const istTeam = () => !!(FB.user && !FB.user.isAnonymous);
  const beta = () => BETA && (location.hostname === "localhost" || istTeam());
  const darfMelden = () => !window.__zeitVorschau && FB.ready && FB.user && S && S.name && S.ok && !vorbei() && !(now() >= START && istTeam());
  let meldeT = 0, gemeldet = -1;
  async function melden(sofort) {
    clearTimeout(meldeT);
    if (!darfMelden() || gemeldet === S.chips) return;
    if (!sofort) { meldeT = setTimeout(() => melden(true), 20000); return; }
    try {
      await FB.db.doc(`${col()}/${FB.user.uid}`).set({ name: S.name, stg: S.stg || "", mat: S.mat || "", chips: S.chips, at: FB.fv.serverTimestamp() });
      gemeldet = S.chips; live.t = 0;
      if (col() === "casino") { const k = kb(); await FB.db.doc(`casinoLog/${FB.user.uid}`).set({ s: k.s, p: k.p, m: k.m, g: k.g, chips: S.chips, at: FB.fv.serverTimestamp() }); }
    } catch (e) { console.warn("Casino melden", e); }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) melden(true); });
  const offen = () => location.hash === "#casino" && $("detail").classList.contains("casino-page");
  const stoert = () => !!(radOffen || $("csPop") || ($("csRegeln") && !$("csRegeln").hidden));
  async function ladeRang() {
    if (!FB.ready || Date.now() - live.t < 60000) return;
    live.t = Date.now();
    try {
      /* compat-SDK kennt kein count(): die ersten 50 laden und daraus Platz und Anzahl bestimmen */
      const snap = await FB.db.collection(col()).orderBy("chips", "desc").limit(50).get();
      const alle = snap.docs.map((d) => ({ id: d.id, n: d.get("name"), v: d.get("chips"), at: d.get("at") ? d.get("at").toMillis() : 0 }));
      live.top = alle.slice(0, 10);
      live.n = alle.length; live.ueber = alle.filter((x) => x.id !== FB.user.uid && x.v > S.chips).length; live.ok = true;
      if (view === "lobby" && offen()) { if (rangOffen && $("csRang") && !$("csRang").hidden) rangFuellen(); else if (!stoert()) render(); }
    } catch (e) { console.warn("Casino Rangliste", e); }
  }
  function rangliste() {
    const uid = FB.user && FB.user.uid;
    const all = live.top.filter((x) => x.id !== uid);
    all.push({ n: S.name || "Du", v: S.chips, at: S.at, me: true });
    all.sort((a, b) => b.v - a.v || a.at - b.at);
    return all;
  }
  const studiengang = () => { try { const m = Advent.me(); return (m && m.stg) || ""; } catch { return ""; } };
  const vorname = () => { try { const m = Advent.me(); return (m && m.name) || ""; } catch { return ""; } };
  const anzahl = () => Math.max(live.n + (darfMelden() && gemeldet < 0 ? 1 : 0), rangliste().length);
  const platz = () => live.ok ? live.ueber + 1 : rangliste().findIndex((x) => x.me) + 1;
  const AV = ["linear-gradient(90deg,#EFE3C1,#C8A951 40%,#B00020 80%,#7A0C2E)", "#243B53", "#7A0C2E", "#3f6b4f", "#5b2a5e", "#B00020", "#C8A951", "#243B53"];

  /* Kessel als Bild, Fach 0 oben */
  /* Kugel: mode "bahn" läuft außen auf dem Rand, "fach" liegt im Fach unter dem Zeiger */
  function rlBall(th, r) {
    const b = $("rlBall"); if (!b) return;
    const w = b.parentNode.offsetWidth, inner = (w - 16) / 2;
    const rad = r === "fach" ? inner * .83 : r === "bahn" ? inner + 4 : r(inner);
    b.style.transform = `rotate(${th}deg) translateY(${-rad}px)`;
  }
  function wheel(cls = "") {
    const n = 37, c = 100; let p = "";
    const P = (r, a) => `${(c + r * Math.sin(a)).toFixed(1)} ${(c - r * Math.cos(a)).toFixed(1)}`;
    KESSEL.forEach((z, i) => {
      const a0 = (i - .5) * 2 * Math.PI / n, a1 = (i + .5) * 2 * Math.PI / n, am = i * 2 * Math.PI / n;
      const col = z === 0 ? "#2f6b4f" : ROT.has(z) ? "#B00020" : "#141f2e";
      p += `<path d="M${P(96, a0)}A96 96 0 0 1 ${P(96, a1)}L${P(70, a1)}A70 70 0 0 0 ${P(70, a0)}Z" fill="${col}" stroke="#C8A951" stroke-width=".7"/>`;
      p += `<text x="${(c + 84 * Math.sin(am)).toFixed(1)}" y="${(c - 84 * Math.cos(am) + 3).toFixed(1)}" text-anchor="middle" font-size="8" font-weight="800" fill="#EFE3C1" transform="rotate(${(i * 360 / n).toFixed(1)} ${(c + 84 * Math.sin(am)).toFixed(1)} ${(c - 84 * Math.cos(am)).toFixed(1)})">${z}</text>`;
    });
    p += `<circle cx="100" cy="100" r="70" fill="#7A0C2E"/><circle cx="100" cy="100" r="44" fill="#243B53" stroke="#C8A951" stroke-width="2"/>`;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = (r) => (c + r * Math.sin(a)).toFixed(1), y = (r) => (c - r * Math.cos(a)).toFixed(1); p += `<line x1="${x(14)}" y1="${y(14)}" x2="${x(40)}" y2="${y(40)}" stroke="#C8A951" stroke-width="5" stroke-linecap="round"/>`; }
    p += `<circle cx="100" cy="100" r="12" fill="#C8A951"/>`;
    return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">${p}</svg>`;
  }


  /* Spiel-Icons in der Machart der Abzeichen */
  const ikonS = 'stroke="#1f2a44" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const medal = (inner, rim) => `<svg viewBox="-54 -54 108 108" class="cs-ic" aria-hidden="true"><circle r="47" fill="${rim || "#C8A951"}" stroke="#1f2a44" stroke-width="2.4"/><circle r="38" fill="none" stroke="#1f2a44" stroke-width="1.6" opacity=".45"/>${inner}</svg>`;
  const IK = {
    bj: () => medal(`<g ${ikonS}><rect x="-26" y="-30" width="34" height="48" rx="5" fill="#243B53" transform="rotate(-16 -9 -6)"/><rect x="-6" y="-28" width="34" height="48" rx="5" fill="#EFE3C1" transform="rotate(11 11 -4)"/></g><text x="12" y="6" text-anchor="middle" font-family="Dela Gothic One" font-size="26" fill="#C01028" transform="rotate(11 12 0)">21</text><text x="-16" y="-2" text-anchor="middle" font-family="Dela Gothic One" font-size="18" fill="#EFE3C1" transform="rotate(-16 -16 -6)">\u2660</text>`),
    pk: () => medal(`<g ${ikonS}><path d="M0 -34 C-16 -16 -30 -8 -30 6 C-30 18 -20 24 -11 20 C-8 18 -6 16 -5 13 L-9 32 L9 32 L5 13 C6 16 8 18 11 20 C20 24 30 18 30 6 C30 -8 16 -16 0 -34Z" fill="#243B53"/></g><g ${ikonS}><circle cx="-24" cy="-24" r="9" fill="#B00020"/><circle cx="24" cy="-24" r="9" fill="#C8A951"/></g>`),
    rl: () => {
      let seg = "";
      for (let i = 0; i < 12; i++) {
        const a0 = i * Math.PI / 6, a1 = (i + 1) * Math.PI / 6, f = i % 2 ? "#B00020" : "#15202f";
        const P = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
        seg += `<path d="M${P(38, a0)}A38 38 0 0 1 ${P(38, a1)}L${P(18, a1)}A18 18 0 0 0 ${P(18, a0)}Z" fill="${f}" stroke="#1f2a44" stroke-width="1.4"/>`;
      }
      return medal(`<circle r="38" fill="#7A0C2E" stroke="#1f2a44" stroke-width="2.4"/>${seg}<circle r="18" fill="#243B53" stroke="#1f2a44" stroke-width="2.4"/><path d="M0 -14 L0 14 M-14 0 L14 0" stroke="#C8A951" stroke-width="5" stroke-linecap="round"/><circle r="5" fill="#C8A951" stroke="#1f2a44" stroke-width="1.6"/><circle cx="0" cy="-28" r="6" fill="#fffaf0" stroke="#1f2a44" stroke-width="2"/>`);
    },
    kf: () => {
      let g = "";
      for (let r2 = 0; r2 < 2; r2++) for (let c = 0; c < 2; c++)
        g += `<rect x="${-34 + c * 35}" y="${-34 + r2 * 35}" width="33" height="33" rx="9" fill="${(r2 + c) % 2 === 0 ? "#C8A951" : "#EFE3C1"}" stroke="#1f2a44" stroke-width="2.4"/>`;
      return medal(`<circle r="40" fill="#7A0C2E"/>${g}<g transform="translate(17 17) scale(1.5)"><path d="M-9 2 L-9 -7 L-4 -2.5 L0 -8 L4 -2.5 L9 -7 L9 2 Z" fill="#243B53" stroke="#1f2a44" stroke-width="1.6" stroke-linejoin="round"/><rect x="-9" y="2" width="18" height="8" rx="3.5" fill="#243B53" stroke="#1f2a44" stroke-width="1.6"/><circle cx="-4" cy="5.5" r="1.6" fill="#C8A951"/><circle cx="4" cy="5.5" r="1.6" fill="#C8A951"/></g>`);
    },
    dc: () => {
      const d = (x, y, rot, pips, sz) => {
        const pos = pips === 2 ? [[-.26, -.26], [.26, .26]] : [[-.27, -.27], [.27, -.27], [0, 0], [-.27, .27], [.27, .27]];
        return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" rx="7" fill="#EFE3C1" stroke="#1f2a44" stroke-width="2.4"/>`
          + pos.map(([a, b2]) => `<circle cx="${(a * sz).toFixed(1)}" cy="${(b2 * sz).toFixed(1)}" r="2.6" fill="#B00020"/>`).join("") + `</g>`;
      };
      return medal(`<circle r="40" fill="#243B53"/>${d(-13, 6, -14, 5, 30)}${d(14, -4, 16, 2, 30)}<path d="M-34 -22 L-34 -40 M-38 -36 L-34 -41 L-30 -36" stroke="#C8A951" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 22 L34 40 M30 36 L34 41 L38 36" stroke="#EFE3C1" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="22" y="-24" text-anchor="middle" font-family="Dela Gothic One" font-size="20" fill="#C8A951">7</text>`);
    },
  };

  /* ---------- Bausteine ---------- */
  /* Bausteine für die Kachel-Bühne */
  const oK = (r, su, rot, x, y, z, w) => {
    w = w || 52; const red = su === "♥" || su === "♦";
    return `<span class="obj kart" style="left:${x}px;top:${y}px;--rot:${rot}deg;transform:rotate(${rot}deg);z-index:${z || 1}">
      <span style="display:block;width:${w}px;height:${Math.round(w * 1.44)}px;border-radius:7px;background:#EFE3C1;
      color:${red ? "#C01028" : "#243B53"};font:800 ${Math.round(w * .3)}px/1 var(--f-body);padding:6px 7px;box-sizing:border-box;
      box-shadow:0 10px 20px rgba(0,0,0,.55)">${r}<span style="display:block;text-align:right;font-size:${Math.round(w * .42)}px;
      margin-top:${Math.round(w * .42)}px">${su}</span></span></span>`;
  };
  const oP = (v) => [0,1,2,3,4,5,6,7,8].map((i) => `<i style="width:7px;height:7px;border-radius:50%;background:#B00020;place-self:center;visibility:${
    ({1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[v].includes(i) ? "visible" : "hidden")}"></i>`).join("");
  const oW = (v, x, y, rot, sz) => `<span class="obj wrf" style="left:${x}px;top:${y}px;--rot:${rot}deg;transform:rotate(${rot}deg);z-index:3">
    <span style="display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:${sz}px;height:${sz}px;
    border-radius:${Math.round(sz * .2)}px;background:linear-gradient(145deg,#fffaf0,#EFE3C1);padding:${Math.round(sz * .13)}px;
    box-sizing:border-box;box-shadow:0 10px 22px rgba(0,0,0,.55)">${oP(v)}</span></span>`;
  const oC = (c, x, y, sz, z, d) => `<span class="obj chip" style="left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;padding:0;border:0;background:none;border-radius:0;
    animation-delay:${d || 0}ms;z-index:${z || 2};filter:drop-shadow(0 7px 8px rgba(0,0,0,.5))">${ch(c)}</span>`;
  const oStack = (c, x, y, n, sz, d0) => Array.from({ length: n }, (_, i) => oC(c, x, y - i * 7, sz, 2 + i, (d0 || 0) + i * 90)).join("");
  const oIk = (k, x, y, rot, sz) => `<span class="obj" style="left:${x}px;top:${y}px;transform:rotate(${rot}deg);width:${sz}px;height:${sz}px;
    filter:drop-shadow(0 8px 16px rgba(0,0,0,.55))">${IK[k]().replace('class="cs-ic"', `style="width:${sz}px;height:${sz}px"`)}</span>`;

  /* ---------- Startseiten-Kachel: sichtbar vom Start bis Spielschluss ---------- */
  const aktiv = () => { const t = new Date(); return t >= START && t < ENDE; };
  function tile() {
    const lampen = Array.from({ length: 14 }, (_, i) => `<i style="left:${4 + i * 7.08}%;animation-delay:${(i % 3) * .4}s"></i>`).join("");
    return `<a class="cs-royal" href="#casino" aria-label="ExMa Royale Casino öffnen">
      <span class="strahlen" aria-hidden="true"></span>
      <span class="rad" aria-hidden="true">${wheel()}<span class="kugel"><i></i></span></span>
      <span class="chips" aria-hidden="true"><i>${ch(FARBE[250])}</i><i>${ch(FARBE[50])}</i><i>${ch(FARBE[100])}</i></span>
      <span class="lampen oben" aria-hidden="true">${lampen}</span><span class="lampen unten" aria-hidden="true">${lampen}</span>
      <span class="txt"><span class="kick">Das Casino ist offen</span><span class="ttl">ExMa<em>Royale</em></span>
        <span class="sub">5 Tische. Deine Abzeichen sind die Chips.</span>
        <span class="fuss"><span class="cta">Jetzt spielen</span><span class="bis">bis 20.1.</span></span></span>
      <span class="rbalken">${PODIUM}<b>Rangliste</b><em aria-hidden="true">›</em></span></a>`;
  }

  /* ---------- Seite ---------- */
  function luft() {
    const t = performance.now() / 1000;
    return `<span class="cs-luft" aria-hidden="true"><b style="animation-delay:${(-(t % 6)).toFixed(2)}s"></b>${Array.from({ length: 12 }, (_, i) => {
      const d = 9 + (i % 5) * 2;
      return `<i style="left:${(i * 37 + 7) % 96}%;animation-duration:${d}s;animation-delay:${(-((t + i * 3.1) % d)).toFixed(2)}s"></i>`;
    }).join("")}</span>`;
  }
  let letzterSpruch = "";
  const ZOOM = {};
  const UNTEN = {};                      /* Höhe des Bedienbereichs je Spiel und Bildschirm */
  function shell(title, inner) {
    const d = $("detail");
    d.className = "view view-detail casino-page";
    /* Während eines Spiels: Tab-Leiste ausblenden und alles kompakter, damit der Tisch ohne Scrollen aufs Handy passt */
    document.documentElement.classList.toggle("cs-spiel", location.hash === "#casino");
    d.style.cssText = "";
    const html = `<div class="cs-wrap cs-v-${view}">
      <header class="cs-head"><button class="cs-back" id="backBtn" type="button" aria-label="Zurück"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><b>${title}</b><span class="cs-bal" id="csBal">${kurz(S.chips)}</span></header>
      <span class="cs-dop" id="csDop" hidden><small>DOPPELT</small><b></b></span>
      ${inner}</div>`;
    /* Erklärfenster weg (z. B. Zurück im Browser): wartende Doppelt-Zeit jetzt starten */
    if (!radDreht) { if (radPause) { rad().dop = now().getTime() + radPause * 1000; radPause = 0; save(); } radOffen = false; }
    /* Hintergrund (Rad, Funken) bleibt stehen, sonst springt er bei jedem Tippen */
    const alt = d.querySelector(":scope > .cs-wrap");
    if (alt && d.querySelector(":scope > .cs-bgw")) alt.outerHTML = html; else d.innerHTML = `${wheel("cs-bgw")}${luft()}${html}`;
    /* Atmen und Blinzeln laufen weiter statt neu anzufangen; die Sprechblase ploppt nur bei neuem Spruch */
    const t = performance.now() / 1000;
    d.querySelectorAll(".cr-atem").forEach((e) => (e.style.animationDelay = `${-(t % 4.2)}s`));
    d.querySelectorAll(".cr-lid").forEach((e) => (e.style.animationDelay = `${-(t % 5.3)}s`));
    const blase = d.querySelector(".pk-sprech");
    if (blase) { if (blase.textContent === letzterSpruch) blase.style.animation = "none"; letzterSpruch = blase.textContent; }
    uhr();
    fit();
    $("backBtn").addEventListener("click", () => { if (radOffen) return radZu(); if (rangOffen) return rangZu(); if (view !== "lobby" && !busy) { view = "lobby"; tip = ""; render(); } else if (!busy) closeDetail(); });
  }
  /* Alles auf einen Bildschirm: quer auf flachen Handys zwei Spalten, sonst bei Bedarf das Ganze kleiner zoomen */
  const LINKS = { lobby: ".cs-hero,.cs-fuss", bj: ".bj-tisch", pk: ".pk-buehne,.cs-val,.pk-hand,.cs-msg", rl: ".rl-top,.cs-msg,.rl-chips,.cs-row", kf: ".cs-glass:first-of-type", dc: ".pl-kasten,.cs-msg" };
  const quer = () => innerWidth > innerHeight && innerHeight <= 560;
  function fit() {
    const d = $("detail"), w = d.querySelector(".cs-wrap"); if (!w) return;
    if (quer() && LINKS[view] && !w.classList.contains("quer")) {
      const L = document.createElement("div"), R = document.createElement("div"); L.className = R.className = "cs-col";
      const links = [...w.querySelectorAll(":scope > :is(" + LINKS[view] + ")")];
      [...w.children].forEach((c) => { if (!c.matches(".cs-head,.cs-pop,.cs-test")) (links.includes(c) ? L : R).appendChild(c); });
      w.append(L, R); w.classList.add("quer");
    }
    w.style.zoom = ""; w.style.maxWidth = "";
    if (view === "lobby") return;          /* die Lobby teilt sich die Höhe selbst auf (CSS) */
    const unten = w.querySelector(".cs-unten");
    if (unten) {
      const k = `${view}:${innerWidth}x${innerHeight}`;
      UNTEN[k] = Math.max(UNTEN[k] || 0, unten.offsetHeight);
      unten.style.minHeight = `${UNTEN[k]}px`;
    }
    const k = `${view}:${innerWidth}x${innerHeight}`;
    const hoehe = d.clientHeight; if (!hoehe || (w.scrollHeight <= hoehe && !ZOOM[k])) return;
    w.style.maxWidth = w.offsetWidth + "px";
    /* einmal verkleinert bleibt verkleinert: der Tisch soll während der Runde nicht die Größe wechseln */
    let z = Math.min(ZOOM[k] || 1, Math.max(.5, hoehe / w.scrollHeight));
    for (let i = 0; i < 8; i++) { w.style.zoom = z; if (d.scrollHeight <= d.clientHeight + 1 || z <= .5) break; z -= .025; }
    ZOOM[k] = +w.style.zoom;
  }
  let warQuer = quer();
  addEventListener("resize", () => {
    if (!offen()) return;
    const q = quer();
    if (q !== warQuer && !busy && !stoert()) { warQuer = q; render(); } else fit();
  });
  let busy = false;
  function toast(t) { const el = document.createElement("div"); el.className = "cs-toast"; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2800); }
  const msg = () => `<p class="cs-msg ${tipCls}" id="csMsg">${tip}</p>`;
  function say(t, c = "") { tip = t; tipCls = c; }

  function render() {
    sync().forEach(toast);
    bet = Math.min(bet, S.chips);
    ({ lobby, bj: rBj, pk: rPk, rl: rRl, kf: rKf, dc: rDc })[view]();
    const d = $("detail"); d.scrollTop = view === "lobby" ? d.scrollTop : 0;
  }

  /* ---------- Tische mit Stühlen und Leuten ---------- */
  const TL = (/[?&]tische=([1-4])/.exec(location.search) || [])[1] || "4";
  const HAUT = ["#e8b98f", "#c98c5c", "#8d5a3b", "#f0cfae", "#6b4328"];
  const SHIRT = ["#C8A951", "#B00020", "#243B53", "#5b2a5e", "#2f6b4f", "#EFE3C1"];
  /* Ein Stuhl von oben: Lehne plus Sitz */
  const stuhl = (x, y, rot) => `<span class="st" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${rot}deg)">
    <i class="lehne"></i><i class="sitz"></i></span>`;
  /* Ein Gast von oben: Kopf und Schultern */
  const gast = (x, y, rot, i) => `<span class="ga" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${rot}deg)">
    <i class="schulter" style="background:${SHIRT[i % SHIRT.length]}"></i><i class="kopf" style="background:${HAUT[i % HAUT.length]}"></i></span>`;
  /* Plätze rund um einen runden Tisch */
  const rundePlaetze = (cx, cy, rad, n, belegt, seed) => {
    let o = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2, g = Math.sin(seed * 9 + i * 2.3) > -0.2 && i < belegt;
      const x = cx + rad * Math.cos(a), y = cy + rad * Math.sin(a), rot = (a * 180 / Math.PI) + 90;
      o += stuhl(x, y, rot) + (g ? gast(cx + (rad + 3) * Math.cos(a), cy + (rad + 3) * Math.sin(a), rot, i + seed) : "");
    }
    return o;
  };
  /* Plätze an einer langen Tischkante */
  const langePlaetze = (x0, x1, yO, yU, n, belegt) => {
    let o = "", k = 0;
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + .5)) / n;
      o += stuhl(x, yO, 180) + (k++ < belegt ? gast(x, yO - 2, 180, i) : "");
      o += stuhl(x, yU, 0) + (k++ < belegt ? gast(x, yU + 2, 0, i + 3) : "");
    }
    return o;
  };
  /* Kleines Zubehör auf dem Filz */
  const miniKarte = (x, y, rot, red) => `<span class="mk" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${rot}deg);
    color:${red ? "#C01028" : "#243B53"}">${red ? "♥" : "♠"}</span>`;
  const miniWrf = (x, y, rot) => `<span class="mw" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${rot}deg)">
    <i></i><i></i><i></i></span>`;
  const miniChip = (c, x, y, sz) => `<span class="mc" style="left:${x}px;top:${y}px;width:${sz}px;height:${sz}px">${ch(c)}</span>`;
  const miniRad = (x, y, sz) => `<span class="mr" style="left:${x}px;top:${y}px;width:${sz}px;height:${sz}px">${wheel(null, false)}</span>`;
  const miniDeckel = (x, y) => `<span class="md" style="left:${x}px;top:${y}px"><i></i><i></i><i></i><i></i></span>`;
  const ZEUG = {
    bj: (cx, cy) => miniKarte(cx - 20, cy, -12, false) + miniKarte(cx - 2, cy - 2, 8, true) + miniChip("#C8A951", cx + 20, cy, 13),
    pk: (cx, cy) => miniKarte(cx - 24, cy + 2, -20, false) + miniKarte(cx - 6, cy - 3, -4, true) + miniKarte(cx + 12, cy + 1, 13, true)
      + miniChip("#B00020", cx + 32, cy + 2, 12),
    rl: (cx, cy) => miniRad(cx - 40, cy - 17, 34) + miniChip("#243B53", cx + 4, cy - 2, 13) + miniChip("#C8A951", cx + 20, cy + 3, 13),
    kf: (cx, cy) => miniDeckel(cx - 30, cy - 15) + miniChip("#5b2a5e", cx + 14, cy, 13) + miniChip("#C8A951", cx + 30, cy + 2, 12),
    dc: (cx, cy) => miniWrf(cx - 16, cy - 2, -14) + miniWrf(cx + 6, cy + 2, 12) + miniChip("#2f6b4f", cx + 30, cy, 12),
  };

  /* ---------- Filzgrafik je Tisch (120x120) ---------- */
  const aOL = "#1f2a44", aCR = "#EFE3C1", aGD = "#C8A951", aRD = "#C01028", aNV = "#243B53";
  const aKarte = (x, y, rot, rg, su, red, w) => {
    w = w || 21; const h = w * 1.42, f = red ? aRD : aNV;
    return `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2.6" fill="${aCR}" stroke="${aOL}" stroke-width="1.1"/>
      <text x="${-w / 2 + 2.2}" y="${-h / 2 + 7.4}" font-family="Dela Gothic One" font-size="6.6" fill="${f}">${rg}</text>
      <text x="0" y="${h / 2 - 3.4}" text-anchor="middle" font-size="9.5" fill="${f}">${su}</text></g>`;
  };
  const aChip = (x, y, c, rr) => {
    rr = rr || 7;
    return `<g transform="translate(${x} ${y}) scale(${(rr / 48).toFixed(4)})">${chipInner(c)}</g>`;
  };
  const aWuerfel = (x, y, rot, pips, sz) => {
    const P = { 1: [[0, 0]], 2: [[-.26, -.26], [.26, .26]], 3: [[-.27, -.27], [0, 0], [.27, .27]],
      4: [[-.26, -.26], [.26, -.26], [-.26, .26], [.26, .26]],
      5: [[-.27, -.27], [.27, -.27], [0, 0], [-.27, .27], [.27, .27]] }[pips];
    return `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" rx="${sz * .22}" fill="${aCR}" stroke="${aOL}" stroke-width="1.3"/>`
      + P.map(([a, b]) => `<circle cx="${(a * sz).toFixed(1)}" cy="${(b * sz).toFixed(1)}" r="${sz * .09}" fill="${aRD}"/>`).join("") + `</g>`;
  };
  const aBogen = (id, txt, d, size) => `<path id="${id}" d="${d}" fill="none"/>
    <text font-family="Dela Gothic One" font-size="${size || 7.2}" fill="${aGD}" letter-spacing=".8">
      <textPath href="#${id}" startOffset="50%" text-anchor="middle">${txt}</textPath></text>`;
  const aSvg = (inner) => `<svg viewBox="0 0 120 120" style="width:100%;height:100%;display:block" aria-hidden="true">${inner}</svg>`;

  const FILZ = {
    /* Blackjack: zwei große Karten, Ass und König – also 21 */
    /* Blackjack: Pik-Ass und Herz-Bube, also 21 */
    bj: () => {
      const blatt = (w, h) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" fill="${aCR}" stroke="${aOL}" stroke-width="1.6"/>`;
      const pik = (sz, f) => `<path d="M0 ${-sz * .62} C${-sz * .54} ${-sz * .1}, ${-sz * .74} ${sz * .2}, ${-sz * .3} ${sz * .32}
        C${-sz * .14} ${sz * .36}, ${-sz * .05} ${sz * .3}, ${-sz * .03} ${sz * .2} L${-sz * .17} ${sz * .62} L${sz * .17} ${sz * .62}
        L${sz * .03} ${sz * .2} C${sz * .05} ${sz * .3}, ${sz * .14} ${sz * .36}, ${sz * .3} ${sz * .32}
        C${sz * .74} ${sz * .2}, ${sz * .54} ${-sz * .1}, 0 ${-sz * .62}Z" fill="${f}"/>`;
      const herz = (sz, f) => `<path d="M0 ${sz * .52} C${-sz * .9} ${-sz * .05}, ${-sz * .42} ${-sz * .62}, 0 ${-sz * .22}
        C${sz * .42} ${-sz * .62}, ${sz * .9} ${-sz * .05}, 0 ${sz * .52}Z" fill="${f}"/>`;
      /* Pik-Ass mit Schnörkeln */
      const ass = `<g transform="translate(40 58) rotate(-15)">${blatt(48, 68)}
        <g transform="translate(0 0)">${pik(34, aNV)}
          <g transform="translate(0 -2)">${pik(15, aCR)}</g>
          <path d="M-13 13 C-18 8, -16 1, -9 -2" fill="none" stroke="${aNV}" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M13 13 C18 8, 16 1, 9 -2" fill="none" stroke="${aNV}" stroke-width="1.8" stroke-linecap="round"/></g>
        <g transform="translate(-18 -25)"><text y="0" font-family="Dela Gothic One" font-size="9" fill="${aNV}">A</text>
          <g transform="translate(2.6 7)">${pik(8, aNV)}</g></g>
        <g transform="translate(18 25) rotate(180)"><text y="0" font-family="Dela Gothic One" font-size="9" fill="${aNV}">A</text>
          <g transform="translate(2.6 7)">${pik(8, aNV)}</g></g></g>`;
      /* Herz-Bube als Hofkarte, oben und unten gespiegelt */
      const figur = `<g><path d="M-13 -2 L13 -2 L10 -20 L-10 -20Z" fill="${aRD}" stroke="${aOL}" stroke-width="1.2"/>
        <circle cy="-24" r="6.6" fill="#e8b98f" stroke="${aOL}" stroke-width="1.2"/>
        <path d="M-7.6 -29 L-6 -35 L-2.6 -31 L0 -37 L2.6 -31 L6 -35 L7.6 -29Z" fill="${aGD}" stroke="${aOL}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M-9 -4 L9 -4" stroke="${aOL}" stroke-width="1.1"/>
        <g transform="translate(0 -10)">${herz(9, aCR)}</g></g>`;
      const bube = `<g transform="translate(82 52) rotate(13)">${blatt(48, 68)}
        <g transform="translate(0 -2)">${figur}</g>
        <g transform="translate(0 2) rotate(180)">${figur}</g>
        <path d="M-22 0 L22 0" stroke="${aOL}" stroke-width="1.1" opacity=".5"/>
        <g transform="translate(-18 -25)"><text y="0" font-family="Dela Gothic One" font-size="9" fill="${aRD}">B</text>
          <g transform="translate(2.6 6)">${herz(8, aRD)}</g></g>
        <g transform="translate(18 25) rotate(180)"><text y="0" font-family="Dela Gothic One" font-size="9" fill="${aRD}">B</text>
          <g transform="translate(2.6 6)">${herz(8, aRD)}</g></g></g>`;
      return aSvg(bube + ass);
    },
    pk: () => aSvg(`${[[30, 72, -36, 0], [45, 61, -18, 2], [60, 57, 0, 5], [75, 61, 18, 3], [90, 72, 36, 4]].map(([x, y, r, i]) =>
        `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-13" y="-18" width="26" height="36" rx="4" fill="#EFE3C1" stroke="#1f2a44" stroke-width="1.8"/>${symBild(i, 20).replace(/style="[^"]*"/, 'x="-10" y="-10" width="20" height="20"')}</g>`).join("")}
      ${aChip(44, 102, aGD, 8)}${aChip(60, 105, aRD, 8)}${aChip(76, 102, "#5b2a5e", 8)}`),
    /* Roulette: der Tisch ist das Rad */
    rl: () => aSvg(`<svg x="4" y="4" width="112" height="112" viewBox="0 0 200 200">${wheel(23, true)}</svg>
      <circle cx="94" cy="41" r="5.4" fill="#fffaf0" stroke="${aOL}" stroke-width="1.1"/>`),
    /* Diamantenfeld: grüne Diamanten, in der Mitte eine Bombe */
    kf: () => {
      let g = "";
      for (let i = 0; i < 9; i++) {
        const x = 29 + (i % 3) * 31, y = 29 + Math.floor(i / 3) * 31;
        if (i === 4) {
          g += `<circle cx="${x}" cy="${y}" r="14" fill="${aNV}" stroke="${aOL}" stroke-width="1.5"/><g transform="translate(${x} ${y}) scale(1.6)"><circle cy="1.2" r="4.6" fill="#15171c"/><rect x="-1.6" y="-5.4" width="3.2" height="2.6" rx=".6" fill="#3a3f4a"/><path d="M0 -5.4 q1.5-2.2 3.4-1.6" fill="none" stroke="#C8A951" stroke-width=".9"/><circle cx="3.8" cy="-7.2" r="1.1" fill="#f28c28"/><circle cx="-1.6" cy="-.4" r="1.1" fill="#fff" opacity=".5"/></g>`;
        } else if (i === 8 || i === 0) {
          g += `<circle cx="${x}" cy="${y}" r="14" fill="${aCR}" stroke="${aOL}" stroke-width="1.5"/><g transform="translate(${x} ${y}) scale(1.6)"><path d="M-6 -3 L-3 -6 H3 L6 -3 L0 6Z" fill="#2fbf71" stroke="#0f5132" stroke-width="1"/><path d="M-6 -3 H6 M-3 -6 L-1.5 -3 L0 6 L1.5 -3 L3 -6" fill="none" stroke="#c9f7dc" stroke-width=".7"/></g>`;
        } else {
          g += `<circle cx="${x}" cy="${y}" r="14" fill="${aCR}" stroke="${aOL}" stroke-width="1.5"/>
            <circle cx="${x}" cy="${y}" r="8.6" fill="none" stroke="${aGD}" stroke-width="1.6"/>`;
        }
      }
      return aSvg(g);
    },
    /* Plinko: Nadelpyramide, Kugel und Fächer */
    dc: () => aSvg(`${[0, 1, 2, 3, 4].map((r) => Array.from({ length: r + 3 }, (_, j) => `<circle cx="${60 + (j - (r + 2) / 2) * 15}" cy="${22 + r * 14}" r="3.4" fill="${aCR}"/>`).join("")).join("")}
      <circle cx="67" cy="41" r="8" fill="${aGD}" stroke="${aOL}" stroke-width="2"/>
      ${["#e0103c", "#fb7322", "#ffc400", "#fb7322", "#e0103c"].map((f, k) => `<rect x="${13 + k * 19}" y="90" width="17" height="18" rx="4" fill="${f}" stroke="${aOL}" stroke-width="1.6"/>`).join("")}`),
    /* Rangliste: Pokal über dem Treppchen */
    rang: () => aSvg(`
      <g transform="translate(60 38)">
        <path d="M-15 -16 L15 -16 L13 2 Q13 11 0 13 Q-13 11 -13 2Z" fill="${aGD}" stroke="${aOL}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M-15 -13 h-7 a7 7 0 0 0 7 11" fill="none" stroke="${aOL}" stroke-width="1.8"/>
        <path d="M15 -13 h7 a7 7 0 0 1 -7 11" fill="none" stroke="${aOL}" stroke-width="1.8"/>
        <rect x="-3.4" y="12" width="6.8" height="7" fill="${aGD}" stroke="${aOL}" stroke-width="1.6"/>
        <rect x="-11" y="18" width="22" height="5.6" rx="2" fill="${aGD}" stroke="${aOL}" stroke-width="1.6"/>
        <path d="M-6 -9 L0 -4 L6 -12" fill="none" stroke="${aOL}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g>
        <rect x="14" y="80" width="28" height="26" rx="2" fill="${aCR}" stroke="${aOL}" stroke-width="1.7"/>
        <rect x="46" y="68" width="28" height="38" rx="2" fill="${aGD}" stroke="${aOL}" stroke-width="1.7"/>
        <rect x="78" y="88" width="28" height="18" rx="2" fill="#b07a4a" stroke="${aOL}" stroke-width="1.7"/>
        <text x="28" y="98" text-anchor="middle" font-family="Dela Gothic One" font-size="13" fill="${aOL}">2</text>
        <text x="60" y="92" text-anchor="middle" font-family="Dela Gothic One" font-size="15" fill="${aOL}">1</text>
        <text x="92" y="102" text-anchor="middle" font-family="Dela Gothic One" font-size="12" fill="${aOL}">3</text>
      </g>`),
  };
  const kunst = (k, size, x, y) => `<span class="ku" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px">${FILZ[k]()}</span>`;

  /* Kacheln: große Tische als Ausschnitt, der aus der Kachel ragt (Standard-Lobby) */
  function kachel([k, n, sub, m]) {
    const breit = k === "bj" || k === "rang";
    return `<button type="button" class="cs-kt ${breit ? "breit" : "halb"}${k === "rang" ? " rg" : ""}" data-go="${k}" ${vorbei() && k !== "rang" ? "disabled" : ""}>
      <span class="art">${FILZ[k]()}</span>
      <span class="tx"><span class="mu">${m}</span><small>${k === "kf" ? "Diamanten statt Bomben" : sub}</small><b>${n}</b></span></button>`;
  }
  function tischLang([k, n, sub, m], i) {
    return `<button type="button" class="cs-tb lang" data-go="${k}" ${vorbei() ? "disabled" : ""}>
      <span class="filz"></span>
      ${langePlaetze(52, 306, 12, 116, 4, 3 + (i % 4))}
      <span class="zeug">${kunst(k, 96, 199, 16)}</span>
      <span class="sch"><b>${n}</b><span>${sub}</span></span>
      <span class="mu">${m}</span></button>`;
  }
  function tischRund([k, n, sub, m], i) {
    return `<button type="button" class="cs-tb rund" data-go="${k}" ${vorbei() ? "disabled" : ""}>
      <span class="filz"></span>
      ${rundePlaetze(79, 74, 62, 6, 2 + (i % 4), i + 1)}
      <span class="zeug">${kunst(k, 118, 20, 15)}</span>
      <span class="sch"><b>${n}</b><span>${m}</span></span></button>`;
  }
  /* Saalplan: fünf Tische im Raum */
  const SAAL = [["bj", 92, 74, "Blackjack"], ["pk", 250, 60, "Poker"], ["rl", 90, 212, "Roulette"],
                ["kf", 252, 196, "Diamanten"], ["dc", 172, 324, "Plinko"]];
  function saal() {
    return `<div class="cs-saal">
      <span class="teppich"></span>
      ${SAAL.map(([k, x, y, n], i) => `<button type="button" class="cs-rt" data-go="${k}" style="left:${x}px;top:${y}px" ${vorbei() ? "disabled" : ""}>
        <span class="filz"></span>${rundePlaetze(53, 53, 44, 5, 2 + (i % 4), i + 2)}
        <span class="zeug">${kunst(k, 62, 22, 22)}</span><span class="nm">${n}</span></button>`).join("")}
      <span class="tresen"><i></i><span>TRESEN</span></span>
    </div>`;
  }

  /* ---------- Spieltische in der Lobby: von schräg oben, Lampe darüber, weicher Schatten darunter ---------- */
  const TFARBE = { bj: ["#b81c46", "#4a0719"], pk: ["#1f8a63", "#06291d"], rl: ["#12817a", "#04282a"], kf: ["#2d69b8", "#081c40"], dc: ["#8f3a9e", "#280b34"] };
  function tisch([k, n, , m]) {
    const [a, b] = TFARBE[k], q = `tf-${k}`;
    return `<button type="button" class="cs-ti ti-${k}" data-go="${k}" ${vorbei() ? "disabled" : ""}>
      <span class="ti-bild">
        <svg class="ti-tisch" viewBox="0 0 200 140" aria-hidden="true">
          <defs><radialGradient id="${q}" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>
          <ellipse cx="100" cy="76" rx="96" ry="61" fill="#000" opacity=".28"/>
          <ellipse cx="100" cy="72" rx="95" ry="62" fill="#2e150b"/>
          <ellipse cx="100" cy="68" rx="95" ry="62" fill="#6b3418"/>
          <ellipse cx="100" cy="68" rx="94" ry="61" fill="none" stroke="#c98a52" stroke-width="1.200" opacity=".7"/>
          <ellipse cx="100" cy="68" rx="85" ry="53" fill="url(#${q})"/>
          <ellipse cx="100" cy="68" rx="76" ry="45" fill="none" stroke="#e8c46a" stroke-width="1" opacity=".65"/>
        </svg>
        <span class="ti-kunst">${FILZ[k]()}</span>
      </span>
      <span class="ti-schild"><b>${n}</b><span>${m}</span></span></button>`;
  }

  /* ---------- Rangliste: Ecke in der Lobby, klappt als Fenster auf ---------- */
  /* Siegertreppchen */
  const PODIUM = `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M2 24h14v14H2Z M17 14h14v24H17Z M32 28h14v10H32Z" fill="currentColor"/><path d="M24 1l2.200 4.500 4.800.7-3.500 3.400.8 4.900-4.300-2.300-4.300 2.300.8-4.900-3.500-3.400 4.800-.7Z" fill="currentColor"/></svg>`;
  const ECKE = `<svg viewBox="0 0 120 120" aria-hidden="true">
    <path d="M120 2 A118 118 0 0 0 2 120 H120Z" fill="url(#ecGold)"/>
    <path d="M120 9 A111 111 0 0 0 9 120" fill="none" stroke="#5a3d08" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/>
    <path d="M120 36 A84 84 0 0 0 36 120 H120Z" fill="#fbf1d4" stroke="#0d0f14" stroke-width="3"/>
    <path id="ecBogen" d="M22 120 A98 98 0 0 1 120 22" fill="none"/>
    <text font-family="Dela Gothic One, Arial Black, sans-serif" font-size="13" fill="#241604" letter-spacing="1"><textPath href="#ecBogen" startOffset="50%" text-anchor="middle">RANGLISTE</textPath></text>
    <g transform="translate(62 66)" fill="#0d0f14"><path d="M2 24h14v14H2Z M17 14h14v24H17Z M32 28h14v10H32Z"/><path d="M24 1l2.200 4.500 4.800.7-3.500 3.400.8 4.900-4.300-2.300-4.300 2.300.8-4.900-3.500-3.400 4.800-.7Z"/></g>
    <defs><linearGradient id="ecGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".55" stop-color="#e3ae45"/><stop offset="1" stop-color="#b9791f"/></linearGradient></defs></svg>`;
  function rangInhalt() {
    const r = rangliste(), me = r.findIndex((x) => x.me);
    const pod = [1, 0, 2].map((idx) => {
      const x = r[idx]; if (!x) return "";
      const p = idx + 1, h = p === 1 ? 86 : p === 2 ? 64 : 48;
      return `<div class="pd"><span class="av" style="background:${AV[idx % AV.length]}"></span>
        <span class="nm">${esc(x.n)}</span><b>${kurz(x.v)}</b>
        <span class="bl ${p === 1 ? "eins" : ""}" style="height:${h}px">${p}</span></div>`;
    }).join("");
    const liste = r.slice(3).map((x, i) => `<div class="${x.me ? "me" : ""}"><span class="n">${x.me ? platz() : i + 4}</span>
      <span class="av" style="background:${AV[(i + 3) % AV.length]}"></span><span class="nm">${esc(x.n)}</span>
      <b>${kurz(x.v)}</b></div>`).join("");
    const laedt = !live.ok && FB.ready && Date.now() - live.t < 5000;
    const fehlt = me > 0 ? r[me - 1].v - S.chips + 10 : 0;
    return `
      <div class="cs-pod">${pod}</div>
      <div class="cs-glass cs-rang">${laedt ? skelRows(3) : liste}</div>
      <div class="cs-glass" style="display:flex;align-items:center;gap:12px">
        <span style="flex:1"><span style="font-size:11px;color:#b9b3a3;display:block">${me > 0 ? "Bis Platz " + me + " fehlen" : "Du liegst vorn"}</span>
        <b style="font-family:var(--f-display);font-size:20px;color:#C8A951">${me > 0 ? kurz(fehlt) + " Chips" : kurz(S.chips) + " Chips"}</b></span>
        <button type="button" class="cs-btn gd" id="rgGo" style="flex:0 0 108px">Spielen</button></div>
      <p class="cs-dim" style="text-align:center;font-size:11px">Spielschluss 20.1., 22 Uhr · bei Gleichstand zählt, wer zuerst da war
        · das Clubteam spielt außer Konkurrenz</p>`;
  }
  let rangOffen = false;
  function rangFuellen() {
    const el = $("csRang"); if (!el) return;
    el.querySelector(".rg-in").innerHTML = rangInhalt();
    $("rgGo").addEventListener("click", rangZu);
  }
  /* Welle von der Ecke aus: erst eine goldene, dahinter die Rangliste. u = 0 … 1 */
  let welleNr = 0;
  function welleForm(u, x, y) {
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
    const r = R * u, amp = 24 * Math.sin(Math.PI * Math.min(1, u)), punkte = [];
    for (let i = 0; i <= 84; i++) {
      const w = i / 84 * 2 * Math.PI, rr = Math.max(0, r + amp * Math.sin(w * 12 + u * 14));
      punkte.push(`${(x + rr * Math.cos(w)).toFixed(1)}px ${(y + rr * Math.sin(w)).toFixed(1)}px`);
    }
    return `polygon(${punkte.join(",")})`;
  }
  function welle(auf, fertig) {
    const el = $("csRang"), gold = $("csWelle"), nr = ++welleNr;
    if (!el || !gold) return;
    const x = +el.dataset.x, y = +el.dataset.y, dauer = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 700, t0 = performance.now();
    const weich = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    gold.hidden = false;
    const schritt = (t) => {
      if (nr !== welleNr) return;
      const p = Math.max(0, Math.min(1, (t - t0) / dauer)), a = Math.min(1, p / .75), b = Math.max(0, (p - .25) / .75);
      gold.style.clipPath = welleForm(weich(auf ? a : 1 - b), x, y);
      el.style.clipPath = welleForm(weich(auf ? b : 1 - a), x, y);
      if (p < 1) return requestAnimationFrame(schritt);
      gold.hidden = true; if (auf) el.style.clipPath = "none"; fertig && fertig();
    };
    schritt(t0);
  }
  function rangAuf() {
    const el = $("csRang"), k = $("csEcke"); if (!el || !k) return;
    el.style.clipPath = "circle(0)"; el.hidden = false;
    /* Startpunkt der Welle relativ zum Rangfeld (am PC sitzt die App als Handy in der Mitte) */
    const r = k.getBoundingClientRect(), f = el.getBoundingClientRect(), z = el.offsetWidth / (f.width || 1);
    el.dataset.x = (r.right - f.left) * z; el.dataset.y = (r.bottom - f.top) * z;
    rangOffen = true; ladeRang(); rangFuellen(); void el.offsetWidth; el.classList.add("auf");
    welle(true);
    $("rgZu").focus({ preventScroll: true });
  }
  function rangZu() {
    const el = $("csRang"); if (!el) return;
    rangOffen = false; el.classList.remove("auf");
    welle(false, () => { if (!rangOffen) el.hidden = true; });
  }

  /* Nur Team: alle Extras zum Ausprobieren */
  const TEST_EX = { rettung: "Rettungsring", dop: "Doppelt (5 Min)", blind: "Blindgänger", tausch: "Extra-Tausch", wurf: "3 Balken", spion: "Spion" };
  let teamAuf = false;
  function lobby() {
    const r = rangliste(), me = r.findIndex((x) => x.me), zeig = r.slice(0, 5);
    if (me >= 5) zeig.push(r[me]);
    const rows = zeig.map((x) => `<div class="${x.me ? "me" : ""}"><span class="n">${x.me ? platz() : r.indexOf(x) + 1}</span><span class="av" style="background:${AV[r.indexOf(x) % AV.length]}"></span><span class="nm">${esc(x.n)}</span><b>${kurz(x.v)}</b></div>`).join("");
    rangOffen = false; radOffen = false;
    const extras = Object.keys(EX).filter(hat).map((k) => EX[k]);
    const T = [["bj", "Blackjack", "Bank zieht bis 16", "3:2"], ["pk", "Bilderpoker", "Schlag den Croupier", "bis ×5"],
      ["rl", "Roulette", "Chips auf Zahlen &amp; Felder", "bis ×39"], ["kf", "Diamantenfeld", "Diamanten finden, 1–5 Bomben", "bis ×100"],
      ["dc", "Plinko", "Kugeln durch die Nadeln", "bis ×16"]];
    const ende = vorbei() ? endeKarte(r, me) : "";
    ladeRang();
    /* Neu im Casino: Fenster mit Name und Matrikel (Felder im Stil der Adventskalender-Anmeldung) */
    const anm = S.name && S.ok ? "" : `<div class="cs-pop" id="csPop"><form class="adv-form cs-anm" id="csAnmForm">
        <b>Willkommen im ExMa Royale 🎰</b>
        <small style="margin-top:-4px">Für die Live-Rangliste brauchen wir Name, Studiengang und Matrikel.</small>
        <input id="csName" maxlength="16" autocomplete="name" placeholder="Dein Name" value="${esc(S.name || vorname())}">
        <input id="csStg" maxlength="40" placeholder="Studiengang" value="${esc(S.stg || studiengang())}">
        <div class="adv-mats">${["24", "25", "26"].map((m) => `<button type="button" data-mat="${m}" aria-pressed="${(S.mat || store.get("exmaMatrikel")) === m}">${m}er</button>`).join("")}</div>
        <details class="adv-bed"><summary>Teilnahmebedingungen</summary><p>${esc(CS_BED).replace(/\n/g, "<br>")}</p></details>
        <label class="advt-chk"><input type="checkbox" id="csOk"> <span>Ich bin mindestens 18, akzeptiere die Teilnahmebedingungen und den <a href="#datenschutz">Datenschutz</a>.</span></label>
        <button type="submit" class="adv-btn">Los geht’s</button>
        <small>In der Rangliste sehen andere nur deinen Namen. Das Clubteam sieht zur Prüfung deinen Spielverlauf.</small></form></div>`;
    /* Nur fürs Clubteam (Team-Login): Chips zum Testen. Team steht ab dem Start ohnehin nicht in der Rangliste. */
    const teamKnopf = istTeam() && !vorbei() ? `<button type="button" class="cs-btn gd" id="csTeamAuf">Team-Test</button>` : "";
    shell("ExMa Royale", `
      ${anm}${ende}
      <div class="cs-hero">
        <span><span class="cs-kick">DEIN GUTHABEN</span><b class="cs-num">${kurz(S.chips)}</b>
          <span class="cs-dim" style="display:block;margin-top:2px;font-size:11px">Platz ${platz()} von ${anzahl()} \u00b7 ${vorbei() ? "Spielschluss" : "noch " + Math.max(0, Math.ceil((ENDE - now()) / 864e5)) + " Tage"}</span>${extras.length ? `<span class="cs-extras">${extras.join(" · ")}</span>` : ""}</span>
        ${S.name && !vorbei() ? `<button type="button" class="cs-radknopf${darfDrehen() ? " bereit" : ""}" id="csRadAuf" ${darfDrehen() ? "" : "disabled"} aria-label="Glücksrad">${radBild()}<b>${darfDrehen() ? "Drehen!" : "Morgen"}</b></button>`
          : `<span class="cs-stack"><i>${ch(FARBE[250])}</i><i>${ch(FARBE[100])}</i><i>${ch(FARBE[50])}</i></span>`}
      </div>
      ${vorbei() ? "" : `<div class="cs-saalneu">${T.map(tisch).join("")}</div>`}
      <div class="cs-row cs-fuss"><button type="button" class="cs-btn" id="csRegel">Regeln</button>${teamKnopf}</div>
      <button type="button" class="cs-ecke" id="csEcke" aria-label="Rangliste öffnen">${ECKE}</button>
      <div class="cs-welle" id="csWelle" aria-hidden="true" hidden></div>
      <div class="cs-rangfeld" id="csRang" role="dialog" aria-label="Rangliste" hidden><div class="rg-kopf"><b>Rangliste</b><button type="button" id="rgZu" aria-label="Schließen">✕</button></div><div class="rg-in"></div></div>
      <div class="cs-pop" id="csRad" hidden><div class="cs-glass cs-anm cs-radfeld"><b>Glücksrad</b>
        <div class="cs-radhalter"><span class="zeiger"></span><div class="cs-scheibe" id="csScheibe">${radBild()}</div></div>
        <p id="radText" aria-live="polite">Ein Dreh pro Tag.</p>
        <button type="button" class="adv-btn" id="radLos">Drehen</button></div></div>
      ${teamKnopf ? `<div class="cs-pop" id="csTeam" ${teamAuf ? "" : "hidden"}><div class="cs-glass cs-anm cs-team"><b>Team-Test</b>
        <div>${Object.entries(TEST_EX).map(([k, n]) => `<button type="button" class="cs-btn${hat(k) ? " gd" : ""}" data-gib="${k}">${n}${hat(k) ? " ✓" : ""}</button>`).join("")}</div>
        <div><button type="button" class="cs-btn" data-gib="alle">Alle geben</button><button type="button" class="cs-btn" data-gib="weg">Alle weg</button>
        <button type="button" class="cs-btn" data-gib="rad">Rad neu drehen</button><button type="button" class="cs-btn" data-gib="chips">+1.000 Chips</button></div>
        <button type="button" class="adv-btn" id="csTeamZu">Schließen</button></div></div>` : ""}
      <div class="cs-pop" id="csRegeln" hidden><div class="cs-glass cs-anm adv-form"><b>So läuft’s</b>
        <p class="cs-dim">Start: Abzeichen zählen grün 10, blau 25, rot 50, lila 100, gold 250 – mindestens 100 Chips. Neue Abzeichen bringen ihren Wert dazu. Wer unter 100 fällt, bekommt am nächsten Tag wieder 100.</p>
        <p class="cs-dim">Du kannst alles setzen. Beim Roulette musst du aber verlieren können, und den Bonus auf die Quote gibt es nur mit echtem Risiko: Wer fast alle Felder abdeckt, bekommt ihn nicht.</p>
        <p class="cs-dim">Glücksrad, ein Dreh pro Tag: 100 (30 %), 150 (20 %), 250 (10 %), 1.000 (2 %), Rettungsring (9 %), Doppelt (9 %), Blindgänger, Extra-Tausch, 3 Balken, Spion (je 5 %).</p>
        <p class="cs-dim">Doppelt: Gewinne zählen 30 Sekunden bis 5 Minuten doppelt, höchstens +1.000 je Runde. Rettungsring: fällst du heute auf 0, bekommst du den Einsatz zurück, höchstens 1.000. Die Spiel-Extras halten 24 Stunden und gehen bis 2.500 Einsatz.</p>
        <p class="cs-dim">Bei Gleichstand liegt vorn, wer den Stand zuerst hatte. Das Clubteam spielt außer Konkurrenz.</p>
        <button type="button" class="adv-btn" id="csRegelZu">Alles klar</button></div></div>
      ${beta() ? testLeiste() : ""}`);
    $("csEcke").addEventListener("click", rangAuf);
    if ($("csRadAuf")) $("csRadAuf").addEventListener("click", radAuf);
    $("radLos").onclick = radDrehen;
    $("csRad").addEventListener("click", (e) => { if (e.target.id === "csRad") radZu(); });
    $("rgZu").addEventListener("click", rangZu);
    $("csRegel").addEventListener("click", () => { $("csRegeln").hidden = false; });
    $("csRegelZu").addEventListener("click", () => { $("csRegeln").hidden = true; });
    document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { view = b.dataset.go; say(""); reset(); render(); }));
    if ($("csTeamAuf")) {
      $("csTeamAuf").onclick = () => { teamAuf = true; $("csTeam").hidden = false; };
      $("csTeamZu").onclick = () => { teamAuf = false; $("csTeam").hidden = true; };
      document.querySelectorAll("[data-gib]").forEach((b) => b.addEventListener("click", () => {
        if (!istTeam()) return;
        const g = b.dataset.gib, gib = (k) => { rad()[k] = k === "rettung" ? tag() : now().getTime() + (k === "dop" ? 3e5 : 864e5); };
        if (g === "chips") { chips(1000); toast("+1.000 Chips"); }
        else if (g === "rad") { delete rad().letzt; teamAuf = false; }
        else if (g === "weg") { Object.keys(TEST_EX).forEach((k) => delete rad()[k]); S.pl = null; }
        else if (g === "alle") Object.keys(TEST_EX).forEach(gib);
        else if (hat(g)) delete rad()[g]; else gib(g);
        save(); render();
      }));
    }
    if ($("csAnmForm")) {
      let mat = S.mat || store.get("exmaMatrikel") || "";
      $("csAnmForm").querySelectorAll("[data-mat]").forEach((b) => b.addEventListener("click", () => { mat = b.dataset.mat; $("csAnmForm").querySelectorAll("[data-mat]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
      $("csAnmForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const n = $("csName").value.trim().slice(0, 16);
        if (n.length < 2) return toast("Bitte deinen Namen eintragen.");
        const stg = $("csStg").value.trim().slice(0, 40);
        if (stg.length < 2) return toast("Bitte deinen Studiengang eintragen.");
        if (!["24", "25", "26"].includes(mat)) return toast("Bitte deine Matrikel wählen.");
        if (!$("csOk").checked) return toast("Bitte Bedingungen und Datenschutz akzeptieren.");
        S.name = n; S.stg = stg; S.mat = mat; S.ok = 1; save(); gemeldet = -1; melden(true).then(() => { live.t = 0; ladeRang(); }); render();
        if (rangDirekt) { rangDirekt = false; setTimeout(rangAuf, 250); }
      });
    }
    if (beta()) wireTest();
  }
  function endeKarte(r, me) {
    const sieg = me === 0;
    return `<div class="cs-glass" style="text-align:center">
      ${sieg ? `<div class="cs-medal"><div><svg width="48" height="40" viewBox="0 0 44 36" aria-hidden="true"><path d="M4 30 L6 8 L15 18 L22 4 L29 18 L38 8 L40 30 Z" fill="#C8A951"/><rect x="4" y="31" width="36" height="4" rx="2" fill="#EFE3C1"/></svg></div></div>` : ""}
      <p class="cs-big" style="font-size:30px">${sieg ? "Du hast gewonnen!" : "Spielschluss"}</p>
      <p class="cs-dim" style="margin-top:8px">${sieg ? `Mit ${fmt(S.chips)} Chips bist du Sieger von ExMa Royale. Melde dich am Tresen – dein Preis wartet.` : `Das Casino ist zu. Du bist auf Platz ${me + 1} mit ${fmt(S.chips)} Chips gelandet. Danke fürs Mitspielen!`}</p>
    </div>`;
  }

  /* ---------- Glücksrad: ein Dreh pro Tag ---------- */
  const EXTRA_MAX = 2500, BONUS_MAX = 1000;
  const EX = { rettung: "Rettungsring", blind: "Blindgänger", tausch: "Extra-Tausch", wurf: "3 Balken", spion: "Spion" };
  /* Die 12 Felder auf dem Rad (alle gleich groß) und die Chancen dahinter in halben Prozent (zusammen 200) */
  const RAD = ["100", "rettung", "150", "dop", "250", "blind", "100", "tausch", "150", "wurf", "1000", "spion"];
  const CHANCEN = { 100: 60, 150: 40, 250: 20, 1000: 4, rettung: 18, dop: 18, blind: 10, tausch: 10, wurf: 10, spion: 10 };
  const DAUER = [[30, 8], [60, 4], [90, 2], [120, 2], [150, 1], [300, 1]];          /* Doppelt: Sekunden, Gewicht (zusammen 18) */
  const DREH_MS = 4600;
  let radOffen = false, radDreht = false, radPause = 0;
  const rad = () => S.rad || (S.rad = {});
  const hat = (k) => (k === "rettung" ? rad().rettung === tag() : (rad()[k] || 0) > now().getTime());
  const dopAn = () => hat("dop");
  const darfDrehen = () => !!S.name && !vorbei() && (!rad().letzt || tag() > rad().letzt);
  const gewichtet = (l) => { let r = rnd(l.reduce((a, x) => a + x[1], 0)); for (const [k, g] of l) if ((r -= g) < 0) return k; return l[0][0]; };

  /* Jede Runde wird hier abgerechnet: Doppelt (höchstens +1.000) und Rettungsring (nur wenn man sonst bei 0 steht).
     einsatz = alles, was in der Runde gesetzt wurde; zurueck = was das Spiel zurückzahlt; der Aufrufer bucht z.zurueck. */
  function abrechnen(einsatz, zurueck, dop) {
    zurueck = Math.floor(zurueck);
    let txt = "";
    if (S.chips + zurueck === 0 && !hat("rettung")) CasinoStat.extra("pleite");
    if (dop && zurueck > einsatz) { CasinoStat.extra("pw_dop"); const x = Math.min(BONUS_MAX, zurueck - einsatz); zurueck += x; txt += ` · Doppelt +${fmt(x)}`; }
    if (S.chips + zurueck === 0 && hat("rettung")) { zurueck = Math.min(BONUS_MAX, einsatz); delete rad().rettung; CasinoStat.extra("pw_rettung"); save(); txt += ` · Rettungsring: +${fmt(zurueck)}`; }
    return { zurueck, netto: zurueck - einsatz, txt };
  }

  /* Jedes Extra hat eine eigene Farbe und ein eigenes Zeichen (gleich auf dem Rad und im Erklärfenster) */
  const EXF = { rettung: "#1f6fa8", dop: "#0d0f14", blind: "#0d5c36", tausch: "#5b2a86", wurf: "#b8520f", spion: "#3b4252" };
  const zeichen = (k) => ({
    /* Rettungsring mit Leine */
    rettung: `<circle r="13.6" fill="none" stroke="#f3e2b8" stroke-width="1.3"/><circle r="9.6" fill="none" stroke="#fff" stroke-width="6.8"/><circle r="9.6" fill="none" stroke="#e0313f" stroke-width="6.8" stroke-dasharray="7.54 7.54" stroke-dashoffset="3.77"/><circle r="13" fill="none" stroke="#7d1420" stroke-width=".6"/><circle r="6.2" fill="none" stroke="#7d1420" stroke-width=".6"/><path d="M-9 -6.6 A11.2 11.2 0 0 1 -2 -11" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>${[45, 135, 225, 315].map((w) => `<g transform="rotate(${w})"><rect x="-1.2" y="-14.4" width="2.4" height="8.6" rx=".9" fill="#c99a45" stroke="#6e4a12" stroke-width=".5"/></g>`).join("")}`,
    /* Goldmünze ×2 mit Uhrstrichen */
    dop: `<circle r="14" fill="#a8741a"/><circle r="12.6" fill="#f6c344" stroke="#fff1c2" stroke-width=".9"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 -11.6 V-9.8" stroke="#8a5a0c" stroke-width="${i % 3 ? .6 : 1.3}" transform="rotate(${i * 30})"/>`).join("")}<circle r="8.6" fill="#ffdf7e"/><text y=".7" text-anchor="middle" dominant-baseline="central" font-family="Dela Gothic One, Arial Black, sans-serif" font-size="10.5" fill="#241604">×2</text><path d="M-9.5 -5 A11 11 0 0 1 -3 -10.4" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`,
    /* Blindgänger: Bombe mit erloschener Lunte und Rauch */
    blind: `<ellipse cx="-1" cy="13" rx="9" ry="1.6" fill="#000" opacity=".35"/><circle cx="-1.5" cy="3" r="9.8" fill="#14171c" stroke="#9aa5b1" stroke-width=".9"/><path d="M-8.5 1 A7.5 7.5 0 0 1 -3.5 -4.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><rect x="-5.5" y="-9.8" width="8" height="4.4" rx="1" fill="#566270" stroke="#c6cfd8" stroke-width=".7"/><path d="M-1.5 -9.8 Q-1 -14 4 -13 Q8.5 -12 8 -8" fill="none" stroke="#d8a44a" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="-7.6" r="1.1" fill="#3a2a14"/><g fill="#dfe6ee"><circle cx="10.5" cy="-3.5" r="2.2" opacity=".9"/><circle cx="12.5" cy="-7" r="1.7" opacity=".7"/><circle cx="11" cy="-10.8" r="1.2" opacity=".5"/></g><path d="M-5 0 l7 7 M2 0 l-7 7" stroke="#7dffb0" stroke-width="2.2" stroke-linecap="round"/>`,
    /* Zwei Karten mit Tauschpfeilen */
    tausch: `<g transform="rotate(-16 -4 0)"><rect x="-11" y="-8.5" width="11" height="16" rx="1.8" fill="#fbf1d4" stroke="#7a5210" stroke-width=".6"/><text x="-5.5" y="0" text-anchor="middle" dominant-baseline="central" font-size="9" fill="#14171c">♠</text></g><g transform="rotate(13 4 1)"><rect x="-1" y="-7" width="11" height="16" rx="1.8" fill="#fff" stroke="#7a5210" stroke-width=".6"/><text x="4.5" y="1.5" text-anchor="middle" dominant-baseline="central" font-size="9" fill="#d01c3a">♥</text></g><g fill="none" stroke="#ffd98a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M-8 -10 Q0 -15.5 8 -10.5 M8.5 -14 L8 -10.3 L4.5 -10.6"/><path d="M8 11.5 Q0 15.5 -8 10.5 M-8.5 14 L-8 10.3 L-4.5 10.6"/></g>`,
    /* Drei Balken */
    wurf: `<g stroke="#fff8e6" stroke-width="3.4" stroke-linecap="round"><path d="M-9-5L3-10M-4 3L8-2M-9 10L3 5"/></g>`,
    spion: `<g transform="rotate(-12)"><rect x="-10" y="-12" width="14" height="20" rx="2" fill="#8d1a2c" stroke="#fff1c2" stroke-width=".9"/><path d="M-3 -7 l4 5 -4 5 -4 -5Z" fill="none" stroke="#f3d488" stroke-width=".9"/></g><path d="M7 7 L13 13" stroke="#7a5210" stroke-width="5" stroke-linecap="round"/><path d="M7.5 7.5 L12.8 12.8" stroke="#e3ae45" stroke-width="2.6" stroke-linecap="round"/><circle cx="2" cy="2" r="8.2" fill="#cfe9fb" stroke="#e3ae45" stroke-width="2.2"/><circle cx="2" cy="2" r="9.5" fill="none" stroke="#7a5210" stroke-width=".5"/><text x="2" y="2.6" text-anchor="middle" dominant-baseline="central" font-family="Arial Black, sans-serif" font-size="9.5" fill="#1f2430">A♠</text><path d="M-3.5 0 A6 6 0 0 1 0 -3.6" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`
  })[k];
  /* Medaillon: Zeichen im Goldring mit Lämpchen (Radfeld und Erklärfenster) */
  const medaillon = (k) => `<circle r="16.8" fill="#b8964f"/><circle r="15.4" fill="${EXF[k]}"/><g transform="scale(.9)">${zeichen(k)}</g>`;
  const NAME = { rettung: "RETTUNG", dop: "DOPPELT", blind: "BLINDGÄNGER", tausch: "TAUSCH", wurf: "BALKEN", spion: "SPION" };
  let radNr = 0;
  function radBild() {
    const u = `rad${++radNr}`;                       /* eigene IDs, weil das Rad zweimal im Dokument steht */
    const pt = (w, r) => [+(r * Math.sin(w * Math.PI / 180)).toFixed(2), +(-r * Math.cos(w * Math.PI / 180)).toFixed(2)];
    const xy = (w, r) => pt(w, r).join(" ");
    const keil = (r1, r2, w) => `M${xy(-w, r1)} A${r1} ${r1} 0 0 1 ${xy(w, r1)} L${xy(w, r2)} A${r2} ${r2} 0 0 0 ${xy(-w, r2)}Z`;
    const stern = (x, y, r, f) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1 L.24 -.24 L1 0 L.24 .24 L0 1 L-.24 .24 L-1 0 L-.24 -.24Z" fill="${f}"/>`;
    const verlauf = (id, innen, aussen) => `<radialGradient id="${u}${id}" cx="0" cy="0" r="96" gradientUnits="userSpaceOnUse"><stop offset=".18" stop-color="${innen}"/><stop offset="1" stop-color="${aussen}"/></radialGradient>`;
    /* Ruhig: zwei Rottöne für Zahlen, ein Nachtblau für alle Extras; Farbe nur im Medaillon */
    const FARBEN = { rot: ["#3c0b18", "#701a30"], dunkel: ["#2a0811", "#541222"], gold: ["#80601f", "#c9a253"], extra: ["#0f1420", "#222b40"] };
    const bogen = (text, farbe, gr) => `<text font-family="Dela Gothic One, Arial Black, sans-serif" font-size="${gr}" fill="${farbe}" letter-spacing="0"><textPath href="#${u}b" startOffset="50%" text-anchor="middle">${text}</textPath></text>`;
    const feld = (k, i) => {
      const zahl = !isNaN(+k), gross = k === "1000", vk = gross ? "gold" : zahl ? (i % 4 ? "dunkel" : "rot") : "extra";
      const in_ = zahl
        ? `<g transform="translate(0 -62) rotate(-90)"><text text-anchor="middle" dominant-baseline="central" font-family="Dela Gothic One, Arial Black, sans-serif" font-size="${gross ? 14 : 15}" fill="${gross ? "#241604" : "#ecdcb4"}">${fmt(+k)}</text></g>`
        : `${bogen(NAME[k], "#cdbf9c", k === "blind" ? 4.2 : 5.6)}<g transform="translate(0 -64) scale(.86)">${medaillon(k)}</g>`;
      return `<g transform="rotate(${i * 30 + 15})"><path d="M0 0 L${xy(-15, 94)} A94 94 0 0 1 ${xy(15, 94)}Z" fill="url(#${u}${vk})"/>${in_}</g>`;
    };
    return `<svg viewBox="-104 -104 208 208" aria-hidden="true"><defs>${Object.entries(FARBEN).map(([id, f]) => verlauf(id, f[0], f[1])).join("")}
      <linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9bd7e"/><stop offset=".5" stop-color="#8d6b2c"/><stop offset="1" stop-color="#b8964f"/></linearGradient>
      <path id="${u}b" d="M${xy(-15, 86)} A86 86 0 0 1 ${xy(15, 86)}"/></defs>
      <circle r="102" fill="url(#${u}m)"/><circle r="95.4" fill="#1d1408"/>
      ${RAD.map(feld).join("")}
      ${RAD.map((_, i) => `<path d="M0 -20 V-94" stroke="#a88a4c" stroke-width=".9" transform="rotate(${i * 30})"/>`).join("")}
      ${Array.from({ length: 12 }, (_, i) => { const [x, y] = pt(i * 30, 98.7); return `<circle cx="${x}" cy="${y}" r="1.6" fill="#f1e3bd"/>`; }).join("")}
      <circle r="21" fill="url(#${u}m)"/><circle r="15.5" fill="#1d1408"/><circle r="6" fill="url(#${u}m)"/></svg>`;
  }
  /* Erklärfenster nach dem Dreh: Extra in einer Blase im Look des Radfelds */
  const dauerText = (sek) => (sek < 300 ? `${sek} Sekunden` : "5 Minuten");
  function info(k, sek) {
    const titel = k === "dop" ? "Doppelt" : EX[k];
    const text = {
      rettung: "Fällst du heute auf 0 Chips, bekommst du deinen Einsatz zurück, höchstens 1.000. Gilt bis Mitternacht.",
      dop: `Deine Gewinne zählen ${dauerText(sek)} lang doppelt, höchstens +1.000 je Runde. Die Uhr läuft, sobald du auf „Verstanden“ drückst.`,
      blind: "Diamantenfeld: Triffst du eine Bombe, geht sie hoch, aber du bekommst deinen Einsatz zurück. Das passiert automatisch.",
      tausch: "Bilderpoker: Du darfst einmal zusätzlich Karten tauschen.",
      wurf: "Plinko: Zieh bis zu 3 Balken zwischen die Nadeln. Sie lenken 10 Bälle, höchstens 250 je Ball.",
      spion: "Blackjack: Du darfst dir die verdeckte Karte der Bank ansehen."
    }[k];
    const klein = k === "rettung" || k === "dop" ? "" : `<small>Einmal nutzbar · 24 Stunden haltbar · bis ${fmt(EXTRA_MAX)} Einsatz</small>`;
    return `<div class="cs-blase"><svg viewBox="-18 -18 36 36" aria-hidden="true">${medaillon(k)}</svg></div><b>${titel}</b><p>${text}</p>${klein}<button type="button" id="radOk">Verstanden</button>`;
  }
  function radAuf() {
    const el = $("csRad"); if (!el || !darfDrehen()) return;
    radOffen = true; el.hidden = false;
  }
  function radZu() {
    if (radDreht) return;
    /* Die Doppelt-Zeit beginnt erst, wenn das Erklärfenster zu ist */
    if (radPause) { rad().dop = now().getTime() + radPause * 1000; radPause = 0; save(); }
    radOffen = false; render();
  }
  function radDrehen() {
    if (radDreht || !darfDrehen()) return;
    const k = gewichtet(Object.entries(CHANCEN));
    const sek = k === "dop" ? +gewichtet(DAUER) : 0;
    /* Ergebnis zuerst speichern, dann erst drehen: Neu laden würfelt nicht noch einmal */
    const r = rad(); r.letzt = tag(); CasinoStat.extra("rad_" + k);
    let text;
    if (!isNaN(+k)) { chips(+k); text = `+${fmt(+k)} Chips!`; }
    else if (k === "dop") { r.dop = now().getTime() + DREH_MS + sek * 1000; text = `Doppelt! ${dauerText(sek)}`; }
    else if (k === "rettung") { r.rettung = tag(); text = "Rettungsring! Gilt heute."; }
    else { r[k] = now().getTime() + 864e5; text = `${EX[k]}! 24 Stunden haltbar.`; }
    save();
    const felder = RAD.map((x, i) => (x === k ? i : -1)).filter((i) => i >= 0), i = felder[rnd(felder.length)];
    radDreht = busy = true;
    const scheibe = $("csScheibe"), knopf = $("radLos"), ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    knopf.disabled = true;
    scheibe.dataset.feld = i; scheibe.dataset.preis = k;
    scheibe.style.transition = `transform ${ruhig ? 0 : DREH_MS - 200}ms cubic-bezier(.3,.06,.12,1)`;
    scheibe.style.transform = `rotate(${360 * 4 - (i * 30 + 15) + rnd(17) - 8}deg)`;
    setTimeout(() => {
      radDreht = busy = false;
      if (!$("radText")) return;
      $("radText").textContent = text; $("radText").classList.add("da");
      knopf.disabled = false; knopf.textContent = "Super!"; knopf.onclick = radZu;
      abz("rad", 1500);
      if (isNaN(+k)) {
        radPause = sek;
        const feld = $("csRad").querySelector(".cs-radfeld");
        knopf.disabled = true;
        setTimeout(() => {
          if (!feld.isConnected || !radOffen) return;
          feld.classList.add("weg");
          $("csRad").insertAdjacentHTML("beforeend", `<div class="cs-info cs-anm" role="dialog" aria-label="Extra erhalten">${info(k, sek)}</div>`);
          $("radOk").onclick = radZu;
          setTimeout(() => { feld.hidden = true; }, 320);
        }, 120);
      }
    }, ruhig ? 300 : DREH_MS);
  }
  /* Uhr im Halbkreis oben: Doppelt in Minuten:Sekunden, sonst das passende Extra in Stunden:Minuten */
  const SPIEL_EX = { bj: "spion", pk: "tausch", kf: "blind", dc: "wurf" };
  const zwei = (n) => String(n).padStart(2, "0");
  function restMs(k) {
    if (!hat(k)) return 0;
    if (k !== "rettung") return rad()[k] - now().getTime();
    const ende = now(); ende.setHours(24, 0, 0, 0); return ende - now();
  }
  function uhr() {
    const el = $("csDop"); if (!el || !S) return;
    let k = null, ms = 0;
    if (!radDreht && !radPause) {
      if (hat("dop")) k = "dop";
      else if (view === "lobby") k = Object.keys(EX).filter(hat).sort((x, y) => restMs(x) - restMs(y))[0];
      else k = [SPIEL_EX[view], "rettung"].find((x) => x && hat(x));
      if (k) ms = restMs(k);
    }
    el.hidden = ms <= 0;
    el.parentNode.classList.toggle("dop-an", ms > 0);
    if (ms <= 0) return;
    const sek = Math.ceil(ms / 1000), min = Math.ceil(ms / 60000);
    el.firstElementChild.textContent = k === "dop" ? "DOPPELT" : EX[k].toUpperCase();
    el.lastElementChild.textContent = k === "dop" ? `${Math.floor(sek / 60)}:${zwei(sek % 60)}` : `${zwei(Math.floor(min / 60))}:${zwei(min % 60)}`;
  }
  setInterval(uhr, 250);

  /* ---------- Einsatz ---------- */
  function setz(lock, label = "Einsatz") {
    return `<div class="cs-glass cs-bet"><div class="cs-bet-top"><span class="cs-dim">${label}</span><input type="range" class="cs-regler" id="csRegler" min="0" max="1000" value="0" aria-label="Einsatz schieben" ${lock ? "disabled" : ""}><b id="csBet">${fmt(bet)}</b></div>
      <div class="cs-chips">${[10, 25, 50, 100, 250].map((v) => `<button type="button" class="cs-chip" data-add="${v}" aria-label="${v} Chips" ${lock ? "disabled" : ""}>${ch(FARBE[v], v)}</button>`).join("")}</div>
      <div class="cs-row"><button type="button" class="cs-btn" data-bet="0" ${lock ? "disabled" : ""}>Neu</button><button type="button" class="cs-btn" data-bet="h" ${lock ? "disabled" : ""}>Hälfte</button><button type="button" class="cs-btn" data-bet="a" ${lock ? "disabled" : ""}>Max</button></div></div>`;
  }
  function wireSetz(max = () => S.chips) {
    const regler = $("csRegler");
    const upd = () => { $("csBet").textContent = fmt(bet); if (regler) { const p = max() > 0 ? Math.min(1, bet / max()) : 0; regler.value = Math.round(p * 1000); regler.style.setProperty("--p", `${p * 100}%`); } };
    document.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => { bet = Math.min(max(), bet + +b.dataset.add); upd(); }));
    /* Hälfte halbiert immer das, was gerade im Einsatz steht; steht dort nichts, die Hälfte vom Höchstbetrag */
    document.querySelectorAll("[data-bet]").forEach((b) => b.addEventListener("click", () => { const m = max(); bet = b.dataset.bet === "a" ? m : b.dataset.bet === "h" ? Math.floor((bet || m) / 2) : 0; upd(); }));
    if (regler) {
      upd();
      regler.addEventListener("input", () => {
        const m = max(), pos = +regler.value, schritt = m >= 5000 ? 50 : m >= 500 ? 10 : m >= 100 ? 5 : 1;
        bet = pos >= 1000 ? m : Math.min(m, Math.round(m * pos / 1000 / schritt) * schritt);
        $("csBet").textContent = fmt(bet); regler.style.setProperty("--p", `${pos / 10}%`);
        const k = $("bjKreis"); if (k) k.innerHTML = bjStapel(bet);
      });
    }
  }
  function nimm(n) { if (n <= 0) { say("Erst Chips setzen.", "lose"); return false; } if (n > S.chips) { say("So viele Chips hast du nicht.", "lose"); return false; } chips(-n); return true; }

  /* ---------- Power-ups: runder Knopf, große Münze ---------- */
  const pwr = (k, id, zusatz = "", cls = "") => `<button type="button" class="cs-pwr ${cls}" id="${id}" aria-label="${EX[k]}" ${zusatz}><svg viewBox="-18 -18 36 36" aria-hidden="true">${medaillon(k)}</svg></button>`;
  /* Münze wie ein Totem: taucht groß auf, dreht sich und fliegt weg */
  function muenze(k, titel, unter, dann) {
    const alt = document.getElementById("csMuenze"); if (alt) alt.remove();
    const el = document.createElement("div"); el.id = "csMuenze"; el.className = "cs-muenze";
    el.innerHTML = `<div class="mz-funken">${Array.from({ length: 18 }, (_, i) => `<i style="--a:${i * 20}deg;--d:${(i % 3) * 60}ms;--w:${110 + (i % 4) * 28}px"></i>`).join("")}</div>
      <div class="mz"><svg viewBox="-18 -18 36 36">${medaillon(k)}</svg></div><p><b>${titel}</b><span>${unter}</span></p>`;
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); if (dann) dann(); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 900 : 1900);
  }

  /* ---------- Karten ---------- */
  const cardHtml = (c, extra = "", attr = "") => c ? `<button type="button" class="cs-card${c.s === 1 || c.s === 2 ? " red" : ""} ${extra}" ${attr}><b>${RANKS[c.r]}</b><i>${SUITS[c.s]}</i></button>` : `<span class="cs-card back"></span>`;
  const neuesDeck = () => { const d = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) d.push({ r, s }); for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; };

  /* Blackjack (klassisch): Bank zieht bis 16, steht ab 17. Blackjack zahlt 3:2, Teilen (einmal) und Doppeln (auch nach dem Teilen), Doppeln mit den ersten zwei Karten.
     Spielregeln unverändert – neu ist nur der Tisch: Filz mit roten und blauen Linien, Goldkante, eingezeichnete Felder
     für Karten und Einsatz. Karten fliegen aus dem Schlitten und werden sichtbar aufgedeckt, die Bank deckt Karte für Karte auf. */
  let bj = null, pk = null, rl = null, kf = null;
  let bjPlan = null, bjTimer = 0;      /* Zeitplan der laufenden Animation: welche Karten neu sind und wann (ms) */
  const BJ_T = 430;                    /* Abstand zwischen zwei Karten */
  /* Nach dem Geben/Tauschen zum Tisch hochscrollen, damit man die Karten fliegen sieht (der Knopf liegt weiter unten) */
  const nachOben = () => { const d = $("detail"); if (d && d.scrollTop > 0) d.scrollTo({ top: 0, behavior: "smooth" }); };
  function reset() { plEnde(true); plEdit = false; rlBlaseWeg(); clearTimeout(bjTimer); bjPlan = null; busy = false; bj = null; pk = null; rl = { bets: {}, hist: [], wert: 10, last: null, rot: 0, recent: [], gew: null }; kf = null; }
  const bjCard = () => ({ r: rnd(13), s: rnd(4) });
  function bjVal(h) { let t = 0, a = 0; for (const c of h) { if (c.r === 12) { t += 11; a++; } else t += c.r >= 8 ? 10 : c.r + 2; } while (t > 21 && a) { t -= 10; a--; } return t; }

  /* Eine Karte: Vorder- und Rückseite, damit sie sich drehen kann. c = null → nur Rücken (verdeckte Karte der Bank) */
  function bjKarte(c, cls, d, f, fx, fy) {
    const red = c && (c.s === 1 || c.s === 2);
    const vorn = c ? `<span class="v${red ? " red" : ""}"><b>${RANKS[c.r]}<small>${SUITS[c.s]}</small></b><i>${SUITS[c.s]}</i><b class="u">${RANKS[c.r]}<small>${SUITS[c.s]}</small></b></span>` : `<span class="v"></span>`;
    return `<span class="bj-k ${cls}" style="--d:${d || 0}ms;--f:${f || 0}ms;--fx:${Math.round(fx)}px;--fy:${Math.round(fy)}px"><span class="bj-in">${vorn}<span class="h"></span></span></span>`;
  }
  /* Chipstapel für einen Betrag (größte Chips unten, höchstens 7 sichtbar) */
  function bjStapel(n, cls = "", d = 0) {
    if (!n) return "";
    const stk = []; let r = n;
    for (const v of [250, 100, 50, 25, 10]) while (r >= v && stk.length < 7) { stk.push(v); r -= v; }
    if (!stk.length) stk.push(10);
    return `<span class="bj-st ${cls}" style="--d:${d}ms">${stk.map((v, i) => `<i style="bottom:${i * 4}px">${ch(FARBE[v])}</i>`).join("")}<b>${fmt(n)}</b></span>`;
  }
  /* Der Filz als Zeichnung (360 × 430): Tischform mit Polsterkante, Kartenfelder, Schriftbögen, Einsatzkreis */
  function bjFilz() {
    const tisch = "M6 6 H354 V160 C354 320 262 424 180 424 C98 424 6 320 6 160 Z";
    const rack = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${118 + i * 16}" y="10" width="12" height="16" rx="3" fill="${["#f6c344", "#ef6b5b", "#4f7fe0", "#8a6cf0", "#7bc86c", "#f6c344", "#ef6b5b", "#4f7fe0"][i]}" stroke="#0b0f16" stroke-width="1"/>`).join("");
    return `<svg class="bj-filz" viewBox="0 0 360 430" aria-hidden="true">
      <defs>
        <radialGradient id="bjF" cx="50%" cy="40%" r="72%"><stop offset="0" stop-color="#9a2342"/><stop offset=".55" stop-color="#7A0C2E"/><stop offset="1" stop-color="#4e0820"/></radialGradient>
        <path id="bjB1" d="M54 182 Q180 250 306 182"/><path id="bjB2" d="M76 208 Q180 266 284 208"/>
      </defs>
      <path d="${tisch}" fill="#05080d" transform="translate(0 6)" opacity=".55"/>
      <path d="${tisch}" fill="url(#bjF)" stroke="#1b2a44" stroke-width="12" stroke-linejoin="round"/>
      <path d="${tisch}" fill="none" stroke="#C8A951" stroke-width="1.6" transform="translate(180 215) scale(.955) translate(-180 -215)"/>
      <rect x="110" y="6" width="140" height="24" rx="5" fill="#0b0f16" stroke="#C8A951" stroke-width="1.2"/>${rack}
      <rect x="96" y="38" width="168" height="92" rx="12" fill="none" stroke="#EFE3C1" stroke-width="1.2" stroke-dasharray="5 5" opacity=".4"/>
      <path d="M36 164 Q180 236 324 164" fill="none" stroke="#E0243F" stroke-width="2.4"/>
      <text font-family="Dela Gothic One, Arial Black, sans-serif" font-size="13" fill="#C8A951" letter-spacing="1.2"><textPath href="#bjB1" startOffset="50%" text-anchor="middle">BLACKJACK ZAHLT 3 ZU 2</textPath></text>
      <text font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="800" font-size="9.5" fill="#EFE3C1" letter-spacing="1.4" opacity=".85"><textPath href="#bjB2" startOffset="50%" text-anchor="middle">BANK ZIEHT BIS 16 · STEHT AB 17</textPath></text>
      <path d="M66 222 Q180 290 294 222" fill="none" stroke="#5b8bd0" stroke-width="2.4"/>
      <rect x="96" y="266" width="168" height="92" rx="12" fill="none" stroke="#EFE3C1" stroke-width="1.2" stroke-dasharray="5 5" opacity=".4"/>
      <circle cx="180" cy="392" r="21" fill="rgba(0,0,0,.18)" stroke="#C8A951" stroke-width="2"/>
      <circle cx="180" cy="392" r="16" fill="none" stroke="#5b8bd0" stroke-width="1.2"/>
    </svg>`;
  }

  function rBj() {
    const pl = bjPlan, play = bj && !bj.done, z = bj && bj.zeig;
    const H = bj ? bj.hs[bj.h] : null;
    /* Karten; neue fliegen aus dem Schlitten (oben rechts) und drehen sich in der Luft um. key = Plan-Schlüssel */
    const karte = (c, i, n, wer, key, quer) => {
      const x = (i - (n - 1) / 2) * 34, d = pl && pl[wer][key] != null ? pl[wer][key] : null;
      const loch = wer === "d" && i === 1, zu = loch && !bj.done;
      const dreht = loch ? (bj.done && pl && pl.flip != null) : d != null;
      const f = loch ? (pl && pl.flip) : (d != null ? d + 200 : 0);
      const cls = [d != null ? "neu" : "", zu ? "zu" : "", dreht ? "dreh" : "", quer ? "quer" : ""].join(" ");
      return bjKarte(zu ? null : c, cls, d, f, 146 - x, wer === "d" ? -44 : -272);
    };
    const bank = bj ? bj.d.map((c, i) => karte(c, i, bj.d.length, "d", i)).join("") : "";
    const zwei = bj && bj.hs.length > 1;
    const du = bj ? bj.hs.map((h, j) => `<span class="bj-hand${zwei && play && j === bj.h ? " aktiv" : ""}">${h.p.map((c, i) => karte(c, i, h.p.length, "p", j + ":" + i, h.dbl && i === 2)).join("")}</span>`).join("") : "";
    const dv = bj ? (bj.done ? bjVal(bj.d) : bjVal([bj.d[0]])) : null, pv = bj ? bj.hs.map((h) => bjVal(h.p)).join(" · ") : null;
    const pill = (v, alt, cls) => v == null ? "" : `<span class="bj-wert ${cls}${pl && v !== alt ? " spaet" : ""}" style="--d:${pl ? pl.wert : 0}ms">${v}</span>`;
    const einsatz = bj ? bj.hs.reduce((a, h) => a + h.bet, 0) : bet;
    let kreis = bjStapel(einsatz);
    if (bj && bj.done && bj.erg === "win") kreis = bjStapel(einsatz) + bjStapel(bj.plus, "gewinn" + (pl ? " spaet" : ""), pl ? pl.ende : 0);
    if (bj && bj.done && bj.erg === "lose") kreis = pl ? bjStapel(einsatz, "weg", pl.ende) : "";
    const sperr = !!pl;
    const gesetzt = bj ? bj.hs.reduce((a, h) => a + h.bet, 0) : 0;
    const spionZu = bj && bj.spion && gesetzt + (H ? H.bet : 0) > EXTRA_MAX;      /* nach dem Spion nicht über 2.500 */
    const spionKnopf = !play ? "" : bj.spion ? pwr("spion", "bjSpion", "disabled", "benutzt") : hat("spion") ? pwr("spion", "bjSpion", !sperr && gesetzt <= EXTRA_MAX ? "" : "disabled") : "";
    const kannSplit = play && !spionZu && bj.hs.length === 1 && H.p.length === 2 && bjVal([H.p[0]]) === bjVal([H.p[1]]) && S.chips >= H.bet;
    const kannDbl = play && !spionZu && H.p.length === 2 && S.chips >= H.bet;
    shell("Blackjack", `
      <div class="bj-tisch">
        ${bjFilz()}
        <span class="bj-schlitten" aria-hidden="true"><i></i></span>
        <div class="bj-reihe bank">${bank}</div>
        ${pill(dv, z && z.dv, "bank")}
        ${bj && bj.done && tip ? `<p class="bj-banner ${tipCls}${pl ? " spaet" : ""}" style="--d:${pl ? pl.ende : 0}ms">${tip}</p>` : ""}
        <div class="bj-reihe du${zwei ? " split" : ""}">${du}</div>
        ${pill(pv, z && z.pv, "du")}
        <div class="bj-kreis" id="bjKreis">${kreis}</div>
      </div>
      <div class="cs-unten">${play ? `${zwei ? `<p class="cs-val">HAND ${bj.h + 1} VON 2</p>` : ""}<div class="cs-row"><button type="button" class="cs-btn" id="bjHit" ${sperr ? "disabled" : ""}>Karte</button><button type="button" class="cs-btn gd" id="bjStand" ${sperr ? "disabled" : ""}>Halten</button></div>
        <div class="cs-row"><button type="button" class="cs-btn" id="bjDbl" ${!sperr && kannDbl ? "" : "disabled"}>Doppeln</button><button type="button" class="cs-btn" id="bjSplit" ${!sperr && kannSplit ? "" : "disabled"}>Teilen</button>${spionKnopf}</div>`
        : `${setz(sperr)}<button type="button" class="cs-go" id="bjGo" ${sperr ? "disabled" : ""}>${bj ? "Neue Runde" : "Geben"}</button>`}</div>`);
    if (pl) {
      if (pl.bal != null) { const b = $("csBal"); if (b) b.textContent = kurz(pl.bal); }
      busy = true; clearTimeout(bjTimer);
      bjTimer = setTimeout(() => {
        busy = false; bjPlan = null;
        if (bj) Object.assign(bj.zeig, { dv: bj.done ? bjVal(bj.d) : bjVal([bj.d[0]]), pv: bj.hs.map((h) => bjVal(h.p)).join(" · ") });
        if (view === "bj" && $("detail").classList.contains("casino-page")) rBj();
      }, pl.ende + 450);
    }
    if (sperr) return;
    if (play && bj.spion) bjLupe();
    if (play) {
      const key = (i) => bj.h + ":" + i;
      $("bjHit").onclick = () => {
        H.p.push(bjCard()); const v = bjVal(H.p), k = { [key(H.p.length - 1)]: 0 };
        if (v >= 21) return bjWeiter(BJ_T, k);
        bjPlan = { p: k, d: {}, flip: null, wert: BJ_T, ende: BJ_T }; rBj();
      };
      $("bjStand").onclick = () => bjWeiter(0, {});
      if ($("bjSpion")) $("bjSpion").onclick = () => { delete rad().spion; CasinoStat.extra("pw_spion"); save(); bj.spion = true; bj.lupe = null; rBj(); };
      $("bjDbl").onclick = () => { chips(-H.bet); H.bet *= 2; H.dbl = true; H.p.push(bjCard()); bjWeiter(BJ_T, { [key(2)]: 0 }); };
      $("bjSplit").onclick = () => {
        /* Teilen: zwei Hände mit gleichem Einsatz, jede bekommt eine zweite Karte. Asse bekommen nur je eine Karte. */
        chips(-H.bet);
        const a = { p: [H.p[0], bjCard()], bet: H.bet, dbl: false, split: true }, b = { p: [H.p[1], bjCard()], bet: H.bet, dbl: false, split: true };
        bj.hs = [a, b]; bj.h = 0;
        const k = { "0:1": 0, "1:1": BJ_T };
        if (a.p[0].r === 12) { bj.h = 1; return bjWeiter(2 * BJ_T, k); }
        if (bjVal(a.p) === 21) return bjWeiter(2 * BJ_T, k);
        bjPlan = { p: k, d: {}, flip: null, wert: 2 * BJ_T, ende: 2 * BJ_T }; rBj();
      };
    } else {
      wireSetz();
      document.querySelectorAll("[data-add],[data-bet]").forEach((b) => b.addEventListener("click", () => { const k = $("bjKreis"); if (k) k.innerHTML = bjStapel(bet); }));
      $("bjGo").onclick = () => {
        if (!bet) return toast("Erst Chips setzen.");
        if (!nimm(bet)) return rBj();
        bj = { hs: [{ p: [bjCard(), bjCard()], bet, dbl: false }], h: 0, d: [bjCard(), bjCard()], done: false, erg: null, plus: 0, zeig: {}, dop: dopAn() }; say("");
        const T = BJ_T, P = bj.hs[0];
        bjPlan = { p: { "0:0": 0, "0:1": 2 * T }, d: { 0: T, 1: 3 * T }, flip: null, wert: 3 * T + 450, ende: 3 * T + 450 };
        if (bjVal(P.p) === 21) {
          abz("blackjack", 2800);
          bj.done = true; const bal = S.chips;
          if (bjVal(bj.d) === 21) { bj.erg = "push"; chips(P.bet); CasinoStat.runde("bj", P.bet, P.bet, ["bj_blackjack"]); say("Beide Blackjack – Einsatz zurück."); }
          else { bj.erg = "win"; const z = abrechnen(P.bet, P.bet + Math.floor(P.bet * 1.5), bj.dop); bj.plus = z.netto; chips(z.zurueck); CasinoStat.runde("bj", P.bet, z.zurueck, ["bj_blackjack"]); say(`Blackjack! +${fmt(Math.floor(P.bet * 1.5))}${z.txt}`, "win"); }
          Object.assign(bjPlan, { flip: 4 * T, wert: 4 * T + 500, ende: 4 * T + 500, bal });
        }
        rBj(); nachOben();
      };
    }
  }
  /* Nächste Hand (nach dem Teilen) oder Runde beenden */
  function bjWeiter(start, pNeu) {
    if (bj.h < bj.hs.length - 1) {
      bj.h++;
      const N = bj.hs[bj.h];
      if (N.p[0].r === 12 || bjVal(N.p) === 21) return bjWeiter(start, pNeu);   /* geteilte Asse / 21: Hand ist fertig */
      bjPlan = { p: pNeu, d: {}, flip: null, wert: start, ende: start }; return rBj();
    }
    bjStand(start, pNeu);
  }
  /* Runde auswerten: Bank deckt auf und zieht bis 16 (nur wenn noch eine Hand im Spiel ist), dann jede Hand gegen die Bank.
     Normale Regeln: Sieg 1:1, Unentschieden = Einsatz zurück. */
  function bjStand(start = 0, pNeu = {}) {
    const n0 = bj.d.length, lebt = bj.hs.some((h) => bjVal(h.p) <= 21);
    if (lebt) while (bjVal(bj.d) < 17) bj.d.push(bjCard());
    const T = BJ_T, flip = start + 150, d = {};
    for (let i = n0; i < bj.d.length; i++) d[i] = flip + 520 + (i - n0) * T;
    const ende = (bj.d.length > n0 ? d[bj.d.length - 1] + T : flip + 520);
    const dw = bjVal(bj.d), bal = S.chips; bj.done = true;
    let zurueck = 0, einsatz = 0; const txt = [];
    bj.hs.forEach((h, j) => {
      const p = bjVal(h.p); einsatz += h.bet;
      let t;
      if (p > 21) t = "überkauft";
      else if (dw > 21 || p > dw) { zurueck += h.bet * 2; t = "gewonnen"; }
      else if (p === dw) { zurueck += h.bet; t = "unentschieden"; }
      else t = "verloren";
      txt.push((bj.hs.length > 1 ? `Hand ${j + 1}: ` : "") + t);
    });
    const netto = zurueck - einsatz, z = abrechnen(einsatz, zurueck, bj.dop);
    if (z.zurueck) chips(z.zurueck);
    CasinoStat.runde("bj", einsatz, z.zurueck, [...(bj.hs.length > 1 ? ["bj_teilen"] : []), ...(bj.hs.some((h) => h.dbl) ? ["bj_doppeln"] : [])]);
    bj.erg = netto > 0 ? "win" : zurueck === 0 ? "lose" : "push"; bj.plus = Math.max(0, z.netto);
    if (bj.hs.length > 1) say(`${txt.join(" · ")} – ${netto > 0 ? "+" + fmt(netto) : netto < 0 ? "−" + fmt(-netto) : "±0"}`, netto > 0 ? "win" : netto < 0 ? "lose" : "");
    else if (txt[0] === "überkauft") say("Überkauft – leider verloren.", "lose");
    else if (txt[0] === "gewonnen") say(dw > 21 ? `Bank überkauft – gewonnen! +${fmt(netto)}` : `Gewonnen! +${fmt(netto)}`, "win");
    else if (txt[0] === "unentschieden") say("Unentschieden – Einsatz zurück.");
    else say("Die Bank gewinnt.", "lose");
    tip += z.txt;
    bjPlan = { p: pNeu, d, flip, wert: ende, ende, bal };
   
    rBj();
  }

  /* Draw-Poker: Gewinn als Vielfaches vom Einsatz (Einsatz kommt dazu zurück) */
  const PK = [["Fünfling", 5], ["Vierling", 4], ["Full House", 3], ["Drilling", 2.5], ["Zwei Paare", 2], ["Paar", 1.5]];
  const PKKAT = [6, 5, 4, 3, 2, 1];
  function pkEval(h) {
    const z = {}; h.forEach((x) => (z[x] = (z[x] || 0) + 1));
    const c = Object.values(z).sort((a, b) => b - a);
    if (c[0] === 5) return 6;
    if (c[0] === 4) return 5;
    if (c[0] === 3 && c[1] === 2) return 4;
    if (c[0] === 3) return 3;
    if (c[0] === 2 && c[1] === 2) return 2;
    if (c[0] === 2) return 1;
    return 0;
  }
  function pkStaerke(h) {
    const z = {}; h.forEach((x) => (z[x] = (z[x] || 0) + 1));
    return Object.entries(z).map(([sy, n]) => [n, +sy]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  }
  function pkVergleich(a, b) {
    const ka = pkEval(a), kb = pkEval(b);
    if (ka !== kb) return ka > kb ? 1 : -1;
    const sa = pkStaerke(a), sb = pkStaerke(b);
    for (let i = 0; i < sa.length; i++) {
      if (!sb[i]) return 1;
      if (sa[i][0] !== sb[i][0]) return sa[i][0] > sb[i][0] ? 1 : -1;
      if (sa[i][1] !== sb[i][1]) return sa[i][1] > sb[i][1] ? 1 : -1;
    }
    return 0;
  }
  const pkQuote = (k) => { const i = PKKAT.indexOf(k); return i < 0 ? 1 : PK[i][1]; };
  /* Der Kater spielt klug und will gewinnen: Er hält alles, was zusammenpasst (Paar, zwei Paare, Drilling, Full House,
     Vierling, Fünfling) und tauscht den Rest – ohne Paar hält er sein höchstes Symbol. Deine Karten sieht er nicht.
     Simulation (je 300.000 Runden, Spieler hält ebenfalls alle Gruppen): Spieler gewinnt ~50 % der Runden und bekommt
     im Schnitt ~99 % des Einsatzes zurück; mit der bestmöglichen Spielweise nicht mehr. Gleichstand (~0,1 %): Einsatz zurück.
     Die getauschten Karten bleiben an ihrem Platz (für die Animation). */
  function katerZieht(h, deck) {
    const z = {}; h.forEach((x) => (z[x] = (z[x] || 0) + 1));
    const halt = h.map((x) => z[x] >= 2);
    if (!halt.some(Boolean)) halt[h.indexOf(Math.max.apply(null, h))] = true;
    const tausch = []; const hand = h.map((x, i) => { if (halt[i]) return x; tausch.push(i); return deck.pop(); });
    return { hand, tausch };
  }

  /* ---------- Der Kater als Dealer ---------- */
  function dealer(stimmung) {
    const aug = stimmung === "win" ? `<path d="M-9 -3 q4 -4 8 0" stroke="${aOL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M1 -3 q4 -4 8 0" stroke="${aOL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="-5" cy="-3" rx="3.4" ry="${stimmung === "lose" ? 2 : 4.2}" fill="${aOL}"/>
         <ellipse cx="5" cy="-3" rx="3.4" ry="${stimmung === "lose" ? 2 : 4.2}" fill="${aOL}"/>
         <circle cx="-6.2" cy="-4.6" r="1.1" fill="${aCR}"/><circle cx="3.8" cy="-4.6" r="1.1" fill="${aCR}"/>`;
    const maul = stimmung === "win" ? `<path d="M-7 6 q7 7 14 0" stroke="${aOL}" stroke-width="2" fill="none" stroke-linecap="round"/>`
      : stimmung === "lose" ? `<path d="M-6 9 q6 -5 12 0" stroke="${aOL}" stroke-width="2" fill="none" stroke-linecap="round"/>`
      : `<path d="M0 3 q-5 5 -8 1 M0 3 q5 5 8 1" stroke="${aOL}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 200 150" class="pk-kater" aria-hidden="true">
      <g transform="translate(100 96)">
        <path d="M-52 54 L-40 6 Q-20 -6 0 -6 Q20 -6 40 6 L52 54Z" fill="${aNV}" stroke="${aOL}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M-24 2 Q0 24 24 2 L30 54 L-30 54Z" fill="${aCR}" stroke="${aOL}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M-17 4 Q0 20 17 4 L12 22 L-12 22Z" fill="${aRD}" stroke="${aOL}" stroke-width="2"/>
        <path d="M-13 4 L0 16 L13 4 L7 -1 L-7 -1Z" fill="${aGD}" stroke="${aOL}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="0" cy="34" r="3" fill="${aGD}" stroke="${aOL}" stroke-width="1.4"/>
        <circle cx="0" cy="46" r="3" fill="${aGD}" stroke="${aOL}" stroke-width="1.4"/>
      </g>
      <g transform="translate(100 56)">
        <path d="M-30 -16 L-36 -44 L-12 -30Z" fill="${aNV}" stroke="${aOL}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M-30 -20 L-32 -36 L-19 -28Z" fill="${aRD}"/>
        <path d="M30 -16 L36 -44 L12 -30Z" fill="${aNV}" stroke="${aOL}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M30 -20 L32 -36 L19 -28Z" fill="${aRD}"/>
        <ellipse rx="34" ry="30" fill="${aNV}" stroke="${aOL}" stroke-width="2.6"/>
        ${aug}
        <path d="M-3.6 4 L3.6 4 L0 8Z" fill="${aGD}" stroke="${aOL}" stroke-width="1.2" stroke-linejoin="round"/>
        ${maul}
        <g stroke="${aCR}" stroke-width="1.6" stroke-linecap="round" opacity=".85">
          <path d="M-14 6 L-32 2 M-14 9 L-32 12 M14 6 L32 2 M14 9 L32 12"/></g>
      </g>
      <g transform="translate(46 118) rotate(-14)">
        <ellipse rx="15" ry="11" fill="${aNV}" stroke="${aOL}" stroke-width="2.4"/>
        <path d="M-7 -8 v-5 M0 -10 v-5 M7 -8 v-5" stroke="${aOL}" stroke-width="2" stroke-linecap="round"/></g>
      <g transform="translate(154 118) rotate(14)">
        <ellipse rx="15" ry="11" fill="${aNV}" stroke="${aOL}" stroke-width="2.4"/>
        <path d="M-7 -8 v-5 M0 -10 v-5 M7 -8 v-5" stroke="${aOL}" stroke-width="2" stroke-linecap="round"/></g>
    </svg>`;
  }
  const SPRUCH = { start: "Setz was – ich gebe.", draw: "Welche behältst du?",
    gewinnt: ["Verdammt noch eins!", "Das gibt’s doch nicht!", "Reines Glück. Mehr nicht.", "Grr … nimm’s und geh."],
    verliert: ["Tja. Wie schade für dich.", "Ha! Das war’s mit deinen Chips.", "Zu schön. Noch mal?", "Das Haus lacht zuletzt."] };

  /* ---------- Dealer beim Bilderpoker: Croupier mit Schnauzbart, schwarzer Weste und Bordeaux-Fliege (Standard; ?dealer=kater für den Kater) ---------- */
  const HAAR = "#2a1b12";
  /* Gemeinsame Verläufe einmal im Dokument (nicht in jeder Karte, sonst gelten sie in ausgeblendeten Teilen nicht) */
  function defs() {
    if ($("csDefs")) return;
    const v = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="${c ? 1 : 0}" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    const el = document.createElement("div"); el.id = "csDefs";
    el.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <radialGradient id="crLicht"><stop offset="0" stop-color="#ffd19a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd19a" stop-opacity="0"/></radialGradient>
      <radialGradient id="crHaut" cx="42%" cy="34%" r="72%"><stop offset="0" stop-color="#ffdcb8"/><stop offset=".62" stop-color="#eab184"/><stop offset="1" stop-color="#b8754c"/></radialGradient>
      ${v("crHaar", "#5a3d29", "#1c110a")}${v("crWeste", "#2b2f3b", "#0b0d13", 1)}${v("crSatin", "#7b8097", "#14161e", 1)}${v("crHemd", "#ffffff", "#c9c6d4")}${v("crRot", "#c01c4a", "#5c0620")}
      ${v("crMuetze", "#3f6b4d", "#193224")}${v("syWolke", "#ffffff", "#b9c9e8")}${v("syPilz", "#ee2f45", "#8c0716")}${v("syBlatt", "#ffb23e", "#e05a12")}${v("syGold", "#ffeb9a", "#b07a16", 1)}${v("syBier", "#ffd04d", "#cf7d0a")}
    </defs></svg>`;
    document.body.appendChild(el);
  }
  function croupier(stimmung) {
    defs();
    const strich = (d, w = 2.2) => `<path d="${d}" stroke="${HAAR}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const auge = (x) => `<ellipse cx="${x}" cy="-1" rx="5" ry="3.7" fill="#fffaf2"/><circle cx="${x + .4}" cy="-.8" r="2.7" fill="#4a2c18"/><circle cx="${x + .4}" cy="-.8" r="1.3" fill="#0d0705"/><circle cx="${x - .7}" cy="-2" r=".9" fill="#fff"/>${strich(`M${x - 5.4} -2.6 q5.4 -4 10.8 0`, 1.6)}`;
    /* win = der Croupier gewinnt (Schadenfreude), lose = er verliert (Wut), draw = er überlegt */
    const augen = stimmung === "win"
      ? `<g>${auge(-9)}${auge(9)}<path d="M-15 -5.500 h12 v3.200 h-12Z M3 -5.500 h12 v3.200 h-12Z" fill="#e3a679"/>${strich("M-14.500 -2.300 h11", 1.8)}${strich("M3.500 -2.300 h11", 1.8)}</g>`
      : `<g class="cr-lid">${auge(-9)}${auge(9)}</g>`;
    const brauen = stimmung === "lose" ? strich("M-15 -12 L-3.500 -6", 3.4) + strich("M15 -12 L3.500 -6", 3.4)
      : stimmung === "win" ? strich("M-15 -8 q6 -2 11 1", 2.8) + strich("M4 -11 q6 -5 11 -1.500", 2.8)
      : stimmung === "draw" ? strich("M-15 -9 q6 -3 11 0", 2.6) + strich("M4 -12 q6 -5 11 -1", 2.6)
      : strich("M-15 -9 q6 -4 11 -1", 2.6) + strich("M15 -9 q-6 -4 -11 -1", 2.6);
    const mund = stimmung === "lose" ? `<path d="M-9 18 q9 -5 18 0 q-2 6 -9 6 q-7 0 -9 -6Z" fill="#fff" stroke="#6e1c22" stroke-width="1.600"/><path d="M-8 20.500 h16 M-3 16.500 v7 M3 16.500 v7" stroke="#6e1c22" stroke-width=".9"/>`
      : stimmung === "win" ? `<path d="M-10 18 Q2 21 14 13 Q11 27 -1 26 Q-8 25 -10 18Z" fill="#6e1c22"/><path d="M-8 19 Q2 21.500 12 15.500 L11 18.500 Q2 23 -7 21.500Z" fill="#fff"/>`
      : strich("M-6 18 q6 4 12 -1", 2);
    const wut = stimmung === "lose" ? `<g class="cr-wut"><ellipse cy="6" rx="24" ry="22" fill="#e0301e" opacity=".2"/><path d="M30 -30 q3 4 8 3 M38 -37 q-1 5 3 9 M29 -38 q5 1 6 7 M45 -28 q-5 0 -7 6" stroke="#ff5a44" stroke-width="2.600" fill="none" stroke-linecap="round"/></g>` : "";
    /* Schiebermütze wie in den 1920ern: flach, weit, Schirm tief in die Stirn, Fischgrät-Tweed */
    const muetze = `<g class="cr-muetze" transform="translate(0 3)">
      <path d="M-35 -20 C-40 -34 -20 -46 3 -45 C27 -44 42 -33 35 -20 C20 -27 -18 -28 -35 -20Z" fill="url(#crMuetze)" stroke="#0e1f16" stroke-width="1.400"/>
      <path d="M-25 -34 l5 -4 5 4 5 -4 5 4 5 -4 5 4 5 -4 5 4 5 -4 5 4 M-21 -27 l5 -4 5 4 5 -4 5 4 5 -4 5 4 5 -4 5 4" stroke="#6f9a7c" stroke-width=".8" fill="none" opacity=".55"/>
      <path d="M-30 -30 C-8 -40 14 -40 32 -29" stroke="#0e1f16" stroke-width="1" fill="none" opacity=".8"/>
      <path d="M-33 -20 C-18 -30 20 -31 34 -21 C28 -12 15 -16 0 -16 C-15 -16 -27 -11 -33 -20Z" fill="#15291d" stroke="#0e1f16" stroke-width="1.200"/>
      <ellipse cx="3" cy="-44" rx="3.400" ry="2" fill="#2c4a37"/>
      <ellipse cy="-15" rx="21" ry="2.600" fill="#000" opacity=".16"/></g>`;
    return `<svg viewBox="0 0 200 150" class="pk-kater" aria-hidden="true">
      <ellipse cx="100" cy="66" rx="92" ry="72" fill="url(#crLicht)"/>
      <g class="cr-atem">
        <path d="M34 150 C36 112 54 95 80 90 L100 96 L120 90 C146 95 164 112 166 150Z" fill="url(#crHemd)"/>
        <path d="M58 150 C58 118 66 99 80 93 L100 134 L120 93 C134 99 142 118 142 150Z" fill="url(#crWeste)"/>
        <path d="M80 93 L100 134 L91 137 L73 106 L80 104Z M120 93 L100 134 L109 137 L127 106 L120 104Z" fill="url(#crSatin)"/>
        <path d="M80 90 L100 96 L90 107Z M120 90 L100 96 L110 107Z" fill="#fff" stroke="#b9b5c6" stroke-width=".8" stroke-linejoin="round"/>
        <path d="M89 82 h22 v12 q-11 8 -22 0Z" fill="#c98a5e"/>
        <path d="M98 100 L82 92 q-4 8 0 16Z M102 100 L118 92 q4 8 0 16Z" fill="url(#crRot)"/><rect x="95.5" y="95.5" width="9" height="9" rx="3" fill="url(#crRot)"/>
        <path d="M117 126 q12 9 20 1" stroke="url(#syGold)" stroke-width="1.8" fill="none"/>
        <circle cx="100" cy="142" r="2.6" fill="url(#syGold)"/>
        <rect x="68" y="107" width="18" height="8" rx="2" fill="url(#syGold)"/><text x="77" y="113.2" text-anchor="middle" font-size="5.6" font-weight="800" fill="#3a2404">ExMa</text>
        <g transform="translate(100 55)">
          <ellipse cx="-26" cy="3" rx="5" ry="7.5" fill="url(#crHaut)"/><ellipse cx="26" cy="3" rx="5" ry="7.5" fill="url(#crHaut)"/>
          <path d="M-25 -8 C-25 -28 -13 -33 0 -33 C13 -33 25 -28 25 -8 C25 14 15 33 0 33 C-15 33 -25 14 -25 -8Z" fill="url(#crHaut)"/>
          <path d="M-27 4 C-32 -26 -18 -41 3 -40 C22 -39 31 -26 27 4 L23 -6 C23 -14 21 -18 17 -21 C6 -17 -6 -18 -13 -25 C-18 -20 -22 -14 -23 -5Z" fill="url(#crHaar)"/>
          <path d="M-13 -25 C-4 -36 14 -37 23 -26" stroke="#8a6446" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>
          ${augen}
          <path d="M1 2 q4 8 -3 10" stroke="#a9653f" stroke-width="1.8" fill="none" stroke-linecap="round"/>
          <circle cx="-15" cy="9" r="4.5" fill="#e0705a" opacity=".2"/><circle cx="15" cy="9" r="4.5" fill="#e0705a" opacity=".2"/>
          <path d="M0 14.5 C-4 12 -9 17 -14 15 C-16 14 -17 12 -16 11 C-18 18 -8 20 0 16 C8 20 18 18 16 11 C17 12 16 14 14 15 C9 17 4 12 0 14.5Z" fill="${HAAR}"/>
          ${mund}
          ${muetze}${brauen}
          ${wut}
        </g>
      </g>
      <path d="M38 150 C40 134 46 124 56 120 L70 132 L62 150Z M162 150 C160 134 154 124 144 120 L130 132 L138 150Z" fill="url(#crHemd)"/>
      <g transform="translate(64 128)"><path d="M-12 -6 q10 -8 22 -2 l2 10 h-24Z" fill="url(#crHaut)" stroke="#a9653f" stroke-width="1"/>${[-12, -5.6, 0.8, 7.2].map((x) => `<rect x="${x}" y="-1" width="6" height="15" rx="3" fill="url(#crHaut)" stroke="#a9653f" stroke-width="1"/>`).join("")}<path d="M11 -5 q9 1 8 9 q-3 3 -6 -2" fill="url(#crHaut)" stroke="#a9653f" stroke-width="1"/></g>
      <g transform="translate(136 128) scale(-1 1)"><path d="M-12 -6 q10 -8 22 -2 l2 10 h-24Z" fill="url(#crHaut)" stroke="#a9653f" stroke-width="1"/>${[-12, -5.6, 0.8, 7.2].map((x) => `<rect x="${x}" y="-1" width="6" height="15" rx="3" fill="url(#crHaut)" stroke="#a9653f" stroke-width="1"/>`).join("")}<path d="M11 -5 q9 1 8 9 q-3 3 -6 -2" fill="url(#crHaut)" stroke="#a9653f" stroke-width="1"/></g>
    </svg>`;
  }
  const DEALERWAHL = (/[?&]dealer=(kater|mann)/.exec(location.search) || [])[1] || "mann";
  const gibDealer = (st) => (DEALERWAHL === "mann" ? croupier(st) : dealer(st));
  const DNAME = DEALERWAHL === "mann" ? "Croupier" : "Kater";

  /* ---------- Bilderpoker: sechs Symbole statt Kartenwerte ---------- */
  const PSYM = [{ n: "Wolke" }, { n: "Fliegenpilz" }, { n: "Blume" }, { n: "Stern" }, { n: "Bierkrug" }, { n: "ExMa" }];
  function symBild(i, sz) {
    defs();
    const o = "#1f2a44", c = "#EFE3C1";
    /* Rangfolge von unten nach oben: Wolke, Fliegenpilz, Blume, Stern, Bierkrug, ExMa */
    const inner = [
      `<path d="M-13 7 a6 6 0 0 1 1-11.6 a8 8 0 0 1 14.6-3.6 a7 7 0 0 1 11 6.4 a5.4 5.4 0 0 1-0.6 8.8Z" fill="url(#syWolke)" stroke="${o}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-7 1 q3-3 6 0" fill="none" stroke="#b8c3d6" stroke-width="1.6" stroke-linecap="round"/>`,
      `<path d="M-16 1 q0-15 16-15 q16 0 16 15Z" fill="url(#syPilz)" stroke="${o}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-12 -3 q3 -8 11 -9" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
        <circle cx="-8" cy="-5" r="2.6" fill="#fff"/><circle cx="1" cy="-9" r="2.2" fill="#fff"/><circle cx="8.6" cy="-3.6" r="2.4" fill="#fff"/><circle cx="-1.6" cy="-2" r="1.6" fill="#fff"/>
        <path d="M-6 1 h12 l1.4 12 q-7.4 3 -14.8 0Z" fill="${c}" stroke="${o}" stroke-width="2" stroke-linejoin="round"/>`,
      `<path d="M0 3 v13" stroke="#2f7a46" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M0 11 q7-6 10-2 q-4 5-10 2Z" fill="#3f9a5c" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"/>
        ${[0, 60, 120, 180, 240, 300].map((w) => `<ellipse cx="0" cy="-12" rx="4" ry="6.4" transform="rotate(${w} 0 -5)" fill="url(#syBlatt)" stroke="${o}" stroke-width="1.4"/>`).join("")}
        <circle cy="-5" r="4.6" fill="#f2b632" stroke="${o}" stroke-width="1.6"/>`,
      `<path d="M0 -16 L4.6 -5.4 L16 -4.4 L7.4 3.2 L10 14 L0 8.2 L-10 14 L-7.4 3.2 L-16 -4.4 L-4.6 -5.4Z" fill="url(#syGold)" stroke="${o}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M0 -16 L0 8.2 M16 -4.4 L0 0 M-16 -4.4 L0 0 M10 14 L0 0 M-10 14 L0 0" stroke="#8a5c0c" stroke-width=".8" opacity=".55"/>
        <path d="M0 -13 L-3.4 -4.6 L-11 -3.8" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>`,
      `<path d="M8 -6 h3.6 a4.6 4.6 0 0 1 4.6 4.6 v4.6 a4.6 4.6 0 0 1-4.6 4.6 h-3.6" fill="none" stroke="${o}" stroke-width="2.6"/>
        <rect x="-12" y="-8" width="20" height="23" rx="3" fill="url(#syBier)" stroke="${o}" stroke-width="2"/>
        <path d="M-7 -2 v13 M-2 -2 v13 M3 -2 v13" stroke="#d48f1c" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M-14 -8 q-1-8 6-7 q2-5 8-3 q5-3 8 2 q4 0 4 8Z" fill="#fffaf0" stroke="${o}" stroke-width="1.8" stroke-linejoin="round"/>`,
      `<text x="0" y="-3" text-anchor="middle" font-family="Gloock, Georgia, serif" font-size="16" fill="#12151A">EX</text>
        <text x="0" y="12" text-anchor="middle" font-family="Gloock, Georgia, serif" font-size="16" fill="#12151A">MA</text>
        <path d="M0.4 9.2 L12.4 5.4" fill="none" stroke="#B00020" stroke-width="2.2" stroke-linecap="round"/>`,
    ][i];
    /* optisch mittig: Mittelpunkt der Zeichnung auf (0,0) schieben, die flache Wolke etwas größer */
    const [sc, cx, cy] = [[1.1, -0.75, -2.35], [1, 0, 0.25], [1, 0, -1.2], [1, 0, -1], [1, 1.05, -2.05], [1, 0, -0.9]][i];
    return `<svg viewBox="-20 -20 40 40" style="width:${sz}px;height:${sz}px;display:block" aria-hidden="true"><g transform="scale(${sc}) translate(${-cx} ${-cy})">${inner}</g></svg>`;
  }
  const pokerDeck = () => {
    const d = []; for (let a = 0; a < 6; a++) for (let k = 0; k < 5; k++) d.push(a);
    for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  };
  /* Eine Bildkarte mit Vorder- und Rückseite (zum Umdrehen). sym = null → nur Rücken */
  let pkPlan = null, pkTimer = 0;
  const PK_T = 150;
  function pkKarte(sym, cls, attr, d, f) {
    const btn = !!attr, tag = btn ? "button" : "span";
    return `<${tag}${btn ? ' type="button"' : ""} class="pk-k3 ${cls || ""}" ${attr || ""} style="--d:${d || 0}ms;--f:${f || 0}ms"${sym !== null ? ` aria-label="${PSYM[sym].n}"` : ""}>`
      + `<span class="pk-in"><span class="v">${sym === null ? "" : symBild(sym, 38) + `<em>${sym === 1 ? "Pilz" : sym === 4 ? "Bier" : PSYM[sym].n}</em>`}</span><span class="h"></span></span></${tag}>`;
  }
  /* Spion: Lupe über den Tisch ziehen, nur darunter sieht man die verdeckte Karte */
  function bjLupe() {
    const tisch = document.querySelector(".bj-tisch"), karte = document.querySelector(".bj-reihe.bank > :nth-child(2)");
    if (!tisch || !karte) return;
    const c = bj.d[1], D = 92, t = tisch.getBoundingClientRect(), k = karte.getBoundingClientRect();
    const kx = k.left - t.left, ky = k.top - t.top;
    if (!bj.lupe) bj.lupe = { x: Math.min(t.width - D / 2 - 6, kx + k.width + 46), y: ky + k.height + 8 };
    const el = document.createElement("div"); el.className = "bj-lupe";
    el.innerHTML = `<div class="glas"><span class="lk${c.s === 1 || c.s === 2 ? " red" : ""}" style="width:${k.width}px;height:${k.height}px"><b>${RANKS[c.r]}</b><i>${SUITS[c.s]}</i></span></div><i class="griff"></i>`;
    tisch.appendChild(el);
    const lk = el.querySelector(".lk");
    const setze = () => {
      const { x, y } = bj.lupe;
      el.style.transform = `translate(${x - D / 2}px, ${y - D / 2}px)`;
      const dx = kx - (x - D / 2) - 4, dy = ky - (y - D / 2) - 4;
      lk.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    setze();
    el.onpointerdown = (e) => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const sx = bj.lupe.x - e.clientX, sy = bj.lupe.y - e.clientY;
      el.onpointermove = (m) => { bj.lupe = { x: Math.max(20, Math.min(t.width - 20, m.clientX + sx)), y: Math.max(20, Math.min(t.height - 20, m.clientY + sy)) }; setze(); };
      el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
    };
  }
  const pkRang = () => `<div class="pk-rang"><span>Bei gleichem Blatt zählt das Symbol</span><span class="sy">${PSYM.map((s, i) => `${i ? "<em>‹</em>" : ""}<span class="sy-k">${symBild(i, 20)}</span>`).join("")}</span></div>`;

  function rPk() {
    const pl = pkPlan, draw = pk && pk.phase === "draw", fertig = pk && pk.phase === "done";
    const res = fertig ? pkEval(pk.h) : null, verg = fertig ? pkVergleich(pk.h, pk.d) : null;
    const laune = draw ? "draw" : !pk ? "start" : verg > 0 ? "gewinnt" : verg < 0 ? "verliert" : "start";
    const katerKat = fertig ? pkEval(pk.d) : null;
    const sp = pl ? " spaet" : "", sd = pl ? ` style="--d:${pl.ende}ms"` : "";
    /* Während der Animation verrät der Kater noch nichts */
    const stimmung = pl && fertig ? "draw" : laune === "gewinnt" ? "lose" : laune === "verliert" ? "win" : laune;
    const spruch = pl && fertig ? (pk.dTausch ? `Ich tausche ${pk.dTausch === 1 ? "eine Karte" : pk.dTausch + " Karten"}.` : "Ich bleibe so.") : Array.isArray(SPRUCH[laune]) ? SPRUCH[laune][(pk.h.reduce((a, x, i) => a + x * (i + 1), 0) + pk.bet) % SPRUCH[laune].length] : SPRUCH[laune] || SPRUCH.start;
    const dKarten = pk ? pk.d.map((c, i) => {
      const d = pl && pl.d[i] != null ? pl.d[i] : null, auf = fertig && pl && pl.auf != null;
      return pkKarte(fertig ? c : null, [d != null ? "neu" : "", !fertig ? "zu" : auf ? "dreh" : ""].join(" "), "", d, auf ? pl.auf + i * 110 : 0);
    }).join("") : Array(5).fill(pkKarte(null, "zu")).join("");
    const pKarten = pk ? pk.h.map((c, i) => {
      const d = pl && pl.p[i] != null ? pl.p[i] : null;
      return `<span class="pk-platz">${pkKarte(c, [pk.hold[i] ? "hold" : "", d != null ? "neu dreh" : ""].join(" "), `data-h="${i}"${pl ? " disabled" : ""}`, d, d != null ? d + 180 : 0)}
        <span class="pk-halt${pk.hold[i] ? " an" : ""}">Halten</span></span>`;
    }).join("") : Array(5).fill(`<span class="pk-platz">${pkKarte(null, "zu")}<span class="pk-halt"></span></span>`).join("");
    shell("Bilderpoker", `
      <div class="pk-buehne">
        <span class="pk-lampe"></span>
        ${gibDealer(stimmung)}
        <span class="pk-tresen"></span>
        <span class="pk-sprech ${pl && fertig ? "" : laune}">${spruch}</span>
        <span class="pk-dhand">${dKarten}</span>
      </div>
      <p class="cs-val${fertig ? sp : ""}"${fertig ? sd : ""}>${fertig ? DNAME.toUpperCase() + ": " + (katerKat ? PK[PKKAT.indexOf(katerKat)][0] : "nichts") + " · " + (pk.dTausch ? (pk.dTausch === 1 ? "1 Karte" : pk.dTausch + " Karten") + " getauscht" : "nichts getauscht") : draw ? "TIPPE AN, WAS DU BEHÄLTST" : "SCHLAG DEN " + DNAME.toUpperCase()}</p>
      <div class="pk-hand">${pKarten}</div>
      <p class="cs-msg ${tipCls}${sp}" id="csMsg"${sd}>${tip}</p>
      <div class="pk-tab">${PK.map(([n, m], i) => `<span class="${res === PKKAT[i] ? "hit" : ""}">${n}<b>×${String(m).replace(".", ",")}</b></span>`).join("")}${pkRang()}</div>
      <div class="cs-unten">${draw ? `<div class="cs-glass" style="padding:11px 14px;display:flex;justify-content:space-between;align-items:center">
          <span class="cs-dim">Einsatz</span><b style="font-family:var(--f-display);font-size:20px">${fmt(pk.bet)}</b></div>
        <div class="cs-row cs-pwrrow"><button type="button" class="cs-go" id="pkDraw"${pl ? " disabled" : ""}>Tauschen</button>${hat("tausch") ? pwr("tausch", "pkExtra", pl ? "disabled" : "", pk.bet > EXTRA_MAX ? "benutzt" : "") : ""}</div>`
        : `${setz(!!pl)}<button type="button" class="cs-go" id="pkGo"${pl ? " disabled" : ""}>${pk ? "Neue Runde" : "Geben"}</button>`}</div>`);
    if (pl) {
      if (pl.bal != null) { const b = $("csBal"); if (b) b.textContent = kurz(pl.bal); }
      busy = true; clearTimeout(pkTimer);
      pkTimer = setTimeout(() => { busy = false; pkPlan = null; if (view === "pk" && $("detail").classList.contains("casino-page")) rPk(); }, pl.ende + 400);
      return;
    }
    if (draw) {
      document.querySelectorAll("[data-h]").forEach((b) => b.addEventListener("click", () => {
        const i = +b.dataset.h; pk.hold[i] = !pk.hold[i]; b.classList.toggle("hold", pk.hold[i]);
        b.parentNode.querySelector(".pk-halt").classList.toggle("an", pk.hold[i]);
      }));
      if ($("pkExtra")) $("pkExtra").onclick = () => {
        if (pk.bet > EXTRA_MAX) return toast(`Extra-Tausch geht nur bis ${fmt(EXTRA_MAX)} Einsatz.`);
        /* zusätzlicher Tausch: nur deine Karten, der Croupier wartet */
        const weg = [0, 1, 2, 3, 4].filter((i) => !pk.hold[i]);
        if (!weg.length) return toast("Halte nicht alle Karten.");
        delete rad().tausch; CasinoStat.extra("pw_tausch"); save();
        const p = {}; weg.forEach((i, k) => { pk.h[i] = pk.deck.pop(); p[i] = k * PK_T; });
        pkPlan = { p, d: {}, auf: null, ende: weg.length * PK_T + 300 };
        rPk();
      };
      $("pkDraw").onclick = () => {
        /* Einmalig: beim ersten normalen Tausch auf das Power-up hinweisen */
        if ($("pkExtra") && !S.pkTipp && pk.bet <= EXTRA_MAX) {
          S.pkTipp = 1; save();
          $("pkExtra").insertAdjacentHTML("afterend", `<span class="cs-sprechtipp" role="status">Du willst dein Power-up nutzen? Dann drück hier!<small>Sonst nochmal auf „Tauschen“.</small></span>`);
          return;
        }
        /* erst du, dann der Kater – er zieht vom selben Stapel, ohne deine Karten zu kennen */
        /* Danach werden beide Hände sortiert (gleiche Bilder nebeneinander, die größte Gruppe links), die neuen Karten fliegen an ihren Platz */
        const sortiert = (arr) => { const z = {}; arr.forEach((x) => (z[x.c] = (z[x.c] || 0) + 1)); return arr.sort((a, b) => z[b.c] - z[a.c] || b.c - a.c); };
        let k = 0;
        const pH = sortiert(pk.h.map((c, i) => (pk.hold[i] ? { c, neu: false } : { c: pk.deck.pop(), neu: true })));
        const kz = katerZieht(pk.d, pk.deck); pk.dTausch = kz.tausch.length;
        const dH = sortiert(kz.hand.map((c, i) => ({ c, neu: kz.tausch.includes(i) })));
        const pNeu = {}; pH.forEach((x, i) => { if (x.neu) pNeu[i] = k++ * PK_T; });
        pk.h = pH.map((x) => x.c); pk.d = dH.map((x) => x.c);
        const t0 = k * PK_T + 350, dNeu = {}; let j = 0; dH.forEach((x, i) => { if (x.neu) dNeu[i] = t0 + j++ * PK_T; });
        const auf = t0 + kz.tausch.length * PK_T + 500, ende = auf + 5 * 110 + 350;
        pk.phase = "done"; pk.hold = [];
        const v = pkVergleich(pk.h, pk.d), kat = pkEval(pk.h), bal = S.chips;
        const roh = v > 0 && kat ? pk.bet * pkQuote(kat) : v >= 0 ? pk.bet : 0, z = abrechnen(pk.bet, roh, pk.dop);
        if (z.zurueck) chips(z.zurueck);
        CasinoStat.runde("pk", pk.bet, z.zurueck, ["pk_" + (["fuenfling", "vierling", "fullhouse", "drilling", "zweipaare", "paar"][PKKAT.indexOf(kat)] || "nichts")]);
        if (["Full House", "Vierling", "Fünfling"].includes((PK[PKKAT.indexOf(kat)] || [])[0])) abz("vollhaus", ende + 800);
        if (v > 0 && kat) say(`${PK[PKKAT.indexOf(kat)][0]}! +${fmt(Math.floor(roh) - pk.bet)}`, "win");
        else if (v > 0) say("Beide ohne Paar, dein Symbol ist höher – Einsatz zurück.");
        else if (v === 0) say("Gleichstand – Einsatz zurück.");
        else say(`${DNAME === "Kater" ? "Der Kater" : "Der Croupier"} hat das bessere Blatt.`, "lose");
        tip += z.txt;
        pkPlan = { p: pNeu, d: dNeu, auf, ende, bal };
       
        rPk(); nachOben();
      };
    } else {
      wireSetz();
      $("pkGo").onclick = () => {
        if (!nimm(bet)) return rPk();
        const deck = pokerDeck();
        pk = { deck, h: deck.splice(0, 5), d: deck.splice(0, 5), hold: [], phase: "draw", bet, dTausch: 0, dop: dopAn() };
        say("");
        const d = {}, p = {}; for (let i = 0; i < 5; i++) { d[i] = i * 90; p[i] = 500 + i * PK_T; }
        pkPlan = { p, d, auf: null, ende: 500 + 5 * PK_T + 200 };
        rPk(); nachOben();
      };
    }
  }

  /* Roulette wie am echten Tisch (hochkant): oben das Rad, daneben die Zahl groß, darunter der Tisch mit Null oben, 3 × 12 Zahlen,
     links die einfachen Chancen und Dutzende, unten die drei Spalten (2:1). Du wählst einen Chip-Wert, jeder Tipp aufs Feld legt
     diesen Chip dort ab (Betrag steht auf dem Feld). Gewinn je Feld: Einsatz × (Quote + 1) × 1,1; bei 0 bekommen Außenfelder den Einsatz zurück. */
  const OUT = [["Rot", (z) => ROT.has(z), 1], ["Schwarz", (z) => z && !ROT.has(z), 1], ["Gerade", (z) => z && z % 2 === 0, 1], ["Ungerade", (z) => z % 2 === 1, 1], ["1–18", (z) => z >= 1 && z <= 18, 1], ["19–36", (z) => z >= 19, 1],
    ["1–12", (z) => z >= 1 && z <= 12, 2], ["13–24", (z) => z >= 13 && z <= 24, 2], ["25–36", (z) => z >= 25, 2],
    ["2:1", (z) => z % 3 === 1, 2], ["2:1", (z) => z > 0 && z % 3 === 2, 2], ["2:1", (z) => z > 0 && z % 3 === 0, 2]];
  const RL_RAND = [[4, 0], [2, 1], [0, 2], [1, 3], [3, 4], [5, 5]];            /* [Wett-Nr., Position von oben] */
  const rlK = (z) => (z === 0 ? "g" : ROT.has(z) ? "r" : "s");
  const rlName = (z) => (z === 0 ? "Null" : ROT.has(z) ? "Rot" : "Schwarz");
  const rlSumme = () => Object.values(rl.bets).reduce((a, b) => a + b, 0);
  function rlMarke(k) {
    const a = rl.bets[k]; if (!a) return "";
    const v = [250, 100, 50, 25, 10].find((x) => a >= x) || 10;
    const t = a >= 1000 ? (a / 1000).toFixed(a % 1000 ? 1 : 0).replace(".", ",") + "k" : a;
    return `<span class="rl-m${v === 250 ? " gd" : ""}${String(t).length >= 4 ? " w4" : String(t).length === 3 ? " w3" : ""}">${ch(FARBE[v], null)}<b>${t}</b></span>`;
  }
  /* Auswertung je Feld: faire Auszahlung und Bonus getrennt, siehe mitBonus */
  function rlZahlt(bets, z) {
    const einsatz = Object.values(bets).reduce((a, b) => a + b, 0);
    let fair = 0, plus = 0, bonus = 0; const gew = [];
    for (const [k2, a] of Object.entries(bets)) {
      if (k2[0] === "z") {
        if (+k2.slice(1) !== z) continue;
        fair += a * 36; plus += a * 35; bonus += Math.floor(a * 36 * 1.1 * (z === 0 ? 37 / 36 : 1)) - a * 36; gew.push(k2);
      } else {
        const o = OUT[+k2.slice(1)];
        if (o[1](z)) { fair += a * (o[2] + 1); plus += a * o[2]; bonus += a * (o[2] + 1) * 0.1; gew.push(k2); }
        else if (z === 0) fair += a;
      }
    }
    return { zurueck: mitBonus(fair, plus, bonus, einsatz), gew };
  }
  /* Tischregel: Es muss mindestens eine Zahl geben, bei der man Chips verliert */
  const rlOhneRisiko = (bets) => { const e = Object.values(bets).reduce((a, b) => a + b, 0); return KESSEL.every((z) => rlZahlt(bets, z).zurueck >= e); };
  /* Bubbles ↶ (letzten Chip) und ✕ (Feld räumen), ploppen aus dem Chip und verschwinden von selbst */
  let blase = null, blaseUhr = 0;
  function rlBlaseWeg() { blase = null; clearTimeout(blaseUhr); const el = $("rlBlase"); if (el) el.remove(); }
  function rlBlase(k) {
    const neu = k !== undefined && k !== blase;
    if (k !== undefined) { blase = k; clearTimeout(blaseUhr); blaseUhr = setTimeout(rlBlaseWeg, 3000); }
    const alt = $("rlBlase"); if (alt) alt.remove();
    const t = document.querySelector(".rl-tisch"), f = t && blase && t.querySelector(`[data-k="${blase}"]`);
    if (!f || !rl.bets[blase] || busy) return;
    const el = document.createElement("div"); el.id = "rlBlase"; el.className = "rl-blase" + (neu ? " neu" : "");
    el.style.left = `${Math.min(t.clientWidth - 44, Math.max(44, f.offsetLeft + f.offsetWidth / 2))}px`;
    el.style.top = `${f.offsetTop}px`;
    el.innerHTML = `<button type="button" data-b="1" aria-label="Letzten Chip zurücknehmen">↶</button><button type="button" data-b="x" aria-label="Feld abräumen">✕</button>`;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-b]"); if (!b || busy) return;
      const feld = blase, i = rl.hist.map((h) => h[0]).lastIndexOf(feld);
      if (b.dataset.b === "x") { delete rl.bets[feld]; rl.hist = rl.hist.filter((h) => h[0] !== feld); }
      else if (i >= 0) { rl.bets[feld] -= rl.hist[i][1]; rl.hist.splice(i, 1); if (rl.bets[feld] <= 0) delete rl.bets[feld]; }
      say(""); rRl(); if (rl.bets[feld]) rlBlase(feld); else rlBlaseWeg();
    });
    t.appendChild(el);
  }
  function rRl() {
    const sum = rlSumme(), dis = busy ? "disabled" : "";
    const feld = (k, cls, area, label) => `<button type="button" class="rl-f ${cls}${rl.bets[k] ? " has" : ""}${rl.gew && rl.gew.includes(k) ? " win" : ""}" data-k="${k}" style="grid-area:${area}" ${dis}>${label}${rlMarke(k)}</button>`;
    let tisch = feld("z0", "g", "1 / 3 / 2 / 6", "<span>0</span>");
    for (let z = 1; z <= 36; z++) tisch += feld("z" + z, rlK(z) + (rl.last === z ? " last" : ""), `${2 + Math.floor((z - 1) / 3)} / ${3 + (z - 1) % 3} / span 1 / span 1`, `<span>${z}</span>`);
    RL_RAND.forEach(([o, pos]) => { tisch += feld("o" + o, "ro " + (o === 0 ? "r" : o === 1 ? "s" : ""), `${2 + pos * 2} / 1 / span 2 / span 1`, `<span class="v">${OUT[o][0]}</span>`); });
    [6, 7, 8].forEach((o, i) => { tisch += feld("o" + o, "ro dz", `${2 + i * 4} / 2 / span 4 / span 1`, `<span class="v">${OUT[o][0]}</span>`); });
    [9, 10, 11].forEach((o, i) => { tisch += feld("o" + o, "ro sp", `14 / ${3 + i} / span 1 / span 1`, `<span>2:1</span>`); });
    const letzt = rl.last, kl = letzt === null ? "n" : rlK(letzt);
    const stat = sum ? `Auf dem Tisch: ${fmt(sum)} · Chip-Wert ${rl.wert}` : `Chip-Wert ${rl.wert} wählen, dann Felder antippen`;
    shell("Roulette", `
      <div class="rl-top">
        <div class="rl-wheel">${wheel().replace("<svg", `<svg id="rlW" style="transform:rotate(${rl.rot}deg)"`)}<i class="rl-ball" id="rlBall"></i><i class="rl-ptr"></i></div>
        <div class="rl-zahl"><div class="rl-big ${kl}" id="rlBig"><b id="rlN">${letzt === null ? "–" : letzt}</b></div><span class="rl-fn" id="rlF">${letzt === null ? "Setz deine Chips" : rlName(letzt)}</span>
          <span class="rl-hist">${rl.recent.map((z) => `<i class="${rlK(z)}">${z}</i>`).join("")}</span></div>
      </div>
      <p class="cs-msg rl-msg ${tipCls}" id="csMsg">${tip || stat}</p>
      <div class="rl-tisch">${tisch}</div>
      <div class="rl-chips">${[10, 25, 50, 100, 250].map((v) => `<button type="button" class="cs-chip${rl.wert === v ? " on" : ""}" data-w="${v}" aria-label="Chip-Wert ${v}" ${dis}>${ch(FARBE[v], v)}</button>`).join("")}</div>
      <div class="cs-row"><button type="button" class="cs-btn" id="rlClr" ${busy || !sum ? "disabled" : ""}>Abräumen</button><button type="button" class="cs-go" id="rlGo" style="flex:1.6" ${busy ? "disabled" : ""}>Drehen</button></div>`);
    rlBall(0, rl.last === null ? "bahn" : "fach");
    document.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      if (busy) return;
      if (rlSumme() + rl.wert > S.chips) { say("So viele Chips hast du nicht.", "lose"); return rRl(); }
      const k = b.dataset.k; rl.bets[k] = (rl.bets[k] || 0) + rl.wert; rl.hist.push([k, rl.wert]); rl.gew = null; say(""); rRl(); rlBlase(k);
    }));
    rlBlase();
    document.querySelectorAll("[data-w]").forEach((b) => b.addEventListener("click", () => { if (busy) return; rl.wert = +b.dataset.w; say(""); rRl(); }));
    $("rlClr").onclick = () => { rlBlaseWeg(); rl.bets = {}; rl.hist = []; rl.gew = null; say(""); rRl(); };
    $("rlGo").onclick = () => {
      if (busy) return;
      rlBlaseWeg();
      const einsatz = rlSumme();
      if (!einsatz) { say("Erst Chips auf den Tisch legen.", "lose"); return rRl(); }
      if (rlOhneRisiko(rl.bets)) { say("So kannst du nicht verlieren – nimm ein Feld weg.", "lose"); return rRl(); }
      if (!nimm(einsatz)) return rRl();
      const bets = { ...rl.bets };
      const z = rnd(37), i = KESSEL.indexOf(z), dop = dopAn(); busy = true; say(""); rl.gew = null;
      const von = rl.rot, bis = rl.rot - (rl.rot % 360) + 360 * 5 - i * 360 / 37;
      rRl();
      const svg = $("rlW"), segs = svg ? [...svg.querySelectorAll("path")].slice(0, 37) : [], big = $("rlBig"), nEl = $("rlN"), fEl = $("rlF");
      svg.style.transition = "none";
      let oben = -1; const t0 = performance.now(), T = 3000;
      const schritt = (t) => {
        const p = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - p, 3), r = von + (bis - von) * e;
        svg.style.transform = `rotate(${r}deg)`;
        { const s = Math.min(1, Math.max(0, (p - .6) / .22)), sm = s * s * (3 - 2 * s), wob = p > .82 ? Math.sin((p - .82) * 46) * (1 - p) * 3.2 : 0;
          rlBall(-1440 * Math.pow(1 - p, 2.2), (inner) => inner + 4 - (inner + 4 - inner * .83) * sm + wob); }
        const k = Math.round((((-r) % 360) + 360) % 360 / (360 / 37)) % 37;
        if (k !== oben) {
          if (segs[oben]) segs[oben].classList.remove("hl"); oben = k; if (segs[k]) segs[k].classList.add("hl");
          const zz = KESSEL[k]; nEl.textContent = zz; big.className = "rl-big " + rlK(zz); fEl.textContent = rlName(zz);
        }
        if (p < 1) return requestAnimationFrame(schritt);
        rl.rot = bis; busy = false; rl.last = z; rl.recent = [z, ...rl.recent].slice(0, 8);
        const { zurueck, gew } = rlZahlt(bets, z);
        rl.gew = gew;
        if (z === 0 && bets.z0) abz("nullnummer", 900);
        const netto = zurueck - einsatz, farbe = rlName(z), a = abrechnen(einsatz, zurueck, dop);
        if (a.zurueck) chips(a.zurueck);
        CasinoStat.runde("rl", einsatz, a.zurueck, ["rl_" + (z === 0 ? "n" : ROT.has(z) ? "r" : "s"), ...[...new Set(Object.keys(bets).map((k) => (k === "z0" ? "z0" : k[0] === "z" ? "zahl" : k === "o0" || k === "o1" ? "farbe" : "rest")))].map((k) => "rl_" + k)]);
        say(netto > 0 ? `${z} · ${farbe} – gewonnen! +${fmt(netto)}` : netto === 0 ? `${z} · ${farbe} – Einsatz zurück.` : zurueck ? `${z} · ${farbe} – ${fmt(zurueck)} zurück (−${fmt(-netto)})` : `${z} · ${farbe} – leider nicht.`, netto > 0 ? "win" : netto < 0 ? "lose" : "");
        tip += a.txt;
        if (view === "rl" && $("detail").classList.contains("casino-page")) rRl();
       
      };
      requestAnimationFrame(schritt);
    };
  }

  /* Diamantenfeld: 25 Felder, 1–5 Bomben. Quote steigt flach: 0,97 × (faire Quote)^0,6, mindestens ×1, bei ×100 wird automatisch ausgezahlt. */
  const KF_DIA = `<svg viewBox="-8 -8 16 16" width="26" height="26" aria-hidden="true"><path d="M-6 -3 L-3 -6 H3 L6 -3 L0 6Z" fill="#2fbf71" stroke="#0f5132" stroke-width="1"/><path d="M-6 -3 H6 M-3 -6 L-1.5 -3 L0 6 L1.5 -3 L3 -6" fill="none" stroke="#c9f7dc" stroke-width=".7"/></svg>`, KF_BOM = `<svg viewBox="-8 -9 16 16" width="26" height="26" aria-hidden="true"><circle cy="1.2" r="4.6" fill="#15171c"/><rect x="-1.6" y="-5.4" width="3.2" height="2.6" rx=".6" fill="#3a3f4a"/><path d="M0 -5.4 q1.5-2.2 3.4-1.6" fill="none" stroke="#C8A951" stroke-width=".9"/><circle cx="3.8" cy="-7.2" r="1.1" fill="#f28c28"/><circle cx="-1.6" cy="-.4" r="1.1" fill="#fff" opacity=".5"/></svg>`;
  const binom = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  const kfMult = (k, m) => (k ? Math.min(100, Math.max(1, .97 * Math.pow(binom(25, k) / binom(25 - m, k), .6))) : 0);
  function rKf() {
    const n = kf ? kf.n : (rKf.n || 3), play = kf && !kf.done, k = kf ? kf.open.length : 0;
    const m = kf ? kfMult(k, n) : 0, next = kfMult(k + 1, n);
    shell("Diamantenfeld", `
      <div class="cs-glass"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="cs-big" style="color:#C8A951">×${(play || (kf && kf.cash) ? m : 0).toFixed(2).replace(".", ",")}</span><span class="cs-dim">${n} ${n === 1 ? "Bombe" : "Bomben"} versteckt</span></div>
        <div class="cs-feld" style="margin-top:12px">${Array.from({ length: 25 }, (_, i) => {
          const o = kf && kf.open.includes(i), kat = kf && kf.done && kf.kat.includes(i);
          return `<button type="button" data-f="${i}" class="${o ? "ok" : kat ? "kat" : ""}${(o && kf.neu === i) || (kat && !kf.gezeigt) ? " neu" : ""}" ${play && !o ? "" : "disabled"} aria-label="Feld ${i + 1}">${o ? KF_DIA : kat ? KF_BOM : ""}</button>`;
        }).join("")}</div>
      </div>
      ${msg()}
      <div class="cs-unten">${play ? `<div class="cs-glass cs-kfstand"><div class="cs-stats"><div><b>${fmt(kf.bet)}</b><span>Einsatz</span></div><div><b>${fmt(kf.bet * m)}</b><span>Jetzt sicher</span></div><div><b>×${next.toFixed(2).replace(".", ",")}</b><span>Nächstes Feld</span></div></div></div><div class="cs-row"><button type="button" class="cs-go" id="kfCash" ${k ? "" : "disabled"}>${k ? fmt(kf.bet * m) + " mitnehmen" : "Feld aufdecken"}</button>${hat("blind") ? pwr("blind", "kfPwr", "", kf.bet > EXTRA_MAX ? "benutzt" : "") : ""}</div>`
        : `<div class="cs-glass"><p class="cs-dim" style="margin-bottom:8px">Wie viele Bomben?</p><div class="cs-anz">${[1, 2, 3, 4, 5].map((x) => `<button type="button" class="cs-btn${x === n ? " on" : ""}" data-n="${x}">${x}</button>`).join("")}</div></div>
           ${setz(false)}<div class="cs-row cs-pwrrow"><button type="button" class="cs-go" id="kfGo">Los</button>${hat("blind") ? pwr("blind", "kfPwr") : ""}</div>`}</div>`);
    if (kf) { kf.neu = null; if (kf.done) kf.gezeigt = true; }
    if ($("kfPwr")) $("kfPwr").onclick = () => toast(`Blindgänger ist bereit und wirkt von selbst (bis ${fmt(EXTRA_MAX)} Einsatz).`);
    if (play) {
      document.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => {
        const i = +b.dataset.f;
        if (kf.kat.includes(i)) {
          kf.done = true;
          /* Blindgänger: einmal verziehen, der Einsatz kommt zurück */
          if (hat("blind") && kf.bet <= EXTRA_MAX) { delete rad().blind; CasinoStat.extra("pw_blind"); chips(kf.bet); save(); say("Blindgänger! Bombe hochgegangen, Einsatz zurück.", ""); rKf(); return muenze("blind", "Blindgänger!", "Dein Einsatz ist zurück."); }
          const z = abrechnen(kf.bet, 0, kf.dop); if (z.zurueck) chips(z.zurueck); CasinoStat.runde("kf", kf.bet, z.zurueck, ["kf_bombe", "kf_m" + kf.n]); say("Bombe! Einsatz weg." + z.txt, "lose"); return rKf();
        }
        kf.open.push(i); kf.neu = i; const mm = kfMult(kf.open.length, kf.n);
        if (mm >= 100 || kf.open.length === 25 - kf.n) return kfCash();
        rKf();
      }));
      $("kfCash").onclick = () => { if (kf.open.length) kfCash(); };
    } else {
      document.querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", () => { rKf.n = +b.dataset.n; kf = null; rKf(); }));
      wireSetz();
      $("kfGo").onclick = () => {
        if (!nimm(bet)) return rKf();
        const kat = []; while (kat.length < n) { const x = rnd(25); if (!kat.includes(x)) kat.push(x); }
        kf = { n, kat, open: [], bet, done: false, dop: dopAn() }; say(""); rKf();
      };
    }
  }
  function kfCash() { const m = kfMult(kf.open.length, kf.n), roh = Math.floor(kf.bet * m), z = abrechnen(kf.bet, roh, kf.dop); chips(z.zurueck); kf.done = true; kf.cash = true; CasinoStat.runde("kf", kf.bet, z.zurueck, ["kf_cash", "kf_m" + kf.n]); if (m >= 10) abz("schatz", 900); say(`Mitgenommen: +${fmt(roh - kf.bet)}${m >= 100 ? " (×100 erreicht)" : ""}${z.txt}`, "win"); rKf(); }

  /* ---------- Plinko: 16 Reihen, ~101 % zurück. Power-up: 3 Balken für 10 Bälle (höchstens 250 je Ball) ---------- */
  const PL_M = [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, .6, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16];
  const PL_F = ["#e0103c", "#ee2b33", "#f4392c", "#f94f28", "#fb6a23", "#fd801b", "#fd9514", "#ffab0c", "#ffc400"];
  const PL_D = 19.5, PL_CX = 175, PL_MAX = 250;
  const plY = (r) => 22 + r * 20;
  const plPinX = (r, j) => PL_CX + (j - (r + 2) / 2) * PL_D;       /* Reihe r hat r+3 Nadeln */
  const plPos = () => S.pl || (S.pl = { b: [], rest: 0 });
  const plDa = () => hat("wurf") || plPos().rest > 0;              /* Balken-Extra nutzbar */
  const PL_SERIE = 100;                                            /* höchstens so viele je Halten */
  let plEdit = false, plGeuebt = false, plLauf = null;

  /* Balken-Knopf: gesetzte Balken werden grau */
  const plIcon = (n) => `<svg viewBox="-18 -18 36 36" aria-hidden="true"><circle r="16.8" fill="#b8964f"/><circle r="15.4" fill="#7a3d12"/>${[[-9, -5, 3, -10], [-4, 3, 8, -2], [-9, 10, 3, 5]].map((l, i) => `<line x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}" stroke="${i >= 3 - n ? "#8d857a" : "#ffd98a"}" stroke-width="3.6" stroke-linecap="round"/>`).join("")}</svg>`;

  function plBalken() {
    return plPos().b.map(([r, j, d]) => { const a = plPinX(r, j), b = plPinX(r, j + 1), y = plY(r); return `<line x1="${a}" y1="${y + (d ? -5 : 4)}" x2="${b}" y2="${y + (d ? 4 : -5)}" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>`; }).join("");
  }
  function plBrett() {
    let s = "";
    for (let r = 0; r < 16; r++) for (let j = 0; j < r + 3; j++) s += `<circle cx="${plPinX(r, j)}" cy="${plY(r)}" r="2.6" fill="#f4efe2"/>`;
    PL_M.forEach((m, k) => { const x = PL_CX + (k - 8) * PL_D; s += `<g id="plF${k}" class="pl-fach"><rect x="${x - 9.3}" y="${plY(16) - 8}" width="18.6" height="24" rx="4" fill="${PL_F[Math.min(k, 16 - k)]}"/><text x="${x}" y="${plY(16) + 7}" text-anchor="middle">${String(m).replace(".", ",")}</text></g>`; });
    /* Vormachen: Finger zieht eine Brücke, bis man selbst einen Balken gesetzt hat */
    const x0 = plPinX(5, 3), x1 = plPinX(5, 4), y = plY(5);
    const zeig = plEdit && !plGeuebt ? `<g class="pl-zeig" pointer-events="none"><line class="pl-zstrich" x1="${x0}" y1="${y - 5}" x2="${x1}" y2="${y + 4}" pathLength="1"/><g class="pl-finger"><g transform="translate(${x0} ${y - 3})"><path d="M-3 0a3 3 0 0 1 6 0v11l8 2q4 1 3 6l-2 10H-4l-8-12q-1-4 3-3l6 4Z" fill="#fff" stroke="#1a1208" stroke-width="1.6" stroke-linejoin="round"/></g></g></g>` : "";
    return `<svg class="pl-brett${plEdit ? " edit" : ""}" id="plSvg" viewBox="0 0 350 362" role="img" aria-label="Plinko-Brett">${s}<g id="plB">${plBalken()}</g><g id="plK"></g>${zeig}</svg>`;
  }

  function rDc() {
    const P = plPos(), n = P.b.length;
    shell("Plinko", `
      <div class="cs-glass pl-kasten">${plBrett()}</div>
      <p class="cs-msg ${tipCls}" id="csMsg">${tip || (plEdit ? "Zieh von Nadel zu Nadel · Balken antippen löscht ihn" : P.rest > 0 ? `Balken gelten noch für ${P.rest} ${P.rest === 1 ? "Ball" : "Bälle"}` : "")}</p>
      <div class="cs-unten">${setz(false)}
        <div class="cs-row cs-pwrrow"><button type="button" class="cs-go pl-go" id="plGo">Fallen lassen<small id="plMax"></small></button>${plDa() ? `<button type="button" class="cs-pwr${plEdit ? " an" : ""}" id="plPwr" aria-label="3 Balken, ${3 - n} übrig" aria-pressed="${plEdit}">${plIcon(n)}</button>` : ""}</div>
      </div>`);
    wireSetz();
    plMax(); new MutationObserver(plMax).observe($("csBet"), { childList: true, characterData: true, subtree: true });
    const go = $("plGo");
    go.onpointerdown = (e) => { if (e.button) return; e.preventDefault(); plDruck(); };
    go.onclick = (e) => { if (!e.detail && plDruck()) plLos(); };           /* Tastatur */
    go.oncontextmenu = (e) => e.preventDefault();
    if ($("plPwr")) $("plPwr").onclick = () => { if (plLauf) return; plEdit = !plEdit; say(""); rDc(); };
    if (plDa() && (plEdit || n)) plZiehen();
  }

  function plZiehen() {
    const svg = $("plSvg"); let ab = null;
    const punkt = (e) => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return { x: q.x, y: q.y }; };
    svg.style.touchAction = "none";
    svg.onpointerdown = (e) => { e.preventDefault(); ab = punkt(e); svg.setPointerCapture(e.pointerId); };
    svg.onpointercancel = () => { ab = null; };
    svg.onpointerup = (e) => {
      if (!ab || plLauf) return;
      const a = ab, b = punkt(e), dx = b.x - a.x, P = plPos(); ab = null;
      const r = Math.round((a.y - 22) / 20); if (r < 0 || r > 15) return;
      const gap = (x) => Math.max(0, Math.min(r + 1, Math.floor((x - plPinX(r, 0)) / PL_D)));
      if (Math.abs(dx) < 8) {                                       /* Antippen: Balken löschen */
        const i = P.b.findIndex((p) => p[0] === r && p[1] === gap(a.x));
        if (i >= 0) { P.b.splice(i, 1); save(); say(""); rDc(); }
        return;
      }
      if (!plEdit) return;
      const j = gap(a.x + Math.sign(dx) * Math.min(Math.abs(dx), PL_D) / 2);
      P.b = P.b.filter((p) => p[0] !== r || Math.abs(p[1] - j) > 1);   /* keine Überschneidung in einer Reihe */
      if (P.b.length >= 3) { say("Alle 3 Balken liegen. Tipp einen an, um ihn zu löschen.", ""); return rDc(); }
      P.b.push([r, j, dx > 0 ? 1 : 0]); plGeuebt = true; save(); say(""); rDc();
    };
  }

  /* Wie viele Bälle reichen beim gewählten Einsatz? */
  const plReicht = () => (bet ? Math.min(PL_SERIE, Math.floor((S.chips - (plLauf ? plLauf.offen : 0)) / bet)) : 0);
  function plMax() {
    const el = $("plMax"); if (!el) return;
    const n = plReicht();
    el.textContent = !bet ? "Antippen: 1 Ball · Halten: Regen" : `${plLauf ? "noch " : "max. "}${n} ${n === 1 ? "Ball" : "Bälle"}`;
  }

  /* Antippen: ein Ball. Halten: schneller Regen, beim Loslassen kommen noch drei langsame Kugeln. */
  function plDruck() {
    const P = plPos();
    if (!bet) { say("Erst Chips setzen.", "lose"); rDc(); return false; }
    if (bet > S.chips - (plLauf ? plLauf.offen : 0)) { toast("So viele Chips hast du nicht."); return false; }
    if (P.b.length && plDa() && bet > PL_MAX) { toast(`Mit Balken höchstens ${PL_MAX} je Ball.`); return false; }
    let L = plLauf;
    if (!L) {
      plEdit = false; say("");
      L = plLauf = { bet, ein: 0, aus: 0, offen: 0, n: 0, dop: dopAn(), baelle: [], halten: false, druck: 0, naechster: 0, raf: 0 };
      /* nicht neu zeichnen: der Knopf unter dem Finger bleibt stehen */
      document.querySelectorAll(".cs-bet button, .cs-bet input, #plPwr").forEach((x) => (x.disabled = true));
      const z = document.querySelector(".pl-zeig"); if (z) z.remove();
      $("plSvg").classList.remove("edit");
      const m = $("csMsg"); if (m) { m.textContent = ""; m.classList.remove("win", "lose"); }
      L.raf = requestAnimationFrame((t) => plTakt(L, t));
    }
    if (L.halten) return false;
    L.halten = true; L.schluss = 0; L.druck = 1; L.naechster = performance.now() + 320;
    plBall(L, performance.now(), false);
    window.addEventListener("pointerup", plLos); window.addEventListener("pointercancel", plLos); window.addEventListener("blur", plLos);
    return true;
  }
  function plLosgelassen() { window.removeEventListener("pointerup", plLos); window.removeEventListener("pointercancel", plLos); window.removeEventListener("blur", plLos); }
  function plLos() {
    plLosgelassen();
    const L = plLauf; if (!L || !L.halten) return;
    L.halten = false;
    if (L.druck > 1) { L.schluss = 3; L.naechster = performance.now(); }
  }
  function plTakt(L, t) {
    if (plLauf !== L) return;
    if (!document.getElementById("plK")) return plEnde();
    if (L.halten && t >= L.naechster) {
      const rest = Math.floor((S.chips - L.offen) / L.bet);
      if (L.druck >= PL_SERIE - 3 || rest <= 3) { L.halten = false; plLosgelassen(); L.schluss = 3; }   /* die letzten drei kommen langsam */
      else { L.druck++; L.naechster = t + 90; plBall(L, t, false); }
    }
    if (L.schluss && t >= L.naechster) {
      if (S.chips - L.offen < L.bet || L.druck >= PL_SERIE) L.schluss = 0;
      else { L.schluss--; L.druck++; L.naechster = t + 450; plBall(L, t, true); }
    }
    for (let i = L.baelle.length - 1; i >= 0; i--) {
      const b = L.baelle[i]; let z = t - b.t0, s = 0;
      while (s < b.weg.length - 1 && z >= b.dauer(s)) z -= b.dauer(s++);
      if (s >= b.weg.length - 1) {                                 /* gelandet */
        L.baelle.splice(i, 1); b.el.remove(); L.offen -= b.win;
        const bal = document.getElementById("csBal"); if (bal) bal.textContent = kurz(S.chips - L.offen);
        const f = document.getElementById("plF" + b.fach); if (f) { f.classList.remove("hit"); void f.getBoundingClientRect(); f.classList.add("hit"); }
        plMax();
        continue;
      }
      const a = b.weg[s], e = b.weg[s + 1], u = Math.max(0, z / b.dauer(s));
      b.el.setAttribute("cx", a[0] + (e[0] - a[0]) * u);
      b.el.setAttribute("cy", a[1] + (e[1] - a[1]) * u * u - Math.sin(Math.PI * u) * 5);
    }
    if (!L.halten && !L.schluss && !L.baelle.length) return plEnde();
    L.raf = requestAnimationFrame((x) => plTakt(L, x));
  }

  /* Weg und Gewinn stehen beim Abwurf fest und werden sofort gebucht; angezeigt wird erst bei der Landung */
  function plBall(L, t, letzter) {
    const k = document.getElementById("plK"); if (!k) return;
    const P = plPos(), balken = P.b.length && plDa() && L.bet <= PL_MAX ? P.b.slice() : null;
    if (balken) {
      if (!P.rest) { P.rest = 10; delete rad().wurf; CasinoStat.extra("pw_wurf"); }
      if (!--P.rest) P.b = [];
    }
    const weg = [[PL_CX, -2]]; let i = 0;
    for (let r = 0; r < 16; r++) {
      weg.push([plPinX(r, i + 1), plY(r) - 8]);
      const b = balken && balken.find((p) => p[0] === r && (p[1] === i || p[1] === i + 1));
      i += b ? b[2] : rnd(2);
    }
    weg.push([PL_CX + (i - 8) * PL_D, plY(16) - 4]);
    const win = Math.round(L.bet * PL_M[i]);
    if (PL_M[i] >= 16) L.top = true;
    { const f = PL_M[i] >= 2 ? PL_M[i] : Math.round(PL_M[i] * 10); (L.faecher || (L.faecher = {}))[f] = (L.faecher[f] || 0) + 1; }
    L.ein += L.bet; L.aus += win; L.offen += win; L.n++; chips(win - L.bet);
    const el = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    el.setAttribute("r", "4"); el.setAttribute("class", "pl-ball" + (letzter ? " letzter" : "")); el.setAttribute("cx", PL_CX); el.setAttribute("cy", -2); k.appendChild(el);
    L.baelle.push({ t0: t, weg, win, fach: i, el, dauer: letzter ? (s) => 130 + s * s * 2 : () => 100 });   /* der letzte wird immer langsamer */
    const bal = document.getElementById("csBal"); if (bal) bal.textContent = kurz(S.chips - L.offen);
    plMax();
    if (balken) {
      const msg = document.getElementById("csMsg"); if (msg) msg.textContent = P.rest ? `Balken gelten noch für ${P.rest} ${P.rest === 1 ? "Ball" : "Bälle"}` : "Die Balken sind aufgebraucht.";
      if (!P.rest) { const g = document.getElementById("plB"); if (g) setTimeout(() => { g.innerHTML = ""; }, 900); }
    }
  }

  /* Ende der Serie (auch bei Stopp oder Verlassen): Doppelt und Rettungsring gelten für die ganze Serie */
  function plEnde(still) {
    const L = plLauf; if (!L) return;
    plLauf = null; cancelAnimationFrame(L.raf); plLosgelassen();
    if (!L.n) { if (!still) rDc(); return; }
    const z = abrechnen(L.ein, L.aus, L.dop); chips(z.zurueck - L.aus);
    CasinoStat.runde("dc", L.ein, z.zurueck, [], L.n);
    Object.entries(L.faecher || {}).forEach(([k, n]) => { for (let j = 0; j < n; j++) CasinoStat.extra("dc_x" + k); });
    const netto = z.zurueck - L.ein;
    if (L.top) abz("volltreffer", 700);
    if (still) return;
    say(`${L.n} ${L.n === 1 ? "Ball" : "Bälle"}: ${netto >= 0 ? "+" : "−"}${fmt(Math.abs(netto))}${z.txt}`, netto > 0 ? "win" : netto < 0 ? "lose" : "");
    if (view === "dc" && $("detail").classList.contains("casino-page")) rDc();
  }

  /* ---------- Beta-Testleiste ---------- */
  function testLeiste() {
    return `<div class="cs-test"><p>BETA · TESTKNÖPFE</p><div>
      <button type="button" data-t="tag">Nächster Tag</button><button type="button" data-t="50">Chips auf 50</button>
      <button type="button" data-t="abz">Neues Abzeichen (+50)</button><button type="button" data-t="ende">Zum 20.1. 22 Uhr</button>
      <button type="button" data-t="top">Auf Platz 1 setzen</button><button type="button" data-t="reset">Alles zurücksetzen</button></div>
      <p style="color:#b9b3a3;letter-spacing:0;font-weight:400">Testcodes: ROYALE (+100), JACKPOT (+250)</p></div>`;
  }
  function wireTest() {
    document.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.t;
      if (t === "tag") S.off = (S.off || 0) + 864e5;
      if (t === "50") { S.chips = 50; S.at = now().getTime(); }
      if (t === "abz") { chips(50); toast("Neues Abzeichen (Test): +50 Chips"); }
      if (t === "ende") S.off = ENDE - Date.now() + 6e4;
      if (t === "top") { S.chips = rangliste()[0].v + 10; S.at = now().getTime(); }
      if (t === "reset") { localStorage.removeItem(KEY); S = null; bet = 0; }
      save(); render(); $("detail").scrollTo({ top: 0 });
    }));
  }

  /* Halten legt nach: Chip-Knopf oder Roulette-Feld gedrückt halten, erst langsam, dann schneller */
  let halte = null, halteKlick = 0;
  function halteStopp() {
    if (!halte) return;
    clearTimeout(halte.t); if (halte.lief) halteKlick = Date.now() + 400; halte = null;
  }
  document.addEventListener("pointerdown", (e) => {
    halteStopp(); halteKlick = 0;
    const el = e.target.closest && e.target.closest(".casino-page [data-add], .casino-page .rl-f[data-k]");
    if (!el || el.disabled || e.button) return;
    const sel = el.dataset.add ? `.casino-page [data-add="${el.dataset.add}"]` : `.casino-page .rl-f[data-k="${el.dataset.k}"]`;
    const stand = () => ($("csBet") ? $("csBet").textContent : "") + (rl ? JSON.stringify(rl.bets) : "");
    const h = halte = { x: e.clientX, y: e.clientY, lief: false, pause: 190 };
    const lauf = () => {
      if (halte !== h) return;
      const b = document.querySelector(sel); if (!b || b.disabled || document.hidden) return halteStopp();
      const vorher = stand(); h.selbst = true; b.click(); h.selbst = false; h.lief = true;
      if (stand() === vorher) return halteStopp();
      h.pause = Math.max(55, h.pause * .86); h.t = setTimeout(lauf, h.pause);
    };
    h.t = setTimeout(lauf, 380);
    /* das Roulette-Feld wird beim Setzen neu gezeichnet: Loslassen auch am alten Element abfangen */
    try { el.releasePointerCapture(e.pointerId); } catch {}
    el.addEventListener("touchend", halteStopp, { once: true }); el.addEventListener("touchcancel", halteStopp, { once: true });
  }, true);
  ["pointerup", "pointercancel"].forEach((n) => window.addEventListener(n, halteStopp, true));
  ["blur", "hashchange"].forEach((n) => window.addEventListener(n, halteStopp)); /* ohne capture: nur wenn das Fenster selbst den Fokus verliert */
  document.addEventListener("pointermove", (e) => { if (halte && Math.hypot(e.clientX - halte.x, e.clientY - halte.y) > 14) halteStopp(); }, true);
  /* der Klick beim Loslassen zählt nach dem Halten nicht noch einmal */
  document.addEventListener("click", (e) => { if (e.isTrusted && Date.now() < halteKlick) { halteKlick = 0; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest(".casino-page [data-add], .casino-page .rl-f")) e.preventDefault(); }, true);

  /* Tipp auf den Balken der Start-Kachel: der Link führt ins Casino, dort geht die Rangliste gleich auf */
  let rangDirekt = false;
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".cs-royal")) rangDirekt = !!e.target.closest(".rbalken"); }, true);

  return {
    tile, aktiv, kontobuch, render: () => { if (!$("detail").classList.contains("casino-page")) { view = "lobby"; reset(); say(""); } render(); },
    open() { view = "lobby"; reset(); say(""); render(); if (rangDirekt && !$("csPop")) { rangDirekt = false; setTimeout(rangAuf, 250); } },
  };
})();
