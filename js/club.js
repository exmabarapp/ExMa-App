/* Platzhalter beim Laden (graue Balken mit Schimmer) */
function skelRows(n = 3) { return `<div class="skel" aria-hidden="true">${"<span class=\"sk\"></span>".repeat(n)}</div><span class="sr-only">Lädt …</span>`; }
/* ================= Ausgewählter Abend =================
   Früher gab es hier ein Wisch-Karussell als Startansicht. Das ist raus: Start ist immer das Menü.
   index merkt sich nur noch, welcher Abend gerade gemeint ist (Farben, Rechtliches, Detailseite). */
let index = startIndex();
const minIndex = () => startIndex();
function applyTheme(ev) {
  const st = themeStyle(ev.th);
  $("stage").style.cssText = st;
  app.style.cssText = st;
  document.querySelector('meta[name="theme-color"]').setAttribute("content", ev.th.night);
}
function goTo(i) {
  index = Math.max(minIndex(), Math.min(EVENTS.length - 1, i));
  applyTheme(EVENTS[index]);
}
/* Vorbei = weg: Vergangene Abende leben nur noch als Polaroid auf der Fotowand weiter. */
function pruneSlides() { if (index < minIndex()) goTo(minIndex()); }
document.addEventListener("keydown", (e) => {
  if (app.classList.contains("is-club")) { if (e.key === "Escape") closeClub(); return; }
  if (app.classList.contains("is-detail")) { if (e.key === "Escape") closeDetail(); }
});

/* ================= Detailansicht ================= */
let current = null;
const moreHint = (txt) => `<p class="more">${esc(txt)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></p>`;
const noteHTML = (txt) => `<p class="note"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg>${esc(txt)}</p>`;

function hhStatus(ev, now = new Date()) {
  const day = isoDay(ev.startDate), off = ev.start.slice(-6);
  const from = new Date(`${day}T${ev.happyHour.von}:00${off}`);
  let to = new Date(`${day}T${ev.happyHour.bis}:00${off}`);
  if (to <= from) to = new Date(to.getTime() + 864e5);
  if (now >= to) return { text: "Vorbei", hot: false, muted: true };
  if (now >= from) return { text: `Läuft gerade · noch ${Math.ceil((to - now) / 6e4)} Min.`, hot: true };
  if (isoDay(now) === isoDay(from)) return { text: `Heute ab ${ev.happyHour.von} Uhr`, hot: true };
  return status(ev, now);
}

/* Markt, Specials, Happy Hour und Getränkekarte eines Abends (Detailseite und Drinks-Tab) */
/* ================= Volltanken: Preise fallen nach festem Fahrplan =================
   plan: ab dieser Uhrzeit gelten diese Preise (je Gruppe, nur nach unten, in 10-Cent-Schritten).
   rabatt: Happy Hour „Tankrabatt“ – in dieser Zeit kostet alles die Hälfte des Normalpreises.
   Artikel, die günstiger sind als der Normalpreis ihrer Gruppe (z. B. Wasser), bleiben gleich. Specials bleiben immer fest. */
const TANKE = {
  plan: [
    ["21:40", { bw: 1.8, ld: 3.5 }],
    ["23:30", { bw: 1.7, ld: 3.2, sh: 0.8, af: 1.5 }],
    ["0:00",  { bw: 1.5, ld: 3.0, sh: 0.6 }]
  ],
  rabatt: { von: "22:00", bis: "23:00" },
  leer: "0:00",
  basis: { bw: 2.0, ld: 4.0, sh: 1.0, af: 2.0 },
  gruppen: { "Bier & Wein": "bw", "Mische": "ld", "Shots": "sh", "Alkoholfrei": "af" },
  tafel: [["Bier · Radler · Wein", "0,5 l / 0,2 l", "bw"], ["Mische", "0,4 l", "ld"], ["Shots", "2 cl", "sh"], ["Softdrinks", "alkoholfrei", "af"]],
  /* „hh:mm“ am Abend von ev als Datum; Uhrzeiten vor 12 Uhr gehören zur Nacht danach */
  at(ev, hm) {
    const [h, m] = hm.split(":").map(Number);
    const d = new Date(`${isoDay(ev.startDate)}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00${ev.start.slice(-6)}`);
    return h < 12 ? new Date(d.getTime() + 864e5) : d;
  },
  stand(ev, now = new Date()) {
    const p = { ...this.basis }, seit = {}; let key = "";
    const live = now >= ev.startDate && now < ev.endDate;
    if (live) this.plan.forEach(([z, s]) => { if (now >= this.at(ev, z)) { key = z; Object.entries(s).forEach(([k, v]) => { p[k] = v; seit[k] = z; }); } });
    const rv = this.at(ev, this.rabatt.von), rb = this.at(ev, this.rabatt.bis);
    return { live, p, seit, key, hh: live && now >= rv && now < rb, rv, rb, leer: this.at(ev, this.leer) };
  },
  /* Preis eines Artikels gerade jetzt; null = Normalpreis */
  preis(gruppe, preis, st) {
    const k = this.gruppen[gruppe]; if (!k || !st.live) return null;
    if (st.hh) return Math.round(preis * 5) / 10;
    const minus = Math.round((this.basis[k] - st.p[k]) * 10);
    return minus > 0 && preis >= this.basis[k] ? Math.round(preis * 10 - minus) / 10 : null;
  },
  /* Preis einer Tafelzeile (Normalpreis der Gruppe) */
  zeile(k, st) { return st.hh ? Math.round(this.basis[k] * 5) / 10 : st.p[k]; },
  key: (st) => `${st.live ? 1 : 0}${st.hh ? "hh" : ""}${st.key}`
};
const tkFmt = (v) => v.toFixed(2).replace(".", ",");
const tkDauer = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
/* Preisfeld der Getränkekarte (App) */
function tankeEm(ev, gruppe, preis, st = TANKE.stand(ev)) {
  const np = TANKE.preis(gruppe, preis, st);
  return np != null ? `<s>${euro(preis)}</s><b class="half">${euro(np)}</b>` : euro(preis);
}
/* Live-Teil der Preistafel: Tafel, Tankrabatt oder Preisalarm, Leerfahrt */
function tankeLive(ev, now = new Date()) {
  const st = TANKE.stand(ev, now);
  const rows = TANKE.tafel.map(([n, sub, k]) => {
    const b = TANKE.basis[k], cur = TANKE.zeile(k, st);
    const note = st.hh ? `<em class="tk-stamp">Tankrabatt · −50&nbsp;%</em>`
      : cur < b ? `<em class="tk-stamp">Gesenkt · −${tkFmt(b - cur)} €</em>` : `<small>${st.live ? "noch Normalpreis" : "Normalpreis"}</small>`;
    return `<div class="tk-row"><span class="n">${n}<small>${sub}</small>${note}</span><span class="tk-sten${cur < TANKE.basis[k] ? " dn" : ""}">${tkFmt(cur)}</span></div>`;
  }).join("");
  const star = Array.from({ length: 32 }, (_, i) => { const r = i % 2 ? 40 : 50, a = i * Math.PI / 16 - Math.PI / 2; return `${i ? "L" : "M"}${(56 + r * Math.cos(a)).toFixed(1)} ${(56 + r * Math.sin(a)).toFixed(1)}`; }).join(" ") + " Z";
  const hh = st.hh ? `<div class="tk-hh">
        <div class="hz"></div>
        <div class="top"><span class="lbl"><span class="live-dot"></span>HAPPY HOUR</span><span class="cd">noch <b id="tkHhLeft">${tkDauer(st.rb - now).slice(2)}</b></span></div>
        <div class="mid">
          <div class="ttl"><span>Tank</span><span>rabatt</span><small>auf alles · ${esc(TANKE.rabatt.von)}–${esc(TANKE.rabatt.bis)} Uhr</small></div>
          <svg class="burst" viewBox="0 0 112 112" aria-hidden="true"><path d="${star}" fill="#FFD21F" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>
            <text x="56" y="62" text-anchor="middle" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="38" fill="#141414">−50</text><text x="56" y="80" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="12" fill="#141414">PROZENT</text></svg>
        </div>
        <div class="gauge"><span>${esc(TANKE.rabatt.von)}</span><i><b id="tkHhBar" style="width:${(100 * (now - st.rv) / (st.rb - st.rv)).toFixed(1)}%"></b></i><span>${esc(TANKE.rabatt.bis)}</span></div>
        <div class="chips">${[["Bier", "bw"], ["Mische", "ld"], ["Shots", "sh"]].map(([n, k]) => `<span><small>${n}</small><s>${tkFmt(TANKE.basis[k])}</s><b>${tkFmt(TANKE.zeile(k, st))}</b></span>`).join("")}</div>
      </div>` : "";
  const hit = TANKE.tafel.filter(([, , k]) => st.key && st.seit[k] === st.key);
  const alarm = !st.hh && hit.length ? `<div class="tk-alarm"><i>▼</i><span><b>Preisalarm ${esc(st.key)} Uhr!</b>${hit.map(([n, , k]) => `${n.split(" · ")[0]} jetzt ${tkFmt(st.p[k])} €`).join(" · ")}. ${now >= st.leer ? "Das sind die Endpreise, bis der Tank leer ist." : "Wann's weiter runtergeht, weiß nur die Tanke."}</span></div>` : "";
  const leer = st.live && now >= st.leer ? `<div class="tk-leer"><span><small>LEERFAHRT</small><b>läuft</b></span><span>Endpreise, bis nichts mehr da ist.</span></div>`
    : `<div class="tk-leer"><span><small>LEERFAHRT ${st.live ? "IN" : "AB"}</small><b id="tkLeerLeft">${st.live ? tkDauer(st.leer - now) : esc(TANKE.leer) + " Uhr"}</b></span><span>Ab ${esc(TANKE.leer)} Uhr muss der Tank leer: Endpreise, bis nichts mehr da ist.</span></div>`;
  return `<div class="lv-head"><span><span class="live-dot"></span>Aktuelle Spritpreise</span><span>${st.live ? "Live" : "ab " + esc(ev.time) + " Uhr"}</span></div>
      <div class="tk-board"><div class="tk-in">
        <div class="tk-logo">ExMa<small>TANKSTELLE · BAR</small></div>
        <div class="tk-sale">RÄUMUNGSVERKAUF · ALLES MUSS RAUS</div>
        ${rows}
      </div></div>
      ${hh}${alarm}${leer}`;
}
function tankeBlock(ev, nextLabel = () => "") {
  return `
    <section class="block tkv-tanke" id="s-tank" aria-labelledby="h-tank" data-ev="${esc(ev.id)}" data-tk="${TANKE.key(TANKE.stand(ev))}">
      <h3 class="sec-title" id="h-tank">Preistafel</h3>
      <div class="tk-live">${tankeLive(ev)}</div>
      <p class="tk-note">Die Tanke macht Winterpause, und bis dahin muss der Tank leer. Die Preise fallen den ganzen Abend in 10-Cent-Schritten, ohne Ansage und nur nach unten. Von ${esc(TANKE.rabatt.von)} bis ${esc(TANKE.rabatt.bis)} Uhr gibt's Tankrabatt: alles zum halben Preis. Am Tresen zahlst du glatte Beträge, kein Kleingeld nötig.</p>
      ${nextLabel("s-tank")}
    </section>`;
}
/* Preistafel und Karte in der App aktuell halten: Countdowns jede Sekunde, bei Preisänderung neu aufbauen */
setInterval(() => {
  const sec = document.getElementById("s-tank"); if (!sec || document.hidden) return;
  const ev = EVENTS.find((e) => e.id === sec.dataset.ev); if (!ev) return;
  const now = new Date(), st = TANKE.stand(ev, now), k = TANKE.key(st);
  if (k !== sec.dataset.tk) {
    sec.dataset.tk = k; sec.querySelector(".tk-live").innerHTML = tankeLive(ev, now);
    document.querySelectorAll("em[data-tkg]").forEach((el) => { el.innerHTML = tankeEm(ev, el.dataset.tkg, +el.dataset.tkp, st); });
    return;
  }
  const l = document.getElementById("tkLeerLeft"); if (l && st.live) l.textContent = tkDauer(st.leer - now);
  const h = document.getElementById("tkHhLeft"); if (h && st.hh) h.textContent = tkDauer(st.rb - now).slice(2);
  const b = document.getElementById("tkHhBar"); if (b && st.hh) b.style.width = (100 * (now - st.rv) / (st.rb - st.rv)).toFixed(1) + "%";
}, 1000);

/* ---------- Volltanken am Tresen-Bildschirm ---------- */
/* Mitte: Preistafel mit Stempel „Gesenkt“ oder (im Tankrabatt) die rote −50-%-Tafel */
function trTankeBoard(ev, now, st) {
  if (st.hh) {
    return `<div class="tk-tr-hz"></div><div class="tr-tag"><span class="tr-live"></span>Happy Hour</div>
      <div class="tk-tr-pct">−50<small>%</small></div>
      <div class="tk-tr-tape"><span>Tankrabatt auf alles</span></div>
      <div class="tk-tr-ex">${[["Bier", "bw"], ["Mische", "ld"], ["Shots", "sh"]].map(([n, k]) => `<span><small>${n}</small><s>${trEuro(TANKE.basis[k])}</s><b>${trEuro(TANKE.zeile(k, st))}</b></span>`).join("")}</div>
      <div class="tk-tr-bar"><i id="tkTrBar"></i></div><div class="tk-tr-left">bis ${esc(TANKE.rabatt.bis)} Uhr · noch <b id="tkTrLeft"></b></div>`;
  }
  return `<div class="tk-tr-board"><div class="tk-tr-logo">ExMa<small>Tankstelle · Preise live</small></div>
    ${TANKE.tafel.map(([n, , k]) => { const b = TANKE.basis[k], cur = st.p[k];
      return `<div class="tk-tr-row"><span>${n}${cur < b ? `<em class="tk-stamp">Gesenkt · −${tkFmt(b - cur)} €</em>` : `<small>Normalpreis</small>`}</span><b${cur < b ? ' class="dn"' : ""}>${tkFmt(cur)}</b></div>`; }).join("")}
    </div><div class="tk-tr-foot">Preise fallen ohne Ansage · nur nach unten</div>`;
}
/* Preisalarm: der ganze Bildschirm blinkt 6 Sekunden rot-gelb, unten steht, was jetzt billiger ist */
function trTankeAlarm(st) {
  const hit = TANKE.tafel.filter(([, , k]) => st.seit[k] === st.key);
  const el = $("tkTrAlarm") || (() => { const d = document.createElement("div"); d.id = "tkTrAlarm"; $("trStage").appendChild(d); return d; })();
  el.innerHTML = `<div class="tk-tr-al"><div class="hz"></div><span class="ic">▼</span><div><small>Preisalarm · ${esc(st.key)} Uhr</small><b>Preise gesenkt!</b>
    <em>${hit.map(([n, , k]) => `${n.split(" · ")[0]} jetzt <i>${tkFmt(st.p[k])} €</i>`).join("  ·  ")}</em></div></div>`;
  const t = $("tresen"); t.classList.remove("tk-flash"); void t.offsetWidth; t.classList.add("tk-flash");
  clearTimeout(TR.tkFlash); TR.tkFlash = setTimeout(() => t.classList.remove("tk-flash"), 12000);
}
/* Unten links bei Volltanken: Countdown zur Happy Hour (davor), danach die Zapfsäule mit Auto; sonst Getränkekarte */
const TK_KARTE = 20, TK_EXTRA = 12;   /* Sekunden Karte, Sekunden Countdown/Auto */
const TK_FOLGE = ["tanken", "brennt", "tanken", "rollt", "tanken", "polizei"];
function trTankeBox(ev, now) {
  const box = $("tkTrBox"); if (!box) return;
  const st = ev && ev.tanke ? TANKE.stand(ev, now) : null;
  const vorher = st && now < st.rv && st.rv - now < 12 * 3600e3, auto = st && st.live && now >= st.rv;
  /* durchgehend: vor dem Tankrabatt nur der Countdown, ab dann nur noch die Auto-Folgen (je 12 s) – die Karte steht ja in der Mitte */
  const s = Math.floor(now / 1000), runde = Math.floor(s / TK_EXTRA), an = vorher || auto;
  const was = !an ? "" : auto ? "auto" + runde : "cd";
  if (was !== box.dataset.was) {
    box.dataset.was = was;
    box.className = "tk-tr-box" + (an ? " an" : "");
    if (was === "cd") box.innerHTML = `<div class="tk-cd"><div class="tk-cd-h"><span class="tr-live"></span>Happy Hour in</div><b id="tkCd"></b>
      <div class="tk-cd-t">Tankrabatt <i>−50&nbsp;%</i> auf alles · ${esc(TANKE.rabatt.von)}–${esc(TANKE.rabatt.bis)} Uhr</div><div class="tk-cd-hz"></div></div>`;
    else if (an) box.innerHTML = tkAutoSzene(TK_FOLGE[runde % TK_FOLGE.length], st.hh ? "RABATT" : "BIER", st.hh ? "−50%" : tkFmt(st.p.bw));
    else box.innerHTML = "";
  }
  if (was === "cd") $("tkCd").textContent = tkDauer(st.rv - now);
}
/* Zapfsäule mit Auto: jede Folge dauert 12 Sekunden (CSS-Animationen, Klasse = Folge) */
function tkAuto(cls, farbe, polizei) {
  return `<g class="${cls}"><g class="tka-car">
    <path d="M6 66 C6 52 8 46 16 45 L28 44 L42 14 C44 10 48 9 56 9 L146 9 C154 9 158 11 164 15 L204 40 L254 45 C265 47 270 54 270 62 L270 72 C270 78 266 80 260 80 L12 80 C8 80 6 78 6 72 Z" fill="${farbe}"/>
    <path d="M6 66 L270 66 L270 72 C270 78 266 80 260 80 L12 80 C8 80 6 78 6 72 Z" fill="#000" opacity=".22"/>
    <path d="M48 17 C49 15 51 14 54 14 L98 14 L98 40 L36 40 Z" fill="#B9CCDB"/><path d="M106 14 L144 14 C150 14 154 16 158 19 L186 40 L106 40 Z" fill="#B9CCDB"/>
    <path d="M146 18 L132 36" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>
    <rect x="262" y="50" width="8" height="8" rx="2" fill="#FFE9A6"/><rect x="6" y="52" width="7" height="8" rx="2" fill="#E0262E"/>
    <rect x="112" y="46" width="16" height="3" rx="1.5" fill="#000" opacity=".35"/>
    ${polizei ? `<rect x="20" y="52" width="240" height="9" fill="#1F5BD6"/><text x="140" y="60" text-anchor="middle" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="10" letter-spacing="2" fill="#fff">POLIZEI</text>
      <rect x="84" y="2" width="30" height="8" rx="3" fill="#1F5BD6"/><rect class="tka-blau" x="85" y="1" width="13" height="9" rx="3" fill="#6FB6FF"/><rect class="tka-blau b2" x="100" y="1" width="13" height="9" rx="3" fill="#6FB6FF"/>` : `<rect x="38" y="48" width="10" height="7" rx="2" fill="#141414" opacity=".5"/>`}
  </g>
  <g class="tka-rad" transform="translate(62 80)"><g class="tka-dreh"><circle r="19" fill="#111"/><circle r="9" fill="#9AA0A8"/><path d="M0 -9 V9 M-9 0 H9" stroke="#555" stroke-width="2.5"/></g></g>
  <g class="tka-rad" transform="translate(214 80)"><g class="tka-dreh"><circle r="19" fill="#111"/><circle r="9" fill="#9AA0A8"/><path d="M0 -9 V9 M-9 0 H9" stroke="#555" stroke-width="2.5"/></g></g></g>`;
}
function tkAutoSzene(folge, schild, led) {
  const feuer = folge === "brennt" ? `<g transform="translate(56 34)"><g class="tka-feuer">
      <path class="f1" d="M0 30 C-22 18 -14 -6 -2 -26 C2 -8 14 -10 12 -30 C30 -10 28 18 0 30 Z" fill="#FF7A1A"/>
      <path class="f2" d="M0 30 C-12 22 -8 6 0 -6 C4 6 12 6 10 -8 C20 8 16 24 0 30 Z" fill="#FFD21F"/></g></g>
      <g class="tka-rauch"><circle cx="40" cy="-10" r="16"/><circle cx="66" cy="-30" r="22"/><circle cx="40" cy="-56" r="26"/></g>` : "";
  return `<svg class="tka tka-${folge}" viewBox="0 0 900 262" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="tkaBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18191D"/><stop offset="1" stop-color="#0E0F12"/></linearGradient>
      <linearGradient id="tkaKegel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1CC" stop-opacity=".22"/><stop offset="1" stop-color="#FFF1CC" stop-opacity="0"/></linearGradient>
      <pattern id="tkaHz" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="20" fill="#FFD21F"/><rect x="10" width="10" height="20" fill="#141414"/></pattern></defs>
    <rect width="900" height="262" fill="url(#tkaBg)"/>
    <rect y="0" width="900" height="22" fill="#232529"/><rect y="20" width="900" height="4" fill="#FFD21F"/>
    ${[120, 330, 540, 750].map((x) => `<path d="M${x - 24} 24 L${x + 24} 24 L${x + 90} 222 L${x - 90} 222 Z" fill="url(#tkaKegel)"/><rect x="${x - 24}" y="22" width="48" height="5" rx="2" fill="#FFF8E1"/>`).join("")}
    <rect y="222" width="900" height="40" fill="#1C1D21"/><path d="M0 244 H900" stroke="#FFD21F" stroke-width="3" stroke-dasharray="36 28" opacity=".55"/>
    <rect x="120" y="212" width="200" height="12" rx="3" fill="url(#tkaHz)"/>
    <g class="tka-saeule">
      <rect x="178" y="88" width="84" height="126" rx="8" fill="#FFD21F"/><rect x="178" y="88" width="84" height="22" rx="8" fill="#E0262E"/><rect x="178" y="100" width="84" height="10" fill="#E0262E"/>
      <text x="220" y="104" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="11" fill="#fff" letter-spacing="1.5">${schild}</text>
      <rect x="188" y="118" width="64" height="34" rx="4" fill="#141414"/>
      <text class="tka-led" x="220" y="143" text-anchor="middle" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="24" fill="#FF3B3B">${led}</text>
      <rect x="192" y="162" width="56" height="8" rx="3" fill="#141414" opacity=".25"/><rect x="192" y="176" width="56" height="8" rx="3" fill="#141414" opacity=".25"/>
      <rect class="tka-halter" x="258" y="128" width="12" height="30" rx="3" fill="#141414"/></g>
    <g transform="translate(318 0)"><g class="tka-mann">
        <rect x="-11" y="176" width="9" height="40" rx="4" fill="#2B2F36"/><rect x="3" y="176" width="9" height="40" rx="4" fill="#2B2F36"/>
        <rect x="-16" y="128" width="32" height="54" rx="12" fill="#E0262E"/><rect x="-16" y="150" width="32" height="6" fill="#FFD21F"/>
        <circle cy="112" r="14" fill="#E8B48A"/><path d="M-15 108 C-15 92 15 92 15 108 Z" fill="#FFD21F"/><rect x="0" y="104" width="22" height="5" rx="2.5" fill="#FFD21F"/>
        <path class="tka-arm" d="M8 138 L42 162" stroke="#E0262E" stroke-width="9" stroke-linecap="round"/>
        <g class="tka-ruf"><text x="18" y="88" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="40" fill="#FFD21F">!</text><text x="32" y="80" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="40" fill="#FFD21F">!</text></g>
      </g></g>
    <path class="tka-schlauch" d="M262 146 C300 214 340 206 372 172" fill="none" stroke="#141414" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(352 120)"><g class="tka-wagen">${tkAuto("tka-a", "#E0262E", false)}${feuer}
      <rect class="tka-pistole" x="14" y="48" width="24" height="10" rx="3" fill="#FFD21F" stroke="#141414" stroke-width="2"/></g></g>
    ${folge === "polizei" ? `<g transform="translate(352 120)"><g class="tka-cop">${tkAuto("tka-p", "#F4F6F8", true)}</g></g>` : ""}
    ${folge === "rollt" || folge === "polizei" ? `<rect class="tka-boden" x="352" y="208" width="24" height="10" rx="3" fill="#FFD21F" stroke="#141414" stroke-width="2"/>` : ""}
    <g class="tka-puff"><circle cx="350" cy="190" r="8"/><circle cx="336" cy="184" r="11"/><circle cx="318" cy="178" r="14"/></g>
  </svg>`;
}

function drinkBlocks(ev, nextLabel = () => "") {
  const tanke = ev.tanke ? tankeBlock(ev, nextLabel) : "";
;
  const specials = ev.specials && ev.specials.length ? `
    <section class="block" id="s-specials" aria-labelledby="h-specials">
      <h3 class="sec-title" id="h-specials">Specials des Abends</h3>
      <div class="drinks">${ev.specials.map((d) => `
        <article class="drink" style="--c:${(DRINKS[d.bild] || DRINKS.beach).glow}">
          <div class="drink-pic">${drinkArt(d.bild)}</div>
          <div class="drink-body"><h3>${esc(d.name)}</h3>${d.info ? `<p>${esc(d.info)}</p>` : ""}<span class="price">${euro(d.preis)}</span></div>
        </article>`).join("")}</div>
      ${nextLabel("s-specials")}
    </section>` : "";

  const hh = ev.happyHour ? `
    <section class="block" id="s-happy" aria-labelledby="h-happy">
      <h3 class="sec-title" id="h-happy">Happy Hour</h3>
      ${ev.happyHour.platzhalter ? noteHTML("Beispielinhalte: Die Happy Hour für diesen Abend folgt noch.") : ""}
      <div class="hh-card">
      <div class="hh">
        <div>
          <div class="label">${esc(ev.wdLong)}, ${esc(ev.dm)}</div>
          <div class="time">${esc(ev.happyHour.von)}–${esc(ev.happyHour.bis)}<small>Uhr</small></div>
        </div>
        <span id="hhChip">${chip(hhStatus(ev))}</span>
      </div>
      <ul class="offers">${ev.happyHour.angebote.map((a) => `
        <li${a.animation ? ' class="offer-anim"' : ""}>${a.animation === "bier" ? beerAnim() : ""}<div><b>${esc(a.name)}</b><span>${esc(a.info || "")}</span></div>
        <div class="p">${a.preis != null ? `<strong>${euro(a.preis)}</strong>${a.statt ? `<s>statt ${euro(a.statt)}</s>` : ""}${a.zusatz ? `<small>${esc(a.zusatz)}</small>` : ""}` : `<strong>${esc(a.text || "")}</strong>`}</div></li>`).join("")}</ul>
      </div>
      ${nextLabel("s-happy")}
    </section>` : "";

  const karte = `
    <section class="block" id="s-karte" aria-labelledby="h-karte">
      <h3 class="sec-title" id="h-karte">Getränkekarte</h3>
      ${KARTE.platzhalter ? noteHTML("Beispielpreise: Die echte Getränkekarte folgt noch.") : ""}
      ${KARTE.gruppen.map((g) => `<div class="menu-group"><h4>${esc(g.gruppe)}</h4>
        ${g.hinweis ? `<p class="menu-hint">${esc(g.hinweis)}</p>` : ""}
        ${g.artikel.map((a) => `<div class="row"><b>${esc(a.name)}${a.menge ? `<small>${esc(a.menge)}</small>` : ""}</b><i></i>${ev.tanke ? `<em data-tkg="${esc(g.gruppe)}" data-tkp="${a.preis}">${tankeEm(ev, g.gruppe, a.preis)}</em>` : `<em>${euro(a.preis)}</em>`}</div>`).join("")}</div>`).join("")}
      ${KARTE.fussnote ? `<p class="menu-foot">${esc(KARTE.fussnote)}</p>` : ""}
      ${KARTE.jugendschutz ? `<p class="menu-legal">${esc(KARTE.jugendschutz)}</p>` : ""}
    </section>`;

  return `${tanke}${specials}${hh}${karte}`;
}
function renderDetail(ev) {
  current = ev;
  const past = isPast(ev);
  const sections = [];
  if (ev.tanke) sections.push(["s-tank", "Preistafel"]);
  if (ev.specials && ev.specials.length) sections.push(["s-specials", "Specials"]);
  if (ev.happyHour) sections.push(["s-happy", "Happy Hour"]);
  sections.push(["s-karte", "Getränkekarte"]);
  const nextLabel = (id) => { const k = sections.findIndex((s) => s[0] === id); return sections[k + 1] ? moreHint("Weiter zu " + sections[k + 1][1]) : ""; };

  const facts = [
    ["Tag", `${ev.wd} ${ev.dm}`],
    ["Beginn", `${ev.time} Uhr`],
    ["Ort", ev.ort]
  ].map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("");

  const reg = ev.anmeldung && !past ? `
    <div class="reg">
      <div class="reg-head"><b>${esc(ev.art || "Anmeldung")}</b><span>Start ${esc(ev.time)} Uhr</span></div>
      <a class="reg-btn" href="${esc(ev.anmeldung.link)}" target="_blank" rel="noopener">${esc(ev.anmeldung.text)} ${ICON_EXT}</a>
      <small>Die Anmeldung läuft über Google Formulare.</small>
    </div>` : "";
  const pastBox = past ? `
    <div class="past-box">
      <p><b>Dieser Abend ist vorbei.</b> Danke, dass ihr da wart!</p>
      ${ev.fotos ? (Fotos.enabled(ev) ? `<a class="fg-strip" href="#fotos-${ev.id}" data-fgstrip="${ev.id}" aria-label="Fotos vom Abend ansehen"><span class="fg-strip-pics"></span><span class="fg-strip-txt">${ICON_CAM}Fotos vom Abend ${ICON_ARROW}</span></a>`
        : `<a class="reg-btn" href="${esc(ev.fotos)}" target="_blank" rel="noopener">Fotos ansehen ${ICON_EXT}</a>`) : `<p>Die Fotos folgen bald.</p>`}
    </div>` : "";
  const items = [...(ev.ablauf || [])];
  if (ev.musik) items.push({ zeit: ev.musik.zeit.replace(" Uhr", ""), was: ev.musik.text });
  const timeline = items.length ? `<ul class="timeline">${items.map((a) => a.abgesagt ? `<li class="abg"><time>${esc(a.zeit)}</time><span><s>${esc(a.was)}</s> <em>abgesagt</em></span></li>` : `<li><time>${esc(a.zeit)}</time><span>${esc(a.was)}</span></li>`).join("")}</ul>` : "";

  const blocks = drinkBlocks(ev, nextLabel);

  const d = $("detail");
  d.className = `view view-detail t-${ev.thema}`;
  d.style.cssText = themeStyle(ev.th);
  d.innerHTML = `
    <header class="d-head">
      <button class="back" id="backBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Zurück</button>
      <img class="logo" src="logo.png" alt="">
    </header>
    <div class="d-hero">
      <div class="chips"><span class="chip">${esc(ev.wd)} · ${esc(ev.dm)} · ${esc(ev.time)} Uhr</span><span id="dStatus">${chip(status(ev))}</span>${ev.art ? `<span class="chip">${esc(ev.art)}</span>` : ""}</div>
      <h2 class="title" id="dTitle">${titleHTML(ev)}</h2>
      <p class="script">${subHTML(ev)}</p>
      ${ev.absage && !isPast(ev) ? `<div class="absage" role="note"><span class="ab-x" aria-hidden="true">✕</span><span><b>Abgesagt: ${esc(ev.absage.was)}</b>${esc(ev.absage.text)}</span></div>` : ""}
      ${reg}${pastBox}
      ${ev.turnier ? `<a class="tn-link" href="#turnier"><span>🏆</span><span><b>Beerpong-Turnier</b><small>Gruppen, Spielplan &amp; Turnierbaum – live</small></span><i>${ICON_ARROW}</i></a>` : ""}
      ${ev.spiel === "beerpong" ? `<a class="game-card" href="#beerpong">${gameDemo()}<span class="mini-tag">Minispiel</span><span class="gc-text"><b>Beerpong</b><small>Schon mal fürs Turnier üben</small></span><i>${ICON_ARROW}</i></a>` : ""}
      <dl class="facts">${facts}</dl>
      ${timeline}
      ${past ? "" : `<div class="cal-row">
        <button class="cal" id="calBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>In Kalender</button>
        <button class="cal share wa" id="shareBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9.2 9.6c.2 2.2 2.1 4.6 4.6 5.2.6.1 1.3-.4 1.5-1l-1.6-.9-.8.6c-.9-.4-1.8-1.3-2.1-2.1l.6-.8-.8-1.7c-.7.1-1.3.7-1.4 1.3z" fill="currentColor" stroke="none"/></svg><span><span class="wa-per">Per </span>WhatsApp teilen</span></button>
      </div>
      <p class="cal-hint" id="calHint" hidden></p>`}
      ${ev.mitbringen ? `<div class="bring"><b>Bitte mitbringen</b>${esc(ev.mitbringen)}</div>` : ""}
    </div>
    <nav class="jump" id="jump" aria-label="Zu Abschnitt springen">
      ${sections.map(([id, label], k) => `<button type="button" data-target="${id}" aria-current="${k === 0}">${label}</button>`).join("")}
    </nav>
    <div class="content">
      ${blocks}
      <a class="club-card" href="#ranking">
        <span class="club-card-live"><span class="live-dot"></span>Live</span>
        <b>Sauf-Ranking &amp; Wünsche</b>
        <span>Counter, Matrikel-Duell &amp; eure Wünsche</span>
        <i>${ICON_ARROW}</i>
      </a>
      <a class="aw-card" href="#awareness">
        <span class="aw-card-ico" aria-hidden="true">${ICON_AW}</span>
        <span><b>Awareness</b><small>Du fühlst dich unwohl? Sprich uns an – hier steht, wie.</small></span>
        <i>${ICON_ARROW}</i>
      </a>
      <section class="card" aria-label="Bezahlen">
        <h3>Bezahlen per PayPal</h3>
        <p>Der Button öffnet direkt das PayPal-Konto der ExMa Bar.</p>
        <a class="pay-btn" href="${esc(CLUB.paypal)}" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#003087" d="M7.5 21H4.3a.5.5 0 0 1-.5-.6L6.6 3.4A.8.8 0 0 1 7.4 2.7h6.1c3.3 0 5.3 1.7 4.8 4.9-.6 3.8-3.1 5.5-6.6 5.5H9.9a.8.8 0 0 0-.8.7z"/><path fill="#009cde" d="M19.3 7.9c-.7 3.9-3.3 5.7-6.9 5.7h-1.6a.9.9 0 0 0-.9.7L9 20.6a.5.5 0 0 0 .5.6h2.8a.8.8 0 0 0 .8-.6l.6-3.6a.8.8 0 0 1 .8-.7h.5c3 0 5.2-1.3 5.8-4.7.3-1.6.1-2.9-.5-3.7z"/></svg>
          Mit PayPal bezahlen
        </a>
      </section>
      <section class="card" aria-label="Kontakt">
        <h3>Kontakt</h3>
        <div class="c-row">${ICON_IG}<a href="${esc(CLUB.instagram)}" target="_blank" rel="noopener">${esc(CLUB.handle)}</a></div>
        <div class="c-row">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>
          <a href="mailto:${esc(CLUB.email)}">${esc(CLUB.email)}</a>
          <button class="copy" id="copyMail" type="button">Kopieren</button>
        </div>
      </section>
      <p class="foot">${esc(CLUB.name)} · ${esc(CLUB.sub)}<br><a href="#impressum">Impressum</a> · <a href="#datenschutz">Datenschutz</a></p>
    </div>`;

  $("backBtn").addEventListener("click", closeDetail);
  if ($("calBtn")) {
    $("calBtn").addEventListener("click", () => addToCalendar(ev));
    $("shareBtn").addEventListener("click", () => shareWhatsApp(ev));
  }
  $("copyMail").addEventListener("click", async () => {
    const b = $("copyMail");
    try { await navigator.clipboard.writeText(CLUB.email); b.textContent = "Kopiert"; } catch { b.textContent = "Bitte markieren"; }
    setTimeout(() => (b.textContent = "Kopieren"), 1800);
  });
  setupJump();
  setupInstall();
  d.scrollTop = 0;
  fitTitle($("dTitle"), Math.min(76, Math.min(app.clientWidth, 480) * .2));
  tnHideIfEnded($("detail"));
}

/* Sprungleiste */
let spyIdx = -1;
function setupJump() {
  const d = $("detail"), jump = $("jump");
  const btns = [...jump.querySelectorAll("button")];
  const secs = btns.map((b) => $(b.dataset.target));
  btns.forEach((b, i) => b.addEventListener("click", () =>
    d.scrollTo({ top: secs[i].offsetTop - jump.offsetHeight - 6, behavior: reduceMotion ? "auto" : "smooth" })));
  spyIdx = -1;
  d.onscroll = () => {
    const y = d.scrollTop + jump.offsetHeight + 60;
    let idx = 0;
    secs.forEach((s, i) => { if (s.offsetTop <= y) idx = i; });
    if (d.scrollTop + d.clientHeight >= d.scrollHeight - 4) idx = secs.length - 1;
    if (idx === spyIdx) return;
    spyIdx = idx;
    btns.forEach((b, i) => b.setAttribute("aria-current", i === idx ? "true" : "false"));
    jump.scrollTo({ left: Math.max(0, btns[idx].offsetLeft - 20), behavior: "smooth" });
  };
}

/* App-Installation */
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
if (/iP(hone|ad|od)/.test(navigator.userAgent) && !standalone) document.documentElement.classList.add("ios-web");
const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredPrompt = e; setupInstall(); });
window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  try { localStorage.setItem("exmaInstalled", "1"); } catch {}
  const el = $("install"); if (el) el.hidden = true;
  hideInstallTip();
});

/* Fenster „App installieren“ beim Öffnen: einmal pro Besuch, außer die App ist schon installiert.
   Mit Chrome/Android installiert der Knopf direkt (Browser-Dialog), auf dem iPhone geht es nur über „Teilen“ – dort zeigt das Fenster die Schritte.
   „Später“: 3× ganz normal, danach nur noch alle 7 Tage. */
function alreadyInstalled() {
  if (standalone) { try { localStorage.setItem("exmaInstalled", "1"); } catch {} return true; }
  try { return localStorage.getItem("exmaInstalled") === "1"; } catch { return false; }
}
const IC_TEILEN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`;
const IC_PLUS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;
const IC_MENU = `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`;
const inAppBrowser = /Instagram|FBAN|FBAV|Snapchat|TikTok|LinkedInApp|WhatsApp/i.test(navigator.userAgent);
function tipText() {
  if (deferredPrompt) return "";
  const schritt = (ic, t) => `<li><i>${ic}</i><span>${t}</span></li>`;
  if (isIOS) return `${inAppBrowser || !/Safari/i.test(navigator.userAgent) || /CriOS|FxiOS/i.test(navigator.userAgent) ? `<p class="inst-hint">Öffne den Link zuerst in <b>Safari</b> – nur dort geht das auf dem iPhone.</p>` : ""}
    <ol class="inst-steps">${schritt(IC_TEILEN, "Unten auf <b>Teilen</b> tippen")}${schritt(IC_PLUS, "<b>Zum Home-Bildschirm</b> wählen")}${schritt("✓", "Oben rechts <b>Hinzufügen</b> – fertig")}</ol>`;
  return `${inAppBrowser ? `<p class="inst-hint">Öffne den Link zuerst in deinem normalen Browser (Chrome).</p>` : ""}
    <ol class="inst-steps">${schritt(IC_MENU, "Oben rechts das Browsermenü <b>⋮</b> öffnen")}${schritt(IC_PLUS, "<b>App installieren</b> oder <b>Zum Startbildschirm</b> wählen")}${schritt("✓", "Bestätigen – fertig")}</ol>`;
}
let tipShownOnce = false;
function instDarf() {
  const n = +(store.get("exmaInstNein") || 0), zuletzt = +(store.get("exmaInstZuletzt") || 0);
  return n < 3 || Date.now() - zuletzt > 7 * 864e5;
}
function instFuellen() {
  $("installTipText").innerHTML = tipText();
  $("installTipBtn").hidden = !deferredPrompt;
  $("installTipLater").textContent = deferredPrompt ? "Später" : "Alles klar";
}
function showInstallTip(force) {
  if (alreadyInstalled() || inFrame) return;
  if (!force && (tipShownOnce || !app.classList.contains("is-menu") || !instDarf())) return;
  tipShownOnce = true;
  const tip = $("installTip");
  instFuellen();
  tip.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => tip.classList.add("show")));
}
function hideInstallTip(spaeter) {
  const tip = $("installTip");
  if (!tip || tip.hidden) return;
  if (spaeter) { store.set("exmaInstNein", String(+(store.get("exmaInstNein") || 0) + 1)); store.set("exmaInstZuletzt", String(Date.now())); }
  tip.classList.remove("show");
  setTimeout(() => { tip.hidden = true; }, 350);
}
$("installTipClose").addEventListener("click", () => hideInstallTip(true));
$("installTipLater").addEventListener("click", () => hideInstallTip(true));
$("installTip").addEventListener("click", (e) => { if (e.target === $("installTip")) hideInstallTip(true); });
$("installTipBtn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const r = await deferredPrompt.userChoice.catch(() => null);
  deferredPrompt = null;
  hideInstallTip(!(r && r.outcome === "accepted"));
});
window.addEventListener("beforeinstallprompt", () => { if (!$("installTip").hidden) instFuellen(); });
setTimeout(() => showInstallTip(), 20000);
/* Benachrichtigungen: einmal von selbst fragen (das Handy verlangt trotzdem ein Antippen + Bestätigen).
   „Später“ = in 5 Tagen wieder, nach 3× „Später“ nicht mehr. Auf dem iPhone erst, wenn die App installiert ist. */
function showPushTip() {
  if (inFrame || Push.stand() !== "aus" || !app.classList.contains("is-menu")) return;
  const tip = $("installTip"); if (tip && !tip.hidden) { setTimeout(showPushTip, 4000); return; }
  const n = +(store.get("exmaPushNein") || 0), bis = +(store.get("exmaPushBis") || 0);
  if (n >= 3 || Date.now() < bis) return;
  const p = $("pushTip"); p.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add("show")));
}
function hidePushTip(spaeter) {
  const p = $("pushTip"); if (p.hidden) return;
  if (spaeter) { store.set("exmaPushNein", String(+(store.get("exmaPushNein") || 0) + 1)); store.set("exmaPushBis", String(Date.now() + 5 * 864e5)); }
  p.classList.remove("show"); setTimeout(() => { p.hidden = true; }, 500);
}
$("pushTipNo").addEventListener("click", () => hidePushTip(true));
$("pushTipClose").addEventListener("click", () => hidePushTip(true));
$("pushTipYes").addEventListener("click", async () => {
  const b = $("pushTipYes"); b.disabled = true; b.textContent = "Einen Moment …";
  let ok = false;
  try { ok = await Push.an(true); } catch (e) { console.warn("Push", e); }
  hidePushTip(!ok && Notification.permission !== "denied");
  if (ok) toastPush("Benachrichtigungen sind an 🔔");
});
function toastPush(t) { const d = document.createElement("div"); d.className = "push-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
setTimeout(showPushTip, alreadyInstalled() ? 3500 : 45000);
$("appPill").hidden = alreadyInstalled();
$("appPill").addEventListener("click", () => showInstallTip(true));
function setupInstall() {
  const el = $("install"); if (!el) return;
  if (standalone || inFrame || !location.protocol.startsWith("http")) { el.hidden = true; return; }
  el.hidden = false;
  $("installText").textContent = deferredPrompt
    ? "Mit einem Tipp aufs Handy holen, dann liegt sie bei deinen Apps."
    : isIOS ? "In Safari unten auf „Teilen“ tippen, dann „Zum Home-Bildschirm“ wählen."
            : "Im Browsermenü (⋮) „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.";
  const btn = $("installBtn");
  btn.hidden = !deferredPrompt;
  btn.onclick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice.catch(() => null);
    deferredPrompt = null; btn.hidden = true;
  };
}

/* ================= Club live ================= */
const MATRIKEL = ["24", "25", "26"];
const COUNTER = [
  { id: "bier",   name: "Bier",   icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M30 14h3a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-3" fill="none" stroke="#fff" stroke-width="2.5"/><rect x="8" y="10" width="22" height="26" rx="4" fill="#f5a311"/><path d="M7 12q3-6 8-3 3-4 8-1 4-3 7 2 1 3-2 4H9q-3-1-2-2z" fill="#fff"/><rect x="11" y="16" width="3" height="16" rx="1.5" fill="#fff" opacity=".5"/></svg>` },
  { id: "mische", name: "Mischen", icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27 2l-6 30" stroke="#ff3b3b" stroke-width="2.5" stroke-linecap="round"/><rect x="10" y="10" width="20" height="28" rx="3" fill="none" stroke="#fff" stroke-width="2"/><rect x="12" y="17" width="16" height="19" rx="2" fill="#4a2410"/><rect x="14" y="19" width="6" height="6" rx="1.5" fill="#fff" opacity=".5"/><rect x="20" y="25" width="6" height="6" rx="1.5" fill="#fff" opacity=".4"/></svg>` },
  { id: "shot",   name: "Shots",  icon: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 12h18l-3 24H14z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M12.5 19h15l-2 15h-11z" fill="#7dffb0" opacity=".85"/><path d="M33 6l1 2.5 2.5 1-2.5 1L33 13l-1-2.5-2.5-1 2.5-1z" fill="#ffcf4a"/></svg>` }
];
const CROWN_BIG = `<svg class="crown-big" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#ffcf4a"/><path d="M5 19h14v2H5z" fill="#d9a520"/><circle cx="3" cy="7.5" r="1.6" fill="#ffcf4a"/><circle cx="12" cy="4.5" r="1.6" fill="#ffcf4a"/><circle cx="21" cy="7.5" r="1.6" fill="#ffcf4a"/></svg>`;
const CROWN = `<svg class="crown" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>`;

/* Datenquelle: in dieser Vorschau Beispielzahlen auf dem Gerät. Später: Firebase (für alle live). */
/* =====================================================================
   FIREBASE – gemeinsame Daten für alle (Ranking, Top 10, Wünsche, Team-Login)
   ===================================================================== */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyArfd3Go8KcwCD9yJ1skdOJZCjIhWBoKi0",
  authDomain: "exma-bar-app.firebaseapp.com",
  projectId: "exma-bar-app",
  storageBucket: "exma-bar-app.firebasestorage.app",
  messagingSenderId: "103124884760",
  appId: "1:103124884760:web:e610d220d735113f7d526d"
};
const FB_VERSION = "10.12.2";
/* Benachrichtigungen (Firebase Cloud Messaging): öffentlicher Web-Push-Schlüssel aus
   Firebase-Konsole › Projekteinstellungen › Cloud Messaging › Web-Push-Zertifikate. Nicht geheim.
   Gesendet wird in der Firebase-Konsole unter „Messaging“ (Anleitung in LIESMICH). */
const PUSH_VAPID = "BHtgzSKFHUOgk6Nanxz-WHStS9S-LnPjCqCf-v5oV-FbzikyMWZoSxtXW8h6CIpqq4Krhfcmm1AY6pcMCmbymQU";
/* Fotogalerie: API-Schlüssel für Google Drive (liest nur öffentlich freigegebene Ordner).
   Leer = die App verlinkt den Drive-Ordner nur. Einrichtung siehe LIESMICH. */
const DRIVE_KEY = "";
/* Team-Login: jede Person hat einen eigenen Zugang in Firebase (E-Mail + PIN).
   Passwort in Firebase = exma-team- + PIN. Wer zum Team gehört, steht in Firestore unter team/liste (Feld „mails“) –
   das prüfen die Firestore-Regeln. Im Code steht kein Passwort und kein Prüfwert. */
const TEAM_PW = (pin) => "exma-team-" + pin;
const teamMail = () => ((FB.user && !FB.user.isAnonymous && FB.user.email) || "").toLowerCase();
const PAUSE_SEK = 20;                                 /* Sperrzeit für Gäste in Sekunden (muss zu firestore.rules passen) */

const FB = { ready: false, db: null, auth: null, user: null, fv: null };
function loadScript(src) {
  return new Promise((res, rej) => { const el = document.createElement("script"); el.src = src; el.onload = res; el.onerror = rej; document.head.appendChild(el); });
}
async function initFirebase() {
  if (inFrame && !window.firebase) { FB.off = true; return; }   /* Vorschau: keine Verbindung möglich */
  try {
    if (!window.firebase) {
      const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
      await loadScript(base + "firebase-app-compat.js");
      await Promise.all([loadScript(base + "firebase-auth-compat.js"), loadScript(base + "firebase-firestore-compat.js")]);
    }
    const appFb = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
    FB.auth = firebase.auth(appFb);
    FB.db = firebase.firestore(appFb);
    FB.fv = firebase.firestore.FieldValue;
    FB.auth.onAuthStateChanged((u) => {
      FB.user = u;
      if (!u) { FB.auth.signInAnonymously().catch(() => {}); return; }
      const team = !u.isAnonymous && !!u.email;
      if (team !== teamAuthed) { teamAuthed = team; renderTeam(); if (document.querySelector(".ich-page")) renderIchPage(); }
      if (team) teamPruefen().catch(() => {});
      if (!FB.ready) { FB.ready = true; if (typeof Abende !== "undefined") Abende.laden(); Live.goRemote(); fillBest(document); if (Push.stand() === "an") Push.an(false).catch(() => {}); }
    });
  } catch (e) { console.warn("Firebase nicht erreichbar, lokaler Modus", e); FB.off = true; fillBest(document); }
}

const STAT_KEYS = ["h_bier", "h_mische", "h_shot", "s_bier", "s_mische", "s_shot", ...MATRIKEL_KEYS()];
function MATRIKEL_KEYS() { return ["24", "25", "26"].map((m) => "m_" + m); }
const zeroStats = () => Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
const toState = (d) => ({
  heute: { bier: d.h_bier || 0, mische: d.h_mische || 0, shot: d.h_shot || 0 },
  semester: { bier: d.s_bier || 0, mische: d.s_mische || 0, shot: d.s_shot || 0 },
  matrikel: Object.fromEntries(["24", "25", "26"].map((m) => [m, d["m_" + m] || 0]))
});

/* Live: gleiche Schnittstelle für lokalen Modus (Vorschau/offline) und Firebase.
   Datenbank sparen: KEIN Dauer-Abo. Der Zähler wird nur abgefragt, solange die Ranking- oder Team-Seite
   offen und sichtbar ist – alle 30 s (Team 15 s). Eigene Tipps erscheinen sofort ohne Abfrage.
   Kosten: 1 Lesezugriff pro Abfrage, unabhängig davon, wie viel an der Bar los ist. */
const LIVE_POLL = { ranking: 60000, team: 15000 };
const Live = (() => {
  let remote = false, flat = zeroStats(), prevFlat = null, statsExists = null, timer = null, lastFetch = 0, inflight = false, tresen = false, menuMs = 0;
  const subs = new Set(), history = [];
  const emit = (changed) => { const st = toState(flat); subs.forEach((fn) => fn(st, changed)); };
  const statsRef = () => FB.db.doc("live/stats");
  const page = () => location.hash.slice(1);
  const OTHER = ["casino", "advent", "advent-team", "abend-neu", "casino-stat", "nutzung", "fotowand", "musik", "dj", "ranking", "team", "beerpong", "beerpong2", "busfahrer", "zapfmeister", "polnischen", "abzeichen", "impressum", "datenschutz", "paypal", "wuensche"];
  const menuVisible = () => { const id = page(); return !id || (!OTHER.includes(id) && !id.startsWith("fotos-") && !EVENTS.some((e) => e.id === id)); };
  const interval = () => (tresen ? 60000 : LIVE_POLL[page()] || (menuMs && menuVisible() ? menuMs : 0));
  const wanted = () => remote && !document.hidden && interval();
  const keysFor = (kind, key, mat) => {
    const k = [];
    if (kind === "counter" || kind === "drink") k.push("h_" + key, "s_" + key);
    if (kind === "matrikel") k.push("m_" + key);
    if (kind === "drink" && mat) k.push("m_" + mat);
    return k;
  };
  function localApply(keys, n) { keys.forEach((k) => { flat[k] = (flat[k] || 0) + n; }); }
  function diffChange(next) {
    if (!prevFlat) return null;
    for (const k of ["h_bier", "h_mische", "h_shot"]) if (next[k] > prevFlat[k]) {
      const m = MATRIKEL_KEYS().find((mk) => next[mk] > prevFlat[mk]);
      return { kind: m ? "drink" : "counter", key: k.slice(2), n: next[k] - prevFlat[k], mat: m ? m.slice(2) : null };
    }
    const m = MATRIKEL_KEYS().find((mk) => next[mk] > prevFlat[mk]);
    return m ? { kind: "matrikel", key: m.slice(2), n: next[m] - prevFlat[m] } : null;
  }
  async function fetchNow() {
    if (inflight) return; inflight = true;
    try {
      const snap = await statsRef().get();
      statsExists = snap.exists;
      const next = { ...zeroStats(), ...(snap.exists ? snap.data() : {}) };
      const ch = diffChange(next);
      prevFlat = next; flat = { ...next }; lastFetch = Date.now();
      emit(ch);
    } catch (e) { console.warn("Live-Daten", e); }
    finally { inflight = false; }
  }
  function schedule() {
    clearTimeout(timer); timer = null;
    if (!wanted()) return;
    const wait = Math.max(0, lastFetch + interval() - Date.now());
    timer = setTimeout(async () => { await fetchNow(); schedule(); }, wait);
  }
  /* nach eigenem Schreiben: sofort anzeigen, ohne die Datenbank erneut zu lesen */
  function mine(keys, n, ch) { localApply(keys, n); prevFlat = { ...flat }; emit(ch); }
  addEventListener("hashchange", () => schedule());
  document.addEventListener("visibilitychange", () => schedule());
  return {
    get demo() { return !remote; },
    get remote() { return remote; },
    get: () => toState(flat),
    subscribe(fn) { subs.add(fn); fn(toState(flat), null); return () => subs.delete(fn); },
    goRemote() {
      remote = true;
      const n = $("liveNote"); if (n) n.hidden = true;
      schedule();
    },
    refresh: () => fetchNow().then(schedule),
    setTresen(on) { tresen = on; if (on) lastFetch = 0; schedule(); },   /* beim Start sofort aktuelle Zahlen */
    setMenu(ms) { menuMs = ms; schedule(); },   /* Menü am Clubabend: 60 s, im Rückblick selten */
    async ensureStats() {
      if (!remote) return;
      const snap = await statsRef().get();
      if (!snap.exists) await statsRef().set(zeroStats());
      statsExists = true;
    },
    get statsMissing() { return remote && statsExists === false; },
    /* Team: beliebig zählen. Gast: genau ein Drink, serverseitig mit Sperrzeit geprüft */
    async add(kind, key, n = 1, mat = null) {
      const keys = keysFor(kind, key, mat);
      if (!remote) { localApply(keys, n); history.push([keys, n]); emit({ kind, key, n, mat }); return true; }
      const inc = Object.fromEntries(keys.map((k) => [k, FB.fv.increment(n)]));
      if (kind === "drink" && !teamAuthed) {
        const batch = FB.db.batch();
        batch.set(FB.db.doc("gaeste/" + FB.user.uid), { letzter: FB.fv.serverTimestamp() });
        batch.update(statsRef(), inc);
        await batch.commit();
      } else {
        await statsRef().update(inc);
        history.push([keys, n]);
      }
      mine(keys, n, { kind, key, n, mat });
      return true;
    },
    async undo() {
      const h = history.pop(); if (!h) return false;
      const [keys, n] = h;
      if (!remote) { localApply(keys, -n); emit(null); return true; }
      await statsRef().update(Object.fromEntries(keys.map((k) => [k, FB.fv.increment(-n)])));
      mine(keys, -n, null);
      return true;
    },
    async resetToday() {
      const z = { h_bier: 0, h_mische: 0, h_shot: 0 };
      if (!remote) { Object.assign(flat, z); emit(null); return; }
      await statsRef().update(z);
      Object.assign(flat, z); prevFlat = { ...flat }; emit(null);
    },
    async resetSemester() {
      const z = { s_bier: 0, s_mische: 0, s_shot: 0 };
      if (!remote) { Object.assign(flat, z); emit(null); return; }
      await statsRef().update(z);
      Object.assign(flat, z); prevFlat = { ...flat }; emit(null);
    },
    async resetMatrikel() {
      const z = Object.fromEntries(MATRIKEL_KEYS().map((k) => [k, 0]));
      if (!remote) { Object.assign(flat, z); emit(null); return; }
      await statsRef().update(z);
      Object.assign(flat, z); prevFlat = { ...flat }; emit(null);
    }
  };
})();

/* Beerpong-Top 10 */
/* ================= Monats-Bestenlisten =================
   Jeder neue Eintrag bekommt den Monat (deutsche Zeit, „2026-11“). Die Spiele-Bestenlisten zeigen den laufenden Monat,
   der Allzeit-Rekord und die Top 3 der Vormonate kommen aus derselben Sammlung. */
const MONAT_START = "2026-11";   /* erster Monat mit Monatswertung */
/* eigener Bestwert im laufenden Monat (nur auf dem Handy) */
function monatBest(key, v) {
  const k = "exmaMB_" + key, m = monatKey();
  let c = null; try { c = JSON.parse(localStorage.getItem(k) || "null"); } catch {}
  if (!c || c.m !== m || v > c.v) { try { localStorage.setItem(k, JSON.stringify({ m, v })); } catch {} }
}
function myMonat(key) { try { const c = JSON.parse(localStorage.getItem("exmaMB_" + key) || "null"); return c && c.m === monatKey() ? c.v : null; } catch { return null; } }
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const monatKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const monatName = (k = monatKey()) => MONATE[+k.slice(5) - 1] + (k.slice(0, 4) !== String(new Date().getFullYear()) ? " " + k.slice(0, 4) : "");
const monatPrev = (k, n = 1) => { const [y, m] = k.split("-").map(Number); return monatKey(new Date(y, m - 1 - n, 1)); };
const entryMonat = (e) => e.monat || monatKey(new Date(e.at && e.at.toMillis ? e.at.toMillis() : typeof e.at === "number" ? e.at : +e.id || Date.now()));
/* Top-10-Listen 3 Minuten im Speicher merken; nach Eintragen/Löschen sofort neu laden */
const BOARD_TTL = 3 * 60 * 1000, boardMem = new Map();
function boardDrop(col) { [...boardMem.keys()].forEach((k) => { if (k.startsWith(col + "|")) boardMem.delete(k); }); }
async function boardList(col, field, sort, local, scope, n) {
  if (!Live.remote) { const l = local(); return sort(scope === "alle" ? l : l.filter((e) => entryMonat(e) === scope)); }
  const mk = `${col}|${scope}|${field}|${n}`, hit = boardMem.get(mk);
  if (hit && Date.now() - hit.t < BOARD_TTL) return sort([...hit.l]);
  const l = await boardListDB(col, field, scope, n);
  boardMem.set(mk, { t: Date.now(), l });
  return sort([...l]);
}
/* Monats-Top-n aus der Datenbank (Map id → Dokument).
   Mit Index: where monat == … orderBy(feld) limit n → n Lesezugriffe, egal wie viele Einträge der Monat hat.
   Ohne Index (Firestore meldet „failed-precondition“): ersatzweise die Allzeit-Liste seitenweise von oben lesen und den
   Monat herausfiltern, bis n Einträge des Monats gefunden sind – höchstens BOARD_SCAN Lesezugriffe.
   Der fehlende Index wird pro Sitzung nur einmal versucht. */
const BOARD_SCAN = 60, boardOhneIndex = new Set();
async function boardMonatDB(col, field, scope, n) {
  const docs = new Map(), add = (qs) => qs.docs.forEach((d) => docs.set(d.id, d));
  if (!boardOhneIndex.has(col)) {
    try {
      const top = await FB.db.collection(col).where("monat", "==", scope).orderBy(field, "desc").limit(n).get();
      add(top);
      if (top.docs.length >= n) {   /* Gleichstand an der Grenze: alle mit demselben Wert nachladen, die Zeit entscheidet */
        const edge = top.docs[top.docs.length - 1].get(field);
        try { add(await FB.db.collection(col).where("monat", "==", scope).where(field, "==", edge).limit(60).get()); }
        catch (e) { console.warn("Gleichstand nachladen", e); }
      }
      return docs;
    } catch (e) {
      if (!e || e.code !== "failed-precondition") throw e;
      boardOhneIndex.add(col);
      console.warn(`Firestore-Index für ${col} fehlt (monat aufsteigend, ${field} absteigend) – Ersatzweg über die Allzeit-Liste.`, e.message || e);
    }
  }
  const seite = Math.min(BOARD_SCAN, Math.max(20, n * 2));
  let gelesen = 0, letzte = null;
  while (docs.size < n && gelesen < BOARD_SCAN) {
    let q = FB.db.collection(col).orderBy(field, "desc");
    if (letzte) q = q.startAfter(letzte);
    const qs = await q.limit(Math.min(seite, BOARD_SCAN - gelesen)).get();
    qs.docs.forEach((d) => { if (entryMonat({ id: d.id, ...d.data() }) === scope) docs.set(d.id, d); });
    gelesen += qs.docs.length;
    if (qs.docs.length < seite) break;
    letzte = qs.docs[qs.docs.length - 1];
  }
  return docs;
}

async function boardListDB(col, field, scope, n) {
  if (scope === "alle") {
    /* Allzeit: Top-Einträge laden und Gleichstände berücksichtigen */
    const top = await FB.db.collection(col).orderBy(field, "desc").limit(n).get();
    const docs = new Map(top.docs.map((d) => [d.id, d]));

    if (top.docs.length) {
      const edge = top.docs[top.docs.length - 1].data()[field];
      try {
        (await FB.db.collection(col).where(field, "==", edge).limit(60).get())
          .docs.forEach((d) => docs.set(d.id, d));
      } catch (e) {
        console.warn("Gleichstand nachladen", e);
      }
    }

    return [...docs.values()].map((d) => ({ id: d.id, ...d.data() }));
  }

  /* Monats-Bestenliste: nur die besten n Einträge des Monats lesen (plus Gleichstand an der Grenze).
     NICHT alle Einträge des Monats laden – das kostete bei jedem Öffnen und nach jedem Speichern
     hunderte Lesezugriffe und hat im Dezember das Tageskontingent (50.000) gesprengt.
     Braucht je Spiel einen zusammengesetzten Index (monat ↑, cups bzw. score ↓), siehe firestore.indexes.json. */
  const docs = await boardMonatDB(col, field, scope, n);

  /* Alte Einträge aus dem Startmonat berücksichtigen,
     die noch kein Monatsfeld besitzen. */
  if (scope === MONAT_START) {
    const [y, m] = scope.split("-").map(Number);
    const a = new Date(y, m - 1, 1).getTime();
    const b = new Date(y, m, 1).getTime();

    const ms = (d) => {
      const t = d.data().at;
      return t && t.toMillis ? t.toMillis()
        : t instanceof Date ? t.getTime()
        : +t || 0;
    };

    const alt = await FB.db.collection(col)
      .orderBy(field, "desc")
      .limit(n)
      .get()
      .catch(() => ({ docs: [] }));

    alt.docs.forEach((d) => {
      const x = d.data();
      if (!x.monat && ms(d) >= a && ms(d) < b) {
        docs.set(d.id, d);
      }
    });
  }

  return [...docs.values()].map((d) => ({
    id: d.id,
    ...d.data()
  }));
}

const Top = {
  KEY: "exmaBeerpongTop",
  sort: (l) => l.sort((a, b) => b.cups - a.cups || a.ms - b.ms).slice(0, 10),
  local() { try { return JSON.parse(localStorage.getItem(this.KEY) || "[]"); } catch { return []; } },
  list(scope = monatKey()) { return boardList("beerpong", "cups", (l) => this.sort(l), () => this.local(), scope, 20); },
  async add(entry) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) {
      const id = String(Date.now());
      const l = [...this.local(), { ...entry, id, monat: monatKey() }].sort((a, b) => b.cups - a.cups || a.ms - b.ms).slice(0, 60);
      try { localStorage.setItem(this.KEY, JSON.stringify(l)); } catch {}
      return id;
    }
    const ref = await FB.db.collection("beerpong").add({ name: entry.name, cups: entry.cups, ms: Math.round(entry.ms), at: FB.fv.serverTimestamp(), uid: FB.user.uid, monat: monatKey(), ...(entry.xl ? { xl: true } : {}) });
    return ref.id;
  },
  async remove(id) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.setItem(this.KEY, JSON.stringify(this.local().filter((e) => e.id !== id))); } catch {} return; }
    await FB.db.doc("beerpong/" + id).delete();
  },
  async clear() {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.removeItem(this.KEY); } catch {} return; }
    const qs = await FB.db.collection("beerpong").limit(400).get();
    const batch = FB.db.batch(); qs.docs.forEach((d) => batch.delete(d.ref)); await batch.commit();
  }
};

/* Wünsche */
const Wishes = {
  async send(w) {
    if (Live.remote) { await FB.db.collection("wuensche").add({ ...w, at: FB.fv.serverTimestamp() }); Advent.aufgabe("wunsch"); return "ok"; }
    if (/netlify\.app$/.test(location.hostname)) {
      const r = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ "form-name": "wunsch", ...w }).toString() });
      if (!r.ok) throw new Error("netlify");
      return "ok";
    }
    return "preview";
  },
  async list() {
    if (!Live.remote) return [];
    const qs = await FB.db.collection("wuensche").orderBy("at", "desc").limit(40).get();
    return qs.docs.map((d) => ({ id: d.id, ...d.data() }));
  },
  async remove(id) { if (Live.remote) await FB.db.doc("wuensche/" + id).delete(); }
};

const closeClub = () => goBack("");
let clubBuilt = false, wishType = "Drink";
function tween(el, to) {
  const from = parseInt(el.dataset.v || "0", 10);
  el.dataset.v = to;
  if (reduceMotion || from === to) { el.textContent = to.toLocaleString("de-DE"); return; }
  const t0 = performance.now(), d = 700;
  const step = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * e).toLocaleString("de-DE"); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function bump(container, n) {
  if (!container || !n || n < 0) return;
  const b = document.createElement("span"); b.className = "bump"; b.textContent = "+" + n;
  container.appendChild(b); setTimeout(() => b.remove(), 1000);
}

function renderClub() {
  const c = $("club");
  if (clubBuilt) return;
  clubBuilt = true;
  c.innerHTML = `
    <header class="club-head">
      <button class="down" id="clubClose" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>Zurück</button>
      <img class="logo" src="logo.png" alt="">
    </header>
    <div class="club-wrap">
      <div class="club-title">${CROWN_BIG}<h2 id="clubH"><span>Sauf-</span><span>Ranking</span></h2>${CROWN_BIG}</div>
      <p class="demo-note" id="liveNote"${Live.remote ? " hidden" : ""}>Hinweis: Keine Verbindung zur Datenbank. Die Zahlen werden gerade nur auf deinem Handy gezählt.</p>

      <section class="cbox" aria-labelledby="h-count">
        <h3 id="h-count">Heute über den Tresen</h3>
        <div class="total"><span class="num" id="cTotal">0</span><small>Getränke</small></div>
        <div class="tiles">${COUNTER.map((k) => `<div class="tile" id="tile-${k.id}">${k.icon}<span class="n" id="c-${k.id}">0</span><span class="l">${k.name}</span></div>`).join("")}</div>
        <p class="semester">Dieses Semester: <b id="cSem">0</b> Getränke</p>
      </section>

      <section class="cbox me" aria-labelledby="h-me">
        <h3 id="h-me">Was hast du dir geholt?</h3>
        <div class="prost" id="prost"></div>
      </section>

      <section class="cbox" aria-labelledby="h-duel">
        <h3 id="h-duel">Matrikel-Duell</h3>
        <div class="duel" id="duel">${MATRIKEL.map((m) => `
          <div class="duel-row" id="d-${m}"><span class="who"><span>Matrikel<br>${m}</span><span class="crown-slot"></span></span><span class="bar"><i></i></span><span class="pts">0</span></div>`).join("")}</div>
      </section>

    </div>`;

  $("clubClose").addEventListener("click", closeClub);
  renderProst();
  fitClubTitle();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitClubTitle);

  Live.subscribe((st, ch) => {
    const today = st.heute.bier + st.heute.mische + st.heute.shot;
    const sem = st.semester.bier + st.semester.mische + st.semester.shot;
    tween($("cTotal"), today); tween($("cSem"), sem);
    COUNTER.forEach((k) => tween($("c-" + k.id), st.heute[k.id]));
    const max = Math.max(...MATRIKEL.map((m) => st.matrikel[m]), 1);
    const lead = MATRIKEL.reduce((a, m) => (st.matrikel[m] > st.matrikel[a] ? m : a), MATRIKEL[0]);
    MATRIKEL.forEach((m) => {
      const row = $("d-" + m);
      row.classList.toggle("lead", m === lead);
      row.querySelector(".crown-slot").innerHTML = m === lead ? CROWN : "";
      row.querySelector(".bar i").style.width = (st.matrikel[m] / max * 100).toFixed(1) + "%";
      tween(row.querySelector(".pts"), st.matrikel[m]);
    });
    if (ch && (ch.kind === "counter" || ch.kind === "drink")) bump($("tile-" + ch.key), ch.n);
    if (ch && ch.kind === "matrikel") bump($("d-" + ch.key), ch.n);
    if (ch && ch.kind === "drink" && ch.mat) bump($("d-" + ch.mat), ch.n);
  });

  /* Schließen durch Herunterwischen, wenn ganz oben */
  let sy = null;
  c.addEventListener("touchstart", (e) => { sy = c.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  c.addEventListener("touchend", (e) => { if (sy !== null && e.changedTouches[0].clientY - sy > 90) closeClub(); sy = null; }, { passive: true });
}

/* Besucher-Knopf: jeder Gast wählt einmal seine Matrikel und kann dann alle paar Minuten „Prost“ drücken */
const PROST_PAUSE_MS = PAUSE_SEK * 1000;   // Wartezeit zwischen zwei Einträgen
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
/* ---------- Benachrichtigungen ---------- */
const Push = {
  iosOhneHome: () => /iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.standalone || matchMedia("(display-mode: standalone)").matches),
  geht: () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
  stand() {
    if (!this.geht()) return this.iosOhneHome() ? "ios" : "nein";
    if (Notification.permission === "denied") return "blockiert";
    return Notification.permission === "granted" && store.get("exmaPushTok") ? "an" : "aus";
  },
  /* Handy bei Firebase anmelden; frag = Erlaubnis abfragen (nur nach Tippen auf den Knopf) */
  async an(frag) {
    const perm = frag ? await Notification.requestPermission() : Notification.permission;
    if (perm !== "granted") return false;
    if (!window.firebase || !firebase.apps.length) throw new Error("Keine Verbindung");
    if (!firebase.messaging) await loadScript(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-messaging-compat.js`);
    if (!(await firebase.messaging.isSupported())) throw new Error("Nicht unterstützt");
    const reg = await navigator.serviceWorker.ready;
    const tok = await firebase.messaging().getToken({ vapidKey: PUSH_VAPID, serviceWorkerRegistration: reg });
    if (!tok) return false;
    store.set("exmaPushTok", tok);
    this.melden(tok).catch((e) => console.warn("Push melden", e));
    return true;
  },
  /* Code des Geräts in Firebase ablegen (nur der Code, keine Namen), damit der automatische Versand alle erreicht.
     Höchstens einmal im Monat oder wenn sich der Code ändert. */
  async melden(tok) {
    if (!FB.db || !FB.user || !window.crypto || !crypto.subtle) return;
    const merk = tok.slice(-16) + isoDay(new Date()).slice(0, 7);
    if (store.get("exmaPushGemeldet") === merk) return;
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok)));
    const id = [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
    await FB.db.doc(`push/${id}`).set({ t: tok, at: FB.fv.serverTimestamp() });
    store.set("exmaPushGemeldet", merk);
  },
  /* Karte auf der Ich-Seite */
  karte() {
    const st = this.stand();
    if (st === "an") return "";            /* Ist es an, verschwindet die Karte */
    const txt = {
      ios: "Auf dem iPhone geht das nur, wenn die App auf dem Home-Bildschirm liegt: in Safari unten auf Teilen tippen, dann „Zum Home-Bildschirm“. Danach die App von dort öffnen und hier einschalten.",
      nein: "Dein Browser kann leider keine Benachrichtigungen empfangen.",
      blockiert: "Du hast Benachrichtigungen für die App blockiert. Einschalten kannst du sie in den Einstellungen deines Handys.",
      aus: "Wir melden uns nur bei Wichtigem: Absagen, Happy Hour und Neues zum Clubabend."
    }[st];
    return `<div class="tp-push${st === "an" ? " on" : ""}"><span class="ic" aria-hidden="true">🔔</span><div><b>Benachrichtigungen</b><p>${txt}</p>
      ${st === "aus" ? `<button type="button" id="pushAn">Benachrichtigungen erlauben</button>` : ""}
</div></div>`;
  },
  binden(neu) {
    const b = $("pushAn");
    if (b) b.addEventListener("click", async () => {
      b.disabled = true; b.textContent = "Einen Moment …";
      try { await this.an(true); } catch (e) { console.warn("Push", e); alert("Das hat nicht geklappt. Prüf deine Internetverbindung und versuch es nochmal."); }
      neu();
    });
  }
};
let prostTimer = null, changingMatrikel = false;
const CLOSE_H = 1, CLOSE_M = 30;   /* Bar schließt um 1:30 Uhr */
function barWindow(ev) {
  const from = new Date(ev.startDate), to = new Date(ev.startDate);
  if (from.getHours() >= 6) to.setDate(to.getDate() + 1);
  to.setHours(CLOSE_H, CLOSE_M, 0, 0);
  return [from, to];
}
function barState() {
  const now = new Date();
  for (const e of EVENTS) { const [a, b] = barWindow(e); if (now >= a && now <= b) return { open: true, ev: e, until: b }; }
  const next = EVENTS.filter((e) => e.startDate > now).sort((x, y) => x.startDate - y.startDate)[0];
  return { open: false, next };
}
function renderProst() {
  const box = $("prost"); if (!box) return;
  const mine = store.get("exmaMatrikel");
  clearInterval(prostTimer);
  const bar = barState();
  if (!bar.open) {
    const n = bar.next;
    box.innerHTML = `
      <div class="prost-lock">
        <span class="lock-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></span>
        <b>Die Theke hat gerade zu</b>
        <span>Eintragen geht nur während eines Clubabends – ab Beginn bis 1:30 Uhr.</span>
        ${n ? `<span class="lock-next">Nächster Abend: <b>${esc(n.titel.join(" "))}</b> · ${esc(n.wd)} ${esc(n.dm)} ab ${esc(n.time)} Uhr</span>` : ""}
      </div>`;
    prostTimer = setInterval(() => { if (!$("prost")) { clearInterval(prostTimer); return; } if (barState().open) renderProst(); }, 15000);
    return;
  }
  if (!mine || changingMatrikel) {
    box.innerHTML = `
      <p class="prost-q">Zu welcher Matrikel gehörst du?</p>
      <div class="prost-pick">${MATRIKEL.map((m) => `<button type="button" data-pick="${m}" aria-pressed="${m === mine}">${m}</button>`).join("")}</div>
      <p class="prost-small">${mine ? "Bisherige Einträge bleiben bei der alten Matrikel." : "Jeder Drink, den du einträgst, zählt für deine Matrikel."}</p>
      ${mine ? `<button type="button" class="prost-cancel" id="pickCancel">Abbrechen</button>` : ""}`;
    box.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => { store.set("exmaMatrikel", b.dataset.pick); changingMatrikel = false; renderProst(); }));
    if (mine) $("pickCancel").addEventListener("click", () => { changingMatrikel = false; renderProst(); });
    prostTimer = setInterval(() => { if (!$("prost")) { clearInterval(prostTimer); return; } if (!barState().open) { changingMatrikel = false; renderProst(); } }, 15000);
    return;
  }
  box.innerHTML = `
    <div class="self-grid">${COUNTER.map((k) => `<button type="button" class="self-btn" data-self="${k.id}">${k.icon}<span>+1 ${k.name === "Mischen" ? "Mische" : k.name === "Shots" ? "Shot" : k.name}</span></button>`).join("")}</div>
    <div class="self-status">
      <span class="ring" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" class="track"/><circle cx="32" cy="32" r="28" class="fill" id="prostRing"/></svg></span>
      <span><b>Zählt für Matrikel ${mine}</b><small id="prostInfo"></small></span>
      <button type="button" class="prost-change" id="pickChange">Ändern</button>
    </div>`;
  $("pickChange").addEventListener("click", () => { changingMatrikel = true; renderProst(); });
  box.querySelectorAll("[data-self]").forEach((b) => b.addEventListener("click", () => selfDrink(b)));
  tickProst();
  prostTimer = setInterval(tickProst, 1000);
}
function prostLeft() {
  const last = parseInt(store.get("exmaProstAt") || "0", 10);
  return Math.max(0, last + PROST_PAUSE_MS - Date.now());
}
function tickProst() {
  const ring = $("prostRing"); if (!ring) { clearInterval(prostTimer); return; }
  if (!barState().open) { renderProst(); return; }
  const left = prostLeft(), total = PROST_PAUSE_MS;
  document.querySelectorAll(".self-btn").forEach((b) => { b.disabled = left > 0; });
  const C = 2 * Math.PI * 28;
  ring.style.strokeDasharray = C;
  ring.style.strokeDashoffset = left > 0 ? (C * left / total) : 0;
  const secs = Math.ceil(left / 1000);
  $("prostInfo").textContent = left > 0 ? `Nächster Eintrag in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "Tippe, was du dir gerade geholt hast";
}
async function selfDrink(btn, infoId = "prostInfo") {
  const info = (t) => { const el = $(infoId); if (el) el.textContent = t; if (infoId === "phSelfInfo") phSelfMsgUntil = Date.now() + 5000; };
  if (prostLeft() > 0) return;
  if (!barState().open) { if ($("prost")) renderProst(); return; }
  const mine = store.get("exmaMatrikel");
  document.querySelectorAll(".self-btn").forEach((b) => { b.disabled = true; });
  try {
    await Live.add("drink", btn.dataset.self || btn.dataset.phself, 1, mine);
  } catch (e) {
    console.warn("Drink eintragen", e);
    const c = (e && e.code) || "";
    if (c === "not-found" || Live.statsMissing) {
      info("Der Zähler ist noch nicht gestartet – das Team muss sich einmal anmelden.");
      document.querySelectorAll(".self-btn").forEach((b) => { b.disabled = false; });
      return;
    }
    info(c === "permission-denied" ? "Kurz warten – du hast gerade erst eingetragen." : `Gerade nicht möglich (${c || "Fehler"}) – bitte etwas später nochmal.`);
    store.set("exmaProstAt", String(Date.now()));
    setTimeout(() => { tickProst(); phSelfTick(); }, 2500);
    return;
  }
  store.set("exmaProstAt", String(Date.now()));
  Badges.drink(btn.dataset.self || btn.dataset.phself);
  for (let i = 0; i < 12; i++) {
    const f = document.createElement("span");
    f.className = "fizz";
    f.style.left = (15 + Math.random() * 70) + "%";
    f.style.animationDelay = (Math.random() * .25).toFixed(2) + "s";
    f.style.setProperty("--dx", ((Math.random() - .5) * 50).toFixed(0) + "px");
    btn.appendChild(f); setTimeout(() => f.remove(), 1300);
  }
  tickProst(); phSelfTick();
}

/* +1-Knöpfe direkt in der Live-Kachel im Menü (gleiche Sperrzeit wie auf der Ranking-Seite) */
let phSelfPick = false, phSelfMsgUntil = 0;
const drinkLabel = (k) => (k.name === "Mischen" ? "Mische" : k.name === "Shots" ? "Shot" : k.name);
function renderPhSelf() {
  const box = $("phSelf"); if (!box) return;
  const mine = store.get("exmaMatrikel");
  if (!mine || phSelfPick) {
    box.innerHTML = `<p class="ph-self-q">${mine ? "Für welche Matrikel zählst du?" : "Zu welcher Matrikel gehörst du? Dann kannst du mitzählen."}</p>
      <div class="ph-pick">${MATRIKEL.map((m) => `<button type="button" data-phpick="${m}" aria-pressed="${m === mine}">M${m}</button>`).join("")}</div>`;
    box.querySelectorAll("[data-phpick]").forEach((b) => b.addEventListener("click", () => { store.set("exmaMatrikel", b.dataset.phpick); phSelfPick = false; renderPhSelf(); }));
    return;
  }
  box.innerHTML = `<div class="ph-plus">${COUNTER.map((k) => `<button type="button" class="self-btn" data-phself="${k.id}" aria-label="Plus 1 ${drinkLabel(k)} für Matrikel ${mine}">${k.icon}<span>+1 ${drinkLabel(k)}</span></button>`).join("")}</div>
    <div class="ph-self-st"><small id="phSelfInfo"></small><button type="button" id="phSelfChange">M${esc(mine)} · ändern</button></div>`;
  box.querySelectorAll("[data-phself]").forEach((b) => b.addEventListener("click", () => selfDrink(b, "phSelfInfo")));
  $("phSelfChange").addEventListener("click", () => { phSelfPick = true; renderPhSelf(); });
  phSelfTick();
}
function phSelfTick() {
  const info = $("phSelfInfo"); if (!info) return;
  const left = prostLeft(), secs = Math.ceil(left / 1000);
  document.querySelectorAll("[data-phself]").forEach((b) => { b.disabled = left > 0; });
  if (Date.now() < phSelfMsgUntil) return;
  info.textContent = left > 0 ? `Nächster Eintrag in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "Tipp an, was du dir gerade geholt hast";
}

function fitClubTitle() {
  const h = $("clubH"); if (!h) return;
  h.style.fontSize = "42px";
  const avail = h.clientWidth;
  const widest = Math.max(...[...h.children].map((x) => x.getBoundingClientRect().width));
  if (widest > avail) h.style.fontSize = Math.floor(42 * avail / widest) + "px";
}

let teamAuthed = false;
/* PIN für das Entsperren des Tresens ohne Netz: nur für diese Sitzung, gesalzen gehasht, nie im Code */
async function pinHash(pin, salt) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pin));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function trMerken(pin) {
  try { const salt = crypto.getRandomValues(new Uint32Array(4)).join("-"); sessionStorage.setItem("exmaTrPin", salt + "|" + await pinHash(pin, salt)); } catch {}
}
async function trLokal(pin) {
  try { const [salt, h] = (sessionStorage.getItem("exmaTrPin") || "").split("|"); return !!h && h === await pinHash(pin, salt); } catch { return false; }
}
/* steht die angemeldete Adresse auf der Team-Liste? Sonst wieder abmelden */
async function teamPruefen() {
  try { await FB.db.doc("team/liste").get(); return true; }
  catch (e) {
    if (e && e.code === "permission-denied" && teamAuthed) {
      teamAuthed = false; try { await FB.auth.signOut(); } catch {}
      renderTeam(); const err = $("tPinErr"); if (err) { err.textContent = "Diese E-Mail steht nicht auf der Team-Liste."; err.hidden = false; }
      return false;
    }
    throw e;
  }
}
/* verständliche Fehlermeldungen für den Team-Login (Code in Klammern hilft bei der Fehlersuche) */
function loginError(e) {
  const c = (e && e.code) || "unbekannt";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/invalid-login-credentials", "auth/invalid-password", "auth/user-not-found"].includes(c)) return "E-Mail oder PIN falsch.";
  if (c === "auth/invalid-email") return "Bitte eine gültige E-Mail-Adresse eingeben.";
  if (c === "auth/operation-not-allowed") return "In Firebase ist „E-Mail-Adresse/Passwort“ noch nicht aktiviert (Authentication → Anmeldemethode).";
  if (c === "auth/too-many-requests") return "Zu viele Versuche. Bitte in ein paar Minuten nochmal.";
  if (c === "auth/network-request-failed") return "Keine Internetverbindung.";
  if (c === "auth/user-disabled") return "Das Team-Konto ist in Firebase deaktiviert.";
  return `Anmeldung fehlgeschlagen (${c}).`;
}
function renderTeamLogin(a) {
  a.innerHTML = `
    <section class="cbox team" aria-label="Team-Login">
      <h3>Team-Login</h3>
      <label for="tMail" class="pin-label">E-Mail</label>
      <input id="tMail" class="pin pin-mail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" value="${esc((() => { try { return localStorage.getItem("exmaTeamMail") || ""; } catch { return ""; } })())}">
      <label for="tPin" class="pin-label">PIN</label>
      <div class="pin-row">
        <input id="tPin" class="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="current-password">
        <button type="button" id="tPinGo" class="pin-go">Anmelden</button>
      </div>
      <p class="pin-err" id="tPinErr" hidden>Falscher PIN.</p>
    </section>`;
  const inp = $("tPin");
  const fail = (msg) => { $("tPinErr").textContent = msg; $("tPinErr").hidden = false; inp.value = ""; inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake"); inp.focus(); };
  const mailInp = $("tMail");
  const go = async () => {
    const pin = inp.value.trim(), mail = mailInp.value.trim().toLowerCase();
    if (!mail) { mailInp.focus(); return; }
    if (!pin) { inp.focus(); return; }
    if (!Live.remote) { fail(FB.off ? "Keine Verbindung zur Datenbank – der Team-Login braucht Internet." : "Verbindung wird aufgebaut – bitte gleich nochmal."); return; }
    {
      try { await FB.auth.signInWithEmailAndPassword(mail, TEAM_PW(pin)); }
      catch (e) { console.warn("Team-Login", e); fail(loginError(e)); return; }
      try { localStorage.setItem("exmaTeamMail", mail); } catch {}
      await trMerken(pin);
      teamAuthed = true;
      try { if (!(await teamPruefen())) return; } catch (e) { console.warn("Team-Liste", e); }
      try { await Live.ensureStats(); }
      catch (e) { console.warn("Zähler anlegen", e); renderTeam(); alertTeam(`Angemeldet, aber der Zähler konnte nicht angelegt werden (${e && e.code || "Fehler"}). Sind die Firestore-Regeln veröffentlicht?`); return; }
      renderTeam();
    }
  };
  $("tPinGo").addEventListener("click", go);
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  mailInp.addEventListener("keydown", (e) => { if (e.key === "Enter") inp.focus(); });
  setTimeout(() => (mailInp.value ? inp : mailInp).focus(), 100);
}
function alertTeam(msg) {
  const a = $("teamArea"); if (!a) return;
  let el = a.querySelector(".team-alert");
  if (!el) { el = document.createElement("p"); el.className = "pin-err team-alert"; a.prepend(el); }
  el.textContent = msg; clearTimeout(el._t); el._t = setTimeout(() => el.remove(), 4000);
}
async function loadWishList() {
  const box = $("wishList"); if (!box || !Live.remote) return;
  try {
    const list = await Wishes.list();
    const n = $("tWishN"); if (n) n.textContent = list.length ? String(list.length) : "";
    box.innerHTML = list.length ? list.map((w) => `
      <div class="wish-item"><div><b>${esc(w.art)}:</b> ${esc(w.wunsch)}${w.name || w.studiengang ? `<small>${esc([w.name, w.studiengang].filter(Boolean).join(" · "))}</small>` : ""}</div>
      <button type="button" data-del="${esc(w.id)}" aria-label="Wunsch löschen">×</button></div>`).join("") : `<p class="prost-small">Noch keine Wünsche.</p>`;
    box.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { await Wishes.remove(b.dataset.del); b.closest(".wish-item").remove(); const n = $("tWishN"); if (n) n.textContent = box.querySelectorAll(".wish-item").length || ""; if (!box.querySelector(".wish-item")) box.innerHTML = `<p class="prost-small">Noch keine Wünsche.</p>`; } catch { b.disabled = false; alertTeam("Löschen hat nicht geklappt."); }
    }));
  } catch { box.innerHTML = `<p class="prost-small">Wünsche konnten nicht geladen werden.</p>`; }
}
const TEAM_LISTS = {
  beerpong: { name: "Beerpong", api: () => Top, fmt: (e) => `${e.cups} Becher · ${Math.floor(e.ms / 60000)}:${String(Math.floor(e.ms / 1000) % 60).padStart(2, "0")}` },
  busfahrer: { name: "Busfahrer", api: () => BusTop, fmt: (e) => `${e.score} / 51` },
  zapfmeister: { name: "Zapfmeister", api: () => ZapfTop, fmt: (e) => `${(e.score || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · ${e.glasses} Gl.` },
  polnischen: { name: "Polnischen", api: () => PolTop, fmt: (e) => `${fmtMeter(e.dm)} · ${fmtZeit(e.ms)}` }
};
let teamList = "beerpong", teamSub = null;
async function loadTeamList() {
  const box = $("tlList"); if (!box) return;
  const L = TEAM_LISTS[teamList];
  document.querySelectorAll(".tl-tabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tl === teamList ? "true" : "false"));
  box.innerHTML = skelRows(4);
  let list = [];
  try { list = await L.api().list("alle"); } catch { box.innerHTML = `<p class="prost-small">Liste konnte nicht geladen werden.</p>`; return; }
  box.innerHTML = list.length ? list.map((e, k) => `
    <div class="tl-item"><span class="tl-r">${k + 1}</span><span class="tl-n">${esc(e.name)}${xlMark(e)}</span><span class="tl-s">${esc(L.fmt(e))}</span>
    <button type="button" data-del="${esc(e.id)}" aria-label="Eintrag von ${esc(e.name)} löschen">×</button></div>`).join("")
    : `<p class="prost-small">Noch keine Einträge.</p>`;
  box.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
    if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Löschen?"; b.classList.add("armed"); setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "×"; b.classList.remove("armed"); } }, 3000); return; }
    b.disabled = true;
    try { await L.api().remove(b.dataset.del); clearBestCache(); loadTeamList(); } catch { b.disabled = false; alertTeam("Löschen hat nicht geklappt."); }
  }));
}
function renderTeam() {
  const a = $("teamArea"); if (!a) return;
  if (!teamAuthed) { renderTeamLogin(a); return; }
  a.innerHTML = `
    <div class="tm-launch" role="group" aria-label="Starten">
      <button type="button" class="tm-go" id="tTresen"><span aria-hidden="true">🖥️</span><b>Tresen</b><small>Vollbild am Laptop</small></button>
      <a class="tm-go" href="#dj"><span aria-hidden="true">🎧</span><b>DJ-Pult</b><small>Musikwünsche</small></a>
      <a class="tm-go" href="#abend-neu"><span aria-hidden="true">✨</span><b>Neuer Abend</b><small>Anlegen &amp; veröffentlichen</small></a>
      <a class="tm-go" href="#turnier-team"><span aria-hidden="true">🏆</span><b>Turnier</b><small>Turnierleitung</small></a>
      <a class="tm-go" href="#casino"><span aria-hidden="true">🎰</span><b>Casino</b><small>Test, nur fürs Team</small></a>
      <a class="tm-go" href="#casino-stat"><span aria-hidden="true">📈</span><b>Casino-Analyse</b><small>Spiele, Chips, Matrikel</small></a>
      <a class="tm-go" href="#nutzung"><span aria-hidden="true">📊</span><b>Nutzung</b><small>Wer die App nutzt</small></a>
    </div>
    <section class="cbox team" aria-label="Zähler">
      <h3>Zähler</h3>
      <p class="team-now" id="tNow"></p>
      <div class="team-grid">${COUNTER.map((k) => `<button type="button" data-c="${k.id}"><small>+1</small>${k.name}</button>`).join("")}</div>
      <div class="team-grid mat">${MATRIKEL.map((m) => `<button type="button" data-m="${m}"><small>+1</small>Matrikel ${m}</button>`).join("")}</div>
      <div class="team-row"><button type="button" id="tUndo">Letzten Tipp rückgängig</button></div>
    </section>
    <details class="cbox team tm-acc">
      <summary><span>Wünsche <small>Drinks &amp; Mottos</small></span><em id="tWishN"></em></summary>
      <div id="wishList" class="wish-list">${Live.remote ? skelRows(3) : `<p class="prost-small">Wünsche sind erst mit Datenbank-Verbindung sichtbar.</p>`}</div>
    </details>
    <details class="cbox team tm-acc">
      <summary><span>Bestenlisten <small>Einträge löschen</small></span></summary>
      <div class="tl-tabs" role="group" aria-label="Spiel wählen">${Object.entries(TEAM_LISTS).map(([k, v]) => `<button type="button" data-tl="${k}" aria-pressed="${k === teamList}">${v.name}</button>`).join("")}</div>
      <div id="tlList" class="tl-list"></div>
      <div class="team-row"><button type="button" class="danger wide" id="tClearList">Ganze Liste leeren</button></div>
    </details>
    <details class="cbox team tm-acc tm-danger">
      <summary><span>Zurücksetzen <small>Abend · Semester · Matrikel</small></span></summary>
      <div class="team-row">
        <button type="button" class="danger" id="tReset">Abend auf 0</button>
        <button type="button" class="danger" id="tResetS">Semester auf 0</button>
        <button type="button" class="danger wide" id="tResetM">Matrikel-Duell auf 0</button>
      </div>
      <p class="prost-small">Zum Bestätigen zweimal tippen.</p>
    </details>
    <details class="cbox team tm-acc">
      <summary><span>Mein Zugang <small>${esc(teamMail())}</small></span></summary>
      <label for="pAlt" class="pin-label">Aktueller PIN</label>
      <input id="pAlt" class="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="current-password">
      <label for="pNeu" class="pin-label">Neuer PIN (6–8 Ziffern)</label>
      <input id="pNeu" class="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password">
      <label for="pNeu2" class="pin-label">Neuen PIN wiederholen</label>
      <input id="pNeu2" class="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password">
      <div class="team-row"><button type="button" class="wide" id="pGo">PIN ändern</button></div>
      <p class="pin-err" id="pErr" hidden></p>
    </details>
    <button type="button" class="team-logout" id="tLogout">Abmelden</button>`;
  $("pGo").addEventListener("click", pinAendern);
  loadWishList();
     $("tTresen").addEventListener("click", () => openTresen());
  loadTeamList();
  if (teamSub) teamSub();
  teamSub = Live.subscribe((st) => {
    const el = $("tNow"); if (!el) return;
    const t = st.heute.bier + st.heute.mische + st.heute.shot, se = st.semester.bier + st.semester.mische + st.semester.shot;
    el.innerHTML = `Heute <b>${t}</b> · Semester <b>${se}</b> · Matrikel ${MATRIKEL.map((m) => `${m}: <b>${st.matrikel[m]}</b>`).join(" · ")}`;
  });
  a.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => Live.add("counter", b.dataset.c).catch(() => alertTeam("Speichern hat nicht geklappt."))));
  a.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => Live.add("matrikel", b.dataset.m).catch(() => alertTeam("Speichern hat nicht geklappt."))));
  a.querySelectorAll("[data-tl]").forEach((b) => b.addEventListener("click", () => { teamList = b.dataset.tl; loadTeamList(); }));
  $("tUndo").addEventListener("click", () => Live.undo().catch(() => alertTeam("Rückgängig hat nicht geklappt.")));
  const armed = (id, label, action) => $(id).addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (b.dataset.armed) { action(); b.textContent = label; delete b.dataset.armed; return; }
    b.dataset.armed = "1"; b.textContent = "Wirklich? Nochmal tippen";
    setTimeout(() => { if (b.isConnected) { b.textContent = label; delete b.dataset.armed; } }, 3000);
  });
  armed("tReset", "Abend auf 0", () => Live.resetToday().catch(() => alertTeam("Zurücksetzen hat nicht geklappt.")));
  armed("tResetS", "Semester auf 0", () => Live.resetSemester().catch(() => alertTeam("Zurücksetzen hat nicht geklappt.")));
  armed("tResetM", "Matrikel-Duell auf 0", () => Live.resetMatrikel().catch(() => alertTeam("Zurücksetzen hat nicht geklappt.")));
  armed("tClearList", "Ganze Liste leeren", () => TEAM_LISTS[teamList].api().clear().then(loadTeamList).catch(() => alertTeam("Löschen hat nicht geklappt.")));
  $("tLogout").addEventListener("click", async () => {
    teamAuthed = false; try { sessionStorage.removeItem("exmaTrPin"); } catch {}
    if (Live.remote) { try { await FB.auth.signOut(); } catch {} }
    renderTeam();
  });
}

async function pinAendern() {
  const alt = $("pAlt").value.trim(), neu = $("pNeu").value.trim(), neu2 = $("pNeu2").value.trim(), err = $("pErr"), btn = $("pGo");
  const msg = (t, ok) => { err.textContent = t; err.hidden = false; err.classList.toggle("ok", !!ok); };
  if (!alt) return msg("Bitte den aktuellen PIN eingeben.");
  if (!/^[0-9]{6,8}$/.test(neu)) return msg("Der neue PIN braucht 6 bis 8 Ziffern.");
  if (neu !== neu2) return msg("Die beiden neuen PINs sind nicht gleich.");
  if (neu === alt) return msg("Der neue PIN ist derselbe wie der alte.");
  const u = FB.auth && FB.auth.currentUser;
  if (!u || !u.email) return msg("Nicht angemeldet.");
  btn.disabled = true; btn.textContent = "Wird geändert …";
  try {
    await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, TEAM_PW(alt)));
    await u.updatePassword(TEAM_PW(neu));
    await trMerken(neu);
    ["pAlt", "pNeu", "pNeu2"].forEach((id) => { $(id).value = ""; });
    msg("PIN geändert. Ab jetzt mit dem neuen PIN anmelden.", true);
  } catch (e) {
    console.warn("PIN ändern", e);
    const c = (e && e.code) || "";
    msg(["auth/wrong-password", "auth/invalid-credential", "auth/invalid-login-credentials"].includes(c) ? "Der aktuelle PIN stimmt nicht."
      : c === "auth/too-many-requests" ? "Zu viele Versuche. Bitte in ein paar Minuten nochmal."
      : c === "auth/network-request-failed" ? "Keine Internetverbindung."
      : `Hat nicht geklappt (${c || "Fehler"}).`);
  } finally { btn.disabled = false; btn.textContent = "PIN ändern"; }
}

const WISH_TEXT = {
  Drink: ["Welchen Specialdrink sollen wir mixen?", "z. B. Blue Lagoon mit extra Eis"],
  Motto: ["Welches Motto wünschst du dir für einen Clubabend?", "z. B. Bad Taste Party"]
};
function setWishType(t) {
  if (!WISH_TEXT[t] || !$("wLabel")) return;
  wishType = t;
  document.querySelectorAll(".wish-toggle button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.type === t ? "true" : "false"));
  $("wLabel").textContent = WISH_TEXT[t][0];
  $("wText").placeholder = WISH_TEXT[t][1];
}
async function sendWish() {
  const text = $("wText").value.trim(), err = $("wErr");
  err.hidden = true;
  if (text.length < 3) { err.textContent = "Schreib bitte kurz deinen Wunsch rein."; err.hidden = false; $("wText").focus(); return; }
  const w = { art: wishType, wunsch: text.slice(0, 400), name: $("wName").value.trim().slice(0, 60), studiengang: $("wStudy").value.trim().slice(0, 60) };
  $("wSend").disabled = true; $("wSend").textContent = "Wird gesendet …";
  let res;
  try { res = await Wishes.send(w); }
  catch { $("wSend").disabled = false; $("wSend").textContent = "Wunsch abschicken"; err.textContent = "Das hat nicht geklappt. Bitte versuch es gleich nochmal."; err.hidden = false; return; }
  Badges.unlock("wunsch");
  $("wishForm").innerHTML = `<div class="ok" role="status"><b>Danke für deinen Wunsch!</b>Wir schauen ihn uns an.${res === "preview" ? "<br><small>(Vorschau: In der echten App wird er wirklich verschickt.)</small>" : ""}</div>`;
}

function showClub(open) {
  app.classList.toggle("is-club", open);
  $("club").setAttribute("aria-hidden", open ? "false" : "true");

  if (open) setTimeout(() => { const b = $("clubClose"); if (b) b.focus({ preventScroll: true }); }, 560);
}
