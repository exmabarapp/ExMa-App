/* ===== Zeit-Vorschau zum Testen: Link mit ?zeit=2026-11-25T18:30 tut auf DIESEM Gerät so, als wäre es diese Uhrzeit.
   Die Uhr läuft ab dort normal weiter. Ohne ?zeit ändert sich nichts. ===== */
(() => {
  const q = new URLSearchParams(location.search).get("zeit"); if (!q) return;
  const target = new Date(q.length <= 10 ? q + "T20:00" : q); if (isNaN(target)) return;
  const RealDate = Date, off = target.getTime() - RealDate.now();
  class VorschauDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + off); }
    static now() { return RealDate.now() + off; }
  }
  window.Date = VorschauDate;
  window.__zeitVorschau = true;
  const banner = () => {
    const b = document.createElement("a");
    b.className = "zeit-vorschau"; b.href = location.pathname;
    const fmt = () => new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date());
    b.innerHTML = `<b>Vorschau</b><span>${fmt()}</span><i>beenden ✕</i>`;
    setInterval(() => { b.querySelector("span").textContent = fmt(); }, 15000);
    document.body.appendChild(b);
  };
  if (document.body) banner(); else addEventListener("DOMContentLoaded", banner);
})();
/* =====================================================================
   INHALTE – hier wird alles gepflegt
   Neue Abende einfach in EVENTS ergänzen. Die Reihenfolge ergibt sich aus dem Datum.
   Der nächste anstehende Abend erscheint beim Öffnen automatisch zuerst, vergangene liegen links davon.
   ===================================================================== */
const CLUB = {
  name: "ExMa Bar",
  sub: "Studentenclub · DHSN Glauchau",
  instagram: "https://www.instagram.com/exma_bar/",
  handle: "@exma_bar",
  email: "club@ba-glauchau.de",
  traeger: "ExMa Bar – Studentenclub der DHSN Glauchau",
  anschrift: ["Kopernikusstraße 53", "08371 Glauchau"],
  vertreten: "",               // Name der verantwortlichen Person (Clubleitung) – sollte für ein vollständiges Impressum ergänzt werden
  paypal: "https://www.paypal.com/qrcodes/p2pqrc/6AADCB72F4HJ8"
};


const EVENTS = [
  {
    id: "vodka-night",           /* vorbei: lebt nur noch als Polaroid auf der Fotowand weiter */
    thema: "eis",
    titel: ["Vodka", "Night"],
    untertitel: "Welcome back Party",
    start: "2026-11-19T21:00:00+01:00",
    ende: "2026-11-20T03:00:00+01:00",
    ort: "ExMa-Bar",
    fotos: "https://drive.google.com/drive/folders/1D9g5ArT9ux9BlCaDXq4ySc8PG8ejsanm"
  },
  {
    id: "miami-vibes",           /* vorbei: lebt nur noch als Polaroid auf der Fotowand weiter */
    abzeichen: "miami",
    thema: "miami",
    titel: ["Miami", "Vibes"],
    untertitel: "GTA VI Edition",
    start: "2026-11-25T21:00:00+01:00",
    ende: "2026-11-26T03:00:00+01:00",
    ort: "ExMa-Bar",
    fotos: "https://drive.google.com/drive/folders/1xnX-gQcck-n21wJFb1NjPmkehTHR7Sxb?usp=sharing"
  },
  {
    id: "exma-xmas",             /* vorbei: lebt nur noch als Polaroid auf der Fotowand weiter */
    abzeichen: "xmas",
    thema: "xmas",
    titel: ["ExMa", "X-Mas"],
    untertitel: "Not So Silent Night",
    streich: "Silent",           // dieses Wort im Untertitel wird (als Gag) rot durchgestrichen
    start: "2026-12-02T18:00:00+01:00",
    ende: "2026-12-03T03:00:00+01:00",
    ort: "ExMa-Bar",
    fotos: "https://drive.google.com/drive/folders/1C5orHPw4jBbj7t3EH7HZjYtHBYrCbyEd?usp=sharing"
  },
  {
    id: "volltanken",
    abzeichen: "volltanken",
    thema: "tanke",
    titel: ["Voll", "tanken"],
    untertitel: "Räumungsverkauf an der Tanke",
    art: "Spritpreise fallen",
    start: "2026-12-09T21:00:00+01:00",
    ende: "2026-12-10T03:00:00+01:00",
    ort: "ExMa-Bar",
    ablauf: [                    /* kachel: false = nur auf der Abend-Seite, nicht auf der Kachel */
      { zeit: "21:00", was: "Zapfsäulen auf · noch Normalpreis", kurz: "Tanke auf" },
      { zeit: "??:??", was: "Preissenkungen ohne Ansage – nur nach unten", kurz: "Preise fallen", kachel: false },
      { zeit: "22:00", was: "Happy Hour · Tankrabatt −50 % auf alles", kurz: "Tankrabatt", kachel: false },
      { zeit: "22:00", was: "DJ JvJv legt wieder Techno auf · bis 0 Uhr", kurz: "DJ JvJv · Techno" },
      { zeit: "0:00", was: "Leerfahrt · der Tank muss leer", kurz: "Leerfahrt" }
    ],
    kachelInfo: { zeit: "Bis −50 % auf alles", text: "Tankrabatt 22–23 Uhr" },
    tanke: true,                 /* Preistafel mit fallenden Preisen (Fahrplan und Tankrabatt in TANKE), Tresen im Tankstellen-Look */
    mitbringen: null,
    fotos: null,
    specials: [
      { name: "Whiskey Sour", info: "Whiskey, Zitronensaft und Zuckersirup", preis: 2.0, bild: "whiskey-sour" },
      { name: "Skinny Bitch", info: "Vodka, Wasser, Limettensaft", preis: 1.0, bild: "skinny" }
    ],
    happyHour: null              /* der Tankrabatt läuft über TANKE.rabatt */
  },
  {
    id: "neujahr",
    ab: "2026-12-27T00:00:00+01:00",   // vorher weder in der App noch als Benachrichtigung
    abzeichen: "neujahr",
    thema: "neujahr",
    titel: ["Vorsätze?", "Erst morgen!"],
    untertitel: "Neujahrsparty",
    art: "Limoncello Spritz statt Sekt",
    start: "2027-01-06T21:00:00+01:00",
    ende: "2027-01-07T01:30:00+01:00",
    ort: "ExMa-Bar",
    ablauf: [
      { zeit: "21:00", was: "Türen auf · Limoncello Spritz zum Start", kurz: "Türen auf" },
      { zeit: "22:00", was: "Happy Hour · Vorsatzabbruch", kurz: "Happy Hour" },
      { zeit: "0:00", was: "Ein Shot pro Person aufs Haus · wir feiern in den Tag rein (bis 0:10)", kurz: "Shot aufs Haus" },
      { zeit: "1:30", was: "Letzte Runde · die Vorsätze fangen morgen an", kurz: "Letzte Runde" }
    ],
    kachelInfo: { zeit: "Happy Hour 22–23 Uhr", text: "Limoncello Spritz" },
    mitbringen: null,
    fotos: null,
    specials: [
      { name: "Limoncello Spritz", info: "Limoncello, Soda und Zitrone", preis: 2.0, bild: "limoncello" },
      { name: "Turbine", info: "Krümmeltee und Goldkrone", preis: 2.0, bild: "turbine" }
    ],
    happyHour: { von: "22:00", bis: "23:00", angebote: [
      { name: "Vorsatzabbruch", info: "2 Mischen zum Preis von einer", preis: 4.0, statt: 8.0, zusatz: "gilt auch für die Specials" }
    ] }
  }
];

const KARTE = {
  platzhalter: false,
  fussnote: "Alle Preise zzgl. 1,00 € Pfand",
  jugendschutz: "Kein Alkohol an Personen unter 16 Jahren, keine Spirituosen an Personen unter 18 Jahren (§ 9 Jugendschutzgesetz).",
  gruppen: [
    { gruppe: "Bier & Wein", artikel: [
      { name: "Bier", menge: "0,5 l", preis: 2.0 },
      { name: "Radler", menge: "0,5 l", preis: 2.0 },
      { name: "Wein", menge: "weiß / rot / rosé", preis: 2.0 }
    ]},
    { gruppe: "Mische", artikel: [
      { name: "Alle Mischen", menge: "0,4 l", preis: 4.0 },
      { name: "Rum-Cola", menge: "0,4 l", preis: 4.0 },
      { name: "Vodka-E", menge: "0,4 l", preis: 4.0 },
      { name: "Aperol Spritz", menge: "0,4 l", preis: 4.0 },
      { name: "Gin Tonic", menge: "0,4 l", preis: 4.0 },
      { name: "Vodka O-Saft", menge: "0,4 l", preis: 4.0 }
    ]},
    { gruppe: "Shots", artikel: [
      { name: "Pfeffi", menge: "2 cl", preis: 1.0 },
      { name: "Kirsch", menge: "2 cl", preis: 1.0 },
      { name: "Apfel", menge: "2 cl", preis: 1.0 },
      { name: "Weitere Sorten", menge: "2 cl", preis: 1.0 }
    ]},
    { gruppe: "Alkoholfrei", artikel: [
      { name: "Softdrinks", preis: 2.0 },
      { name: "Energy", preis: 2.0 },
      { name: "Wasser", preis: 1.0 }
    ]}
  ]
};

/* Farbthemen der Abende */
const THEMEN = {
  eis:   { night: "#050816", night2: "#0b1236", a1: "#9fe3ff", a2: "#2d6bff", a3: "#ff3fc8", frost: "#f2f8ff", dim: "#9aa6cf", script: "#ffd6f3",
           verlauf: ["#e6fbff", "#9fe3ff", "#4f86ff", "#ff3fc8"] },   /* Farbverlauf der Tresen-Ansicht */
  club:  { night: "#0b0608", night2: "#1a0d11", a1: "#ffcf4a", a2: "#ff3b3b", a3: "#ff3b3b", frost: "#fff6f3", dim: "#c7a9ab", script: "#ffcf4a" },
  pay:   { night: "#03122e", night2: "#082152", a1: "#4fc3ff", a2: "#0070e0", a3: "#ffc439", frost: "#f2f8ff", dim: "#9db3d6", script: "#cfe8ff" },
  miami: { night: "#12041f", night2: "#26093f", a1: "#2ff3e0", a2: "#7b2cff", a3: "#ff2e88", frost: "#fff5ee", dim: "#c9a9d6", script: "#ffe2c4",
           verlauf: ["#ffd36e", "#ff8a4c", "#ff3f8e", "#c23fc8", "#6a35c9"] },  /* Sonnenuntergang wie im GTA-VI-Logo */
  tanke: { night: "#111112", night2: "#1E1E1F", a1: "#FFD21F", a2: "#3A3A3C", a3: "#E0262E", frost: "#F4F2EC", dim: "#A3A3A6", script: "#FFD21F",
           verlauf: ["#F4F2EC", "#FFD21F", "#E0262E", "#3A3A3C", "#111112"] },
  xmas:  { night: "#121b16", night2: "#1c2a21", a1: "#e9b77c", a2: "#5f7556", a3: "#c4362f", frost: "#f3ead8", dim: "#a9b5a6", script: "#f2c178",
           verlauf: ["#f3ead8", "#e9b77c", "#b8743c", "#c4362f", "#5f7556"] },  /* Glühwein bei Nacht: Creme, Kupfer, Rot, Salbei */
  neujahr: { night: "#0b1030", night2: "#141b47", a1: "#f2c46b", a2: "#3a4fa8", a3: "#ff8fb8", frost: "#f6f1e6", dim: "#a7aed0", script: "#f2c46b",
           verlauf: ["#f6f1e6", "#f2c46b", "#ff8fb8", "#8fe8ff", "#3a4fa8"] }   /* Mitternachtsblau mit Gold, Feuerwerk in Rosé und Türkis */
};

/* =====================================================================
   Ab hier: Technik
   ===================================================================== */
const $ = (id) => document.getElementById(id);
const app = $("app");
const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const euro = (n) => (n == null ? "Preis folgt" : n.toLocaleString("de-DE", { style: "currency", currency: "EUR" }));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const berlin = (opts) => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", ...opts });
const isoDay = (d) => berlin({ year: "numeric", month: "2-digit", day: "2-digit" }).format(d).split(".").reverse().join("-");
const ICON_ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const ICON_EXT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>`;
const ICON_MARKT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 L12 3 L21 10"/><path d="M5 9 V20 H19 V9"/><path d="M9 20 V14 H15 V20"/></svg>`;
const ICON_HP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/></svg>`;
const ICON_IG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;

/* Abende mit „ab“ erscheinen erst ab diesem Zeitpunkt */
for (let i = EVENTS.length - 1; i >= 0; i--) if (EVENTS[i].ab && new Date() < new Date(EVENTS[i].ab)) EVENTS.splice(i, 1);

/* Abende vorbereiten und nach Datum sortieren */
EVENTS.forEach((ev) => {
  ev.startDate = new Date(ev.start);
  ev.endDate = ev.ende ? new Date(ev.ende) : new Date(ev.startDate.getTime() + 6 * 3600e3);
  ev.wd = berlin({ weekday: "short" }).format(ev.startDate).replace(".", "");
  ev.wdLong = berlin({ weekday: "long" }).format(ev.startDate);
  ev.dm = berlin({ day: "2-digit", month: "2-digit" }).format(ev.startDate);
  ev.time = berlin({ hour: "2-digit", minute: "2-digit" }).format(ev.startDate);
  ev.th = THEMEN[ev.thema] || THEMEN.xmas;
});
EVENTS.sort((a, b) => a.startDate - b.startDate);
const isPast = (ev, now = new Date()) => now >= ev.endDate;
function startIndex(now = new Date()) {
  const i = EVENTS.findIndex((ev) => !isPast(ev, now));
  return i === -1 ? EVENTS.length - 1 : i;
}
function themeStyle(th) {
  return `--night:${th.night};--night-2:${th.night2};--a1:${th.a1};--a2:${th.a2};--a3:${th.a3};--frost:${th.frost};--dim:${th.dim};--script:${th.script}`;
}

function status(ev, now = new Date()) {
  if (now >= ev.endDate) return { text: "Vorbei", hot: false, muted: true };
  if (now >= ev.startDate) return { text: "Läuft gerade", hot: true };
  const days = Math.round((new Date(isoDay(ev.startDate)) - new Date(isoDay(now))) / 864e5);
  if (days === 0) return { text: "Heute", hot: true };
  if (days === 1) return { text: "Morgen", hot: true };
  return { text: "In " + days + " Tagen", hot: false };
}
const chip = (s) => `<span class="chip${s.hot ? " hot" : ""}${s.muted ? " muted" : ""}">${s.hot ? '<span class="dot"></span>' : ""}${esc(s.text)}</span>`;
const titleHTML = (ev) => ev.titel.map((t) => `<span>${esc(t).replace(/-/g, '<i class="tdash">-</i>')}</span>`).join("");
/* Untertitel; ev.streich = ein Wort, das als Gag durchgestrichen wird */
const subHTML = (ev) => { const u = esc(ev.untertitel || ""); return ev.streich ? u.replace(esc(ev.streich), `<s>${esc(ev.streich)}</s>`) : u; };
