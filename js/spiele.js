/* ================= Beerpong-Spiel ================= */
const Game = (() => {
  const cv = $("bpCanvas"), ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, running = false, raf = 0;
  let cups = [], ball = null, particles = [], pending = [];
  let throwsInRound = 0, round = 1, cleared = 0, misses = 0, tStart = 0, tEnd = 0, over = false, swipe = null, helpShown = true, xlUsed = false;
  /* Zu zweit (ein Handy, abwechselnd): P[i].cups = Becher von Spieler i; wer dran ist (turn), wirft auf die Becher des anderen */
  let mode = 1, P = null, turn = 0, starter = 0, phase = "normal", busy = false, names2 = ["", ""], hadOT = false;
  const two = () => mode === 2;
  const OWN_Z = -.03;   /* Tiefe des vordersten eigenen Bechers (0 = Tischkante unten) */
  const HELP1 = $("bpHelp").innerHTML;
  const K = 1.0;                       /* Perspektive (kleiner = Becher hinten größer) */
  const D = 0.24, DZ = 0.085;          /* Abstand der Becher */
  const R = 0.115, RZ = 0.042;         /* Trefferradius eines Bechers (Tischkoordinaten) */

  const scale = (z) => 1 / (1 + K * z);
  const geo = () => ({ cx: W / 2, yN: H * .9, yF: H * .3, w0: W * 1.0 });
  function proj(x, z, h = 0) {
    const g = geo(), s = scale(z), s1 = scale(1);
    const y = g.yN - (g.yN - g.yF) * (1 - s) / (1 - s1);
    return { x: g.cx + x * g.w0 * s, y: y - h * H * .32 * s, s };
  }
  function rackArr(pal = 0) {
    const a = [];
    [[4, .95], [3, .95 - DZ], [2, .95 - 2 * DZ], [1, .95 - 3 * DZ]].forEach(([n, z]) => {
      for (let k = 0; k < n; k++) a.push({ x: (k - (n - 1) / 2) * D, z, hits: 0, id: Math.random(), pal });
    });
    return a;
  }
  function rack() { cups = rackArr(0); reracked = false; }
  /* Neu aufstellen: einmal pro Pyramide, bei genau 4 (Raute), 3 (Dreieck) oder 2 (Linie) übrigen Bechern */
  let reracked = false;
  const SHAPES = {
    4: { name: "Raute!",   pos: (zc) => [[0, zc + DZ * 1.15], [-D * .62, zc], [D * .62, zc], [0, zc - DZ * 1.15]] },
    3: { name: "Dreieck!", pos: (zc) => [[-D * .55, zc + DZ * .6], [D * .55, zc + DZ * .6], [0, zc - DZ * .6]] },
    2: { name: "Linie!",   pos: (zc) => [[0, zc + DZ * .75], [0, zc - DZ * .75]] }
  };
  /* Zu zweit: einmal pro Spiel und Spieler die gegnerischen Becher zusammenstellen lassen */
  const SHAPES2 = {
    ...SHAPES,
    6: { name: "Dreieck!", pos: (zc) => [[-D, zc + DZ], [0, zc + DZ], [D, zc + DZ], [-D / 2, zc], [D / 2, zc], [0, zc - DZ]] },
    1: { name: "Mitte!", pos: (zc) => [[0, zc]] }
  };
  const SHAPE_LBL = { 6: "Dreieck", 4: "Raute", 3: "Dreieck", 2: "Linie", 1: "Mitte" };
  const canRerack = () => two() && P && !over && !busy && !ball && throwsInRound === 0 && !P[turn].rr && phase !== "ot" && !!SHAPES2[cups.length]
    && !(cups.length === 1 && Math.abs(cups[0].x) < .01);
  function rerack2() {
    if (!canRerack()) return;
    const sh = SHAPES2[cups.length], pos = sh.pos(.87);
    P[turn].rr = true;
    cups.forEach((c, i) => { c.tx = pos[i][0]; c.tz = pos[i][1]; c.anim = 1; });
    toast(sh.name); hud();
  }
  function rerack() {
    const shape = SHAPES[cups.length];
    if (!shape || reracked) return;
    reracked = true;
    const pos = shape.pos(.87);
    cups.forEach((c, i) => { c.tx = pos[i][0]; c.tz = pos[i][1]; c.anim = 1; });
    toast(shape.name);
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tableCv = null; XM = isDezember();
  }
  const fmt = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  function hud() {
    if (two()) {
      $("bpL1").textContent = P[0].name; $("bpCups").textContent = P[0].made;
      $("bpL2").textContent = phase === "ot" ? "Golden Goal" : phase === "reb" ? "Nachwurf" : "Runde"; $("bpTime").textContent = round;
      $("bpL3").textContent = P[1].name; $("bpRound").textContent = P[1].made;
      $("bpS1").classList.toggle("on", turn === 0); $("bpS3").classList.toggle("on", turn === 1);
      const rr = $("bpRerack"), ok = canRerack();
      rr.hidden = !ok; if (ok) rr.textContent = `Becher stellen: ${SHAPE_LBL[cups.length]} · 1×`;
    } else {
      $("bpCups").textContent = cleared;
      $("bpRound").textContent = round;
      $("bpRerack").hidden = true;
    }
    $("bpTwo").hidden = two() || !helpShown || round > 1 || throwsInRound > 0 || over;
    [...$("bpThrows").children].forEach((i, k) => i.classList.toggle("used", k < throwsInRound));
    [...$("bpMiss").children].forEach((i, k) => i.classList.toggle("on", k < misses));
  }
  function toast(t) { const el = $("bpToast"); el.textContent = t; el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); }
  function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch {} }

  /* ---------- Wurf ---------- */
  function start(e) {
    if (over || ball || busy || e.target.closest("button")) return;
    swipe = { x0: e.clientX, y0: e.clientY, pts: [[e.clientX, e.clientY, performance.now()]] };
  }
  /* Fingerpunkte der letzten 0,3 s sammeln (inkl. zusammengefasster Zwischenpunkte) – die Geschwindigkeit wird
     immer über die letzten 0,18 s gemessen, egal wie viele Punkte das Handy gerade liefert (60/120 Hz, Animationen) */
  const SWIPE_MS = 180;
  function move(e) {
    if (!swipe) return;
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
    const now = performance.now();
    evs.forEach((c) => swipe.pts.push([c.clientX, c.clientY, c.timeStamp && Math.abs(c.timeStamp - now) < 1000 ? c.timeStamp : now]));
    while (swipe.pts.length > 2 && swipe.pts[swipe.pts.length - 1][2] - swipe.pts[1][2] > 300) swipe.pts.shift();
  }
  function end(e) {
    if (!swipe) return;
    const sw = swipe; swipe = null;
    const r = cv.getBoundingClientRect();
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (dy > -30) return;
    const b = sw.pts[sw.pts.length - 1];
    const a = sw.pts.find((q) => b[2] - q[2] <= SWIPE_MS) || sw.pts[0];
    const dt = Math.max(16, b[2] - a[2]);
    const v = Math.hypot(b[0] - a[0], b[1] - a[1]) / dt * 1000 / H;   /* Bildschirmhöhen pro Sekunde */
    let zl = speedToDepth(v);
    /* Zielen: Richtung der Wischbewegung auf Höhe der Landetiefe verlängern */
    const p0 = proj(0, 0, .55);
    const yT = proj(0, Math.min(zl, 1)).y;
    const xs = p0.x + dx * (yT - p0.y) / dy;
    const g = geo();
    const xl = (xs - g.cx) / (g.w0 * scale(Math.min(zl, 1)));
    launch(xl, zl);
    if (helpShown) { $("bpHelp").classList.add("hide"); helpShown = false; }
  }

  /* Wurfgefühl: Tempo (Bildschirmhöhen pro Sekunde) -> Landetiefe. Im Becherbereich etwas weniger empfindlich. */
  function speedToDepth(v) {
    const pts = [[0, .05], [.7, .3], [1.4, .7], [2.6, 1.08], [4, 1.5]];
    for (let i = 1; i < pts.length; i++) {
      if (v <= pts[i][0]) { const [a0, b0] = pts[i - 1], [a1, b1] = pts[i]; return b0 + (b1 - b0) * (v - a0) / (a1 - a0); }
    }
    return 1.5;
  }
  /* Becherhöhe in Höheneinheiten (passend zur Zeichnung) */
  const cupH = () => geo().w0 * D * .92 * 1.15 / (H * .32);
  function cupShape(c) {
    const p = proj(c.x, c.z), w = geo().w0 * D * .92 * p.s, h = w * 1.15;
    return { p, w, h, ex: p.x, ey: p.y - h + w * .04, rx: w * .38, ry: w * .2, rimRx: w / 2, rimRy: w * .26 };
  }
  function traj(b, t) {
    const x = b.xl * t, z = b.zl * t;
    const h = .55 * (1 - t) + b.apex * 4 * t * (1 - t);
    return { x, z, h };
  }
  function launch(xl, zl) {
    ball = { xl, zl, t: 0, dur: 600 + Math.min(zl, 1.2) * 240, apex: 1.25 * (.55 + Math.min(zl, 1.2) * .5), phase: "fly", checked: false, x: 0, z: 0, h: .55, k: 0 };
  }
  function rimHop(b, at, cup, prev, cur) {
    /* Geschwindigkeit beim Aufprall aus der Flugbahn bestimmen */
    const durS = b.dur / 1000, tc = Math.min(1, b.t);
    const vxIn = b.xl / durS, vzIn = b.zl / durS;
    const vhIn = (-.55 + b.apex * 4 * (1 - 2 * tc)) / durS;
    const g = 8 * b.apex / (durS * durS);
    /* vom Becher weg abprallen (Richtung Becherrand nach außen) */
    let nx = (at.x - cup.x) / R, nz = (at.z - cup.z) / RZ;
    const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    const kick = .9 + Math.random() * .5;
    Object.assign(b, at, {
      phase: "hop", k: 0, g,
      vx: vxIn * .35 + nx * R * 1.6 * kick,
      vz: vzIn * .35 + nz * RZ * 2.2 * kick,
      vh: Math.abs(vhIn) * (.45 + Math.random() * .12)
    });
    toast("Bounce!");
    buzz(20);
  }
  /* Prüfen, sobald der Ball beim Herunterfallen die Höhe des Becherrands erreicht */
  function checkRim(pos) {
    const hc = cupH();
    const br = ballR(pos.z);
    const list = [...cups].sort((a, b) => Math.abs(a.z - pos.z) - Math.abs(b.z - pos.z));
    for (const c of list) {
      const sh = cupShape(c), bp = proj(pos.x, pos.z, hc);
      const dBeer = ((bp.x - sh.ex) / sh.rx) ** 2 + ((bp.y - sh.ey) / sh.ry) ** 2;
      if (dBeer <= 1) return { type: "hit", cup: c };   /* Ballmitte über dem Bier: mehr als die Hälfte trifft */
      const dRim = ((bp.x - sh.ex) / (sh.rimRx + br)) ** 2 + ((bp.y - sh.ey) / (sh.rimRy + br * .5)) ** 2;
      if (dRim <= 1) return { type: "rim", cup: c, side: Math.sign(bp.x - sh.ex) || 1, front: bp.y > sh.ey };
    }
    return null;
  }
  /* Zu zweit: Ball setzt vor den Bechern auf dem Tisch auf und springt weiter (Bouncer = 2 Becher) */
  function tableBounce(b) {
    const durS = b.dur / 1000, g = 8 * b.apex / (durS * durS);
    const vhIn = (-.55 - 4 * b.apex) / durS;
    Object.assign(b, traj(b, 1), { phase: "hop", tb: true, k: 0, g, h: 0, vx: b.xl / durS * .8, vz: b.zl / durS * .8, vh: Math.abs(vhIn) * .62 });
    buzz(15);
  }
  function registerHit(hit, bounced, table) {
    hit.hits++;
    if (two() && table) hit.bouncer = (hit.bouncer || 0) + 1;
    misses = 0;
    const sh = cupShape(hit);
    for (let i = 0; i < 18; i++) particles.push({ x: sh.ex, y: sh.ey, vx: (Math.random() - .5) * 4, vy: -Math.random() * 5 - 1, life: 1, c: i % 2 ? "#ffd27a" : "#fff" });
    toast(two() ? (hit.hits >= 2 ? "Bombe!" : table ? "Bouncer! +2" : bounced ? "Vom Rand rein!" : "Treffer!")
      : hit.hits === 2 ? "Doppelt! +2" : bounced ? "Bounce-Treffer!" : "Treffer!");
    buzz(hit.hits === 2 ? [30, 40, 60] : 40);
    throwsInRound++; hud();
  }
  function registerMiss(rim) {
    misses++;
    if (rim) toast("Vom Rand!");
    else if (misses >= 2) toast("Daneben!");
    throwsInRound++; hud();
  }
  /* Becherwand: Liegt der Ball unterhalb des Becherrands im Becher-Grundriss, prallt er seitlich ab */
  const WALL = .125;
  function wallCup(x, z) {
    for (const c of cups) if (!c.dying && Math.hypot(x - c.x, (z - c.z) * 2.45) < WALL) return c;
    return null;
  }
  function wallBounce(b, c) {
    let nx = b.x - c.x, nz = (b.z - c.z) * 2.45; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    /* Ball an den Rand der Wand zurücksetzen und weg vom Becher abprallen lassen */
    b.x = c.x + nx * WALL * 1.001; b.z = c.z + nz * WALL * 1.001 / 2.45;
    Object.assign(b, { phase: "bounce", k: 0, vx: nx * .35 + (Math.random() - .5) * .1, vz: nz * .14 - .05, vh: .25 + Math.random() * .2, h: Math.max(b.h, .02) });
    registerMiss(false); buzz(12);
  }
  /* Ball unterhalb des Rands steckt in einer Becherwand: nach außen schieben, Bewegung in den Becher hinein umkehren */
  function pushOut(b) {
    if (b.h >= cupH()) return;
    const c = wallCup(b.x, b.z); if (!c) return;
    let nx = b.x - c.x, nz = (b.z - c.z) * 2.45; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    b.x = c.x + nx * WALL * 1.001; b.z = c.z + nz * WALL * 1.001 / 2.45;
    /* zwischen zwei Bechern eingeklemmt: Ball bleibt oben auf den Rändern liegen */
    if (wallCup(b.x, b.z)) { b.h = cupH(); b.vh = 0; b.vx = 0; b.vz = 0; return; }
    const vn = (b.vx || 0) * nx + (b.vz || 0) * 2.45 * nz;
    if (vn < 0) { b.vx -= 1.4 * vn * nx; b.vz -= 1.4 * vn * nz / 2.45; }
  }
  const ballR = (z) => Math.max(3, W * .034 * scale(Math.min(Math.max(z, 0), 1.6)) * 1.5);

  function stepBall(dt) {
    const b = ball;
    if (b.phase === "fly") {
      const prev = traj(b, b.t);
      b.t += dt / b.dur;
      const cur = traj(b, Math.min(b.t, 1));
      const hc = cupH();
      if (!b.checked && b.t > .5 && prev.h > hc && cur.h <= hc) {
        b.checked = true;
        const f = (prev.h - hc) / (prev.h - cur.h);
        const at = { x: prev.x + (cur.x - prev.x) * f, z: prev.z + (cur.z - prev.z) * f, h: hc };
        const res = checkRim(at);
        if (res && res.type === "hit") {
          Object.assign(b, at, { phase: "cup", cup: res.cup, k: 0 });
          registerHit(res.cup); return;
        }
        if (res && res.type === "rim") { rimHop(b, at, res.cup, prev, cur); return; }
      }
      Object.assign(b, cur);
      if (b.checked && b.h < cupH()) { const w = wallCup(b.x, b.z); if (w) { wallBounce(b, w); return; } }
      /* Ball landet auf dem Tisch: kein Abprallen, er bleibt liegen */
      if (b.t >= 1) {
        if (two() && !b.tb && b.zl > .05 && b.zl < 1) { tableBounce(b); return; }
        Object.assign(b, { phase: "drop", k: 0, vx: b.xl * .15, vz: .25, vh: 0, h: 0 }); registerMiss(false);
      }
      return;
    }
    /* Einmaliger Hüpfer nach Kontakt mit dem Becherrand – kann danach noch in einen Becher fallen */
    if (b.phase === "hop") {
      const s = dt / 1000, hc = cupH();
      const prev = { x: b.x, z: b.z, h: b.h };
      b.x += b.vx * s; b.z += b.vz * s; b.vh -= b.g * s; b.h += b.vh * s;
      if (b.vh < 0 && prev.h > hc && b.h <= hc) {
        const f = (prev.h - hc) / (prev.h - b.h);
        const at = { x: prev.x + (b.x - prev.x) * f, z: prev.z + (b.z - prev.z) * f, h: hc };
        const res = checkRim(at);
        if (res && res.type === "hit") { Object.assign(b, at, { phase: "cup", cup: res.cup, k: 0 }); registerHit(res.cup, true, b.tb); return; }
        if (res && res.type === "rim") {   /* zweiter Randkontakt: kein weiterer Bounce, Ball ist weg */
          Object.assign(b, at, { phase: "bounce", k: 0, vx: res.side * (.3 + Math.random() * .2), vz: res.front ? -.2 : .3, vh: .9 });
          registerMiss(true); return;
        }
      }
      if (b.h < hc) { const w = wallCup(b.x, b.z); if (w) { wallBounce(b, w); return; } }
      if (b.h <= 0) { Object.assign(b, { phase: "drop", k: 0, h: 0, vh: 0, vx: b.vx * .3, vz: b.vz * .3 }); registerMiss(false); }
      return;
    }
    const s = dt / 1000;
    b.k += s;
    if (b.phase === "cup") {
      b.x = b.cup.x; b.z = b.cup.z; b.h = cupH() - b.k * .9;
      if (b.k > .35) b.phase = "gone";
      return;
    }
    if (b.phase === "bounce") {   /* fällt vom Rand herunter, auf dem Tisch kein weiteres Abprallen */
      b.x += b.vx * s; b.z += b.vz * s; b.h += b.vh * s; b.vh -= 6 * s;
      pushOut(b);
      if (b.h === cupH() && !b.vx && !b.vz) b.vh = 0;
      if (b.h < 0) { b.h = 0; b.vh = 0; b.vx *= .5; b.vz *= .5; }
      if (b.k > .8) b.phase = "gone";
    }
    if (b.phase === "drop") {
      b.x += b.vx * s; b.z += b.vz * s; b.vx *= .9; b.vz *= .9;
      pushOut(b);
      if (b.k > .45) b.phase = "gone";
    }
  }

  /* Welche Becher fliegen raus: getroffene + bei Doppeltreffer (Bombe) die nächsten n + bei Bouncer der nächste */
  function removalSet(list, bombN) {
    const rm = new Set(list.filter((c) => c.hits > 0));
    const near = (c, n) => list.filter((o) => o !== c && !rm.has(o))
      .sort((a, b) => Math.hypot(a.x - c.x, (a.z - c.z) * 2.5) - Math.hypot(b.x - c.x, (b.z - c.z) * 2.5))
      .slice(0, n).forEach((o) => rm.add(o));
    list.filter((c) => c.hits >= 2).forEach((c) => near(c, bombN));
    list.filter((c) => c.bouncer).forEach((c) => near(c, c.bouncer));
    return rm;
  }
  function endRound() {
    /* Treffer werden nach den 2 Würfen der Runde abgeräumt */
    let remove = removalSet(cups, 2);
    remove.forEach((c) => { c.dying = 1; });
    cleared += remove.size; Badges.tally("bp", remove.size);
    Badges.bp(cleared, performance.now() - tStart, [...remove].some((c) => c.moving));
    setTimeout(() => {
      cups = cups.filter((c) => !remove.has(c));
      cups.forEach((c) => { c.hits = 0; });
      if (cups.length === 0) { toast("Neue Pyramide!"); rack(); }
      else if (cups.length === 1) cups[0].moving = true;
      else rerack();
      throwsInRound = 0; misses = 0; round++;
      hud();
    }, remove.size ? 450 : 0);
  }

  /* ---------- Zu zweit: Ablauf ---------- */
  function afterBall2() {
    const allGone = cups.length > 0 && removalSet(cups, 3).size >= cups.length;
    if (throwsInRound >= 2 || allGone) endTurn2(); else hud();
  }
  function endTurn2() {
    const th = turn, list = cups, rm = removalSet(list, 3);
    const hitCups = list.filter((c) => c.hits > 0);
    const ballsBack = throwsInRound >= 2 && hitCups.length === 2 && hitCups.every((c) => c.hits === 1);
    rm.forEach((c) => { c.dying = 1; });
    P[th].made += rm.size;
    busy = true; hud();
    setTimeout(() => {
      const rest = list.filter((c) => !rm.has(c));
      rest.forEach((c) => { c.hits = 0; c.bouncer = 0; });
      P[1 - th].cups = rest; cups = rest;
      throwsInRound = 0; busy = false;
      if (!rest.length) return cleared2(th);
      if (ballsBack) { toast("Balls back!"); buzz([30, 40, 30]); help2(); hud(); return; }
      if (phase === "reb") return finish2(1 - th);   /* Nachwurf nicht geschafft */
      turn = 1 - turn; if (turn === starter) round++;
      cups = P[1 - turn].cups;
      showTurn2();
    }, rm.size ? 450 : 0);
  }
  /* Spieler th hat alle Becher des anderen getroffen */
  function cleared2(th) {
    const o = 1 - th;
    if (phase === "ot") return finish2(th);   /* Golden Goal: wer in der Verlängerung zuerst trifft, gewinnt – kein Nachwurf */
    if (phase === "reb") {   /* Nachwurf geschafft: Verlängerung mit je 1 Becher (Golden Goal) */
      phase = "ot"; hadOT = true;
      P.forEach((p, i) => { p.cups = [{ x: 0, z: .87, hits: 0, id: Math.random(), pal: i }]; });
      turn = o; cups = P[1 - turn].cups;
      buzz([40, 40, 40, 40, 80]);
      return showTurn2("Golden Goal!", `Nachwurf geschafft! Jeder hat noch 1 Becher – wer zuerst trifft, gewinnt. Kein Nachwurf mehr. ${P[turn].name} beginnt.`);
    }
    phase = "reb"; turn = o; cups = P[1 - turn].cups;
    buzz([60, 40, 60]);
    showTurn2("Nachwurf!", `${P[th].name} hat alle Becher getroffen. ${P[o].name} muss jetzt die letzten ${cups.length === 1 ? "Becher" : cups.length + " Becher"} treffen, sonst ist das Spiel vorbei.`);
  }
  function help2() {
    $("bpHelp").innerHTML = `<b>${esc(P[turn].name)}, du bist dran</b>Wisch nach oben, um zu werfen.<br>${phase === "reb" ? "Nachwurf: alle restlichen Becher treffen" : "2 Würfe · beide in verschiedene Becher = Balls back"}`;
    helpShown = true; $("bpHelp").classList.remove("hide");
  }
  function showTurn2(title, text) {
    hud();
    const box = $("bpOver"), p = P[turn], o = P[1 - turn];
    box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="${esc(p.name)} ist dran">
        <p class="bp-kick">${esc(title || (phase === "ot" ? "Golden Goal" : `Runde ${round}`))}</p>
        <h3 class="pl${turn}">${esc(p.name)}</h3>
        <p class="bp-turn-t">${esc(text || `ist dran und wirft auf die Becher von ${o.name}. Handy weitergeben!`)}</p>
        <small class="bp-vs-l">Getroffene Becher</small>
        <div class="bp-vs"><span>${esc(P[0].name)}</span><b>${P[0].made}</b><b>:</b><b>${P[1].made}</b><span>${esc(P[1].name)}</span></div>
        <button class="primary wide" id="bpGo" type="button">Los geht’s</button>
      </div>`;
    $("bpGo").addEventListener("click", () => { box.hidden = true; box.innerHTML = ""; help2(); hud(); });
  }
  function finish2(w) {
    over = true; buzz([80, 60, 120]);
    const box = $("bpOver"); box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Spielende">
        <p class="bp-kick">🏆 Gewonnen${hadOT ? " per Golden Goal" : ""}</p>
        <h3 class="pl${w}">${esc(P[w].name)}</h3>
        <small class="bp-vs-l" style="margin-top:10px">Getroffene Becher</small>
        <div class="bp-vs"><span>${esc(P[0].name)}</span><b>${P[0].made}</b><b>:</b><b>${P[1].made}</b><span>${esc(P[1].name)}</span></div>
        <div class="row2"><button class="ghost" id="bpDone2" type="button">Schließen</button><button class="primary" id="bpRev" type="button">Revanche</button></div>
      </div>`;
    $("bpDone2").addEventListener("click", exitGame);
    $("bpRev").addEventListener("click", () => draw2());
  }
  function setup2() {
    over = true;
    const box = $("bpOver"); box.hidden = false;
    const n1 = names2[0] || playerName() || "";
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Beerpong zu zweit">
        <h3>Zu zweit</h3>
        <p class="bp-turn-t" style="margin-bottom:4px">Ein Handy, ihr wechselt euch ab.</p>
        <label class="bp-pl pl0"><i></i><input id="bpN1" maxlength="14" autocomplete="off" placeholder="Spieler 1" value="${esc(n1)}" aria-label="Name Spieler 1"></label>
        <label class="bp-pl pl1"><i></i><input id="bpN2" maxlength="14" autocomplete="off" placeholder="Spieler 2" value="${esc(names2[1])}" aria-label="Name Spieler 2"></label>
        <ul class="bp-rules">
          <li>Pro Runde <b>2 Würfe</b>, wer beginnt, wird ausgelost.</li>
          <li>Beide Bälle in <b>verschiedene</b> Becher: <b>Balls back</b>.</li>
          <li>Beide in <b>denselben</b> Becher: <b>Bombe</b>, der Becher und 3 daneben fliegen raus.</li>
          <li>Ball springt vorher auf dem Tisch auf: <b>Bouncer</b>, zählt 2 Becher.</li>
          <li>Einmal pro Spiel darfst du die Becher des anderen <b>neu stellen</b> lassen.</li>
          <li>Wer zuerst alle Becher trifft, gewinnt – der andere hat aber noch einen <b>Nachwurf</b>. Schafft er alle, gibt’s je 1 Becher und <b>Golden Goal</b>: wer zuerst trifft, gewinnt.</li>
        </ul>
        <div class="row2"><button class="ghost" id="bpSolo" type="button">Allein spielen</button><button class="primary" id="bpLos" type="button">Auslosen</button></div>
      </div>`;
    $("bpSolo").addEventListener("click", () => { navReplace = true; location.replace("#beerpong"); });
    $("bpLos").addEventListener("click", () => {
      names2 = [$("bpN1").value.trim().replace(/\s+/g, " ").slice(0, 14) || "Spieler 1", $("bpN2").value.trim().replace(/\s+/g, " ").slice(0, 14) || "Spieler 2"];
      if (names2[0] === names2[1]) names2[1] += " 2";
      draw2();
    });
  }
  /* Auslosen mit kurzer Animation, dann geht’s los */
  function draw2(forced) {
    over = true; ball = null; particles = []; busy = false;
    const box = $("bpOver"); box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Auslosen">
        <p class="bp-kick">🎲 Wer fängt an?</p>
        <div class="bp-draw"><span class="pl0">${esc(names2[0])}</span><span class="pl1">${esc(names2[1])}</span></div>
      </div>`;
    const sp = box.querySelectorAll(".bp-draw span");
    const win = forced != null ? forced : (Math.random() < .5 ? 0 : 1);
    const steps = 9 + win + (reduceMotion ? 0 : 2);   /* letzter Schritt landet auf dem Gewinner */
    let k = 0;
    const tick = () => {
      const cur = k % 2; sp.forEach((e, i) => e.classList.toggle("on", i === cur)); buzz(8);
      if (k >= steps - 1 && cur === win) { setTimeout(() => start2(win), 650); return; }
      k++; setTimeout(tick, 70 + k * k * 3);
    };
    tick();
  }
  function start2(first) {
    P = names2.map((n, i) => ({ name: n, cups: rackArr(i), made: 0, rr: false }));
    starter = turn = first; phase = "normal"; hadOT = false; round = 1; throwsInRound = 0; misses = 0; over = false; busy = false; ball = null;
    cups = P[1 - turn].cups;
    showTurn2("Ausgelost!", `beginnt und wirft auf die Becher von ${P[1 - turn].name}.`);
  }

  /* ---------- Zeichnen ---------- */
  /* Der Tisch ändert sich nie: einmal in ein Zwischenbild zeichnen, danach nur noch kopieren (spart viel Rechenzeit) */
  let tableCv = null, XM = false;
  function drawTable() {
    if (!tableCv || tableCv.width !== cv.width || tableCv.height !== cv.height) {
      tableCv = document.createElement("canvas");
      tableCv.width = cv.width; tableCv.height = cv.height;
      const tc = tableCv.getContext("2d"); tc.setTransform(dpr, 0, 0, dpr, 0, 0);
      (XM ? paintTableXm : paintTable)(tc);
    }
    ctx.drawImage(tableCv, 0, 0, W, H);
    if (XM) drawSnowXm();
  }
  /* ===== Dezember: Winternacht, verschneite Tannen, Lichterkette um den Tisch ===== */
  function paintTableXm(ctx) {
    const g = geo();
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#09142a"); bg.addColorStop(.44, "#1a3560"); bg.addColorStop(.62, "#7a2f4a"); bg.addColorStop(1, "#09142a");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    /* Sterne */
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 70; i++) { ctx.globalAlpha = .25 + rnd() * .6; ctx.beginPath(); ctx.arc(rnd() * W, rnd() * (g.yF - H * .08), .5 + rnd() * 1.1, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    /* Wintersonne am Horizont (gleiche Form wie sonst, warme Farben) */
    const sun = ctx.createLinearGradient(0, g.yF - H * .2, 0, g.yF);
    sun.addColorStop(0, "#ffe6a6"); sun.addColorStop(.55, "#ff9a62"); sun.addColorStop(1, "#e2455b");
    ctx.save(); ctx.globalAlpha = .82; ctx.fillStyle = sun;
    ctx.beginPath(); ctx.arc(g.cx, g.yF, W * .3, Math.PI, 0); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = "#1a3560";
    for (let i = 0; i < 5; i++) ctx.fillRect(0, g.yF - (i + 1) * H * .03, W, 2 + i);
    ctx.restore();
    /* verschneiter Boden am Horizont */
    const gr0 = ctx.createLinearGradient(0, g.yF - 4, 0, g.yF + H * .2);
    gr0.addColorStop(0, "rgba(214,226,242,.55)"); gr0.addColorStop(1, "rgba(214,226,242,0)");
    ctx.fillStyle = gr0; ctx.fillRect(0, g.yF - 2, W, H * .2);
    /* Tannen links und rechts, hinten kleiner und blasser */
    const tree = (x, y, h, col, snow) => {
      const w = h * .62;
      ctx.fillStyle = "#3b2a22"; ctx.fillRect(x - h * .04, y - h * .08, h * .08, h * .1);
      for (let k = 0; k < 3; k++) {
        const ty = y - h * .08 - k * h * .26, tw = w * (1 - k * .24), th = h * .44;
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, ty - th); ctx.lineTo(x + tw / 2, ty); ctx.lineTo(x - tw / 2, ty); ctx.closePath(); ctx.fill();
        ctx.fillStyle = snow; ctx.beginPath();
        ctx.moveTo(x, ty - th); ctx.lineTo(x + tw * .17, ty - th * .62); ctx.quadraticCurveTo(x + tw * .06, ty - th * .55, x, ty - th * .66);
        ctx.quadraticCurveTo(x - tw * .08, ty - th * .54, x - tw * .2, ty - th * .6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - tw / 2, ty); ctx.quadraticCurveTo(x - tw * .3, ty - h * .03, x - tw * .12, ty - h * .005);
        ctx.quadraticCurveTo(x + tw * .1, ty - h * .035, x + tw / 2, ty); ctx.lineTo(x + tw / 2, ty + 1.5); ctx.lineTo(x - tw / 2, ty + 1.5); ctx.closePath(); ctx.fill();
      }
    };
    const far = "#16294a", near = "#0e1e36";
    [[.04, .07], [.13, .1], [.2, .065], [.8, .07], [.88, .105], [.97, .075]].forEach(([fx, fh]) => tree(W * fx, g.yF + 2, H * fh, far, "rgba(232,240,250,.75)"));
    [[.08, .15], [.93, .16]].forEach(([fx, fh]) => tree(W * fx, g.yF + H * .06, H * fh, near, "#eef3fa"));
    /* Tisch */
    /* zu zweit läuft der Tisch bis unten durch (man steht davor, die eigenen Becher stehen vorne) */
    const zN = two() ? -.6 : 0;
    const a = proj(-1, 1), b = proj(1, 1), c = proj(1, zN), d = proj(-1, zN);
    const tg = ctx.createLinearGradient(0, a.y, 0, proj(0, 0).y);
    tg.addColorStop(0, "#1a1e3e"); tg.addColorStop(1, "#3d3a78");
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    /* Puderschnee auf dem Tisch */
    for (let i = 0; i < 160; i++) { const z = rnd(), x = rnd() * 2 - 1, p = proj(x, z); ctx.globalAlpha = .08 + rnd() * .22; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x, p.y, (.6 + rnd() * 1.4) * p.s * 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
    ctx.save(); ctx.shadowColor = "#ffcf7a"; ctx.shadowBlur = 14; ctx.strokeStyle = "#ffdf9e"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 2;
    const m1 = proj(0, 1), m2 = proj(0, zN); ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();
    if (!two()) { ctx.fillStyle = "#0d1830"; ctx.fillRect(d.x, d.y, c.x - d.x, H - d.y); }
    /* Lichterkette quer über den Himmel, in zwei Bögen durchhängend */
    const cols = ["#ff6b5e", "#ffd98a", "#8fe3a8", "#ffd98a", "#8ab8ff"];
    const yC = H * .125, sagH = H * .045;
    const at = (t) => { const x = -8 + (W + 16) * t, q = (t * 2) % 1; return [x, yC + Math.sin(q * Math.PI) * sagH - (t < .5 ? 0 : 0)]; };
    ctx.strokeStyle = "#1d2a22"; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const [x, y] = at(i / 120); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const [x, y] = at((i + .5) / 14), col = cols[i % cols.length];
      const glow = ctx.createRadialGradient(x, y + 7, 0, x, y + 7, 16);
      glow.addColorStop(0, col); glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = .55; ctx.fillStyle = glow; ctx.fillRect(x - 16, y - 9, 32, 32); ctx.globalAlpha = 1;
      ctx.fillStyle = "#2b3a2c"; ctx.fillRect(x - 2.2, y - 1, 4.4, 4);
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y + 7.5, 3.6, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(x - 1.1, y + 6, 1.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  /* fallender Schnee über dem Tisch (pro Bild nur 34 Punkte, kostet fast nichts) */
  function drawSnowXm() {
    const t = performance.now() / 1000;
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 34; i++) {
      const s1 = (i * 0.6180339) % 1, s2 = (i * 0.4142135) % 1, sp = 18 + s2 * 26, r = .8 + s1 * 1.8;
      const y = (s2 * H + t * sp) % (H + 10) - 5, x = s1 * W + Math.sin(t * .7 + i) * 12;
      ctx.globalAlpha = .35 + s2 * .45; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function paintTable(ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#12041f"); bg.addColorStop(.45, "#3a0b55"); bg.addColorStop(.62, "#8a1270"); bg.addColorStop(1, "#12041f");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    /* Sonne am Horizont */
    const g = geo(), sun = ctx.createLinearGradient(0, g.yF - H * .2, 0, g.yF);
    sun.addColorStop(0, "#fff27a"); sun.addColorStop(1, "#ff2e88");
    ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = sun;
    ctx.beginPath(); ctx.arc(g.cx, g.yF, W * .3, Math.PI, 0); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = "#3a0b55";
    for (let i = 0; i < 5; i++) ctx.fillRect(0, g.yF - (i + 1) * H * .03, W, 2 + i);
    ctx.restore();
    /* zu zweit läuft der Tisch bis unten durch (man steht davor, die eigenen Becher stehen vorne) */
    const zN = two() ? -.6 : 0;
    const a = proj(-1, 1), b = proj(1, 1), c = proj(1, zN), d = proj(-1, zN);
    const tg = ctx.createLinearGradient(0, a.y, 0, proj(0, 0).y);
    tg.addColorStop(0, "#1e0838"); tg.addColorStop(1, "#4a1a86");
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.shadowColor = "#2ff3e0"; ctx.shadowBlur = 14; ctx.strokeStyle = "#2ff3e0"; ctx.lineWidth = 2.5;
    ctx.stroke(); ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 2;
    const m1 = proj(0, 1), m2 = proj(0, zN); ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();
    if (!two()) { ctx.fillStyle = "#24083e"; ctx.fillRect(d.x, d.y, c.x - d.x, H - d.y); }
  }
  /* ===== Dezember: Glühweintasse statt rotem Becher (gleiche Größe und Trefferfläche) ===== */
  const CUP_PAL = [{ g: ["#7a0010", "#ff3b3b", "#e0142c", "#6a000e"], in: "#5c0014" }, { g: ["#081a5c", "#4d8dff", "#1a56e6", "#06154a"], in: "#0a1a4c" }];
  const MUG_PAL = [{ g: ["#4f0812", "#c42a38", "#a11a2a", "#45060f"], h1: "#5a0a16", h2: "#a31c2c", st: "#7a0e1c" }, { g: ["#0b3a22", "#2a9a5c", "#1d7a47", "#082c19"], h1: "#0b3a22", h2: "#2f8a55", st: "#0e4a2b" }];
  function drawMug(c) {
    const pm = MUG_PAL[c.pal || 0];
    const p = proj(c.x, c.z), w = geo().w0 * D * .92 * p.s, h = w * 1.15;
    let alpha = 1, sc = 1;
    if (c.dying) { alpha = c.dying; sc = 1 + (1 - c.dying) * .4; }
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(p.x, p.y); ctx.scale(sc, sc);
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 2, w * .6, w * .15, 0, 0, Math.PI * 2); ctx.fill();
    const top = -h, bw = w * .44, hl = w / 2;
    /* Henkel rechts */
    ctx.lineCap = "round";
    ctx.strokeStyle = pm.h1; ctx.lineWidth = w * .13;
    ctx.beginPath(); ctx.moveTo(hl * .9, top + h * .24); ctx.bezierCurveTo(w * .86, top + h * .2, w * .86, top + h * .74, bw * .98, top + h * .8); ctx.stroke();
    ctx.strokeStyle = pm.h2; ctx.lineWidth = w * .06;
    ctx.beginPath(); ctx.moveTo(hl * .92, top + h * .26); ctx.bezierCurveTo(w * .82, top + h * .23, w * .82, top + h * .7, bw, top + h * .77); ctx.stroke();
    /* Körper: glasierte Keramik */
    const gr = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    gr.addColorStop(0, pm.g[0]); gr.addColorStop(.28, pm.g[1]); gr.addColorStop(.5, pm.g[2]); gr.addColorStop(1, pm.g[3]);
    ctx.fillStyle = gr;
    const rr = w * .1;
    ctx.beginPath(); ctx.moveTo(-hl, top); ctx.lineTo(hl, top); ctx.lineTo(bw, -rr); ctx.quadraticCurveTo(bw, 0, bw - rr, 0); ctx.lineTo(-bw + rr, 0); ctx.quadraticCurveTo(-bw, 0, -bw, -rr); ctx.closePath(); ctx.fill();
    /* Goldstreifen oben und unten */
    ctx.fillStyle = "#e9b77c";
    ctx.beginPath(); ctx.moveTo(-hl * .995, top + h * .13); ctx.lineTo(hl * .995, top + h * .13); ctx.lineTo(hl * .99, top + h * .165); ctx.lineTo(-hl * .99, top + h * .165); ctx.closePath(); ctx.fill();
    ctx.fillRect(-bw * .99, -h * .13, bw * 1.98, h * .03);
    /* Schneeflocken-Druck */
    ctx.strokeStyle = "rgba(255,248,236,.92)"; ctx.lineWidth = Math.max(1, w * .028);
    const flake = (fx, fy, r) => {
      for (let k = 0; k < 6; k++) {
        const an = k * Math.PI / 3, ex = fx + Math.cos(an) * r, ey = fy + Math.sin(an) * r * .95;
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(ex, ey);
        const mx = fx + Math.cos(an) * r * .55, my = fy + Math.sin(an) * r * .55 * .95;
        ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(an + .7) * r * .3, my + Math.sin(an + .7) * r * .3);
        ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(an - .7) * r * .3, my + Math.sin(an - .7) * r * .3);
        ctx.stroke();
      }
    };
    flake(-w * .02, top + h * .52, w * .15);
    ctx.fillStyle = "rgba(255,248,236,.85)";
    [[-w * .29, top + h * .33, .025], [w * .22, top + h * .7, .022], [w * .26, top + h * .34, .016], [-w * .24, top + h * .72, .018]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, w * r, 0, Math.PI * 2); ctx.fill(); });
    /* Glanzlicht */
    ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(-w * .34, top + h * .22, w * .055, h * .62);
    /* Rand: cremefarbene Innenglasur, dann Glühwein */
    ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.ellipse(0, top, w / 2, w * .26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pm.st; ctx.lineWidth = 1.5; ctx.stroke();
    const wine = ctx.createRadialGradient(-w * .12, top + w * .01, 1, 0, top + w * .04, w * .42);
    wine.addColorStop(0, "#b3263a"); wine.addColorStop(.6, "#6e0f20"); wine.addColorStop(1, "#3d0610");
    ctx.fillStyle = wine; ctx.beginPath(); ctx.ellipse(0, top + w * .04, w * .4, w * .2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,200,170,.22)"; ctx.beginPath(); ctx.ellipse(-w * .13, top + w * .0, w * .12, w * .04, -.2, 0, Math.PI * 2); ctx.fill();
    /* Einlage: Orangenscheibe oder Sternanis (je Becher fest) */
    if (c.id < .4) {
      const ox = w * .1, oy = top + w * .05, orx = w * .15, ory = w * .075;
      ctx.fillStyle = "#e8892a"; ctx.beginPath(); ctx.ellipse(ox, oy, orx, ory, .15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffc46b"; ctx.beginPath(); ctx.ellipse(ox, oy, orx * .8, ory * .78, .15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#f7e2b5"; ctx.lineWidth = Math.max(.7, w * .012);
      for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(an) * orx * .78, oy + Math.sin(an) * ory * .76); ctx.stroke(); }
    } else if (c.id < .65) {
      const ax = -w * .08, ay = top + w * .06, r = w * .085;
      ctx.fillStyle = "#6b3a1e"; ctx.beginPath();
      for (let k = 0; k < 16; k++) { const an = k * Math.PI / 8, rr2 = k % 2 ? r * .35 : r; ctx.lineTo(ax + Math.cos(an) * rr2, ay + Math.sin(an) * rr2 * .5); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#a8683a"; ctx.beginPath(); ctx.ellipse(ax, ay, r * .22, r * .11, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (c.hits > 0 && !c.dying) {
      ctx.strokeStyle = "#ffd27a"; ctx.lineWidth = 3; ctx.shadowColor = "#ffd27a"; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.ellipse(0, top, w / 2 + 3, w * .26 + 3, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    /* Dampf (nur bei manchen Tassen, langsam wabernd) */
    if (c.id > .45 && !c.dying) {
      const t = performance.now() / 1000;
      ctx.lineWidth = w * .07; ctx.lineCap = "round";
      for (let k = 0; k < 2; k++) {
        const ph = (t * .45 + k * .5 + c.id * 3) % 1, x0 = (k ? .12 : -.1) * w;
        ctx.strokeStyle = `rgba(255,255,255,${(.22 * Math.sin(ph * Math.PI)).toFixed(3)})`;
        ctx.beginPath();
        for (let j = 0; j <= 8; j++) { const q = j / 8, y = top - w * .05 - (ph * .5 + q * .55) * w, x = x0 + Math.sin(q * 5 + t * 1.6 + k * 2) * w * .07; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawCup(c) {
    if (XM) return drawMug(c);
    const p = proj(c.x, c.z), w = geo().w0 * D * .92 * p.s, h = w * 1.15;
    let alpha = 1, sc = 1;
    if (c.dying) { alpha = c.dying; sc = 1 + (1 - c.dying) * .4; }
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(p.x, p.y); ctx.scale(sc, sc);
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 2, w * .55, w * .14, 0, 0, Math.PI * 2); ctx.fill();
    const top = -h, bw = w * .36;
    const gr = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    const pc = CUP_PAL[c.pal || 0];
    gr.addColorStop(0, pc.g[0]); gr.addColorStop(.3, pc.g[1]); gr.addColorStop(.55, pc.g[2]); gr.addColorStop(1, pc.g[3]);
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(-w / 2, top); ctx.lineTo(w / 2, top); ctx.lineTo(bw, 0); ctx.lineTo(-bw, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.moveTo(-w / 2, top); ctx.lineTo(w / 2, top); ctx.lineTo(w * .47, top + h * .14); ctx.lineTo(-w * .47, top + h * .14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, top, w / 2, w * .26, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(-w * .3, top + h * .2, w * .07, h * .7);
    ctx.fillStyle = pc.in; ctx.beginPath(); ctx.ellipse(0, top, w / 2, w * .26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
    const beer = ctx.createRadialGradient(-w * .1, top + w * .02, 1, 0, top + w * .04, w * .4);
    beer.addColorStop(0, "#ffe08a"); beer.addColorStop(1, "#e3a21a");
    ctx.fillStyle = beer; ctx.beginPath(); ctx.ellipse(0, top + w * .04, w * .38, w * .2, 0, 0, Math.PI * 2); ctx.fill();
    if (c.hits > 0 && !c.dying) {
      ctx.strokeStyle = "#ffd27a"; ctx.lineWidth = 3; ctx.shadowColor = "#ffd27a"; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.ellipse(0, top, w / 2 + 3, w * .26 + 3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawBall() {
    const b = ball; if (!b || b.phase === "gone") return;
    const zc = Math.min(b.z, 1.6), r = ballR(zc);
    let alpha = 1;
    if (b.phase === "cup") alpha = Math.max(0, 1 - b.k / .35);
    if (b.phase === "bounce") alpha = Math.max(0, 1 - Math.max(0, b.k - .4) / .4);
    if (b.phase === "drop") alpha = Math.max(0, 1 - b.k / .45);
    const sh = proj(b.x, zc), p = proj(b.x, zc, Math.max(b.h, 0));
    ctx.save(); ctx.globalAlpha = alpha;
    if (zc <= 1 && b.phase !== "cup") { ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, r, r * .35, 0, 0, Math.PI * 2); ctx.fill(); }
    if (b.phase === "cup") { const c = cupShape(b.cup); ctx.beginPath(); ctx.ellipse(c.ex, c.ey, c.rx, c.ry, 0, 0, Math.PI * 2); ctx.rect(0, 0, W, c.ey); ctx.clip("evenodd"); }
    const gr = ctx.createRadialGradient(p.x - r * .35, p.y - r * .35, r * .1, p.x, p.y, r);
    gr.addColorStop(0, "#fff"); gr.addColorStop(.7, "#f3ece4"); gr.addColorStop(1, "#c9b7a8");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawRestBall() {
    if (ball || over) return;
    const p = proj(0, 0, .55), r = W * .034 * 1.5;
    const bob = Math.sin(performance.now() / 300) * 3;
    const gr = ctx.createRadialGradient(p.x - r * .35, p.y - r * .35 + bob, r * .1, p.x, p.y + bob, r);
    gr.addColorStop(0, "#fff"); gr.addColorStop(.7, "#f3ece4"); gr.addColorStop(1, "#c9b7a8");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y + bob, r, 0, Math.PI * 2); ctx.fill();
    if (swipe && swipe.pts.length > 1) {
      const l = swipe.pts[swipe.pts.length - 1];
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.setLineDash([6, 8]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(swipe.x0, swipe.y0); ctx.lineTo(l[0], l[1]); ctx.stroke(); ctx.setLineDash([]);
    }
  }

  /* ---------- Spielschleife ---------- */
  let last = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(120, now - (last || now)); last = now;
    if (!over && !two()) $("bpTime").textContent = fmt(now - tStart);
    /* bewegliche Becher */
    cups.forEach((c) => {
      if (c.anim) { c.x += (c.tx - c.x) * .12; c.z += (c.tz - c.z) * .12; if (Math.abs(c.tx - c.x) + Math.abs(c.tz - c.z) < .002) { c.x = c.tx; c.z = c.tz; c.anim = 0; } }
      if (c.moving) { const t = now / 1000; c.x = Math.sin(t * .8) * .6; c.z = .82 + Math.sin(t * .55 + 1) * .12; }
      if (c.dying) c.dying = Math.max(0, c.dying - dt / 400);
    });
    if (ball) {
      stepBall(dt);
      if (ball.phase === "gone") {
        ball = null;
        if (two()) afterBall2();
        else if (misses >= 2) {
          if (!xlUsed && Leben.anzahl() > 0) {
            over = true; const t0 = performance.now();
            Leben.frage($("bpOver"), () => { xlUsed = true; tStart += performance.now() - t0; misses = 0; over = false; toast("❤️ Weiter geht’s!"); if (throwsInRound >= 2) endRound(); else hud(); }, gameOver);
          } else gameOver();
        }
        else if (throwsInRound >= 2) endRound();
      }
    }
    particles.forEach((q) => { q.x += q.vx; q.y += q.vy; q.vy += .25; q.life -= dt / 700; });
    particles = particles.filter((q) => q.life > 0);

    ctx.clearRect(0, 0, W, H);
    drawTable();
    /* Becher und Ball nach Tiefe zeichnen, damit der Ball hinter Bechern verschwindet */
    const items = cups.map((c) => ({ z: c.z, draw: () => drawCup(c) }));
    if (ball) items.push({ z: ball.phase === "cup" ? ball.z - .0001 : ball.z, draw: drawBall });
    /* zu zweit: die eigenen Becher vorne am Tisch, gespiegelt, vorderster Becher direkt unter dem Ball */
    if (two() && P && P[turn].cups.length && !(over && !$("bpOver").hidden && !P[0].cups.length && !P[1].cups.length)) {
      const own = P[turn].cups, z0 = Math.min(...own.map((c) => c.z));
      own.forEach((c) => { const m = { x: -c.x, z: OWN_Z - (c.z - z0), hits: 0, pal: c.pal, id: c.id }; items.push({ z: m.z, draw: () => drawCup(m) }); });
    }
    items.sort((a, b) => b.z - a.z).forEach((it) => it.draw());
    particles.forEach((q) => { ctx.globalAlpha = Math.max(0, q.life); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, 2.5, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1;
    drawRestBall();
    raf = requestAnimationFrame(frame);
  }

  /* ---------- Bestenliste ---------- */
  
  function gameOver() {
    over = true; tEnd = performance.now();
    Badges.played("beerpong");
    if (cleared > (parseInt(store.get("exmaBpBest") || "0", 10) || 0)) store.set("exmaBpBest", String(cleared));
    monatBest("beerpong", cleared);
    const ms = tEnd - tStart;
    buzz([80, 60, 120]);
    const box = $("bpOver");
    box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Game over">
        <h3>Game over</h3>
        <div class="bp-score"><div><small>Becher</small><b>${cleared}</b></div><div><small>Zeit</small><b>${fmt(ms)}</b></div></div>
        <label for="bpName" style="display:block;text-align:left;font-size:13px;font-weight:700;color:#7a6a8f;margin-bottom:6px">Dein Name für die Bestenliste</label>
        <input id="bpName" maxlength="16" autocomplete="nickname" placeholder="z. B. Lena M25" value="${esc(playerName())}">
        <div class="row2"><button class="ghost" id="bpRetry" type="button">Nochmal</button><button class="primary" id="bpSave" type="button">Eintragen</button></div>
        <p class="note">${Live.remote ? "Bitte keine beleidigenden Namen. Das Team löscht solche Einträge." : "Keine Verbindung: Die Bestenliste wird gerade nur auf deinem Handy gespeichert."}</p>
        <button class="linkbtn" id="bpSkip" type="button">Top 10 ansehen</button>
      </div>`;
    const name = $("bpName");
    if (!name.value) setTimeout(() => name.focus(), 200);
    $("bpSave").addEventListener("click", async () => {
      const n = name.value.trim().replace(/\s+/g, " ").slice(0, 16);
      if (!n) { name.focus(); name.style.borderColor = "#ff2e88"; return; }
      const btn = $("bpSave"); btn.disabled = true; btn.textContent = "Speichert …";
      let id = null;
      try { id = await Top.add({ name: n, cups: cleared, ms: Math.max(1000, Math.round(ms)), xl: xlUsed }); setPlayerName(n); Advent.spielstand("beerpong", cleared, id); clearBestCache(); }
      catch { btn.disabled = false; btn.textContent = "Nochmal versuchen"; return; }
      { const l = await Top.list().catch(() => []); Badges.board(l, id); showTop(l, id); }
    });
    $("bpSkip").addEventListener("click", async () => showTop(await Top.list().catch(() => []), null));
    $("bpRetry").addEventListener("click", reset);
    name.addEventListener("keydown", (e) => { if (e.key === "Enter") $("bpSave").click(); });
  }

  let topTimer = null;
  function showTop(list, mineId) {
    const box = $("bpOver");
    const C = 2 * Math.PI * 9;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Bestenliste">
        <h3>Top 10 <small class="top-mon">${monatName()}</small></h3>
        <ol class="bp-list">${list.length ? list.map((e, i) => `<li class="${mineId && e.id === mineId ? "me" : ""}"><span class="r">${i + 1}</span><span class="n">${esc(e.name)}${xlMark(e)}</span><span class="c">${e.cups} Becher</span><span class="t">${fmt(e.ms)}</span></li>`).join("") : `<li><span></span><span class="n">Noch keine Einträge</span></li>`}</ol>
        <div class="bp-count"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" class="tr"/><circle cx="12" cy="12" r="9" class="fl" id="bpCount" style="stroke-dasharray:${C};stroke-dashoffset:0"/></svg><span id="bpCountTxt">Zurück in 10 s</span></div>
        <div class="row2"><button class="ghost" id="bpAgain" type="button">Nochmal</button><button class="primary" id="bpDone" type="button">Schließen</button></div>
      </div>`;
    let left = 10;
    requestAnimationFrame(() => { $("bpCount").style.strokeDashoffset = C / 10; });
    clearInterval(topTimer);
    topTimer = setInterval(() => {
      left--;
      const el = $("bpCount"); if (!el) { clearInterval(topTimer); return; }
      el.style.strokeDashoffset = C * (10 - left + 1) / 10;
      $("bpCountTxt").textContent = `Zurück in ${left} s`;
      if (left <= 0) { clearInterval(topTimer); exitGame(); }
    }, 1000);
    $("bpDone").addEventListener("click", () => { clearInterval(topTimer); exitGame(); });
    $("bpAgain").addEventListener("click", () => { clearInterval(topTimer); reset(); });
  }

  function exitGame() { goBack(""); }

  function reset() {
    clearInterval(topTimer);
    ball = null; particles = []; throwsInRound = 0; round = 1; cleared = 0; misses = 0; over = false; xlUsed = false; busy = false; swipe = null;
    $("game").classList.toggle("two", two()); tableCv = null;
    $("bpOver").hidden = true; $("bpOver").innerHTML = "";
    $("bpS1").classList.remove("on"); $("bpS3").classList.remove("on");
    if (two()) {
      phase = "normal"; turn = starter = 0;
      P = [0, 1].map((i) => ({ name: names2[i] || `Spieler ${i + 1}`, cups: [], made: 0, rr: false }));
      cups = []; helpShown = false; $("bpHelp").classList.add("hide");
      hud(); setup2(); return;
    }
    $("bpL1").textContent = "Becher"; $("bpL2").textContent = "Zeit"; $("bpL3").textContent = "Runde";
    rack(); tStart = performance.now();
    $("bpHelp").innerHTML = HELP1; helpShown = true; $("bpHelp").classList.remove("hide");
    hud();
  }

  cv.addEventListener("pointerdown", start);
  window.addEventListener("pointermove", (e) => { if (running) move(e); });
  window.addEventListener("pointerup", (e) => { if (running) end(e); });
  window.addEventListener("resize", () => { if (running) resize(); });
  $("bpClose").addEventListener("click", () => { clearInterval(topTimer); exitGame(); });
  $("bpRerack").addEventListener("click", rerack2);
  $("bpTwo").addEventListener("click", () => { navReplace = true; location.replace("#beerpong2"); });

  return {
    _dbg: { cups: () => cups.map((c) => ({ ...proj(c.x, c.z), hits: c.hits })), state: () => ({ cleared, misses, round, throwsInRound, over, n: cups.length, zl: ball ? ball.zl : null, xl: ball ? ball.xl : null }), setCups: (n) => { cups = cups.slice(0, n); }, reracked: () => reracked, throwAt: (i, dz = 0) => { const c = cups[i]; if (!c || ball || over) return false; const target = c.z + dz; let lo = target, hi = target + .3; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; const bb = { xl: 0, zl: m, apex: 1.25 * (.55 + Math.min(m, 1.2) * .5) }; let tt = .5; for (let j = 0; j < 40; j++) { const hh = traj(bb, tt); tt += (hh.h - cupH()) > 0 ? .5 ** (j + 2) : -(.5 ** (j + 2)); } if (m * tt < target) lo = m; else hi = m; } const zl = (lo + hi) / 2; launch(c.x / (target / zl), zl); return true; }, cupList: () => cups.map((c) => ({ x: c.x, z: c.z, moving: !!c.moving })),
      two: () => ({ mode, turn, phase, round, throwsInRound, over, busy, P: P && P.map((p) => ({ name: p.name, n: p.cups.length, made: p.made, rr: p.rr })) }),
      draw2: (w) => { names2 = names2[0] ? names2 : ["Anna", "Ben"]; draw2(w); }, launch: (xl, zl) => { if (!ball && !over && !busy) { launch(xl, zl); return true; } return false; }, throwAtT: (i) => { const c = cups[i]; return c ? { x: c.x, z: c.z } : null; }, cut: (n) => { cups.splice(n); hud(); }, ball: () => ball && { x: ball.x, z: ball.z, h: ball.h, ph: ball.phase, hc: cupH(), wall: !!wallCup(ball.x, ball.z) } },
    open(m = 1) {
      if (running) { if (m !== mode) { mode = m; reset(); } return; }
      mode = m;
      running = true;
      app.classList.add("is-game");
      $("game").setAttribute("aria-hidden", "false");
      soloView(true);
      resize(); reset(); last = 0;
      raf = requestAnimationFrame(frame);
    },
    close() {
      if (!running) return;
      running = false; cancelAnimationFrame(raf); clearInterval(topTimer);
      app.classList.remove("is-game");
      $("game").setAttribute("aria-hidden", "true");
      soloView(false);
    }
  };
})();



/* Während eines Minispiels: Seiten dahinter ausblenden und deren Animationen anhalten (flüssigeres Spiel) */
let soloTimer = 0;
function soloView(on) {
  clearTimeout(soloTimer);
  const svgs = document.querySelectorAll(".view-detail svg");
  if (on) {
    soloTimer = setTimeout(() => {
      app.classList.add("game-solo");
      svgs.forEach((s) => { if (s.pauseAnimations) s.pauseAnimations(); });
    }, 480);
  } else {
    app.classList.remove("game-solo");
    if (!reduceMotion) svgs.forEach((s) => { if (s.unpauseAnimations) s.unpauseAnimations(); });
  }
}

/* ================= Busfahrer: Höher oder Tiefer ================= */
const busAt = (e) => (e.at && e.at.toMillis ? e.at.toMillis() : (typeof e.at === "number" ? e.at : Date.now()));
const BusTop = {
  KEY: "exmaBusTop", COL: "busfahrer",
  sort: (l) => l.sort((a, b) => b.score - a.score || busAt(a) - busAt(b)).slice(0, 10),
  local() { try { return JSON.parse(localStorage.getItem(this.KEY) || "[]"); } catch { return []; } },
  list(scope = monatKey()) { return boardList(this.COL, "score", (l) => this.sort(l), () => this.local(), scope, 12); },
  async add(entry) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) {
      const id = String(Date.now());
      const l = [...this.local(), { ...entry, id, at: Date.now(), monat: monatKey() }].sort((a, b) => b.score - a.score).slice(0, 60);
      try { localStorage.setItem(this.KEY, JSON.stringify(l)); } catch {}
      return id;
    }
    const ref = await FB.db.collection(this.COL).add({ name: entry.name, score: entry.score, at: FB.fv.serverTimestamp(), uid: FB.user.uid, monat: monatKey(), ...(entry.xl ? { xl: true } : {}) });
    return ref.id;
  },
  async remove(id) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.setItem(this.KEY, JSON.stringify(this.local().filter((e) => e.id !== id))); } catch {} return; }
    await FB.db.doc(this.COL + "/" + id).delete();
  },
  async clear() {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.removeItem(this.KEY); } catch {} return; }
    const qs = await FB.db.collection(this.COL).limit(400).get();
    const batch = FB.db.batch(); qs.docs.forEach((d) => batch.delete(d.ref)); await batch.commit();
  }
};

const Bus = (() => {
  const SUITS = [["♠", false, "Pik"], ["♥", true, "Herz"], ["♦", true, "Karo"], ["♣", false, "Kreuz"]];
  const RANK = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K"];
  const RNAME = ["", "Ass", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Bube", "Dame", "König"];
  const CALLS = 51;
  let deck = [], i = 0, made = 0, busy = false, over = false, running = false, saved = false, xlUsed = false;
  let best = parseInt(store.get("exmaBusBest") || "0", 10) || 0;
  const rnd = (n) => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } catch { return Math.floor(Math.random() * n); } };
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
  const name = (c) => `${RNAME[c.r]} ${SUITS[c.s][2]}`;

  function shuffle() {
    deck = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ r, s });
    for (let k = deck.length - 1; k > 0; k--) { const j = rnd(k + 1); [deck[k], deck[j]] = [deck[j], deck[k]]; }
  }
  function cardHTML(c, cls) {
    const [sym, red] = SUITS[c.s], r = RANK[c.r];
    const mid = c.r > 10 ? `<span class="face"><i>${sym}</i>${r}<i>${sym}</i></span>` : c.r === 1 ? `<span class="ace">${sym}</span>` : `<span class="pip">${sym}</span>`;
    return `<div class="pcard ${red ? "red" : ""} ${cls}" role="img" aria-label="${name(c)}"><span class="cn tl"><b>${r}</b>${sym}</span><span class="cm">${mid}</span><span class="cn br"><b>${r}</b>${sym}</span></div>`;
  }
  function lay(c, cls) {
    const pile = $("busPile");
    pile.insertAdjacentHTML("beforeend", cardHTML(c, cls));
    while (pile.children.length > 2) pile.firstElementChild.remove();
  }
  function hud() {
    $("busN").textContent = `${made}/${CALLS}`;
    $("busBest").textContent = best;
    $("busLeft").textContent = deck.length - 1 - i;
    $("busProg").style.width = (made / CALLS * 100) + "%";
    $("busHist").innerHTML = deck.slice(Math.max(0, i - 9), i).map((c) => `<span class="${SUITS[c.s][1] ? "red" : ""}">${RANK[c.r]}${SUITS[c.s][0]}</span>`).join("");
    $("busUp").disabled = $("busDown").disabled = busy || over;
  }
  function toast(t, bad) {
    const el = $("busToast");
    el.textContent = t; el.classList.toggle("bad", !!bad);
    el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
  }
  function newGame() {
    shuffle(); i = 0; made = 0; over = false; busy = false; saved = false; xlUsed = false;
    $("busOver").hidden = true; $("busOver").innerHTML = "";
    $("busPile").innerHTML = "";
    lay(deck[0], "deal");
    hud();
  }
  function call(dir) {
    if (!running || busy || over) return;
    const cur = deck[i], nxt = deck[i + 1];
    const v = (c) => (c.r === 1 ? 14 : c.r);   /* Ass ist die höchste Karte */
    const res = nxt.r === cur.r ? "tie" : ((v(nxt) > v(cur)) === (dir > 0) ? "good" : "wrong");
    if (res === "good" && cur.r === 13 && dir > 0) Badges.unlock("gross");
    if (res === "good" && cur.r === 3 && dir < 0) Badges.unlock("tief");
    i++; busy = true;
    lay(nxt, "deal " + res);
    if (res === "wrong") {
      over = true; buzz([60, 40, 120]);
      setTimeout(() => toast("Falsch!", true), 250);
      hud();
      setTimeout(() => {
        if (!running) return;
        if (!xlUsed && Leben.anzahl() > 0 && i < deck.length - 1)
          Leben.frage($("busOver"), () => { xlUsed = true; over = false; busy = false; hud(); toast("❤️ Weiter geht’s!"); }, () => showOver(false));
        else showOver(false);
      }, 1250);
      return;
    }
    made++; Badges.tally("bus", 1);
    Badges.bus(made);
    if (made > best) { best = made; store.set("exmaBusBest", String(best)); }
    monatBest("busfahrer", made);
    if (res === "tie") { toast("Gleich – weiter!"); buzz(30); } else buzz(15);
    hud();
    if (made >= CALLS) { over = true; hud(); toast("Geschafft!"); buzz([80, 60, 80, 60, 200]); setTimeout(() => showOver(true), 1300); return; }
    if (i >= deck.length - 1) { over = true; hud(); toast("Stapel leer!"); setTimeout(() => showOver(false, true), 1300); return; }   /* nur mit Extraleben möglich */
    setTimeout(() => { busy = false; hud(); }, 380);
  }

  function showOver(win, leer) {
    Badges.played("busfahrer");
    if (!win && made === 0) Badges.tally("bus0", 1);
    const box = $("busOver");
    box.hidden = false;
    const canSave = made > 0;
    const last = deck[i];
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="${win ? "Geschafft" : "Falsch geraten"}">
        <h3 class="${win || leer ? "" : "bad"}">${win ? "Ausgestiegen!" : leer ? "Stapel leer!" : "Falsch!"}</h3>
        <p class="bus-res">${win ? "Alle 51 Karten richtig – der Bus hält für dich." : leer ? "Mit Extraleben hast du den ganzen Stapel durchgespielt." : `Die nächste Karte war ${esc(name(last))}.`}</p>
        <div class="bp-score"><div><small>Geschafft</small><b>${made}</b></div><div><small>Rekord</small><b>${best}</b></div></div>
        ${canSave ? `
        <label for="busName" style="display:block;text-align:left;font-size:13px;font-weight:700;color:#7a6a8f;margin-bottom:6px">Dein Name für die Bestenliste</label>
        <input id="busName" maxlength="16" autocomplete="nickname" placeholder="z. B. Lena M25" value="${esc(playerName())}">
        <div class="row2"><button class="ghost" id="busAgain" type="button">Neu mischen</button><button class="primary" id="busSave" type="button">Eintragen</button></div>
        <p class="note">${Live.remote ? "Bitte keine beleidigenden Namen. Das Team löscht solche Einträge." : "Keine Verbindung: Die Bestenliste wird gerade nur auf deinem Handy gespeichert."}</p>`
        : `<div class="row2"><button class="ghost" id="busAgain" type="button">Neu mischen</button><button class="primary" id="busTop" type="button">Top 10</button></div>`}
        ${canSave ? `<button class="linkbtn" id="busTop" type="button">Top 10 ansehen</button>` : ""}
      </div>`;
    $("busAgain").addEventListener("click", newGame);
    $("busTop").addEventListener("click", async () => showTop(await BusTop.list().catch(() => []), null));
    if (canSave) {
      const inp = $("busName");
      $("busSave").addEventListener("click", async () => {
        if (saved) return;
        const n = inp.value.trim().replace(/\s+/g, " ").slice(0, 16);
        if (!n) { inp.focus(); inp.style.borderColor = "#ff2e88"; return; }
        const btn = $("busSave"); btn.disabled = true; btn.textContent = "Speichert …";
        let id = null;
        try { id = await BusTop.add({ name: n, score: made, xl: xlUsed }); saved = true; Advent.spielstand("busfahrer", made, id); store.set("exmaBusName", n); setPlayerName(n); clearBestCache(); }
        catch (e) { console.warn("Busfahrer speichern", e); btn.disabled = false; btn.textContent = "Nochmal versuchen"; return; }
        { const l = await BusTop.list().catch(() => []); Badges.board(l, id); showTop(l, id); }
      });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") $("busSave").click(); });
    }
  }
  function showTop(list, mineId) {
    const box = $("busOver");
    box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Bestenliste Busfahrer">
        <h3>Top 10 <small class="top-mon">${monatName()}</small></h3>
        <ol class="bp-list">${list.length ? list.map((e, k) => `<li class="${mineId && e.id === mineId ? "me" : ""}"><span class="r">${k + 1}</span><span class="n">${esc(e.name)}${xlMark(e)}</span><span class="c">${e.score} / ${CALLS}</span><span class="t"></span></li>`).join("") : `<li><span></span><span class="n">Noch keine Einträge</span></li>`}</ol>
        <div class="row2"><button class="ghost" id="busDone" type="button">Schließen</button><button class="primary" id="busAgain2" type="button">Neu mischen</button></div>
      </div>`;
    $("busDone").addEventListener("click", () => goBack(""));
    $("busAgain2").addEventListener("click", newGame);
  }

  $("busUp").addEventListener("click", () => call(1));
  $("busDown").addEventListener("click", () => call(-1));
  $("busShuffle").addEventListener("click", newGame);
  $("busClose").addEventListener("click", () => goBack(""));
  document.addEventListener("keydown", (e) => {
    if (!running || (e.target.closest && e.target.closest("input, textarea"))) return;
    if (e.key === "ArrowUp") { e.preventDefault(); call(1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); call(-1); }
    else if (e.key === " ") { e.preventDefault(); newGame(); }
  });

  return {
    _dbg: { deck: () => deck.slice(), state: () => ({ i, made, over, busy, best }), setDeck: (d) => { deck = d.slice(); i = 0; made = 0; over = false; busy = false; $("busPile").innerHTML = ""; lay(deck[0], ""); hud(); } },
    open() {
      if (running) return;
      running = true;
      app.classList.add("is-bus");
      $("bus").setAttribute("aria-hidden", "false");
      soloView(true);
      newGame();
    },
    close() {
      if (!running) return;
      running = false;
      app.classList.remove("is-bus");
      $("bus").setAttribute("aria-hidden", "true");
      soloView(false);
    }
  };
})();

/* ================= Zapfmeister ================= */
const zapfAt = (e) => (e.at && e.at.toMillis ? e.at.toMillis() : (typeof e.at === "number" ? e.at : Date.now()));
const ZapfTop = {
  KEY: "exmaZapfTop", COL: "zapfmeister",
  sort: (l) => l.sort((a, b) => b.score - a.score || zapfAt(a) - zapfAt(b)).slice(0, 10),
  local() { try { return JSON.parse(localStorage.getItem(this.KEY) || "[]"); } catch { return []; } },
  list(scope = monatKey()) { return boardList(this.COL, "score", (l) => this.sort(l), () => this.local(), scope, 12); },
  async add(entry) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) {
      const id = String(Date.now());
      const l = [...this.local(), { ...entry, id, at: Date.now(), monat: monatKey() }].sort((a, b) => b.score - a.score).slice(0, 60);
      try { localStorage.setItem(this.KEY, JSON.stringify(l)); } catch {}
      return id;
    }
    const ref = await FB.db.collection(this.COL).add({ name: entry.name, score: entry.score, glasses: entry.glasses, at: FB.fv.serverTimestamp(), uid: FB.user.uid, monat: monatKey(), ...(entry.xl ? { xl: true } : {}) });
    return ref.id;
  },
  async remove(id) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.setItem(this.KEY, JSON.stringify(this.local().filter((e) => e.id !== id))); } catch {} return; }
    await FB.db.doc(this.COL + "/" + id).delete();
  },
  async clear() {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.removeItem(this.KEY); } catch {} return; }
    const qs = await FB.db.collection(this.COL).limit(400).get();
    const batch = FB.db.batch(); qs.docs.forEach((d) => batch.delete(d.ref)); await batch.commit();
  }
};

const Zapf = (() => {
  const CX = 200, TABLE = 600, NOZZLE = 270;
  /* Getränke: Farbe, Schaumkrone beim Zapfen, wie stark der Schaum nachsteigt */
  const DRINKS = {
    bier:     { name: "Pils",     liq: ["#ffd25e", "#e08a0e"], foam: "#fffaf0", head: .16, rise: .055, riseMs: 1100, stream: "#f3b130" },
    weizen:   { name: "Weizen",   liq: ["#fbc75c", "#d58a1e"], foam: "#fffdf5", head: .22, rise: .095, riseMs: 1400, stream: "#f0b445", haze: .32 },
    guinness: { name: "Guinness", liq: ["#2c140a", "#0f0603"], foam: "#efdfbf", head: .09, rise: .042, riseMs: 1900, stream: "#3a1b0d", surge: true },
    pfeffi:   { name: "Pfeffi",   liq: ["#8ef5a8", "#1f9e48"], foam: "#c4ffd3", head: 0, rise: .022, riseMs: 450, stream: "#5fe082", still: true },
    sekt:     { name: "Sekt",     liq: ["#fbf0bd", "#ecd27e"], foam: "#fffbe6", head: .10, rise: .088, riseMs: 600, stream: "#f6e39a", fall: .046, bubbles: true },
    /* Dezember: kein Schaum – Orange, Zimtstange und Sternanis steigen nach dem Loslassen langsam auf und heben den Pegel */
    gluehwein: { name: "Glühwein", liq: ["#b3263a", "#4a0814"], foam: "#8a1626", head: 0, rise: .05, riseMs: 1800, stream: "#9e1a2e", still: true, swell: true }
  };
  const r = (a, b) => a + Math.random() * (b - a);
  /* Glasformen (normales Bier) – zufällig schmal/breit, hoch/klein */
  const NORMAL = [
    () => ({ name: "Becher", drink: "bier", h: r(195, 240), wb: r(72, 86), wt: r(98, 114) }),
    () => ({ name: "Stange", art: "in der", drink: "bier", h: r(250, 285), wb: r(56, 62), wt: r(62, 70) }),
    () => ({ name: "Krug", drink: "bier", h: r(180, 212), wb: r(116, 132), wt: 0, mug: true, base: 14 }),
    () => ({ name: "Pint", drink: "bier", h: r(228, 258), wb: r(80, 88), wt: r(104, 112), bulge: 10, bulgeAt: .86 }),
    () => ({ name: "Tulpe", art: "in der", drink: "bier", h: r(205, 232), wb: r(56, 64), wt: r(82, 90), bulge: 22, bulgeAt: .55, stem: 26 }),
    () => ({ name: "Humpen", drink: "bier", h: r(140, 168), wb: r(112, 128), wt: r(122, 138) }),
    /* Profil-Gläser: Breite folgt den Stützpunkten von unten nach oben – die Flüssigkeit steigt mal schnell, mal langsam */
    () => ({ name: "Wellenglas", drink: "bier", h: r(250, 272), prof: [62, r(92, 100), r(54, 60), r(94, 102), r(58, 64)] }),
    () => ({ name: "Bauchglas", drink: "bier", h: r(205, 228), prof: [66, r(104, 114), r(108, 118), r(80, 88)] }),
    () => ({ name: "Sanduhrglas", drink: "bier", h: r(230, 255), prof: [r(88, 96), r(52, 58), r(92, 100)] })
  ];
  const SPECIAL = [
    () => ({ name: "Sektflöte", art: "in der", drink: "sekt", h: r(190, 215), wb: 26, wt: r(56, 62), stem: 70, curve: .65, rate: .5 }),
    () => ({ name: "Weizenglas", drink: "weizen", h: r(280, 305), wb: 62, wt: r(94, 100), waist: 14 }),
    () => ({ name: "Guinness-Glas", drink: "guinness", h: r(238, 258), wb: 76, wt: r(100, 106), bulge: 14, bulgeAt: .82 }),
    /* durchsichtige Bierflasche (klassische Euroflasche): gerader Bauch, kurze Schulter, langer Hals – unten langsam, im Hals sehr schnell */
    () => ({ name: "Bierflasche", art: "in der", drink: "bier", h: r(262, 276), prof: [70, 72, 72, 72, 72, 72, 72, 72, 72, 70, 60, 38, 28, 26, 26, 26, 26, 28], base: 14, rate: .3, flow: { ref: 72, cap: 3.4 }, bottle: true })
  ];
  const SHOT = () => ({ name: "Schnapsglas", drink: "pfeffi", h: r(74, 84), wb: 34, wt: r(44, 48), base: 17, rate: .4 });
  const CLASSIC = () => ({ name: "Willibecher", drink: "bier", h: 225, wb: 84, wt: 108, classic: true });
  /* Dezember-Gläser (zählen nicht fürs Abzeichen „Sauerei“) */
  const XMAS = [
    () => ({ name: "Glühweinglas", drink: "gluehwein", h: r(176, 194), prof: [74, r(88, 94), r(92, 98), r(86, 90)], handle: true, base: 13 }),
    () => ({ name: "Punschglas", drink: "gluehwein", h: r(150, 166), prof: [58, r(84, 90), r(92, 98), r(84, 88)], handle: true, stem: 22, base: 11 })
  ];
  let XM = false;
  window.ZAPF_GLAESER = [CLASSIC, ...NORMAL, ...SPECIAL, SHOT].map((f) => f().name);   /* für das Abzeichen „Sauerei“ */
  const HINTS = {
    bier: "Klassisch: Der Schaum steigt nach dem Loslassen noch ein Stück.",
    weizen: "Weizen schäumt kräftig nach – lieber früher loslassen!",
    guinness: "Guinness braucht Geduld: Die Krone baut sich langsam auf.",
    sekt: "Sekt schäumt erst hoch und fällt dann zusammen – nicht überlaufen lassen!",
    pfeffi: "Kleines Glas, kaum Nachlauf – aber du hast nur einen Wimpernschlag.",
    gluehwein: "Orange und Zimtstange steigen nach dem Loslassen langsam auf – der Pegel klettert noch ein Stück!"
  };

  let garnOff = 0;
  let xlUsed = false;
  let state = "off", running = false, n = 0, totalH = 0, glass = null, P = 0, delta = 0, peak = 0, finalL = 0, tSettle = 0, tPour = 0, last = 0, raf = 0, bubbles = [];
  let best = parseInt(store.get("exmaZapfBest") || "0", 10) || 0;
  const svg = () => $("zfSvg");
  /* Mindest-Füllstand: Glas 1 = 90 %, danach +0,5 % pro Glas, höchstens 99 % */
  const minPct = () => Math.min(99, 90 + Math.max(0, n - 1) * .5);
  const fmtPts = (h) => (h / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtPct = (x) => (x * 100).toLocaleString("de-DE", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + " %";
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

  /* ---------- Dezember-Schmuck für die Bar ---------- */
  const XM_HOLLY = (() => {
    const leaf = (bx, by, tx, ty, W) => {
      const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, pts = [[bx, by]], back = [];
      for (let k = 1; k < 8; k++) { const t = k / 8, w = Math.sin(Math.PI * t) ** .8 * W * (k % 2 ? 1.18 : .62); pts.push([bx + ux * L * t + nx * w, by + uy * L * t + ny * w]); back.unshift([bx + ux * L * t - nx * w, by + uy * L * t - ny * w]); }
      return "M" + [...pts, [tx, ty], ...back].map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L") + "Z";
    };
    let g = "";
    [[19, 21, 36, 31, 5, "#3f7350"], [19, 21, 38, 9, 6.2, "#2f6b3c"], [19, 21, 6, 37, 6.2, "#2f6b3c"]].forEach(([a, b, c, d, w, col]) => { g += `<path d="${leaf(a, b, c, d, w)}" fill="${col}" stroke="#1f4a2a" stroke-width=".8" stroke-linejoin="round"/><path d="M${a} ${b} L${c} ${d}" stroke="#8fbf8a" stroke-width=".9" opacity=".8"/>`; });
    [[17, 17], [22.5, 19.5], [16.5, 23]].forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="3.6" fill="#c4362f" stroke="#8e2420" stroke-width=".6"/><circle cx="${x - 1.1}" cy="${y - 1.2}" r="1.1" fill="#fff" opacity=".7"/>`; });
    return g;
  })();
  /* Herrnhuter Stern (flach gezeichnet, leuchtend) */
  function xmStern(cx, cy, R, hang) {
    let g = `<path d="M${cx} ${cy - hang} V${cy - R * .4}" stroke="#2a1a10" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="${R * 2.1}" fill="url(#zfStarGlow)"/>`;
    const n = 12;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 - Math.PI / 2, a1 = a - .2, a2 = a + .2, rb = R * .36;
      const tip = [cx + Math.cos(a) * R, cy + Math.sin(a) * R], b1 = [cx + Math.cos(a1) * rb, cy + Math.sin(a1) * rb], b2 = [cx + Math.cos(a2) * rb, cy + Math.sin(a2) * rb], m = [cx + Math.cos(a) * rb * .9, cy + Math.sin(a) * rb * .9];
      const P = (q) => q[0].toFixed(1) + " " + q[1].toFixed(1);
      g += `<path d="M${P(b1)} L${P(tip)} L${P(m)} Z" fill="#fff6dc"/><path d="M${P(b2)} L${P(tip)} L${P(m)} Z" fill="#efc77a"/>`;
    }
    const r2 = R * .42;
    g += `<path d="M${cx} ${cy - r2} L${cx + r2} ${cy} L${cx} ${cy} Z" fill="#fff6dc"/><path d="M${cx + r2} ${cy} L${cx} ${cy + r2} L${cx} ${cy} Z" fill="#e6b660"/><path d="M${cx} ${cy + r2} L${cx - r2} ${cy} L${cx} ${cy} Z" fill="#f3d699"/><path d="M${cx - r2} ${cy} L${cx} ${cy - r2} L${cx} ${cy} Z" fill="#fffaf0"/>`;
    return g;
  }
  /* Tannengirlande unter dem Neon-Schriftzug, Herrnhuter Sterne oben */
  function xmBack() {
    const y0 = 154, sag = 18, swags = 3, Y = (x) => y0 + Math.abs(Math.sin(x / 400 * Math.PI * swags)) * sag;
    let g = `<defs><radialGradient id="zfStarGlow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".5" stop-color="#ffb347" stop-opacity=".16"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>`;
    g += xmStern(56, 214, 17, 44) + xmStern(346, 208, 15, 38);
    for (let x = -6; x <= 406; x += 7) {
      const y = Y(x);
      for (let k = 0; k < 5; k++) { const a = (-75 + k * 37 + (x % 2) * 10) * Math.PI / 180, l = 8 + (k % 2) * 3.5;
        g += `<path d="M${x} ${y.toFixed(1)} l${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}" stroke="${k % 2 ? "#2a5236" : "#3a6d4a"}" stroke-width="2.6" stroke-linecap="round"/>`; }
    }
    [[22, "#c4362f"], [88, "#e9b77c"], [156, "#c4362f"], [244, "#e9b77c"], [312, "#c4362f"], [378, "#f3ead8"]].forEach(([x, c]) => { const y = Y(x) + 6;
      g += `<path d="M${x} ${y - 6} v5" stroke="#8a6a3a" stroke-width="1"/><circle cx="${x}" cy="${y + 4.5}" r="6.5" fill="${c}"/><circle cx="${x - 2}" cy="${y + 2.5}" r="1.8" fill="#fff" opacity=".6"/><rect x="${x - 2.4}" y="${y - 2.5}" width="4.8" height="2.6" fill="#c9a24a"/>`; });
    for (let i = 0; i < 16; i++) { const x = 8 + i * 25.5, y = Y(x) - 3 + (i % 2) * 6, warm = i % 3 !== 1;
      g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="${warm ? "rgba(255,214,138,.45)" : "rgba(226,85,75,.45)"}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${warm ? "#ffe7b0" : "#ff8a7a"}"/>`; }
    return g;
  }
  /* Tannenbaum in der Holzkiste links, Geschenke rechts auf dem Tresen */
  function xmCounter() {
    const cx = 72, base = 588;
    let t = `<ellipse cx="${cx}" cy="${TABLE - 1}" rx="40" ry="5" fill="#000" opacity=".4"/>`;
    [[0, 76, 40], [1, 62, 36], [2, 48, 32], [3, 32, 26]].forEach(([k, w, h]) => {
      const yb = base - k * 24, yt = yb - h - 6;
      t += `<path d="M${cx} ${yt} C${cx + w * .18} ${yt + h * .35} ${cx + w * .36} ${yb - 10} ${cx + w / 2} ${yb - 2} Q${cx + w * .25} ${yb + 4} ${cx} ${yb - 1} Q${cx - w * .25} ${yb + 4} ${cx - w / 2} ${yb - 2} C${cx - w * .36} ${yb - 10} ${cx - w * .18} ${yt + h * .35} ${cx} ${yt} Z" fill="${k % 2 ? "#2f6b3c" : "#3a7a48"}"/>`;
      t += `<path d="M${cx} ${yt} C${cx + w * .18} ${yt + h * .35} ${cx + w * .36} ${yb - 10} ${cx + w / 2} ${yb - 2} Q${cx + w * .25} ${yb + 4} ${cx} ${yb - 1} Z" fill="#000" opacity=".16"/>`;
    });
    /* Lichterkette in Bögen und Kugeln */
    [[base - 14, 34], [base - 38, 27], [base - 62, 20]].forEach(([y, w], i) => {
      t += `<path d="M${cx - w} ${y - 6} Q${cx} ${y + 6} ${cx + w} ${y - 8}" stroke="#1b2a1d" stroke-width="1" fill="none"/>`;
      for (let k = 0; k < 5; k++) { const q = (k + .5) / 5, x = cx - w + 2 * w * q, yy = (1 - q) * (1 - q) * (y - 6) + 2 * (1 - q) * q * (y + 6) + q * q * (y - 8);
        t += `<circle cx="${x.toFixed(1)}" cy="${(yy + 2).toFixed(1)}" r="5" fill="rgba(255,214,138,.35)"/><circle cx="${x.toFixed(1)}" cy="${(yy + 2).toFixed(1)}" r="2" fill="${(k + i) % 3 === 1 ? "#ff8a7a" : "#ffe7b0"}"/>`; }
    });
    [[cx - 22, base - 4, "#c4362f"], [cx + 18, base - 24, "#e9b77c"], [cx - 12, base - 46, "#e9b77c"], [cx + 10, base - 70, "#c4362f"], [cx + 26, base - 2, "#f3ead8"]].forEach(([x, y, c]) => { t += `<circle cx="${x}" cy="${y}" r="4.6" fill="${c}"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.3" fill="#fff" opacity=".6"/>`; });
    /* Stern */
    t += `<path transform="translate(${cx} ${base - 112})" d="M0 -9 L2.6 -2.8 9.2 -2.8 3.9 1.2 5.9 7.6 0 3.8 -5.9 7.6 -3.9 1.2 -9.2 -2.8 -2.6 -2.8 Z" fill="#ffd98a" stroke="#c9902f" stroke-width=".8"/><circle cx="${cx}" cy="${base - 112}" r="16" fill="url(#zfStarGlow)"/>`;
    /* Holzkiste */
    t += `<rect x="${cx - 22}" y="${base - 2}" width="44" height="${TABLE - base - 2}" rx="2" fill="#7a4a26"/><rect x="${cx - 22}" y="${base + 5}" width="44" height="1.4" fill="#4e2c14"/><rect x="${cx - 22}" y="${base - 2}" width="44" height="2.4" fill="#a8703e"/>`;
    /* Geschenke */
    const gift = (x, y, w, h, col, band, dark) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${col}"/><rect x="${x + w * .62}" y="${y}" width="${w * .38}" height="${h}" fill="${dark}" opacity=".35"/><rect x="${x - 1.5}" y="${y - 4}" width="${w + 3}" height="6" rx="1.5" fill="${col}"/><rect x="${x + w / 2 - 3}" y="${y - 4}" width="6" height="${h + 4}" fill="${band}"/><rect x="${x - 1.5}" y="${y + h * .45}" width="${w + 3}" height="5" fill="${band}" opacity="0"/>
      <path d="M${x + w / 2} ${y - 4} C${x + w / 2 - 12} ${y - 16} ${x + w / 2 - 15} ${y - 2} ${x + w / 2} ${y - 4} Z M${x + w / 2} ${y - 4} C${x + w / 2 + 12} ${y - 16} ${x + w / 2 + 15} ${y - 2} ${x + w / 2} ${y - 4} Z" fill="${band}"/>`;
    t += `<ellipse cx="350" cy="${TABLE - 1}" rx="30" ry="4" fill="#000" opacity=".4"/>` + gift(328, 568, 30, 28, "#c4362f", "#e9b77c", "#5a0a16") + gift(350, 580, 24, 16, "#2f6b3c", "#f3ead8", "#0f2a18");
    return t;
  }
  /* Einlage im Glühwein: Orange, Zimtstange, Sternanis – unter der Oberfläche blasser */
  function garnish(g) {
    const ox = CX - 16, sx = CX + 8;
    const items = `
      <g transform="rotate(-18 ${ox} 3)"><ellipse cx="${ox}" cy="3" rx="15.5" ry="14.5" fill="#e07a1f"/><ellipse cx="${ox}" cy="3" rx="13.5" ry="12.5" fill="#fff0c8"/><ellipse cx="${ox}" cy="3" rx="11.8" ry="10.9" fill="#ffad3b"/>
        ${Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return `<path d="M${ox} 3 L${(ox + Math.cos(a) * 11.8).toFixed(1)} ${(3 + Math.sin(a) * 10.9).toFixed(1)}" stroke="#ffe3a8" stroke-width="1.3"/>`; }).join("")}<circle cx="${ox}" cy="3" r="1.6" fill="#fff0c8"/></g>
      <g transform="rotate(26 ${sx} 14)"><rect x="${sx - 4.5}" y="-64" width="9" height="78" rx="4" fill="#8a4a22"/><rect x="${sx - 4.5}" y="-64" width="3" height="78" rx="1.5" fill="#b06a38"/><path d="M${sx + 1} -60 V10" stroke="#5e2f12" stroke-width="1.2"/><ellipse cx="${sx}" cy="-64" rx="4.5" ry="2" fill="#6e3818"/><path d="M${sx - 2.5} -64 a2.5 1.6 0 1 1 4 0" fill="none" stroke="#c9884e" stroke-width="1"/></g>
      <g transform="translate(${CX + 26} 0) scale(1 .5)">${Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return `<path d="M0 0 L${(Math.cos(a - .28) * 4).toFixed(1)} ${(Math.sin(a - .28) * 4).toFixed(1)} L${(Math.cos(a) * 10).toFixed(1)} ${(Math.sin(a) * 10).toFixed(1)} L${(Math.cos(a + .28) * 4).toFixed(1)} ${(Math.sin(a + .28) * 4).toFixed(1)} Z" fill="${k % 2 ? "#6b3a1e" : "#7e4626"}"/>`; }).join("")}<circle r="2.4" fill="#a8683a"/></g>`;
    const steam = [-.22, .05, .28].map((k, i) => `<path class="zf-steam" style="animation-delay:${(-i * 1.1).toFixed(1)}s" d="M${(CX + k * g.wTop).toFixed(1)} ${g.yRim - 6} c-7 -10 7 -16 0 -26 c-6 -9 6 -14 0 -22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`).join("");
    return `<clipPath id="zfAbove"><rect x="0" y="-400" width="400" height="400"/></clipPath>
      <g id="zfGarn"><g opacity=".4">${items}</g><g clip-path="url(#zfAbove)">${items}</g>
        <ellipse cx="${CX - 16}" cy="0" rx="15" ry="2.2" fill="#d13a4e" opacity=".55"/><ellipse cx="${CX + 26}" cy="0" rx="10" ry="1.6" fill="#d13a4e" opacity=".4"/></g>${steam}`;
  }
  /* ---------- Hintergrund: Holz, Schnapsregal, Zapfanlage ---------- */
  function background() {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cols = ["#3fae4a", "#b8611c", "#e8c56a", "#9fd4e8", "#d81b3c", "#3d63c9", "#f0d98a", "#8a3fb0", "#eae4d4", "#2a8a55", "#ff7a3d"];
    /* Bokeh-Lichter im Hintergrund */
    let bokeh = "";
    for (let k = 0; k < 16; k++) {
      const c = (XM ? ["#ffb347", "#ff6b5e", "#ffd98a", "#8fe3a8"] : ["#ffb347", "#ff5fa2", "#2ff3e0", "#ffd23f"])[k % 4];
      bokeh += `<circle cx="${(rnd() * 400).toFixed(0)}" cy="${(30 + rnd() * 200).toFixed(0)}" r="${(10 + rnd() * 26).toFixed(0)}" fill="url(#zfBok)" style="color:${c}" opacity="${(.25 + rnd() * .35).toFixed(2)}"/>`;
    }
    /* Regal mit hinterleuchteten Flaschen */
    let shelves = "", nb = 0;
    [262, 372, 482].forEach((y, si) => {
      shelves += `<rect x="0" y="${y - 104}" width="400" height="104" fill="url(#zfBack${si % 2})"/>`;
      let x = 4;
      while (x < 394) {
        const w = 15 + rnd() * 14, h = 50 + rnd() * 40, c = cols[Math.floor(rnd() * cols.length)];
        if (x + w > 398) break;
        const nw = w * (.28 + rnd() * .1), nh = h * (.26 + rnd() * .12), bh = h - nh, rx = w * .24;
        shelves += `<g>
          <rect x="${x}" y="${y - bh}" width="${w}" height="${bh}" rx="${rx}" fill="${c}" opacity=".9"/>
          <rect x="${x + (w - nw) / 2}" y="${y - h}" width="${nw}" height="${nh + 4}" rx="2" fill="${c}" opacity=".9"/>
          <rect x="${x}" y="${y - bh}" width="${w}" height="${bh}" rx="${rx}" fill="url(#zfBot)"/>
          <rect x="${x + (w - nw) / 2 - .5}" y="${y - h - 4}" width="${nw + 1}" height="6" rx="1.5" fill="${rnd() > .5 ? "url(#zfBrass)" : "#1a1a1e"}"/>
          <rect x="${x + 2.5}" y="${y - bh * .62}" width="${w - 5}" height="${bh * .3}" rx="2" fill="#f6ead0" opacity=".88"/>
          <rect x="${x + 4}" y="${y - bh * .52}" width="${w - 8}" height="2" fill="${c}" opacity=".7"/>
          <rect x="${x + w * .2}" y="${y - bh + 5}" width="${w * .12}" height="${bh - 12}" rx="2" fill="#fff" opacity=".35"/>
        </g>`;
        /* Dezember: jede 7. Flasche bekommt eine kleine Weihnachtsmütze */
        if (XM && ++nb % 7 === 3) { const hx = x + w / 2, hy = y - h - 4;
          shelves += `<g transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${nb % 2 ? -12 : 10})"><path d="M-8 1 C-7 -9 -1 -15 6 -13 C9 -12 11 -9 12 -5 C9 -7 6 -7 4 -5 C2 -2 1 1 1 2 Z" fill="#c4362f"/><rect x="-10" y="-1" width="13" height="5" rx="2.5" fill="#f3ead8"/><circle cx="12" cy="-4.5" r="2.4" fill="#f3ead8"/></g>`; }
        x += w + 3 + rnd() * 5;
      }
      /* Glasboden mit Neonkante */
      shelves += `<rect x="0" y="${y}" width="400" height="5" fill="rgba(190,240,255,.35)"/>
        <rect x="0" y="${y + 5}" width="400" height="2" fill="${si % 2 ? "#ff5fa2" : "#2ff3e0"}"/>
        <rect x="0" y="${y + 7}" width="400" height="16" fill="url(#zfLed${si % 2})"/>`;
    });
    return `<defs>
      <linearGradient id="zfWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0612"/><stop offset=".45" stop-color="#1b0b16"/><stop offset="1" stop-color="#2a130b"/></linearGradient>
      <radialGradient id="zfBok"><stop offset="0" stop-color="currentColor" stop-opacity=".9"/><stop offset=".55" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
      <linearGradient id="zfBack0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120708"/><stop offset=".7" stop-color="#3a1a08"/><stop offset="1" stop-color="#8a4a12"/></linearGradient>
      <linearGradient id="zfBack1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120710"/><stop offset=".7" stop-color="#341027"/><stop offset="1" stop-color="#7a1f4e"/></linearGradient>
      <linearGradient id="zfLed0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2ff3e0" stop-opacity=".45"/><stop offset="1" stop-color="#2ff3e0" stop-opacity="0"/></linearGradient>
      <linearGradient id="zfLed1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5fa2" stop-opacity=".45"/><stop offset="1" stop-color="#ff5fa2" stop-opacity="0"/></linearGradient>
      <linearGradient id="zfBot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
      <linearGradient id="zfTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4520"/><stop offset=".25" stop-color="#4e2a12"/><stop offset="1" stop-color="#241108"/></linearGradient>
      <linearGradient id="zfFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b150a"/><stop offset="1" stop-color="#0b0503"/></linearGradient>
      <linearGradient id="zfEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5fa2" stop-opacity=".6"/><stop offset="1" stop-color="#ff5fa2" stop-opacity="0"/></linearGradient>
      <linearGradient id="zfChrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4b5058"/><stop offset=".22" stop-color="#d9dee4"/><stop offset=".34" stop-color="#ffffff"/><stop offset=".55" stop-color="#8d949c"/><stop offset=".8" stop-color="#c5cbd2"/><stop offset="1" stop-color="#3e434a"/></linearGradient>
      <linearGradient id="zfChromeH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#b8bfc7"/><stop offset="1" stop-color="#5a6068"/></linearGradient>
      <linearGradient id="zfBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#e2b54a"/><stop offset="1" stop-color="#8a6116"/></linearGradient>
      <radialGradient id="zfSpot" cx="50%" cy="0%" r="100%"><stop offset="0" stop-color="#fff2cf" stop-opacity=".42"/><stop offset=".6" stop-color="#ffcf7a" stop-opacity=".1"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
      <radialGradient id="zfPool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd890" stop-opacity=".55"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
      <radialGradient id="zfVig" cx="50%" cy="48%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>
      <linearGradient id="zfLiqG" x1="0" y1="0" x2="0" y2="1"><stop id="zfLq0" offset="0" stop-color="#ffd25e"/><stop id="zfLq1" offset="1" stop-color="#e08a0e"/></linearGradient>
      <linearGradient id="zfLiqShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".16"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
      <linearGradient id="zfGlassFill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".2" stop-color="#fff" stop-opacity=".05"/><stop offset=".75" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
      <linearGradient id="zfFoamG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#d9c9a8" stop-opacity=".45"/></linearGradient>
      <pattern id="zfFoamPat" width="9" height="7" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.8" fill="none" stroke="#c9b48c" stroke-opacity=".35" stroke-width=".7"/><circle cx="7" cy="5.5" r="1.2" fill="none" stroke="#c9b48c" stroke-opacity=".3" stroke-width=".6"/></pattern>
      <clipPath id="zfMedal"><circle cx="302" cy="300" r="15"/></clipPath>
    </defs>
    <rect x="0" y="0" width="400" height="${TABLE}" fill="url(#zfWall)"/>
    ${bokeh}
    <g font-family="Yellowtail, 'Brush Script MT', cursive" font-size="54" text-anchor="middle">
      <text x="200" y="132" fill="none" stroke="#ff2e88" stroke-opacity=".22" stroke-width="16" stroke-linejoin="round">Zapfmeister</text>
      <text x="200" y="132" fill="none" stroke="#ff2e88" stroke-opacity=".45" stroke-width="7" stroke-linejoin="round">Zapfmeister</text>
      <text x="200" y="132" fill="#ffe3f0" stroke="#ff7ab8" stroke-width="1.6">Zapfmeister</text>
    </g>
    <rect x="118" y="142" width="164" height="3" rx="1.5" fill="#2ff3e0"/>
    <rect x="110" y="139" width="180" height="9" rx="4.5" fill="#2ff3e0" opacity=".18"/>
    ${shelves}
    ${XM ? xmBack() : ""}
    <rect x="0" y="500" width="400" height="${TABLE - 500}" fill="#120805"/>
    <rect x="0" y="500" width="400" height="2" fill="#2ff3e0" opacity=".8"/>
    <rect x="0" y="502" width="400" height="14" fill="url(#zfLed0)" opacity=".7"/>
    ${[0, 1, 2, 3].map((k) => `<rect x="${12 + k * 98}" y="516" width="88" height="72" rx="5" fill="#1b0d07" stroke="#000" stroke-opacity=".5" stroke-width="2"/><rect x="${18 + k * 98}" y="522" width="76" height="2" fill="#fff" opacity=".05"/>`).join("")}
    <path d="M150 0 L250 0 L330 ${TABLE} L70 ${TABLE} Z" fill="url(#zfSpot)"/>
    <rect x="0" y="${TABLE - 4}" width="400" height="44" fill="url(#zfTop)"/>
    <rect x="0" y="${TABLE - 4}" width="400" height="1.5" fill="#ffd8a8" opacity=".55"/>
    <ellipse cx="200" cy="${TABLE + 10}" rx="150" ry="18" fill="url(#zfPool)"/>
    ${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${k * 80 - 30} ${TABLE + 6} q 60 ${8 + k % 3 * 3} 120 0" stroke="#000" stroke-opacity=".18" stroke-width="1.2" fill="none"/>`).join("")}
    <rect x="0" y="${TABLE + 40}" width="400" height="${760 - TABLE - 40}" fill="url(#zfFront)"/>
    <rect x="0" y="${TABLE + 38}" width="400" height="3" fill="#ff5fa2"/>
    <rect x="0" y="${TABLE + 41}" width="400" height="22" fill="url(#zfEdge)"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<rect x="${k * 50 - 1}" y="${TABLE + 60}" width="2" height="100" fill="#000" opacity=".35"/>`).join("")}
    <rect x="0" y="${TABLE + 96}" width="400" height="7" rx="3.5" fill="url(#zfBrass)"/>
    <rect x="128" y="${TABLE - 9}" width="144" height="10" rx="3" fill="#18181c" stroke="url(#zfChromeH)" stroke-width="1.2"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => `<rect x="${134 + k * 11.5}" y="${TABLE - 7}" width="6" height="6" rx="1" fill="#050506"/>`).join("")}
    ${XM ? xmCounter() : ""}
    <g id="zfGlass"></g>
    <rect id="zfStream" x="197.5" y="${NOZZLE}" width="5" height="0" rx="2.5" fill="#f3b130" opacity=".95"/>
    <rect x="289" y="232" width="26" height="${TABLE - 232 - 8}" rx="7" fill="url(#zfChrome)"/>
    <circle cx="302" cy="300" r="20" fill="#120812" stroke="#ff5fa2" stroke-width="2.5"/>
    <circle cx="302" cy="300" r="23" fill="none" stroke="#ff5fa2" stroke-opacity=".3" stroke-width="4"/>
    <image href="logo.png" x="287" y="285" width="30" height="30" clip-path="url(#zfMedal)"/>
    ${XM ? `<g transform="translate(283 262) scale(.62)">${XM_HOLLY}</g>` : ""}
    <rect x="280" y="${TABLE - 15}" width="44" height="11" rx="4" fill="url(#zfChromeH)"/>
    <rect x="186" y="230" width="134" height="22" rx="11" fill="url(#zfChromeH)"/>
    <rect x="192" y="236" width="120" height="3" rx="1.5" fill="#fff" opacity=".7"/>
    <rect x="192" y="250" width="16" height="${NOZZLE - 250}" rx="3.5" fill="url(#zfChrome)"/>
    <g id="zfHandle" style="transform-box: view-box; transform-origin: 202px 232px; transition: transform .18s ease;">
      <rect x="195" y="140" width="14" height="94" rx="7" fill="#141418"/>
      <rect x="197" y="144" width="3" height="86" rx="1.5" fill="#fff" opacity=".18"/>
      <rect x="193" y="168" width="18" height="34" rx="4" fill="url(#zfBrass)"/>
      <text x="202" y="185" text-anchor="middle" dominant-baseline="middle" font-size="7.5" font-weight="800" fill="#3a2404" transform="rotate(-90 202 185)" font-family="sans-serif">EXMA</text>
    </g>
    <rect x="0" y="0" width="400" height="760" fill="url(#zfVig)" pointer-events="none"/>`;
  }

  /* ---------- Glas berechnen und zeichnen ---------- */
  function geom(t) {
    const stem = t.stem || 0, base = t.base || 10;
    const yBot = TABLE - 2 - stem, yIn = yBot - base, yRim = yBot - t.h;
    if (t.prof) { t.wb = t.prof[0]; t.wt = t.prof[t.prof.length - 1]; }
    const wt = t.mug ? t.wb : t.wt;
    const width = (f) => {
      if (t.prof) {   /* weich zwischen den Stützpunkten (Kosinus) */
        const q = Math.max(0, Math.min(1, f)) * (t.prof.length - 1), i = Math.min(t.prof.length - 2, Math.floor(q)), u = q - i, m = (1 - Math.cos(u * Math.PI)) / 2;
        return t.prof[i] + (t.prof[i + 1] - t.prof[i]) * m;
      }
      let w = t.wb + (wt - t.wb) * (t.curve ? Math.pow(f, t.curve) : f);
      if (t.bulge) w += t.bulge * Math.exp(-(((f - t.bulgeAt) / .2) ** 2));
      if (t.waist) w -= t.waist * Math.exp(-(((f - .32) / .18) ** 2));
      return w;
    };
    const N = t.prof ? 48 : 28, L = [], Rt = [], iL = [], iR = [];
    for (let k = 0; k <= N; k++) {
      const f = k / N, y = yBot - f * t.h, w = width(f);
      L.push([CX - w / 2, y]); Rt.push([CX + w / 2, y]);
      const fi = (yBot - y) >= base ? 1 : 0;
      if (fi) { iL.push([CX - w / 2 + 3, y]); iR.push([CX + w / 2 - 3, y]); }
    }
    const rad = Math.min(8, t.wb * .12);
    const outer = `M${CX - t.wb / 2 + rad} ${yBot} Q${CX - t.wb / 2} ${yBot} ${CX - t.wb / 2} ${yBot - rad} ` + L.slice(1).map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ")
      + " " + Rt.slice().reverse().slice(0, -1).map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + ` L${CX + t.wb / 2} ${yBot - rad} Q${CX + t.wb / 2} ${yBot} ${CX + t.wb / 2 - rad} ${yBot} Z`;
    const innerPts = [[CX - width(base / t.h) / 2 + 3, yIn], ...iL, ...iR.slice().reverse(), [CX + width(base / t.h) / 2 - 3, yIn]];
    const inner = "M" + innerPts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + " Z";
    let avg = 0; for (let k = 0; k <= 10; k++) avg += width(k / 10); avg /= 11;
    const levelY = (l) => yIn - l * (yIn - yRim);
    const wAt = (l) => width(Math.max(0, Math.min(1, (yBot - levelY(Math.max(0, Math.min(1, l)))) / t.h)));
    /* Bezugsbreite kurz unter dem Rand: dort entscheidet sich jede Runde – gleiche Geschwindigkeit wie bisher */
    const wRef = wAt(.93);
    return { ...t, stem, base, yBot, yIn, yRim, width, outer, inner, avgW: avg, wTop: width(1), levelY, wAt, wRef };
  }
  /* Glanzlinie entlang der Glaswand (side -1 = links, 1 = rechts) */
  function hl(g, side, off, fromBot, fromRim, op, sw) {
    const f0 = fromBot / g.h, f1 = 1 - fromRim / g.h; if (f1 <= f0 + .05) return "";
    const pts = []; for (let k = 0; k <= 16; k++) { const f = f0 + (f1 - f0) * k / 16; pts.push(`${(CX + side * (g.width(f) / 2 - off)).toFixed(1)} ${(g.yBot - f * g.h).toFixed(1)}`); }
    return `<path d="M${pts.join(" L")}" fill="none" stroke="#fff" stroke-opacity="${op}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function drawGlass(g) {
    const d = DRINKS[g.drink];
    $("zfLq0").setAttribute("stop-color", d.liq[0]); $("zfLq1").setAttribute("stop-color", d.liq[1]);
    $("zfStream").setAttribute("fill", d.stream);
    const minL = minPct() / 100, yM = g.levelY(minL), wM = g.width((g.yBot - yM) / g.h);
    const stemSVG = g.stem ? `<rect x="${CX - 3}" y="${g.yBot - 2}" width="6" height="${g.stem}" fill="url(#zfGlassFill)" stroke="rgba(255,255,255,.7)" stroke-width="1.2"/>
      <ellipse cx="${CX}" cy="${TABLE - 3}" rx="${g.stem > 40 ? 31 : 27}" ry="4.5" fill="rgba(255,255,255,.22)" stroke="rgba(255,255,255,.8)" stroke-width="1.4"/>` : "";
    const hp = `M${CX + g.wb / 2 - 2} ${g.yRim + 32} C${CX + g.wb / 2 + 42} ${g.yRim + 30} ${CX + g.wb / 2 + 42} ${g.yBot - 28} ${CX + g.wb / 2 - 2} ${g.yBot - 30}`;
    const handle = g.mug || g.handle ? `<path d="${hp}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="13" stroke-linecap="round"/><path d="${hp}" fill="none" stroke="#2a150a" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/><path d="${hp}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round" transform="translate(-2 -2)"/>` : "";
    /* aufsteigende Kohlensäure (Sekt kräftig, Bier dezent, Guinness keine) */
    const nb = d.bubbles ? 12 : g.drink === "guinness" || d.still ? 0 : 7;
    bubbles = Array.from({ length: nb }, () => ({ x: CX + r(-.34, .34) * g.wb, p: Math.random(), v: r(.25, .6), s: d.bubbles ? 1.7 : r(.8, 1.3) }));
    /* Kondenswasser-Tropfen auf dem Glas */
    let drops = "";
    for (let k = 0; k < (d.swell ? 0 : 22); k++) {
      const f = r(.05, .8), y = g.yBot - f * g.h, w = g.width(f);
      drops += `<circle cx="${(CX + r(-.42, .42) * w).toFixed(1)}" cy="${y.toFixed(1)}" r="${r(.7, 1.8).toFixed(1)}" fill="#fff" opacity="${r(.18, .45).toFixed(2)}"/>`;
    }
    $("zfGlass").innerHTML = `
      <clipPath id="zfClip"><path d="${g.inner}"/></clipPath>
      <ellipse cx="${CX}" cy="${TABLE + 2}" rx="${g.wb / 2 + 14}" ry="5" fill="#000" opacity=".45"/>
      ${handle}${stemSVG}
      <path d="${g.outer}" fill="url(#zfGlassFill)"/>
      <g clip-path="url(#zfClip)">
        <rect id="zfLiq" x="0" width="400" y="${g.yIn}" height="0" fill="url(#zfLiqG)"/>
        <rect id="zfHaze" x="0" width="400" y="${g.yIn}" height="0" fill="#fff6e0" opacity="${d.haze || 0}"/>
        <g id="zfBub">${bubbles.map((b) => `<circle r="${b.s}" fill="#fffbe6" opacity="${d.bubbles ? .85 : .45}"/>`).join("")}</g>
        <rect id="zfLiqSh" x="${CX - g.wTop / 2 - 6}" width="${g.wTop + 12}" y="${g.yIn}" height="0" fill="url(#zfLiqShade)"/>
        <rect id="zfFoam" x="0" width="400" y="${g.yIn}" height="0" fill="${d.foam}"/>
        <rect id="zfFoamTex" x="0" width="400" y="${g.yIn}" height="0" fill="url(#zfFoamPat)"/>
        <rect id="zfFoamSh" x="0" width="400" y="${g.yIn}" height="0" fill="url(#zfFoamG)"/>
        <ellipse id="zfFoamTop" cx="${CX}" cy="${g.yIn}" rx="0" ry="4.5" fill="${d.foam}"/>
      </g>
      <ellipse cx="${CX}" cy="${g.yIn + 3}" rx="${g.wb / 2 - 4}" ry="3" fill="#fff" opacity=".22"/>
      <path d="${g.outer}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2.2" stroke-linejoin="round"/>
      ${hl(g, -1, 8, 16, 14, ".42", 5)}${hl(g, -1, 16, 24, 40, ".16", 2.5)}${hl(g, 1, 7, 30, 30, ".2", 2)}
      ${g.drink === "guinness" ? (() => { const y = g.yBot - g.h * .46, w = g.width(.46); return `<text x="${CX}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${Math.min(16, w * .15).toFixed(1)}" letter-spacing="1.5" fill="#f4e6c4" opacity=".92">GUINNESS</text>`; })() : ""}
      ${drops}
      ${g.bottle ? `<rect x="${(CX - g.wTop / 2 - 2).toFixed(1)}" y="${g.yRim - 1}" width="${(g.wTop + 4).toFixed(1)}" height="9" rx="3.5" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.8)" stroke-width="1.4"/><path d="M${(CX - g.width(.5) / 2 + 4).toFixed(1)} ${(g.yBot - .5 * g.h).toFixed(1)} Q${CX} ${(g.yBot - .5 * g.h + 5).toFixed(1)} ${(CX + g.width(.5) / 2 - 4).toFixed(1)} ${(g.yBot - .5 * g.h).toFixed(1)}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/>` : ""}
      ${g.classic ? `<path d="M${CX - g.wTop / 2 + 1} ${g.yRim + 26} L${CX + g.wTop / 2 - 1} ${g.yRim + 26}" stroke="rgba(255,255,255,.4)" stroke-width="3"/>` : ""}
      ${d.swell ? garnish(g) : ""}
      <path id="zfDome" d="" fill="${d.foam}"/>
      <ellipse cx="${CX}" cy="${g.yRim}" rx="${g.wTop / 2}" ry="3.5" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="2"/>
      <path d="M${CX - wM / 2 + 2} ${yM} L${CX - wM / 2 + 15} ${yM}" stroke="#ffd23f" stroke-width="2.2"/>
      <text x="${CX - wM / 2 - 4}" y="${yM + 3.5}" text-anchor="end" font-size="10" font-weight="800" fill="#ffd23f" font-family="sans-serif" stroke="#1a0b05" stroke-width="2.5" paint-order="stroke">${minPct().toLocaleString("de-DE")} %</text>
      <g id="zfSpill" opacity="0">
        <ellipse cx="${CX}" cy="${g.yRim - 4}" rx="${g.wTop / 2 + 6}" ry="9" fill="${d.foam}"/>
        ${[-.42, -.1, .3].map((k, i) => `<rect class="zf-drip" x="${(CX + k * g.wTop - 4).toFixed(1)}" y="${g.yRim - 2}" width="${8 - i}" height="${60 + i * 25}" rx="4" fill="${d.foam}" style="transform-box: fill-box; transform-origin: top; transform: scaleY(0)"/>`).join("")}
      </g>
      <circle id="zfRim" cx="${CX}" cy="${g.yRim}" r="1" opacity="0"/>`;
  }
  /* Füllstand zeichnen: total = Oberkante Schaum, liq = Oberkante Flüssigkeit (als Anteil der Glashöhe) */
  function paint(total, liq, haze) {
    const g = glass, yI = g.yIn, yT = g.levelY(Math.min(total, 1.02)), yL = g.levelY(Math.min(liq, 1.02));
    const set = (id, a) => { const el = $(id); for (const k in a) el.setAttribute(k, a[k]); };
    const lh = Math.max(0, yI - yL), fh = Math.max(0, yL - yT);
    set("zfLiq", { y: yL, height: lh });
    set("zfHaze", { y: yL, height: lh });
    set("zfLiqSh", { y: yT, height: lh + fh });
    if (haze != null) $("zfHaze").setAttribute("opacity", haze);
    set("zfFoam", { y: yT, height: fh });
    set("zfFoamTex", { y: yT, height: fh });
    set("zfFoamSh", { y: yT, height: fh });
    const fw = g.width(Math.min(1, (g.yBot - yT) / g.h));
    set("zfFoamTop", { cy: Math.max(yT, g.yRim), rx: total > .002 ? fw / 2 - 3 : 0 });
    const dome = $("zfDome");
    if (dome) {
      if (total > 1) { const hgt = g.yRim - yT, hw = g.wTop / 2 + 1;
        dome.setAttribute("d", `M${CX - hw} ${g.yRim + 2} C${CX - hw} ${g.yRim - hgt * 1.3} ${CX + hw} ${g.yRim - hgt * 1.3} ${CX + hw} ${g.yRim + 2} Z`);
      } else dome.setAttribute("d", "");
    }
    const gn = $("zfGarn");
    if (gn) gn.setAttribute("transform", `translate(0 ${(yL + garnOff).toFixed(1)})`);
    if (bubbles.length) {
      const kids = $("zfBub").children, t = performance.now() / 1000;
      bubbles.forEach((b, k) => { const p = (b.p + t * b.v) % 1; kids[k].setAttribute("cx", b.x); kids[k].setAttribute("cy", yI - p * lh); });
    }
  }

  /* ---------- Ablauf ---------- */
  function hud() {
    $("zfN").textContent = n;
    $("zfScore").textContent = fmtPts(totalH);
    $("zfBest").textContent = fmtPts(best);
  }
  function info(title, text) {
    const el = $("zfInfo");
    if (!title) { el.classList.add("hide"); return; }
    el.innerHTML = `<b>${esc(title)}</b><span>${esc(text)}</span>`; el.classList.remove("hide");
  }
  function toast(t, bad) {
    const el = $("zfToast"); el.textContent = t; el.classList.toggle("bad", !!bad);
    el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
  }
  function pctBox(text, cls, sub) {
    const el = $("zfPct");
    el.className = "zf-pct" + (text ? " show" : "") + (cls ? " " + cls : "");
    el.innerHTML = text ? `${text}${sub ? `<small>${sub}</small>` : ""}` : "";
  }
  function zoom(on) {
    const cam = $("zfCam");
    if (on) {
      const cr = cam.getBoundingClientRect(), m = $("zfRim").getBoundingClientRect();
      cam.style.transformOrigin = `${m.left + m.width / 2 - cr.left}px ${m.top + m.height / 2 - cr.top}px`;
      cam.style.transform = "scale(2.3)";
    } else cam.style.transform = "";
  }
  function nextGlass() {
    n++;
    const roll = Math.random();
    const spec = XM && (n === 1 || Math.random() < .3) ? XMAS[Math.floor(Math.random() * XMAS.length)]()
      : n === 1 ? CLASSIC() : roll < .09 ? SHOT() : roll < .32 ? SPECIAL[Math.floor(Math.random() * SPECIAL.length)]() : NORMAL[Math.floor(Math.random() * NORMAL.length)]();
    glass = geom(spec);
    garnOff = 0;
    drawGlass(glass);
    P = 0; paint(0, 0);
    hud(); pctBox("");
    const d = DRINKS[glass.drink];
    info(`${d.name} ${glass.art || "im"} ${glass.name} · mind. ${minPct().toLocaleString("de-DE")} %`, n === 1 ? "Finger gedrückt halten zum Zapfen – loslassen stoppt den Hahn." : HINTS[glass.drink]);
    state = "busy";
    const a = $("zfGlass").animate([{ transform: "translateX(300px)" }, { transform: "translateX(0)" }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
    a.onfinish = () => { if (running) state = "ready"; };
  }
  function pourRate() {
    const g = glass;
    const base = g.rate || Math.min(.82, Math.max(.3, .48 * Math.pow(100 / g.avgW, .6) * Math.pow(230 / g.h, .5)));
    return base * Math.min(1.6, 1 + (n - 1) * .035);
  }
  function startPour() {
    if (state !== "ready") return;
    state = "pour"; tPour = 0; last = 0;
    info(null);
    $("zfHandle").style.transform = "rotate(-28deg)";
    buzz(10);
    loop();
  }
  function stopPour() {
    if (state !== "pour") return;
    $("zfHandle").style.transform = "";
    $("zfStream").setAttribute("height", 0);
    const d = DRINKS[glass.drink];
    const wf = Math.min(1.6, Math.max(.7, Math.sqrt(100 / glass.avgW)));
    const lf = Math.min(1.8, Math.max(.6, (glass.wRef / glass.wAt(P)) ** 1.5));
    const amount = d.rise * wf * lf * r(.85, 1.15) * (.75 + .25 * Math.min(1, P / .8));
    if (d.fall) { peak = P + amount; finalL = peak - d.fall * r(.9, 1.1); }
    else { peak = P + amount; finalL = peak; }
    state = "settle"; tSettle = 0;
    zoom(true);
  }
  function loop() {
    cancelAnimationFrame(raf);
    const step = (now) => {
      if (!running) return;
      const dt = last ? Math.min(60, now - last) : 16; last = now;
      const d = glass ? DRINKS[glass.drink] : null;
      if (state === "pour") {
        tPour += dt;
        const ramp = Math.min(1, .45 + tPour / 450);
        /* gleiche Menge pro Zeit: schmale Stellen steigen schneller, breite langsamer */
        const wf = glass.flow   /* Flasche: gleiche Menge pro Zeit wie in echt – Steiggeschwindigkeit ~ 1 / Querschnitt, im engen Hals also viel schneller */
          ? Math.min(glass.flow.cap, (glass.flow.ref / glass.wAt(P)) ** 2)
          : Math.min(2.6, Math.max(.35, (glass.wRef / glass.wAt(P)) ** 2));
        P += pourRate() * ramp * wf * dt / 1000;
        const head = d.head * P;
        if (d.swell) garnOff = 9;
        paint(P, P - head);
        $("zfStream").setAttribute("height", Math.max(0, glass.levelY(P) - NOZZLE));
        if (P > 1) { P = 1; $("zfHandle").style.transform = ""; $("zfStream").setAttribute("height", 0); result(1.02, true); return; }
      } else if (state === "settle") {
        tSettle += dt;
        const k = Math.min(1, tSettle / d.riseMs), e = 1 - Math.pow(1 - k, 3);
        let lvl;
        if (d.fall) {
          const up = Math.min(1, k / .45), down = Math.max(0, (k - .45) / .55);
          lvl = P + (peak - P) * (1 - Math.pow(1 - up, 3)) - (peak - finalL) * (down * down * (3 - 2 * down));
        } else lvl = P + (peak - P) * e;
        const head = d.head * P;
        if (d.swell) garnOff = 9 * (1 - e);
        paint(lvl, d.swell ? lvl : P - head, d.surge ? .55 * (1 - e) : null);
        if (d.surge) $("zfHaze").setAttribute("fill", "#c99a6a");
        const cap = d.fall ? 1.05 : 1;   /* Sekt-Schaum darf kurz bis 105 % über den Rand (unsichtbare Toleranz, Anzeige bleibt bei 100 %) */
        pctBox(fmtPct(Math.min(lvl, d.fall ? 1 : 1.02)));
        if (lvl > cap) { result(lvl, true); return; }
        if (k >= 1) { result(finalL, finalL > 1); return; }   /* bleibt der Sekt nach dem Zusammenfallen über dem Rand, ist er übergelaufen */
      } else if (bubbles.length && glass) {
        paint(P > 0 ? Math.max(P, finalL) : 0, P - d.head * P);
      }
      if (state === "pour" || state === "settle" || (bubbles.length && state !== "off")) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function result(level, overflow) {
    state = "result";
    if (overflow) {
      pctBox("Übergelaufen!", "bad", fmtPct(Math.min(level, 1.02)).replace(/^1[0-9]{2},[0-9]+/, "über 100,000"));
      $("zfSpill").setAttribute("opacity", 1);
      document.querySelectorAll("#zfSpill .zf-drip").forEach((el, i) => el.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 700 + i * 200, easing: "ease-in", fill: "forwards" }));
      buzz([60, 40, 140]); Badges.spill(glass.name);
      return setTimeout(() => ende("Übergelaufen!", DRINKS[glass.drink].swell ? "Orange und Zimtstange haben den Glühwein über den Rand gedrückt." : "Der Schaum ist über den Rand gelaufen."), 1500);
    }
    const pct = Math.round(level * 100 * 1000) / 1000, need = minPct();
    if (pct < need) {
      const needTxt = need.toLocaleString("de-DE") + " %";
      pctBox(fmtPct(level), "bad", `Zu wenig – mindestens ${needTxt}`);
      buzz([60, 40, 140]);
      return setTimeout(() => ende("Zu wenig gezapft!", `Nur ${fmtPct(level)} – für dieses Glas brauchtest du mindestens ${needTxt}.`), 1500);
    }
    const pts = Math.round(level * 100 * 100);   /* auf 2 Nachkommastellen gerundet */
    totalH += pts;
    /* Split the G: Grenze zwischen Bier und Schaum genau auf Höhe des Querstrichs vom G (Schriftzug bei 46 % der Glashöhe) */
    const splitG = glass.drink === "guinness" && Math.abs(glass.levelY(P - DRINKS.guinness.head * P) - (glass.yBot - glass.h * .46)) <= 2.2;
    Badges.tally("z", 1); Badges.zapf(n, level, splitG);
    if (totalH > best) { best = totalH; store.set("exmaZapfBest", String(best)); }
    monatBest("zapfmeister", totalH / 100);
    pctBox(fmtPct(level), "ok", `+${fmtPts(pts)} Punkte`);
    toast(level >= .995 ? "Perfekt gezapft!" : level >= .97 ? "Sauber!" : "Passt!");
    buzz(level >= .995 ? [30, 40, 80] : 25);
    hud();
    setTimeout(() => {
      if (!running) return;
      zoom(false); pctBox("");
      setTimeout(() => {
        if (!running) return;
        const a = $("zfGlass").animate([{ transform: "translateX(0)" }, { transform: "translateX(-320px)" }], { duration: 420, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" });
        a.onfinish = () => { a.cancel(); if (running) nextGlass(); };
      }, 450);
    }, 1500);
  }

  /* ---------- Start, Ende, Bestenliste ---------- */
  function intro() {
    const box = $("zfOver"); box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Zapfmeister – Spielregeln">
        <h3>Zapfmeister</h3>
        <ul class="zf-rules">
          <li><i>1</i><span><b>Gedrückt halten</b> zapft, loslassen stoppt den Hahn.</span></li>
          <li><i>2</i><span>Danach <b>steigt der Schaum nach</b> – gezählt wird der Füllstand in Prozent.</span></li>
          <li><i>3</i><span>Das erste Glas braucht <b>mindestens 90&nbsp;%</b>, jedes weitere <b>0,5&nbsp;% mehr</b> (bis 99&nbsp;%). Zu wenig oder <b>übergelaufen</b>? Dann ist Schluss. Jedes Glas bringt seine Prozente als Punkte.</span></li>
        </ul>
        <p class="note">Weizen schäumt stärker, Guinness braucht Geduld, Sekt schäumt hoch und fällt zusammen. Bei bauchigen Gläsern steigt alles mal schneller, mal langsamer – und der Pfeffi kommt flott.</p>
        <div class="row2"><button class="ghost" id="zfTopBtn" type="button">Top 10</button><button class="primary" id="zfGo" type="button">Los geht's</button></div>
      </div>`;
    $("zfGo").addEventListener("click", newGame);
    $("zfTopBtn").addEventListener("click", async () => showTop(await ZapfTop.list().catch(() => []), null));
  }
  function newGame() {
    $("zfOver").hidden = true; $("zfOver").innerHTML = "";
    n = 0; totalH = 0; finalL = 0; xlUsed = false; zoom(false); pctBox("");
    nextGlass();
    loop();
  }
  /* Fehlversuch: mit Extraleben gibt es ein neues Glas statt Game over */
  function ende(title, text) {
    if (!running) return;
    if (xlUsed || Leben.anzahl() < 1) { gameOver(title, text); return; }
    state = "over"; zoom(false);
    Leben.frage($("zfOver"), () => { xlUsed = true; n--; pctBox(""); toast("❤️ Neues Glas!"); nextGlass(); loop(); }, () => gameOver(title, text));
  }
  function gameOver(title, text) {
    Badges.played("zapfmeister");
    state = "over";
    zoom(false);
    const glasses = n - 1, box = $("zfOver");
    box.hidden = false;
    const canSave = glasses > 0;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Game over">
        <h3 class="bad">${esc(title)}</h3>
        <p class="bus-res">${esc(text)}</p>
        <div class="bp-score"><div><small>Gläser</small><b>${glasses}</b></div><div><small>Punkte</small><b>${fmtPts(totalH)}</b></div></div>
        ${canSave ? `
        <label for="zfName" style="display:block;text-align:left;font-size:13px;font-weight:700;color:#7a6a8f;margin-bottom:6px">Dein Name für die Bestenliste</label>
        <input id="zfName" maxlength="16" autocomplete="nickname" placeholder="z. B. Lena M25" value="${esc(playerName())}">
        <div class="row2"><button class="ghost" id="zfAgain" type="button">Nochmal</button><button class="primary" id="zfSave" type="button">Eintragen</button></div>
        <p class="note">${Live.remote ? "Bitte keine beleidigenden Namen. Das Team löscht solche Einträge." : "Keine Verbindung: Die Bestenliste wird gerade nur auf deinem Handy gespeichert."}</p>
        <button class="linkbtn" id="zfTopBtn" type="button">Top 10 ansehen</button>`
        : `<div class="row2"><button class="ghost" id="zfAgain" type="button">Nochmal</button><button class="primary" id="zfTopBtn" type="button">Top 10</button></div>`}
      </div>`;
    $("zfAgain").addEventListener("click", newGame);
    $("zfTopBtn").addEventListener("click", async () => showTop(await ZapfTop.list().catch(() => []), null));
    if (canSave) {
      const inp = $("zfName"); let saved = false;
      $("zfSave").addEventListener("click", async () => {
        if (saved) return;
        const nm = inp.value.trim().replace(/\s+/g, " ").slice(0, 16);
        if (!nm) { inp.focus(); inp.style.borderColor = "#ff2e88"; return; }
        const btn = $("zfSave"); btn.disabled = true; btn.textContent = "Speichert …";
        let id = null;
        try { id = await ZapfTop.add({ name: nm, score: Math.round(totalH) / 100, glasses, xl: xlUsed }); saved = true; Advent.spielstand("zapfmeister", Math.round(totalH) / 100, id); store.set("exmaZapfName", nm); setPlayerName(nm); clearBestCache(); }
        catch (e) { console.warn("Zapfmeister speichern", e); btn.disabled = false; btn.textContent = "Nochmal versuchen"; return; }
        { const l = await ZapfTop.list().catch(() => []); Badges.board(l, id); showTop(l, id); }
      });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") $("zfSave").click(); });
    }
  }
  function showTop(list, mineId) {
    const box = $("zfOver"); box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Bestenliste Zapfmeister">
        <h3>Top 10 <small class="top-mon">${monatName()}</small></h3>
        <ol class="bp-list">${list.length ? list.map((e, k) => `<li class="${mineId && e.id === mineId ? "me" : ""}"><span class="r">${k + 1}</span><span class="n">${esc(e.name)}${xlMark(e)}</span><span class="c">${fmtPts(Math.round(e.score * 100))}</span><span class="t">${e.glasses} Gl.</span></li>`).join("") : `<li><span></span><span class="n">Noch keine Einträge</span></li>`}</ol>
        <div class="row2"><button class="ghost" id="zfDone" type="button">Schließen</button><button class="primary" id="zfAgain2" type="button">Nochmal</button></div>
      </div>`;
    $("zfDone").addEventListener("click", () => goBack(""));
    $("zfAgain2").addEventListener("click", newGame);
  }

  /* ---------- Eingabe: Finger halten oder Leertaste ---------- */
  const isUi = (t) => t.closest && t.closest(".bp-over, .bp-x, button, input");
  $("zapf").addEventListener("pointerdown", (e) => {
    if (!running || isUi(e.target)) return;
    if (state === "ready") { e.preventDefault(); try { $("zapf").setPointerCapture(e.pointerId); } catch {} startPour(); }
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => $("zapf").addEventListener(ev, () => stopPour()));
  $("zapf").addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => { if (running && e.key === " " && !e.repeat && !isUi(e.target)) { e.preventDefault(); startPour(); } });
  document.addEventListener("keyup", (e) => { if (running && e.key === " ") { e.preventDefault(); stopPour(); } });
  $("zfClose").addEventListener("click", () => goBack(""));

  return {
    _dbg: { state: () => ({ state, n, totalH, P, peak, finalL, glass: glass && { name: glass.name, drink: glass.drink, h: Math.round(glass.h), avgW: Math.round(glass.avgW) } }), start: () => startPour(), stop: () => stopPour(), setP: (p) => { P = p; }, show: (i, lv = .8) => { const list = [CLASSIC, ...NORMAL, ...SPECIAL, SHOT, ...XMAS]; glass = geom(list[i]()); garnOff = 0; drawGlass(glass); const d = DRINKS[glass.drink]; paint(lv, lv - d.head * lv - .05, d.haze != null ? d.haze : null); return glass.name; }, force: (i) => { const list = [CLASSIC, ...NORMAL, ...SPECIAL, SHOT, ...XMAS]; glass = geom(list[i]()); drawGlass(glass); P = 0; finalL = 0; paint(0, 0); state = "ready"; return glass.name; }, pct: () => $("zfPct").textContent },
    open() {
      if (running) return;
      running = true;
      app.classList.add("is-zapf");
      $("zapf").setAttribute("aria-hidden", "false");
      XM = isDezember();
      if (!svg().firstElementChild || svg().dataset.xm !== String(XM)) { svg().innerHTML = background(); svg().dataset.xm = String(XM); }
      soloView(true);
      state = "intro"; n = 0; totalH = 0; hud(); info(null); pctBox("");
      $("zfGlass").innerHTML = "";
      intro();
    },
    close() {
      if (!running) return;
      running = false; state = "off";
      cancelAnimationFrame(raf);
      zoom(false);
      app.classList.remove("is-zapf");
      $("zapf").setAttribute("aria-hidden", "true");
      soloView(false);
    }
  };
})();

/* ================= Geheimes Minispiel: Polnischen =================
   Ein Betrunkener will von der ExMa nach Hause (nach rechts). Er schwankt vor und zurück –
   links/rechts tippen lehnt ihn nach hinten/vorne. Nach vorne lehnen = schneller, aber riskanter.
   Je weiter er kommt, desto stärker das Schwanken, desto verschwommener der Rand und desto träger die Eingabe.
   Zu finden über 5× Tippen aufs Logo. Bestenliste: Meter (mehr ist besser), bei Gleichstand die Zeit. */
const polAt = (e) => (e.at && e.at.toMillis ? e.at.toMillis() : (typeof e.at === "number" ? e.at : Date.now()));
const PolTop = {
  KEY: "exmaPolTop", COL: "polnischen",
  sort: (l) => l.sort((a, b) => b.dm - a.dm || a.ms - b.ms || polAt(a) - polAt(b)).slice(0, 10),
  local() { try { return JSON.parse(localStorage.getItem(this.KEY) || "[]"); } catch { return []; } },
  async list() {
    if (!Live.remote) return this.sort(this.local());
    const qs = await FB.db.collection(this.COL).orderBy("dm", "desc").limit(14).get();
    return this.sort(qs.docs.map((d) => ({ id: d.id, ...d.data() })));
  },
  async add(entry) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) {
      const id = String(Date.now());
      const l = this.sort([...this.local(), { ...entry, id, at: Date.now() }]);
      try { localStorage.setItem(this.KEY, JSON.stringify(l)); } catch {}
      return id;
    }
    const ref = await FB.db.collection(this.COL).add({ name: entry.name, dm: entry.dm, ms: entry.ms, at: FB.fv.serverTimestamp(), uid: FB.user.uid });
    return ref.id;
  },
  async remove(id) {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.setItem(this.KEY, JSON.stringify(this.local().filter((e) => e.id !== id))); } catch {} return; }
    await FB.db.doc(this.COL + "/" + id).delete();
  },
  async clear() {
    boardDrop(this.COL || "beerpong");
    if (!Live.remote) { try { localStorage.removeItem(this.KEY); } catch {} return; }
    const qs = await FB.db.collection(this.COL).limit(400).get();
    const batch = FB.db.batch(); qs.docs.forEach((d) => batch.delete(d.ref)); await batch.commit();
  }
};
const fmtMeter = (dm) => (dm / 10).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " m";
const fmtZeit = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this; };
}
const Pol = (() => {
  /* ---------- Figuren (alle spielen gleich, nur das Aussehen ist anders) ---------- */
  const SKIN = ["#f6d3b8", "#eebd95", "#d79b6c", "#a8693f", "#7a4a2a", "#f1c9a5"];
  const HAIR = ["#2b1a10", "#5a3418", "#c98b3c", "#1b1b1f", "#8a2d1c", "#e6c178"];
  const FIG = [
    { id: "hoodie",  top: "#3d5bd9", pants: "#27324f", shoe: "#f2f2f2", hair: "short", hood: true },
    { id: "zopf",    top: "#6f9fd8", pants: "#1f2a44", shoe: "#ffffff", hair: "ponytail", jacket: true, female: true },
    { id: "hawaii",  top: "#ff8a3d", pants: "#e8d9b0", shoe: "#5b3a1e", hair: "short", hawaii: true, shades: true },
    { id: "glitzer", top: "#d83aa8", pants: "#20142e", shoe: "#d83aa8", hair: "long", glitter: true, heels: true, female: true },
    { id: "trikot",  top: "#e3344a", pants: "#ffffff", shoe: "#222", hair: "buzz", belly: true, jersey: true },
    { id: "ersti",   top: "#f6b928", pants: "#3a3f58", shoe: "#ff5d73", hair: "bob", backpack: true, band: true, female: true },
    { id: "team",    top: "#141418", pants: "#2c2c34", shoe: "#ffffff", hair: "curly", team: true },
    { id: "gips",    top: "#2e9a6a", pants: "#3b3b52", shoe: "#222", hair: "short", cast: true }
  ];
  /* Dezember: der Weihnachtsmann als spielbare Figur (kommt in etwa jeder 5. Runde) */
  const SANTA = { id: "santa", top: "#c4362f", pants: "#b02a2f", shoe: "#1a1a1e", hair: "none", belly: true, santa: true };
  const pickFig = () => {
    const f = XM && Math.random() < .2 ? SANTA : pick(FIG);
    return { ...f, skin: f.santa ? "#f1c9a5" : pick(SKIN), hairC: pick(HAIR) };
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  /* Dezember: Winterjacke, Schal, Mütze + Handschuhe (je Figur passend) */
  let XM = false;
  const WIN = {
    hoodie: ["#c4362f", "#f3ead8", "#2f6b3c"], zopf: ["#7a2f4a", "#f3ead8", "#f3ead8"], hawaii: ["#2f6b3c", "#ffb347", "#c4362f"],
    glitzer: ["#f3ead8", "#d83aa8", "#d83aa8"], trikot: ["#1f3a6e", "#e3344a", "#e3344a"], ersti: ["#5b8fd8", "#f6b928", "#ff5d73"],
    team: ["#2a2a33", "#ff3fc8", "#ff3fc8"], gips: ["#8e2420", "#e9b77c", "#2f6b3c"],
    santa: ["#c4362f", "#f3ead8", "#1a1a1e"]
  };

  /* ---------- Zustand ---------- */
  let running = false, raf = 0, last = 0, acc = 0, state = "off";
  let cv, ctx, W = 0, H = 0, DPR = 1, U = 1;
  let fig, th, om, d, tms, walk, noiseV, noiseT, speed, best = 0;
  let inputs = [], events = [], nextEv, active = [], fx = [], ghosts = 0, blackUntil = 0, slope = 0, slopeT = 0, cobble = 0;
  let fallT = 0, fallDir = 0, cause = "", causeAt = -1e9, milestonesShown = {}, greenT = 0, reach = 0, reachBack = 0, holdBottle = false, hickT = 0, padFlash = { l: 0, r: 0 };
  /* Animationen: pose = Ausrutschen/Stolpern/Banane, hopT = Schluckauf-Hüpfer, kotz = Würgen + Schwall, reachA = Flasche aufheben + trinken */
  let pose = null, hopT = 0, hickPuff = false, kotz = null, kotzN = 0, decals = [], reachA = -1, reachEv = null, tiltCur = 0, frameDt = 0, emitAcc = 0;
  const DT = 1 / 120;
  const T_FALL = 0.95;
  /* Stellschrauben: Tipp-Stoß, Kippen, Schwanken, Dämpfung – und wie stark sie mit der Strecke wachsen */
  const TUNE = { imp: 0.38, g0: 0.8, gMax: 2.0, gPer: 150, a0: 0.4, aMax: 1.8, aPer: 120, damp: 2.6, lagPer: 1500, lagMax: 0.3, evMul: 0.4 };
  const MILES = [
    { m: 50, name: "Parkplatz" }, { m: 150, name: "Bushaltestelle" }, { m: 300, name: "Dönerladen" }, { m: 500, name: "Haustür" }
  ];
  const LINES = ["Der Boden war schneller.", "Hier wohnst du jetzt.", "Kurze Pause auf dem Gehweg.", "Die Schwerkraft gewinnt immer.", "Mal kurz den Asphalt testen.", "Der Gehweg sagt Hallo.", "Wird schon keiner gesehen haben."];
  const CAUSE = {
    get pfuetze() { return XM ? "Glatteis erwischt." : "Pfütze erwischt."; }, gully: "Gullydeckel. Natürlich.", kopf: "Kopfsteinpflaster ist kein Freund.", banane: "Bananenschale. Ein Klassiker.",
    flasche: "Die Flasche war's nicht wert.", bier: "Wer kann zu Freibier schon Nein sagen?", hick: "Hicks … und weg.", kotzen: "Danach ging gar nichts mehr.",
    blackout: "Filmriss.", doppelt: "Zu viele von dir.", bergab: "Bergab ging's dann schnell.", bergauf: "Bergauf war zu steil."
  };

  /* ---------- Ereignisse ---------- */
  const EV = [
    { k: "pfuetze", from: 8, ground: true, w: 3 },
    { k: "gully", from: 14, ground: true, w: 3 },
    { k: "flasche", from: 24, ground: true, w: 2.5 },
    { k: "kopf", from: 30, ground: true, w: 2.5, len: 9 },
    { k: "banane", from: 34, ground: true, w: 2.6 },
    { k: "hick", from: 45, w: 2 },
    { k: "slope", from: 60, w: 2, len: 16 },
    { k: "bier", from: 75, w: 2 },
    { k: "kotzen", from: 100, w: 1.6 },
    { k: "doppelt", from: 120, w: 1.6 },
    { k: "blackout", from: 160, w: 1.3 }
  ];
  function schedule(from) {
    const pool = EV.filter((e) => from >= e.from);
    const gap = Math.max(5, 13 - from / 45) + Math.random() * 4;
    if (!pool.length) { nextEv = { k: null, at: from + gap }; return; }
    let r = Math.random() * pool.reduce((s, e) => s + e.w, 0), e = pool[0];
    for (const x of pool) { r -= x.w; if (r <= 0) { e = x; break; } }
    const ev = { k: e.k, at: from + gap, ground: !!e.ground, len: e.len || 0, dir: Math.random() < .5 ? -1 : 1, done: false };
    if (e.k === "slope") ev.dir = Math.random() < .5 ? -1 : 1;  /* -1 bergauf, +1 bergab */
    nextEv = ev; events.push(ev);
  }
  const power = () => TUNE.evMul * (1 + Math.min(1.2, d / 400));

  function trigger(ev) {
    const p = power();
    switch (ev.k) {
      case "pfuetze": om -= 1.45 * p; pose = { k: "slip", t: 0, dur: 0.75 }; splash(XM ? "#eaf6ff" : "#9fd3ff", 18); say(XM ? "Glatteis!" : "Rutsch!"); break;
      case "gully": om += 1.35 * p; pose = { k: "stumble", t: 0, dur: 0.6 }; ev.hit = tms; sparks(); say("Klonk – Stolper!"); break;
      case "banane": om -= 2.0 * p; pose = { k: "banana", t: 0, dur: 1.0 }; peel(); say("Huiii!"); break;
      case "flasche": reach = 0.9; reachA = 0; reachEv = ev; say("Ooh, eine Flasche!"); break;
      case "kopf": cobble = d + ev.len; say("Kopfsteinpflaster"); break;
      case "hick": hickT = 4.4; say("Schluckauf!"); break;
      case "slope": slope = ev.dir; slopeT = d + ev.len; say(ev.dir > 0 ? "Bergab!" : "Bergauf!"); break;
      case "bier": active.push({ k: "bierhand", t: 0 }); break;
      case "kotzen": kotz = { t: 0 }; say("Mir wird schlecht …"); if (++kotzN >= 3) Badges.unlock("kotzbrocken"); break;
      case "doppelt": ghosts = 4.5; say("Doppelt sehen …"); break;
      case "blackout": blackUntil = tms + (550 + Math.min(450, d * 1.2)); break;
    }
    ev.done = true;
    if (["pfuetze", "gully", "banane"].includes(ev.k)) setCause(ev.k);
  }
  function setCause(k) { cause = k; causeAt = tms; }

  /* ---------- Physik (feste Schritte, damit es auf jedem Handy gleich läuft) ---------- */
  function step() {
    const p = power();
    const G = TUNE.g0 + Math.min(TUNE.gMax, d / TUNE.gPer);
    const A = TUNE.a0 + Math.min(TUNE.aMax, d / TUNE.aPer) + (d < cobble ? 1.6 : 0);
    const lag = Math.min(TUNE.lagMax, d / TUNE.lagPer);
    /* Eingaben mit wachsender Verzögerung */
    while (inputs.length && inputs[0].t + lag * 1000 <= tms) { const i = inputs.shift(); om += i.dir * TUNE.imp; }
    /* weiches Zufalls-Schwanken */
    noiseT -= DT; if (noiseT <= 0) { noiseT = 0.35 + Math.random() * 0.5; noiseV = (Math.random() * 2 - 1) * A; }
    let tq = G * Math.sin(th) + noiseV;
    if (d < cobble && Math.random() < DT * 3) om += (Math.random() * 2 - 1) * 0.7;
    if (slope && d < slopeT) tq += slope * 0.95 * p; else slope = 0;
    if (reach > 0) { tq += 2.6 * p; reach -= DT; }
    if (reachBack > 0) { tq -= 2.8 * p; reachBack -= DT; }
    if (hickT > 0) { const before = hickT; hickT -= DT; if (Math.floor(before / 0.55) !== Math.floor(hickT / 0.55)) { om += (Math.random() < .5 ? -1 : 1) * 0.8 * p; hopT = 0.24; hickPuff = true; } }
    if (hopT > 0) hopT -= DT;
    if (pose) { pose.t += DT; if (pose.t >= pose.dur) pose = null; }
    if (reachA >= 0) { reachA += DT; if (reachA >= 0.45 && reachEv && !reachEv.taken) { reachEv.taken = true; holdBottle = true; } if (reachA > 1.7) reachA = -1; }
    if (kotz) {
      const kt = kotz.t; kotz.t += DT;
      if (kotz.t < 1.2) tq += 0.8 * p;
      else if (kotz.t < 3.1) { if (kt < 1.2) say("Bwäääärgh!"); tq += (1.1 + 0.6 * Math.sin(kotz.t * 9)) * p; }
      else if (!kotz.back) { kotz.back = true; om -= 1.5 * p; }
      if (kotz.t > 3.6) kotz = null;
    }
    tiltCur += ((slope && d < slopeT ? slope * 0.1 : 0) - tiltCur) * Math.min(1, DT * 2.5);
    om += tq * DT;
    om *= 1 - TUNE.damp * DT;
    th += om * DT;
    speed = Math.max(1.1, Math.min(7.2, 3 + 5.2 * th + (slope > 0 ? 1.2 : slope < 0 ? -0.9 : 0)));
    if (kotz && kotz.t > 1.2 && kotz.t < 3.1) speed *= 0.35;
    if (reachA >= 0 && reachA < 0.8) speed *= 0.2;   /* zum Aufheben fast stehen bleiben */
    d += speed * DT;
    walk += speed * DT * 2.3;
    tms += DT * 1000;
    if (ghosts > 0) ghosts -= DT;

    active.forEach((a) => { a.t += DT; if (a.k === "bierhand" && a.t > 0.65 && !a.fired) { a.fired = true; reachBack = 0.8; say("Oh, ein Bier!"); } });
    active = active.filter((a) => a.t < 1.8);
    if (d < cobble) setCause("kopf");
    if (slope) setCause(slope > 0 ? "bergab" : "bergauf");
    if (reach > 0) setCause("flasche");
    if (reachBack > 0) setCause("bier");
    if (hickT > 0) setCause("hick");
    if (ghosts > 0) setCause("doppelt");
    if (tms < blackUntil) setCause("blackout");
    if (kotz) setCause("kotzen");
    /* Ereignis erreicht? */
    for (const ev of events) if (!ev.done && d >= ev.at) trigger(ev);
    if (nextEv && d >= nextEv.at - (nextEv.ground ? 0 : 0)) schedule(nextEv.at);
    events = events.filter((e) => !e.done || e.at > d - 20);
    /* Meilensteine */
    for (const m of MILES) if (!milestonesShown[m.m] && d >= m.m) { milestonesShown[m.m] = true; say(m.m === 500 ? "Haustür erreicht!" : m.name, true); }
    if (!milestonesShown.weiter && d >= 515) { milestonesShown.weiter = true; say("… und dran vorbei.", true); }
    if (Math.abs(th) > T_FALL) { fall(); }
  }

  /* ---------- Effekte ---------- */
  let sayEl = null;
  function say(text, big) {
    if (!sayEl) return;
    sayEl.textContent = text; sayEl.className = "pl-say show" + (big ? " big" : "");
    clearTimeout(say._t); say._t = setTimeout(() => { if (sayEl) sayEl.className = "pl-say"; }, big ? 1500 : 900);
  }
  /* Partikel hängen an der Welt (sx/sy = Bildschirm beim Entstehen, d0 = Strecke dabei) */
  const feet = () => ({ x: W * .34, y: H * .77 });
  function splash(c, n) { const f = feet(); for (let i = 0; i < n; i++) fx.push({ sx: f.x + (Math.random() * 40 - 10) * U, sy: f.y, d0: d, vx: (Math.random() * 2 - 1) * 2.6, vy: -2.2 - Math.random() * 2.8, c, t: 0, life: .75, g: 9, r: 3 + Math.random() * 3 }); }
  function sparks() { const f = feet(); for (let i = 0; i < 10; i++) fx.push({ sx: f.x + 14 * U, sy: f.y, d0: d, vx: (Math.random() * 2 - 0.4) * 2.2, vy: -1.5 - Math.random() * 2, c: i % 2 ? "#ffe08a" : "#c9cede", t: 0, life: .45, g: 9, r: 2 }); }
  function peel() { const f = feet(); fx.push({ kind: "peel", sx: f.x + 8 * U, sy: f.y - 6 * U, d0: d, vx: 3.4, vy: -5.2, c: "#ffd23f", t: 0, life: 1.3, g: 9, r: 1 }); }

  /* ---------- Zeichnen ---------- */
  const PX = () => 46 * U;  /* Pixel pro Meter */
  function resize() {
    const r = cv.getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    U = Math.max(0.6, Math.min(1.5, Math.min(H / 760, W / 390)));
  }
  let stars = null, houses = null;
  function seed() {
    stars = Array.from({ length: 50 }, () => ({ x: Math.random(), y: Math.random() * .45, r: Math.random() * 1.3 + .3, tw: Math.random() * 6 }));
    houses = Array.from({ length: 14 }, (_, i) => ({ w: 70 + Math.random() * 70, h: 90 + Math.random() * 120, roof: Math.random() < .5, win: Array.from({ length: 8 }, () => Math.random() < .35), c: ["#1a2152", "#1e2660", "#171c47", "#222a68"][i % 4] }));
  }
  function scene(ground) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#070b24"); g.addColorStop(.55, "#18205a"); g.addColorStop(1, "#2b2f6e");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    stars.forEach((s) => { ctx.globalAlpha = .4 + .5 * Math.abs(Math.sin(tms / 900 + s.tw)); ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff6d8"; ctx.beginPath(); ctx.arc(W * .8, H * .14, 26 * U, 0, 7); ctx.fill();
    ctx.fillStyle = "#18205a"; ctx.beginPath(); ctx.arc(W * .8 + 11 * U, H * .14 - 6 * U, 24 * U, 0, 7); ctx.fill();
    if (XM) santaFly();
    /* Häuser (langsam, Parallaxe) */
    const off = (d * PX() * .25) % (houses.reduce((s, h) => s + h.w * U + 14 * U, 0));
    let x = -off;
    for (let rep = 0; rep < 3 && x < W; rep++) for (const h of houses) {
      const w = h.w * U, hh = h.h * U, top = ground - 26 * U - hh;
      if (x + w > 0 && x < W) {
        ctx.fillStyle = h.c; ctx.fillRect(x, top, w, hh + 30 * U);
        if (h.roof) { ctx.beginPath(); ctx.moveTo(x - 4 * U, top); ctx.lineTo(x + w / 2, top - 28 * U); ctx.lineTo(x + w + 4 * U, top); ctx.fill(); }
        h.win.forEach((on, i) => { const cx = x + 12 * U + (i % 2) * (w / 2), cy = top + 16 * U + Math.floor(i / 2) * 28 * U; if (cy < ground - 40 * U) { ctx.fillStyle = on ? "#ffd56b" : "#0f143a"; ctx.fillRect(cx, cy, 14 * U, 16 * U);
          /* Dezember: Schwibbogen im Fenster (Erzgebirge lässt grüßen) */
          if (XM && on && i % 3 !== 2) { ctx.fillStyle = "#6a3a14"; ctx.beginPath(); ctx.arc(cx + 7 * U, cy + 15 * U, 6 * U, Math.PI, 0); ctx.lineTo(cx + 13 * U, cy + 16 * U); ctx.lineTo(cx + 1 * U, cy + 16 * U); ctx.fill();
            ctx.fillStyle = "#ffd56b"; ctx.beginPath(); ctx.arc(cx + 7 * U, cy + 15 * U, 4 * U, Math.PI, 0); ctx.fill();
            ctx.fillStyle = "#fff6d8"; for (let k = 0; k < 5; k++) { const an = Math.PI + (k + .5) / 5 * Math.PI; ctx.beginPath(); ctx.arc(cx + 7 * U + Math.cos(an) * 7.2 * U, cy + 15 * U + Math.sin(an) * 7.2 * U, 1 * U, 0, 7); ctx.fill(); } } } });
        if (XM) { ctx.fillStyle = "#e8eef9";
          if (h.roof) { ctx.beginPath(); ctx.moveTo(x - 5 * U, top + 1 * U); ctx.lineTo(x + w / 2, top - 29.5 * U); ctx.lineTo(x + w + 5 * U, top + 1 * U); ctx.lineTo(x + w - 2 * U, top + 2 * U); ctx.quadraticCurveTo(x + w * .8, top - 9 * U, x + w * .66, top - 15 * U); ctx.lineTo(x + w / 2, top - 22 * U); ctx.quadraticCurveTo(x + w * .3, top - 10 * U, x + 4 * U, top + 3 * U); ctx.closePath(); ctx.fill(); }
          else { ctx.beginPath(); ctx.roundRect(x - 2 * U, top - 5 * U, w + 4 * U, 8 * U, 4 * U); ctx.fill(); }
          for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(x + w * (.3 + k * .4), top - (h.roof ? 0 : 5) * U, w * .12, 3 * U, 0, Math.PI, 0); ctx.fill(); } }
      }
      x += w + 14 * U;
    }
  }
  /* ===== Dezember: Weihnachtsmann fliegt mit dem Rentierschlitten über den Himmel (alle 20 s, ca. 7 s sichtbar) ===== */
  function reindeer(x, y, ph, lead) {
    const c = "#8a5530", dk = "#6b3f22";
    ctx.save(); ctx.translate(x, y);
    /* Beine im Galopp */
    ctx.strokeStyle = dk; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    [[-9, 0], [-5, 1.6], [8, .8], [12, 2.4]].forEach(([lx, o]) => { const a = Math.sin(ph + o) * .7; ctx.beginPath(); ctx.moveTo(lx, 4); ctx.lineTo(lx + Math.sin(a) * 9, 4 + Math.cos(a) * 9); ctx.stroke(); });
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(2, 0, 15, 7, -.08, 0, 7); ctx.fill();
    ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.ellipse(16, -3, 3.5, 3, 0, 0, 7); ctx.fill();
    /* Hals + Kopf (Blick nach links) */
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-16, -15); ctx.lineTo(-11, -17); ctx.lineTo(-3, -3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-17, -17, 6, 4.2, -.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-22, -15.5, 3.4, 2.6, -.2, 0, 7); ctx.fill();
    ctx.strokeStyle = "#e9cf9a"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-15, -20); ctx.lineTo(-13, -28); ctx.moveTo(-14, -24); ctx.lineTo(-18, -27); ctx.moveTo(-13, -28); ctx.lineTo(-9, -31); ctx.moveTo(-12, -20); ctx.lineTo(-8, -26); ctx.lineTo(-4, -27); ctx.stroke();
    ctx.fillStyle = "#1a1020"; ctx.beginPath(); ctx.arc(-18, -18.5, 1, 0, 7); ctx.fill();
    if (lead) { const g = ctx.createRadialGradient(-25, -15.5, 0, -25, -15.5, 9); g.addColorStop(0, "rgba(255,80,80,.8)"); g.addColorStop(1, "rgba(255,80,80,0)"); ctx.fillStyle = g; ctx.fillRect(-34, -25, 18, 18); ctx.fillStyle = "#ff3b3b"; }
    else ctx.fillStyle = "#2a1a14";
    ctx.beginPath(); ctx.arc(-25, -15.5, lead ? 2.4 : 1.6, 0, 7); ctx.fill();
    /* Geschirr */
    ctx.fillStyle = "#c4362f"; ctx.fillRect(-4, -6, 4, 12); ctx.fillStyle = "#e9b77c"; ctx.beginPath(); ctx.arc(-2, 6, 1.6, 0, 7); ctx.fill();
    ctx.restore();
  }
  function santaFly() {
    const per = 20, vis = 7, t = (tms / 1000) % per;
    if (t > vis) return;
    const k = t / vis, sc = U * .95;
    const x0 = W + 260 * sc - k * (W + 560 * sc), y0 = H * .25 + Math.sin(k * Math.PI * 2) * 14 * U - k * 30 * U, ph = tms / 90;
    ctx.save(); ctx.translate(x0, y0); ctx.scale(sc, sc); ctx.rotate(.05);
    /* Glitzerspur hinter dem Schlitten */
    ctx.fillStyle = "#ffe7a8";
    for (let i = 0; i < 14; i++) { const sx = 70 + i * 13, sy = 14 + Math.sin(i * .9 + tms / 300) * 5 + i * 1.6; ctx.globalAlpha = (1 - i / 14) * .8; ctx.beginPath(); ctx.arc(sx, sy, 2.2 - i * .12, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    /* Zügel */
    ctx.strokeStyle = "#e9b77c"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-60, 8 + Math.sin(ph) * 2, -122, -2); ctx.stroke();
    [-46, -90, -134].forEach((rx, i) => reindeer(rx, 2 + Math.sin(ph + i) * 2.5, ph + i * 1.3, i === 2));
    /* Sack */
    ctx.fillStyle = "#8a6a3a"; ctx.beginPath(); ctx.ellipse(46, -12, 13, 15, .25, 0, 7); ctx.fill();
    ctx.fillStyle = "#6e5230"; ctx.beginPath(); ctx.ellipse(41, -26, 5, 3, .3, 0, 7); ctx.fill();
    ctx.fillStyle = "#c4362f"; ctx.fillRect(38, -32, 8, 6); ctx.fillStyle = "#2f6b3c"; ctx.fillRect(46, -33, 7, 7); ctx.fillStyle = "#e9b77c"; ctx.fillRect(41, -32, 2, 6);
    /* Weihnachtsmann (fehlt, wenn man ihn selbst spielt – die Rentiere suchen ihn) */
    const solo = fig && fig.santa;
    if (!solo) {
    ctx.fillStyle = "#c4362f"; ctx.beginPath(); ctx.ellipse(20, -12, 13, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.ellipse(11, -16, 9, 10, .2, 0, 7); ctx.fill();
    ctx.fillStyle = "#f1c9a5"; ctx.beginPath(); ctx.arc(14, -27, 7, 0, 7); ctx.fill();
    ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.ellipse(10, -22, 6, 7, .3, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8505b"; ctx.beginPath(); ctx.arc(8.5, -27, 2, 0, 7); ctx.fill();
    ctx.fillStyle = "#1a1020"; ctx.beginPath(); ctx.arc(11, -30, 1, 0, 7); ctx.fill();
    ctx.fillStyle = "#c4362f"; ctx.beginPath(); ctx.moveTo(7, -32); ctx.quadraticCurveTo(14, -46, 28, -38); ctx.lineTo(21, -32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.roundRect(6, -35, 17, 5, 2.5); ctx.fill(); ctx.beginPath(); ctx.arc(28.5, -37.5, 3, 0, 7); ctx.fill();
    /* Arm winkt */
    ctx.save(); ctx.translate(22, -20); ctx.rotate(-2.3 + Math.sin(tms / 160) * .35);
    ctx.strokeStyle = "#c4362f"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke();
    ctx.fillStyle = "#1a1a1e"; ctx.beginPath(); ctx.arc(0, 14, 3, 0, 7); ctx.fill(); ctx.restore();
    }
    /* Schlitten */
    ctx.fillStyle = "#a8202c";
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.quadraticCurveTo(-10, 4, 0, 6); ctx.lineTo(56, 6); ctx.quadraticCurveTo(64, 4, 62, -14); ctx.lineTo(54, -12); ctx.lineTo(50, -2); ctx.lineTo(4, -2); ctx.quadraticCurveTo(0, -6, 2, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c4362f"; ctx.fillRect(4, -2, 46, 6);
    ctx.strokeStyle = "#e9b77c"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(6, 1); ctx.lineTo(50, 1); ctx.stroke();
    ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-14, 12, -9, 14); ctx.lineTo(60, 14); ctx.moveTo(10, 6); ctx.lineTo(10, 14); ctx.moveTo(46, 6); ctx.lineTo(46, 14); ctx.stroke();
    ctx.restore();
    /* „Ho ho ho!“ in der Mitte des Flugs */
    if (k > .35 && k < .65) { const al = Math.sin((k - .35) / .3 * Math.PI);
      ctx.globalAlpha = al; ctx.font = `800 ${14 * U}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = "center"; ctx.fillStyle = "#fff6d8";
      ctx.lineWidth = 4 * U; ctx.strokeStyle = "rgba(10,14,40,.55)"; const txt = solo ? "Chef, wo bist du?!" : "Ho ho ho!"; ctx.strokeText(txt, x0 + 30 * sc, y0 + 38 * sc); ctx.fillText(txt, x0 + 30 * sc, y0 + 38 * sc); ctx.globalAlpha = 1; }
  }
  function worldX(m) { return W * .34 + (m - d) * PX(); }
  function lamp(x, ground) {
    ctx.strokeStyle = "#3a4176"; ctx.lineWidth = 5 * U; ctx.beginPath(); ctx.moveTo(x, ground); ctx.lineTo(x, ground - 170 * U); ctx.lineTo(x + 22 * U, ground - 176 * U); ctx.stroke();
    const gl = ctx.createRadialGradient(x + 24 * U, ground - 170 * U, 2, x + 24 * U, ground - 120 * U, 120 * U);
    gl.addColorStop(0, "rgba(255,214,120,.55)"); gl.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(x + 24 * U, ground - 170 * U); ctx.lineTo(x - 50 * U, ground); ctx.lineTo(x + 100 * U, ground); ctx.fill();
    ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.ellipse(x + 24 * U, ground - 172 * U, 9 * U, 5 * U, 0, 0, 7); ctx.fill();
    if (XM) { ctx.fillStyle = "#eef3fb"; ctx.beginPath(); ctx.ellipse(x + 10 * U, ground - 178 * U, 16 * U, 4 * U, -.25, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, ground - 2 * U, 16 * U, 7 * U, 0, Math.PI, 0); ctx.fill(); }
  }
  function sign(x, ground, kind) {
    const u = U;
    ctx.save(); ctx.translate(x, ground);
    if (kind === 0) { /* Start: ExMa */
      ctx.fillStyle = "#2a1640"; ctx.fillRect(-150 * u, -190 * u, 190 * u, 190 * u);
      ctx.fillStyle = "#3b1f5a"; ctx.fillRect(-60 * u, -110 * u, 50 * u, 110 * u);
      ctx.font = `${26 * u}px "Dela Gothic One", sans-serif`; ctx.textAlign = "center"; ctx.fillStyle = "#ff3fc8"; ctx.shadowColor = "#ff3fc8"; ctx.shadowBlur = 16 * u; ctx.fillText("EXMA", -55 * u, -140 * u); ctx.shadowBlur = 0;
    } else if (kind === 50) { ctx.fillStyle = "#cfd6ff"; ctx.fillRect(-3 * u, -120 * u, 6 * u, 120 * u); ctx.fillStyle = "#2d6bff"; ctx.fillRect(-22 * u, -160 * u, 44 * u, 44 * u); ctx.fillStyle = "#fff"; ctx.font = `${30 * u}px "Dela Gothic One", sans-serif`; ctx.textAlign = "center"; ctx.fillText("P", 0, -126 * u); }
    else if (kind === 150) { ctx.fillStyle = "#cfd6ff"; ctx.fillRect(-3 * u, -150 * u, 6 * u, 150 * u); ctx.fillStyle = "#f6c518"; ctx.beginPath(); ctx.arc(0, -160 * u, 22 * u, 0, 7); ctx.fill(); ctx.fillStyle = "#1b7a3a"; ctx.font = `${24 * u}px "Dela Gothic One", sans-serif`; ctx.textAlign = "center"; ctx.fillText("H", 0, -151 * u); ctx.strokeStyle = "rgba(200,220,255,.5)"; ctx.lineWidth = 3 * u; ctx.strokeRect(20 * u, -110 * u, 90 * u, 110 * u); }
    else if (kind === 300) { ctx.fillStyle = "#3a1a14"; ctx.fillRect(-20 * u, -170 * u, 170 * u, 170 * u); ctx.fillStyle = "#ffb347"; ctx.fillRect(0, -100 * u, 130 * u, 60 * u); ctx.fillStyle = "#e3344a"; ctx.fillRect(-20 * u, -170 * u, 170 * u, 40 * u); ctx.fillStyle = "#fff"; ctx.font = `${22 * u}px "Dela Gothic One", sans-serif`; ctx.textAlign = "center"; ctx.fillText("DÖNER", 65 * u, -142 * u); }
    else if (kind === 500) { ctx.fillStyle = "#2e3a7a"; ctx.fillRect(-60 * u, -200 * u, 160 * u, 200 * u); ctx.fillStyle = "#8a4b22"; ctx.fillRect(-10 * u, -120 * u, 56 * u, 120 * u); ctx.fillStyle = "#ffd56b"; ctx.beginPath(); ctx.arc(36 * u, -60 * u, 4 * u, 0, 7); ctx.fill(); ctx.fillStyle = "#ffd56b"; ctx.font = `${14 * u}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = "center"; ctx.fillText("Nr. 5", 18 * u, -130 * u); ctx.fillStyle = "#c0392b"; ctx.fillRect(-16 * u, -6 * u, 68 * u, 6 * u); }
    ctx.restore();
  }
  function groundThings(ground) {
    /* Laternen alle 11 m */
    const first = Math.floor((d - 20) / 11) * 11;
    for (let m = first; m < d + 30; m += 11) { const x = worldX(m + 5); if (x > -150 && x < W + 150) lamp(x, ground); }
    [0, 50, 150, 300, 500].forEach((m) => { const x = worldX(m + (m ? 2 : -3)); if (x > -260 && x < W + 260) sign(x, ground, m); });
    /* Gehweg (im Dezember verschneit) */
    ctx.fillStyle = XM ? "#9ba8cf" : "#3b3f6b"; ctx.fillRect(0, ground, W, H - ground);
    ctx.fillStyle = XM ? "#dfe7f6" : "#4a4f82"; ctx.fillRect(0, ground, W, 8 * U);
    if (XM) { const t0 = Math.floor((d - 15) / 1.3) * 1.3; ctx.fillStyle = "#eef3fb";
      for (let m = t0; m < d + 20; m += 1.3) { const x = worldX(m); ctx.beginPath(); ctx.ellipse(x, ground + 1 * U, (14 + (Math.abs(Math.sin(m * 7.3)) * 14)) * U, (4 + Math.abs(Math.sin(m * 3.1)) * 3) * U, 0, Math.PI, 0); ctx.fill(); } }
    ctx.strokeStyle = XM ? "rgba(40,50,110,.1)" : "rgba(255,255,255,.07)"; ctx.lineWidth = 2;
    const t0 = Math.floor((d - 15) / 2) * 2;
    for (let m = t0; m < d + 20; m += 2) { const x = worldX(m); ctx.beginPath(); ctx.moveTo(x, ground + 8 * U); ctx.lineTo(x - 18 * U, H); ctx.stroke(); }
    ctx.fillStyle = "#23264a"; ctx.fillRect(0, ground + 70 * U, W, H);
    if (XM) { ctx.fillStyle = "#cfd8ee"; ctx.fillRect(0, ground + 66 * U, W, 5 * U); ctx.fillStyle = "rgba(220,230,250,.18)"; ctx.fillRect(0, ground + 71 * U, W, 10 * U); }
    /* Kotzlachen bleiben liegen */
    decals.forEach((k) => { const x = worldX(k.m); if (x < -120 || x > W + 120) return; const w = (16 + 34 * k.w) * U;
      ctx.fillStyle = "rgba(170,205,70,.9)"; ctx.beginPath(); ctx.ellipse(x, ground + 4 * U, w, 6 * U + 2 * U * k.w, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#d8ea7a"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + (i - 2.5) * w / 3.2, ground + 2 * U + (i % 2) * 3 * U, 2.6 * U, 0, 7); ctx.fill(); } });
    /* Hindernisse am Boden */
    for (const ev of events) {
      if (!ev.ground) continue;
      const x = worldX(ev.at); if (x < -200 || x > W + 300) continue;
      ctx.save(); ctx.translate(x, ground + 3 * U);
      if (ev.k === "pfuetze" && XM) {
        const ig = ctx.createLinearGradient(-40 * U, 0, 40 * U, 0); ig.addColorStop(0, "#9fd0f2"); ig.addColorStop(.5, "#d9f1ff"); ig.addColorStop(1, "#8ec4ea");
        ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(0, 0, 42 * U, 7.5 * U, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.4 * U; ctx.stroke();
        ctx.strokeStyle = "rgba(90,140,190,.55)"; ctx.lineWidth = 1 * U; ctx.beginPath(); ctx.moveTo(-14 * U, -2 * U); ctx.lineTo(-4 * U, 1 * U); ctx.lineTo(6 * U, -3 * U); ctx.lineTo(18 * U, 2 * U); ctx.moveTo(-4 * U, 1 * U); ctx.lineTo(-2 * U, 5 * U); ctx.moveTo(6 * U, -3 * U); ctx.lineTo(10 * U, -6 * U); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(-20 * U, -2 * U, 9 * U, 1.4 * U, -.08, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(24 * U, 1 * U, 5 * U, 1 * U, -.08, 0, 7); ctx.fill();
        const tw = Math.abs(Math.sin(tms / 260 + ev.at)); ctx.globalAlpha = tw; ctx.fillStyle = "#fff"; ctx.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? 1 * U : 4.5 * U, aa = k * Math.PI / 4; ctx.lineTo(-24 * U + Math.cos(aa) * rr, -4 * U + Math.sin(aa) * rr); } ctx.fill(); ctx.globalAlpha = 1;
      } else if (ev.k === "pfuetze") { ctx.fillStyle = "#4f86ff"; ctx.beginPath(); ctx.ellipse(0, 0, 38 * U, 7 * U, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.ellipse(-10 * U, -1 * U, 12 * U, 2 * U, 0, 0, 7); ctx.fill(); }
      if (ev.k === "gully") {
        const k = ev.hit != null ? Math.max(0, 1 - (tms - ev.hit) / 450) : 0, j = k * Math.abs(Math.sin((tms - (ev.hit || 0)) / 40));
        ctx.fillStyle = "#0c0d1c"; ctx.beginPath(); ctx.ellipse(0, 0, 27 * U, 6.5 * U, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(0, -7 * U * j); ctx.rotate(-0.12 * j);
        ctx.fillStyle = "#2a2d48"; ctx.beginPath(); ctx.ellipse(0, -1 * U, 26 * U, 6 * U, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "#6a70a6"; ctx.lineWidth = 2 * U; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 8 * U, -5 * U); ctx.lineTo(i * 8 * U, 3 * U); ctx.stroke(); }
        ctx.restore();
      }
      if (ev.k === "banane" && !ev.done) bananaShape(1.35);
      if (ev.k === "flasche" && !ev.taken) { ctx.translate(0.55 * PX(), 0); ctx.rotate(-1.35); ctx.fillStyle = "#3f8f4a"; ctx.fillRect(-5 * U, -30 * U, 10 * U, 30 * U); ctx.fillRect(-2.5 * U, -42 * U, 5 * U, 12 * U); ctx.fillStyle = "#f6c518"; ctx.fillRect(-5 * U, -20 * U, 10 * U, 9 * U); }
      if (ev.k === "kopf") { const len = ev.len * PX(); ctx.fillStyle = "#5a5e8c"; for (let i = 0; i < len; i += 14 * U) for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.ellipse(i + (j ? 7 * U : 0), j * 7 * U, 6 * U, 3 * U, 0, 0, 7); ctx.fill(); } }
      ctx.restore();
    }
  }

  function bananaShape(sc) {
    ctx.save(); ctx.scale(sc * U, sc * U);
    ctx.lineJoin = "round"; ctx.lineWidth = 2.4; ctx.strokeStyle = "#5a3d08";
    ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(-18, -3); ctx.quadraticCurveTo(-4, -20, 16, -6); ctx.lineTo(19, -9); ctx.lineTo(18, -4); ctx.quadraticCurveTo(-2, -9, -18, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f2b81d"; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(-16, 4, -22, 2); ctx.quadraticCurveTo(-14, -2, -10, -6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -6); ctx.quadraticCurveTo(14, 4, 22, 3); ctx.quadraticCurveTo(14, -1, 10, -7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(-2, -12, 7, 1.8, -0.3, 0, 7); ctx.fill();
    ctx.restore();
  }
  /* Figur zeichnen: Drehpunkt sind die Füße, th > 0 = nach vorne (rechts) geneigt.
     opts: hop (Hüpfer), bend (Oberkörper vor), front (Arm-Winkel vorne), sick/puff/mouthOpen/wide (Gesicht), drink, headTilt */
  const mix = (a, b, k) => a + (b - a) * k;
  /* Pose setzt schnell ein (0,15 s), hält und klingt in den letzten 0,3 s aus */
  const poseK = () => pose ? Math.min(1, pose.t / 0.15) * Math.min(1, (pose.dur - pose.t) / 0.3) : 0;
  function person(x, ground, ang, opts = {}) {
    const f = fig, u = U * 1.32, a = opts.alpha == null ? 1 : opts.alpha;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, ground - (opts.hop || 0)); ctx.rotate(ang);
    const ph = opts.still ? 0 : walk, sw = Math.sin(ph), sw2 = Math.sin(ph + Math.PI);
    const legL = 60 * u, hipY = -64 * u, shY = -112 * u;
    const shade = (c, k) => { const n = parseInt(c.slice(1), 16); const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k); return `rgb(${r},${g},${b})`; };
    const P = opts.ghost || opts.fall ? null : pose, pe = poseK();
    const drunk = Math.min(1, 0.5 + d / 300);
    const castSw = f.cast ? 0.25 : 1;
    /* Beine mit Knie, das beim Gehen einknickt */
    const leg = (s, front) => {
      let ang2 = s * 0.55 * castSw;
      if (P) { const tgt = P.k === "slip" ? (front ? 1.2 : -0.5) : P.k === "banana" ? (front ? 1.55 : 1.15) : (front ? -0.8 : 0.35); ang2 = mix(ang2, tgt, pe); }
      const cast = f.cast && front;
      let knee = cast ? 0 : Math.max(0, Math.sin(ph + (front ? 0 : Math.PI) + 0.9)) * 0.6 * castSw;
      if (P && P.k === "stumble" && !cast) knee = mix(knee, 0.9, pe);
      if (P && P.k !== "stumble" && !cast) knee = mix(knee, 0.15, pe);
      ctx.save(); ctx.translate(front ? 4 * u : -4 * u, hipY); ctx.rotate(-ang2);
      ctx.strokeStyle = cast ? "#f4f4f4" : (front ? f.pants : shade(f.pants, .72)); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = (cast ? 17 : 14) * u;
      const t1 = legL * 0.5, sl = legL * 0.5 - 6 * u, fx2 = -Math.sin(knee) * sl, fy2 = t1 + Math.cos(knee) * sl;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, t1); ctx.lineTo(fx2, fy2); ctx.stroke();
      const boot = XM && !cast;
      if (boot) { /* Winterstiefel mit Fellrand */
        const dx = fx2, dy = fy2 - t1, L = Math.hypot(dx, dy) || 1, bx = dx * .55, by = t1 + dy * .55;
        ctx.strokeStyle = f.santa ? (front ? "#1f1f24" : "#141418") : front ? "#5a3a24" : "#47301f"; ctx.lineWidth = 15.5 * u; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(fx2, fy2); ctx.stroke();
        ctx.strokeStyle = "#efe6d4"; ctx.lineWidth = 17 * u; ctx.lineCap = "butt"; ctx.beginPath(); ctx.moveTo(bx - dx / L * 3 * u, by - dy / L * 3 * u); ctx.lineTo(bx + dx / L * 2 * u, by + dy / L * 2 * u); ctx.stroke(); ctx.lineCap = "round";
      }
      ctx.fillStyle = cast ? "#f4f4f4" : boot ? (f.santa ? (front ? "#1f1f24" : "#141418") : front ? "#5a3a24" : "#47301f") : f.shoe; ctx.beginPath(); ctx.ellipse(fx2 + 6 * u, fy2 + 4 * u, 12 * u, 6 * u, -knee * 0.4, 0, 7); ctx.fill();
      ctx.restore();
    };
    leg(sw2, false);
    leg(sw, true);
    /* Krücken */
    if (f.cast) { ctx.strokeStyle = "#b9c0d6"; ctx.lineWidth = 5 * u; [[-26, 1], [28, -1]].forEach(([dx, s]) => { ctx.beginPath(); ctx.moveTo(dx * u + sw * 10 * u * s, 0); ctx.lineTo(dx * .5 * u, shY + 30 * u); ctx.stroke(); }); }
    /* Oberkörper schwankt um die Hüfte */
    const bend = (opts.bend || 0) + (opts.ghost ? 0 : Math.sin(tms / 330) * 0.08 * drunk);
    ctx.save(); ctx.translate(0, hipY); ctx.rotate(bend); ctx.translate(0, -hipY);
    if (f.backpack) { ctx.fillStyle = "#e3344a"; ctx.beginPath(); ctx.roundRect(-34 * u, shY + 6 * u, 18 * u, 46 * u, 8 * u); ctx.fill(); }
    ctx.fillStyle = f.top;
    if (f.belly) { ctx.beginPath(); ctx.ellipse(4 * u, (hipY + shY) / 2 + 6 * u, 26 * u, 30 * u, 0, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.roundRect(-18 * u, shY, 36 * u, hipY - shY + 8 * u, 12 * u); ctx.fill();
    if (f.jacket) { ctx.fillStyle = "#4b74a8"; ctx.fillRect(-18 * u, shY + 4 * u, 8 * u, hipY - shY); ctx.fillRect(10 * u, shY + 4 * u, 8 * u, hipY - shY); }
    if (f.hawaii) { ctx.fillStyle = "#ffe066"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((-10 + (i % 3) * 10) * u, shY + (10 + i * 9) * u, 3.5 * u, 0, 7); ctx.fill(); } }
    if (f.glitter) { ctx.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 8; i++) { ctx.fillRect((-14 + (i * 7) % 28) * u, shY + (6 + i * 5) * u, 2 * u, 2 * u); } }
    if (f.jersey) { ctx.fillStyle = "#fff"; ctx.font = `${16 * u}px "Dela Gothic One", sans-serif`; ctx.textAlign = "center"; ctx.fillText("10", 2 * u, shY + 30 * u); }
    if (f.team) { ctx.fillStyle = "#ff3fc8"; ctx.font = `${10 * u}px "Dela Gothic One", sans-serif`; ctx.textAlign = "center"; ctx.fillText("EXMA", 0, shY + 24 * u); }
    if (f.hood) { ctx.fillStyle = f.top; ctx.beginPath(); ctx.ellipse(-10 * u, shY - 2 * u, 16 * u, 9 * u, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(4 * u, shY + 4 * u); ctx.lineTo(6 * u, shY + 22 * u); ctx.stroke(); }
    if (f.santa) { /* Mantel: Fellstreifen, Gürtel mit Goldschnalle, Fellsaum */
      ctx.fillStyle = "#f3ead8";
      ctx.beginPath(); ctx.roundRect(-3 * u, shY + 2 * u, 9 * u, hipY - shY + 6 * u, 4 * u); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-21 * u, hipY + 1 * u, 52 * u, 10 * u, 5 * u); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.06)"; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc((-16 + k * 9) * u, hipY + 9 * u, 3 * u, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#1a1a1e"; ctx.beginPath(); ctx.roundRect(-20 * u, hipY - 14 * u, 50 * u, 8 * u, 2 * u); ctx.fill();
      ctx.strokeStyle = "#e9b77c"; ctx.lineWidth = 2.4 * u; ctx.beginPath(); ctx.roundRect(-1 * u, hipY - 16 * u, 11 * u, 12 * u, 2 * u); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.ellipse(-8 * u, (hipY + shY) / 2, 4 * u, 16 * u, 0, 0, 7); ctx.fill();
    } else if (XM) { /* offene Steppjacke über dem eigenen Oberteil */
      const wj = (WIN[f.id] || WIN.hoodie)[0], bot = hipY + 12 * u, hgt = bot - (shY - 3 * u), wide = f.belly ? 6 * u : 0;
      ctx.fillStyle = wj;
      ctx.beginPath(); ctx.roundRect(-22 * u, shY - 3 * u, 17 * u, hgt, [13 * u, 3 * u, 3 * u, 9 * u]); ctx.fill();
      ctx.beginPath(); ctx.roundRect(6 * u + wide, shY - 3 * u, 16 * u, hgt, [3 * u, 13 * u, 9 * u, 3 * u]); ctx.fill();
      ctx.strokeStyle = shade(wj, .78); ctx.lineWidth = 1.6 * u;
      for (let k = 1; k < 5; k++) { const yy = shY - 3 * u + hgt * k / 5; ctx.beginPath(); ctx.moveTo(-21 * u, yy); ctx.quadraticCurveTo(-13 * u, yy + 2.2 * u, -6 * u, yy); ctx.moveTo(7 * u + wide, yy); ctx.quadraticCurveTo(14 * u + wide, yy + 2.2 * u, 21 * u + wide, yy); ctx.stroke(); }
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.moveTo(-6 * u, shY + 2 * u); ctx.lineTo(-6 * u, bot - 3 * u); ctx.moveTo(7 * u + wide, shY + 2 * u); ctx.lineTo(7 * u + wide, bot - 3 * u); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.roundRect(-19 * u, shY + 1 * u, 4 * u, hgt * .55, 2 * u); ctx.fill();
    }
    /* Arme: schlenkern, rudern beim Kippen, Posen */
    const arm = (base, front) => {
      ctx.save(); ctx.translate(0, shY + 6 * u); ctx.rotate(base);
      const sc = XM ? (WIN[f.id] || WIN.hoodie)[0] : f.jacket ? "#4b74a8" : f.top;
      ctx.strokeStyle = front ? sc : shade(sc, .75); ctx.lineCap = "round"; ctx.lineWidth = (XM ? 14.5 : 12) * u;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 44 * u); ctx.stroke();
      if (front && holdBottle && !opts.ghost) {
        ctx.save(); ctx.translate(0, 50 * u); ctx.rotate(opts.drink ? 2.3 : 0);
        ctx.fillStyle = "#3f8f4a"; ctx.fillRect(-5 * u, -4 * u, 10 * u, 22 * u); ctx.fillRect(-2.5 * u, 18 * u, 5 * u, 9 * u);
        ctx.fillStyle = "#f6c518"; ctx.fillRect(-5 * u, 3 * u, 10 * u, 7 * u); ctx.restore();
      }
      if (XM) { /* Fäustlinge mit Bündchen */
        const gc = (WIN[f.id] || WIN.hoodie)[2];
        ctx.fillStyle = front ? gc : shade(gc, .8); ctx.beginPath(); ctx.ellipse(0, 50 * u, 7 * u, 8.5 * u, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-5 * u, 46 * u, 3 * u, 4.2 * u, -.5, 0, 7); ctx.fill();
        ctx.fillStyle = "#efe6d4"; ctx.beginPath(); ctx.roundRect(-7.5 * u, 40 * u, 15 * u, 5 * u, 2.5 * u); ctx.fill();
      } else { ctx.fillStyle = f.skin; ctx.beginPath(); ctx.arc(0, 48 * u, 6 * u, 0, 7); ctx.fill(); }
      if (front && f.band) { ctx.fillStyle = "#ff3fc8"; ctx.fillRect(-6 * u, 38 * u, 12 * u, 4 * u); }
      if (front && f.heels) { ctx.fillStyle = f.top; ctx.beginPath(); ctx.moveTo(-4 * u, 50 * u); ctx.lineTo(12 * u, 58 * u); ctx.lineTo(10 * u, 64 * u); ctx.lineTo(-6 * u, 60 * u); ctx.fill(); }
      ctx.restore();
    };
    const sway = Math.sin(tms / 400) * 0.25;
    let back = sw * 0.45 + 0.15 + sway, front = sw2 * 0.45 - 0.1 + sway;
    if (f.cast) { back = -0.25; front = 0.35; }
    const fl = opts.ghost ? 0 : Math.min(1, Math.max(0, (Math.abs(th) - 0.36) / 0.32));
    if (fl > 0) { back = mix(back, 2.0 + Math.sin(tms / 95) * 0.45, fl); front = mix(front, -2.0 + Math.sin(tms / 85 + 1) * 0.5, fl); }
    if (P) { if (P.k === "stumble") { back = mix(back, -1.1, pe); front = mix(front, -1.7, pe); } else { back = mix(back, 2.6, pe); front = mix(front, -2.7, pe); } }
    if (opts.reachBack > 0) back = 1.9;
    if (opts.front != null) front = opts.front;
    if (opts.fall) { back = -2.2; front = -2.5; }
    arm(back, false);
    /* Kopf wackelt am Hals */
    const hx = 2 * u, hy = shY - 26 * u, hr = 25 * u;
    ctx.fillStyle = f.skin; ctx.fillRect(-5 * u, shY - 8 * u, 10 * u, 10 * u);
    ctx.save(); ctx.translate(0, shY - 4 * u); ctx.rotate((opts.ghost ? 0 : Math.sin(tms / 290) * 0.12 * drunk) + (opts.headTilt || 0)); ctx.translate(0, -(shY - 4 * u));
    const sick = !!opts.sick;
    ctx.fillStyle = sick ? "#a9d77e" : f.skin; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.fill();
    ctx.fillStyle = f.hairC;
    if (f.hair === "short") { ctx.beginPath(); ctx.arc(hx - 2 * u, hy - 6 * u, hr * .95, Math.PI * 1.05, Math.PI * 2.05); ctx.fill(); }
    if (f.hair === "buzz") { ctx.beginPath(); ctx.arc(hx, hy - 4 * u, hr * .98, Math.PI * 1.1, Math.PI * 1.95); ctx.fill(); }
    if (f.hair === "curly") { for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(hx - 20 * u + i * 6.5 * u, hy - 18 * u - Math.sin(i) * 3 * u, 8 * u, 0, 7); ctx.fill(); } }
    if (f.hair === "bob") { ctx.beginPath(); ctx.arc(hx - 2 * u, hy - 4 * u, hr * 1.08, Math.PI * .95, Math.PI * 2.05); ctx.fill(); ctx.fillRect(hx - hr - 2 * u, hy - 6 * u, 12 * u, 26 * u); }
    if (f.hair === "long") { ctx.beginPath(); ctx.arc(hx - 2 * u, hy - 4 * u, hr * 1.06, Math.PI * .9, Math.PI * 2.05); ctx.fill(); ctx.beginPath(); ctx.roundRect(hx - hr - 6 * u, hy - 8 * u, 20 * u, 50 * u, 10 * u); ctx.fill(); }
    if (f.hair === "ponytail") { ctx.beginPath(); ctx.arc(hx - 2 * u, hy - 5 * u, hr * 1.02, Math.PI * 1.0, Math.PI * 2.05); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx - hr - 6 * u, hy - 12 * u + Math.sin(walk) * 3 * u, 8 * u, 18 * u, -0.6 + Math.sin(walk) * .2, 0, 7); ctx.fill(); }
    if (f.hood) { ctx.fillStyle = f.top; ctx.beginPath(); ctx.arc(hx - 6 * u, hy + 2 * u, hr * .9, Math.PI * .55, Math.PI * 1.25); ctx.lineTo(hx - 6 * u, hy + 2 * u); ctx.fill(); }
    if (f.santa) { /* Zipfelmütze, Spitze hängt nach hinten und wippt */
      const cy0 = hy - 10 * u, sw3 = Math.sin(tms / 240) * 3 * u;
      ctx.fillStyle = "#c4362f"; ctx.beginPath();
      ctx.moveTo(hx - hr - 1 * u, cy0 + 2 * u); ctx.quadraticCurveTo(hx - hr * .6, cy0 - hr * 1.5, hx + 4 * u, cy0 - hr * 1.05);
      ctx.quadraticCurveTo(hx + hr * .9, cy0 - hr * .7, hx + hr + 1 * u, cy0 + 2 * u); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx - hr * .2, cy0 - hr * 1.1); ctx.quadraticCurveTo(hx - hr * 1.2, cy0 - hr * 1.5, hx - hr * 1.55 + sw3, cy0 - hr * .35); ctx.lineTo(hx - hr * 1.25 + sw3, cy0 - hr * .3); ctx.quadraticCurveTo(hx - hr * .9, cy0 - hr * 1.05, hx - hr * .5, cy0 - hr * .6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.beginPath(); ctx.moveTo(hx + 4 * u, cy0 - hr * 1.05); ctx.quadraticCurveTo(hx + hr * .9, cy0 - hr * .7, hx + hr + 1 * u, cy0 + 2 * u); ctx.lineTo(hx + hr * .4, cy0 + 2 * u); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.roundRect(hx - hr * 1.1 - 1 * u, cy0 - 3 * u, hr * 2.2, 10 * u, 5 * u); ctx.fill();
      ctx.beginPath(); ctx.arc(hx - hr * 1.42 + sw3, cy0 - hr * .25, 7.5 * u, 0, 7); ctx.fill();
    } else if (XM) { /* Strickmütze mit Bommel */
      const hc = (WIN[f.id] || WIN.hoodie)[2], cy0 = hy - 9 * u;
      ctx.fillStyle = hc; ctx.beginPath(); ctx.ellipse(hx - 1 * u, cy0, hr * 1.04, hr * 1.02, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = shade(hc, .8); ctx.lineWidth = 1.5 * u;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(hx - 1 * u + k * 8 * u, cy0 - 2 * u); ctx.quadraticCurveTo(hx - 1 * u + k * 6 * u, cy0 - hr * .7, hx - 1 * u + k * 2.5 * u, cy0 - hr * .98); ctx.stroke(); }
      ctx.fillStyle = shade(hc, .86); ctx.beginPath(); ctx.roundRect(hx - hr * 1.08 - 1 * u, cy0 - 3 * u, hr * 2.16, 9 * u, 4.5 * u); ctx.fill();
      ctx.strokeStyle = shade(hc, .68); ctx.lineWidth = 1.2 * u; ctx.beginPath(); for (let k = 0; k < 9; k++) { const xx = hx - hr + 2 * u + k * hr * .23; ctx.moveTo(xx, cy0 - 2 * u); ctx.lineTo(xx, cy0 + 5 * u); } ctx.stroke();
      ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.arc(hx - 4 * u + Math.sin(tms / 300) * 1.5 * u, cy0 - hr - 5 * u, 7.5 * u, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.08)"; ctx.beginPath(); ctx.arc(hx - 2 * u, cy0 - hr - 3 * u, 5 * u, 0, 7); ctx.fill();
    }
    /* Gesicht: halb zu, rote Nase – oder weit auf beim Hicksen */
    ctx.strokeStyle = "#2a1a22"; ctx.lineWidth = 2.6 * u; ctx.lineCap = "round";
    if (f.shades) { ctx.fillStyle = "#14141c"; ctx.beginPath(); ctx.roundRect(hx + 2 * u, hy - 8 * u, 24 * u, 10 * u, 4 * u); ctx.fill(); }
    else [[hx + 8 * u, hy - 4 * u], [hx + 19 * u, hy - 4 * u]].forEach(([ex, ey]) => {
      ctx.beginPath();
      if (opts.fall) { ctx.moveTo(ex - 3 * u, ey - 3 * u); ctx.lineTo(ex + 3 * u, ey + 3 * u); ctx.moveTo(ex + 3 * u, ey - 3 * u); ctx.lineTo(ex - 3 * u, ey + 3 * u); ctx.stroke(); }
      else if (opts.wide) { ctx.fillStyle = "#fff"; ctx.arc(ex, ey, 4.6 * u, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#2a1a22"; ctx.beginPath(); ctx.arc(ex + 1 * u, ey, 1.9 * u, 0, 7); ctx.fill(); }
      else if (sick) { ctx.moveTo(ex - 3.5 * u, ey - 1 * u); ctx.lineTo(ex + 3.5 * u, ey + 1 * u); ctx.stroke(); }
      else { /* halb zugefallene Lider */
        ctx.fillStyle = "#fff"; ctx.ellipse(ex, ey + 0.6 * u, 4.2 * u, 3.4 * u, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#2a1a22"; ctx.beginPath(); ctx.arc(ex + 0.8 * u, ey + 1.6 * u, 1.8 * u, 0, 7); ctx.fill();
        ctx.fillStyle = shade(f.skin, .9); ctx.beginPath(); ctx.ellipse(ex, ey + 0.6 * u, 4.6 * u, 3.8 * u, 0, Math.PI, Math.PI * 2); ctx.lineTo(ex - 4.6 * u, ey + 0.9 * u); ctx.fill();
        ctx.lineWidth = 1.8 * u; ctx.beginPath(); ctx.moveTo(ex - 4.6 * u, ey + 0.9 * u); ctx.lineTo(ex + 4.6 * u, ey + 0.5 * u); ctx.stroke(); ctx.lineWidth = 2.6 * u; }
    });
    ctx.fillStyle = sick ? "rgba(120,170,60,.6)" : "rgba(255,90,110,.5)"; ctx.beginPath(); ctx.arc(hx + 18 * u, hy + 8 * u, (opts.puff ? 9 : 5.5) * u, 0, 7); ctx.fill();
    if (f.santa) { /* weißer Rauschebart */
      ctx.fillStyle = "#f6f1e6"; ctx.beginPath();
      ctx.moveTo(hx - 12 * u, hy - 2 * u); ctx.quadraticCurveTo(hx - 18 * u, hy + 26 * u, hx + 2 * u, hy + 38 * u);
      ctx.quadraticCurveTo(hx + 12 * u, hy + 42 * u, hx + 18 * u, hy + 32 * u); ctx.quadraticCurveTo(hx + 30 * u, hy + 22 * u, hx + 27 * u, hy + 7 * u);
      ctx.quadraticCurveTo(hx + 14 * u, hy + 4 * u, hx + 4 * u, hy + 10 * u); ctx.quadraticCurveTo(hx - 4 * u, hy + 4 * u, hx - 12 * u, hy - 2 * u); ctx.fill();
      ctx.fillStyle = "#e4dccb"; [[-6, 28], [4, 34], [14, 29]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(hx + dx * u, hy + dy * u, 5 * u, 0, 7); ctx.fill(); });
      ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.ellipse(hx + 15 * u, hy + 9 * u, 9 * u, 4.5 * u, -.25, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx + 28 * u, hy + 8 * u, 7 * u, 4 * u, .35, 0, 7); ctx.fill();
    }
    ctx.fillStyle = sick ? "#8fbf5a" : "#e8505b"; ctx.beginPath(); ctx.arc(hx + 25 * u, hy + 3 * u, 5 * u, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(hx + 26.5 * u, hy + 1.5 * u, 1.5 * u, 0, 7); ctx.fill();
    if (opts.mouthOpen) { ctx.fillStyle = "#3a1420"; ctx.beginPath(); ctx.ellipse(hx + 15 * u, hy + 13 * u, 5 * u, 6 * u, 0, 0, 7); ctx.fill(); }
    else if (opts.puff) { ctx.beginPath(); ctx.moveTo(hx + 10 * u, hy + 13 * u); ctx.lineTo(hx + 19 * u, hy + 13 * u); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(hx + 8 * u, hy + 11 * u); ctx.quadraticCurveTo(hx + 13 * u, hy + 17 * u, hx + 19 * u, hy + 10 * u); ctx.stroke(); }
    /* Sternchen kreisen um den Kopf */
    if (!opts.ghost && !opts.fall) {
      ctx.fillStyle = "#ffe066";
      for (let i = 0; i < 3; i++) { const an = tms / 420 + i * 2.09, sx = hx + Math.cos(an) * 24 * u, sy = hy - 34 * u + Math.sin(an) * 6 * u, r = (3.5 + Math.sin(an) * 1.2) * u;
        ctx.globalAlpha = a * (0.55 + 0.35 * drunk) * (0.6 + 0.4 * Math.sin(an)); ctx.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * .4 : r, aa = k * Math.PI / 4; ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); } ctx.fill(); }
      ctx.globalAlpha = a;
    }
    ctx.restore();
    if (XM && !f.santa) { /* Schal mit Streifen und flatterndem Ende */
      const sc2 = (WIN[f.id] || WIN.hoodie)[1], st = shade(sc2, .72);
      ctx.save(); ctx.translate(7 * u, shY + 1 * u); ctx.rotate(.18 + Math.sin(tms / 260) * .12 * drunk);
      ctx.fillStyle = sc2; ctx.beginPath(); ctx.roundRect(-4.5 * u, 0, 10 * u, 32 * u, 3 * u); ctx.fill();
      ctx.fillStyle = st; ctx.fillRect(-4.5 * u, 10 * u, 10 * u, 3.5 * u); ctx.fillRect(-4.5 * u, 18 * u, 10 * u, 3.5 * u);
      ctx.strokeStyle = sc2; ctx.lineWidth = 1.6 * u; ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.moveTo((-3 + k * 2.6) * u, 31 * u); ctx.lineTo((-3 + k * 2.6) * u, 36 * u); } ctx.stroke();
      ctx.restore();
      ctx.fillStyle = sc2; ctx.beginPath(); ctx.roundRect(-14 * u, shY - 7 * u, 29 * u, 13 * u, 6.5 * u); ctx.fill();
      ctx.fillStyle = st; ctx.fillRect(-6 * u, shY - 7 * u, 3.5 * u, 13 * u); ctx.fillRect(4 * u, shY - 7 * u, 3.5 * u, 13 * u);
    }
    arm(front, true);
    ctx.restore();
    ctx.restore();
  }
  /* Mundposition in Weltkoordinaten (für Schwall und „hick!“-Blasen) */
  function mouthAt(x, ground, ang, bend, hop) {
    const u = U * 1.32, hipY = -64 * u, mx = 18 * u, my = -112 * u - 26 * u + 13 * u;
    const rx = mx * Math.cos(bend) - (my - hipY) * Math.sin(bend), ry = mx * Math.sin(bend) + (my - hipY) * Math.cos(bend) + hipY;
    return { x: x + rx * Math.cos(ang) - ry * Math.sin(ang), y: ground - hop + rx * Math.sin(ang) + ry * Math.cos(ang) };
  }
  function bierhand(t, ground) {
    const x = Math.min(W * .17, -40 + t * 300 * U), y = ground - 150 * U * 1.32;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, 1.6 - t));
    ctx.fillStyle = "#e6b48f"; ctx.fillRect(-20, y, x + 20, 16 * U);
    ctx.beginPath(); ctx.arc(x, y + 8 * U, 12 * U, 0, 7); ctx.fill();
    ctx.fillStyle = "#c46d1a"; ctx.fillRect(x - 4 * U, y - 26 * U, 16 * U, 34 * U); ctx.fillRect(x, y - 38 * U, 8 * U, 12 * U);
    ctx.fillStyle = "#fff"; ctx.fillRect(x - 4 * U, y - 16 * U, 16 * U, 8 * U);
    ctx.restore();
  }

  function draw() {
    if (!ctx) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const ground = H * .77, playing = state === "play" || state === "pause";
    /* Kamera schwankt mit – je weiter, desto mehr */
    const roll = playing ? Math.sin(tms / 1900) * (0.012 + Math.min(0.026, d / 9000)) + Math.sin(tms / 730) * 0.004 : 0;
    ctx.save(); ctx.translate(W / 2, H * .55); ctx.rotate(roll); ctx.scale(1.07, 1.07); ctx.translate(-W / 2, -H * .55);
    scene(ground);
    /* Hang: bergab fällt der Boden nach rechts ab, bergauf steigt er */
    ctx.save(); ctx.translate(W * .34, ground); ctx.rotate(tiltCur); ctx.translate(-W * .34, -ground);
    groundThings(ground);
    const px = W * .34;
    let ang = th - tiltCur * 0.8;
    if (pose) ang += ({ slip: -0.22, banana: -0.42, stumble: 0.26 }[pose.k] || 0) * poseK();
    if (state === "fall" || state === "over") ang = th + (fallDir * (Math.PI / 2 - Math.abs(th))) * Math.min(1, fallT / 0.45);
    /* Posen aus den Ereignissen */
    const o = { alpha: ghosts > 0 ? .62 : 1, reachBack, fall: state === "fall" || state === "over" };
    o.hop = hopT > 0 ? Math.sin(Math.PI * (1 - hopT / 0.24)) * 16 * U : 0;
    if (hopT > 0) o.wide = true;
    let bend = 0;
    if (reachA >= 0) {
      const t = reachA, sm = (k) => k * k * (3 - 2 * k);
      if (t < 0.45) { const k = sm(t / 0.45); bend = 0.85 * k; o.front = mix(0.2, -0.45, k); }
      else if (t < 0.8) { const k = sm((t - 0.45) / 0.35); bend = 0.85 * (1 - k); o.front = mix(-0.45, -2.4, k); }
      else if (t < 1.45) { o.front = -2.75 + Math.sin(t * 9) * 0.06; o.drink = true; o.headTilt = -0.22; }
      else { const k = sm((t - 1.45) / 0.25); o.front = mix(-2.75, 0.1, k); }
    }
    if (kotz && !o.fall) {
      const t = kotz.t;
      o.sick = true;
      if (t < 1.2) { const k = Math.min(1, t / 0.35); bend = 0.32 * k + Math.sin(t * 14) * 0.04; o.puff = true; o.front = mix(0.1, -2.8, k); }
      else if (t < 3.1) { bend = 0.6 + Math.sin(t * 9) * 0.07; o.mouthOpen = true; o.front = 0.45; o.headTilt = 0.12; }
      else { const k = Math.min(1, (t - 3.1) / 0.5); bend = 0.6 * (1 - k); o.front = mix(-2.6, 0.1, k); o.sick = k < 0.5; }
    }
    o.bend = bend;
    if (ghosts > 0 && playing) {
      const k = Math.min(1, ghosts, (4.5 - ghosts) * 2);
      [[-1, .7], [1, -.5], [-.5, -.9], [.6, .8]].forEach(([dx, da], i) => {
        const off = Math.sin(tms / (380 + i * 90) + i * 2) * 70 * U * k * dx;
        person(px + off, ground, ang + da * 0.28 * k * Math.sin(tms / 300 + i), { alpha: .45, ghost: true, reachBack });
      });
    }
    person(px, ground, ang, o);
    /* Schwall und Blasen kommen aus dem Mund */
    const m = mouthAt(px, ground, ang, bend + Math.sin(tms / 330) * 0.08 * Math.min(1, 0.5 + d / 300), o.hop);
    if (kotz && kotz.t > 1.2 && kotz.t < 3.1 && playing) {
      if (!kotz.decal) { kotz.decal = { m: d + (m.x + 60 * U - px) / PX(), w: 0 }; decals.push(kotz.decal); }
      kotz.decal.w = Math.min(1, (kotz.t - 1.2) / 1.6);
      emitAcc += frameDt * 55;
      while (emitAcc >= 1) { emitAcc -= 1; const big = Math.random() < .3;
        fx.push({ kind: "puke", sx: m.x + 4 * U, sy: m.y, d0: d, vx: 1.6 + Math.random() * 1.6, vy: -0.4 + Math.random() * 1.2, c: ["#9ad94a", "#c7e86b", "#b5c44a", "#e3d36a"][Math.floor(Math.random() * 4)], t: 0, life: 1.1, g: 9, r: big ? 5.5 : 3 + Math.random() * 2 }); }
    }
    if (hickPuff) { hickPuff = false; fx.push({ kind: "txt", txt: "hick!", sx: m.x + 10 * U, sy: m.y - 8 * U, d0: d, vx: 0.5, vy: -1.4, g: 0, t: 0, life: 0.9, c: "#fff" }); }
    /* Partikel */
    fx.forEach((p) => {
      if (p.t < 0) return;
      const sx = p.sx + p.vx * p.t * 60 * U - (d - p.d0) * PX(), sy = p.sy + (p.vy * p.t + .5 * p.g * p.t * p.t) * 60 * U;
      if (p.kind !== "txt" && p.kind !== "peel" && sy > ground + 4 * U) return;
      const al = Math.max(0, 1 - p.t / p.life);
      if (p.kind === "txt") {
        ctx.globalAlpha = al; ctx.font = `800 ${15 * U}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = "center";
        const w = ctx.measureText(p.txt).width + 14 * U; ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.beginPath(); ctx.roundRect(sx - w / 2, sy - 13 * U, w, 22 * U, 11 * U); ctx.fill();
        ctx.fillStyle = "#2a1a22"; ctx.fillText(p.txt, sx, sy + 3 * U);
      } else if (p.kind === "peel") {
        ctx.globalAlpha = al; ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.t * 11); bananaShape(1.2); ctx.restore();
      } else { ctx.globalAlpha = p.kind === "puke" ? Math.min(1, al * 1.6) : al; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(sx, sy, (p.r || 4) * U, 0, 7); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.restore();
    if (XM) { /* Schneefall: drei Tiefen, Wind kommt beim Laufen von vorn */
      ctx.fillStyle = "#fff";
      for (let i = 0; i < 46; i++) {
        const s1 = (i * 0.6180339) % 1, s2 = (i * 0.7548776) % 1, z = .5 + (i % 3) * .35, sp = (34 + s2 * 30) * z * U;
        const x = (((s1 * (W + 40) - d * PX() * .22 * z + Math.sin(tms / 900 + i) * 14 * U) % (W + 40)) + W + 40) % (W + 40) - 20;
        const y = ((s2 * (H + 20) + tms / 1000 * sp) % (H + 20)) - 10;
        ctx.globalAlpha = .45 + z * .3; ctx.beginPath(); ctx.arc(x, y, (1 + z * 1.5) * U, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    active.forEach((a) => { if (a.k === "bierhand") bierhand(a.t, ground); });
    /* Rand-Hinweise zum Tippen */
    ["l", "r"].forEach((s) => { const k = padFlash[s]; if (k <= 0) return; const g = ctx.createLinearGradient(s === "l" ? 0 : W, 0, s === "l" ? 70 : W - 70, 0); g.addColorStop(0, `rgba(255,63,200,${.45 * k})`); g.addColorStop(1, "rgba(255,63,200,0)"); ctx.fillStyle = g; ctx.fillRect(s === "l" ? 0 : W - 70, 0, 70, H); });
  }

  /* ---------- Spielschleife ---------- */
  function hud() {
    $("plM").textContent = fmtMeter(Math.floor(d * 10));
    $("plT").textContent = fmtZeit(tms);
    $("plBest").textContent = fmtMeter(Math.floor(best * 10));
    const b = Math.min(7, Math.max(0, (d - 25) / 45)), r = Math.max(30, 62 - d / 12);
    const bl = $("plBlur"); bl.style.setProperty("--b", b.toFixed(2) + "px"); bl.style.setProperty("--r", r.toFixed(1) + "%");
    $("plBlack").classList.toggle("on", tms < blackUntil);
  }
  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (!last) last = now;
    let dt = Math.min(0.1, (now - last) / 1000); last = now; frameDt = state === "play" ? dt : 0;
    padFlash.l = Math.max(0, padFlash.l - dt * 3); padFlash.r = Math.max(0, padFlash.r - dt * 3);
    fx.forEach((p) => { p.t += dt; }); fx = fx.filter((p) => p.t < p.life);
    if (state === "play") { acc += dt; while (acc >= DT && state === "play") { step(); acc -= DT; } hud(); }
    else if (state === "fall") { fallT += dt; if (fallT > 1.1) over(); }
    draw();
  }
  function fall() {
    state = "fall"; fallT = 0; fallDir = th > 0 ? 1 : -1; blackUntil = 0; ghosts = 0; hud();
    if (tms - causeAt > 1800) cause = "";
  }

  /* ---------- Eingabe: links/rechts tippen (oder Pfeiltasten) ---------- */
  function tap(dir) {
    if (state !== "play") return;
    inputs.push({ t: tms, dir }); padFlash[dir < 0 ? "l" : "r"] = 1;
  }

  /* ---------- Start, Ende, Bestenliste ---------- */
  const played = () => !!store.get("exmaPolPlayed");
  function intro() {
    const box = $("plOver"); box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Polnischen – Spielregeln">
        <h3>Polnischen</h3>
        <p class="pl-sub">Pssst. Ab nach Hause, ohne Tschüss zu sagen.</p>
        <ul class="zf-rules">
          <li><i>1</i><span>Er will <b>nach rechts</b> nach Hause, schwankt aber gewaltig.</span></li>
          <li><i>2</i><span><b>Links tippen</b> lehnt ihn nach hinten, <b>rechts tippen</b> nach vorne. Kippt er zu weit, liegt er.</span></li>
          <li><i>3</i><span><b>Nach vorne lehnen</b> macht ihn schneller – aber auch wackliger.</span></li>
        </ul>
        <p class="note">Je weiter er kommt, desto verschwommener wird alles und desto träger reagiert er. Und unterwegs lauert so einiges.</p>
        <div class="row2"><button class="ghost" id="plBack" type="button">Zurück</button><button class="primary" id="plGo" type="button">Los geht's</button></div>
        ${played() ? `<button class="linkbtn" id="plTopBtn" type="button">Top 10 ansehen</button>` : ""}
      </div>`;
    $("plGo").addEventListener("click", newGame);
    $("plBack").addEventListener("click", () => goBack(""));
    if (played()) $("plTopBtn").addEventListener("click", async () => showTop(await PolTop.list().catch(() => []), null));
  }
  function newGame() {
    $("plOver").hidden = true; $("plOver").innerHTML = "";
    XM = isDezember();
    fig = pickFig();
    th = (Math.random() < .5 ? -1 : 1) * 0.04; om = 0; d = 0; tms = 0; walk = 0; noiseV = 0; noiseT = 0; speed = 3;
    inputs = []; events = []; active = []; fx = []; ghosts = 0; blackUntil = 0; slope = 0; slopeT = 0; cobble = 0;
    fallT = 0; cause = ""; causeAt = -1e9; milestonesShown = {}; greenT = 0; reach = 0; reachBack = 0; holdBottle = false; hickT = 0; acc = 0; last = 0;
    pose = null; hopT = 0; hickPuff = false; kotz = null; kotzN = 0; decals = []; reachA = -1; reachEv = null; tiltCur = 0; emitAcc = 0;
    schedule(0);
    state = "play"; hud();
  }
  function over() {
    state = "over";
    store.set("exmaPolPlayed", "1");
    const dm = Math.floor(d * 10), ms = Math.round(tms);
    if (d > best) { best = d; store.set("exmaPolBest", String(best)); }
    Badges.tally("pol", d); Badges.tally("runs", 1);
    if (d >= 500) Badges.unlock("heim");
    if (d >= 600) Badges.unlock("vorbei");
    const box = $("plOver"); box.hidden = false;
    const canSave = dm >= 100;
    const title = CAUSE[cause] || pick(LINES);
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Umgefallen">
        <h3 class="bad">Hingelegt!</h3>
        <p class="bus-res">${esc(title)}</p>
        <div class="bp-score"><div><small>Strecke</small><b>${fmtMeter(dm)}</b></div><div><small>Zeit</small><b>${fmtZeit(ms)}</b></div></div>
        ${canSave ? `
        <label for="plName" style="display:block;text-align:left;font-size:13px;font-weight:700;color:#7a6a8f;margin-bottom:6px">Dein Name für die Bestenliste</label>
        <input id="plName" maxlength="16" autocomplete="nickname" placeholder="z. B. Lena M25" value="${esc(playerName())}">
        <div class="row2"><button class="ghost" id="plAgain" type="button">Nochmal</button><button class="primary" id="plSave" type="button">Eintragen</button></div>
        <p class="note">${Live.remote ? "Bitte keine beleidigenden Namen. Das Team löscht solche Einträge." : "Keine Verbindung: Die Bestenliste wird gerade nur auf deinem Handy gespeichert."}</p>
        <button class="linkbtn" id="plTopBtn" type="button">Top 10 ansehen</button>`
        : `<p class="note">Ab 10 m kannst du dich eintragen.</p><div class="row2"><button class="ghost" id="plAgain" type="button">Nochmal</button><button class="primary" id="plTopBtn" type="button">Top 10</button></div>`}
      </div>`;
    $("plAgain").addEventListener("click", newGame);
    $("plTopBtn").addEventListener("click", async () => showTop(await PolTop.list().catch(() => []), null));
    if (canSave) {
      const inp = $("plName"); let saved = false;
      $("plSave").addEventListener("click", async () => {
        if (saved) return;
        const nm = inp.value.trim().replace(/\s+/g, " ").slice(0, 16);
        if (!nm) { inp.focus(); inp.style.borderColor = "#ff2e88"; return; }
        const btn = $("plSave"); btn.disabled = true; btn.textContent = "Speichert …";
        let id = null;
        try { id = await PolTop.add({ name: nm, dm, ms }); saved = true; Advent.spielstand("polnischen", dm, id); setPlayerName(nm); }
        catch (e) { console.warn("Polnischen speichern", e); btn.disabled = false; btn.textContent = "Nochmal versuchen"; return; }
        { const l = await PolTop.list().catch(() => []); Badges.board(l, id); showTop(l, id); }
      });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") $("plSave").click(); });
    }
  }
  function showTop(list, mineId) {
    const box = $("plOver"); box.hidden = false;
    box.innerHTML = `
      <div class="bp-card" role="dialog" aria-label="Bestenliste Polnischen">
        <h3>Top 10</h3>
        <ol class="bp-list">${list.length ? list.map((e, k) => `<li class="${mineId && e.id === mineId ? "me" : ""}"><span class="r">${k + 1}</span><span class="n">${esc(e.name)}${xlMark(e)}</span><span class="c">${fmtMeter(e.dm)}</span><span class="t">${fmtZeit(e.ms)}</span></li>`).join("") : `<li><span></span><span class="n">Noch keine Einträge</span></li>`}</ol>
        <div class="row2"><button class="ghost" id="plDone" type="button">Schließen</button><button class="primary" id="plAgain2" type="button">Nochmal</button></div>
      </div>`;
    $("plDone").addEventListener("click", () => goBack(""));
    $("plAgain2").addEventListener("click", newGame);
  }

  const isUi = (t) => t.closest && t.closest(".bp-over, .bp-x, button, input");
  function bind() {
    const v = $("pol");
    v.addEventListener("pointerdown", (e) => {
      if (!running || isUi(e.target)) return;
      e.preventDefault();
      const r = v.getBoundingClientRect();
      tap(e.clientX - r.left < r.width / 2 ? -1 : 1);
    });
    v.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("keydown", (e) => {
      if (!running || isUi(e.target)) return;
      if (e.key === "ArrowLeft" || e.key === "a") { e.preventDefault(); tap(-1); }
      if (e.key === "ArrowRight" || e.key === "d") { e.preventDefault(); tap(1); }
    });
    $("plClose").addEventListener("click", () => goBack(""));
    document.addEventListener("visibilitychange", () => { if (document.hidden && running) last = 0; });
    window.addEventListener("resize", () => { if (running) resize(); });
    sayEl = $("plSay");
  }
  let bound = false;

  return {
    _dbg: { tune: (o) => Object.assign(TUNE, o), st: () => ({ state, th, om, d, tms, speed, fig: fig && fig.id, cause, ghosts, slope, events: events.map((e) => e.k + "@" + Math.round(e.at)) }), tap, set: (o) => { if ("tms" in o) tms = o.tms; if ("th" in o) th = o.th; if ("d" in o) d = o.d; if ("om" in o) om = o.om; }, trigger: (k, dir = 1) => trigger({ k, dir, len: k === "kopf" ? 9 : 16 }), calm: () => { events = []; nextEv = { k: null, at: d + 9999 }; }, place: (k, ahead = 1.2) => { const ev = { k, at: d + ahead, ground: true, len: k === "kopf" ? 9 : 0, dir: 1, done: false }; events.push(ev); return ev; }, frame: (dt) => { frameDt = dt || 1 / 60; draw(); frameDt = 0; }, fig: (id) => { const b = [...FIG, SANTA].find((f) => f.id === id); if (b) fig = { ...b, skin: SKIN[2], hairC: HAIR[0] }; }, step: (n) => { const was = state; state = "play"; for (let i = 0; i < n && state === "play"; i++) { step(); fx.forEach((p) => { p.t += DT; }); } fx = fx.filter((p) => p.t < p.life); if (state === "play") state = was; hud(); draw(); }, newGame, pause: (p) => { state = p ? "pause" : "play"; } },
    open() {
      if (running) return;
      if (!bound) { bind(); bound = true; }
      running = true;
      cv = $("plCanvas"); ctx = cv.getContext("2d");
      app.classList.add("is-pol");
      Badges.unlock("abgang"); window.__advAufgabe && window.__advAufgabe("geheim");
      $("pol").setAttribute("aria-hidden", "false");
      soloView(true);
      best = parseFloat(store.get("exmaPolBest") || "0") || 0;
      seed(); resize(); XM = isDezember();
      fig = pickFig();
      th = 0; om = 0; d = 0; tms = 0; walk = 0; events = []; active = []; fx = []; ghosts = 0; blackUntil = 0; slope = 0; greenT = 0; reach = 0; reachBack = 0; holdBottle = false;
      state = "intro"; hud();
      intro();
      last = 0; raf = requestAnimationFrame(loop);
    },
    close() {
      if (!running) return;
      running = false; state = "off";
      cancelAnimationFrame(raf);
      app.classList.remove("is-pol");
      $("pol").setAttribute("aria-hidden", "true");
      soloView(false);
    }
  };
})();

/* Geheimer Zugang: 5× schnell aufs Logo tippen */
(() => {
  let n = 0, t = 0;
  document.addEventListener("click", (e) => {
    const l = e.target.closest && e.target.closest(".menu-head .logo, .topbar .logo, .menu-head .brand");
    if (!l) return;
    const now = Date.now();
    n = now - t < 900 ? n + 1 : 1; t = now;
    if (n >= 5) { n = 0; location.hash = "polnischen"; }
  });
})();
