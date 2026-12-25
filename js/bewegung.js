/* ================= Bewegung: kleine, ruhige Übergänge (wie in der Föko-App) =================
   Halten zum Löschen · gleitende Pille · Überblenden beim Abhaken · Fortschritt im Knopf · Karten nacheinander.
   Wer „Bewegung reduzieren“ eingestellt hat, sieht Pille, Überblenden und Fortschritt nicht; Halten zum Löschen gilt immer. */
(() => {
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Halten zum Löschen: Team-Knöpfe zum Löschen/Zurücksetzen füllen sich, nach 0,9 s wird ausgelöst ---- */
  const HOLD = "#teamArea [data-del], #tReset, #tResetS, #tResetM, #tClearList";
  let timer = null, cur = null;
  const stop = () => { clearTimeout(timer); if (cur) { cur.classList.remove("holding"); cur = null; } };
  const fire = (b) => {
    b._holdOk = true; b.click();
    if (b.isConnected && b.dataset.armed) { b._holdOk = true; b.click(); }   /* bisherige Rückfrage („Nochmal tippen“) überspringen */
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(HOLD); if (!b) return;
    if (b._holdOk) { b._holdOk = false; return; }
    if (e.detail === 0) return;                                              /* Tastatur: wie bisher */
    e.stopImmediatePropagation(); e.preventDefault();
    if (typeof toastPush === "function") toastPush("Zum Löschen gedrückt halten");
  }, true);
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest && e.target.closest(HOLD); if (!b || b.disabled || e.button > 0) return;
    stop(); cur = b; b.classList.add("holding");
    timer = setTimeout(() => { const x = cur; stop(); if (x && x.isConnected) fire(x); }, 900);
  });
  ["pointerup", "pointercancel", "pointerleave", "scroll"].forEach((n) => document.addEventListener(n, stop, true));
  document.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest(HOLD)) e.preventDefault(); });

  if (REDUCE) return;

  /* ---- Drücken spürbar machen: Feld federt ein, vom Finger geht ein heller Kreis aus ----
     Der Kreis liegt über der Seite, so bleibt er auch sichtbar, wenn das Spiel sich sofort neu zeichnet. */
  const DRUCK = "button, a.tile, a.mtile, a.adv-tile, a.club-card, a.tp-hero, a.adv-btn, .tabbar a";
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest && e.target.closest(DRUCK); if (!b || b.disabled || e.button > 0 || b.matches(HOLD)) return;
    const r = b.getBoundingClientRect(); if (!r.width || r.width > innerWidth * .98 && r.height > innerHeight * .5) return;
    const o = document.createElement("span"), k = document.createElement("i"), g = Math.hypot(r.width, r.height) * 2;
    o.className = "druck"; o.setAttribute("aria-hidden", "true");
    o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(b).borderRadius}`;
    k.style.cssText = `left:${e.clientX - r.left - g / 2}px;top:${e.clientY - r.top - g / 2}px;width:${g}px;height:${g}px`;
    o.appendChild(k); document.body.appendChild(o);
    setTimeout(() => o.remove(), 500);
  }, { passive: true });
  document.addEventListener("touchstart", () => {}, { passive: true });      /* iPhone: ohne das greift :active nicht */

  /* ---- Gleitende Pille bei den Umschaltern (Wunsch-Art, Spiel-Liste, Nutzungs-Zeitraum) ---- */
  const PG = ".wish-toggle, .tl-tabs, .nz-tabs, .adv-mats, .prost-pick, .ph-pick, .tabbar", last = {};
  function place(c) {
    const s = c.querySelector('[aria-pressed="true"], .on'); if (!s) return;
    const cr = c.getBoundingClientRect(), r = s.getBoundingClientRect(); if (!cr.width || !r.width) return;
    let p = c.querySelector(":scope > .pgp"), neu = false;
    if (!p) { p = document.createElement("i"); p.className = "pgp"; p.setAttribute("aria-hidden", "true"); c.prepend(p); c.classList.add("pg"); neu = true; }
    const x = Math.round(r.left - cr.left), y = Math.round(r.top - cr.top), key = c.getAttribute("aria-label") || c.className;
    p.style.width = r.width + "px"; p.style.height = r.height + "px"; p.style.borderRadius = getComputedStyle(s).borderRadius;
    if (neu && last[key] != null && last[key] !== x) {                      /* Bereich wurde neu aufgebaut: von der alten Stelle gleiten */
      p.style.transition = "none"; p.style.transform = `translate(${last[key]}px,${y}px)`; void p.offsetWidth; p.style.transition = "";
    } else if (neu) { p.style.transition = "none"; }
    p.style.transform = `translate(${x}px,${y}px)`;
    if (neu && (last[key] == null || last[key] === x)) requestAnimationFrame(() => { p.style.transition = ""; });
    last[key] = x;
  }
  let raf = 0;
  const scan = () => { raf = 0; document.querySelectorAll(PG).forEach(place); };
  const plan = () => { if (!raf) raf = requestAnimationFrame(scan); };
  new MutationObserver(plan).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-pressed", "class", "hidden"] });
  addEventListener("resize", plan);
  plan();

  /* ---- Überblenden beim Abhaken (DJ-Liste: gespielt / aussortiert) ---- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".dj-row [data-st]"); if (!b) return;
    if (b._xf) { b._xf = false; return; }
    const row = b.closest(".dj-row"); if (!row) return;
    e.stopImmediatePropagation(); e.preventDefault();
    row.classList.add("xo");
    setTimeout(() => { b._xf = true; b.click(); }, 300);
  }, true);

  /* ---- Fortschritt im Knopf (Eintragen, Wunsch abschicken) ---- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#wSend, #muSend, #bpSave, #busSave, #zfSave, #plSave, #tnSave, #aeSave"); if (!b) return;
    b.classList.add("prog"); b.style.setProperty("--pg", ".35");
    setTimeout(() => b.style.setProperty("--pg", ".75"), 600);
    setTimeout(() => { if (b.isConnected) { b.classList.remove("prog"); b.style.removeProperty("--pg"); } }, 3500);
  });

  /* ---- Weicher Seitenwechsel ---- */
  addEventListener("hashchange", () => {
    const v = document.getElementById(location.hash.length > 1 ? "detail" : "menu");
    if (v && v.animate) v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
  });

  /* ---- Karten nacheinander: nur beim ersten Öffnen der Startseite ---- */
  const g = document.getElementById("menuGrid");
  if (g) { g.classList.add("stg"); setTimeout(() => g.classList.remove("stg"), 1600); }
})();
