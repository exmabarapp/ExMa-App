/* Silvester (27.12.–1.1., Berliner Zeit): Deko, Countdown, Feuerwerk um 0 Uhr, Bleigießen. Ohne Datenbank. */
window.Silvester = (() => {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), sm = (v) => { v = cl(v); return v * v * (3 - 2 * v); };
  const MITTERNACHT = Date.parse("2027-01-01T00:00:00+01:00"), KEY = "exmaNeujahr2027";
  const tagB = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());
  const state = () => { const d = tagB(); if (d >= "2026-12-27" && d <= "2027-01-01") return "silvester"; return d.slice(5, 7) === "12" ? "xmas" : ""; };
  const an = () => state() === "silvester";
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAL = [["#2fd9e8", "#d6fdff"], ["#ffc23d", "#fff3c4"], ["#ff4fae", "#ffd0ea"], ["#a176ff", "#ece2ff"], ["#54e891", "#dcffe6"], ["#ff6a3a", "#ffdcc4"]];

  /* ---- kleines Feuerwerk auf beliebigem Canvas: gebogene, spitz zulaufende Strahlen ---- */
  function burst(x, y, r, p, t0) {
    const sw = (Math.random() < 0.5 ? -1 : 1) * rnd(0.22, 0.36), st = [];
    [[0.34, 0.52, 13], [0.8, 1, 21]].forEach(([lo, hi, n]) => { const off = rnd(0, TAU); for (let j = 0; j < n; j++) st.push({ a: off + (j / n) * TAU + rnd(-0.12, 0.12), len: rnd(lo, hi), c: sw * rnd(0.85, 1.15), w: rnd(0.7, 1.3) }); });
    return { x, y, r, p, t0, st };
  }
  function paint(g, b, t) {
    const age = t - b.t0; if (age < 0 || age > 1.9) return;
    const grow = 1 - Math.pow(1 - cl(age / 0.75), 3), tail = sm((age - 0.55) / 1.2), al = age < 1 ? 1 : 1 - sm((age - 1) / 0.9), [c, c2] = PAL[b.p], q = Math.min(1.25, b.r / 90 + 0.3);
    for (const s of b.st) {
      const u1 = grow, u0 = u1 * (0.06 + tail * 0.62), R = b.r * s.len;
      const pt = (u) => { const a = s.a + s.c * (Math.pow(u, 1.5) - 0.4); return [b.x + Math.cos(a) * R * u, b.y + Math.sin(a) * R * u + R * 0.3 * u * u + age * age * 6 * u]; };
      const P = []; for (let i = 0; i <= 8; i++) P.push(pt(u0 + ((u1 - u0) * i) / 8));
      const wedge = (w, col, a) => {
        const l = [], rr = [];
        for (let i = 0; i <= 8; i++) { const m = P[Math.max(0, i - 1)], n = P[Math.min(8, i + 1)], dx = n[0] - m[0], dy = n[1] - m[1], d = Math.hypot(dx, dy) || 1, h = (w / 2) * Math.pow(i / 8, 0.8) * (i === 8 ? 0.45 : 1); l.push([P[i][0] - (dy / d) * h, P[i][1] + (dx / d) * h]); rr.push([P[i][0] + (dy / d) * h, P[i][1] - (dx / d) * h]); }
        g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(l[0][0], l[0][1]); for (const v of l) g.lineTo(v[0], v[1]); for (let i = 8; i >= 0; i--) g.lineTo(rr[i][0], rr[i][1]); g.fill();
      };
      const w = 3.6 * s.w * q;
      wedge(w * 2.6, c, al * 0.22); wedge(w, c, al); wedge(w * 0.36, c2, al * 0.8);
      const e = pt(u1 + 0.08); g.globalAlpha = al; g.fillStyle = c2; g.beginPath(); g.arc(e[0], e[1], 1.5 * s.w * q, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  function fit(cv, w, h) { const S = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * S); cv.height = Math.round(h * S); const g = cv.getContext("2d"); g.setTransform(S, 0, 0, S, 0, 0); return g; }

  /* ---- 1. Deko: goldene Girlande mit Wimpeln und Luftschlangen, Partyhut ---- */
  function girlande() {
    const Y = (x) => 8 + Math.sin((x / 400) * Math.PI) * 18;
    let s = "";
    const farben = ["#f4c45a", "#2a3a86", "#ff6f9f", "#f7ecd2"];
    for (let i = 0; i < 15; i++) { const x = 6 + i * 27.5, y = Y(x + 9) - 1; s += `<path d="M${x} ${Y(x)} L${x + 18} ${Y(x + 18)} L${x + 9} ${y + 19} Z" fill="${farben[i % 4]}"/><path d="M${x + 9} ${Y(x + 9)} L${x + 18} ${Y(x + 18)} L${x + 9} ${y + 19} Z" fill="#000" opacity=".18"/>`; }
    let d = `M0 ${Y(0)}`; for (let x = 10; x <= 400; x += 10) d += ` L${x} ${Y(x).toFixed(1)}`;
    s += `<path d="${d}" fill="none" stroke="#c99a3a" stroke-width="3"/><path d="${d}" fill="none" stroke="#fff0b8" stroke-width="1" stroke-dasharray="3 5"/>`;
    [[88, "#ff6f9f"], [215, "#f4c45a"], [284, "#54d8e8"], [378, "#f4c45a"]].forEach(([x, c], i) => {
      let p = `M${x} ${Y(x)}`; for (let k = 1; k <= 14; k++) p += ` Q${x + (k % 2 ? 7 : -7)} ${Y(x) + k * 2.4 - 1.2} ${x} ${Y(x) + k * 2.4}`;
      s += `<path class="sv-band" style="animation-delay:${-i * 0.7}s" d="${p}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`;
    });
    for (let i = 0; i < 13; i++) { const x = 15 + i * 30.5; s += `<circle class="deko-li" style="animation-delay:${(-i * 0.45).toFixed(2)}s" cx="${x}" cy="${Y(x)}" r="5" fill="rgba(255,220,140,.55)"/><circle cx="${x}" cy="${Y(x)}" r="2" fill="#fff2c8"/>`; }
    return `<svg class="deko-girl" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
  }
  const HUT = `<svg class="deko-hut sv-hut" viewBox="0 0 44 56" aria-hidden="true"><defs><linearGradient id="svH" x1="0" x2="1"><stop offset="0" stop-color="#8a6420"/><stop offset=".35" stop-color="#ffe7a0"/><stop offset="1" stop-color="#a87a26"/></linearGradient></defs><path d="M22 7 L40 49 Q22 57 4 49 Z" fill="url(#svH)"/><path d="M17 19 L30 25 L32 31 L14 23 Z M10 33 L35 44 L37 49 L8 39 Z" fill="#2a3a86"/><path d="M4 49 Q22 57 40 49" fill="none" stroke="#ff6f9f" stroke-width="3.5" stroke-linecap="round"/><circle cx="22" cy="7" r="6.5" fill="#ff6f9f"/><circle cx="20" cy="5" r="2" fill="#ffd0e2"/></svg>`;

  /* kleine Raketen oben im Menü, selten und nur ohne große Neujahrs-Kachel im Bild */
  let skyTimer = 0;
  function himmel() {
    if (skyTimer) return;
    skyTimer = setInterval(() => {
      if (!an() || document.hidden || location.hash || still() || window.__fwAn) return;
      const nj = document.querySelector(".tile-nj");
      if (nj && nj.getBoundingClientRect().bottom > 120) return;
      const cv = document.createElement("canvas"); cv.className = "sv-sky"; document.body.appendChild(cv);
      const w = innerWidth, g = fit(cv, w, 190), b = burst(rnd(w * 0.76, w * 0.88), rnd(60, 100), rnd(44, 62), (Math.random() * 6) | 0, 0.55), t0 = performance.now();
      const step = (now) => {
        const t = (now - t0) / 1000; g.clearRect(0, 0, w, 190); g.globalCompositeOperation = "lighter";
        if (t < 0.55) { const u = 1 - Math.pow(1 - t / 0.55, 2), y = 190 - (190 - b.y) * u; g.strokeStyle = PAL[1][1]; g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); g.moveTo(b.x, y + 22 * (1 - u) + 4); g.lineTo(b.x, y); g.stroke(); }
        paint(g, b, t);
        if (t < 2.5) requestAnimationFrame(step); else cv.remove();
      };
      requestAnimationFrame(step);
    }, 6500);
  }

  /* ---- 2. Countdown-Karte auf der Startseite ---- */
  const rest = () => { const s = Math.max(0, Math.ceil((MITTERNACHT - Date.now()) / 1000)), z = (n) => String(n).padStart(2, "0"); return `${z((s / 3600) | 0)}:${z(((s / 60) | 0) % 60)}:${z(s % 60)}`; };
  function karte() {
    const d = tagB(), nach = Date.now() >= MITTERNACHT;
    const kopf = nach ? `<small>2027 ist da</small><b>Frohes neues Jahr!</b>` : d === "2026-12-31" ? `<small>Noch bis Mitternacht</small><b class="sv-cd" id="svCd">${rest()}</b>` : `<small>Silvester-Spezial</small><b>Bleigießen</b>`;
    return `<a id="svKarte" class="sv-karte" href="#bleigiessen"><span class="sv-kt">${kopf}<em>Was bringt dir 2027?</em></span><span class="sv-go">Jetzt gießen</span></a>`;
  }

  /* ---- Feuerwerk um 0 Uhr ---- */
  let gesehen = false;
  const schon = () => { if (gesehen) return true; try { return !window.__zeitVorschau && !!localStorage.getItem(KEY); } catch { return false; } };
  function feuerwerk() {
    gesehen = true; if (!window.__zeitVorschau) { try { localStorage.setItem(KEY, "1"); } catch {} }
    window.__fwAn = true;
    const el = document.createElement("button"); el.type = "button"; el.className = "sv-fw"; el.setAttribute("aria-label", "Frohes neues Jahr! Antippen zum Schließen");
    el.innerHTML = `<canvas></canvas><span class="sv-gruss"><small>ExMa-Bar wünscht</small><b>Frohes<br>neues Jahr!</b><i>2027</i></span><span class="sv-zu">Antippen zum Schließen</span>`;
    document.body.appendChild(el);
    let raf = 0;
    const zu = () => { cancelAnimationFrame(raf); clearTimeout(auto); el.remove(); window.__fwAn = false; };
    const auto = setTimeout(zu, 11000);
    el.addEventListener("click", zu);
    if (still()) return;
    const w = innerWidth, h = innerHeight, g = fit(el.firstChild, w, h), t0 = performance.now(), B = [];
    let next = 0, n = 0;
    const step = (now) => {
      const t = (now - t0) / 1000;
      if (t >= next && t < 9) { B.push(burst(rnd(w * 0.1, w * 0.9), n % 2 ? rnd(h * 0.68, h * 0.84) : rnd(h * 0.08, h * 0.22), rnd(w * 0.2, w * 0.42), n++ % 6, t + 0.6)); next += t < 1 ? 0.18 : rnd(0.28, 0.55); }
      g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
      for (const b of B) {
        const a = t - (b.t0 - 0.6);
        if (a >= 0 && a < 0.6) { const u = 1 - Math.pow(1 - a / 0.6, 2), y = h - (h - b.y) * u; g.strokeStyle = PAL[b.p][1]; g.lineWidth = 2.4; g.lineCap = "round"; g.beginPath(); g.moveTo(b.x, y + 46 * (1 - u) + 6); g.lineTo(b.x, y); g.stroke(); }
        paint(g, b, t);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  setInterval(() => {
    const cd = document.getElementById("svCd"); if (cd) cd.textContent = rest();
    const nach = Date.now() >= MITTERNACHT && tagB() <= "2027-01-01";
    if (cd && nach) { const k = document.getElementById("svKarte"); if (k) k.outerHTML = karte(); }
    if (nach && !location.hash && !document.hidden && !window.__fwAn && !schon()) feuerwerk();
  }, 500);

  /* Am Ende von buildMenu aufgerufen. true = Silvester hat die Deko übernommen. */
  function deko(app) {
    const st = state(), head = document.querySelector(".menu-head");
    if (app.dataset.deko !== st) { ["dekoGirl", "dekoSnow"].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); }); if (head) head.querySelectorAll(".deko-hut").forEach((e) => e.remove()); }
    app.dataset.deko = st;
    const alt = document.getElementById("svKarte"); if (alt) alt.remove();
    if (st !== "silvester") return false;
    app.classList.toggle("dezember", isDezember());
    if (head && !document.getElementById("dekoGirl")) {
      head.insertAdjacentHTML("afterbegin", `<div id="dekoGirl">${girlande()}</div>`);
      const logo = head.querySelector(".logo"); if (logo) logo.insertAdjacentHTML("afterend", HUT);
    }
    const grid = document.getElementById("menuGrid");
    if (grid) { const hero = grid.querySelector(".hm-hero"); if (hero) hero.insertAdjacentHTML("afterend", karte()); else grid.insertAdjacentHTML("afterbegin", karte()); }
    himmel();
    return true;
  }

  /* ---- 3. Bleigießen ---- */
  const FIG = [
    ["Krone", "M10 78 L6 26 L30 48 L50 12 L70 48 L94 26 L90 78 Z|M12 76 H88 V94 H12 Z", ["2027 regierst du die Tanzfläche. Die Theke sowieso.", "Beerpong-König 2027. Zumindest in deiner Erzählung.", "Du bekommst 2027 die Anerkennung, die du verdienst."]],
    ["Herz", "M50 90 C20 70 6 52 8 34 C10 12 40 8 50 30 C60 8 90 12 92 34 C94 52 80 70 50 90 Z", ["Dein Crush steht 2027 auch in der Schlange. Trau dich.", "Große Liebe in Sicht. Vielleicht ist es auch nur der Döner danach.", "2027 wird ein Jahr voller lieber Menschen."]],
    ["Stern", "M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36 Z", ["Klausuren bestanden. Frag nicht wie.", "Du triffst den letzten Becher. Mit geschlossenen Augen.", "Ein Wunsch von dir geht 2027 in Erfüllung."]],
    ["Schlüssel", "~M28 34 a22 22 0 1 0 0.1 0 Z M28 46 a9 9 0 1 1 -0.1 0 Z|M46 50 H96 V62 H88 V76 H78 V62 H72 V72 H62 V62 H46 Z", ["Du findest 2027 deinen Schlüssel. Meistens.", "Du verlierst 2027 nur einmal deine Jacke. Neuer Rekord.", "Eine neue Tür geht für dich auf."]],
    ["Fisch", "M6 50 C22 22 56 20 72 42 L94 24 L90 50 L94 76 L72 58 C56 80 22 78 6 50 Z", ["Du schwimmst 2027 gegen den Strom. Richtung Bar.", "Dein Gedächtnis am Donnerstagmorgen: wie ein Goldfisch.", "Du bist 2027 genau in deinem Element."]],
    ["Blitz", "M58 4 L18 56 H44 L34 96 L84 38 H56 L74 4 Z", ["Deine Abgabe kommt 2027 in letzter Sekunde. Wie immer.", "Geistesblitz in der Klausur. Leider erst beim Rausgehen.", "2027 bekommst du neue Energie."]],
    ["Cocktailglas", "M8 14 H92 L56 54 V84 H74 V94 H26 V84 H44 V54 Z", ["Dein neuer Lieblingsdrink wartet schon an der Theke.", "„Nur eine Mische“ – der erste gebrochene Vorsatz.", "Es gibt 2027 viel zum Anstoßen."]],
    ["Mond", "M62 6 C30 8 8 30 8 56 C10 82 34 96 58 94 C74 92 86 84 92 72 C66 82 40 68 40 46 C40 28 48 14 62 6 Z", ["Viele lange Nächte. Schlaf wird überbewertet.", "Deine Vorlesung um 8 sieht dich eher selten.", "Gute Träume werden 2027 wahr."]],
    ["Kleeblatt", "M50 46 C20 44 12 12 34 8 C48 6 50 22 50 30 C50 22 52 6 66 8 C88 12 80 44 50 46 C80 40 96 66 76 76 C62 82 54 64 50 50 C46 64 38 82 24 76 C4 66 20 40 50 46 Z|M47 50 H54 C54 70 60 84 68 94 L60 96 C52 84 47 68 47 50 Z", ["Glück im Spiel. Ab 4. Januar gleich im Casino testen.", "Der Dozent stellt genau das, was du gelernt hast.", "Ein richtig gutes Jahr liegt vor dir."]],
    ["Anker", "M50 4 a11 11 0 1 0 0.1 0 Z|M44 22 H56 V36 H70 V46 H56 V82 C68 80 78 72 80 62 L72 62 L86 46 L96 66 H90 C86 84 70 94 50 96 C30 94 14 84 10 66 H4 L14 46 L28 62 H20 C22 72 32 80 44 82 V46 H30 V36 H44 Z", ["Du bleibst 2027 gern mal hängen. Bis zur letzten Runde.", "„Ich geh jetzt“ sagst du noch dreimal. Und bleibst.", "Du findest 2027 deinen Ruhepol."]],
    ["Schiff", "M50 6 L82 58 H50 Z|M46 18 V58 H18 Z|M45 52 H55 V72 H45 Z|M6 66 H94 L80 90 H22 Z", ["Eine große Reise wartet. Vielleicht nur bis Glauchau.", "Deine Praxisphase segelt glatt durch.", "Du brichst 2027 zu neuen Ufern auf."]],
    ["Flasche", "M42 4 H58 V30 C58 38 70 42 70 54 V90 Q70 96 64 96 H36 Q30 96 30 90 V54 C30 42 42 38 42 30 Z", ["Du bringst 2027 die Runde mit. Sagt das Blei.", "Vorsatz: früher heim. Haltbarkeit: bis Mittwoch.", "Eine schöne Überraschung kommt auf dich zu."]]];

  const noise = (() => { const N = 64, a = Float32Array.from({ length: N * N }, Math.random); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, at = (i, j) => a[((j & 63) << 6) + (i & 63)], sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy; }; })();
  /* Figur als gegossenes Metall: Form, unruhiger Rand, Höhenprofil, Beleuchtung je Pixel */
  function metall(path) {
    const N = 300, mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return c; };
    const m = mk(), mg = m.getContext("2d", { willReadFrequently: true }); mg.translate(25, 25); mg.scale(2.5, 2.5); mg.fillStyle = "#fff"; for (const p of path.split("|")) mg.fill(new Path2D(p.replace("~", "")), p[0] === "~" ? "evenodd" : "nonzero");
    const src = mg.getImageData(0, 0, N, N).data, form = new Float32Array(N * N), s1 = rnd(0, 40);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (noise(x / 16 + s1, y / 16) - 0.5) * 13 + (noise(x / 5, y / 5 + s1) - 0.5) * 4, dy = (noise(x / 16, y / 16 + s1) - 0.5) * 13 + (noise(x / 5 + s1, y / 5) - 0.5) * 4;
      const X = Math.max(0, Math.min(N - 1, (x + dx) | 0)), Y = Math.max(0, Math.min(N - 1, (y + dy) | 0));
      form[y * N + x] = src[(Y * N + X) * 4 + 3] / 255;
    }
    /* Höhe = mehrfach weichgezeichnete Form */
    const blur = (a, r) => { const t = new Float32Array(N * N), o = new Float32Array(N * N); for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x < N; x++) { if (x + r < N) s += a[y * N + x + r]; if (x - r - 1 >= 0) s -= a[y * N + x - r - 1]; if (x >= 0) t[y * N + x] = s / (2 * r + 1); } } for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y < N; y++) { if (y + r < N) s += t[(y + r) * N + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * N + x]; if (y >= 0) o[y * N + x] = s / (2 * r + 1); } } return o; };
    const hi = blur(blur(form, 9), 7), fine = blur(form, 3);
    const out = mk(), og = out.getContext("2d"), im = og.createImageData(N, N), d = im.data;
    const H = (i, x, y) => hi[i] * 30 + fine[i] * 7 + noise(x / 30 + s1, y / 30) * 9 + noise(x / 11, y / 11 + s1) * 2.2 + noise(x / 3.2, y / 3.2) * 0.3;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x; if (form[i] <= 0.02) continue;
      let nx = H(i - 1, x - 1, y) - H(i + 1, x + 1, y), ny = H(i - N, x, y - 1) - H(i + N, x, y + 1), nz = 2.4;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const diff = cl(-nx * 0.5 - ny * 0.62 + nz * 0.55), spec = Math.pow(cl(-nx * 0.36 - ny * 0.5 + nz * 0.79), 26), env = sm(0.5 + 0.65 * Math.sin(ny * 6 + nx * 4)), warm = Math.pow(cl(nx * 0.75 + ny * 0.3 + nz * 0.3), 3);
      const b = 30 + 110 * diff + 72 * env;
      d[i * 4] = b + spec * 190 + warm * 150; d[i * 4 + 1] = b * 1.03 + spec * 190 + warm * 88; d[i * 4 + 2] = b * 1.12 + spec * 200 + warm * 30; d[i * 4 + 3] = 255 * cl(form[i] * 1.3);
    }
    og.putImageData(im, 0, 0); return out;
  }

  let zuletzt = -1, box = null;
  function oeffnen() {
    if (box) return;
    box = document.createElement("div"); box.className = "sv-bg"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Bleigießen");
    box.innerHTML = `<div class="sv-top"><div><small>Silvester-Spezial</small><h2>Bleigießen</h2></div><button type="button" class="sv-x" aria-label="Schließen">✕</button></div>
      <div class="sv-stage"><canvas></canvas></div>
      <div class="sv-text" aria-live="polite"><b>Was bringt dir 2027?</b><p>${window.DeviceMotionEvent && !DeviceMotionEvent.requestPermission ? "Tippe oder schüttle dein Handy." : "Tippe auf Blei gießen."}</p></div>
      <button type="button" class="sv-shake" hidden>📳 Schütteln einschalten</button>
      <div class="sv-btns"><button type="button" class="sv-main">Blei gießen</button><button type="button" class="sv-teil" hidden>Teilen</button></div>`;
    document.body.appendChild(box);
    const q = (s) => box.querySelector(s), cv = q("canvas"), stage = q(".sv-stage"), main = q(".sv-main"), teil = q(".sv-teil");
    let g, W, H, raf = 0, t0 = 0, fig = null, bild = null, laeuft = false, gezeigt = false, me = box;
    const size = () => { W = stage.clientWidth; H = stage.clientHeight; g = fit(cv, W, H); };
    const glow = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const metal = (x, y, rx, ry, heiss) => { const gr = g.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 1, x, y, Math.max(rx, ry)); gr.addColorStop(0, "#fff"); gr.addColorStop(0.3, "#c9d0dc"); gr.addColorStop(1, "#4c5568"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); g.fill(); if (heiss > 0) { g.globalCompositeOperation = "lighter"; glow(x, y, rx * 1.8, "255,150,60", heiss * 0.6); g.globalCompositeOperation = "source-over"; } };
    function frame(now) {
      if (box !== me) return;
      const t = now / 1000, a = laeuft || gezeigt ? t - t0 : 0;
      g.clearRect(0, 0, W, H);
      const u = Math.min(W / 340, H / 330), cx = W / 2, by = H - 70 * u - Math.max(0, H - 330 * u) * 0.3;
      /* Kerze links */
      const kx = cx - 112 * u, ky = by - 62 * u, fl = 1 + Math.sin(t * 13) * 0.07 + Math.sin(t * 29) * 0.05;
      glow(kx, ky - 16 * u, 120 * u, "255,160,70", 0.3 * fl);
      let gr = g.createLinearGradient(kx - 15 * u, 0, kx + 15 * u, 0); gr.addColorStop(0, "#8d7a58"); gr.addColorStop(0.45, "#fff0cc"); gr.addColorStop(1, "#7a6644"); g.fillStyle = gr; g.beginPath(); g.roundRect(kx - 15 * u, ky, 30 * u, by + 38 * u - ky, 5 * u); g.fill();
      g.strokeStyle = "#2a1d10"; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx, ky - 7 * u); g.stroke();
      for (const [r, c] of [[1, "255,120,30"], [0.66, "255,200,70"], [0.34, "255,250,220"]]) { g.fillStyle = `rgb(${c})`; g.beginPath(); g.moveTo(kx + Math.sin(t * 9) * 2 * u * r, ky - 8 * u - 36 * u * r * fl); g.quadraticCurveTo(kx + 13 * u * r, ky - 11 * u, kx, ky - 5 * u); g.quadraticCurveTo(kx - 13 * u * r, ky - 11 * u, kx + Math.sin(t * 9) * 2 * u * r, ky - 8 * u - 36 * u * r * fl); g.fill(); }
      /* Wasserschale */
      const sx = cx + 38 * u, sy = by - 18 * u, rx = 104 * u, ry = 26 * u;
      gr = g.createLinearGradient(sx - rx, 0, sx + rx, 0); gr.addColorStop(0, "rgba(150,190,255,.45)"); gr.addColorStop(0.3, "rgba(60,100,170,.28)"); gr.addColorStop(1, "rgba(150,190,255,.4)");
      g.fillStyle = gr; g.beginPath(); g.ellipse(sx, sy, rx, ry, 0, Math.PI, 0, true); g.bezierCurveTo(sx + rx * 0.92, sy + 58 * u, sx - rx * 0.92, sy + 58 * u, sx - rx, sy); g.fill();
      g.fillStyle = "#10275a"; g.beginPath(); g.ellipse(sx, sy, rx, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = "rgba(205,228,255,.8)"; g.lineWidth = 1.6 * u; g.stroke();
      g.strokeStyle = "rgba(255,190,110,.5)"; g.beginPath(); g.ellipse(sx - 14 * u, sy + 2 * u, rx * 0.55, ry * 0.45, 0, 1.6, 3.6); g.stroke();
      /* Löffel: schmilzt (0–1,3 s), kippt, Tropfen fällt (1,3–1,8 s) */
      const schmelz = laeuft ? sm(a / 1.2) : 0, kipp = laeuft ? sm((a - 1.15) / 0.3) : 0, weg = gezeigt || a > 1.75;
      const lx = kx + 8 * u + kipp * 96 * u + (laeuft ? sm((a - 0.9) / 0.5) * 18 * u : 0), ly = ky - 62 * u - (laeuft ? sm((a - 0.9) / 0.5) * 34 * u : 0);
      if (!gezeigt) {
        g.save(); g.translate(lx, ly); g.rotate(kipp * 0.75);
        gr = g.createLinearGradient(0, -12 * u, 0, 16 * u); gr.addColorStop(0, "#eef1f6"); gr.addColorStop(1, "#5a6273");
        g.strokeStyle = gr; g.lineWidth = 6 * u; g.lineCap = "round"; g.beginPath(); g.moveTo(-22 * u, 1 * u); g.quadraticCurveTo(-50 * u, -10 * u, -82 * u, -4 * u); g.stroke();
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 3 * u, 26 * u, 12 * u, 0, 0, Math.PI); g.fill(); g.fillStyle = "#2b3242"; g.beginPath(); g.ellipse(0, 3 * u, 26 * u, 6 * u, 0, 0, TAU); g.fill();
        if (!weg) metal(0, -3 * u + 4 * u * schmelz, (13 + 8 * schmelz) * u, (11 - 7 * schmelz) * u, laeuft ? schmelz : 0.15);
        g.restore();
      }
      if (laeuft && a > 1.35 && a < 1.8) { const p = (a - 1.35) / 0.45, x = lx + 16 * u + p * 6 * u, y = ly + 14 * u + (sy - ly - 14 * u) * p * p; metal(x, y, 8 * u, (9 + 9 * p) * u, 0.9); }
      /* Platsch: Ringe, Spritzer, Dampf */
      if (laeuft && a > 1.8 && a < 3.2) {
        const p = a - 1.8, px = lx + 22 * u;
        for (let i = 0; i < 3; i++) { const q2 = p * 1.2 - i * 0.18; if (q2 > 0 && q2 < 1) { g.strokeStyle = `rgba(210,232,255,${1 - q2})`; g.lineWidth = 2 * u; g.beginPath(); g.ellipse(px, sy, q2 * 60 * u, q2 * 16 * u, 0, 0, TAU); g.stroke(); } }
        if (p < 0.55) for (let i = 0; i < 16; i++) { const an2 = -Math.PI * (0.1 + (i / 15) * 0.8), v = (90 + (i * 37) % 60) * u; metal(px + Math.cos(an2) * v * p, sy + Math.sin(an2) * v * p * 1.8 + 260 * u * p * p, 2.2 * u, 2.2 * u, 0); }
        for (let i = 0; i < 9; i++) { const q2 = p - i * 0.07; if (q2 > 0 && q2 < 1) glow(px + Math.sin(i * 2.1) * 26 * u * q2, sy - q2 * 90 * u, (14 + q2 * 30) * u, "220,230,245", (1 - q2) * 0.28); }
      }
      /* Figur steigt aus dem Wasser */
      if (bild && (gezeigt || a > 2.3)) {
        const p = gezeigt ? 1 : sm((a - 2.3) / 0.9), gross = Math.min(W * 0.66, H * 0.64), y = sy - (sy - H * 0.36) * p, s = gross * (0.3 + 0.7 * p);
        glow(cx, y, s * 0.75, "255,205,120", 0.22 * p);
        g.save(); g.translate(cx, y + Math.sin(t * 1.6) * 3); g.rotate(Math.sin(t * 0.9) * 0.05); g.drawImage(bild, -s / 2, -s / 2, s, s); g.restore();
        for (let i = 0; i < 6; i++) { const q2 = (t * 0.6 + i / 6) % 1, x = cx + Math.cos(i * 2.4) * s * 0.46, yy = y + Math.sin(i * 4.1) * s * 0.4; g.fillStyle = `rgba(255,240,200,${Math.sin(q2 * Math.PI) * p})`; const r = 5 * u * Math.sin(q2 * Math.PI); g.beginPath(); g.moveTo(x, yy - r * 1.8); g.quadraticCurveTo(x, yy, x + r * 1.8, yy); g.quadraticCurveTo(x, yy, x, yy + r * 1.8); g.quadraticCurveTo(x, yy, x - r * 1.8, yy); g.quadraticCurveTo(x, yy, x, yy - r * 1.8); g.fill(); }
        if (p >= 1 && !gezeigt) fertig();
      }
      raf = requestAnimationFrame(frame);
    }
    function fertig() {
      laeuft = false; gezeigt = true;
      if (typeof Badges !== "undefined") Badges.unlock("bleigiesser");
      q(".sv-text").innerHTML = `<b>${fig[0]}</b><p>${fig[2]}</p>`; main.textContent = "Nochmal gießen"; main.disabled = false; teil.hidden = false;
    }
    function giessen() {
      if (laeuft) return;
      let i; do { i = (Math.random() * FIG.length) | 0; } while (i === zuletzt); zuletzt = i; const F = FIG[i]; fig = [F[0], F[1], F[2][(Math.random() * F[2].length) | 0]];
      laeuft = true; gezeigt = false; main.disabled = true; teil.hidden = true; main.textContent = "Es zischt …";
      q(".sv-text").innerHTML = "<b>…</b><p>Das Blei schmilzt.</p>";
      bild = null; setTimeout(() => { bild = metall(fig[1]); }, 30);
      t0 = performance.now() / 1000;
      if (still()) { bild = metall(fig[1]); fertig(); }
    }
    /* Schütteln: iPhones fragen erst nach einem Tipp */
    let gefragt = false;
    const schuettel = (e) => { const c = e.accelerationIncludingGravity; if (c && Math.hypot(c.x || 0, c.y || 0, c.z || 0) > 24) giessen(); };
    const horchen = () => { if (gefragt) return; gefragt = true; const D = window.DeviceMotionEvent; if (!D) return; if (D.requestPermission) D.requestPermission().then((r) => { if (r === "granted" && box === me) addEventListener("devicemotion", schuettel); }).catch(() => {}); else addEventListener("devicemotion", schuettel); };
    const D = window.DeviceMotionEvent, sh = q(".sv-shake");
    if (D && D.requestPermission) { sh.hidden = false; sh.addEventListener("click", () => { horchen(); sh.hidden = true; q(".sv-text p").textContent = "Jetzt tippen oder schütteln."; }); }
    else horchen();
    main.addEventListener("click", giessen);
    stage.addEventListener("click", giessen);
    teil.addEventListener("click", () => {
      const text = `Mein Bleigießen für 2027: ${fig[0]} – ${fig[2]} 🎆`, url = location.origin + location.pathname + "#bleigiessen";
      if (navigator.share) navigator.share({ title: "ExMa Bar", text, url }).catch(() => {});
      else window.open(`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`, "_blank", "noopener");
    });
    q(".sv-x").addEventListener("click", () => { goBack(""); });
    addEventListener("resize", size);
    box.sv_zu = () => { cancelAnimationFrame(raf); removeEventListener("resize", size); removeEventListener("devicemotion", schuettel); };
    size(); raf = requestAnimationFrame(frame);
  }
  const schliessen = () => { if (box) { box.sv_zu(); box.remove(); box = null; } };
  /* Aus routeInner: true = Route gehört zum Bleigießen */
  function route(id) {
    if (id !== "bleigiessen") { schliessen(); return false; }
    if (!an()) { location.replace("#"); return true; }
    oeffnen(); return true;
  }
  return { state, deko, route, FIG, metall };
})();
