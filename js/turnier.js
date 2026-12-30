/* ================= Beerpong-Turnier (Miami Vibes) =================
   Alles liegt in EINEM Datenbank-Dokument turnier/<id>. Spieler hören live mit (onSnapshot),
   nur das Team darf schreiben. Spielplan, Tabellen und K.-o.-Baum werden daraus berechnet. */
const TURNIER = {
  id: "miami",                 // Datenbank-Dokument turnier/miami
  event: "miami-vibes",        // gehört zu diesem Abend (Farben, Datum)
  csv: "",                     // optional: Link zur als CSV veröffentlichten Teamliste (nur Teamnamen, ein Name pro Zeile)
  testTeams: ["Berlin","Paris","Rom","Madrid","Wien","Prag","Warschau","Lissabon","Athen","Dublin","Amsterdam","Brüssel","Kopenhagen","Oslo","Stockholm","Helsinki","Budapest","Bukarest","Sofia","Zagreb","Ljubljana","Bratislava","Vilnius","Riga","Tallinn","Bern","Luxemburg","Valletta","Reykjavík","Belgrad"]
};
const TN_GROUPS = "ABCDEF", TN_CUPS = 10;
/* Fester Turnierbaum (wie bei der Fußball-EM): Spiel 1–8 des Achtelfinales von oben nach unten.
   „3“ = einer der vier besten Gruppendritten. Erster und Zweiter einer Gruppe stehen immer in verschiedenen Hälften,
   ein weitergekommener Dritter in einem anderen Viertel – geprüft für alle 15 Möglichkeiten. */
const KO_PLAN = [["1E","2A"],["1D","3"],["2B","2C"],["1F","3"],["1C","2D"],["1B","3"],["2F","2E"],["1A","3"]];
/* Aus welchen 4 Gruppen kommen die Dritten weiter → wer spielt in AF2, AF4, AF6, AF8 */
const KO_DRITTE = {ABCD:"BDAC",ABCE:"BAEC",ABCF:"BAFC",ABDE:"BAED",ABDF:"BAFD",ABEF:"FAEB",ACDE:"CAED",ACDF:"CAFD",ACEF:"FAEC",ADEF:"FAED",BCDE:"BDEC",BCDF:"BDFC",BCEF:"BEFC",BDEF:"BEFD",CDEF:"CEFD"};
const KO_THIRD_OPTS = [1, 3, 5, 7].map((_, k) => [...new Set(Object.values(KO_DRITTE).map((v) => v[k]))].sort().join("/"));
const KO_ROUNDS = [
  { rd: "Achtelfinale", keys: ["AF1","AF2","AF3","AF4","AF5","AF6","AF7","AF8"], timed: true },
  { rd: "Viertelfinale", keys: ["VF1","VF2","VF3","VF4"], timed: true },
  { rd: "Halbfinale", keys: ["HF1","HF2"], timed: false },
  { rd: "Spiel um Platz 3", keys: ["P3"], timed: true },
  { rd: "Finale", keys: ["F"], timed: false }
];

/* Turnier eines selbst angelegten Abends (Haken „Beerpong-Turnier“): der laufende/nächste, sonst der letzte; sonst Miami */
function tnWahl(spaeter) {
  const t = EVENTS.filter((e) => e.turnier && e.eigen), ev = t.find((e) => !isPast(e)) || t[t.length - 1];
  const id = ev ? ev.id : "miami";
  if (id === TURNIER.id) return;
  if (spaeter) TStore.reset();
  TURNIER.id = id; TURNIER.event = ev ? ev.id : "miami-vibes";
}
tnWahl();

/* ---- Speicher: Firebase (live) oder lokal auf dem Gerät ---- */
const TStore = (() => {
  const LKEY = () => "exmaTurnier_" + TURNIER.id, DEL = { del: true }, subs = new Set();
  let data = null, unsub = null, wanted = false, retry = null;
  const ref = () => FB.db.doc("turnier/" + TURNIER.id);
  const emit = () => subs.forEach((f) => f(data));
  const local = () => { try { return JSON.parse(localStorage.getItem(LKEY()) || "{}"); } catch { return {}; } };
  function setPath(o, path, v) {
    const ks = path.split("."); ks.slice(0, -1).forEach((k) => { if (!o[k] || typeof o[k] !== "object" || Array.isArray(o[k])) o[k] = {}; o = o[k]; });
    if (v === DEL) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v;
  }
  function tryStart() {
    clearTimeout(retry);
    if (!wanted || unsub) return;
    if (!Live.remote && !FB.off) { retry = setTimeout(tryStart, 400); return; }
    if (Live.remote) unsub = ref().onSnapshot((s) => { data = s.exists ? s.data() : {}; emit(); }, (e) => console.warn("Turnier", e));
    else { data = local(); emit(); unsub = () => {}; }
  }
  /* App im Hintergrund oder Handy gesperrt: nicht mithören (spart Lesezugriffe). Beim Zurückkommen wird neu verbunden. */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (unsub) { unsub(); unsub = null; } }
    else if (wanted) tryStart();
  });
  return {
    DEL,
    get data() { return data; },
    reset() { this.stop(); data = null; },
    start() { wanted = true; tryStart(); },
    stop() { wanted = false; clearTimeout(retry); if (unsub) unsub(); unsub = null; },
    on(fn) { subs.add(fn); if (data) fn(data); return () => subs.delete(fn); },
    async once() {
      if (data) return data;
      if (!Live.remote) return local();
      const s = await ref().get(); return s.exists ? s.data() : {};
    },
    /* patch: { "erg.A10": [7, 4] } – Punkte im Schlüssel = verschachtelte Felder */
    async save(patch) {
      if (!Live.remote) { data = data || local(); for (const [k, v] of Object.entries(patch)) setPath(data, k, v); localStorage.setItem(LKEY(), JSON.stringify(data)); emit(); return; }
      const out = {};
      for (const [k, v] of Object.entries(patch)) out[k] = v === DEL ? FB.fv.delete() : v;
      try { await ref().update(out); }
      catch (e) {
        if (e.code !== "not-found") throw e;
        const full = {}; for (const [k, v] of Object.entries(patch)) if (v !== DEL) setPath(full, k, v);
        await ref().set(full);
      }
    },
    async replace(obj) {
      if (!Live.remote) { data = obj; localStorage.setItem(LKEY(), JSON.stringify(obj)); emit(); return; }
      await ref().set(obj);
    }
  };
})();

/* ---- Rechnen ---- */
function tnRounds(teams) {   /* jeder gegen jeden (Kreisverfahren); bei ungerader Zahl hat pro Runde ein Team Pause */
  const t = teams.slice(); if (t.length % 2) t.push(null);
  const n = t.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    const games = []; let pause = null;
    for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a && b) games.push([a, b]); else pause = a || b; }
    out.push({ games, pause });
    t.splice(1, 0, t.pop());
  }
  return out;
}
function tnSched(d) {
  const out = [], gr = d.gruppen || {};
  Object.keys(gr).sort().forEach((g, gi) => tnRounds(gr[g]).forEach((rd, r) => rd.games.forEach(([a, b], k) => {
    const key = `${g}${r + 1}${k}`;
    out.push({ g, r: r + 1, k, key, a, b, tisch: gi * 2 + 1 + k, pause: rd.pause, s: (d.erg || {})[key] || null });
  })));
  return out;
}
const tnRoundsOf = (d, g) => tnRounds((d.gruppen || {})[g] || []);
/* Aktuelle Runde – gilt für alle Gruppen gemeinsam: Runde 2 beginnt erst, wenn an allen Tischen Runde 1 eingetragen ist */
function tnCurRound(sched) { const open = sched.filter((x) => !x.s).map((x) => x.r); return open.length ? Math.min(...open) : null; }
function tnTable(d, g, sched) {
  const rows = Object.fromEntries((d.gruppen[g] || []).map((t) => [t, { team: t, g, sp: 0, s: 0, u: 0, n: 0, bf: 0, bg: 0, pkt: 0 }]));
  const games = sched.filter((m) => m.g === g && m.s);
  games.forEach((m) => { const [x, y] = m.s; [[m.a, x, y], [m.b, y, x]].forEach(([t, f, ag]) => {
    const r = rows[t]; r.sp++; r.bf += f; r.bg += ag;
    if (f > ag) { r.s++; r.pkt += 3; } else if (f === ag) { r.u++; r.pkt += 1; } else r.n++;
  }); });
  const h2h = (a, b) => { const m = games.find((m) => (m.a === a && m.b === b) || (m.a === b && m.b === a)); if (!m) return 0; const diff = m.a === a ? m.s[0] - m.s[1] : m.s[1] - m.s[0]; return -Math.sign(diff); };
  /* Punkte → Becher-Differenz → getroffene Becher → direkter Vergleich */
  return Object.values(rows).sort((a, b) => b.pkt - a.pkt || (b.bf - b.bg) - (a.bf - a.bg) || b.bf - a.bf || h2h(a.team, b.team) || a.team.localeCompare(b.team, "de"));
}
function tnThirds(tables) {
  const per = (r, v) => v / Math.max(1, r.sp);
  return Object.values(tables).map((t) => t[2]).filter(Boolean)
    .sort((a, b) => per(b, b.pkt) - per(a, a.pkt) || per(b, b.bf - b.bg) - per(a, a.bf - a.bg) || per(b, b.bf) - per(a, a.bf) || a.team.localeCompare(b.team, "de"));
}
function tnAF(tables) {   /* feste Achtelfinal-Paarungen aus den fertigen Tabellen */
  const thirds = tnThirds(tables).slice(0, 4), order = KO_DRITTE[thirds.map((t) => t.g).sort().join("")];
  if (!order) return null;
  let k = 0;
  return KO_PLAN.map((m) => m.map((s) => {
    if (s === "3") { const g = order[k++]; return { team: tables[g][2].team, lbl: "3" + g }; }
    return { team: tables[s[1]][+s[0] - 1].team, lbl: s };
  }));
}
const tnSlotLbl = (s, i) => s === "3" ? `3. aus ${KO_THIRD_OPTS[(i - 1) / 2 | 0]}` : `${s[0]}. Gruppe ${s[1]}`;
function tnKO(d) {
  const ko = d.ko || {}, er = d.koErg || {}, M = {};
  const res = (key, a, b) => { const r = er[key]; return r && r.t && r.t[0] === a && r.t[1] === b ? r : null; };
  const win = (m) => (m && m.r ? (m.r.s[0] > m.r.s[1] || (m.r.s[0] === m.r.s[1] && m.r.gg === 0) ? m.a : m.b) : null);
  const lose = (m) => (m && m.r ? (win(m) === m.a ? m.b : m.a) : null);
  const mk = (key, rd, tisch, timed, a, b, la, lb) => { const m = { key, rd, tisch, timed, a, b, la, lb }; m.r = a && b ? res(key, a, b) : null; m.win = win(m); m.lose = lose(m); M[key] = m; };
  for (let i = 1; i <= 8; i++) { const p = ko["AF" + i], pl = KO_PLAN[i - 1]; mk("AF" + i, "Achtelfinale", i, true, p ? p.a : null, p ? p.b : null, p ? p.la : tnSlotLbl(pl[0], i), p ? p.lb : tnSlotLbl(pl[1], i)); }
  for (let k = 1; k <= 4; k++) mk("VF" + k, "Viertelfinale", k, true, M["AF" + (2 * k - 1)].win, M["AF" + 2 * k].win, "Sieger AF " + (2 * k - 1), "Sieger AF " + 2 * k);
  for (let k = 1; k <= 2; k++) mk("HF" + k, "Halbfinale", k, false, M["VF" + (2 * k - 1)].win, M["VF" + 2 * k].win, "Sieger VF " + (2 * k - 1), "Sieger VF " + 2 * k);
  mk("P3", "Spiel um Platz 3", 2, true, M.HF1.lose, M.HF2.lose, "Verlierer HF 1", "Verlierer HF 2");
  mk("F", "Finale", 1, false, M.HF1.win, M.HF2.win, "Sieger HF 1", "Sieger HF 2");
  return M;
}
/* Alles auf einmal berechnen */
function tnState(d) {
  d = d || {};
  const sched = tnSched(d), groups = Object.keys(d.gruppen || {}).sort();
  const tables = Object.fromEntries(groups.map((g) => [g, tnTable(d, g, sched)]));
  const done = sched.filter((m) => m.s).length, groupsDone = sched.length > 0 && done === sched.length;
  const M = tnKO(d), champ = M.F.win;
  const koOpen = Object.values(M).filter((m) => m.a && m.b && !m.r);
  return { d, phase: d.phase || "", sched, groups, tables, done, total: sched.length, groupsDone, thirds: tnThirds(tables), M, champ, koOpen };
}
/* Ergebnis prüfen: gibt Fehlermeldung oder null zurück */
function tnCheck(s, ko, timed, gg) {
  const [x, y] = s;
  if (![x, y].every((v) => Number.isInteger(v) && v >= 0 && v <= TN_CUPS)) return `Bitte 0 bis ${TN_CUPS} Becher eintragen.`;
  if (x === TN_CUPS && y === TN_CUPS) return "Es können nicht beide alle Becher getroffen haben.";
  if (!timed && x !== TN_CUPS && y !== TN_CUPS) return `Ohne Zeitlimit endet das Spiel erst, wenn ein Team alle ${TN_CUPS} Becher getroffen hat.`;
  if (ko && x === y && gg !== 0 && gg !== 1) return "Gleichstand: Bitte den Golden-Goal-Sieger antippen.";
  return null;
}

/* ================= Turnier-Seiten ================= */
const tnEvent = () => EVENTS.find((e) => e.id === TURNIER.event) || EVENTS[0];
let tnSubOff = null, tnPage = null;
function tnShell(cls, kicker, title, back) {
  current = null;
  const ev = tnEvent(), d = $("detail");
  d.className = "view view-detail tn-page " + cls;
  d.style.cssText = phaseStyle(ev.th);
  d.innerHTML = `
    <header class="d-head">
      <button class="back" id="backBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Zurück</button>
      <img class="logo" src="logo.png" alt="">
    </header>
    <div class="tn-wrap">
      <div class="tn-ttl"><small>${kicker}</small><h2>${title}</h2></div>
      <div id="tnBody">${skelRows(2)}</div>
    </div>
    <div class="tn-sheet" id="tnSheet" hidden></div>
    <div class="tn-toast" id="tnToast" hidden></div>`;
  $("backBtn").addEventListener("click", back || closeDetail);
  d.onscroll = null; d.scrollTop = 0;
}
function tnToast(t) { const el = $("tnToast"); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(tnToast.t); tnToast.t = setTimeout(() => { el.hidden = true; }, 2600); }
function tnListen(render) {
  if (tnSubOff) tnSubOff();
  TStore.start();
  tnSubOff = TStore.on((d) => {
    const body = $("tnBody"); if (!body) return;
    const br = body.querySelector(".tn-bracket"), sl = br ? br.scrollLeft : 0;
    render(tnState(d));
    const br2 = body.querySelector(".tn-bracket"); if (br2) br2.scrollLeft = sl;
  });
}
function tnStop() { if (tnSubOff) { tnSubOff(); tnSubOff = null; } TStore.stop(); tnPage = null; }

/* ---- Turnier-Kacheln ausblenden, sobald ein Sieger feststeht ----
   Vor Beginn des Abends wird gar nicht nachgesehen (0 Lesezugriffe). Danach 1 Lesezugriff pro App-Start,
   bis der Sieger einmal bekannt ist – das wird auf dem Handy gemerkt. Merker von Testläufen vor dem Abend gelten nicht. */
const tnEndKey = () => "exmaTurnierEnde_" + TURNIER.id;
function tnMarkEnded(champ) {
  if (new Date() < tnEvent().startDate) return;
  try { localStorage.setItem(tnEndKey(), JSON.stringify({ at: Date.now(), champ })); } catch {}
  document.querySelectorAll(".tn-link").forEach((l) => l.remove());
}
function tnHideIfEnded(root) {
  if (!root.querySelector(".tn-link")) return;
  const ev = tnEvent(); if (new Date() < ev.startDate) return;
  try { const c = JSON.parse(localStorage.getItem(tnEndKey()) || "null"); if (c && c.at >= ev.startDate.getTime()) { root.querySelectorAll(".tn-link").forEach((l) => l.remove()); return; } } catch {}
  const run = () => TStore.once().then((d) => { const st = tnState(d); if (st.champ) tnMarkEnded(st.champ); }).catch(() => {});
  if (Live.remote || FB.off) run(); else setTimeout(run, 2500);
}

/* ---- Bausteine ---- */
const tnMyTeam = () => store.get("exmaTurnierTeam") || "";
function tnPill(st) {
  const ev = tnEvent();
  if (!st.groups.length) return `<div class="tn-pill"><span class="tn-dot"></span>Turnier am ${esc(ev.wdLong || ev.wd)} ${esc(ev.dm)} · ab ${esc((ev.ablauf && ev.ablauf[0].zeit) || ev.time)} Uhr</div>`;
  if (st.champ) return `<div class="tn-pill gold">🏆 Turnier beendet · Sieger: ${esc(st.champ)}</div>`;
  if (st.phase === "setup") return `<div class="tn-pill"><span class="tn-dot"></span>Gruppen ausgelost · gleich geht's los</div>`;
  if (st.phase === "ko") { const m = st.koOpen[0]; return `<div class="tn-pill"><span class="tn-dot"></span>K.-o.-Phase · ${esc(m ? m.rd : "")}</div>`; }
  if (st.groupsDone) return `<div class="tn-pill"><span class="tn-dot"></span>Gruppenphase fertig · Achtelfinale gleich</div>`;
  return `<div class="tn-pill"><span class="tn-dot"></span>Gruppenphase · ${st.done} von ${st.total} Spielen</div>`;
}
function tnMatchFor(st, team) {   /* nächstes offenes Spiel oder Endstatus des Teams */
  const koKeys = KO_ROUNDS.flatMap((r) => r.keys);
  if (st.phase === "ko") {
    const open = koKeys.map((k) => st.M[k]).find((m) => !m.r && (m.a === team || m.b === team));
    if (open) return { ko: true, m: open, opp: open.a === team ? open.b : open.a };
    const played = koKeys.map((k) => st.M[k]).filter((m) => m.r && (m.a === team || m.b === team));
    const last = played[played.length - 1];
    if (!last) { const g = st.groups.find((x) => st.d.gruppen[x].includes(team)), pl = g ? st.tables[g].findIndex((r) => r.team === team) + 1 : 0; return { out: `In der Gruppenphase ausgeschieden${pl ? ` (Platz ${pl} in Gruppe ${g})` : ""}` }; }
    if (last.key === "F") return { out: last.win === team ? "🏆 Turniersieger!" : "2. Platz – Glückwunsch!" };
    if (last.key === "P3") return { out: last.win === team ? "🥉 3. Platz!" : "4. Platz" };
    if (last.key.startsWith("HF") && last.lose === team) return { wait: "Ihr spielt um Platz 3" };
    if (last.win === team) return { wait: "Weiter! Gegner steht noch nicht fest" };
    return { out: "Ausgeschieden im " + last.rd };
  }
  const g = st.groups.find((x) => st.d.gruppen[x].includes(team));
  const next = st.sched.find((m) => m.g === g && !m.s && (m.a === team || m.b === team));
  if (next) {
    const cr = tnCurRound(st.sched), live = st.phase === "gruppen";
    const pause = live && next.r !== cr && tnRoundsOf(st.d, g)[cr - 1] && tnRoundsOf(st.d, g)[cr - 1].pause === team;
    return { m: next, opp: next.a === team ? next.b : next.a, now: live && next.r === cr, cr: live && next.r !== cr ? cr : null, pause };
  }
  if (!st.groupsDone) return { wait: "Alle Gruppenspiele gespielt – warten auf die anderen Gruppen" };
  const pl = st.tables[g].findIndex((r) => r.team === team) + 1, q = pl <= 2 || (pl === 3 && st.thirds.slice(0, 4).some((t) => t.team === team));
  return q ? { wait: `Als ${pl}. weiter ins Achtelfinale – gleich geht's los` } : { out: `Ausgeschieden (Platz ${pl} in Gruppe ${g})` };
}
function tnMine(st) {
  const team = tnMyTeam(), all = st.groups.flatMap((g) => st.d.gruppen[g]);
  if (!all.length) return `<div class="tn-card tn-empty"><b>Die Gruppen werden kurz vor Turnierbeginn ausgelost.</b><span>Danach wählst du hier dein Team und siehst deinen Spielplan.</span></div>`;
  if (!all.includes(team)) return `<button type="button" class="tn-pick" data-pick><span>🍺</span><b>Dein Team wählen</b><small>Dann siehst du Gruppe, Gegner und Tisch</small></button>`;
  const g = st.groups.find((x) => st.d.gruppen[x].includes(team)), row = st.tables[g].find((r) => r.team === team), pl = st.tables[g].indexOf(row) + 1;
  const nx = tnMatchFor(st, team);
  let next = "";
  if (nx.m) {
    const lbl = nx.ko ? `${nx.m.rd}${nx.m.timed ? " · 10 min" : ""}` : nx.now ? `Jetzt dran · Runde ${nx.m.r}` : `Als Nächstes · Runde ${nx.m.r}`;
    const note = !nx.ko && nx.cr ? `<span class="tn-wait">${nx.pause ? `Ihr habt in Runde ${nx.cr} Pause. ` : ""}Runde ${nx.m.r} startet, sobald Runde ${nx.cr} an allen Tischen fertig ist.</span>` : "";
    next = `<div class="tn-next${nx.now || nx.ko ? " hot" : ""}"><small>${lbl}</small><div class="tn-nv"><b>${esc(team)}</b><span>vs</span><b>${esc(nx.opp)}</b></div>
      <div class="tn-tisch"><span>Tisch</span><b>${nx.m.tisch}</b></div>${note}<button type="button" class="tn-plan-go" data-plan="${nx.m.tisch}">📍 Auf dem Lageplan zeigen</button></div>`;
  } else next = `<div class="tn-next ${nx.out ? "out" : ""}"><b class="tn-status">${esc(nx.out || nx.wait)}</b></div>`;
  const plan = tnRoundsOf(st.d, g).map((rd, i) => {
    if (rd.pause === team) return `<div class="tn-pr pause"><span>R${i + 1}</span><span>Pause</span><span></span><span></span></div>`;
    const m = st.sched.find((x) => x.g === g && x.r === i + 1 && (x.a === team || x.b === team));
    const opp = m.a === team ? m.b : m.a, res = m.s ? (m.a === team ? m.s : [m.s[1], m.s[0]]) : null;
    const cls = res ? (res[0] > res[1] ? "w" : res[0] < res[1] ? "l" : "d") : nx.m && nx.m.key === m.key && nx.now ? "now" : "";
    return `<div class="tn-pr ${cls}"><span>R${i + 1}</span><span>gegen <b>${esc(opp)}</b></span><span>Tisch ${m.tisch}</span><span>${res ? res.join(":") : cls === "now" ? "läuft" : "offen"}</span></div>`;
  }).join("");
  return `<div class="tn-card tn-mine">
      <div class="tn-mh"><span>Mein Team</span><b>${esc(team)}</b><button type="button" data-pick>ändern</button></div>
      <div class="tn-ms"><div><small>Gruppe</small><b>${g}</b></div><div><small>Platz</small><b>${pl}.</b></div><div><small>Punkte</small><b>${row.pkt}</b></div><div><small>Becher</small><b>${row.bf}:${row.bg}</b></div></div>
      ${next}
      <div class="tn-plan"><small>Gruppenspiele</small>${plan}</div>
    </div>`;
}
function tnTablesHTML(st) {
  const team = tnMyTeam(), mg = st.groups.find((g) => st.d.gruppen[g].includes(team));
  const order = mg ? [mg, ...st.groups.filter((g) => g !== mg)] : st.groups;
  const best = new Set(st.thirds.slice(0, 4).map((t) => t.team));
  return order.map((g) => {
    const cr = tnCurRound(st.sched), gi = st.groups.indexOf(g);
    const rows = st.tables[g].map((r, i) => `<tr class="${i < 2 ? "q1" : i === 2 ? (best.has(r.team) ? "q3" : "q3x") : ""}${r.team === team ? " me" : ""}"><td class="pl">${i + 1}</td><td class="tm">${esc(r.team)}</td><td>${r.sp}</td><td>${r.s}-${r.u}-${r.n}</td><td>${r.bf - r.bg > 0 ? "+" : ""}${r.bf - r.bg}</td><td class="pk">${r.pkt}</td></tr>`).join("");
    const live = st.sched.filter((m) => m.g === g && m.r === cr).map((m) => `<span class="${m.s ? "done" : ""}">T${m.tisch}: ${esc(m.a)} – ${esc(m.b)}${m.s ? ` <b>${m.s.join(":")}</b>` : ""}</span>`).join("");
    return `<div class="tn-grp"><div class="tn-gh"><b>Gruppe ${g}</b><span>${cr ? `Runde ${cr} von ${tnRoundsOf(st.d, g).length}` : "fertig"} · Tisch ${gi * 2 + 1} & ${gi * 2 + 2}</span></div>
      <table><tr class="th"><td></td><td>Team</td><td>Sp</td><td>S-U-N</td><td>Diff</td><td>Pkt</td></tr>${rows}</table>${cr ? `<div class="tn-live">${live}</div>` : ""}</div>`;
  }).join("");
}
function tnThirdsHTML(st) {
  if (!st.groups.length) return "";
  return `<div class="tn-card tn-best"><small>Beste Gruppendritte · die ersten 4 kommen weiter</small>${st.thirds.map((t, i) => `<div class="${i < 4 ? "in" : "out"}"><span>${i + 1}.</span><b>${esc(t.team)}</b><i>Gr. ${t.g}</i><em>${t.pkt} Pkt · ${t.bf - t.bg > 0 ? "+" : ""}${t.bf - t.bg}</em></div>`).join("")}</div>`;
}
function tnBracketHTML(st) {
  const team = tnMyTeam();
  const box = (m) => {
    const sa = m.r ? m.r.s[0] : "", sb = m.r ? m.r.s[1] : "";
    const row = (t, l, s, w) => `<div class="${w ? "w" : ""}${t && t === team ? " me" : ""}${t ? "" : " ph"}"><span>${esc(t || l)}</span><b>${s}</b></div>`;
    return `<div class="tn-m${m.key === "F" ? " fin" : ""}"><small>${m.key === "F" || m.key === "P3" ? m.rd : m.key.replace(/(\D+)(\d)/, "$1 $2")} · T${m.tisch}${m.timed ? "" : " · ohne Zeit"}</small>${row(m.a, m.la, sa, m.win && m.win === m.a)}${row(m.b, m.lb, sb, m.win && m.win === m.b)}${m.r && m.r.s[0] === m.r.s[1] ? `<em>GG</em>` : ""}</div>`;
  };
  const col = (keys, title) => `<div class="tn-col"><h4>${title}</h4><div class="tn-cb">${keys.map((k) => box(st.M[k])).join("")}</div></div>`;
  return `<div class="tn-bracket">${col(KO_ROUNDS[0].keys, "Achtelfinale")}${col(KO_ROUNDS[1].keys, "Viertelfinale")}${col(KO_ROUNDS[2].keys, "Halbfinale")}<div class="tn-col"><h4>Finale &amp; Platz 3</h4><div class="tn-cb last">${box(st.M.F)}${box(st.M.P3)}</div></div></div>`;
}
/* Lageplan nach dem Flucht- und Rettungsplan (Räume 007–010, Flur 032), hochkant gedreht:
   oben = linkes Ende des Flurs, links = Flur, rechts = Clubräume 008 und 009.
   Tische: x/y = linke obere Ecke (Tisch 30 × 70 = 2 m). Tisch 1–2 Gruppe A, 3–4 Gruppe B usw.; ab dem Achtelfinale Tisch 1–8. */
const LAGEPLAN = {
  tische: [
    { n: 1, x: 287, y: 305 }, { n: 2, x: 154, y: 305 },           // Raum 008, rechts und links der Säule
    { n: 3, x: 235, y: 392 }, { n: 4, x: 172, y: 392 },           // Durchgang 008 → 009, nach oben gerückt
    { n: 5, x: 206, y: 214 },                                     // Durchgang 007/008, ragt etwas in 007
    { n: 6, x: 190, y: 466, quer: true },                         // quer direkt unter 3 und 4, vor der Säule in 009
    { n: 7, x: 92, y: 74.4 },
    { n: 8, x: 92, y: 184.7 },
    { n: 9, x: 92, y: 295.1 },
    { n: 10, x: -48, y: 441, quer: true },                        // Raum links vom Flur, quer
    { n: 11, x: 92, y: 515.8 },
    { n: 12, x: 92, y: 626.2 }  // Flur, von oben nach unten
  ]
};
function tnPlanHTML(hi, gruppen) {
  const W = "rgba(255,255,255,.62)";
  const wall = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const tisch = (t) => {
    const me = t.n === hi, w = t.quer ? 70 : 30, h = t.quer ? 30 : 70, cx = t.x + w / 2, g = TN_GROUPS[(t.n - 1) >> 1] || "";
    const nr = t.quer ? `<text x="${cx - (gruppen ? 8 : 0)}" y="${t.y + 21}" class="lp-n">${t.n}</text>${gruppen ? `<text x="${cx + 14}" y="${t.y + 20}" class="lp-g">${g}</text>` : ""}`
      : `<text x="${cx}" y="${t.y + 36}" class="lp-n">${t.n}</text>${gruppen ? `<text x="${cx}" y="${t.y + 54}" class="lp-g">${g}</text>` : ""}`;
    const py = t.quer ? t.y + h + 8 : t.y - 25;   /* „Euer Tisch“ über dem Tisch, bei Quertischen darunter */
    return `<g class="lp-t${me ? " me" : ""}" data-t="${t.n}">
      ${me ? `<rect class="lp-ring" x="${t.x - 5}" y="${t.y - 5}" width="${w + 10}" height="${h + 10}" rx="9"/>` : ""}
      <rect x="${t.x}" y="${t.y}" width="${w}" height="${h}" rx="6"/>${nr}
      ${me ? `<g class="lp-pill"><rect x="${cx - 30}" y="${py}" width="60" height="17" rx="8.5"/><text x="${cx}" y="${py + 12}">Euer Tisch</text></g>` : ""}
    </g>`;
  };
  const tische = LAGEPLAN.tische.filter((t) => t.n !== hi).map(tisch).join("") + LAGEPLAN.tische.filter((t) => t.n === hi).map(tisch).join("");
  return `<div class="lp-wrap"><svg class="lp" viewBox="-70 0 442 770" role="img" aria-label="Lageplan mit ${LAGEPLAN.tische.length} Tischen${hi ? `, euer Tisch: ${hi}` : ""}">
    <rect class="lp-off" x="0" y="34" width="33" height="515"/>
    <rect class="lp-off" x="132" y="34" width="230" height="202.5"/>
    <rect class="lp-off" x="132" y="640" width="230" height="96.5"/>
    <rect class="lp-room" x="132" y="236.5" width="230" height="403.5"/>
    <rect class="lp-flur" x="35" y="34" width="95" height="702.5"/>
    <rect class="lp-wc" x="0" y="549" width="33" height="85"/><rect class="lp-wc" x="0" y="644" width="33" height="92.5"/>
    <defs><linearGradient id="lpFade" x1="0" x2="1"><stop offset="0" stop-color="#12051f"/><stop offset="1" stop-color="#12051f" stop-opacity="0"/></linearGradient></defs>
    <rect class="lp-room" x="-70" y="393.5" width="103" height="125.5"/><rect x="-70" y="391" width="34" height="131" fill="url(#lpFade)"/>
    <g class="lp-wall" stroke="${W}">
      ${wall(362, 34, 362, 736.5)}${wall(33, 34, 33, 420)}${wall(33, 492, 33, 736.5)}
      <g opacity=".9">${wall(-36, 393.5, 33, 393.5)}${wall(-36, 519, 33, 519)}</g><line x1="-70" y1="393.5" x2="-36" y2="393.5" stroke-dasharray="3 5" opacity=".5"/><line x1="-70" y1="519" x2="-36" y2="519" stroke-dasharray="3 5" opacity=".5"/>
      ${wall(131, 34, 131, 246.5)}${wall(131, 319, 131, 359)}${wall(131, 411.5, 131, 471.5)}${wall(131, 521.5, 131, 736.5)}
      ${wall(362, 236.5, 278.7, 236.5)}${wall(162, 236.5, 131, 236.5)}
      ${wall(362, 440, 275.4, 440)}${wall(162, 440, 131, 440)}
      ${wall(362, 640, 131, 640)}${wall(0, 639, 33, 639)}
    </g>
    <g class="lp-pf"><rect x="220" y="118" width="28.7" height="37.5"/><rect x="220" y="321.5" width="27.4" height="37.5"/><rect x="217.4" y="523" width="28" height="36"/></g>
    <g class="lp-lbl">
      <text x="352" y="56" text-anchor="end">007</text>
      <text x="352" y="260" text-anchor="end" class="hi">Raum 008</text>
      <text x="352" y="464" text-anchor="end" class="hi">Raum 009</text>
      <text x="352" y="662" text-anchor="end">010 Werkstatt</text>
      <text x="16.5" y="595" class="wc">WC D</text><text x="16.5" y="694" class="wc">WC H</text>
      <text class="flur" transform="translate(56 385) rotate(-90)">FLUR</text>
    </g>
    <g class="lp-exit"><rect x="47" y="6" width="70" height="20" rx="10"/><text x="82" y="20">↑ Notausgang</text>
      <rect x="47" y="744" width="70" height="20" rx="10"/><text x="82" y="758">↓ Notausgang</text></g>
    ${tische}
  </svg></div>`;
}
function tnTeamSheet(st) {
  const sh = $("tnSheet"); if (!sh) return;
  const all = st.groups.flatMap((g) => st.d.gruppen[g].map((t) => [t, g])).sort((a, b) => a[0].localeCompare(b[0], "de"));
  sh.hidden = false;
  sh.innerHTML = `<div class="tn-sh"><div class="tn-grab"></div><h3>Welches Team seid ihr?</h3><p>Einmal auswählen – die App merkt es sich.</p>
    <input id="tnSearch" type="search" placeholder="Team suchen …" autocomplete="off"><div class="tn-list" id="tnList"></div>
    <button type="button" class="tn-x" id="tnClose">Schließen</button></div>`;
  const draw = (q) => { $("tnList").innerHTML = all.filter(([t]) => t.toLowerCase().includes(q.toLowerCase())).map(([t, g]) => `<button type="button" class="${t === tnMyTeam() ? "sel" : ""}" data-team="${esc(t)}"><span>${esc(t)}</span><small>Gruppe ${g}</small></button>`).join("") || `<p class="tn-muted">Kein Team gefunden.</p>`; };
  draw("");
  $("tnSearch").addEventListener("input", (e) => draw(e.target.value));
  $("tnList").addEventListener("click", (e) => { const b = e.target.closest("[data-team]"); if (!b) return; store.set("exmaTurnierTeam", b.dataset.team); sh.hidden = true; renderTurnierBody(tnState(TStore.data)); $("detail").scrollTop = 0; });
  $("tnClose").addEventListener("click", () => { sh.hidden = true; });
  sh.onclick = (e) => { if (e.target === sh) sh.hidden = true; };
}
function renderTurnierBody(st) {
  const body = $("tnBody"); if (!body) return;
  const ev = tnEvent(), mine = tnMyTeam(), nx = mine && st.groups.length ? tnMatchFor(st, mine) : null;
  if (st.champ) tnMarkEnded(st.champ);
  Badges.turnier(st, mine);
  body.innerHTML = `${tnPill(st)}
    ${st.champ ? `<div class="tn-card tn-champ"><div>🏆</div><small>Turniersieger</small><b>${esc(st.champ)}</b><span>Finale ${Math.max(...st.M.F.r.s)}:${Math.min(...st.M.F.r.s)} gegen ${esc(st.M.F.lose)} · Platz 3: ${esc(st.M.P3.win || "–")}</span></div>` : ""}
    ${tnMine(st)}
    ${!st.groups.length && ev.anmeldung ? `<a class="tn-reg" href="${esc(ev.anmeldung.link)}" target="_blank" rel="noopener">${esc(ev.anmeldung.text || "Zum Turnier anmelden")} ${ICON_EXT}</a>` : ""}
    ${st.groups.length ? `<h3 class="tn-h">Gruppen <small>live</small></h3>
    <div class="tn-legend"><span><i class="q1"></i>Platz 1–2: Achtelfinale</span><span><i class="q3"></i>Platz 3: die 4 besten kommen weiter</span></div>
    ${tnTablesHTML(st)}${tnThirdsHTML(st)}` : ""}
    <h3 class="tn-h">Turnierbaum <small>${st.phase === "ko" ? "live" : "steht fest"}</small></h3>
    ${tnBracketHTML(st)}
    <p class="tn-muted">Gruppenspiele, Achtel-, Viertelfinale und Spiel um Platz 3: 10 Minuten. Halbfinale und Finale ohne Zeitlimit. Gleichstand im K.-o.: Golden Goal.</p>
    <h3 class="tn-h" id="tnPlan">Lageplan</h3>
    ${tnPlanHTML(nx && nx.m ? nx.m.tisch : 0, st.phase !== "ko")}`;
  body.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => tnTeamSheet(st)));
  body.querySelectorAll("[data-plan]").forEach((b) => b.addEventListener("click", () => {
    const t = body.querySelector(`.lp-t[data-t="${b.dataset.plan}"]`), det = $("detail");
    if (!t || !det) { $("tnPlan").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const r = t.getBoundingClientRect();
    det.scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: "smooth" });
  }));
}
function renderTurnier() {
  if (tnPage !== "spieler") { tnShell("tn-spieler", `${esc(tnEvent().titel.join(" "))} · ${esc(tnEvent().dm)}`, "Beerpong-Turnier"); tnPage = "spieler"; tnListen(renderTurnierBody); }
}

/* ================= Turnierleitung (nur Team) ================= */
let tnDraft = null;   /* Teamliste, die gerade bearbeitet wird (überlebt Live-Updates) */
const tnParse = (txt) => [...new Set(txt.split(/\r?\n/).map((l) => l.split(/[;,\t]/)[0].replace(/^"|"$/g, "").trim()).filter((l) => l && !/^(team|teamname|name|zeitstempel|timestamp)$/i.test(l)))];
function tnDraw(teams) {
  const t = teams.slice();
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  const gr = {}; [...TN_GROUPS].forEach((g) => (gr[g] = []));
  t.forEach((x, i) => gr[TN_GROUPS[i % 6]].push(x));
  return gr;
}
function tnArm(btn, label, fn) {
  btn.addEventListener("click", () => {
    if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; fn(); return; }
    btn.dataset.armed = "1"; btn.textContent = "Sicher? Nochmal tippen";
    setTimeout(() => { if (btn.isConnected && btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; } }, 3000);
  });
}
const tnFail = (e) => { console.warn(e); tnToast("Speichern hat nicht geklappt – Internet da?"); };
function tnSteps(st) {
  const s = !st.groups.length ? 1 : st.phase === "setup" ? 2 : st.phase === "gruppen" ? 3 : 4;
  return `<div class="tn-steps">${["Teams", "Gruppen", "Gruppenphase", "K.-o."].map((t, i) => `<span class="${i + 1 < s ? "done" : i + 1 === s ? "on" : ""}">${i + 1} ${t}</span>`).join("")}</div>`;
}
function renderAdminBody(st) {
  const body = $("tnBody"); if (!body) return;
  if (!teamAuthed) { body.innerHTML = `<div class="tn-card tn-empty"><b>Nur für das Team.</b><span>Bitte zuerst im Team-Bereich anmelden.</span><a class="tn-btn" href="#team">Zum Team-Login</a></div>`; return; }
  if (body.contains(document.activeElement) && document.activeElement.tagName === "TEXTAREA") return;   /* nicht beim Tippen stören */
  let html = tnSteps(st);
  if (!st.groups.length || st.phase === "setup") {
    if (tnDraft === null) tnDraft = (st.d.teams || []).join("\n");
    const n = tnParse(tnDraft).length;
    html += `<div class="tn-card"><div class="tn-ah"><b>Teams</b><small id="tnCount">${n} Teams${n && (n < 18 || n > 30) ? " · 18 bis 30 möglich" : ""}</small></div>
      <textarea id="tnTeams" rows="8" placeholder="Ein Teamname pro Zeile – z. B. aus der Anmeldung kopieren">${esc(tnDraft)}</textarea>
      <div class="tn-r2">${TURNIER.csv ? `<button type="button" class="tn-btn ghost" id="tnCsv">Aus Anmeldung laden</button>` : ""}<button type="button" class="tn-btn ghost" id="tnTest">Testdaten (30 Hauptstädte)</button></div>
      <button type="button" class="tn-btn" id="tnDrawBtn">${st.groups.length ? "Neu auslosen" : "Gruppen auslosen"}</button></div>`;
    if (st.groups.length) html += `<div class="tn-card"><div class="tn-ah"><b>Gruppen</b><small>6 Gruppen · ausgelost</small></div>
      ${st.groups.map((g, i) => `<div class="tn-gp"><b>${g}</b><span>${st.d.gruppen[g].map(esc).join(" · ")}</span><small>Tisch ${i * 2 + 1} + ${i * 2 + 2}</small></div>`).join("")}
      <button type="button" class="tn-btn" id="tnStart">Turnier starten</button><p class="tn-muted">Nach dem Start sind die Gruppen fest und jeder sieht seinen Spielplan.</p></div>`;
  } else if (st.phase === "gruppen") {
    html += `<div class="tn-livebar"><span class="tn-dot g"></span>Live bei allen · ${st.done} von ${st.total} Spielen</div>`;
    if (st.groupsDone) {
      const af = tnAF(st.tables);
      html += `<div class="tn-card"><div class="tn-ah"><b>Gruppenphase fertig</b><small>${st.total} / ${st.total}</small></div>
        <div class="tn-best in-card">${st.thirds.map((t, i) => `<div class="${i < 4 ? "in" : "out"}"><span>${i + 1}.</span><b>${esc(t.team)}</b><i>Gr. ${t.g}</i><em>${t.pkt} Pkt · ${t.bf - t.bg > 0 ? "+" : ""}${t.bf - t.bg}</em></div>`).join("")}</div>
        <div class="tn-afprev">${af ? af.map((p, i) => `<span><i>AF ${i + 1}</i>${esc(p[0].team)} <small>${p[0].lbl}</small> – ${esc(p[1].team)} <small>${p[1].lbl}</small></span>`).join("") : "Paarungen konnten nicht berechnet werden."}</div>
        <button type="button" class="tn-btn" id="tnKoStart">Achtelfinale starten</button><p class="tn-muted">Danach sind die Achtelfinal-Paarungen fest.</p></div>`;
    }
    const rows = [], cr = tnCurRound(st.sched), nRounds = Math.max(0, ...st.sched.map((m) => m.r));
    const inRound = st.sched.filter((m) => m.r === cr), doneInRound = inRound.filter((m) => m.s).length;
    if (!st.groupsDone) for (let t = 1; t <= 12; t++) {
      const g = TN_GROUPS[(t - 1) >> 1]; if (!st.d.gruppen[g]) continue;
      const m = inRound.find((x) => x.tisch === t);
      if (!m) { rows.push(`<div class="tn-tr off"><span class="tn-tn">${t}</span><span class="tn-tm"><i>frei in dieser Runde</i></span><span class="tn-st">Gr. ${g}</span></div>`); continue; }
      rows.push(`<button type="button" class="tn-tr${m.s ? " done" : ""}" data-edit="${m.key}"><span class="tn-tn">${t}</span><span class="tn-tm"><b>${esc(m.a)}</b><i>${m.s ? m.s.join(":") : "–"}</i><b>${esc(m.b)}</b></span><span class="tn-st">${m.s ? "✓ fertig" : `Gruppe ${g}`}</span></button>`);
    }
    if (rows.length) html += `<div class="tn-card tight"><div class="tn-round"><b>Runde ${cr}</b><span>von ${nRounds}</span><em>${doneInRound} / ${inRound.length} fertig</em></div>
      <div class="tn-rbar"><i style="width:${(100 * doneInRound / Math.max(1, inRound.length)).toFixed(0)}%"></i></div>${rows.join("")}
      <p class="tn-muted">Runde ${cr + 1 <= nRounds ? cr + 1 : ""} erscheint erst, wenn alle Spiele von Runde ${cr} eingetragen sind – so kann nichts versehentlich zu weit eingetragen werden.</p></div>`;
    html += `<details class="tn-card tn-all"><summary><b>Alle Gruppenspiele</b><small>zum Korrigieren antippen</small></summary>
      ${st.groups.map((g) => `<h4>Gruppe ${g}</h4>${st.sched.filter((m) => m.g === g).map((m) => m.r > cr && !m.s
        ? `<div class="tn-row locked"><span>R${m.r} · T${m.tisch}</span><span>${esc(m.a)} – ${esc(m.b)}</span><b>noch nicht dran</b></div>`
        : `<button type="button" class="tn-row${m.s ? "" : " open"}" data-edit="${m.key}"><span>R${m.r} · T${m.tisch}</span><span>${esc(m.a)} – ${esc(m.b)}</span><b>${m.s ? m.s.join(":") : "offen"}</b></button>`).join("")}`).join("")}</details>`;
  } else {
    const champ = st.champ;
    if (champ) html += `<div class="tn-card tn-champ"><div>🏆</div><small>Turnier beendet</small><b>${esc(champ)}</b><span>Platz 2: ${esc(st.M.F.lose)} · Platz 3: ${esc(st.M.P3.win)}</span></div>`;
    else html += `<div class="tn-livebar"><span class="tn-dot g"></span>Live bei allen · ${esc(st.koOpen[0] ? st.koOpen[0].rd : "")}</div>`;
    if (st.koOpen.length) html += `<div class="tn-card tight"><div class="tn-ah"><b>Offene Spiele</b><small>antippen zum Eintragen</small></div>${st.koOpen.map((m) => `<button type="button" class="tn-tr" data-edit="${m.key}"><span class="tn-tn">${m.tisch}</span><span class="tn-tm"><b>${esc(m.a)}</b><i>–</i><b>${esc(m.b)}</b></span><span class="tn-st">${m.rd.replace("Spiel um ", "")}${m.timed ? " · 10′" : ""}</span></button>`).join("")}</div>`;
    const played = KO_ROUNDS.flatMap((r) => r.keys).map((k) => st.M[k]).filter((m) => m.r);
    if (played.length) html += `<details class="tn-card tn-all"${champ ? " open" : ""}><summary><b>Gespielte K.-o.-Spiele</b><small>zum Korrigieren antippen</small></summary>${played.map((m) => `<button type="button" class="tn-row" data-edit="${m.key}"><span>${m.key}</span><span>${esc(m.a)} – ${esc(m.b)}</span><b>${m.r.s.join(":")}${m.r.s[0] === m.r.s[1] ? " GG" : ""}</b></button>`).join("")}</details>`;
    html += `<details class="tn-card tn-all"><summary><b>Gruppenspiele</b><small>Paarungen bleiben fest</small></summary><p class="tn-muted">Die Achtelfinal-Paarungen sind schon fest. Korrekturen in der Gruppenphase ändern nur noch die Tabellen.</p>
      ${st.sched.map((m) => `<button type="button" class="tn-row" data-edit="${m.key}"><span>${m.g} · R${m.r}</span><span>${esc(m.a)} – ${esc(m.b)}</span><b>${m.s ? m.s.join(":") : "offen"}</b></button>`).join("")}</details>`;
  }
  const isTest = st.groups.length && (st.d.teams || []).every((t) => TURNIER.testTeams.includes(t));
  if (isTest && st.phase !== "setup") html += `<div class="tn-card"><div class="tn-ah"><b>Testmodus</b><small>nur bei Testdaten</small></div>
    <div class="tn-r2">${st.phase === "gruppen" && !st.groupsDone ? `<button type="button" class="tn-btn ghost" id="tnFillR">Aktuelle Runde zufällig</button><button type="button" class="tn-btn ghost" id="tnFillG">Ganze Gruppenphase zufällig</button>` : ""}${st.phase === "ko" && st.koOpen.length ? `<button type="button" class="tn-btn ghost" id="tnFillK">Nächste K.-o.-Runde zufällig</button>` : ""}</div>
    <p class="tn-muted">Füllt offene Spiele mit Zufallsergebnissen – nur zum Ausprobieren.</p></div>`;
  if (st.groups.length) html += `<div class="tn-card"><div class="tn-ah"><b>Als Spieler ansehen</b></div><a class="tn-btn ghost" href="#turnier">Spieleransicht öffnen</a></div>`;
  if (st.groups.length) html += `<div class="tn-card danger"><div class="tn-ah"><b>Gefahrenzone</b></div><button type="button" class="tn-btn red" id="tnReset">Turnier komplett zurücksetzen</button></div>`;
  body.innerHTML = html;

  const ta = $("tnTeams");
  if (ta) ta.addEventListener("input", () => { tnDraft = ta.value; const n = tnParse(ta.value).length; $("tnCount").textContent = `${n} Teams${n && (n < 18 || n > 30) ? " · 18 bis 30 möglich" : ""}`; });
  const on = (id, fn) => { const b = $(id); if (b) b.addEventListener("click", fn); };
  on("tnTest", () => { tnDraft = TURNIER.testTeams.join("\n"); renderAdminBody(tnState(TStore.data)); });
  on("tnCsv", async () => {
    try { const r = await fetch(TURNIER.csv, { cache: "no-store" }); if (!r.ok) throw 0; tnDraft = tnParse(await r.text()).join("\n"); renderAdminBody(tnState(TStore.data)); tnToast(`${tnParse(tnDraft).length} Teams aus der Anmeldung geladen`); }
    catch { tnToast("Anmeldung konnte nicht geladen werden – bitte Namen einfügen"); }
  });
  on("tnDrawBtn", () => {
    const teams = tnParse(tnDraft || "");
    if (teams.length < 18 || teams.length > 30) { tnToast("Für 6 Gruppen braucht es 18 bis 30 Teams."); return; }
    TStore.replace({ phase: "setup", teams, gruppen: tnDraw(teams), erg: {}, ko: {}, koErg: {} }).then(() => tnToast("Gruppen ausgelost")).catch(tnFail);
  });
  if ($("tnStart")) tnArm($("tnStart"), "Turnier starten", () => TStore.save({ phase: "gruppen" }).then(() => { tnDraft = null; tnToast("Turnier läuft – live bei allen"); }).catch(tnFail));
  if ($("tnKoStart")) tnArm($("tnKoStart"), "Achtelfinale starten", () => {
    const af = tnAF(st.tables); if (!af) return;
    const ko = {}; af.forEach((p, i) => { ko["AF" + (i + 1)] = { a: p[0].team, b: p[1].team, la: p[0].lbl, lb: p[1].lbl }; });
    TStore.save({ phase: "ko", ko }).then(() => tnToast("Achtelfinale läuft")).catch(tnFail);
  });
  const rnd = (n) => Math.floor(Math.random() * n);
  on("tnFillR", () => {
    const cr = tnCurRound(st.sched), p = {};
    st.sched.filter((m) => !m.s && m.r === cr).forEach((m) => { let a = rnd(11), b = rnd(11); if (a === 10 && b === 10) b = rnd(10); p["erg." + m.key] = [a, b]; });
    TStore.save(p).then(() => tnToast(`Runde ${cr} gefüllt`)).catch(tnFail);
  });
  on("tnFillG", () => {
    const p = {}; st.sched.filter((m) => !m.s).forEach((m) => { let a = rnd(11), b = rnd(11); if (a === 10 && b === 10) b = rnd(10); p["erg." + m.key] = [a, b]; });
    TStore.save(p).then(() => tnToast("Gruppenphase gefüllt")).catch(tnFail);
  });
  on("tnFillK", () => {
    const rd = st.koOpen[0].rd, p = {};
    st.koOpen.filter((m) => m.rd === rd).forEach((m) => {
      let s = m.timed ? [rnd(11), rnd(11)] : rnd(2) ? [10, rnd(10)] : [rnd(10), 10]; if (s[0] === 10 && s[1] === 10) s[1] = 9;
      p["koErg." + m.key] = { t: [m.a, m.b], s, gg: s[0] === s[1] ? rnd(2) : null };
    });
    TStore.save(p).then(() => tnToast(rd + " gefüllt")).catch(tnFail);
  });
  if ($("tnReset")) tnArm($("tnReset"), "Turnier komplett zurücksetzen", () => { tnDraft = null; TStore.replace({}).then(() => tnToast("Turnier zurückgesetzt")).catch(tnFail); });
  body.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => tnEditor(b.dataset.edit)));
}
/* Ergebnis-Eingabe */
function tnEditor(key) {
  const st = tnState(TStore.data), ko = !/^[A-F]\d\d$/.test(key);
  const m = ko ? st.M[key] : st.sched.find((x) => x.key === key);
  if (!m || !m.a || !m.b) return;
  if (!ko && !m.s && m.r > tnCurRound(st.sched)) { tnToast(`Runde ${m.r} ist noch nicht dran`); return; }
  const timed = ko ? m.timed : true, old = ko ? m.r : m.s ? { s: m.s } : null;
  const S = { s: old ? old.s.slice() : [0, 0], gg: old && old.gg != null ? old.gg : null, f: 0 };
  const sh = $("tnSheet"); sh.hidden = false;
  const title = ko ? `${m.rd} · Tisch ${m.tisch}${timed ? " · 10 min" : " · ohne Zeitlimit"}` : `Gruppe ${m.g} · Runde ${m.r} · Tisch ${m.tisch}`;
  const draw = () => {
    const [x, y] = S.s, err = tnCheck(S.s, ko, timed, S.gg);
    let res = "";
    if (!err || /Golden/.test(err)) {
      if (x === y && !ko) res = "Unentschieden · je 1 Punkt";
      else if (x === y) res = S.gg === null ? "Gleichstand → Golden Goal" : `${S.gg === 0 ? m.a : m.b} gewinnt per Golden Goal`;
      else res = `${x > y ? m.a : m.b} gewinnt${ko ? "" : " · 3 Punkte"}`;
    }
    sh.innerHTML = `<div class="tn-sh"><div class="tn-grab"></div><small class="tn-k">${title}</small><h3>Getroffene Becher</h3>
      <div class="tn-sc">${[0, 1].map((i) => `<div class="tn-side${S.f === i ? " f" : ""}" data-f="${i}"><b>${esc(i ? m.b : m.a)}</b>
        <div class="tn-stp"><button type="button" data-d="${i}:-1">−</button><span>${S.s[i]}</span><button type="button" data-d="${i}:1">+</button></div>
        <small>${S.s[i] === TN_CUPS ? "alle getroffen" : "&nbsp;"}</small></div>`).join(`<div class="tn-vs">:</div>`)}</div>
      <div class="tn-quick"><small>Schnellwahl für ${esc(S.f ? m.b : m.a)}</small><div>${Array.from({ length: TN_CUPS + 1 }, (_, k) => `<button type="button" data-q="${k}" class="${S.s[S.f] === k ? "on" : ""}">${k}</button>`).join("")}</div></div>
      ${ko && x === y && !(err && !/Golden/.test(err)) ? `<div class="tn-gg"><small>Gleichstand → Golden Goal: Wer hat den nächsten Becher getroffen?</small><div><button type="button" data-gg="0" class="${S.gg === 0 ? "on" : ""}">${esc(m.a)}</button><button type="button" data-gg="1" class="${S.gg === 1 ? "on" : ""}">${esc(m.b)}</button></div></div>` : ""}
      ${res ? `<div class="tn-res">${esc(res)}</div>` : ""}${err && !/Golden/.test(err) ? `<div class="tn-err">${esc(err)}</div>` : ""}
      <button type="button" class="tn-btn big" id="tnSave"${err ? " disabled" : ""}>Speichern &amp; live stellen</button>
      <div class="tn-r2">${old ? `<button type="button" class="tn-btn ghost" id="tnDel">Ergebnis löschen</button>` : ""}<button type="button" class="tn-btn ghost" id="tnCancel">Abbrechen</button></div></div>`;
  };
  draw();
  sh.onclick = (e) => {
    if (e.target === sh) { sh.hidden = true; return; }
    const d = e.target.closest("[data-d]"), q = e.target.closest("[data-q]"), f = e.target.closest("[data-f]"), g = e.target.closest("[data-gg]");
    if (d) { const [i, v] = d.dataset.d.split(":").map(Number); S.f = i; S.s[i] = Math.max(0, Math.min(TN_CUPS, S.s[i] + v)); }
    else if (q) S.s[S.f] = +q.dataset.q;
    else if (g) S.gg = +g.dataset.gg;
    else if (f && !e.target.closest("button")) S.f = +f.dataset.f;
    else if (e.target.id === "tnCancel") { sh.hidden = true; return; }
    else if (e.target.id === "tnDel") {
      sh.hidden = true;
      TStore.save({ [(ko ? "koErg." : "erg.") + key]: TStore.DEL }).then(() => tnToast("Ergebnis gelöscht")).catch(tnFail); return;
    } else if (e.target.id === "tnSave") {
      if (tnCheck(S.s, ko, timed, S.gg)) return;
      sh.hidden = true;
      const val = ko ? { t: [m.a, m.b], s: S.s, gg: S.s[0] === S.s[1] ? S.gg : null } : S.s;
      TStore.save({ [(ko ? "koErg." : "erg.") + key]: val }).then(() => tnToast("✓ Gespeichert – ist bei allen in 1–2 Sekunden da")).catch(tnFail); return;
    } else return;
    if (S.s[0] !== S.s[1]) S.gg = null;
    draw();
  };
}
function renderTurnierAdmin() {
  if (tnPage !== "admin") { tnShell("tn-admin", "Team-Bereich", "Turnierleitung", () => goBack("team")); tnPage = "admin"; tnDraft = null; tnListen(renderAdminBody); }
}
