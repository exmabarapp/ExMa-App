/* ================= Szenen ================= */
const prefixIds = (svg, p) => svg.replace(/id="/g, `id="${p}`).replace(/url\(#/g, `url(#${p}`);
const anim = (s) => (reduceMotion ? "" : s);
const floatAnim = (dur, dist) => anim(`<animateTransform attributeName="transform" type="translate" values="0 0; 0 ${-dist}; 0 0" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1; .45 0 .55 1"/>`);
const star = (x, y, i, s = 7) => `<path class="twinkle" style="animation-delay:${(i * .37).toFixed(2)}s" d="M${x} ${y - s}L${x + s * .23} ${y - s * .23}L${x + s} ${y}L${x + s * .23} ${y + s * .23}L${x} ${y + s}L${x - s * .23} ${y + s * .23}L${x - s} ${y}L${x - s * .23} ${y - s * .23}Z" fill="#fff"/>`;

const COMMON_DEFS = `
  <filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="beamBlur" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="shadow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="dof2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="dof4" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4.5"/></filter>
  <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient>
  <linearGradient id="cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6a8f"/><stop offset=".3" stop-color="#f4f8ff"/><stop offset=".55" stop-color="#a7b4d4"/><stop offset="1" stop-color="#3b4566"/></linearGradient>`;

/* ---------- Szene Eis + Neon: nur noch fürs Polaroid der Vodka Night auf der Fotowand ---------- */
function iceCube(x, y, s, rot, blur) {
  const a = s * .43, b = s * .25, h = s * .5;
  return `<g transform="translate(${x} ${y}) rotate(${rot})"${blur ? ` filter="url(#dof${blur})"` : ""}><g>${floatAnim(5 + (x % 3), 7)}
    <path d="M0 ${-h} L${a} ${-b} L0 0 L${-a} ${-b} Z" fill="url(#iceTop)"/>
    <path d="M${-a} ${-b} L0 0 L0 ${h} L${-a} ${b} Z" fill="url(#iceLeft)"/>
    <path d="M0 0 L${a} ${-b} L${a} ${b} L0 ${h} Z" fill="url(#iceRight)"/>
    <path d="M0 ${-h} L${a} ${-b} L${a} ${b} L0 ${h} L${-a} ${b} L${-a} ${-b} Z M0 0 L0 ${h} M0 0 L${a} ${-b} M0 0 L${-a} ${-b}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${Math.max(1, s / 40)}" stroke-linejoin="round"/>
    <path d="M${-a * .55} ${-b * 1.05} L${-a * .1} ${-h * .78}" stroke="#fff" stroke-width="${s / 18}" stroke-linecap="round" opacity=".9"/>
    <circle cx="${-a * .45}" cy="${b * .35}" r="${s / 22}" fill="#fff" opacity=".6"/>
  </g></g>`;
}
function limeSlice(x, y, r, rot, blur) {
  let seg = "";
  for (let i = 0; i < 9; i++) {
    const a1 = (i / 9) * Math.PI * 2 + .08, a2 = ((i + 1) / 9) * Math.PI * 2 - .08, rr = r * .74, ri = r * .12;
    seg += `<path d="M${(Math.cos(a1) * ri).toFixed(1)} ${(Math.sin(a1) * ri).toFixed(1)} L${(Math.cos(a1) * rr).toFixed(1)} ${(Math.sin(a1) * rr).toFixed(1)} A${rr} ${rr} 0 0 1 ${(Math.cos(a2) * rr).toFixed(1)} ${(Math.sin(a2) * rr).toFixed(1)} Z" fill="url(#limeFlesh)"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 .82)"${blur ? ` filter="url(#dof${blur})"` : ""}><g>${floatAnim(6 + (x % 4), 8)}
    <ellipse cx="0" cy="${r * .16}" rx="${r}" ry="${r}" fill="#2f7a1e"/>
    <circle r="${r}" fill="url(#limePeel)"/><circle r="${r * .86}" fill="#f2fbd4"/>${seg}<circle r="${r * .1}" fill="#f2fbd4"/>
    <path d="M${-r * .6} ${-r * .55} A${r * .8} ${r * .8} 0 0 1 ${r * .1} ${-r * .8}" stroke="#fff" stroke-width="${r / 9}" stroke-linecap="round" fill="none" opacity=".55"/>
  </g></g>`;
}
function spotlight(x, y, angle, color, colorLight, gradId, delay) {
  const sweep = anim(`<animateTransform attributeName="transform" type="rotate" values="-9;9;-9" dur="7s" begin="${delay}s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1; .45 0 .55 1"/>`);
  return `<g transform="translate(${x} ${y})">
    <path d="M-6 -30 Q-26 -6 -12 18" stroke="#2a3266" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="-6" cy="-32" r="5" fill="#3a4486"/>
    <g transform="rotate(${angle})"><g>${sweep}
      <path d="M2 -16 L470 -120 L470 120 L2 16 Z" fill="url(#${gradId})" style="mix-blend-mode:screen" filter="url(#beamBlur)"/>
      <rect x="-40" y="-18" width="42" height="36" rx="9" fill="url(#housing)"/>
      <rect x="-40" y="-18" width="42" height="9" rx="4.5" fill="#fff" opacity=".12"/>
      <ellipse cx="3" cy="0" rx="7" ry="18" fill="#0b0f2c" stroke="${color}" stroke-width="2.5"/>
      <ellipse cx="4" cy="0" rx="5" ry="14" fill="${colorLight}" filter="url(#glow)"/>
      <ellipse cx="4" cy="0" rx="3" ry="9" fill="#fff"/>
    </g></g>
  </g>`;
}

function sceneIce() {
  const defs = `<defs>${COMMON_DEFS}
    <radialGradient id="sky" cx="50%" cy="58%" r="75%"><stop offset="0" stop-color="#1b2c80"/><stop offset=".5" stop-color="#0b1238"/><stop offset="1" stop-color="#050816"/></radialGradient>
    <radialGradient id="moonGlow"><stop offset="0" stop-color="#bfe9ff" stop-opacity=".5"/><stop offset=".6" stop-color="#6fb6ff" stop-opacity=".12"/><stop offset="1" stop-color="#6fb6ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="moonSphere" cx="34%" cy="38%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#d6f0ff"/><stop offset=".85" stop-color="#7fb2e0"/><stop offset="1" stop-color="#4d7fb8"/></radialGradient>
    <mask id="crescent"><rect x="0" y="0" width="400" height="760" fill="#fff"/><circle cx="276" cy="410" r="122" fill="#000"/></mask>
    <linearGradient id="beamPink" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5fd2" stop-opacity=".95"/><stop offset=".55" stop-color="#ff3fc8" stop-opacity=".25"/><stop offset="1" stop-color="#ff3fc8" stop-opacity="0"/></linearGradient>
    <linearGradient id="beamIce" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9f0ff" stop-opacity=".95"/><stop offset=".55" stop-color="#9fe3ff" stop-opacity=".25"/><stop offset="1" stop-color="#9fe3ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="housing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6496"/><stop offset=".45" stop-color="#252c5c"/><stop offset="1" stop-color="#0c1030"/></linearGradient>
    <linearGradient id="glassBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d3f8f" stop-opacity=".9"/><stop offset=".12" stop-color="#7fc4ff" stop-opacity=".55"/><stop offset=".3" stop-color="#e9f8ff" stop-opacity=".55"/><stop offset=".5" stop-color="#a9dcff" stop-opacity=".28"/><stop offset=".78" stop-color="#5f9cff" stop-opacity=".4"/><stop offset="1" stop-color="#1a2f7a" stop-opacity=".95"/></linearGradient>
    <linearGradient id="liquid" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2d6bff" stop-opacity=".55"/><stop offset=".35" stop-color="#cfefff" stop-opacity=".35"/><stop offset=".7" stop-color="#8fd0ff" stop-opacity=".25"/><stop offset="1" stop-color="#2d4fd6" stop-opacity=".6"/></linearGradient>
    <linearGradient id="label" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#03051a"/><stop offset=".3" stop-color="#121a52"/><stop offset=".6" stop-color="#0c1240"/><stop offset="1" stop-color="#02031a"/></linearGradient>
    <linearGradient id="deskTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2466"/><stop offset="1" stop-color="#36419a"/></linearGradient>
    <linearGradient id="deskLip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5865c2"/><stop offset="1" stop-color="#232b70"/></linearGradient>
    <linearGradient id="deskFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151b4e"/><stop offset="1" stop-color="#05071c"/></linearGradient>
    <linearGradient id="deskShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".18" stop-color="#000" stop-opacity="0"/><stop offset=".82" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <radialGradient id="vinyl" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#3a3f5c"/><stop offset=".5" stop-color="#11132a"/><stop offset="1" stop-color="#05060f"/></radialGradient>
    <linearGradient id="platter" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a5480"/><stop offset=".35" stop-color="#d9e2ff"/><stop offset=".6" stop-color="#7d88b8"/><stop offset="1" stop-color="#2a3160"/></linearGradient>
    <radialGradient id="floor" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="#2d6bff" stop-opacity=".6"/><stop offset="1" stop-color="#050816" stop-opacity="0"/></radialGradient>
    <linearGradient id="iceTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#cdeeff" stop-opacity=".8"/></linearGradient>
    <linearGradient id="iceLeft" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9e6ff" stop-opacity=".8"/><stop offset="1" stop-color="#5fa8f0" stop-opacity=".6"/></linearGradient>
    <linearGradient id="iceRight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fb3ff" stop-opacity=".7"/><stop offset="1" stop-color="#2d5fd0" stop-opacity=".7"/></linearGradient>
    <radialGradient id="limePeel" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#9be35a"/><stop offset="1" stop-color="#3c9a24"/></radialGradient>
    <radialGradient id="limeFlesh" cx="0" cy="0" r="1"><stop offset="0" stop-color="#e9ff9a"/><stop offset="1" stop-color="#9fd43e"/></radialGradient>
  </defs>`;

  const stars = [[40,150],[350,120],[300,210],[80,330],[340,330],[24,450],[378,470],[150,280],[262,130],[110,215],[372,270],[28,560],[200,200]].map(([x, y], i) => star(x, y, i)).join("");
  const craters = [[150,450,14],[178,505,9],[132,500,7],[205,535,11],[120,420,6]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6f9ed0" opacity=".28"/><circle cx="${x - r * .25}" cy="${y - r * .25}" r="${r * .8}" fill="#ffffff" opacity=".18"/>`).join("");
  const back = defs + `
    <rect x="0" y="0" width="400" height="760" fill="url(#sky)"/>${stars}
    <circle cx="205" cy="455" r="210" fill="url(#moonGlow)"/>
    <g mask="url(#crescent)"><circle cx="205" cy="455" r="132" fill="#8fd6ff" filter="url(#soft)" opacity=".75"/><circle cx="205" cy="455" r="124" fill="url(#moonSphere)"/>${craters}</g>
    <ellipse cx="200" cy="705" rx="300" ry="110" fill="url(#floor)"/>`;

  const lights = defs + spotlight(40, 416, 36, "#ff3fc8", "#ff9ae6", "beamPink", 0) + spotlight(360, 416, 144, "#9fe3ff", "#d8f4ff", "beamIce", -3.5);

  const bars = Array.from({ length: 16 }, (_, i) => {
    const x = 52 + i * 18.7, h = 18 + ((i * 37) % 26), col = i % 4 === 0 ? "#ff3fc8" : "#9fe3ff";
    return `<rect x="${x.toFixed(1)}" y="${684 - h}" width="10" height="${h}" rx="3" fill="${col}" style="animation-delay:${(-(i * .13)).toFixed(2)}s;animation-duration:${(.6 + (i % 5) * .12).toFixed(2)}s"/>`;
  }).join("");
  const turntable = (cx, cy, armLeft) => {
    const s = armLeft ? -1 : 1;
    return `
    <ellipse cx="${cx}" cy="${cy + 9}" rx="58" ry="13" fill="#000" opacity=".45" filter="url(#shadow)"/>
    <path d="M${cx - 56} ${cy} L${cx - 56} ${cy + 6} A56 12.5 0 0 0 ${cx + 56} ${cy + 6} L${cx + 56} ${cy} Z" fill="url(#platter)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="56" ry="12.5" fill="#1a1f45" stroke="#c9d6ff" stroke-opacity=".6" stroke-width="1"/>
    <ellipse cx="${cx}" cy="${cy - .5}" rx="49" ry="10.6" fill="url(#vinyl)"/>
    <ellipse class="groove" cx="${cx}" cy="${cy - .5}" rx="41" ry="8.9" fill="none" stroke="#5b6390" stroke-width=".8" stroke-dasharray="18 7"/>
    <ellipse class="groove" cx="${cx}" cy="${cy - .5}" rx="32" ry="6.9" fill="none" stroke="#5b6390" stroke-width=".8" stroke-dasharray="12 6" style="animation-duration:1.4s"/>
    <path d="M${cx - 40} ${cy - 4} A41 8.9 0 0 1 ${cx + 6} ${cy - 9.3}" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>
    <ellipse cx="${cx}" cy="${cy - .5}" rx="13" ry="2.9" fill="#ff3fc8"/>
    <circle cx="${cx + s * 52}" cy="${cy - 12}" r="5" fill="url(#cap)"/>
    <path d="M${cx + s * 52 + 2} ${cy - 10} L${cx + s * 26 + 2} ${cy + 1}" stroke="#000" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
    <path d="M${cx + s * 52} ${cy - 12} L${cx + s * 24} ${cy - 2}" stroke="#e6ecff" stroke-width="2.4" stroke-linecap="round"/>`;
  };
  const drops = [[171,520,2.4],[226,532,2],[180,566,2.8],[232,560,2.1],[168,548,1.7],[222,506,1.8],[236,584,2.3],[176,590,1.6],[199,420,1.5],[206,450,1.8],[190,470,1.6]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dff4ff" opacity=".55"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .4}" fill="#fff"/>`).join("");
  const B = "M188 402 L212 402 L212 445 C212 468 244 470 244 494 L244 582 Q244 592 234 592 L166 592 Q156 592 156 582 L156 494 C156 470 188 468 188 445 Z";
  const main = defs + `
    <ellipse cx="200" cy="702" rx="200" ry="16" fill="#000" opacity=".6" filter="url(#shadow)"/>
    <path d="M66 572 L334 572 L384 614 L16 614 Z" fill="url(#deskTop)"/>
    <path d="M16 614 L384 614 L384 624 L16 624 Z" fill="url(#deskLip)"/>
    <path d="M16 614 L384 614" stroke="#e8f7ff" stroke-width="1.6"/>
    <path d="M16 614 L384 614" stroke="#9fe3ff" stroke-width="5" filter="url(#glow)" class="pulse"/>
    <rect x="26" y="624" width="348" height="74" fill="url(#deskFront)"/>
    <rect x="26" y="624" width="348" height="10" fill="#000" opacity=".45"/>
    <rect x="26" y="624" width="348" height="74" fill="url(#deskShade)"/>
    <rect x="40" y="638" width="320" height="52" rx="8" fill="#03051a" stroke="#2a3478" stroke-width="1"/>
    <g class="eq">${bars}</g>
    <rect x="26" y="696" width="348" height="3" fill="#ff3fc8" filter="url(#glow)"/>
    ${[0,1,2,3].map((i) => `<ellipse cx="${166 + i * 23}" cy="607" rx="5.5" ry="2" fill="#0a0d26"/><rect x="${163 + i * 23}" y="601" width="6" height="6" rx="2" fill="url(#cap)"/>`).join("")}
    ${turntable(104, 592, false)}${turntable(296, 592, true)}
    <ellipse cx="200" cy="593" rx="54" ry="8" fill="#000" opacity=".65" filter="url(#shadow)"/>
    <ellipse cx="200" cy="600" rx="80" ry="10" fill="#9fe3ff" opacity=".35" filter="url(#glow)"/>
    <path d="${B}" fill="none" stroke="#2d6bff" stroke-width="12" filter="url(#glow)" class="pulse"/>
    <path d="${B}" fill="url(#glassBody)"/>
    <clipPath id="bottleClip"><path d="${B}"/></clipPath>
    <g clip-path="url(#bottleClip)">
      <rect x="150" y="474" width="100" height="130" fill="url(#liquid)"/>
      <ellipse cx="200" cy="474" rx="40" ry="4.5" fill="#e9f8ff" opacity=".7"/>
      <rect x="150" y="582" width="100" height="12" fill="#fff" opacity=".22"/>${drops}
    </g>
    <path d="M160 498 C160 476 190 470 190 446" stroke="#ff7fe0" stroke-width="2" fill="none" opacity=".9"/>
    <path d="M157 500 L157 580" stroke="#ff7fe0" stroke-width="2.4" opacity=".85"/>
    <path d="M243 500 L243 580" stroke="#bfeaff" stroke-width="2.4" opacity=".9"/>
    <path d="M240 498 C240 476 210 470 210 446" stroke="#bfeaff" stroke-width="2" fill="none" opacity=".9"/>
    <path d="M170 500 L170 576" stroke="#fff" stroke-width="5.5" stroke-linecap="round" opacity=".85"/>
    <path d="M194 408 L194 440" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    <path d="${B}" fill="none" stroke="#e8f7ff" stroke-opacity=".7" stroke-width="1.2"/>
    <path d="M160 512 Q200 518 240 512 L240 566 Q200 572 160 566 Z" fill="url(#label)" stroke="#9fe3ff" stroke-width="1.2"/>
    <path d="M207 524 a9 9 0 1 0 7 13.5 a7 7 0 1 1 -7 -13.5 Z" fill="#ff3fc8"/>
    <text x="200" y="553" text-anchor="middle" font-family="Dela Gothic One, Arial Black, sans-serif" font-size="14" fill="#fff" letter-spacing="1">EXMA</text>
    <text x="200" y="563" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-size="7" font-weight="800" fill="#9fe3ff" letter-spacing="2.4">VODKA</text>
    <rect x="186" y="380" width="28" height="24" rx="4" fill="url(#cap)"/>
    <ellipse cx="200" cy="380" rx="14" ry="3" fill="#f4f8ff"/>
    <rect x="186" y="398" width="28" height="3" fill="#000" opacity=".25"/>`;

  const front = defs + iceCube(58, 520, 64, -14, 4) + limeSlice(304, 452, 26, 18, 0) + iceCube(268, 500, 26, 12, 0)
    + iceCube(136, 486, 20, -22, 0) + limeSlice(48, 660, 30, -30, 2) + iceCube(360, 668, 56, 20, 4)
    + `<rect x="0" y="650" width="400" height="110" fill="url(#fade)"/>`;
  return [back, lights, main, front];
}

/* ---------- Szene 2: Miami Vibes (Sonnenuntergang + Beerpong) ---------- */
function palm(x, y, h, lean, s = 1, blur = 0) {
  const cx = x + lean, cy = y - h;
  const trunk = `<path d="M${x} ${y} Q${x + lean * .2} ${y - h * .55} ${cx} ${cy}" stroke="#1d0634" stroke-width="${11 * s}" fill="none" stroke-linecap="round"/>
    <path d="M${x} ${y} Q${x + lean * .2} ${y - h * .55} ${cx} ${cy}" stroke="#3a1060" stroke-width="${11 * s}" fill="none" stroke-dasharray="${2 * s} ${6 * s}"/>`;
  const leaves = [-170, -140, -110, -70, -40, -10, 20].map((a, i) => {
    const L = (62 + (i % 3) * 10) * s, d = (i % 2 ? 26 : 34) * s;
    return `<path transform="translate(${cx} ${cy}) rotate(${a})" d="M0 0 Q${L * .45} ${-d} ${L} ${d * .55} Q${L * .5} ${-d * .2} 0 0 Z" fill="#1a0530"/>
      <path transform="translate(${cx} ${cy}) rotate(${a})" d="M2 0 Q${L * .45} ${-d * .7} ${L * .96} ${d * .5}" stroke="#ff2e88" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`;
  }).join("");
  const nuts = `<circle cx="${cx - 4 * s}" cy="${cy + 6 * s}" r="${5 * s}" fill="#2a0a44"/><circle cx="${cx + 5 * s}" cy="${cy + 7 * s}" r="${5 * s}" fill="#24083c"/>`;
  return `<g${blur ? ` filter="url(#dof${blur})"` : ""}>${trunk}${leaves}${nuts}</g>`;
}
function cup(cx, ty, w) {
  const h = w * 1.12, b = w * .36;
  return `<g>
    <path d="M${cx - w / 2} ${ty} L${cx + w / 2} ${ty} L${cx + b} ${ty + h} L${cx - b} ${ty + h} Z" fill="url(#cupRed)"/>
    <path d="M${cx - w / 2} ${ty} L${cx + w / 2} ${ty} L${cx + w * .47} ${ty + h * .14} L${cx - w * .47} ${ty + h * .14} Z" fill="#fff" opacity=".92"/>
    <path d="M${cx - w * .44} ${ty + h * .55} L${cx + w * .44} ${ty + h * .55}" stroke="#7a0010" stroke-opacity=".5" stroke-width=".8"/>
    <path d="M${cx - w * .3} ${ty + h * .2} L${cx - w * .22} ${ty + h * .92}" stroke="#fff" stroke-opacity=".55" stroke-width="${w * .08}" stroke-linecap="round"/>
    <ellipse cx="${cx}" cy="${ty}" rx="${w / 2}" ry="${w * .17}" fill="#5c0014" stroke="#fff" stroke-width="1"/>
    <ellipse cx="${cx}" cy="${ty + w * .03}" rx="${w * .38}" ry="${w * .1}" fill="#f2b33d" opacity=".75"/>
  </g>`;
}
function sceneMiami() {
  const defs = `<defs>${COMMON_DEFS}
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#12041f"/><stop offset=".3" stop-color="#2b0a4f"/><stop offset=".55" stop-color="#8a1270"/>
      <stop offset=".68" stop-color="#ff4f7b"/><stop offset=".72" stop-color="#ff9a4d"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff27a"/><stop offset=".45" stop-color="#ffb347"/><stop offset="1" stop-color="#ff2e88"/></linearGradient>
    <radialGradient id="sunGlow"><stop offset="0" stop-color="#ff7a59" stop-opacity=".75"/><stop offset=".6" stop-color="#ff2e88" stop-opacity=".18"/><stop offset="1" stop-color="#ff2e88" stop-opacity="0"/></radialGradient>
    <mask id="sunStripes"><rect x="0" y="0" width="400" height="760" fill="#fff"/>
      ${[[444,3],[462,5],[480,7],[498,9],[516,12]].map(([y, h]) => `<rect x="0" y="${y}" width="400" height="${h}" fill="#000"/>`).join("")}
    </mask>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b1470"/><stop offset=".5" stop-color="#2a0a48"/><stop offset="1" stop-color="#12041f"/></linearGradient>
    <linearGradient id="tableTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e0838"/><stop offset="1" stop-color="#3d1470"/></linearGradient>
    <linearGradient id="tableLip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3cc4"/><stop offset="1" stop-color="#2b0d52"/></linearGradient>
    <linearGradient id="tableFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0632"/><stop offset="1" stop-color="#08020f"/></linearGradient>
    <linearGradient id="cupRed" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a0010"/><stop offset=".3" stop-color="#ff3b3b"/><stop offset=".55" stop-color="#e0142c"/><stop offset="1" stop-color="#6a000e"/></linearGradient>
    <radialGradient id="ball" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f3ece4"/><stop offset="1" stop-color="#c9b7a8"/></radialGradient>
    <radialGradient id="ballOrange" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ffd2a6"/><stop offset=".7" stop-color="#ff8a3d"/><stop offset="1" stop-color="#c2531a"/></radialGradient>
    <radialGradient id="tableGlow" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="#2ff3e0" stop-opacity=".35"/><stop offset="1" stop-color="#2ff3e0" stop-opacity="0"/></radialGradient>
  </defs>`;

  const stars = [[40,120],[352,96],[300,190],[90,230],[260,120],[150,170],[372,250],[24,300],[200,90]].map(([x, y], i) => star(x, y, i, 6)).join("");
  /* Skyline mit Fenstern */
  const buildings = [[0,470,34],[30,488,26],[52,440,30],[80,480,22],[100,456,26],[124,494,20],[262,492,22],[282,452,30],[310,478,24],[332,430,28],[358,470,22],[378,486,26]];
  const city = buildings.map(([x, top, w], i) => {
    let win = "";
    for (let yy = top + 8; yy < 520; yy += 9) for (let xx = x + 4; xx < x + w - 4; xx += 7)
      if ((xx * 7 + yy * 3 + i) % 5 === 0) win += `<rect x="${xx}" y="${yy}" width="3" height="4" fill="${(xx + yy) % 3 ? "#2ff3e0" : "#ff8ac2"}" opacity=".75"/>`;
    return `<rect x="${x}" y="${top}" width="${w}" height="${520 - top}" fill="#24083e"/>${win}`;
  }).join("") + `<path d="M340 430 L346 410 L352 430 Z M346 410 L346 392" stroke="#24083e" stroke-width="2" fill="#24083e"/><circle cx="346" cy="392" r="2.5" fill="#ff2e88" class="pulse"/>`;
  const reflection = [[530,120],[544,96],[558,76],[572,56],[586,40],[600,26]].map(([y, w], i) =>
    `<rect class="shimmer" style="animation-delay:${(i * .3).toFixed(1)}s" x="${200 - w / 2}" y="${y}" width="${w}" height="3" rx="1.5" fill="${i % 2 ? "#ff8a3d" : "#ff4f9a"}"/>`).join("");

  const back = defs + `
    <rect x="0" y="0" width="400" height="760" fill="url(#sky)"/>${stars}
    <circle cx="200" cy="470" r="230" fill="url(#sunGlow)"/>
    <g mask="url(#sunStripes)"><circle cx="200" cy="470" r="118" fill="url(#sun)"/></g>
    ${city}
    <rect x="0" y="520" width="400" height="240" fill="url(#sea)"/>
    <rect x="0" y="519" width="400" height="2" fill="#ffb3c9" opacity=".7"/>
    ${reflection}`;

  const mid = defs + palm(28, 640, 190, 36, 1.05) + palm(372, 650, 210, -44, 1.15) + palm(70, 600, 120, 26, .7);

  /* Beerpong-Tisch mit Becherpyramide und fliegendem Ball */
  let cups = "";
  [[4, 474, 27], [3, 490, 29.5], [2, 507, 32], [1, 526, 35]].forEach(([n, y, w]) => {
    for (let k = 0; k < n; k++) cups += cup(200 + (k - (n - 1) / 2) * w * 1.04, y, w);
  });
  const ballAnim = reduceMotion ? `<circle cx="262" cy="420" r="7" fill="url(#ball)"/>` : `
    <g opacity="0">
      <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.05;.62;.64;1" dur="3.6s" repeatCount="indefinite"/>
      <circle r="9" fill="url(#ball)">
        <animate attributeName="r" values="10;6;6" keyTimes="0;.63;1" dur="3.6s" repeatCount="indefinite"/>
      </circle>
      <animateMotion path="M326 596 Q270 300 200 522" keyPoints="0;1;1" keyTimes="0;.63;1" calcMode="linear" dur="3.6s" repeatCount="indefinite"/>
    </g>
    <g opacity="0">
      <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.63;.66;.8;1" dur="3.6s" repeatCount="indefinite"/>
      <circle cx="193" cy="520" r="2.2" fill="#ffd27a"/><circle cx="207" cy="518" r="2" fill="#ffd27a"/><circle cx="200" cy="514" r="2.4" fill="#fff"/>
      <path d="M186 516 l-7 -7 M214 516 l7 -7 M200 512 v-10" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
    </g>`;
  const main = defs + `
    <ellipse cx="200" cy="700" rx="230" ry="26" fill="#000" opacity=".6" filter="url(#shadow)"/>
    <path d="M112 470 L288 470 L404 640 L-4 640 Z" fill="url(#tableTop)"/>
    <path d="M112 470 L288 470 L404 640 L-4 640 Z" fill="url(#tableGlow)"/>
    <path d="M200 472 L200 638" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>
    <path d="M112 470 L-4 640 M288 470 L404 640" stroke="#2ff3e0" stroke-width="1.6" opacity=".9"/>
    <path d="M112 470 L-4 640 M288 470 L404 640" stroke="#2ff3e0" stroke-width="5" filter="url(#glow)" class="pulse"/>
    <path d="M112 470 L288 470" stroke="#ff8ac2" stroke-opacity=".6" stroke-width="1.2"/>
    <path d="M-4 640 L404 640 L404 652 L-4 652 Z" fill="url(#tableLip)"/>
    <path d="M-4 640 L404 640" stroke="#2ff3e0" stroke-width="2"/>
    <path d="M-4 640 L404 640" stroke="#2ff3e0" stroke-width="6" filter="url(#glow)" class="pulse"/>
    <rect x="0" y="652" width="400" height="108" fill="url(#tableFront)"/>
    <text x="200" y="612" text-anchor="middle" font-family="Dela Gothic One, Arial Black, sans-serif" font-size="26" fill="#ff2e88" opacity=".22" letter-spacing="6">EXMA</text>
    <ellipse cx="200" cy="530" rx="70" ry="14" fill="#000" opacity=".5" filter="url(#shadow)"/>
    ${cups}
    ${ballAnim}`;

  const front = defs + `
    <g transform="translate(52 470)" filter="url(#dof4)"><g>${floatAnim(6, 10)}<circle r="22" fill="url(#ball)"/></g></g>
    <g transform="translate(346 520)"><g>${floatAnim(5, 8)}<circle r="10" fill="url(#ballOrange)"/><circle cx="-3" cy="-4" r="3" fill="#fff" opacity=".7"/></g></g>
    <g transform="translate(84 452)"><g>${floatAnim(7, 6)}<circle r="6" fill="url(#ball)"/></g></g>
    <g transform="translate(352 690)" filter="url(#dof4)"><g>${floatAnim(6.5, 9)}<circle r="26" fill="url(#ballOrange)"/></g></g>
    ${palm(-30, 780, 120, 40, .9, 4)}
    <rect x="0" y="650" width="400" height="110" fill="url(#fade)"/>`;
  return [back, mid, main, front];
}

/* ---------- Szene 3: ExMa X-Mas (Birken, Weihnachtsmarkt, Lichterkette) – flacher Stil ---------- */
/* Holzbude: Bretter, Querbalken (X), Theke, Klappladen, Schneedach mit Eiszapfen, Mini-Lichter */
function xmHut(x, y, w, h, o) {
  const W2 = w / 2, rh = h * .42, R = "#3b2618", WD = "#6e4a2c", WL = "#82593a", PL = "#4f331f", SN = "#ead9b8", LI = "#ffc861";
  let t = `<g transform="translate(${x} ${y})"><rect x="${-W2}" y="${-h}" width="${w}" height="${h}" fill="${WD}"/>`;
  for (let yy = -h + 5; yy < 0; yy += 5) t += `<path d="M${-W2} ${yy} H${W2}" stroke="${PL}" stroke-width=".8"/>`;
  const fx = -W2 + 5, fy = -h + 6, fw = w - 10, fh = h * .42;
  t += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${LI}"/><rect x="${fx}" y="${fy + fh - 3}" width="${fw}" height="3" fill="#e8a43c"/>`;
  t += `<path d="M${fx - 3} ${fy} L${fx + fw + 3} ${fy} L${fx + fw + 1} ${fy - 5} L${fx - 1} ${fy - 5} Z" fill="${WL}" stroke="${R}" stroke-width=".8"/>`;
  t += `<rect x="${-W2 - 3}" y="${fy + fh}" width="${w + 6}" height="3.4" fill="${WL}" stroke="${R}" stroke-width=".8"/>`;
  const uy = fy + fh + 3.4, uh = -uy, half = (w - 4) / 2;
  t += `<rect x="${-W2 + 2}" y="${uy}" width="${w - 4}" height="${uh}" fill="${PL}"/>`;
  for (const x0 of [-W2 + 2, -W2 + 2 + half]) { const x1 = x0 + half;
    t += `<path d="M${x0 + 1} ${uy + 1} L${x1 - 1} -1 M${x1 - 1} ${uy + 1} L${x0 + 1} -1" stroke="${WL}" stroke-width="1.6"/><rect x="${x0}" y="${uy}" width="${half}" height="${uh}" fill="none" stroke="${R}" stroke-width="1"/>`; }
  t += `<rect x="${-W2 - 1}" y="${-h}" width="3" height="${h}" fill="${R}"/><rect x="${W2 - 2}" y="${-h}" width="3" height="${h}" fill="${R}"/>`;
  t += `<path d="M${-W2 - 8} ${-h + 1} L0 ${-h - rh} L${W2 + 8} ${-h + 1} Z" fill="${R}"/><path d="M${-W2 - 4} ${-h - 1} L0 ${-h - rh + 4} L${W2 + 4} ${-h - 1}" fill="none" stroke="${WD}"/>`;
  t += `<path d="M${-W2 * .45} ${-h - rh * .42} H${W2 * .45}" stroke="${WL}" stroke-width="1.6"/><path d="M0 ${-h - rh + 3} V${-h - rh * .42}" stroke="${WL}" stroke-width="1.4"/>`;
  t += `<path d="M${-W2 - 10} ${-h + 2} L0 ${-h - rh - 2} L${W2 + 10} ${-h + 2} L${W2 + 5} ${-h + 3} L0 ${-h - rh + 3} L${-W2 - 5} ${-h + 3} Z" fill="${SN}"/>`;
  for (const zx of o.zap) t += `<path d="M${zx - 1.4} ${-h + 2.4} L${zx} ${-h + 6.5} L${zx + 1.4} ${-h + 2.4} Z" fill="#f6efe2"/>`;
  for (let i = 0; i < o.n; i++) { const lx = -W2 - 2 + (w + 4) * (i + .5) / o.n; t += `<circle cx="${lx.toFixed(1)}" cy="${(-h + 4.2 + Math.sin(i * 1.7) * .6).toFixed(1)}" r="1.3" fill="${i % 3 === 1 ? "#e2554b" : "#ffd68a"}"/>`; }
  if (o.sign) t += `<rect x="-9" y="${-h - rh * .3}" width="18" height="6" rx="1" fill="${SN}"/><path d="M-6 ${-h - rh * .3 + 3} h12" stroke="${R}" stroke-dasharray="2 1.5"/>`;
  return t + `<path d="M${-W2 - 6} 1 C${-W2} -3 ${W2} -3 ${W2 + 6} 1 Z" fill="${SN}"/></g>`;
}
/* Birke: flacher Streifen mit dunklen Querstrichen */
function xmBirch(x, w, top, bottom, marks) {
  return `<rect x="${x}" y="${top}" width="${w}" height="${bottom - top}" fill="#efe6d6"/>` +
    marks.map(([dy, mw, dx]) => `<path d="M${x + (dx || 0)} ${dy} q${mw / 2} -3 ${mw} 0 v2.6 h${-mw} z" fill="#1a1a17"/>`).join("");
}
const xmFlame = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-22" r="24" fill="url(#xmHalo)"/><rect x="-6" y="-18" width="12" height="20" rx="2" fill="#ead9b8"/><path class="xm-flame" d="M0 -31 C4 -26 3 -22 0 -19 C-3 -22 -4 -26 0 -31Z" fill="#ffc861"/></g>`;
function sceneXmas() {
  const defs = `<defs>${COMMON_DEFS}
    <radialGradient id="xmHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd68a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd68a" stop-opacity="0"/></radialGradient>
    <radialGradient id="xmHaloR" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e2554b" stop-opacity=".5"/><stop offset="1" stop-color="#e2554b" stop-opacity="0"/></radialGradient>
    <filter id="xmGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .85  0 0 0 .07 0"/></filter>
    <linearGradient id="xmFoot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18231c" stop-opacity="0"/><stop offset=".5" stop-color="#18231c" stop-opacity=".9"/><stop offset="1" stop-color="#18231c"/></linearGradient>
  </defs>`;
  const spark4 = (x, y, s, op = 1) => `<path d="M${x} ${y - s} l${s * .28} ${s * .72} ${s * .72} ${s * .28} ${-s * .72} ${s * .28} ${-s * .28} ${s * .72} ${-s * .28} ${-s * .72} ${-s * .72} ${-s * .28} ${s * .72} ${-s * .28}z" fill="#ead9b8" opacity="${op}"/>`;
  const back = defs + `
    <rect width="400" height="760" fill="#18231c"/>
    <circle cx="320" cy="500" r="190" fill="#1d2b22"/>
    ${spark4(300, 120, 8)}${spark4(262, 236, 6, .7)}${spark4(70, 330, 5, .6)}
    ${[[232, 70, 1.4], [340, 196, 1.2], [214, 160, 1], [120, 260, 1.2], [360, 330, 1.1], [180, 380, 1.3], [40, 160, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ead9b8" opacity=".75"/>`).join("")}
    <path d="M0 520 C80 490 150 505 210 492 C280 478 340 488 400 474 V760 H0 Z" fill="#2c3b2f"/>`;
  /* Buden hinter dem Salbei-Hügel, kleine mittlere Bude für Tiefe */
  const mid = defs + `<g transform="translate(0 -40)">
    <path d="M0 590 C90 572 170 584 250 572 C320 564 370 570 400 564 V760 H0 Z" fill="#5f7556"/>
    <g opacity=".92">${xmHut(206, 586, 48, 31, { zap: [-13, 6, 15], n: 5 })}</g>
    ${xmHut(112, 604, 66, 42, { zap: [-20, -4, 11, 24], n: 7, sign: true })}
    ${xmHut(296, 598, 62, 40, { zap: [-18, 3, 20], n: 6, sign: true })}</g>`;
  /* Lichterkette von Birke zu Birke */
  const k0 = [16, 478], k1 = [104, 530], k2 = [196, 534], k3 = [254, 518], k4 = [336, 492], k5 = [372, 498];
  const chainD = `M${k0} C${k1} ${k2} ${k3} S${k4} ${k5}`;
  const bulbs = [[34, 492], [66, 512], [98, 525], [132, 532], [166, 535], [200, 530], [234, 522], [268, 512], [300, 500], [334, 493], [360, 495]].map(([x, y], i) => {
    const red = i % 3 === 1, dim = i === 8;
    return `<path d="M${x} ${y} v5" stroke="#0e140f" stroke-width="1.4"/>${dim ? "" : `<circle class="xm-glow" style="animation-delay:${(-i * .7).toFixed(1)}s" cx="${x}" cy="${y + 9}" r="11" fill="url(#${red ? "xmHaloR" : "xmHalo"})"/>`}<ellipse cx="${x}" cy="${y + 9}" rx="3.6" ry="4.6" fill="${dim ? "#6d6450" : red ? "#e2554b" : "#ffd68a"}"/>`;
  }).join("");
  const main = defs + `
    <path d="M0 588 C70 576 140 582 220 572 C300 564 350 572 400 566 V760 H0 Z" fill="#ead9b8"/>
    <path d="M130 596 C190 588 260 590 330 580" fill="none" stroke="#f6efe2" stroke-width="3.4" stroke-linecap="round"/>
    ${xmBirch(-8, 22, 0, 760, [[60, 12], [170, 10, 6], [270, 12], [380, 10, 4], [470, 12], [560, 10, 4], [690, 12]])}
    <g transform="translate(0 -25)"><path d="M37 800 L38.6 560 C39 530 40.6 512 42 498 C43.4 512 45 530 45.4 560 L47 760 Z" fill="#efe6d6"/>
    <path d="M38 590 h6 v2 h-6z M41 650 h6 v2 h-6z M38 710 h6 v2.4 h-6z" fill="#1a1a17"/>
    <g fill="none" stroke="#efe6d6" stroke-linecap="round">
      <path d="M42 500 C41 492 43 486 41 478" stroke-width="1.3"/><path d="M42.6 514 C51 504 55 496 60 486" stroke-width="1.7"/><path d="M55 496 C60 492 64 491 68 491" stroke-width="1.1"/>
      <path d="M41.5 524 C33 516 29 508 26 498" stroke-width="1.7"/><path d="M30 510 C25 508 21 504 19 500" stroke-width="1.1"/>
      <path d="M43 550 C54 542 60 534 64 524" stroke-width="2"/><path d="M14 562 C26 556 32 550 37 542" stroke-width="2.2"/>
    </g></g>
    ${xmBirch(332, 10, 0, 760, [[40, 6], [120, 7, 2], [190, 6], [262, 7, 1], [330, 6], [420, 7, 2], [520, 6], [640, 7]])}
    ${xmBirch(370, 30, 0, 760, [[66, 16, 8], [170, 13, 14], [270, 16, 6], [372, 16, 12], [470, 13, 8], [580, 16, 10], [700, 14, 6]])}
    <path d="M370 250 C354 240 346 228 340 214" fill="none" stroke="#efe6d6" stroke-width="2.6" stroke-linecap="round"/>
    <g transform="translate(0 -25)"><path d="${chainD}" fill="none" stroke="#0e140f" stroke-width="1.8"/>${bulbs}</g>
    ${xmFlame(74, 600, .9)}${xmFlame(96, 605, .66)}
    <g transform="translate(210 604) rotate(-6) scale(.62)">
      <path class="xm-steam" d="M-6 -36 C-12 -46 2 -50 -4 -62" fill="none" stroke="#ead9b8" stroke-width="3" stroke-linecap="round"/>
      <path class="xm-steam s2" d="M8 -36 C2 -46 16 -50 10 -64" fill="none" stroke="#ead9b8" stroke-width="3" stroke-linecap="round"/>
      <path d="M-26 -30 H26 V6 C26 18 16 24 0 24 C-16 24 -26 18 -26 6 Z" fill="#c4362f"/>
      <path d="M26 -20 C42 -20 42 6 26 6" fill="none" stroke="#c4362f" stroke-width="7"/>
      <rect x="-26" y="-30" width="52" height="7" fill="#8e2420"/>
      <text x="0" y="0" text-anchor="middle" font-family="Gloock, Georgia, serif" font-size="13" fill="#ead9b8">EXMA</text>
      <path d="M-16 8 h32" stroke="#ead9b8" stroke-width="2" stroke-dasharray="3 4"/>
    </g>
    <rect width="400" height="760" filter="url(#xmGrain)"/>`;
  const flakes = [[60, 140, 2], [150, 220, 1.6], [250, 120, 1.8], [330, 260, 1.5], [110, 400, 1.8], [220, 340, 1.4], [300, 420, 1.7], [180, 470, 1.3]]
    .map(([x, y, r], i) => `<circle class="xm-snow" style="animation-delay:${(-i * 1.3).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="#ead9b8" opacity=".8"/>`).join("");
  const front = defs + `${flakes}<rect x="0" y="660" width="400" height="100" fill="url(#xmFoot)"/>`;
  return [back, mid, main, front];
}


/* ---------- Szene: Neujahr (Mitternachtsblau, Feuerwerk über den Dächern, Konfetti) ---------- */
function sceneNeujahr() {
  const defs = `<defs>${COMMON_DEFS}
    <linearGradient id="njSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b1f"/><stop offset=".6" stop-color="#121a44"/><stop offset="1" stop-color="#1d2559"/></linearGradient>
    <radialGradient id="njGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient>
    <radialGradient id="njGlowR" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff8fb8" stop-opacity=".42"/><stop offset="1" stop-color="#ff8fb8" stop-opacity="0"/></radialGradient>
    <radialGradient id="njGlowT" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8fe8ff" stop-opacity=".38"/><stop offset="1" stop-color="#8fe8ff" stop-opacity="0"/></radialGradient>
    <linearGradient id="njFoot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1030" stop-opacity="0"/><stop offset=".55" stop-color="#0b1030" stop-opacity=".9"/><stop offset="1" stop-color="#0b1030"/></linearGradient>
  </defs>`;
  /* Feuerwerk: Strahlen mit Punkt am Ende, innen ein zweiter Kranz */
  const burst = (cx, cy, r, col, glow, n = 18) => {
    let s = `<circle cx="${cx}" cy="${cy}" r="${r * 1.25}" fill="url(#${glow})"/>`;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (i % 2) * .08, c = Math.cos(a), si = Math.sin(a), rr = r * (i % 3 ? 1 : .86);
      s += `<path d="M${(cx + c * r * .28).toFixed(1)} ${(cy + si * r * .28).toFixed(1)} L${(cx + c * rr * .9).toFixed(1)} ${(cy + si * rr * .9).toFixed(1)}" stroke="${col}" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>`;
      s += `<circle cx="${(cx + c * rr).toFixed(1)}" cy="${(cy + si * rr).toFixed(1)}" r="${i % 3 ? 1.8 : 2.4}" fill="${col}"/>`;
    }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + .3; s += `<circle cx="${(cx + Math.cos(a) * r * .5).toFixed(1)}" cy="${(cy + Math.sin(a) * r * .5).toFixed(1)}" r="1.3" fill="#fff6dc" opacity=".9"/>`; }
    return s;
  };
  const stars = [[30, 60], [92, 140], [150, 40], [210, 230], [262, 90], [330, 40], [372, 170], [60, 300], [180, 330], [300, 300], [384, 380], [120, 420], [240, 400]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.5}" fill="#fff6dc" opacity="${i % 2 ? .55 : .85}"/>`).join("");
  const back = defs + `
    <rect width="400" height="760" fill="url(#njSky)"/>${stars}
    ${burst(292, 150, 74, "#f2c46b", "njGlow", 22)}${burst(96, 238, 56, "#ff8fb8", "njGlowR", 18)}${burst(232, 330, 40, "#8fe8ff", "njGlowT", 14)}
    <path d="M292 150 C290 260 296 380 300 470" stroke="#f2c46b" stroke-width="1.2" stroke-dasharray="2 6" opacity=".35"/>
    <path d="M0 540 C90 520 170 530 240 516 C310 504 360 512 400 500 V760 H0 Z" fill="#141b47"/>`;
  /* Dächer der Stadt mit Kirchturm und warmen Fenstern */
  const win = (x, y, w = 7, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="#f6cf7a" opacity=".9"/>`;
  const mid = defs + `<g fill="#0f1538">
    <path d="M0 600 L0 560 L30 540 L60 560 L60 600 Z"/><path d="M52 600 L52 548 L92 522 L132 548 L132 600 Z"/>
    <path d="M150 600 L150 470 L168 430 L186 470 L186 600 Z"/><rect x="160" y="402" width="16" height="34"/><path d="M168 368 L178 402 L158 402 Z"/>
    <path d="M196 600 L196 552 L240 530 L284 552 L284 600 Z"/><path d="M292 600 L292 540 L324 516 L356 540 L356 600 Z"/><path d="M350 600 L350 556 L400 538 V600 Z"/></g>
    ${win(20, 568)}${win(40, 572)}${win(78, 556)}${win(104, 560)}${win(164, 482, 8, 12)}${win(214, 566)}${win(262, 562)}${win(308, 552)}${win(332, 562)}${win(372, 566)}
    <circle cx="168" cy="420" r="7" fill="none" stroke="#f2c46b" stroke-width="1.4"/><path d="M168 420 V415 M168 420 L171.5 420" stroke="#f2c46b" stroke-width="1.2" stroke-linecap="round"/>
    <rect y="598" width="400" height="162" fill="#0b1030"/>`;
  /* Konfetti und Luftschlangen im Vordergrund */
  const kon = [[40, 640, "#f2c46b", 20], [86, 676, "#ff8fb8", -30], [140, 650, "#8fe8ff", 50], [196, 690, "#f6f1e6", 10], [252, 646, "#f2c46b", -40], [306, 684, "#ff8fb8", 70], [352, 652, "#8fe8ff", -10], [370, 712, "#f2c46b", 35], [24, 712, "#f6f1e6", -60], [112, 724, "#f2c46b", 15], [222, 730, "#8fe8ff", -25], [288, 728, "#f6f1e6", 45]]
    .map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="9" height="4.5" rx="1" fill="${c}" transform="rotate(${r} ${x + 4.5} ${y + 2})"/>`).join("");
  const main = defs + `${kon}
    <path d="M-10 620 C40 600 60 650 110 630 S170 600 210 628" fill="none" stroke="#f2c46b" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
    <path d="M220 700 C260 680 290 720 330 700 S380 676 410 694" fill="none" stroke="#ff8fb8" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>`;
  const front = defs + `<rect y="560" width="400" height="200" fill="url(#njFoot)" opacity=".55"/>`;
  return [back, mid, main, front];
}

/* ---------- Szene: Volltanken (Tankstelle bei Nacht, Preis-Pylon, −10/−20/−50 %) ---------- */
const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function segDigit(d, x, y, w, h, on, off) {
  const t = w * .2, g = t * .25, hh = h / 2, sk = w * .08;
  const P = {
    a: [[g + t / 2, 0], [w - g - t / 2, 0], [w - g - t, t], [g + t, t]],
    d: [[g + t, h - t], [w - g - t, h - t], [w - g - t / 2, h], [g + t / 2, h]],
    g: [[g + t, hh - t / 2], [w - g - t, hh - t / 2], [w - g - t / 2, hh], [w - g - t, hh + t / 2], [g + t, hh + t / 2], [g + t / 2, hh]],
    f: [[0, g + t / 2], [t, g + t], [t, hh - g - t / 2], [t / 2, hh - g], [0, hh - g - t / 2]],
    e: [[0, hh + g + t / 2], [t / 2, hh + g], [t, hh + g + t / 2], [t, h - g - t], [0, h - g - t / 2]],
    b: [[w, g + t / 2], [w, hh - g - t / 2], [w - t / 2, hh - g], [w - t, hh - g - t / 2], [w - t, g + t]],
    c: [[w, hh + g + t / 2], [w, h - g - t / 2], [w - t, h - g - t], [w - t, hh + g + t / 2], [w - t / 2, hh + g]]
  };
  return Object.entries(P).map(([k, pts]) => `<polygon points="${pts.map(([px, py]) => `${(x + px - (py / h) * sk + sk).toFixed(1)},${(y + py).toFixed(1)}`).join(" ")}" fill="${SEG[d].includes(k) ? on : off}"/>`).join("");
}
function tkSeg(str, x, y, h, on, off) { let o = "", cx = x; const w = h * .52; for (const ch of str) { if (ch === ",") { o += `<rect x="${cx - w * .05}" y="${y + h - h * .12}" width="${h * .12}" height="${h * .12}" fill="${on}"/>`; cx += w * .22; continue; } o += segDigit(+ch, cx, y, w, h, on, off); cx += w * 1.18; } return o; }
function sceneTanke() {
  const A = "#FFD21F", OFF = "rgba(255,210,31,.07)";
  const defs = `<defs>${COMMON_DEFS}
    <linearGradient id="aSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A1A1C"/><stop offset=".55" stop-color="#151517"/><stop offset="1" stop-color="#0A0A0B"/></linearGradient>
    <linearGradient id="aFas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F6F8"/><stop offset="1" stop-color="#B9C0C9"/></linearGradient>
    <linearGradient id="aUnder" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3D6"/><stop offset="1" stop-color="#D9CBA8"/></linearGradient>
    <linearGradient id="aCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1CC" stop-opacity=".42"/><stop offset="1" stop-color="#FFF1CC" stop-opacity="0"/></linearGradient>
    <linearGradient id="aPole" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#15181D"/><stop offset=".45" stop-color="#4D545E"/><stop offset=".6" stop-color="#626A75"/><stop offset="1" stop-color="#121418"/></linearGradient>
    <linearGradient id="aFrame" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2E333A"/><stop offset=".5" stop-color="#7D848E"/><stop offset=".56" stop-color="#B3BAC3"/><stop offset="1" stop-color="#262A30"/></linearGradient>
    <linearGradient id="aPump" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2A2F37"/><stop offset=".5" stop-color="#454C57"/><stop offset="1" stop-color="#22262C"/></linearGradient>
    <radialGradient id="aGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFD21F" stop-opacity=".32"/><stop offset="1" stop-color="#FFD21F" stop-opacity="0"/></radialGradient>
    <pattern id="dHaz" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" fill="#FFD21F"/><rect x="8" width="8" height="16" fill="#141414"/></pattern>
    <filter id="aBlurV" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2 9"/></filter>
    <filter id="aGlowF" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="aAsph" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .58  0 0 0 0 .65  0 0 0 .28 0"/></filter>
    <filter id="aGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="12"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .4"/></feComponentTransfer></filter>
    <filter id="aDrop" x="-30%" y="-20%" width="160%" height="140%"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#000" flood-opacity=".6"/></filter>
  </defs>`;
  const rain = (n, seed, len, op, w) => Array.from({ length: n }, (_, i) => { const x = (i * 83 + seed * 29) % 430 - 15, y = 150 + (i * 137 + seed * 41) % 600; return `<line x1="${x}" y1="${y}" x2="${x - len * .22}" y2="${y + len}" stroke="#C9D6E8" stroke-opacity="${op}" stroke-width="${w}"/>`; }).join("");
  const lamps = [16, 66, 116, 166, 216];
  const canopy = `
    ${lamps.map((x) => `<polygon points="${x},512 ${x + 26},512 ${x + 52},612 ${x - 26},612" fill="url(#aCone)"/>`).join("")}
    <rect x="-10" y="470" width="266" height="34" fill="url(#aFas)"/>
    <rect x="-10" y="494" width="266" height="10" fill="url(#dHaz)"/>
    <text x="22" y="492" font-family="Bricolage Grotesque, Arial Black, sans-serif" font-weight="700" font-size="20" letter-spacing="-.5" fill="#12151A">ExMa</text>
    <text x="84" y="490" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="7" letter-spacing="1.6" fill="#59616B">TANKSTELLE · BAR</text>
    <rect x="-10" y="504" width="266" height="8" fill="url(#aUnder)"/>
    ${lamps.map((x) => `<rect x="${x}" y="506" width="26" height="4" rx="1" fill="#fff"/>`).join("")}
    <rect x="30" y="512" width="7" height="100" fill="#1E2228"/><rect x="214" y="512" width="7" height="100" fill="#1E2228"/>
    ${[78, 150].map((x) => `<g transform="translate(${x} 540)"><rect x="0" y="0" width="34" height="68" rx="4" fill="url(#aPump)"/><rect x="5" y="7" width="24" height="15" rx="2" fill="#0E1014"/>
      <rect x="8" y="11" width="18" height="7" fill="${A}" opacity=".85"/><rect x="5" y="28" width="24" height="3" fill="#FFD21F"/><path d="M34 24 q14 6 8 30" fill="none" stroke="#14161A" stroke-width="3"/><rect x="-3" y="66" width="40" height="4" fill="#3A3F47"/></g>`).join("")}`;
  const back = defs + `
    <rect width="400" height="760" fill="url(#aSky)"/>
    <ellipse cx="320" cy="430" rx="160" ry="200" fill="url(#aGlow)" opacity=".55"/>
    <g filter="url(#dof2)" opacity=".9">${canopy}</g>
    <rect x="0" y="608" width="400" height="152" fill="#0C0F14"/><rect x="0" y="608" width="400" height="152" filter="url(#aAsph)"/>
    <g filter="url(#aBlurV)" opacity=".55">${lamps.map((x) => `<rect x="${x + 4}" y="614" width="18" height="80" fill="#FFF3D6" opacity=".4"/>`).join("")}<rect x="-10" y="612" width="266" height="5" fill="#FFD21F" opacity=".5"/></g>
    ${rain(46, 1, 16, .14, .8)}
    <rect width="400" height="760" filter="url(#aGrain)" style="mix-blend-mode:overlay" opacity=".7"/>`;
  const rows = [["BIER", "1,00", "2,00"], ["MISCHE", "2,00", "4,00"], ["SHOTS", "0,50", "1,00"]];
  const sign = (refl) => `
    <rect x="0" y="0" width="140" height="262" rx="7" fill="url(#aFrame)"/>
    <rect x="5" y="5" width="130" height="252" rx="4" fill="#0D0F13"/>
    <rect x="9" y="9" width="122" height="44" rx="3" fill="#FFD21F"/><rect x="9" y="45" width="122" height="8" fill="url(#dHaz)"/>
    <text x="16" y="36" font-family="Bricolage Grotesque, Arial Black, sans-serif" font-weight="700" font-size="22" letter-spacing="-.5" fill="#12151A">ExMa</text>
    <text x="78" y="33" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="6.2" letter-spacing="1" fill="#59616B">TANKSTELLE</text>
    ${rows.map(([n, p, o], i) => `<g transform="translate(9 ${60 + i * 64})">
      <rect width="122" height="58" rx="3" fill="#14171C"/>
      <text x="6" y="12" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="7.5" letter-spacing="1.2" fill="#E9ECEF">${n}</text>
      <text x="116" y="12" text-anchor="end" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="7" fill="#8E97A3" text-decoration="line-through">${o}</text>
      <path d="M8 34 l6 9 l6 -9 z" fill="#FF4A4A"/>
      <g${refl ? "" : ' filter="url(#aGlowF)"'}>${tkSeg(p, 30, 18, 32, A, OFF)}</g></g>`).join("")}`;
  const main = defs + `<g class="tk-pylon">
    <g transform="translate(254 222)" filter="url(#aDrop)">
      <rect x="57" y="262" width="26" height="124" fill="url(#aPole)"/><rect x="55" y="338" width="30" height="46" fill="url(#dHaz)"/><rect x="44" y="382" width="52" height="8" rx="2" fill="#3A3F47"/>
      ${sign(false)}


    </g>
    <g transform="translate(254 1002) scale(1 -1)" opacity=".26" filter="url(#aBlurV)">${sign(true)}</g>
  </g>`;
  const pct = (txt, x, y, fs, blur, op, col) => `<text x="${x}" y="${y}" font-family="Big Shoulders, Arial Narrow, sans-serif" font-weight="700" font-size="${fs}" letter-spacing="-1" fill="${col}" opacity="${op}"${blur ? ` filter="url(#pb${blur})"` : ""}>${txt}</text>`;
  const pdefs = `<defs><linearGradient id="pDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A0A0B" stop-opacity="0"/><stop offset=".45" stop-color="#0A0A0B" stop-opacity=".6"/><stop offset="1" stop-color="#0A0A0B" stop-opacity=".75"/></linearGradient><filter id="pb6" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="6"/></filter><filter id="pb3" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="3"/></filter><filter id="pb4" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="2.8"/></filter><filter id="pb2.5" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="1.6"/></filter><filter id="pb1" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation=".8"/></filter></defs>`;
  const sale = pdefs + `<g class="tk-pct">
      <rect x="0" y="480" width="300" height="130" fill="url(#pDark)"/>
      ${pct("−10%", 12, 538, 32, 4, .8, "#F4F2EC")}
      ${pct("−20%", 56, 562, 42, 2.5, .78, "#F4F2EC")}
      ${pct("−50%", 124, 590, 56, 1, .97, "#FF3B3B")}
    </g>`;
  const mid = defs + sale + `<ellipse cx="324" cy="612" rx="74" ry="8" fill="#000" opacity=".5" filter="url(#dof4)"/>`;
  const front = defs + rain(18, 5, 30, .2, 1.2) + `<rect x="0" y="600" width="400" height="160" fill="url(#fade)"/>`;
  return [back, mid, main, front];
}


const SCENES = { eis: sceneIce, miami: sceneMiami, xmas: sceneXmas, tanke: sceneTanke, neujahr: sceneNeujahr };
/* Bildausschnitte je Motto: Vorschau-Karte (next) und Polaroid (fw); ohne Eintrag gilt der Standard */
const SCENE_VB = { xmas: { next: "0 420 400 190", fw: "0 270 400 420", tr: "0 370 400 250" },
                   tanke: { next: "0 416 250 100" } };   /* Vorschau-Streifen: nur das Tankstellendach, ohne Preise */
const DEPTHS = [6, 10, 0, -22];

/* ================= Drink-Bilder ================= */
let drinkUid = 0;
const DRINKS = {
  beach:  { stops: [["0", "#ffd166", .9], [".35", "#ff9f2e", .92], [".7", "#ff5a36", .94], ["1", "#c3102f", .96]], top: 60, bubbles: 0, glow: "#ff7a3d", garnish: "beach", straw: "#ff2e88" },
  diesel:  { glow: "#d98a2b", custom: true },  /* Diesel: Bier mit Cola, dahinter Cola- und Bierflasche */
  skinny:  { glow: "#b6e24a", custom: true },  /* Skinny Bitch: Longdrinkglas mit Eis und Limette */
  limoncello: { glow: "#ffd23f", custom: true },  /* Limoncello Spritz: Weinglas, Zitrone, Minze */
  turbine: { glow: "#ff9a3d", custom: true },  /* Turbine: Krümmeltee mit Goldkrone, Windrad schwimmt im Glas */
  vorsatz: { glow: "#f2c46b", custom: true }   /* Vorsatzbrecher: Wodka-Mate mit Limette, goldener Halm */
};
/* Volltanken-Specials: Whiskey Sour (Bier mit Cola, dahinter Cola- und Bierflasche) und Skinny Bitch */
function whiskeySourArt() {
  const p = "dk" + (++drinkUid) + "_";
  return `<svg viewBox="0 0 160 200" aria-hidden="true">
    <defs>
      <linearGradient id="${p}liq" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e9b65c"/>
        <stop offset=".45" stop-color="#bd7628"/>
        <stop offset="1" stop-color="#754019"/>
      </linearGradient>
      <linearGradient id="${p}glass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".28"/>
        <stop offset=".3" stop-color="#fff" stop-opacity=".03"/>
        <stop offset=".8" stop-color="#fff" stop-opacity=".02"/>
        <stop offset="1" stop-color="#fff" stop-opacity=".22"/>
      </linearGradient>
      <radialGradient id="${p}cherry">
        <stop offset="0" stop-color="#ef7770"/>
        <stop offset=".7" stop-color="#a91f32"/>
        <stop offset="1" stop-color="#641322"/>
      </radialGradient>
      <clipPath id="${p}inside">
        <path d="M43 66 H117 L111 174 Q110 182 102 182 H58 Q50 182 49 174 Z"/>
      </clipPath>
    </defs>

    <ellipse cx="80" cy="188" rx="43" ry="6" fill="#000" opacity=".35"/>

    <!-- Whiskey im Glas -->
    <g clip-path="url(#${p}inside)">
      <rect x="43" y="75" width="74" height="110" fill="url(#${p}liq)"/>
      <ellipse cx="80" cy="75" rx="37" ry="3" fill="#f7d58b" opacity=".7"/>

      <!-- Eiswürfel -->
      <g transform="translate(66 108) rotate(-13)">
        <rect x="-11" y="-10" width="22" height="22" rx="4"
          fill="#fff" fill-opacity=".28" stroke="#fff" stroke-opacity=".8"/>
        <path d="M-6 -5 L-6 5" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>
      </g>
      <g transform="translate(94 128) rotate(15)">
        <rect x="-10" y="-10" width="20" height="20" rx="4"
          fill="#fff" fill-opacity=".25" stroke="#fff" stroke-opacity=".8"/>
        <path d="M-5 -5 L-5 5" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>
      </g>
      <g transform="translate(69 153) rotate(8)">
        <rect x="-9" y="-9" width="18" height="18" rx="4"
          fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".7"/>
      </g>

      <!-- Kleine Luftbläschen -->
      ${Array.from({ length: 10 }, (_, i) =>
        `<circle class="bub"
          style="animation-delay:${(-(i * .4)).toFixed(2)}s;animation-duration:${(2.4 + (i % 4) * .4).toFixed(1)}s"
          cx="${57 + (i * 19) % 46}"
          cy="${165 - (i * 13) % 65}"
          r="${.8 + (i % 3) * .4}"
          fill="none" stroke="#ffe2b0" stroke-opacity=".8" stroke-width=".8"/>`
      ).join("")}
    </g>

    <!-- Glaswand und Lichtreflexe -->
    <path d="M40 64 H120 L113 176 Q112 187 101 187 H59 Q48 187 47 176 Z"
      fill="url(#${p}glass)" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/>
    <path d="M51 76 L55 170" stroke="#fff" stroke-opacity=".55"
      stroke-width="3" stroke-linecap="round"/>
    <path d="M109 82 L105 160" stroke="#fff" stroke-opacity=".2"
      stroke-width="2" stroke-linecap="round"/>

    <!-- Schaumkrone -->
    <path d="M43 72
      C39 62 49 56 57 61
      C61 49 75 51 80 58
      C88 49 101 54 103 62
      C114 55 122 65 117 74
      Z" fill="#f7ead0"/>
    <path d="M51 66 Q60 59 69 65 M83 61 Q94 56 102 65"
      fill="none" stroke="#fff" stroke-width="2.5"
      stroke-linecap="round" opacity=".8"/>

    <!-- Orangenscheibe -->
    <g transform="translate(112 43) rotate(-18)">
      <circle r="19" fill="#d87922"/>
      <circle r="15.5" fill="#ffb84d"/>
      ${Array.from({ length: 8 }, (_, i) =>
        `<line x1="0" y1="0"
          x2="${(13 * Math.cos(i * Math.PI / 4)).toFixed(1)}"
          y2="${(13 * Math.sin(i * Math.PI / 4)).toFixed(1)}"
          stroke="#fff0c9" stroke-width="1.7"/>`
      ).join("")}
      <circle r="2.5" fill="#fff0c9"/>
    </g>

    <!-- Cocktailkirsche -->
    <path d="M54 45 Q67 17 87 29" fill="none"
      stroke="#4d7935" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="53" cy="46" r="8" fill="url(#${p}cherry)"/>
    <circle cx="50.5" cy="43.5" r="2.2" fill="#fff" opacity=".8"/>
  </svg>`;
}
function skinnyArt() {
  const p = "dk" + (++drinkUid) + "_";
  const ice = [[70, 92, 22, -10], [92, 102, 24, 12], [74, 122, 21, 16], [94, 136, 19, -8]].map(([x, y, s, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="4" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-opacity=".8"/><path d="M${-s / 2 + 3} ${-s / 2 + 5} V${s / 2 - 5}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>`).join("");
  let bub = ""; for (let i = 0; i < 16; i++) bub += `<circle class="bub" style="animation-delay:${(-(i * .37)).toFixed(2)}s;animation-duration:${(2.2 + (i % 4) * .5).toFixed(1)}s" cx="${58 + (i * 23) % 46}" cy="${166 - (i * 11) % 40}" r="${.8 + (i % 3) * .5}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width=".8"/>`;
  return `<svg viewBox="0 0 160 200" aria-hidden="true"><defs>
    <linearGradient id="${p}liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eafbe8" stop-opacity=".45"/><stop offset="1" stop-color="#c9f0cf" stop-opacity=".6"/></linearGradient>
    <radialGradient id="${p}lime" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e9ff9a"/><stop offset=".75" stop-color="#b6e24a"/><stop offset="1" stop-color="#6aa31c"/></radialGradient></defs>
    <ellipse cx="80" cy="186" rx="40" ry="6" fill="#000" opacity=".3"/>
    <path d="M118 6 L84 172" stroke="#1b1b1b" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M52 72 H108 L104 180 Q104 184 99 184 H61 Q56 184 56 180 Z" fill="url(#${p}liq)"/>
    ${ice}${bub}
    <g transform="translate(68 160) rotate(-20)"><path d="M-16 0 A16 16 0 0 1 16 0 Z" fill="#7cb82a"/><path d="M-13 0 A13 13 0 0 1 13 0 Z" fill="#d8f57a"/></g>
    <path d="M50 40 H110 L104 180 Q104 186 98 186 H62 Q56 186 56 180 Z" fill="#fff" fill-opacity=".06" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
    <path d="M60 52 L64 174" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(108 44)"><circle r="20" fill="#5f9a18"/><circle r="17" fill="url(#${p}lime)"/>
      ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="0" x2="${(15 * Math.cos(i * Math.PI / 4)).toFixed(1)}" y2="${(15 * Math.sin(i * Math.PI / 4)).toFixed(1)}" stroke="#f6ffd6" stroke-width="1.6"/>`).join("")}<circle r="3" fill="#f6ffd6"/>
      <rect x="-22" y="-2" width="12" height="4" fill="#0e0e0f" transform="rotate(20)"/></g>
  </svg>`;
}
/* Limoncello Spritz: Weinglas, Zitronenscheibe, Minze, Eis */
function limoncelloArt() {
  const p = "dk" + (++drinkUid) + "_";
  const bowl = "M44 40 C42 92 56 124 80 128 C104 124 118 92 116 40 Z";
  let bubbles = "";
  for (let i = 0; i < 12; i++) bubbles += `<circle class="bub" style="animation-delay:${(-(i * .41)).toFixed(2)}s;animation-duration:${(2.2 + (i % 4) * .5).toFixed(1)}s" cx="${54 + (i * 23) % 52}" cy="${112 + (i * 7) % 12}" r="${.8 + (i % 3) * .4}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".7"/>`;
  const leaf = (x, y, r, s = 1) => `<path d="M0 0 C6 -8 16 -8 22 0 C16 8 6 8 0 0 Z" fill="#4f9a45" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/><path d="M2 0 H20" stroke="#8fd07a" stroke-width=".9" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;
  return `<svg viewBox="0 0 160 200" aria-hidden="true">
    <defs>
      <linearGradient id="${p}liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8" stop-opacity=".9"/><stop offset=".55" stop-color="#ffe066" stop-opacity=".92"/><stop offset="1" stop-color="#f6c21a" stop-opacity=".95"/></linearGradient>
      <radialGradient id="${p}zit" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".7" stop-color="#ffe45c"/><stop offset="1" stop-color="#f2c21a"/></radialGradient>
      <filter id="${p}blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <clipPath id="${p}in"><path d="${bowl}"/></clipPath>
    </defs>
    <ellipse cx="80" cy="190" rx="44" ry="5" fill="#000" opacity=".5" filter="url(#${p}blur)"/>
    <ellipse cx="80" cy="190" rx="30" ry="4" fill="#ffd23f" opacity=".45" filter="url(#${p}blur)"/>
    <path d="${bowl}" fill="#fff" fill-opacity=".07"/>
    <g clip-path="url(#${p}in)">
      <rect x="40" y="60" width="80" height="72" fill="url(#${p}liq)"/>
      <ellipse cx="80" cy="60" rx="38" ry="3" fill="#fff8cc" opacity=".9"/>
      ${bubbles}
      <g transform="translate(66 76) rotate(16)"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="#fff" fill-opacity=".28" stroke="#fff" stroke-opacity=".75"/></g>
      <g transform="translate(94 84) rotate(-12)"><rect x="-8" y="-8" width="16" height="16" rx="4" fill="#fff" fill-opacity=".24" stroke="#fff" stroke-opacity=".7"/></g>
      <g transform="translate(82 104)">${leaf(-14, 0, -20, .8)}${leaf(2, 2, 15, .7)}</g>
    </g>
    <path d="${bowl}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.6"/>
    <ellipse cx="80" cy="40" rx="36" ry="3.4" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.4"/>
    <path d="M52 50 C52 84 60 106 72 116" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M78 128 L78 176 M82 128 L82 176" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>
    <ellipse cx="80" cy="178" rx="26" ry="4.5" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>
    <!-- Zitronenscheibe auf dem Rand -->
    <g transform="translate(112 42) rotate(-18)"><circle r="18" fill="#e8b80c"/><circle r="15.5" fill="url(#${p}zit)"/>
      ${Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="0" x2="${(13.5 * Math.cos(i * Math.PI / 5)).toFixed(1)}" y2="${(13.5 * Math.sin(i * Math.PI / 5)).toFixed(1)}" stroke="#fffbe0" stroke-width="1.4"/>`).join("")}<circle r="2.6" fill="#fffbe0"/>
      <rect x="-20" y="-2" width="10" height="4" fill="#0e0e0f" transform="rotate(30)"/></g>
    <!-- Minzzweig -->
    <g transform="translate(54 30) rotate(-14)"><path d="M0 0 L4 30" stroke="#3f7a38" stroke-width="1.8" stroke-linecap="round"/>${leaf(2, 6, -150, .75)}${leaf(3, 12, -30, .7)}${leaf(3, 20, -160, .65)}</g>
  </svg>`;
}
/* Vorsatzbrecher: Longdrinkglas, Wodka-Mate (goldgelb), Limette, goldener Strohhalm */
function vorsatzArt() {
  const p = "dk" + (++drinkUid) + "_";
  const ice = [[70, 96, 22, -10], [92, 108, 24, 12], [74, 128, 21, 16], [94, 142, 19, -8]].map(([x, y, s, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="4" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-opacity=".8"/><path d="M${-s / 2 + 3} ${-s / 2 + 5} V${s / 2 - 5}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>`).join("");
  let bub = ""; for (let i = 0; i < 16; i++) bub += `<circle class="bub" style="animation-delay:${(-(i * .37)).toFixed(2)}s;animation-duration:${(2.2 + (i % 4) * .5).toFixed(1)}s" cx="${58 + (i * 23) % 46}" cy="${166 - (i * 11) % 40}" r="${.8 + (i % 3) * .5}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".7"/>`;
  return `<svg viewBox="0 0 160 200" aria-hidden="true"><defs>
    <linearGradient id="${p}liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d98a" stop-opacity=".75"/><stop offset="1" stop-color="#d9a032" stop-opacity=".9"/></linearGradient>
    <radialGradient id="${p}lime" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e9ff9a"/><stop offset=".75" stop-color="#b6e24a"/><stop offset="1" stop-color="#6aa31c"/></radialGradient></defs>
    <ellipse cx="80" cy="186" rx="40" ry="6" fill="#000" opacity=".3"/>
    <path d="M118 6 L84 172" stroke="#f2c46b" stroke-width="6.5" stroke-linecap="round"/><path d="M116.4 14 L113 30" stroke="#fff6dc" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
    <path d="M52 70 H108 L104 180 Q104 184 99 184 H61 Q56 184 56 180 Z" fill="url(#${p}liq)"/>
    ${ice}${bub}
    <path d="M50 40 H110 L104 180 Q104 186 98 186 H62 Q56 186 56 180 Z" fill="#fff" fill-opacity=".06" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
    <path d="M60 52 L64 174" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(106 44)"><circle r="20" fill="#5f9a18"/><circle r="17" fill="url(#${p}lime)"/>
      ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="0" x2="${(15 * Math.cos(i * Math.PI / 4)).toFixed(1)}" y2="${(15 * Math.sin(i * Math.PI / 4)).toFixed(1)}" stroke="#f6ffd6" stroke-width="1.6"/>`).join("")}<circle r="3" fill="#f6ffd6"/>
      <rect x="-22" y="-2" width="12" height="4" fill="#0e0e0f" transform="rotate(20)"/></g>
  </svg>`;
}
/* Turbine: Krümmeltee mit Goldkrone, darin schwimmt ein Windrad */
function turbineArt() {
  const p = "dk" + (++drinkUid) + "_";
  const glas = "M46 52 H114 L106 178 Q106 186 98 186 H62 Q54 186 54 178 Z";
  const ice = [[63, 118, 18, -14], [98, 132, 20, 12], [70, 154, 17, 20]].map(([x, y, s, r]) => `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="4" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".7" transform="translate(${x} ${y}) rotate(${r})"/>`).join("");
  const blatt = (a) => `<path d="M-2.6 -3 C-6 -14 -3 -28 0 -36 C2 -26 3 -14 2.6 -3 Z" fill="url(#${p}blade)" stroke="#8b97a8" stroke-width=".6" transform="rotate(${a})"/>`;
  return `<svg viewBox="0 0 160 200" aria-hidden="true"><defs>
    <linearGradient id="${p}liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc25a" stop-opacity=".85"/><stop offset=".55" stop-color="#e8791c" stop-opacity=".9"/><stop offset="1" stop-color="#a8420e" stop-opacity=".95"/></linearGradient>
    <linearGradient id="${p}mast" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#dbe2ec"/><stop offset="1" stop-color="#8b97a8"/></linearGradient>
    <linearGradient id="${p}blade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c3ccd9"/></linearGradient></defs>
    <ellipse cx="80" cy="190" rx="38" ry="5" fill="#000" opacity=".4"/>
    <path d="${glas}" fill="#fff" fill-opacity=".06"/>
    <path d="M50.5 94 H109.5 L104.5 176 Q104 183 97 183 H63 Q56 183 55.5 176 Z" fill="url(#${p}liq)"/>
    ${ice}
    <ellipse cx="80" cy="94" rx="29.5" ry="4" fill="#ffd486"/>
    <path d="M68 93 V98 A12 3.4 0 0 0 92 98 V93 Z" fill="#c99a12"/><ellipse cx="80" cy="93" rx="12" ry="3.4" fill="#ffd23f"/>
    <path d="M77.2 95 L78.8 40 H81.2 L82.8 95 Z" fill="url(#${p}mast)"/>
    <ellipse cx="80" cy="95" rx="17" ry="3" fill="none" stroke="#fff6dc" stroke-width="1.2" opacity=".85"/>
    <rect x="75" y="35" width="13" height="9" rx="4" fill="url(#${p}mast)"/>
    <g transform="translate(80 39)"><g>${blatt(0)}${blatt(120)}${blatt(240)}<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite"/></g><circle r="4" fill="#fff" stroke="#8b97a8" stroke-width="1"/></g>
    <path d="${glas}" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.6"/>
    <path d="M55 62 L61 174" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
function drinkArt(kind) {
  if (typeof eigenerDrink === "function" && String(kind).startsWith("x-")) { const s = eigenerDrink(kind); if (s) return s; }
  if (kind === "turbine") return turbineArt();
   if (kind === "whiskey-sour") return whiskeySourArt();
  if (kind === "limoncello") return limoncelloArt();
  if (kind === "vorsatz") return vorsatzArt();
  if (kind === "diesel") return dieselArt();
  if (kind === "skinny") return skinnyArt();
  const d = DRINKS[kind] || DRINKS.beach;
  const p = "dk" + (++drinkUid) + "_";
  const T = d.top, L = 50, R = 110, BOT = 172;
  const stops = d.stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("");
  const ice = [[62, T - 4, 22, -12], [88, T + 6, 24, 9], [70, T + 28, 21, 18], [94, T + 40, 19, -8], [66, T + 58, 18, 6]]
    .map(([x, y, s, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">
      <rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="4" fill="#fff" fill-opacity=".28" stroke="#fff" stroke-opacity=".75" stroke-width="1"/>
      <path d="M${-s / 2 + 3} ${-s / 2 + 5} L${-s / 2 + 3} ${s / 2 - 5}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
      <path d="M${-s / 2 + 5} ${-s / 2 + 3} L${s / 2 - 6} ${-s / 2 + 3}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
    </g>`).join("");
  let bubbles = "";
  for (let i = 0; i < d.bubbles; i++) {
    const x = 54 + ((i * 37) % 52), y = 150 + ((i * 13) % 20), r = .8 + (i % 3) * .5;
    bubbles += `<circle class="bub" style="animation-delay:${(-(i * .41)).toFixed(2)}s;animation-duration:${(2.4 + (i % 4) * .5).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".7"/>`;
  }
  const drops = [[56,120,1.8],[60,146,1.4],[104,98,1.6],[100,132,2],[66,104,1.2],[106,156,1.5],[58,82,1.3],[96,170,1.2]]
    .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.25}" fill="#fff" fill-opacity=".28"/><circle cx="${x - r * .3}" cy="${y - r * .4}" r="${r * .35}" fill="#fff" fill-opacity=".9"/>`).join("")
    + `<path d="M102 108 q1.5 10 0 18" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
  const straw = (dx, op) => `<path d="M118 6 L${76 + dx} 168" stroke="${d.straw}" stroke-width="6.5" stroke-linecap="round" opacity="${op}"/>
    <path d="M118 6 L${76 + dx} 168" stroke="#fff" stroke-opacity=".28" stroke-width="1.4" stroke-dasharray="${d.straw === "#1b1b1b" ? "0" : "6 6"}" transform="translate(-1.6 0)"/>`;
  let garnish = "";
  if (d.garnish === "beach") {
    let seg = "";
    for (let i = 0; i < 9; i++) {
      const a1 = Math.PI + (i / 9) * Math.PI + .06, a2 = Math.PI + ((i + 1) / 9) * Math.PI - .06;
      seg += `<path d="M0 0 L${(Math.cos(a1) * 16).toFixed(1)} ${(Math.sin(a1) * 16).toFixed(1)} A16 16 0 0 1 ${(Math.cos(a2) * 16).toFixed(1)} ${(Math.sin(a2) * 16).toFixed(1)} Z" fill="url(#${p}orange)"/>`;
    }
    garnish = `
      <g transform="translate(108 44) rotate(-18)">
        <path d="M-21 0 A21 21 0 0 1 21 0 Z" fill="#e8700a"/><path d="M-19.5 0 A19.5 19.5 0 0 1 19.5 0 Z" fill="#ffa63d"/>
        <path d="M-18 0 A18 18 0 0 1 18 0 Z" fill="#fff1d6"/>${seg}
        <rect x="-3" y="-1" width="6" height="9" fill="#ffa63d"/></g>
      <path d="M57 30 q-8 -16 4 -26" stroke="#4f8a2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <circle cx="56" cy="36" r="7" fill="url(#${p}cherry)"/><circle cx="53.5" cy="33.5" r="2" fill="#fff" opacity=".8"/>
      <path d="M84 40 L70 2" stroke="#d9c39a" stroke-width="1.4"/>
      <path d="M48 12 Q70 -10 92 4 Q70 0 48 12 Z" fill="#2ff3e0"/><path d="M48 12 Q60 -4 70 2 L70 2 Q58 2 48 12Z" fill="#ff2e88"/>
      <path d="M70 2 Q80 -4 92 4 Q82 2 70 2Z" fill="#ffd166"/>`;
  }

  return `<svg viewBox="0 0 160 200" aria-hidden="true">
    <defs>
      <linearGradient id="${p}liq" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>
      <linearGradient id="${p}shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
      <linearGradient id="${p}wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
      <linearGradient id="${p}base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="${d.glow}" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>
      <linearGradient id="${p}hl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".3" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>
      <radialGradient id="${p}orange"><stop offset="0" stop-color="#ffd59a"/><stop offset="1" stop-color="#ff8a1f"/></radialGradient>
      <radialGradient id="${p}cherry" cx="35%" cy="30%"><stop offset="0" stop-color="#ff6b7d"/><stop offset="1" stop-color="#9a0018"/></radialGradient>
      <filter id="${p}blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <clipPath id="${p}inner"><rect x="${L}" y="40" width="${R - L}" height="${BOT - 40}" rx="3"/></clipPath>
      <clipPath id="${p}above"><rect x="0" y="0" width="160" height="${T}"/></clipPath>
      <clipPath id="${p}below"><rect x="${L}" y="${T}" width="${R - L}" height="${BOT - T}"/></clipPath>
    </defs>
    <ellipse cx="80" cy="190" rx="44" ry="5" fill="#000" opacity=".55" filter="url(#${p}blur)"/>
    <ellipse cx="88" cy="192" rx="40" ry="5" fill="${d.glow}" opacity=".55" filter="url(#${p}blur)"/>
    <rect x="${L}" y="40" width="${R - L}" height="${BOT - 40}" fill="#fff" fill-opacity=".05"/>
    <g clip-path="url(#${p}inner)">${ice}</g>
    <g clip-path="url(#${p}below)">
      <rect x="${L}" y="${T}" width="${R - L}" height="${BOT - T}" fill="url(#${p}liq)"/>
      ${straw(3, .55)}
      <rect x="${L}" y="${T}" width="${R - L}" height="${BOT - T}" fill="url(#${p}shade)"/>
      ${bubbles}
    </g>
    <ellipse cx="80" cy="${T}" rx="30" ry="3.2" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/>
    
    <g clip-path="url(#${p}above)">${straw(0, 1)}</g>
    <path d="M46 38 L46 178 Q46 186 54 186 L106 186 Q114 186 114 178 L114 38" fill="none" stroke="url(#${p}wall)" stroke-width="4"/>
    <path d="M${L} ${BOT} L${R} ${BOT} L114 178 Q114 186 106 186 L54 186 Q46 186 46 178 Z" fill="url(#${p}base)"/>
    <ellipse cx="80" cy="${BOT}" rx="30" ry="2.4" fill="#fff" fill-opacity=".4"/>
    <rect x="54" y="46" width="6" height="122" rx="3" fill="url(#${p}hl)"/>
    <rect x="63" y="50" width="2" height="110" rx="1" fill="#fff" fill-opacity=".3"/>
    <rect x="104" y="48" width="3" height="118" rx="1.5" fill="#fff" fill-opacity=".22"/>
    ${drops}
    <ellipse cx="80" cy="38" rx="34" ry="4" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.4"/>
    <ellipse cx="80" cy="38.6" rx="31" ry="3" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>
    ${garnish}
  </svg>`;
}

/* Happy-Hour-Animation: ein zweites Bier gleitet über die Theke zum ersten */
function beerMug(x, p) {
  const bubbles = [[12, 78], [20, 64], [30, 84], [16, 52], [34, 58], [24, 72]]
    .map(([bx, by], i) => `<circle class="bub" style="animation-delay:${(-(i * .5)).toFixed(1)}s;animation-duration:2.6s" cx="${x + bx}" cy="${by + 14}" r="${1 + (i % 2) * .6}" fill="#fff" fill-opacity=".8"/>`).join("");
  return `
    <ellipse cx="${x + 24}" cy="99" rx="28" ry="4" fill="#000" opacity=".45" filter="url(#${p}sh)"/>
    <path d="M${x + 46} 46 h8 a10 10 0 0 1 10 10 v18 a10 10 0 0 1 -10 10 h-8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="5"/>
    <path d="M${x + 46} 46 h8 a10 10 0 0 1 10 10 v18 a10 10 0 0 1 -10 10 h-8" fill="none" stroke="#ffd27a" stroke-opacity=".35" stroke-width="2"/>
    <rect x="${x}" y="30" width="48" height="68" rx="7" fill="url(#${p}beer)"/>
    <rect x="${x}" y="30" width="48" height="68" rx="7" fill="url(#${p}glass)"/>
    ${bubbles}
    <path d="M${x - 2} 34 q5 -12 13 -7 q6 -9 14 -2 q7 -8 14 0 q8 -5 10 7 q2 6 -3 8 l-46 0 q-5 -2 -2 -6 Z" fill="#fffaf0"/>
    <circle cx="${x + 10}" cy="30" r="2" fill="#fff"/><circle cx="${x + 30}" cy="27" r="2.4" fill="#fff"/>
    <rect x="${x + 6}" y="44" width="5" height="48" rx="2.5" fill="#fff" fill-opacity=".55"/>
    <rect x="${x}" y="30" width="48" height="68" rx="7" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>
    <rect x="${x + 2}" y="90" width="44" height="7" rx="3" fill="#fff" fill-opacity=".25"/>`;
}
let beerUid = 0;
function beerAnim() {
  const p = "beer" + (++beerUid) + "_";
  return `<svg class="beer-stage" viewBox="0 0 320 112" aria-hidden="true">
    <defs>
      <linearGradient id="${p}beer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd24a"/><stop offset=".6" stop-color="#f5a311"/><stop offset="1" stop-color="#c97400"/></linearGradient>
      <linearGradient id="${p}glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".25" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
      <linearGradient id="${p}bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3a1e"/><stop offset="1" stop-color="#2a140a"/></linearGradient>
      <filter id="${p}sh" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="2.5"/></filter>
    </defs>
    <rect x="0" y="98" width="320" height="14" fill="url(#${p}bar)"/>
    <rect x="0" y="97" width="320" height="2" fill="#ffcf8a" opacity=".55"/>
    <g>${beerMug(176, p)}</g>
    <g class="beer-slide">
      <g class="beer-lines"><path d="M60 52 h-34 M64 66 h-46 M60 80 h-30" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/></g>
      ${beerMug(104, p)}
    </g>
    <g class="beer-plus"><text x="170" y="20" text-anchor="middle" font-family="Dela Gothic One, Arial Black, sans-serif" font-size="18" fill="#fff">+1</text></g>
  </svg>`;
}
