/* ================= Team: Neuer Abend (Formular mit Vorschau) ================= */
let anId = null;   /* gerade bearbeiteter Abend, null = neu */
const anSpecial = (i) => `<fieldset class="an-sp"><legend>Specialdrink ${i + 1}${i ? " (optional)" : ""}</legend>
  <input id="anS${i}name" maxlength="30" placeholder="Name"><input id="anS${i}info" maxlength="80" placeholder="Was ist drin?">
  <div class="an-2"><input id="anS${i}preis" inputmode="decimal" placeholder="Preis in €"><label class="an-f">Farbe<input type="color" id="anS${i}farbe" value="#ff9f2e"></label></div>
  <div class="an-2"><select id="anS${i}glas"><option value="longdrink">Longdrinkglas</option><option value="kelch">Weinglas</option><option value="shot">Shotglas</option></select>
  <select id="anS${i}deko"><option value="zitrone">Zitrone</option><option value="limette">Limette</option><option value="minze">Minze</option><option value="ohne">ohne Deko</option></select></div></fieldset>`;
const AN_FARBEN = ["night", "night2", "a1", "a2", "a3"];
function renderAbendNeu() {
  if (!teamAuthed) { location.hash = "team"; return; }
  anId = null;
  pageShell("team-page an-page", "Neuer Abend", `
    <section class="cbox team"><h3>Angelegte Abende</h3><div id="anListe"></div></section>
    <form class="adv-form an-form" id="anForm" autocomplete="off">
      <b id="anKopf">Neuen Abend anlegen</b>
      <label class="an-f">Titel<input id="anTitel" maxlength="40" required placeholder="z. B. Beach Night"></label>
      <label class="an-f">Untertitel<input id="anUnter" maxlength="60" placeholder="z. B. Sommer im Keller"></label>
      <label class="an-f">Datum<input type="date" id="anDatum" required></label>
      <div class="an-2"><label class="an-f">Beginn<input type="time" id="anBeginn" value="21:00"></label><label class="an-f">Ende<input type="time" id="anEnde" value="03:00"></label></div>
      <label class="an-f">In der App sichtbar ab (leer = sofort)<input type="date" id="anAb"></label>

      <label class="an-f">Ideen fürs Design (für die KI)<textarea id="anIdeen" rows="2" maxlength="300" placeholder="z. B. 90er, viel Pink, Discokugel"></textarea></label>
      <button type="button" class="adv-btn an-ki" id="anKi">✨ KI-Vorschläge holen</button>
      <label class="an-f">Vorlage<select id="anVorlage">${VORLAGEN.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>
      <label class="an-f">Farbschema<select id="anPalette"><option value="">eigene Farben</option>${PALETTEN.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("")}</select></label>
      <div class="an-farben">${[["night", "Hintergrund"], ["night2", "Licht"], ["a1", "Akzent"], ["a2", "Fläche"], ["a3", "Knall"]].map(([k, n]) => `<label>${n}<input type="color" id="anF${k}"></label>`).join("")}</div>

      ${[0, 1, 2].map(anSpecial).join("")}

      <fieldset class="an-sp"><legend>Happy Hour (Name leer = keine)</legend>
        <input id="anHname" maxlength="30" placeholder="Name, z. B. 2 für 1"><input id="anHinfo" maxlength="80" placeholder="Was gilt?">
        <div class="an-2"><label class="an-f">von<input type="time" id="anHvon" value="22:00"></label><label class="an-f">bis<input type="time" id="anHbis" value="23:00"></label></div>
        <div class="an-2"><input id="anHpreis" inputmode="decimal" placeholder="Preis in €"><input id="anHstatt" inputmode="decimal" placeholder="statt €"></div></fieldset>

      <label class="an-f">Weitere Punkte im Ablauf (je Zeile: Uhrzeit Text)<textarea id="anAblauf" rows="3" maxlength="600" placeholder="23:00 DJ legt auf"></textarea></label>
      <label class="an-check"><input type="checkbox" id="anTurnier"> Beerpong-Turnier einspielen (18 bis 30 Teams)</label>
      <label class="an-f">Google-Formular zur Anmeldung (optional)<input type="url" id="anLink" placeholder="https://forms.gle/…"></label>

      <button type="button" class="adv-btn an-zweit" id="anZeigen">Vorschau ansehen</button>
      <div id="anVorschau" class="an-vorschau"></div>
      <button type="submit" class="adv-btn">Veröffentlichen</button>
      <small>Danach sehen es alle. 5, 3 und 1 Tag vorher gehen automatisch Benachrichtigungen raus.</small>
      <p class="an-msg" id="anMsg" role="status"></p>
    </form>
    <details class="cbox team tm-acc"><summary><span>KI einrichten <small>einmalig</small></span></summary>
      <div class="adv-form"><input id="anKiUrl" type="url" placeholder="https://….workers.dev"><button type="button" class="adv-btn" id="anKiSave">Adresse speichern</button>
      <small>Anleitung: docs/UEBERGABE.md im GitHub-Projekt.</small></div></details>`);
  anFarben(0);
  $("anKiUrl").value = Abende.ki();
  anListe();
  Abende.laden().then(() => { if ($("anListe")) { anListe(); if (!$("anKiUrl").value) $("anKiUrl").value = Abende.ki(); } });
  $("anPalette").addEventListener("change", (e) => { if (e.target.value !== "") anFarben(+e.target.value); });
  AN_FARBEN.forEach((k) => $("anF" + k).addEventListener("input", () => { $("anPalette").value = ""; }));
  $("anZeigen").addEventListener("click", anVorschau);
  $("anKi").addEventListener("click", anKi);
  $("anForm").addEventListener("submit", anSpeichern);
  $("anKiSave").addEventListener("click", () => {
    const u = $("anKiUrl").value.trim();
    if (u && !/^https:\/\/[^\s]+$/.test(u)) return anMelden("Die Adresse muss mit https:// beginnen.");
    Abende.aendern(() => u).then(() => anMelden("Adresse gespeichert.")).catch(anFehler);
  });
}
const anMelden = (t) => { const m = $("anMsg"); if (m) { m.textContent = t; m.scrollIntoView({ block: "nearest" }); } };
const anFehler = (e) => { console.warn(e); anMelden(e && e.code === "permission-denied" ? "Nicht erlaubt: Sind die neuen Firestore-Regeln veröffentlicht?" : "Hat nicht geklappt – Internet da?"); };
function anFarben(i) { $("anPalette").value = String(i); AN_FARBEN.forEach((k, n) => { $("anF" + k).value = PALETTEN[i][n + 1]; }); }
function anLesen() {
  const w = (id) => $(id).value.trim();
  return { titel: w("anTitel"), untertitel: w("anUnter"), datum: w("anDatum"), beginn: w("anBeginn"), ende: w("anEnde"), ab: w("anAb"), ideen: w("anIdeen"),
    vorlage: w("anVorlage"), farben: Object.fromEntries(AN_FARBEN.map((k) => [k, w("anF" + k)])),
    specials: [0, 1, 2].map((i) => Object.fromEntries(["name", "info", "preis", "farbe", "glas", "deko"].map((k) => [k, w(`anS${i}${k}`)]))).filter((s) => s.name),
    hh: Object.fromEntries(["name", "info", "von", "bis", "preis", "statt"].map((k) => [k, w("anH" + k)])),
    ablauf: w("anAblauf"), turnier: $("anTurnier").checked, link: w("anLink") };
}
function anFuellen(d) {
  const s = (id, v) => { $(id).value = v == null ? "" : v; };
  s("anTitel", d.titel); s("anUnter", d.untertitel); s("anDatum", d.datum); s("anBeginn", d.beginn || "21:00"); s("anEnde", d.ende || "03:00"); s("anAb", d.ab); s("anIdeen", d.ideen);
  s("anVorlage", d.vorlage || "disco"); $("anPalette").value = ""; AN_FARBEN.forEach((k) => { if (d.farben && d.farben[k]) s("anF" + k, d.farben[k]); });
  [0, 1, 2].forEach((i) => { const x = (d.specials || [])[i] || {}; s(`anS${i}name`, x.name); s(`anS${i}info`, x.info); s(`anS${i}preis`, x.preis); s(`anS${i}farbe`, x.farbe || "#ff9f2e"); s(`anS${i}glas`, x.glas || "longdrink"); s(`anS${i}deko`, x.deko || "zitrone"); });
  const h = d.hh || {}; s("anHname", h.name); s("anHinfo", h.info); s("anHvon", h.von || "22:00"); s("anHbis", h.bis || "23:00"); s("anHpreis", h.preis); s("anHstatt", h.statt);
  s("anAblauf", d.ablauf); $("anTurnier").checked = !!d.turnier; s("anLink", d.link);
}
/* Formular prüfen; gibt den fertigen Abend zurück oder meldet, was fehlt */
function anPruefen(d) {
  if (!d.titel || !d.datum) { anMelden("Titel und Datum fehlen."); return null; }
  const ev = abendAusDaten("vorschau", d);
  if (!ev) { anMelden("Bitte Titel und Datum prüfen."); return null; }
  if (d.link && !ev.anmeldung) { anMelden("Der Link muss ein Google-Formular sein (https://forms.gle/… oder https://docs.google.com/forms/…)."); return null; }
  return ev;
}
function anVorschau() {
  const ev = anPruefen(anLesen()); if (!ev) return;
  anMelden("");
  Abende.fertig(ev);
  const box = $("anVorschau"), layers = SCENES[ev.thema](), vb = "0 0 400 760";
  box.innerHTML = `<div class="mtile tile-ev t-${ev.thema} an-kachel" style="${themeStyle(ev.th)}">
      <div class="tile-scene" aria-hidden="true">${[0, 1, 2].map((i) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMax slice">${prefixIds(layers[i] || "", "an" + i)}</svg>`).join("")}</div>
      <div><div class="tile-label">Vorschau</div>${chip(status(ev))}<h2 class="tile-title">${titleHTML(ev)}</h2><p class="tile-sub">${subHTML(ev)}</p></div>
      <div class="tile-row"><div class="tile-date"><b>${esc(ev.dm)}</b><span>${esc(ev.wd)} · ${esc(ev.time)} Uhr</span></div>${ev.kachelInfo ? `<div class="tile-extra tile-dj">${ICON_MARKT}<span><b>${esc(ev.kachelInfo.zeit)}</b>${esc(ev.kachelInfo.text)}</span></div>` : ""}</div>
    </div>
    <div class="an-drinks t-${ev.thema}" style="${themeStyle(ev.th)}">${drinkBlocks(ev)}</div>`;
  fitTitle(box.querySelector(".tile-title"), 34);
  box.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
}
async function anSpeichern(e) {
  e.preventDefault();
  const d = anLesen(); if (!anPruefen(d)) return;
  const slug = d.titel.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "abend";
  const id = anId || `${slug}-${d.datum}`;   /* bleibt beim Bearbeiten gleich: daran hängen Links, Turnier und Benachrichtigungen */
  anMelden("Wird gespeichert …");
  try { await Abende.aendern((liste) => { liste[id] = d; }); }
  catch (err) { return anFehler(err); }
  anId = id; $("anKopf").textContent = "Abend bearbeiten"; anListe();
  anMelden("Veröffentlicht ✓");
}
function anListe() {
  const box = $("anListe"); if (!box) return;
  const liste = Object.entries(Abende.liste()).filter(([, d]) => d && d.titel && d.datum).sort((a, b) => String(b[1].datum).localeCompare(String(a[1].datum)));
  box.innerHTML = liste.length ? liste.map(([id, d]) => `<div class="an-zeile"><span><b>${esc(d.titel)}</b><small>${esc(String(d.datum).split("-").reverse().join("."))}${d.turnier ? " · Turnier" : ""}</small></span>
    <button type="button" data-an-edit="${esc(id)}">Ändern</button><button type="button" data-an-del="${esc(id)}">Löschen</button></div>`).join("") : `<p class="an-leer">Noch keiner angelegt.</p>`;
  box.querySelectorAll("[data-an-edit]").forEach((b) => b.addEventListener("click", () => {
    anId = b.dataset.anEdit; anFuellen(Abende.liste()[anId] || {}); $("anKopf").textContent = "Abend bearbeiten"; $("anVorschau").innerHTML = "";
    $("anForm").scrollIntoView({ block: "start" });
  }));
  box.querySelectorAll("[data-an-del]").forEach((b) => tnArm(b, "Löschen", () => {
    Abende.aendern((l) => { delete l[b.dataset.anDel]; }).then(() => { if (anId === b.dataset.anDel) { anId = null; $("anKopf").textContent = "Neuen Abend anlegen"; } anListe(); }).catch(anFehler);
  }));
}
/* KI füllt nur das Formular aus – veröffentlicht wird erst mit dem Knopf */
async function anKi() {
  const url = Abende.ki(), d = anLesen();
  if (!url) return anMelden("Die KI ist noch nicht eingerichtet (unten: „KI einrichten“).");
  if (!d.titel && !d.ideen) return anMelden("Gib mindestens einen Titel oder ein paar Ideen ein.");
  const knopf = $("anKi"); knopf.disabled = true; anMelden("Die KI überlegt …");
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await FB.user.getIdToken() },
      body: JSON.stringify({ titel: d.titel, ideen: d.ideen, turnier: d.turnier, vorlagen: VORLAGEN, specials: d.specials.map((s) => s.name) }) });
    const x = await r.json(); if (!r.ok) throw new Error(x.fehler || r.status);
    const neu = { ...d };
    /* nur leere Textfelder füllen, Aussehen übernehmen */
    if (!neu.titel) neu.titel = x.titel;
    if (!neu.untertitel) neu.untertitel = x.untertitel;
    if (VORLAGEN.some((v) => v[0] === x.vorlage)) neu.vorlage = x.vorlage;
    neu.farben = { ...d.farben, ...(x.farben || {}) };
    if (!neu.specials.length) neu.specials = x.specials || [];
    if (!neu.hh.name && x.hh) neu.hh = { ...neu.hh, name: x.hh.name, info: x.hh.info };
    const ev = abendAusDaten("vorschau", { ...neu, datum: neu.datum || "2030-01-01", titel: neu.titel || "Clubabend" });   /* Werte säubern */
    neu.farben = ev.farben;
    anFuellen(neu);
    anMelden("Vorschläge eingetragen – bitte prüfen (Preise selbst eintragen).");
    if (neu.datum) anVorschau();
  } catch (err) { console.warn("KI", err); anMelden("Die KI hat nicht geantwortet. Du kannst alles auch selbst ausfüllen."); }
  finally { knopf.disabled = false; }
}
