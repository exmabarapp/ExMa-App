/* Neujahrs-Kachel „Filmnacht“: Canvas-Szene, 12-s-Schleife. NJ.mount(kachel) oder NJ.create(canvas, breite, höhe).render(t) */
window.NJ = (() => {
  const W = 361, L = 12, TAU = Math.PI * 2, BD = 1.9;
  const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (v) => 1 - Math.pow(1 - cl(v), 3), sm = (v) => { v = cl(v); return v * v * (3 - 2 * v); };
  const PAL = [["#2fd9e8", "#b8fbff"], ["#ffb627", "#fff0b0"], ["#ff3fa4", "#ffc2e4"], ["#9b6bff", "#e2d2ff"], ["#4be38a", "#d2ffdd"], ["#ff5a2e", "#ffd0a8"]];
  const rel = (t, t0) => (((t - t0) % L) + L) % L;
  const L2 = [10.25, 10.55, 10.7]; /* zweiter Start je Flasche (Finale) */
  const PLAN = [ /* t0, Flugzeit, x, y, Radius, Palette, Flasche */
    [0.3, 1.0, 66, 206, 80, 0, 0], [0.9, 1.05, 196, 228, 98, 2, 1], [1.5, 1.0, 300, 198, 76, 1, 2],
    [11.6, 0.8, 318, 262, 56, 4], [1.3, 0.8, 52, 285, 50, 3],
    [5.6, 0.8, 16, 118, 32, 5], [7.3, 0.8, 346, 112, 32, 3], [8.7, 0.8, 334, 322, 34, 0],
    [10.25, 0.8, 180, 232, 108, 3, 0], [10.55, 0.8, 78, 176, 62, 4, 1], [10.7, 0.8, 290, 196, 70, 5, 2]];

  function make(w, h, s) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s)); const x = c.getContext("2d"); x.scale(s, s); return [c, x]; }

  function create(cv, H, S, opt = {}) {
    cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    const g = cv.getContext("2d");
    const full = () => make(W, H, S);
    const put = (c) => g.drawImage(c, 0, 0, W, H);
    /* ---- Anpassung an die Kachelhöhe: Titel oben, Flaschen unten ---- */
    const ts = cl(H / 480, 0.84, 1), LY = [200, 237, 274].map((y) => 140 + (y - 140) * ts);
    const k = cl((H - LY[2] - 2) / 222, 0.62, 1);
    const mapY = (y) => (y < 150 ? y : 150 + (y - 150) * Math.min(1, (H - 150) / 330));
    const GY = (x) => H - k * (42 - Math.sin(x * 0.018 + 1) * 7 - Math.sin(x * 0.043) * 3);
    const BOT = [[46, 128, -0.09, 10], [100, 138, 0.03, 16], [154, 120, 0.12, 9]].map(([x, h, a, d]) => { const X = x * (0.8 + 0.2 * k); return { x: X, y: GY(X) + d * k, h: h * k, a }; });
    const TIP = { x: 300, y: H - 130 * k };
    const mouth = (b) => ({ x: b.x + Math.sin(b.a) * b.h, y: b.y - Math.cos(b.a) * b.h });

    const GL = {};
    const glow = (col, x, y, r, a = 1) => {
      if (a <= 0 || r <= 0) return;
      if (!GL[col]) { const [c, z] = make(32, 32, 2); const gr = z.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "#fff"); gr.addColorStop(0.18, col); gr.addColorStop(1, "rgba(0,0,0,0)"); z.fillStyle = gr; z.fillRect(0, 0, 32, 32); GL[col] = c; }
      g.globalAlpha = cl(a); g.drawImage(GL[col], x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
    };

    /* ---- Feuerwerk ---- */
    const SHOTS = PLAN.map(([t0, f, x, y0, r, p, b], i) => {
      const R = rng(101 + i * 77), swirl = (R() < 0.5 ? -1 : 1) * (0.24 + R() * 0.12), y = mapY(y0);
      const s = { t0, f, x, y, r: r * Math.min(1, (H - 100) / 380), p, b, st: [] };
      [[0.34, 0.52, 14], [0.82, 1.0, 22]].forEach(([lo, hi, n], ri) => { const off = R() * TAU; for (let j = 0; j < n; j++) s.st.push({ a: off + (j / n) * TAU + (R() - 0.5) * 0.24, len: lo + R() * (hi - lo), c: swirl * (0.85 + R() * 0.3), ri, w: 0.7 + R() * 0.6, j: R() }); });
      s.sx = b != null ? mouth(BOT[b]).x : x + (R() - 0.5) * 24;
      s.sy = b != null ? mouth(BOT[b]).y - 30 * k : H - 60 * k;
      s.cx = s.sx + (x - s.sx) * 0.15 + (R() - 0.5) * 50; s.cy = (s.sy + y) / 2;
      return s;
    });
    const bez = (s, u) => { const v = 1 - u; return [v * v * s.sx + 2 * v * u * s.cx + u * u * s.x, v * v * s.sy + 2 * v * u * s.cy + u * u * s.y]; };
    function strandPt(s, st, u, age) { const R = s.r * st.len, a = st.a + st.c * (Math.pow(Math.max(0, u), 1.5) - 0.4); return [s.x + Math.cos(a) * R * u, s.y + Math.sin(a) * R * u + R * 0.3 * u * u + age * age * 6 * u]; }
    function wedge(pts, w, col) {
      const N = pts.length - 1, l = [], r = [];
      for (let i = 0; i <= N; i++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(N, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 1, h = (w / 2) * Math.pow(i / N, 0.8) * (i === N ? 0.45 : 1); l.push([pts[i][0] - (dy / d) * h, pts[i][1] + (dx / d) * h]); r.push([pts[i][0] + (dy / d) * h, pts[i][1] - (dx / d) * h]); }
      g.fillStyle = col; g.beginPath(); g.moveTo(l[0][0], l[0][1]); for (const p of l) g.lineTo(p[0], p[1]); for (let i = N; i >= 0; i--) g.lineTo(r[i][0], r[i][1]); g.fill();
    }
    function bursts(t) {
      for (const s of SHOTS) {
        const age = rel(t, s.t0 + s.f); if (age >= BD) continue;
        const [c, c2] = PAL[s.p], q = Math.min(1, s.r / 90 + 0.3);
        const big = cl((s.r - 30) / 60);
        if (age < 0.35) glow(c, s.x, s.y, s.r * (0.5 + age), (1 - age / 0.35) * (0.25 + 0.55 * big));
        const grow = ease(age / 0.75), tail = sm((age - 0.55) / 1.2), al = age < 1 ? 1 : 1 - sm((age - 1) / 0.9);
        for (const st of s.st) {
          const u1 = cl(grow * 1.03 - st.j * 0.05 * (1 - grow)), u0 = u1 * (0.06 + tail * 0.62); if (u1 - u0 < 0.02) continue;
          const pts = []; for (let j = 0; j <= 10; j++) pts.push(strandPt(s, st, u0 + ((u1 - u0) * j) / 10, age));
          const w = 3.6 * st.w * q;
          g.globalAlpha = al * 0.28; wedge(pts, w * 2.4, c); g.globalAlpha = al; wedge(pts, w, c); g.globalAlpha = al * (0.3 + 0.55 * big); wedge(pts, w * 0.36, c2); g.globalAlpha = 1;
          const e = strandPt(s, st, u1 + 0.08, age), fl = age > 1.1 ? (Math.sin(age * 40 + st.j * 30) > 0 ? 1 : 0.25) : 1;
          glow(c, e[0], e[1], 4.6 * st.w * (0.5 + q * 0.5), al * fl);
        }
      }
    }
    const flash = (t) => { const out = []; for (const s of SHOTS) { const a = rel(t, s.t0 + s.f); if (a < 1.6) out.push({ p: s.p, x: s.x, v: sm(a / 0.08 + 0.3) * Math.pow(1 - a / 1.6, 1.3) * cl(s.r / 85, 0.45, 1) }); } return out; };
    /* Lichtschein ohne weißen Kern, damit sich die Farben mischen */
    const LS = PAL.map(([col]) => { const [c, z] = make(64, 64, 1), gr = z.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, col); gr.addColorStop(0.45, col + "99"); gr.addColorStop(1, col + "00"); z.fillStyle = gr; z.fillRect(0, 0, 64, 64); return c; });
    const shine = (p, x, y, rx, ry, a) => { g.globalAlpha = cl(a); g.drawImage(LS[p], x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1; };
    /* warmes Licht beim Abheben je Flasche */
    const lift = (t, i) => Math.max(0, ...[SHOTS[i].t0, L2[i]].map((t0) => { const a = t - t0; return a >= 0 && a < 0.8 ? sm(a / 0.05 + 0.4) * (1 - a / 0.8) : 0; }));
    /* ---- Flaschen: je Pixel schattiertes Glas (Fresnel, raues Glanzlicht), matte Folie ---- */
    function prof(v) { if (v < 0.02) return 0.13 + v * 2; if (v < 0.52) return 0.17; if (v < 0.74) { const u = (v - 0.52) / 0.22; return 0.17 - 0.11 * u * u * (3 - 2 * u); } if (v < 0.95) return 0.06 - (v - 0.74) * 0.05; return 0.063; }
    const noise = (() => { const R = rng(17), N = 64, a = Float32Array.from({ length: N * N }, R); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, at = (i, j) => a[((j & 63) << 6) + (i & 63)], sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy; }; })();
    /* Limoncello-Flasche: klares Glas, gelber Inhalt, Etikett mit Zitrone */
    function profL(v) { if (v < 0.02) return 0.135 + v * 0.75; if (v < 0.56) return 0.15; if (v < 0.71) { const u = (v - 0.56) / 0.15; return 0.15 - 0.098 * u * u * (3 - 2 * u); } if (v < 0.92) return 0.052; return 0.064; }
    function etikett(x, h) {
      x.save(); x.scale(S, S);
      const cx = x.canvas.width / S / 2, w = h * 0.27, y = h * 0.55, hh = h * 0.3;
      const gr = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); gr.addColorStop(0, "#d9cfae"); gr.addColorStop(0.35, "#fffaea"); gr.addColorStop(1, "#c4b78f");
      x.fillStyle = gr; x.beginPath(); x.roundRect(cx - w / 2, y, w, hh, 3); x.fill();
      x.strokeStyle = "#2f7a46"; x.lineWidth = 0.8; x.strokeRect(cx - w / 2 + 1.5, y + 1.5, w - 3, hh - 3);
      const ly = y + hh * 0.34, r = h * 0.052;
      x.fillStyle = "#ffcf1f"; x.beginPath(); x.ellipse(cx, ly, r * 1.3, r, -0.35, 0, TAU); x.fill();
      x.beginPath(); x.arc(cx + r * 1.22, ly - r * 0.45, r * 0.28, 0, TAU); x.arc(cx - r * 1.22, ly + r * 0.45, r * 0.22, 0, TAU); x.fill();
      x.fillStyle = "#2f8a4a"; x.beginPath(); x.ellipse(cx - r * 0.5, ly - r * 1.15, r * 0.75, r * 0.34, 0.45, 0, TAU); x.fill();
      x.fillStyle = "#1d3f8a"; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.font = "400 20px 'Yellowtail'";
      const f = (w - 5) / x.measureText("Limoncello").width; x.translate(cx, y + hh * 0.82); x.scale(f, f * 1.25); x.fillText("Limoncello", 0, 0);
      x.restore();
    }
    function bottle(h, seed, limo) {
      const wd = Math.ceil(h * 0.4 * S), ht = Math.ceil(h * S), [c] = make(wd, ht, 1), [rimC] = make(wd, ht, 1);
      const x = c.getContext("2d"), rx = rimC.getContext("2d"), im = x.createImageData(wd, ht), rm = rx.createImageData(wd, ht), d = im.data, m = rm.data;
      for (let py = 0; py < ht; py++) {
        const v = 1 - py / ht, foil = limo ? v > 0.9 : v > 0.755, r = (limo ? profL(v) : prof(v)) * h * S * (!limo && foil && v < 0.775 ? 1.1 : 1);
        for (let px = 0; px < wd; px++) {
          const u = (px - wd / 2 + 0.5) / r, e = cl((1 - Math.abs(u)) * r + 0.5); if (e <= 0 || Math.abs(u) > 1) continue;
          const n = Math.sqrt(Math.max(0, 1 - u * u)), fr = Math.pow(1 - n, 2.4), rough = noise(px / 3 + seed, py / 9), grain = noise(px / 1.4, py / 1.4 + seed);
          let cr, cg, cb;
          if (foil) {
            const fold = noise(px / 2.2 + seed, py / 26) - 0.5 + (noise(px / 7, py / 5) - 0.5) * 0.7;
            const lit = cl(0.42 * n - 0.3 * u + fold * 0.85 + 0.12), sp = Math.pow(cl(1 - Math.abs(u + 0.4 + fold * 0.5) * 3), 2) * 0.6;
            cr = 58 + 168 * lit + 70 * sp + grain * 22; cg = 38 + 128 * lit + 70 * sp + grain * 18; cb = 12 + 52 * lit + 46 * sp + grain * 8;
            if (Math.abs(v - 0.778) < 0.006 || Math.abs(v - 0.94) < 0.008) { cr *= 0.55; cg *= 0.55; cb *= 0.55; }
          } else if (limo) {
            const full = v < 0.66, thick = 1 - n;
            const brk = 0.6 + 0.4 * sm((noise(px / 30 + seed, py / (14 * S)) - 0.3) * 3);
            const hl = (Math.exp(-Math.pow((u + 0.56) / 0.07, 2)) * 0.85 + Math.exp(-Math.pow((u + 0.36) / 0.025, 2)) * 0.5) * brk * sm((v - 0.04) / 0.08);
            if (full) { const glowin = Math.exp(-Math.pow((u - 0.2) / 0.55, 2)); cr = 168 + 82 * glowin - 40 * thick; cg = 118 + 90 * glowin - 45 * thick; cb = 6 + 22 * glowin; if (v > 0.645) { cr += 30; cg += 40; cb += 40; } }
            else { cr = 40 + 90 * thick; cg = 58 + 105 * thick; cb = 82 + 115 * thick; }
            cr += hl * 120 + fr * 60; cg += hl * 130 + fr * 90; cb += hl * 140 + fr * 110;
          } else {
            const wine = v < 0.6 ? 1 : 0, thick = 1 - n; /* am Rand viel Glas, in der Mitte dunkler Inhalt */
            cr = 4 + 10 * thick * thick + (1 - wine) * 6; cg = 20 + 62 * Math.pow(thick, 1.5) + (1 - wine) * 16; cb = 16 + 34 * thick + (1 - wine) * 10;
            const inner = Math.exp(-Math.pow((u - 0.42) / 0.3, 2)) * (0.35 + 0.65 * cl(1 - v * 1.4)); cr += inner * 8; cg += inner * 46; cb += inner * 14; /* durchscheinendes Licht */
            const brk = 0.55 + 0.45 * sm((noise(px / 30 + seed, py / (14 * S)) - 0.3) * 3), shape = sm((v - 0.04) / 0.08) * (1 - sm((v - 0.68) / 0.07) * 0.6);
            const hl = (Math.exp(-Math.pow((u + 0.56 + (rough - 0.5) * 0.03) / 0.055, 2)) * 0.9 + Math.exp(-Math.pow((u + 0.38) / 0.022, 2)) * 0.4) * brk * shape;
            cr += hl * 170 + fr * 50; cg += hl * 205 + fr * 135; cb += hl * 215 + fr * 150;
            const warm = Math.exp(-Math.pow((u - 0.83) / 0.07, 2)) * shape; cr += warm * 190; cg += warm * 118; cb += warm * 34; /* Wunderkerze rechts */
            if (v > 0.035 && v < 0.05) { cg += 40; cb += 34; }
          }
          const ao = 0.35 + 0.65 * sm(v / 0.16), i = (py * wd + px) * 4;
          d[i] = cr * ao; d[i + 1] = cg * ao; d[i + 2] = cb * ao; d[i + 3] = 255 * e;
          m[i] = m[i + 1] = m[i + 2] = 255; m[i + 3] = 255 * e * Math.min(1, fr * 1.5 + Math.exp(-Math.pow((u - 0.7) / 0.09, 2)) * 0.5) * sm(v / 0.2);
        }
      }
      x.putImageData(im, 0, 0); rx.putImageData(rm, 0, 0);
      if (limo) etikett(x, h);
      const tint = PAL.map(([col]) => { const [t, z] = make(wd, ht, 1); z.drawImage(rimC, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = col; z.fillRect(0, 0, wd, ht); return t; });
      return { c, tint };
    }

    /* ---- Rakete (Mitte des Körpers bei 0/0, Spitze nach oben) ---- */
    function rocket(x, col, s) {
      x.save(); x.scale(s, s);
      x.strokeStyle = "#8a6a44"; x.lineWidth = 2.2; x.beginPath(); x.moveTo(0, 10); x.lineTo(0, 52); x.stroke();
      const shade = (w) => { const gr = x.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, "rgba(255,255,255,.12)"); gr.addColorStop(0.3, "rgba(255,255,255,.45)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,10,.6)"); return gr; };
      const paint = (fill, w) => { x.fillStyle = fill; x.fill(); x.fillStyle = shade(w); x.fill(); };
      x.beginPath(); x.roundRect(-6, -13, 12, 27, 2); paint(col, 6);
      x.beginPath(); x.rect(-6, -3, 12, 4); paint("#f3e6c8", 6);
      x.beginPath(); x.moveTo(-7.5, -12); x.quadraticCurveTo(-4, -23, 0, -29); x.quadraticCurveTo(4, -23, 7.5, -12); x.closePath(); paint("#f3d9a0", 7.5);
      x.restore();
    }
    const RC = [PAL[5][0], PAL[0][0], PAL[2][0]];
    function rocketState(t, i) { const a = SHOTS[i].t0, b = L2[i]; if (t < a) return 1; const r1 = 3.5 + i * 0.25; if (t < r1) return 0; if (t < b) return sm((t - r1) / 0.7); const r2 = 11.15 + i * 0.08; return t < r2 ? 0 : sm((t - r2) / 0.65); }
    const fuse = (t, i) => [SHOTS[i].t0, L2[i]].some((a) => a - t > 0 && a - t < 0.45);
    function flights(t) {
      for (const s of SHOTS) {
        const a = rel(t, s.t0); if (a >= s.f) continue;
        const u = ease(a / s.f);
        g.globalCompositeOperation = "lighter";
        for (let j = 1; j < 18; j++) { const q = u - j * 0.018; if (q < 0) break; const [x, y] = bez(s, q); glow("#ffb95e", x + Math.sin(j * 9 + t * 40) * j * 0.14, y, 4 - j * 0.17, 1 - j / 18); }
        const [x, y] = bez(s, u), [x2, y2] = bez(s, Math.min(1, u + 0.03)), ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
        glow("#ffd9a0", x - Math.sin(ang) * 14, y + Math.cos(ang) * 14, 11);
        g.globalCompositeOperation = "source-over";
        if (u < 0.93) { g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = 1 - sm((u - 0.75) / 0.18); rocket(g, RC[s.p % 3], 0.72 * k); g.restore(); g.globalAlpha = 1; }
      }
      g.globalCompositeOperation = "lighter";
    }

    /* ---- feste Ebenen ---- */
    const [SKY, sk] = full();
    { const gr = sk.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#02030c"); gr.addColorStop(0.55, "#07112b"); gr.addColorStop(1, "#1a2b4e"); sk.fillStyle = gr; sk.fillRect(0, 0, W, H);
      const fog = sk.createLinearGradient(0, H - 190 * k, 0, H - 30 * k); fog.addColorStop(0, "rgba(90,130,170,0)"); fog.addColorStop(1, "rgba(110,150,190,.26)"); sk.fillStyle = fog; sk.fillRect(0, H - 190 * k, W, 190 * k); }
    /* Schnee: Relief aus Rauschen, von rechts (Wunderkerze) beleuchtet */
    function snowPixels(x, y0, hh, inside) {
      const wd = Math.round(W * S), ht = Math.round(hh * S), [c, z] = make(wd, ht, 1), im = z.createImageData(wd, ht), d = im.data;
      const hgt = (a, b) => noise(a / 13, b / 7) * 2.2 + noise(a / 3.5, b / 2.5) * 0.7 + noise(a * 1.3, b * 1.3) * 0.22;
      for (let py = 0; py < ht; py++) for (let px = 0; px < wd; px++) {
        const X = px / S, Y = y0 + py / S, a = inside(X, Y); if (a.al <= 0) continue;
        const nx = hgt(X - 1, Y) - hgt(X + 1, Y), ny = hgt(X, Y - 1) - hgt(X, Y + 1);
        const lit = cl(0.62 + nx * 0.55 - ny * 0.35), deep = cl(a.depth / 55), warm = Math.exp(-(Math.pow((X - TIP.x) / 70, 2) + Math.pow(a.depth / 40, 2))), green = Math.exp(-(Math.pow((X - 205) / 55, 2) + Math.pow((a.depth - 8) / 20, 2)));
        let r = (30 + 92 * lit) * (1 - deep * 0.72), gg = (44 + 106 * lit) * (1 - deep * 0.7), b = (82 + 116 * lit) * (1 - deep * 0.6);
        r += warm * 72 + green * 4; gg += warm * 40 + green * 34; b += warm * 8 + green * 18;
        if (noise(X * 2.7, Y * 2.7) > 0.86) { r += 45; gg += 45; b += 45; }
        const i = (py * wd + px) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255 * a.al;
      }
      z.putImageData(im, 0, 0); x.drawImage(c, 0, y0, W, hh);
    }
    const top = Math.floor(H - 72 * k), [SNOW, sn] = full(), [COLLAR, co] = full();
    snowPixels(sn, top, H - top, (X, Y) => ({ al: cl((Y - GY(X)) * 1.5), depth: Y - GY(X) }));
    for (const b of BOT) { /* weicher Schatten nach links, weg von der Wunderkerze */
      sn.save(); sn.translate(b.x - b.h * 0.16, b.y + 2); sn.rotate(-0.06); sn.scale(1, 0.17);
      const gr = sn.createRadialGradient(0, 0, 0, 0, 0, b.h * 0.42); gr.addColorStop(0, "rgba(3,8,28,.8)"); gr.addColorStop(1, "rgba(3,8,28,0)"); sn.fillStyle = gr; sn.fillRect(-b.h, -b.h, b.h * 2, b.h * 2); sn.restore();
    }
    for (const b of BOT) {
      const rw = b.h * 0.3, y0 = Math.floor(b.y - 22 * k);
      sn.save(); co.save();
      const crest = (X) => { const q = (X - b.x) / rw; return Math.abs(q) >= 1 ? 1e9 : b.y - 10 * k * Math.pow(1 - q * q, 0.6) - (noise(X / 18, b.x) - 0.5) * 2 * k; };
      snowPixels(co, y0, Math.min(H - y0, 40 * k), (X, Y) => { const c = crest(X), q = (X - b.x) / rw; return { al: cl((Y - c) * 1.3) * cl((b.y + 13 * k - Y) / (8 * k)) * cl((1 - Math.abs(q)) * 4), depth: (Y - c) * 1.2 }; });
      co.globalCompositeOperation = "source-atop"; co.strokeStyle = "rgba(2,8,22,.6)"; co.lineWidth = 2.6 * k; co.lineCap = "round"; co.beginPath(); for (let X = b.x - b.h * 0.18; X <= b.x + b.h * 0.18; X += 2) co.lineTo(X, crest(X) + 1.2 * k); co.stroke();
      const ao = co.createRadialGradient(b.x, b.y - 10 * k, 0, b.x, b.y - 10 * k, b.h * 0.17); ao.addColorStop(0, "rgba(4,14,30,.6)"); ao.addColorStop(1, "rgba(4,14,30,0)"); co.fillStyle = ao; co.fillRect(b.x - rw, b.y - 20 * k, rw * 2, 16 * k);
      sn.restore(); co.restore();
    }
    const BOTS = BOT.map((b, i) => bottle(b.h, i * 11 + 1, i === 1));
    const [TITLE, ti] = full();
    ti.textAlign = "center"; ti.shadowColor = "rgba(0,5,20,.95)"; ti.shadowBlur = 18 * S; ti.fillStyle = "#fdf7ea"; ti.font = "400 50px 'Gloock'"; ti.fillText("Vorsätze?", W / 2, 55);
    { const gr = ti.createLinearGradient(60, 0, 300, 0); gr.addColorStop(0, "#ffd27a"); gr.addColorStop(0.5, "#fff1c6"); gr.addColorStop(1, "#ffbf5a"); ti.fillStyle = gr; ti.font = "400 43px 'Gloock'"; ti.fillText("Erst morgen!", W / 2, 100);
      ti.save(); ti.translate(W - 28, 127); ti.rotate(-0.05); ti.textAlign = "right"; ti.font = "400 38px 'Yellowtail'"; ti.lineJoin = "round"; ti.lineWidth = 4; ti.strokeStyle = "rgba(40,0,14,.9)"; ti.strokeText("Neujahrsparty", 0, 0); ti.shadowColor = "rgba(255,40,60,.75)"; ti.shadowBlur = 12 * S; ti.fillStyle = "#ff3d4f"; ti.fillText("Neujahrsparty", 0, 0); ti.restore();
      ti.fillStyle = "#dfe8ff"; ti.font = "700 13px 'Bricolage Grotesque'"; ti.fillText("Mi 6. Januar · ab 21 Uhr", W / 2, 162); }
    { const [gc, gn] = make(W, H, 1), im = gn.createImageData(gc.width, gc.height), R = rng(8); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = R() < 0.5 ? 0 : 255; im.data[i + 3] = R() * 12; } gn.putImageData(im, 0, 0); sk.drawImage(gc, 0, 0, W, H); }

    /* ---- Sterne, Schnee, Polarlicht ---- */
    const R0 = rng(21), STARS = Array.from({ length: 140 }, () => ({ x: R0() * W, y: R0() * H * 0.8, r: R0() * R0() * 1.3 + 0.3, p: R0() * TAU, f: 1 + ((R0() * 3) | 0) }));
    const R5 = rng(5), FL = Array.from({ length: 60 }, (_, i) => ({ x: R5() * W, y: R5() * H, z: i < 8 ? 1 : R5() * 0.55, s: R5(), ph: R5() * TAU }));
    const AW = 91, AH = 120, [AUc] = make(AW, AH, 1), aux = AUc.getContext("2d"), AUim = aux.createImageData(AW, AH);
    function aurora(t) {
      const d = AUim.data; d.fill(0); const w = (t / L) * TAU;
      for (const b of [{ y: 120, a: 22, h: 95, s: 1, c: [[60, 255, 160], [40, 200, 210], [130, 80, 235]], k: 1 }, { y: 80, a: 16, h: 60, s: 2.6, c: [[40, 220, 200], [70, 130, 240], [190, 80, 210]], k: 0.55 }])
        for (let px = 0; px < AW; px++) {
          const x = px * 2, base = b.y + b.a * Math.sin(x * 0.031 + b.s + w) + b.a * 0.5 * Math.sin(x * 0.077 - w * 2 + b.s * 3);
          const ray = 0.55 + 0.25 * Math.sin(x * 0.42 + Math.sin(x * 0.09 + w) * 3 + w * 3) + 0.2 * Math.sin(x * 0.93 - w * 2 + b.s), env = 0.6 + 0.4 * Math.sin(x * 0.024 + w + b.s * 2), hh = b.h * (0.7 + 0.3 * Math.sin(x * 0.13 + w * 2 + b.s));
          for (let y = Math.max(0, ((base - hh) / 2) | 0); y < Math.min(AH, (base + 9) / 2); y++) {
            const Y = y * 2, u = (base - Y) / hh; let a = u < 0 ? Math.max(0, 1 + (base - Y) / 9) : Math.pow(1 - cl(u), 1.6); a *= ray * env * b.k * (1 + 0.6 * Math.exp(-u * u * 60));
            const c = u < 0.35 ? b.c[0] : u < 0.65 ? b.c[1] : b.c[2], i = (y * AW + px) * 4, na = a * 170;
            if (na > d[i + 3]) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = na; }
          }
        }
      aux.putImageData(AUim, 0, 0);
    }

    /* ---- Happy Hour als Teilchenschrift ---- */
    const PTS = [];
    { const [, x] = make(W, H, 1); x.fillStyle = "#fff"; x.textAlign = "center";
      [["HAPPY HOUR 22–23", 28, 292], ["1+1 MISCHE", 41, 280], ["GRATIS", 41, 220]].forEach(([txt, sz, w], i) => { x.font = `800 ${sz * ts}px 'Bricolage Grotesque'`; x.letterSpacing = i ? "0px" : "1.2px"; const m = x.measureText(txt).width; x.save(); x.translate(W / 2, LY[i]); x.scale(Math.min(1, w / m), 1); x.letterSpacing = i ? "0px" : "1.2px"; x.fillText(txt, i ? 0 : 0.6, 0); x.restore(); });
      const d = x.getImageData(0, 0, W, Math.ceil(H)).data, R = rng(9), step = 2.35 * (0.4 + 0.6 * ts);
      for (let y = LY[0] - 32; y < LY[2] + 12; y += y < LY[0] + 6 ? step * 0.86 : step) { const top = y < LY[0] + 6, sx = top ? step * 0.86 : step; for (let X = 14; X < 348; X += sx) if (d[((y | 0) * W + (X | 0)) * 4 + 3] > (top ? 140 : 110)) PTS.push({ top, x: X + (R() - 0.5) * (top ? 0.3 : 0.8), y: y + (R() - 0.5) * (top ? 0.3 : 0.8), d: R() * 0.8 + (X / W) * 0.45, j: R(), k: R() }); }
    }
    let WC = null;
    function dot(x, y, a, r) { glow("#ffb827", x, y, r, a * 0.75); g.globalAlpha = a; g.fillStyle = "#ffe9a0"; g.fillRect(x - 0.85, y - 0.85, 1.7, 1.7); g.globalAlpha = 1; }
    function words(t) {
      if (t > 5.8 && t < 10.1) {
        if (!WC) { WC = make(W, H, S); const z = WC[1]; for (const p of PTS) { const gr = z.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.top ? 1.5 : 2.3); gr.addColorStop(0, "rgba(255,184,39,.75)"); gr.addColorStop(1, "rgba(255,184,39,0)"); z.fillStyle = gr; z.fillRect(p.x - 2.3, p.y - 2.3, 4.6, 4.6); z.fillStyle = "#ffe9a0"; z.fillRect(p.x - 0.85, p.y - 0.85, 1.7, 1.7); } }
        const y0 = LY[0] - 40, hh = LY[2] + 20 - y0; g.drawImage(WC[0], 0, y0 * S, W * S, hh * S, 0, y0, W, hh);
        const R = rng(3 + Math.floor(t * 9)); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 20 && PTS.length; i++) { const p = PTS[(R() * PTS.length) | 0]; glow("#ffd27a", p.x, p.y, p.top ? 2.6 : 4.2, 0.8); } g.globalCompositeOperation = "source-over";
        return;
      }
      for (const p of PTS) {
        const born = 3.5 + p.d; if (t < born || t > 11.4) continue;
        const u = sm((t - born) / 1.15), out = sm((t - 10.1 - p.k * 0.4) / 0.9), v = 1 - u, mx = TIP.x + (p.x - TIP.x) * 0.3 + (p.j - 0.5) * 120, my = TIP.y + (p.y - TIP.y) * 0.8 - 30 - p.k * 40;
        let x = v * v * TIP.x + 2 * v * u * mx + u * u * p.x, y = v * v * TIP.y + 2 * v * u * my + u * u * p.y;
        if (u >= 1) { x += Math.sin(t * 3 + p.j * 20) * 0.25; y += Math.cos(t * 2.6 + p.k * 20) * 0.25; }
        x += out * (p.j - 0.5) * 70; y += out * out * (30 + p.k * 60);
        const a = (1 - out) * (t < born + 0.1 ? 0.5 : 1), f = 0.82 + 0.18 * Math.sin(t * 7 + p.j * 40);
        dot(x, y, a * f, u < 1 ? 2.4 : p.top ? 1.5 : 2.3);
      }
    }
    function sparkler(t) {
      const fx = 322, fy = GY(322) + 8;
      g.strokeStyle = "#8b8d94"; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, fy); g.lineTo(TIP.x, TIP.y); g.stroke();
      g.strokeStyle = "#ffad55"; g.lineWidth = 4.5; g.beginPath(); g.moveTo(TIP.x + 6 * k, TIP.y + 17 * k); g.lineTo(TIP.x, TIP.y); g.stroke();
      g.globalCompositeOperation = "lighter"; glow("#ff9a2e", TIP.x, TIP.y, 46 * k, 0.55); glow("#ff9a2e", TIP.x, GY(300) + 4, 60 * k, 0.22);
      const R = rng(1 + Math.floor(t * 18));
      for (let i = 0; i < 80; i++) { const a = R() * TAU, r1 = 2 + R() * 9, r2 = (r1 + 4 + R() * R() * 40) * k; g.strokeStyle = R() < 0.5 ? "#ffd98a" : "#fff5da"; g.globalAlpha = 0.35 + R() * 0.65; g.lineWidth = 0.4 + R() * 0.9; const ex = TIP.x + Math.cos(a) * r2, ey = TIP.y + Math.sin(a) * r2; g.beginPath(); g.moveTo(TIP.x + Math.cos(a) * r1 * k, TIP.y + Math.sin(a) * r1 * k); g.lineTo(ex, ey); g.stroke(); if (i % 5 === 0) glow("#ffc45a", ex, ey, 2.6); }
      g.globalAlpha = 1; glow("#ffe2a0", TIP.x, TIP.y, 10);
    }

    /* ---- Bloom: helle Stellen verkleinern, verstärken, additiv zurück ---- */
    const [B] = make(W / 6, H / 6, 1), bx = B.getContext("2d");
    function bloom() {
      bx.globalCompositeOperation = "source-over"; bx.drawImage(cv, 0, 0, B.width, B.height);
      bx.globalCompositeOperation = "multiply"; bx.drawImage(B, 0, 0); bx.drawImage(B, 0, 0);
      g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.5; g.drawImage(B, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    }

    /* Schimmer nur dort, wo wirklich Schnee ist: Licht auf eigene Ebene, mit der Schneeform ausschneiden */
    const LH = Math.ceil(H - top), [LC, lc] = make(W, LH, 1);
    function snowLight(layer, t, fl) {
      const lifts = BOT.map((b, i) => lift(t, i)); if (!fl.length && !lifts.some((v) => v > 0)) return;
      const put1 = (p, x, y, rx, ry, a) => { lc.globalAlpha = cl(a); lc.drawImage(LS[p], x - rx, y - top - ry, rx * 2, ry * 2); };
      lc.globalCompositeOperation = "source-over"; lc.globalAlpha = 1; lc.clearRect(0, 0, W, LH); lc.globalCompositeOperation = "lighter";
      for (const f of fl) put1(f.p, f.x, H - 30 * k, 190, 70 * k, f.v * 0.36);
      BOT.forEach((b, i) => { if (lifts[i] > 0) { put1(1, b.x, b.y - 4, 56 * k, 26 * k, lifts[i] * 0.55); put1(5, b.x, b.y - 4, 90 * k, 36 * k, lifts[i] * 0.3); } });
      lc.globalAlpha = 1; lc.globalCompositeOperation = "destination-in"; lc.drawImage(layer, 0, top * S, layer.width, LH * S, 0, 0, W, LH);
      g.globalCompositeOperation = "lighter"; g.drawImage(LC, 0, top, W, LH); g.globalCompositeOperation = "source-over";
    }

    function render(t) {
      t = rel(t, 0);
      g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.lineCap = "round"; g.imageSmoothingQuality = "low";
      put(SKY);
      for (const s of STARS) { g.globalAlpha = (0.55 + 0.45 * Math.sin((t / L) * TAU * s.f * 2 + s.p)) * 0.9; g.fillStyle = "#dfe9ff"; g.beginPath(); g.arc(s.x, s.y, s.r * 0.7, 0, TAU); g.fill(); }
      g.globalCompositeOperation = "lighter"; aurora(t); g.globalAlpha = 0.85; g.drawImage(AUc, 0, 0, AW, 84, 0, 0, W, (H * 84) / AH); g.globalAlpha = 1;
      flights(t); bursts(t);
      g.globalCompositeOperation = "source-over"; put(SNOW);
      const fl = flash(t);
      snowLight(SNOW, t, fl);
      BOT.forEach((b, i) => {
        g.save(); g.translate(b.x, b.y); g.rotate(b.a);
        const rs = rocketState(t, i);
        if (rs > 0) { g.save(); g.translate(0, -b.h - 25 * k - (1 - rs) * 14); g.globalAlpha = rs; rocket(g, RC[i], 0.92 * k); g.restore(); }
        g.drawImage(BOTS[i].c, -b.h * 0.2, -b.h, b.h * 0.4, b.h);
        g.globalCompositeOperation = "lighter";
        for (const f of fl) { g.globalAlpha = cl(f.v * 0.6); g.drawImage(BOTS[i].tint[f.p], -b.h * 0.2, -b.h, b.h * 0.4, b.h); }
        const lf = lift(t, i);
        if (lf > 0) { g.globalAlpha = lf * 0.45; g.drawImage(BOTS[i].tint[1], -b.h * 0.2, -b.h, b.h * 0.4, b.h); g.drawImage(BOTS[i].tint[5], -b.h * 0.2, -b.h, b.h * 0.4, b.h); }
        g.globalAlpha = 1;
        g.restore();
        if (fuse(t, i)) { const m = mouth(b); g.globalCompositeOperation = "lighter"; for (let j = 0; j < 14; j++) { const q = (t * 7 + j * 0.37) % 1; glow("#ffc96e", m.x + Math.cos(j * 2.4) * q * 13, m.y + 4 + Math.sin(j * 4.1) * q * 9 + q * q * 8, 3, 1 - q); } g.globalCompositeOperation = "source-over"; }
      });
      put(COLLAR);
      snowLight(COLLAR, t, fl);
      sparkler(t);
      g.globalCompositeOperation = "source-over"; words(t); g.globalCompositeOperation = "lighter";
      for (const f of FL) { const sp = f.z > 0.9 ? 2 : 1, y = ((f.y + (t / L) * (H + 20) * sp) % (H + 20)) - 10, x = f.x + Math.sin((t / L) * TAU * (1 + ((f.s * 2) | 0)) + f.ph) * (6 + f.z * 8); if (f.z > 0.9) glow("#8fa8d8", x, y, 7 + f.s * 5, 0.33); else glow("#cfe0ff", x, y, 1.5 + f.z * 3, 0.75); }
      g.globalCompositeOperation = "source-over";
      if (!opt.noBloom) bloom();
      g.drawImage(TITLE, 0, 0, TITLE.width, 170 * S, 0, 0, W, 170);
    }
    return { render, points: PTS.length };
  }

  const fonts = () => Promise.all(["400 40px 'Gloock'", "800 30px 'Bricolage Grotesque'", "700 13px 'Bricolage Grotesque'", "400 38px 'Yellowtail'"].map((f) => document.fonts.load(f, "ÄVorsätze–1+")));

  let kept = null;
  /* In die Startkachel einhängen: läuft nur, solange sie sichtbar ist */
  function mount(tile) {
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border-radius:inherit";
    tile.appendChild(cv);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene = null, size = "", visible = true, raf = 0, last = 0, start = 0, gap = 0, count = 0, level = 0;
    const build = () => {
      const w = tile.clientWidth, h = tile.clientHeight; if (!w || !h || size === w + "x" + h + "x" + level) return;
      size = w + "x" + h + "x" + level;
      const res = Math.min(level ? 1.25 : 2, devicePixelRatio || 1) * w / W, key = size;
      if (!kept || kept.key !== key) { const c = document.createElement("canvas"); kept = { key, cv: c, scene: create(c, (W * h) / w, res, { noBloom: level > 1 }) }; }
      cv.width = kept.cv.width; cv.height = kept.cv.height;
      scene = kept;
      draw(still ? 6.8 : 0);
    };
    const draw = (t) => { scene.scene.render(t); const x = cv.getContext("2d"); x.drawImage(scene.cv, 0, 0); };
    const frame = (now) => {
      raf = 0;
      if (!cv.isConnected) { ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", run); return; }
      if (scene && !window.__fwAn && now - last >= 32) {
        if (!start) start = now;
        if (last && now - last < 500) { gap += now - last; count++; }
        last = now; draw((now - start) / 1000);
        if (count === 60) { if (gap / count > 45 && level < 2) { level++; build(); } gap = count = 0; }
      }
      run();
    };
    const run = () => { if (!raf && visible && !still && !document.hidden) raf = requestAnimationFrame(frame); };
    const ro = new ResizeObserver(() => { build(); run(); });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    document.addEventListener("visibilitychange", run);
    fonts().then(() => { build(); ro.observe(tile); io.observe(tile); run(); });
  }

  return { create, mount, fonts };
})();
