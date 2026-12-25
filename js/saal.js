/* ================= Casino-Lobby von oben: Teppich, Kordeln, Palmen, Gäste, Personal =================
   Liegt hinter den Tischen und wird nur neu gebaut, wenn sich die Maße ändern – so laufen die Kellner durch.
   Bewegt werden nur transform-Werte (flüssig auch auf dem Handy). */
(() => {
  const d = document.getElementById("detail"); if (!d) return;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let key = "", raf = 0;

  const svg = (w, h, inhalt, stil = "") => `<svg width="${w}" height="${h}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}" style="${stil}">${inhalt}</svg>`;
  const at = (x, y, inhalt, cls = "") => `<div class="sl-p ${cls}" style="left:${x}px;top:${y}px">${inhalt}</div>`;

  /* Kopf und Schultern von oben, Blickrichtung nach rechts (+x) */
  function mensch({ jacke, haar, haut = "#e3b48c", stil = "kurz", weste }) {
    const frisur = stil === "dutt" ? `<circle cx="-2" r="9.5" fill="${haar}"/><circle cx="-11" r="5" fill="${haar}"/>`
      : stil === "lang" ? `<path d="M6-9C-6-14-16-8-15 0S-6 14 6 9C0 5 0-5 6-9Z" fill="${haar}"/><circle cx="-1" r="8.5" fill="${haar}"/>`
      : `<circle cx="-1" r="9.5" fill="${haar}"/>`;
    return `<ellipse cx="3" cy="4" rx="13" ry="20" fill="#000" opacity=".28"/>
      <path d="M-4-18C7-21 12-11 11 0S7 21-4 18C-11 14-11-14-4-18Z" fill="${jacke}"/>
      ${weste ? `<path d="M2-12Q9-7 9 0T2 12" fill="none" stroke="#f4efe2" stroke-width="3.5"/><path d="M9-4L13 0L9 4Z" fill="${weste}"/>` : ""}
      <circle cx="7" cy="-7" r="3" fill="${haut}" opacity=".9"/>
      <circle cx="1" cy="-9" r="2.6" fill="${haut}"/><circle cx="1" cy="9" r="2.6" fill="${haut}"/>
      ${frisur}<path d="M-6-5Q0-9 4-5" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`;
  }
  function gast(x, y, w, o, i) {
    const arme = `<path d="M2-15Q14-15 17-7M2 15Q14 15 17 7" fill="none" stroke="${o.jacke}" stroke-width="6" stroke-linecap="round"/><circle cx="17" cy="-7" r="3" fill="#e3b48c"/><circle cx="17" cy="7" r="3" fill="#e3b48c"/>`;
    return at(x, y, `<div class="sl-gast" style="animation-delay:${-i * 1.3}s">${svg(46, 46, arme + mensch(o), `transform:rotate(${w}deg)`)}</div>`);
  }

  function palme(x, y) {
    let b = `<circle cx="4" cy="6" r="22" fill="#000" opacity=".28"/>`;
    for (let i = 0; i < 9; i++) b += `<path d="M0 0Q14-11 33 0Q14 7 0 0Z" fill="${["#1d6b3f", "#2a8a52", "#14502f"][i % 3]}" transform="rotate(${i * 40})"/>`;
    return at(x, y, svg(74, 74, `${b}<circle r="9" fill="#c9963a"/><circle r="5" fill="#3a2412"/>`));
  }
  function kordel(x, y, w) {
    const pf = (px) => `<circle cx="${px}" cy="3" r="8" fill="#000" opacity=".3"/><circle cx="${px}" r="7" fill="#d9ab45"/><circle cx="${px - 2}" cy="-2" r="2.5" fill="#fff0b8"/>`;
    return at(x + w / 2, y, svg(w + 24, 40, `<path d="M${-w / 2} 0Q0 14 ${w / 2} 0" fill="none" stroke="#b0122f" stroke-width="5" stroke-linecap="round"/>${pf(-w / 2)}${pf(w / 2)}`));
  }

  /* Personal: Füße, Körper und Tablett getrennt, damit jedes für sich nachschwingen kann */
  const fuss = `<div class="sl-fuss"><i></i></div>`;
  const tablett = `<circle cx="3" cy="4" r="10" fill="#000" opacity=".25"/><circle r="10" fill="#cfd3da" stroke="#8b919c" stroke-width="1.5"/>
    <circle cx="-3" cy="-3" r="3.6" fill="#f2b632" stroke="#fff6d5"/><circle cx="4" cy="-1" r="3.6" fill="#c8102e" stroke="#ffd7dc"/><circle cx="-1" cy="4" r="3.2" fill="#e9f6ff" stroke="#9fc9e8"/>`;
  function personal(o) {
    return `<div class="sl-lauf"><div class="sl-dreh">${fuss}${fuss}
      <div class="sl-koerper">${svg(46, 46, mensch(o) + `<path d="M1 16Q13 22 19 16" fill="none" stroke="#f4efe2" stroke-width="5" stroke-linecap="round"/>`)}</div>
      <div class="sl-tab">${svg(30, 30, tablett)}</div></div></div>`;
  }

  /* Runde: hin (mit Halt zum Servieren), umdrehen, zurück (mit Halt), umdrehen */
  function laufen(el, x0, x1, y, dauer, start) {
    const xm = x0 + (x1 - x0) * .55, xn = x0 + (x1 - x0) * .3;
    const teile = [["geh", 3.2, x0, xm], ["serv", 2.4, -90], ["geh", 2.6, xm, x1], ["dreh", .9, 0, 180], ["geh", 3, x1, xn], ["serv", 2.4, 90], ["geh", 2, xn, x0], ["dreh", .9, 180, 360]];
    const gesamt = teile.reduce((a, t) => a + t[1], 0), weich = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const N = 900, lauf = [], dreh = [], f1 = [], f2 = [], koerper = [], tab = [];
    let x = x0, w = 0, weg = 0, vor = x0;
    for (let k = 0; k <= N; k++) {
      let t = k / N * gesamt, i = 0; while (i < teile.length - 1 && t > teile[i][1]) t -= teile[i++][1];
      const [art, len, a, b] = teile[i], p = Math.min(1, t / len);
      let aus = 0, neig = 0;
      if (art === "geh") { x = a + (b - a) * weich(p); w = b > a ? 0 : 180; }
      else if (art === "dreh") w = a + (b - a) * weich(p);
      else {                                        /* zum Tisch drehen, Tablett vorstrecken, zurückdrehen */
        const basis = a < 0 ? 0 : 180, hin = weich(Math.min(1, p / .25)), zur = weich(Math.max(0, (p - .75) / .25));
        w = basis + a * (hin - zur); aus = 7 * weich(Math.min(1, Math.max(0, (p - .2) / .2))) * (1 - weich(Math.min(1, Math.max(0, (p - .65) / .15))));
        neig = aus * .006;
      }
      const v = Math.abs(x - vor); vor = x; weg += v;
      const tempo = Math.min(1, v / .33), schritt = Math.sin(weg / 12) * 7 * tempo;
      lauf.push({ transform: `translate3d(${x.toFixed(1)}px,${y}px,0)` });
      dreh.push({ transform: `rotate(${w.toFixed(1)}deg)` });
      f1.push({ transform: `translate(${schritt.toFixed(1)}px,-7px)` });
      f2.push({ transform: `translate(${(-schritt).toFixed(1)}px,7px)` });
      koerper.push({ transform: `rotate(${(schritt * .55).toFixed(1)}deg) scale(${(1 + Math.abs(schritt) * .003 + neig).toFixed(3)})` });
      tab.push({ transform: `translate(${(10 + aus - tempo * 1.5).toFixed(1)}px,${(17 - aus * .8 - schritt * .12).toFixed(1)}px)` });
    }
    const alle = [[el, lauf], [el.firstElementChild, dreh], [el.querySelectorAll(".sl-fuss")[0], f1], [el.querySelectorAll(".sl-fuss")[1], f2], [el.querySelector(".sl-koerper"), koerper], [el.querySelector(".sl-tab"), tab]];
    for (const [e, frames] of alle) {
      if (REDUCE) e.style.transform = frames[Math.round(N * .1)].transform;
      else e.animate(frames, { duration: gesamt * dauer * 1300, iterations: Infinity, delay: -start * 1300 });
    }
  }

  function bauen() {
    raf = 0;
    const wrap = d.querySelector(".cs-wrap.cs-v-lobby"), alt = d.querySelector(":scope > .cs-saal");
    const tische = wrap ? [...wrap.querySelectorAll(".cs-saalneu > .cs-ti")] : [];
    d.classList.toggle("mit-saal", !!tische.length);
    if (!tische.length) { if (alt) alt.remove(); key = ""; return; }
    const B = d.clientWidth, H = d.clientHeight; if (!B || !H) return;
    const k = `${B}x${H}x${wrap.classList.contains("quer")}`; if (alt && k === key) return;
    key = k; if (alt) alt.remove();
    /* offsetTop/Left statt Bildschirm-Maße: unabhängig von laufenden Effekten */
    const lage = (e) => { let x = 0, y = 0, n = e; while (n && n !== d) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { l: x, t: y, w: e.offsetWidth, h: e.offsetHeight, r: x + e.offsetWidth, b: y + e.offsetHeight, cx: x + e.offsetWidth / 2, cy: y + e.offsetHeight / 2 }; };
    /* sichtbare Teile messen (Tischbild bis Schild), nicht die ganze Rasterzelle */
    const T = tische.map((e) => {
      const bild = lage(e.querySelector(".ti-bild") || e), schild = lage(e.lastElementChild), z = lage(e);
      return { l: bild.l, r: bild.r, w: bild.w, h: bild.h, cx: z.cx, cy: bild.cy, t: bild.t, b: schild.b };
    });
    let s = "";
    if (T.length === 5 && !wrap.classList.contains("quer")) {
      const [bj, pk, rl, kf, dc] = T;
      const gang1 = (Math.max(bj.b, pk.b) + rl.t) / 2, gang2 = (rl.b + Math.min(kf.t, dc.t)) / 2, unten = Math.min(H - 62, Math.max(kf.b, dc.b) + 24);
      s += kordel(22, bj.t - 18, 62) + kordel(B - 84, bj.t - 18, 62);
      s += palme(14, rl.cy + 8) + palme(B - 14, rl.cy + 8) + palme(16, H - 110);
      const G = [[bj.l + 3, bj.t + 14, 35, { jacke: "#24395f", haar: "#2b1a10" }], [B / 2, bj.t + 16, 150, { jacke: "#5a2a6a", haar: "#d9b26a", stil: "lang" }],
        [pk.r - 3, pk.t + 14, 145, { jacke: "#22503a", haar: "#161010" }], [rl.l - 6, rl.cy - 30, 25, { jacke: "#2d2d33", haar: "#7a3b1c" }],
        [rl.r + 6, rl.cy - 30, 155, { jacke: "#7a1f2b", haar: "#caa24a", stil: "dutt" }], [kf.l + 3, kf.t + 14, 40, { jacke: "#24476b", haar: "#3a2416", stil: "lang" }],
        [dc.r - 3, dc.t + 14, 140, { jacke: "#3d3d46", haar: "#cfcfcf" }]];
      s += G.map((g, i) => gast(...g, i)).join("");
      s += `<div class="sl-ma">${personal({ jacke: "#15151a", haar: "#3a2416", weste: "#c8102e" })}</div>
        <div class="sl-ma">${personal({ jacke: "#8a1430", haar: "#e0b45a", stil: "dutt", weste: "#111" })}</div>
        <div class="sl-ma">${personal({ jacke: "#15151a", haar: "#5a2414", stil: "lang", weste: "#d9ab45" })}</div>`;
      const el = document.createElement("div"); el.className = "cs-saal"; el.setAttribute("aria-hidden", "true"); el.style.height = H + "px"; el.innerHTML = s;
      d.insertBefore(el, wrap);
      const P = el.querySelectorAll(".sl-lauf");
      laufen(P[0], 34, B - 34, Math.round(gang1), 1, 0);
      laufen(P[1], B - 34, 34, Math.round(gang2), 1.08, 6);
      laufen(P[2], 60, B - 130, Math.round(unten), 1.2, 11);
      return;
    }
    const el = document.createElement("div"); el.className = "cs-saal"; el.setAttribute("aria-hidden", "true"); el.style.height = H + "px";
    d.insertBefore(el, wrap);
  }
  const plan = () => { if (!raf) raf = requestAnimationFrame(bauen); };
  new MutationObserver(plan).observe(d, { childList: true, subtree: true });
  /* Rangliste offen: Personal pausiert, damit die Welle flüssig bleibt */
  new MutationObserver(() => {
    const el = d.querySelector(":scope > .cs-saal"); if (!el || !el.getAnimations) return;
    const halt = !!d.querySelector(".cs-rangfeld.auf");
    el.getAnimations({ subtree: true }).forEach((x) => (halt ? x.pause() : x.play()));
  }).observe(d, { subtree: true, attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", () => { key = ""; plan(); });
  plan();
})();
