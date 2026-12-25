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

  /* ---- Tippen: der Knopf wird eingedrückt und federt zurück ----
     Zeichnet sich das Spiel beim Tippen neu, federt der neue Knopf an derselben Stelle. */
  const DRUCK = "button, a.tile, a.mtile, a.adv-tile, a.club-card, a.tp-hero, a.adv-btn, .tabbar a";
  const merk = (b) => (b.id ? "#" + CSS.escape(b.id) : Object.keys(b.dataset).length
    ? b.tagName + [...b.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join("") : "");
  let ziel = null, zielKey = "";
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest(DRUCK); ziel = b && !b.matches(HOLD) ? b : null; zielKey = ziel ? merk(ziel) : ""; }, true);
  window.addEventListener("click", () => {
    let b = ziel; ziel = null; if (!b) return;
    if (!b.isConnected) b = zielKey && document.querySelector(zielKey);
    if (b && b.animate) b.animate([{ scale: 1 }, { scale: .88, offset: .3 }, { scale: 1.05, offset: .7 }, { scale: 1 }], { duration: 300, easing: "ease-out" });
  });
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

  /* ---- Nacheinander einblenden: bei jedem Seitenwechsel und wenn nach dem Skeleton die Daten kommen ---- */
  const nacheinander = (els) => els.filter((el) => el.offsetParent && el.animate && !el.matches(".pgp, .view, [aria-hidden=true], .skel, .sr-only")).forEach((el, i) =>
    el.animate([{ opacity: 0, translate: "0 18px" }, { opacity: 1, translate: "0 0" }],
      { duration: 450, delay: Math.min(i, 9) * 60, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
  const teile = (box) => {                               /* durch reine Hüllen nach innen gehen */
    const echt = (el) => !el.matches(".pgp, [aria-hidden=true]");
    let k = [...box.children].filter(echt);
    for (let n = 0; n < 4; n++) {
      const sicht = k.filter((el) => el.offsetParent);
      const gross = sicht.find((el) => el.children.length > 2 && el.offsetHeight > box.offsetHeight * .6);
      if (sicht.length === 1 && sicht[0].children.length) k = [...sicht[0].children].filter(echt);
      else if (gross) k = k.flatMap((el) => (el === gross ? [...el.children].filter(echt) : [el]));
      else break;
    }
    return k;
  };
  addEventListener("hashchange", () => requestAnimationFrame(() => {
    const id = location.hash.slice(1);
    const v = document.getElementById(!id ? "menuGrid" : id === "ranking" ? "club" : "detail");
    if (!v) return;
    if (!id) { v.classList.add("anim-off"); setTimeout(() => v.classList.remove("anim-off"), 1100); }
    nacheinander(teile(v));
  }));
  new MutationObserver((liste) => liste.forEach((m) => {
    const weg = [...m.removedNodes].some((n) => n.nodeType === 1 && (n.matches(".skel") || n.querySelector(".skel")));
    if (weg && m.target.isConnected && !m.target.querySelector(".skel")) nacheinander([...m.target.children]);
  })).observe(document.body, { subtree: true, childList: true });

  /* ---- Startseite: Skeleton, bis alles fertig geladen ist, dann flüssig auftauchen ----
     Solange die Teile erscheinen, stehen die Deko-Animationen still, damit nichts ruckelt. */
  const g = document.getElementById("menuGrid");
  if (g && !location.hash) {
    const sk = document.createElement("div");
    sk.className = "start-sk"; sk.setAttribute("aria-hidden", "true");
    sk.innerHTML = '<i class="sk gross"></i><i class="sk"></i><i class="sk"></i>';
    g.before(sk); g.classList.add("laedt", "anim-off");
    const bild = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const fertig = new Promise((ok) => (document.readyState === "complete" ? ok() : addEventListener("load", ok, { once: true })))
      .then(() => document.fonts && document.fonts.ready)
      .then(() => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 500 }) : setTimeout(ok, 200))));
    Promise.race([fertig, new Promise((ok) => setTimeout(ok, 2500))]).then(bild).then(() => {
      sk.remove(); g.classList.remove("laedt");
      nacheinander(teile(g));
      setTimeout(() => g.classList.remove("anim-off"), 1100);
    });
  }
})();
