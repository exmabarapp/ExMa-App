/* ================= Nutzungszahlen (nur Summen, keine Namen, keine Geräte-Kennung) =================
   nutzung/<Tag>_<0–4> = { g: Geräte, neu: neue Geräte, inst: als App installiert, p: { seite: Aufrufe }, h: { "21": Geräte in der Stunde }, m: { "24": Geräte } }
   Der „Tag“ läuft von 6 bis 6 Uhr – ein Clubabend zählt komplett zu seinem Datum. Jedes Gerät sammelt auf dem Handy und schickt
   höchstens alle 15 Minuten EINEN Schreibvorgang mit Zählern (beim Verlassen der App). 5 Dokumente pro Tag, damit es um 22 Uhr nicht staut.
   Lesen nur im Team-Bereich (Nutzung): 5 Lesezugriffe pro angezeigtem Tag. */
const Nutzung = (() => {
  const K = "exmaNutz", SH = (() => { let v = +store.get("exmaNutzShard"); if (!(v >= 0 && v <= 4)) { v = Math.floor(Math.random() * 5); store.set("exmaNutzShard", String(v)); } return v; })();
  const tag = (d = new Date()) => isoDay(new Date(d.getTime() - 6 * 3600e3));
  const jget = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const jset = (v) => { try { localStorage.setItem(K, JSON.stringify(v)); } catch {} };
  const SEITE = (id) => !id ? "start" : id.startsWith("fotos-") || id === "fotowand" ? "fotowand"
    : ["beerpong", "beerpong2", "busfahrer", "zapfmeister", "polnischen", "spiele", "turnier"].includes(id) ? "spiele"
    : ["ich", "abzeichen"].includes(id) ? "ich" : ["drinks", "paypal"].includes(id) ? "drinks"
    : ["musik", "ranking", "wuensche", "advent", "awareness"].includes(id) ? id
    : EVENTS.some((e) => e.id === id) ? "abend" : "";
  let st = jget(), lastFlush = +store.get("exmaNutzLast") || 0;
  /* st = { tag, sent: { g, pu, h: [Stunden] }, pend: { p: {}, h: {}, g, neu, inst, m, pu, pk } }
     pu = Gerät hat Benachrichtigungen an, pk = über eine Benachrichtigung in die App gekommen */
  function bucket() {
    const t = tag();
    if (st.tag !== t) {
      if (st.tag && st.pend && Object.keys(st.pend).length) { st.alt = { tag: st.tag, pend: st.pend }; }
      st = { tag: t, sent: { h: [] }, pend: {}, alt: st.alt };
    }
    const p = st.pend, s = st.sent;
    if (!s.g && !p.g) { p.g = 1;
      if (!store.get("exmaNutzErst")) { p.neu = 1; store.set("exmaNutzErst", t); }
      if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) p.inst = 1;
      p.m = store.get("exmaMatrikel") || "x"; }
    const hr = String(+berlin({ hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).find((x) => x.type === "hour").value);
    if (!s.h.includes(hr) && !(p.h && p.h[hr])) { p.h = p.h || {}; p.h[hr] = 1; }
    /* Benachrichtigungen an: einmal pro Gerät und Tag (auch wenn erst im Lauf des Tages eingeschaltet) */
    try { if (!s.pu && !p.pu && Push.stand() === "an") p.pu = 1; } catch {}
    return p;
  }
  function seite(id) {
    if (FB.off || window.__zeitVorschau || teamAuthed) return;
    const k = SEITE(id); if (!k) return;
    const p = bucket(); p.p = p.p || {}; p.p[k] = (p.p[k] || 0) + 1; jset(st);
  }
  async function senden(force) {
    if (!Live.remote || !FB.user || window.__zeitVorschau || teamAuthed) return;
    if (!force && Date.now() - lastFlush < 15 * 60e3) return;
    const jobs = [];
    if (st.alt) jobs.push([st.alt.tag, st.alt.pend, true]);
    if (st.pend && Object.keys(st.pend).length) jobs.push([st.tag, st.pend, false]);
    if (!jobs.length) return;
    lastFlush = Date.now(); store.set("exmaNutzLast", String(lastFlush));
    for (const [t, p, alt] of jobs) {
      const inc = FB.fv.increment, upd = {};   /* set + merge: verschachtelte Zähler als Objekte, nicht als „a.b“ */
      if (p.g) upd.g = inc(1);
      if (p.neu) upd.neu = inc(1);
      if (p.inst) upd.inst = inc(1);
      if (p.m) upd.m = { [p.m]: inc(1) };
      if (p.h && Object.keys(p.h).length) upd.h = Object.fromEntries(Object.entries(p.h).map(([k, v]) => [k, inc(v)]));
      if (p.p && Object.keys(p.p).length) upd.p = Object.fromEntries(Object.entries(p.p).map(([k, v]) => [k, inc(Math.min(v, 200))]));
      /* Benachrichtigungs-Zahlen getrennt schreiben: fehlen die neuen Regeln noch, gehen die übrigen Zahlen trotzdem durch */
      const ex = {};
      if (p.pu) ex.pu = inc(1);
      if (p.pk) ex.pk = inc(Math.min(p.pk, 20));
      try {
        const ref = FB.db.doc(`nutzung/${t}_${SH}`);
        if (Object.keys(upd).length) await ref.set(upd, { merge: true });
        if (Object.keys(ex).length) try { await ref.set(ex, { merge: true }); } catch (e2) { console.warn("Nutzung Push", e2); }
        if (alt) delete st.alt;
        else { st.sent.g = st.sent.g || !!p.g; st.sent.pu = st.sent.pu || !!p.pu; st.sent.h = [...new Set([...st.sent.h, ...Object.keys(p.h || {})])]; st.pend = {}; }
        jset(st);
      } catch (e) { console.warn("Nutzung", e); if (alt && e && e.code === "permission-denied") { delete st.alt; jset(st); } }
    }
  }
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") senden(false); });
  addEventListener("pagehide", () => senden(false));
  /* Über eine Benachrichtigung geöffnet (sw.js hängt ?von=push an): zählen und die Adresse wieder säubern */
  try {
    const q = new URLSearchParams(location.search);
    if (q.get("von") === "push") {
      q.delete("von");
      history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
      if (!FB.off && !window.__zeitVorschau) { const p = bucket(); p.pk = (p.pk || 0) + 1; jset(st); setTimeout(() => senden(true), 5000); }
    }
  } catch {}
  return { seite, senden, tag };
})();

/* ---------- Team: Nutzung ansehen ---------- */
let nutzSicht = "abend";
async function nutzLaden(tage) {
  const out = {}, key = (t) => "exmaNutzCache_" + t, heute = Nutzung.tag();
  await Promise.all(tage.map(async (t) => {
    if (t !== heute) { try { const c = JSON.parse(sessionStorage.getItem(key(t))); if (c) { out[t] = c; return; } } catch {} }
    const docs = await Promise.all([0, 1, 2, 3, 4].map((i) => FB.db.doc(`nutzung/${t}_${i}`).get()));
    const sum = { g: 0, neu: 0, inst: 0, pu: 0, pk: 0, p: {}, h: {}, m: {} };
    docs.forEach((d) => { if (!d.exists) return; const v = d.data();
      sum.g += v.g || 0; sum.neu += v.neu || 0; sum.inst += v.inst || 0; sum.pu += v.pu || 0; sum.pk += v.pk || 0;
      for (const f of ["p", "h", "m"]) for (const [k, x] of Object.entries(v[f] || {})) sum[f][k] = (sum[f][k] || 0) + x; });
    out[t] = sum; if (t !== heute) try { sessionStorage.setItem(key(t), JSON.stringify(sum)); } catch {}
  }));
  return out;
}
/* Insgesamt: alle gespeicherten Tage auf einmal laden (das Team darf die ganze Sammlung lesen) */
async function nutzAlle() {
  const snap = await FB.db.collection("nutzung").get(), out = {};
  snap.docs.forEach((d) => {
    const t = d.id.slice(0, 10), v = d.data();
    const sum = out[t] || (out[t] = { g: 0, neu: 0, inst: 0, pu: 0, pk: 0, p: {}, h: {}, m: {} });
    sum.g += v.g || 0; sum.neu += v.neu || 0; sum.inst += v.inst || 0; sum.pu += v.pu || 0; sum.pk += v.pk || 0;
    for (const f of ["p", "h", "m"]) for (const [k, x] of Object.entries(v[f] || {})) sum[f][k] = (sum[f][k] || 0) + x;
  });
  return out;
}
function renderNutzungTeam() {
  if (!teamAuthed) { location.hash = "team"; return; }
  pageShell("nutz-team team-page", "Nutzung", `<section class="cbox team nz">
    <div class="nz-tabs" role="group" aria-label="Zeitraum">${[["abend", "Letzter Abend"], ["heute", "Heute"], ["alle", "Insgesamt"]].map(([k, t]) => `<button type="button" data-nz="${k}" class="${k === nutzSicht ? "on" : ""}">${t}</button>`).join("")}</div>
    <div id="nzBox">${skelRows(2)}</div>
    <p class="nz-note">Gezählt werden nur Summen pro Tag (6 bis 6 Uhr) – keine Namen, keine Geräte-Kennungen. Das Team-Handy zählt nicht mit. Benachrichtigungs-Zahlen gibt es ab Version 155.</p></section>`);
  document.querySelectorAll("[data-nz]").forEach((b) => b.addEventListener("click", () => { nutzSicht = b.dataset.nz; document.querySelectorAll("[data-nz]").forEach((x) => x.classList.toggle("on", x === b)); nutzZeigen(); }));
  nutzZeigen();
}
async function nutzZeigen() {
  const box = $("nzBox"); if (!box) return;
  box.innerHTML = `${skelRows(2)}`;
  const heute = Nutzung.tag(), now = new Date();
  const abende = EVENTS.filter((e) => new Date(e.startDate) <= now).map((e) => ({ e, t: isoDay(new Date(e.startDate)) }));
  const letzter = abende[abende.length - 1];
  let tage, titel;
  if (nutzSicht === "abend") { if (!letzter) { box.innerHTML = `<p class="prost-small">Noch kein Clubabend vorbei.</p>`; return; } tage = [letzter.t]; titel = `${letzter.e.titel.join(" ")} · ${letzter.e.wd} ${letzter.e.dm}`; }
  else if (nutzSicht === "heute") { tage = [heute]; titel = "Heute (seit 6 Uhr)"; }
  let data;
  try {
    if (nutzSicht === "alle") {
      data = await nutzAlle();
      tage = Object.keys(data).sort();
      titel = tage.length ? `Insgesamt seit ${new Date(tage[0] + "T12:00:00").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" })}` : "Insgesamt";
    } else data = await nutzLaden([...new Set([...tage, ...abende.slice(-4).map((a) => a.t)])]);
  }
  catch (e) { box.innerHTML = `<p class="prost-small">Fehler (${esc(e.code || e.message)}). Sind die neuen Firestore-Regeln veröffentlicht?</p>`; return; }
  const sum = { g: 0, gp: 0, neu: 0, inst: 0, pu: 0, pk: 0, p: {}, h: {}, m: {} };
  tage.forEach((t) => { const v = data[t]; if (!v) return; sum.g += v.g; sum.neu += v.neu; sum.inst += v.inst; sum.pu += v.pu || 0; sum.pk += v.pk || 0;
    if (t >= "2026-11-27" || v.pu || v.pk) sum.gp += v.g;   /* Anteil nur über Tage, an denen schon mitgezählt wurde (ab v155) */ for (const f of ["p", "h", "m"]) for (const [k, x] of Object.entries(v[f])) sum[f][k] = (sum[f][k] || 0) + x; });
  const pv = Object.values(sum.p).reduce((a, b) => a + b, 0);
  const NAMEN = { start: "Start", drinks: "Drinks", spiele: "Spiele", musik: "Musik", ranking: "Ranking", fotowand: "Fotowand", ich: "Ich", advent: "Advent", wuensche: "Wünsche", abend: "Abend-Infos" };
  const seiten = Object.entries(sum.p).sort((a, b) => b[1] - a[1]).slice(0, 8), pmax = seiten.length ? seiten[0][1] : 1;
  const ord = (h) => (+h + 18) % 24;   /* Abend zuerst: 6 Uhr … 5 Uhr */
  const hs = Object.keys(sum.h).sort((a, b) => ord(a) - ord(b));
  let hours = [];
  if (hs.length) { const a = ord(hs[0]), z = ord(hs[hs.length - 1]); for (let o = a; o <= z; o++) { const h = String((o + 6) % 24); hours.push([h, sum.h[h] || 0]); } }
  if (hours.length > 12) hours = hours.filter(([, v]) => v > 0);
  const hmax = Math.max(1, ...hours.map(([, v]) => v));
  const MC = { 24: "#ff5ca8", 25: "#7cf3e4", 26: "#ffcf4a", andere: "rgba(255,255,255,.3)", x: "rgba(255,255,255,.18)" };
  const ms = Object.entries(sum.m).sort((a, b) => (a[0] > b[0] ? 1 : -1)), mtot = ms.reduce((a, [, v]) => a + v, 0) || 1;
  const vgl = abende.slice(-4).reverse().map((a) => [a, (data[a.t] || {}).g || 0]);
  const alle = nutzSicht === "alle", tg = alle ? "Besuche" : "Geräte";
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0) + "&thinsp;%";
  box.innerHTML = `<h4>${esc(titel)}</h4>
    ${alle ? `<div class="nz-kpi"><div><b>${sum.neu.toLocaleString("de-DE")}</b><small>verschiedene Geräte</small></div><div><b>${sum.g.toLocaleString("de-DE")}</b><small>Besuche (Geräte pro Tag)</small></div><div><b>${pct(sum.inst, sum.g)}</b><small>als App installiert</small></div></div>`
      : `<div class="nz-kpi"><div><b>${sum.g.toLocaleString("de-DE")}</b><small>${tg}${sum.neu ? ` <i>+${sum.neu} neu</i>` : ""}</small></div><div><b>${pv.toLocaleString("de-DE")}</b><small>Seiten­aufrufe</small></div><div><b>${pct(sum.inst, sum.g)}</b><small>als App installiert</small></div></div>`}
    <h4>Benachrichtigungen</h4>
    <div class="nz-kpi" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b>${alle ? pct(sum.pu, sum.gp) : sum.pu.toLocaleString("de-DE")}</b><small>${alle ? "der Besuche mit Benachrichtigungen an" : `Geräte mit Benachrichtigungen an · ${pct(sum.pu, sum.gp)}`}</small></div><div><b>${sum.pk.toLocaleString("de-DE")}</b><small>über eine Benachrichtigung geöffnet</small></div></div>
    ${hours.length ? `<h4>Geräte pro Stunde</h4><div class="nz-hours">${hours.map(([h, v]) => `<div><b>${v || ""}</b><span class="${v === hmax ? "pk" : ""}" style="height:${Math.max(3, Math.round(78 * v / hmax))}px"></span><em>${h}</em></div>`).join("")}</div>` : ""}
    ${seiten.length ? `<h4>Beliebteste Seiten <span>Aufrufe</span></h4><div class="nz-pages">${seiten.map(([k, v]) => `<div>${esc(NAMEN[k] || k)}<i style="--w:${(100 * v / pmax).toFixed(0)}%"></i><b>${v}</b></div>`).join("")}</div>` : `<p class="prost-small">Noch keine Daten für diesen Zeitraum.</p>`}
    ${ms.length ? `<h4>Matrikel <span>${tg}</span></h4><div class="nz-split">${ms.map(([k, v]) => `<span style="width:${(100 * v / mtot).toFixed(1)}%;background:${MC[k] || MC.x}"></span>`).join("")}</div>
      <div class="nz-leg">${ms.map(([k, v]) => `<span><i style="background:${MC[k] || MC.x}"></i>${k === "x" ? "ohne" : k === "andere" ? "andere" : k + "er"} ${v}</span>`).join("")}</div>` : ""}
    ${vgl.length ? `<h4>Clubabende im Vergleich <span>Geräte</span></h4><div class="nz-cmp">${vgl.map(([a, g], i) => `<div class="${i === 0 ? "cur" : ""}"><span>${esc(a.e.titel.join(" "))}<small>${esc(a.e.wd)} ${esc(a.e.dm)}</small></span><b>${g}</b></div>`).join("")}</div>` : ""}`;
}

/* ================= PayPal-Seite ================= */
function renderPay() {
  current = null;
  const d = $("detail");
  d.className = "view view-detail t-pay pay-page";
  d.style.cssText = themeStyle(THEMEN.pay);
  d.innerHTML = `
    <header class="d-head">
      <button class="back" id="backBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Zurück</button>
      <img class="logo" src="logo.png" alt="">
    </header>
    <div class="content">
      <h2 class="sec-title">Bezahlen<br><span>per PayPal</span></h2>
      <p class="pay-sub">Button tippen oder QR-Code scannen – beides führt direkt zum PayPal-Konto der ExMa Bar.</p>
      <div class="pay-qr"><img src="paypal-qr.png" alt="PayPal-QR-Code der ExMa Bar" width="480" height="480"></div>
      <a class="pay-btn" href="${esc(CLUB.paypal)}" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#003087" d="M7.5 21H4.3a.5.5 0 0 1-.5-.6L6.6 3.4A.8.8 0 0 1 7.4 2.7h6.1c3.3 0 5.3 1.7 4.8 4.9-.6 3.8-3.1 5.5-6.6 5.5H9.9a.8.8 0 0 0-.8.7z"/><path fill="#009cde" d="M19.3 7.9c-.7 3.9-3.3 5.7-6.9 5.7h-1.6a.9.9 0 0 0-.9.7L9 20.6a.5.5 0 0 0 .5.6h2.8a.8.8 0 0 0 .8-.6l.6-3.6a.8.8 0 0 1 .8-.7h.5c3 0 5.2-1.3 5.8-4.7.3-1.6.1-2.9-.5-3.7z"/></svg>
        Mit PayPal bezahlen
      </a>
      ${KARTE.fussnote ? `<p class="pay-note">${esc(KARTE.fussnote)}</p>` : ""}
      <p class="foot">${esc(CLUB.name)} · ${esc(CLUB.sub)}<br><a href="#impressum">Impressum</a> · <a href="#datenschutz">Datenschutz</a></p>
    </div>`;
  $("backBtn").addEventListener("click", closeDetail);
  d.onscroll = null;
  d.scrollTop = 0;
}

/* ================= Wischen: diese Woche → kommende Woche → Ranking → PayPal → … ================= */
function swipeRing() {
  const now = startIndex();
  return [EVENTS[now], EVENTS[now + 1]].filter(Boolean).map((e) => e.id).concat(["ranking", "wuensche", "paypal"]);
}
const activeView = () => (app.classList.contains("is-club") ? $("club") : $("detail"));
let pendingSwipe = null, swiping = false;
function updateSwipeHint() {
  const ring = swipeRing(), k = ring.indexOf(location.hash.slice(1));
  app.classList.toggle("in-ring", k >= 0);
  if (k >= 0) $("swDots").innerHTML = ring.map((_, j) => `<i class="${j === k ? "on" : ""}"></i>`).join("");
}
function swipeGo(dir, from = 0) {
  const ring = swipeRing(), k = ring.indexOf(location.hash.slice(1));
  if (k < 0 || swiping) return;
  swiping = true;
  const next = ring[(k + dir + ring.length) % ring.length];
  const el = activeView();
  const a = el.animate([{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${-dir * 45}%)`, opacity: 0 }], { duration: 170, easing: "ease-in", fill: "forwards" });
  a.onfinish = () => {
    pendingSwipe = { dir, out: el, anim: a };
    app.classList.add("swiping");
    navReplace = true;
    location.replace("#" + next);
  };
}
function afterRoute() {
  updateSwipeHint();
  if (!pendingSwipe) return;
  const { dir, out, anim } = pendingSwipe; pendingSwipe = null;
  out.style.transform = ""; out.style.transition = "";
  anim.cancel();
  const inc = activeView();
  inc.scrollTop = 0;
  const b = inc.animate([{ transform: `translateX(${dir * 45}%)`, opacity: 0 }, { transform: "translateX(0)", opacity: 1 }], { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" });
  b.onfinish = b.oncancel = () => { swiping = false; };
  requestAnimationFrame(() => requestAnimationFrame(() => app.classList.remove("swiping")));
}
$("swPrev").addEventListener("click", () => swipeGo(-1));
$("swNext").addEventListener("click", () => swipeGo(1));
document.addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("input, textarea, select")) return;
  if (e.key === "ArrowRight") swipeGo(1);
  else if (e.key === "ArrowLeft") swipeGo(-1);
});
{
  let sx = null, sy = null, st = 0, mode = null, el = null;
  const skip = (t) => t.closest("input, textarea, select, .jump, .swipe-hint");
  app.addEventListener("touchstart", (e) => {
    sx = null;
    if (e.touches.length !== 1 || swiping || !app.classList.contains("in-ring") || skip(e.target)) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); mode = null; el = activeView();
  }, { passive: true });
  app.addEventListener("touchmove", (e) => {
    if (sx === null) return;
    const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if (!mode && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) mode = Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
    if (mode === "x") { el.style.transition = "none"; el.style.transform = `translateX(${dx * 0.6}px)`; }
  }, { passive: true });
  const end = (e) => {
    if (sx === null) return;
    const dx = (e.changedTouches[0] ? e.changedTouches[0].clientX : sx) - sx;
    const fast = Math.abs(dx) / Math.max(1, Date.now() - st) > 0.45;
    const wasX = mode === "x"; sx = null; mode = null;
    if (!wasX) return;
    if (e.type === "touchend" && (Math.abs(dx) > 70 || (fast && Math.abs(dx) > 30))) { swipeGo(dx < 0 ? 1 : -1, dx * 0.6); return; }
    el.style.transition = "transform .25s ease"; el.style.transform = "";
    setTimeout(() => { el.style.transition = ""; }, 260);
  };
  app.addEventListener("touchend", end, { passive: true });
  app.addEventListener("touchcancel", end, { passive: true });
}

/* in der Detailansicht nach rechts wischen = zurück (nur Seiten außerhalb des Wisch-Rings, z. B. Impressum) */
let tx = null, ty = null;
$("detail").addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
$("detail").addEventListener("touchend", (e) => {
  if (tx === null) return;
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  tx = ty = null;
  if (dx > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && !app.classList.contains("in-ring")) closeDetail();
}, { passive: true });

/* Titel so groß wie möglich, aber immer vollständig sichtbar */
function fitTitle(el, max) {
  if (!el) return;
  el.style.fontSize = max + "px";
  const ps = getComputedStyle(el.parentElement);
  const avail = el.parentElement.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
  const widest = Math.max(...[...el.children].map((s) => Math.max(s.getBoundingClientRect().width, s.scrollWidth)));
  if (widest > avail) el.style.fontSize = Math.floor(max * avail / widest) + "px";
}
function fitAll() {
  const w = Math.min(app.clientWidth, 480);
  fitTitle($("dTitle"), Math.min(76, w * .2));
}

/* Live-Status jede halbe Minute auffrischen */
function refreshLive() {
  if (current) {
    const ds = $("dStatus"); if (ds) ds.innerHTML = chip(status(current));
    const hc = $("hhChip"); if (hc && current.happyHour) hc.innerHTML = chip(hhStatus(current));
  }
}

/* ================= Tresen-Ansicht (Laptop quer, ohne Bedienung) ================= */
const TR = { timer: 0, wake: null, evId: undefined };

/* Partytag: ab 6 Stunden vor Beginn bis Partyende dasselbe Motto. Sonst der nächste Abend, zuletzt der letzte. */
const trPick = () => {
  const now = new Date();
  return EVENTS.find((e) => now >= new Date(e.startDate.getTime() - 6 * 3600e3) && now <= e.endDate)
    || EVENTS.find((e) => e.startDate > now)
    || EVENTS[EVENTS.length - 1] || null;
};

function trHH(ev) {
  if (!ev || !ev.happyHour) return null;
  const day = isoDay(ev.startDate), off = ev.start.slice(-6);
  const from = new Date(`${day}T${ev.happyHour.von}:00${off}`);
  let to = new Date(`${day}T${ev.happyHour.bis}:00${off}`);
  if (to <= from) to = new Date(to.getTime() + 864e5);
  return { from, to };
}

/* kurze Preise: 2 € statt 2,00 € */
const trEuro = (n) => (n == null ? "Preis folgt" : (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",")) + " €");
const trKey = (n) => String(n).toLowerCase().replace(/^(jede[rs]?|alle)\s+/, "").replace(/n$/, "").trim();
const isVol = (m) => /\d\s*(c?l)\b/i.test(m || "");
/* Karte stark verkürzt: gleiche Preise einer Gruppe in einer Zeile */
function trRows() {
  const rows = [];
  KARTE.gruppen.forEach((g) => {
    const clusters = [];
    g.artikel.forEach((x) => { const c = clusters.find((k) => k.preis === x.preis); c ? c.items.push(x) : clusters.push({ preis: x.preis, items: [x] }); });
    clusters.forEach((c) => {
      let label;
      if (c.items.length === g.artikel.length && c.items.length > 1) {
        const alle = c.items.find((x) => /^alle\s+/i.test(x.name));
        label = alle ? "Jede " + alle.name.replace(/^alle\s+/i, "").replace(/n$/, "") : g.gruppe.replace(/\s*&\s*/g, " / ");
      } else label = c.items.map((x) => x.name).join(" & ");
      const vol = (c.items.find((x) => isVol(x.menge)) || {}).menge || "";
      rows.push({ label, vol, preis: c.preis, gruppe: g.gruppe, keys: c.items.map((x) => trKey(x.name)) });
    });
  });
  return rows;
}
const trOffer = (ev) => (ev && ev.happyHour && ev.happyHour.angebote && ev.happyHour.angebote[0]) || null;
function trNormalPrice(o) {
  if (!o) return null;
  const r = trRows().find((x) => x.keys.includes(trKey(o.name)) || trKey(x.label) === trKey(o.name));
  return r && r.preis !== o.preis ? r.preis : null;
}
function trMenu(ev, hhOn) {
  if (ev && ev.tanke) {
    const st = TANKE.stand(ev);
    $("trMenu").innerHTML = trRows().map((r) => { const np = TANKE.preis(r.gruppe, r.preis, st);
      return `<div class="tr-kr${np != null ? " hl" : ""}"><span>${esc(r.label)}${r.vol ? ` <small>${esc(r.vol)}</small>` : ""}</span><i></i>${np != null ? `<b class="hot"><s>${trEuro(r.preis)}</s> ${trEuro(np)}</b>` : `<b>${trEuro(r.preis)}</b>`}</div>`; }).join("");
    return;
  }
  const o = trOffer(ev);
  $("trMenu").innerHTML = trRows().map((r) => {
    const hit = hhOn && o && o.preis != null && (r.keys.includes(trKey(o.name)) || trKey(r.label) === trKey(o.name));
    const price = hit ? `<b class="hot"><s>${trEuro(r.preis)}</s> ${trEuro(o.preis)}</b>` : `<b>${trEuro(r.preis)}</b>`;
    return `<div class="tr-kr${hit ? " hl" : ""}"><span>${esc(r.label)}${r.vol ? ` <small>${esc(r.vol)}</small>` : ""}</span><i></i>${price}</div>`;
  }).join("");
}
function trSpec(el, sp) {
  if (!sp) { el.innerHTML = ""; return; }
  const d = DRINKS[sp.bild] || DRINKS.beach;
  el.style.setProperty("--c", d.glow);
  el.innerHTML = `<div class="tr-rays"></div><div class="tr-halo"></div><div class="tr-stag">★ Special</div>
    <div class="tr-glass">${drinkArt(sp.bild)}</div><div class="tr-nm">${esc(sp.name)}</div><div class="tr-pr">${trEuro(sp.preis)}</div>`;
  fitLine(el.querySelector(".tr-nm"), 30);
}
/* Specials: links und rechts; bei mehr als zwei wechseln sie alle 12 Sekunden paarweise */
function trSpecials(ev) {
  const list = (ev && ev.specials) || [];
  $("trMain").className = "tr-main n" + Math.min(2, list.length);
  const pairs = Math.max(1, Math.ceil(list.length / 2)), k = (TR.pair || 0) % pairs;
  trSpec($("trSpecL"), list[k * 2]); trSpec($("trSpecR"), list[k * 2 + 1] || (list.length > 2 ? list[0] : null));
}
function trRender(ev) {
  const t = $("tresen"), th = ev ? ev.th : THEMEN.xmas;
  t.className = ev ? "t-" + ev.thema : "";
  const v = th.verlauf || [th.a1, th.a3, th.a2], mid = v[Math.floor(v.length / 2)];
  t.style.cssText = themeStyle(th) + `;--tg:linear-gradient(120deg,${v.join(",")});--tgv:linear-gradient(180deg,${v.join(",")});--tgA:${v[0]};--tgM:${mid};--tgZ:${v[v.length - 1]};--tgbg:linear-gradient(120deg,${(v.length > 3 ? v.slice(1) : v).join(",")})`;
  const layers = (ev && SCENES[ev.thema] ? SCENES[ev.thema] : sceneXmas)();
  const trVB = (ev && SCENE_VB[ev.thema] && SCENE_VB[ev.thema].tr) || "0 0 400 760";
  $("trScene").innerHTML = layers.map((l, k) => `<svg viewBox="${trVB}" preserveAspectRatio="xMidYMid slice">${prefixIds(l, "tr" + k + "_")}</svg>`).join("");
  $("trTitle").textContent = ev ? ev.titel.join(" ") : CLUB.name;
  $("trScript").textContent = ev ? ev.untertitel : CLUB.sub;
  TR.pair = 0; trSpecials(ev);
  TR.tkKey = undefined; const tb = $("tkTrBox"); tb.dataset.was = ""; tb.className = "tk-tr-box"; tb.innerHTML = "";
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => document.querySelectorAll(".tr-nm").forEach((n) => fitLine(n, 30)));
  $("trPfand").textContent = [KARTE.fussnote, KARTE.jugendschutz].filter(Boolean).join(" · ");
  TR.state = null;
}
const trClockFmt = (d) => berlin({ hour: "2-digit", minute: "2-digit" }).format(d);
function trCountdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(x).padStart(2, "0");
}
/* Mitte: vor der Happy Hour Countdown, währenddessen Farbe + Restzeit, ab 1:15 „Letzte Runde“, sonst Uhr */
function trCenter(ev, now) {
  const hh = trHH(ev), o = trOffer(ev), statt = trNormalPrice(o);
  const [open, close] = ev ? barWindow(ev) : [null, null];
  const last = close && now >= new Date(close.getTime() - 15 * 6e4) && now <= close;
  /* Volltanken: Preistafel bzw. Tankrabatt in der Mitte (nur „Letzte Runde“ hat Vorrang) */
  const tk = ev && ev.tanke ? TANKE.stand(ev, now) : null;
  $("tresen").classList.toggle("tk-rabatt", !!tk && tk.hh && !last);
  if (tk && tk.live && !last) {
    const key = "tk" + TANKE.key(tk), tbox = $("trHH");
    if (key !== TR.state) {
      TR.state = key;
      tbox.className = "tr-hh tr-frame tk-tr " + (tk.hh ? "hh" : "board");
      tbox.innerHTML = trTankeBoard(ev, now, tk); trMenu(ev, false);
      if (TR.tkKey !== undefined && tk.key && tk.key !== TR.tkKey) trTankeAlarm(tk);
      TR.tkKey = tk.key;
    }
    if (tk.hh) { $("tkTrLeft").textContent = tkDauer(tk.rb - now).slice(2); $("tkTrBar").style.width = (100 * (now - tk.rv) / (tk.rb - tk.rv)).toFixed(1) + "%"; }
    return;
  }
  const state = last ? "last" : hh && now >= hh.from && now < hh.to ? "on" : hh && now < hh.from ? "soon" : "clock";
  const box = $("trHH");
  if (state !== TR.state) {
    TR.state = state;
    box.className = "tr-hh tr-frame " + state;
    /* mit Zusatz (z. B. „für 2 Bier“) steht der Preis in der kleinen Zeile, sonst direkt hinter dem Namen */
    const price = o && o.preis != null ? trEuro(o.preis) : "";
    const longName = !!o && o.name.length > 18;
    const offerTxt = o ? `${esc(o.name)}${price && !longName ? " " + price : ""}` : "";
    const offerSmall = [longName && price ? `${price}${o.zusatz ? " " + esc(o.zusatz) : ""}` : o && o.zusatz ? esc(o.zusatz) : "",
      statt != null ? `statt ${trEuro(statt)}` : ""].filter(Boolean).map((x) => x + " · ").join("");
    if (state === "soon") box.innerHTML = `<div class="tr-tag dim">${now < open ? "Heute Abend" : "Gleich geht's los"}</div>
        <div class="tr-small">Happy Hour in</div><div class="tr-cd" id="trCd"></div>
        <div class="tr-next"><span>ab ${esc(ev.happyHour.von)} Uhr</span>${offerTxt ? `<b>${offerTxt}</b>` : ""}<small>${offerSmall}bis ${esc(ev.happyHour.bis)} Uhr</small></div>`;
    else if (state === "on") box.innerHTML = `<div class="tr-stripes"></div><div class="tr-tag"><span class="tr-live"></span>Jetzt läuft</div>
        <div class="tr-big">Happy Hour</div>
        ${o ? `<div class="tr-deal"><span>${esc(o.name)}</span>${price ? `<b>${price}</b>` : ""}${o.zusatz || statt != null ? `<small>${o.zusatz ? esc(o.zusatz) : ""}${o.zusatz && statt != null ? " · " : ""}${statt != null ? `<s>statt ${trEuro(statt)}</s>` : ""}</small>` : ""}</div>` : ""}
        <div class="tr-bar"><i id="trBar"></i></div><div class="tr-left"><b id="trLeft"></b><span>bis ${esc(ev.happyHour.bis)} Uhr</span></div>`;
    else if (state === "last") box.innerHTML = `<div class="tr-stripes"></div><div class="tr-tag">Gleich ist Schluss</div>
        <div class="tr-big">Letzte Runde!</div><div class="tr-cd" id="trCd" style="font-size:150px;text-shadow:0 0 30px rgba(255,255,255,.6)"></div>
        <div class="tr-sub">Die Theke schließt um ${trClockFmt(close)} Uhr</div><div class="tr-sub2">Danke, dass ihr da wart!</div>`;
    else box.innerHTML = `<div class="tr-tag dim">${ev && now < open ? "Heute Abend" : "Schön, dass ihr da seid"}</div>
        <div class="tr-cd" id="trCd"></div>
        <div class="tr-sub">${ev && now < open ? `Theke öffnet um ${trClockFmt(open)} Uhr` : close && now <= close ? `Theke offen bis ${trClockFmt(close)} Uhr` : "Bis zum nächsten Clubabend!"}</div>`;
    trMenu(ev, state === "on");
    box.querySelectorAll(".tr-big").forEach((h) => fitLine(h, 40));
  }
  if (state === "soon") $("trCd").textContent = trCountdown(hh.from - now);
  else if (state === "on") {
    $("trBar").style.width = (100 * (hh.to - now) / (hh.to - hh.from)).toFixed(2) + "%";
    $("trLeft").textContent = `noch ${Math.ceil((hh.to - now) / 6e4)} Min.`;
  } else if (state === "last") $("trCd").textContent = trCountdown(close - now);
  else $("trCd").textContent = trClockFmt(now);
}
function trLive(st) {
  const total = st.heute.bier + st.heute.mische + st.heute.shot;
  $("trCount").textContent = total.toLocaleString("de-DE");
  const max = Math.max(1, ...MATRIKEL.map((m) => st.matrikel[m]));
  const order = [...MATRIKEL].sort((a, b) => st.matrikel[b] - st.matrikel[a]);
  $("trDuel").innerHTML = order.map((m, i) => `<div class="${i === 0 && st.matrikel[m] > 0 ? "lead" : ""}"><b>M${esc(m)}</b><span><i style="width:${(100 * st.matrikel[m] / max).toFixed(1)}%"></i></span><em>${st.matrikel[m]}</em></div>`).join("");
}
function trScale() { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $("trStage").style.setProperty("--trs", k); }
/* Markt-Tresen: Abend mit Weihnachtsmarkt (heute bzw. als Nächstes), Essen oben, Specials unten */
/* Preis im Markt-Stil: Zahl in Gloock, €-Zeichen kursiv */
/* Schneelandschaft im Stil der X-Mas-Szene: drei Hügelebenen und Birken (Breite 960, Höhe 150, gestreckt auf 1920×300) */
function trTick() {
  const now = new Date(), ev = trPick(), id = ev ? ev.id : null;
  if (id !== TR.evId) { TR.evId = id; trRender(ev); }
  $("trClock").textContent = trClockFmt(now);
  trCenter(ev, now);
  trTankeBox(ev, now);
  const list = (ev && ev.specials) || [];
  const sec = Math.floor(now.getTime() / 1000);
  if (list.length > 2 && sec % 12 === 0 && TR.lastSwap !== sec) { TR.lastSwap = sec; TR.pair = (TR.pair || 0) + 1; trSpecials(ev); }
}

async function trWake() {
  try { if (navigator.wakeLock && !$("tresen").hidden) TR.wake = await navigator.wakeLock.request("screen"); } catch {}
}

function openTresen() {
  TR.evId = undefined;
  $("tresen").hidden = false;
  trScale();
  if (TR.unsub) { TR.unsub(); TR.unsub = null; }
  TR.unsub = Live.subscribe(trLive); Live.setTresen(true);
  try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch {}
  trWake();
  trTick();
  clearInterval(TR.timer);
  TR.timer = setInterval(trTick, 1000);
}

function closeTresen() {
  clearInterval(TR.timer);
  if (TR.unsub) { TR.unsub(); TR.unsub = null; }
  Live.setTresen(false);
  try { TR.wake && TR.wake.release(); } catch {}
  TR.wake = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $("tresen").hidden = true;
}

/* PIN prüfen: gegen Firebase mit der angemeldeten Adresse (ohne die App an- oder abzumelden). Ohne Netz gilt der PIN dieser Sitzung. */
async function trCheckPin(pin) {
  const mail = teamMail();
  if (!mail) return trLokal(pin);
  try {
    const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + FIREBASE_CONFIG.apiKey, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: mail, password: TEAM_PW(pin), returnSecureToken: false })
    });
    if (r.ok) await trMerken(pin);
    return r.ok;
  } catch { return trLokal(pin); }
}

function trModal(open) {
  $("trModal").classList.toggle("on", open);
  $("trPin").value = ""; $("trErr").textContent = "";
  if (open) setTimeout(() => $("trPin").focus(), 50);
}
$("trOut").addEventListener("click", (e) => { e.preventDefault(); trModal(true); });
$("trCancel").addEventListener("click", () => trModal(false));
$("trForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pin = $("trPin").value.trim(); if (!pin) return;
  if (await trCheckPin(pin)) { trModal(false); closeTresen(); }
  else { $("trErr").textContent = "Falscher PIN"; $("trPin").value = ""; }
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("tresen").hidden) trWake(); });
document.addEventListener("contextmenu", (e) => { if (!$("tresen").hidden) e.preventDefault(); });
addEventListener("resize", () => { if (!$("tresen").hidden) trScale(); });
   /* Start */
goTo(index);
buildMenu();
initFirebase();
tabbarInit();
/* Während gescrollt wird: alle Kachel-Animationen anhalten und die Leiste nicht weichzeichnen.
   Animierte SVGs und Weichzeichnen müssen sonst bei jedem Scroll-Bild neu gemalt werden – das ruckelt auf Handys. */
(() => {
  let t = 0, on = false;
  const svgs = () => document.querySelectorAll(".view-detail svg.game-demo, .view-menu svg.game-demo");
  const stop = () => { on = false; app.classList.remove("is-scrolling"); svgs().forEach((sv) => { if (sv.pauseAnimations && !sv.closest(".anim-off")) sv.unpauseAnimations(); }); };
  const go = () => {
    if (!on) { on = true; app.classList.add("is-scrolling"); svgs().forEach((sv) => sv.pauseAnimations && sv.pauseAnimations()); }
    clearTimeout(t); t = setTimeout(stop, 220);
  };
  ["menu", "detail", "club"].forEach((id) => { const el = $(id); if (el) el.addEventListener("scroll", go, { passive: true }); });
})();
route();
Badges.init();
fitAll();
setInterval(refreshLive, 30000);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitAll(); fitMenu(); });
window.addEventListener("resize", () => { fitAll(); fitClubTitle(); fitMenu(); });
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !inFrame) {
  /* Neue Version: sobald der neue Service Worker übernimmt, einmal neu laden – aber nie mitten im Spiel oder beim Tippen */
  const hadCtrl = !!navigator.serviceWorker.controller, t0 = Date.now(); let pend = false;
  const busy = () => ["is-game", "is-bus", "is-zapf", "is-pol"].some((c) => app.classList.contains(c)) || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || "");
  const go = () => { if (pend && !busy()) { pend = false; location.reload(); } };
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadCtrl) return; pend = true; if (Date.now() - t0 < 15000) go(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (pend) go(); else if (navigator.serviceWorker.controller) navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}); });
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));
}

/* ================= Casino-Analyse =================
   casinoStat/<Tag>_<0–4> = nur Summen, keine Namen:
     g.<spiel> = { r: Runden, e: gesetzt, a: ausgezahlt, w: gewonnen, l: verloren, p: Einsatz zurück }
     d = Details (Blätter, Bomben, Fächer …) · m.<Matrikel> = { r, e, a } · h.<Stunde> = Runden · x = Rad, Power-ups, Pleiten · u = Spieler je Tag
   Gesammelt wird auf dem Handy und gebündelt geschickt. Team und Testphase zählen nicht mit. */
const CasinoStat = (() => {
  const K = "exmaCsStat", START = new Date("2027-01-04T20:00:00+01:00");
  const lesen = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const schreiben = (v) => { try { localStorage.setItem(K, JSON.stringify(v)); } catch {} };
  const zaehlt = () => !window.__zeitVorschau && !FB.off && new Date() >= START && !(FB.user && !FB.user.isAnonymous);
  const plus = (o, pfad, n) => { const k = pfad.split("."), ende = k.pop(); k.forEach((x) => { o = o[x] || (o[x] = {}); }); o[ende] = (o[ende] || 0) + n; };
  let timer = 0;
  function zaehle(liste) {
    if (!zaehlt()) return;
    const st = lesen(), t = Nutzung.tag(), p = (st.pend || (st.pend = {}))[t] || (st.pend[t] = {});
    if (st.tag !== t) { st.tag = t; plus(p, "u", 1); }
    liste.forEach(([pfad, n]) => plus(p, pfad, n === undefined ? 1 : n));
    schreiben(st);
    if (!timer) timer = setTimeout(senden, 180000);
  }
  /* eine Runde (bei Plinko: eine Serie mit n Kugeln) */
  function runde(spiel, einsatz, zurueck, details = [], n = 1) {
    Casino.kontobuch(spiel, einsatz, zurueck);
    const g = `g.${spiel}.`, m = (() => { try { return JSON.parse(localStorage.getItem("exmaCasino")).mat; } catch { return ""; } })() || store.get("exmaMatrikel") || "x", h = berlin({ hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).find((x) => x.type === "hour").value;
    zaehle([[g + "r", n], [g + "e", einsatz], [g + "a", zurueck], [g + (zurueck > einsatz ? "w" : zurueck < einsatz ? "l" : "p")],
      [`m.${m}.r`, n], [`m.${m}.e`, einsatz], [`m.${m}.a`, zurueck], [`h.${+h}`, n],
      [`d.${spiel}_einsatz_${einsatz < 100 ? "a" : einsatz < 500 ? "b" : einsatz < 2500 ? "c" : einsatz < 10000 ? "d" : "e"}`], ...details.map((x) => ["d." + x])]);
  }
  const extra = (k) => zaehle([[(k.startsWith("dc_") ? "d." : "x.") + k]]);
  let laeuft = false;
  async function senden() {
    clearTimeout(timer); timer = 0;
    if (laeuft || !Live.remote || !FB.user || !zaehlt()) return;
    const st = lesen(); if (!st.pend) return;
    laeuft = true;
    let shard = +store.get("exmaNutzShard"); if (!(shard >= 0 && shard <= 4)) shard = 0;
    const inc = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? FB.fv.increment(v) : inc(v)]));
    for (const t of Object.keys(st.pend)) {
      const p = st.pend[t]; delete st.pend[t]; schreiben(st);
      try { await FB.db.doc(`casinoStat/${t}_${shard}`).set(inc(p), { merge: true }); }
      catch (e) {
        console.warn("Casino-Analyse", e);
        /* für später aufheben – außer der Tag ist zu alt für die Regeln */
        if (t === Nutzung.tag()) { const s = lesen(), z = (s.pend || (s.pend = {}))[t] || (s.pend[t] = {}); (function dazu(a, b) { for (const [k, v] of Object.entries(b)) if (typeof v === "number") a[k] = (a[k] || 0) + v; else dazu(a[k] || (a[k] = {}), v); })(z, p); schreiben(s); }
      }
    }
    laeuft = false;
  }
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") senden(); });
  addEventListener("pagehide", senden);
  return { runde, extra, senden };
})();

/* ---------- Team: Casino-Analyse ansehen ---------- */
let csaSicht = "alle", csaDaten = null;
function renderCasinoStat() {
  if (!teamAuthed) { location.hash = "team"; return; }
  csaDaten = null;
  pageShell("nutz-team team-page", "Casino-Analyse", `<section class="cbox team nz">
    <div class="nz-tabs" role="group" aria-label="Zeitraum">${[["heute", "Heute"], ["alle", "Insgesamt"]].map(([k, t]) => `<button type="button" data-csa="${k}" class="${k === csaSicht ? "on" : ""}">${t}</button>`).join("")}</div>
    <div id="csaBox">${skelRows(3)}</div>
    <p class="nz-note">Spielzahlen sind reine Summen ohne Namen (Tag von 6 bis 6 Uhr), ab dem Start am 4.1. um 20 Uhr, ohne Team. Sie kommen mit ein paar Minuten Verzögerung an. Spieler, Matrikel und Studiengang stammen aus der Rangliste.</p></section>`);
  document.querySelectorAll("[data-csa]").forEach((b) => b.addEventListener("click", () => { csaSicht = b.dataset.csa; document.querySelectorAll("[data-csa]").forEach((x) => x.classList.toggle("on", x === b)); csaZeigen(); }));
  csaZeigen();
}
/* Passt der Chip-Stand zum Kontobuch? Warnt nur, wenn etwas zu viel ist (abgebrochene Runden kosten nur Chips). */
function csaPruef(p, k, i) {
  const z = (n) => Math.round(n).toLocaleString("de-DE"), warn = [];
  const spiele = Object.entries((k && k.g) || {}), NAME = { bj: "Blackjack", pk: "Poker", rl: "Roulette", kf: "Diamanten", dc: "Plinko" };
  if (!k) warn.push("kein Kontobuch");
  else {
    const soll = k.s + k.p - k.m, netto = spiele.reduce((a, [, g]) => a + g.a - g.e, 0), extras = k.p - k.m - netto;
    if (k.chips > soll) warn.push(`${z(k.chips - soll)} Chips mehr als erspielt`);
    if (p.chips !== k.chips && p.at && k.at && p.at.seconds > k.at.seconds + 60) warn.push("Rangliste weicht vom Kontobuch ab");
    if (k.s > 20000) warn.push("Start ungewöhnlich hoch: " + z(k.s));
    if (extras > 40000) warn.push(`${z(extras)} Chips ohne passendes Spiel`);
  }
  return `<details class="nz-note"><summary>${warn.length ? "⚠️" : "✅"} ${i + 1}. ${esc(p.name)} · <b>${z(p.chips)}</b></summary>
    ${warn.map((w) => `<div>⚠️ ${w}</div>`).join("")}
    ${k ? `<div>Start ${z(k.s)}</div>${spiele.map(([s, g]) => `<div>${NAME[s] || s}: ${z(g.r)} Runden, ${g.e ? Math.round(100 * g.a / g.e) : 0} % zurück, größter Gewinn ${z(g.max)}</div>`).join("")}` : ""}</details>`;
}
async function csaZeigen() {
  const box = $("csaBox"); if (!box) return;
  if (!csaDaten) {
    try {
      const [s, r] = await Promise.all([FB.db.collection("casinoStat").get(), FB.db.collection("casino").get()]);
      csaDaten = { tage: s.docs.map((d) => [d.id.slice(0, 10), d.data()]), spieler: r.docs.map((d) => ({ ...d.data(), id: d.id })) };
      const top = [...csaDaten.spieler].sort((a, b) => b.chips - a.chips).slice(0, 10);
      csaDaten.pruef = await Promise.all(top.map(async (p) => { const d = await FB.db.doc("casinoLog/" + p.id).get(); return [p, d.exists ? d.data() : null]; }));
    } catch (e) { box.innerHTML = `<p class="prost-small">Fehler (${esc(e.code || e.message)}). Sind die neuen Firestore-Regeln veröffentlicht?</p>`; return; }
  }
  const sum = {}, dazu = (a, b) => { for (const [k, v] of Object.entries(b)) if (typeof v === "number") a[k] = (a[k] || 0) + v; else dazu(a[k] || (a[k] = {}), v); };
  const proTag = {};
  csaDaten.tage.forEach(([t, v]) => { proTag[t] = (proTag[t] || 0) + Object.values(v.g || {}).reduce((a, g) => a + (g.r || 0), 0); if (csaSicht === "alle" || t === Nutzung.tag()) dazu(sum, v); });
  const zahl = (n) => Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " Mio." : Math.round(n || 0).toLocaleString("de-DE");
  const pct = (a, b) => (b ? (100 * a / b).toLocaleString("de-DE", { maximumFractionDigits: 1 }) : "0") + "&thinsp;%";
  const vz = (n) => (n > 0 ? "+" : n < 0 ? "−" : "±") + zahl(Math.abs(n));
  const kpi = (l) => `<div class="nz-kpi">${l.map(([v, t]) => `<div><b>${v}</b><small>${t}</small></div>`).join("")}</div>`;
  const balken = (titel, rechts, l) => { const max = Math.max(1, ...l.map((x) => x[1])); return l.length ? `<h4>${titel} <span>${rechts}</span></h4><div class="nz-pages">${l.map(([n, v, t]) => `<div>${esc(n)}<i style="--w:${Math.max(0, 100 * v / max).toFixed(0)}%"></i><b>${t === undefined ? zahl(v) : t}</b></div>`).join("")}</div>` : ""; };
  const NAME = { bj: "Blackjack", pk: "Bilderpoker", rl: "Roulette", kf: "Diamantenfeld", dc: "Plinko" }, ZIEL = { rl: "110 %", dc: "101 %" };
  const spiele = Object.entries(sum.g || {}).sort((a, b) => (b[1].r || 0) - (a[1].r || 0));
  const ges = spiele.reduce((a, [, g]) => ({ r: a.r + (g.r || 0), e: a.e + (g.e || 0), a: a.a + (g.a || 0) }), { r: 0, e: 0, a: 0 });
  const D = sum.d || {}, X = sum.x || {};
  const det = (pre, namen) => Object.entries(namen).filter(([k]) => D[pre + k]).map(([k, n]) => [n, D[pre + k]]);
  const EINSATZ = { a: "unter 100", b: "100–499", c: "500–2.499", d: "2.500–9.999", e: "ab 10.000" };
  const DETAIL = {
    bj: [["Besonderes", { blackjack: "Blackjack", doppeln: "Verdoppelt", teilen: "Geteilt" }]],
    pk: [["Blätter der Spieler", { paar: "Paar", zweipaare: "Zwei Paare", drilling: "Drilling", fullhouse: "Full House", vierling: "Vierling", fuenfling: "Fünfling", nichts: "Nichts" }]],
    rl: [["Gesetzte Felder", { z0: "0", zahl: "Einzelne Zahl", farbe: "Rot/Schwarz", rest: "Andere Felder" }], ["Gefallen", { n: "Null", r: "Rot", s: "Schwarz" }]],
    kf: [["Bomben gewählt", Object.fromEntries(Array.from({ length: 24 }, (_, i) => ["m" + (i + 1), `${i + 1} Bomben`]))], ["Ausgang", { cash: "Mitgenommen", bombe: "Bombe" }]],
    dc: [["Kugeln pro Fach", Object.fromEntries([16, 9, 2, 14, 12, 11, 10, 6].map((x) => ["x" + x, "×" + (x >= 10 && x !== 16 ? x / 10 : x === 6 ? 0.6 : x).toLocaleString("de-DE")]))]]
  };
  const spieler = csaDaten.spieler, chips = spieler.map((p) => p.chips || 0).sort((a, b) => a - b);
  const gruppe = (feld, leer, name) => {
    const g = {}; spieler.forEach((p) => { const k = (p[feld] || "").trim().toLowerCase() || leer; const x = g[k] || (g[k] = { n: 0, c: 0, max: 0, t: p[feld] || leer }); x.n++; x.c += p.chips || 0; x.max = Math.max(x.max, p.chips || 0); });
    const l = Object.entries(g).map(([k, x]) => ({ ...x, k, s: x.c / x.n })).sort((a, b) => b.s - a.s);
    return l.length ? `${balken(name + " – Schnitt pro Kopf", "Chips", l.slice(0, 8).map((x) => [`${name === "Matrikel" && x.t !== leer ? x.t + "er" : x.t} (${x.n})`, x.s]))}
      ${balken(name + " – Chips gesamt", "Chips", [...l].sort((a, b) => b.c - a.c).slice(0, 8).map((x) => [name === "Matrikel" && x.t !== leer ? x.t + "er" : x.t, x.c]))}` : "";
  };
  const stunden = Object.entries(sum.h || {}).map(([h, v]) => [(+h + 18) % 24, h, v]).sort((a, b) => a[0] - b[0]);
  const hmax = Math.max(1, ...stunden.map((x) => x[2]));
  const RADN = { 100: "100 Chips", 150: "150 Chips", 250: "250 Chips", 1000: "1.000 Chips", rettung: "Rettungsring", dop: "Doppelt", blind: "Blindgänger", tausch: "Extra-Tausch", wurf: "3 Balken", spion: "Spion" };
  box.innerHTML = `
    ${kpi([[zahl(spieler.length), "Spieler (gesamt)"], [zahl(sum.u || 0), csaSicht === "alle" ? "Spieltage aller Geräte" : "aktive Geräte"], [zahl(ges.r), "Runden"]])}
    ${kpi([[zahl(ges.e), "gesetzt"], [vz(ges.a - ges.e), "Spieler gesamt"], [pct(ges.a, ges.e), "Rückzahlquote"]])}
    ${balken("Beliebteste Spiele", "Runden", spiele.map(([k, g]) => [NAME[k] || k, g.r || 0]))}
    ${spiele.map(([k, g]) => `<h4>${NAME[k] || k} <span>${ZIEL[k] ? "Ziel " + ZIEL[k] : ""}</span></h4>
      ${kpi([[pct(g.a, g.e), "Rückzahlquote"], [vz((g.a || 0) - (g.e || 0)), "Chips der Spieler"], [zahl((g.e || 0) / (g.r || 1)), "Ø Einsatz"]])}
      ${kpi([[zahl(g.w), k === "dc" ? "Serien im Plus" : "gewonnen"], [zahl(g.l), k === "dc" ? "Serien im Minus" : "verloren"], [zahl(g.p), "Einsatz zurück"]])}
      ${(DETAIL[k] || []).map(([t, n]) => balken(t, "Anzahl", det(k + "_", n))).join("")}
      ${balken(k === "dc" ? "Einsatz je Serie" : "Einsatzhöhe", "Anzahl", det(k + "_einsatz_", EINSATZ))}`).join("") || `<p class="prost-small">Noch keine Runden.</p>`}
    ${balken("Glücksrad", "Gewinne", Object.entries(RADN).filter(([k]) => X["rad_" + k]).map(([k, n]) => [n, X["rad_" + k]]))}
    ${balken("Power-ups eingesetzt", "Anzahl", Object.entries(RADN).filter(([k]) => X["pw_" + k]).map(([k, n]) => [n, X["pw_" + k]]))}
    ${X.pleite ? kpi([[zahl(X.pleite), "mal pleite"]]) : ""}
    ${stunden.length ? `<h4>Runden pro Stunde</h4><div class="nz-hours">${stunden.map(([, h, v]) => `<div><b>${v > 999 ? (v / 1000).toFixed(1) + "k" : v}</b><span class="${v === hmax ? "pk" : ""}" style="height:${Math.max(3, Math.round(78 * v / hmax))}px"></span><small>${h}</small></div>`).join("")}</div>` : ""}
    ${balken("Runden pro Tag", "", Object.keys(proTag).sort().slice(-10).map((t) => [t.slice(8) + "." + t.slice(5, 7) + ".", proTag[t]]))}
    ${balken("Runden je Matrikel", "", Object.entries(sum.m || {}).map(([k, v]) => [k === "x" ? "ohne" : k === "andere" ? "andere" : k + "er", v.r || 0]))}
    ${balken("Rückzahlquote je Matrikel", "", Object.entries(sum.m || {}).map(([k, v]) => [k === "x" ? "ohne" : k === "andere" ? "andere" : k + "er", v.e ? v.a / v.e : 0, pct(v.a, v.e)]))}
    ${gruppe("mat", "ohne", "Matrikel")}
    ${gruppe("stg", "ohne", "Studiengang")}
    ${spieler.length ? kpi([[zahl(chips[Math.floor(chips.length / 2)]), "mittlerer Kontostand"], [zahl(chips[chips.length - 1]), "höchster"], [zahl(chips.filter((c) => !c).length), "bei 0"]]) : ""}
    <h4>Top 10 – Prüfung <span>Chips</span></h4>
    ${csaDaten.pruef.map(([p, k], i) => csaPruef(p, k, i)).join("") || `<p class="prost-small">Noch keine Spieler.</p>`}`;
}
