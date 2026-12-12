/* Tip Reef (tip-reef.html): every approved tip is a sea creature on the reef and a pin on the world map.
   Tips come from the JSON in #tipreef-data (built from tipreef_data.py). Gray map areas have no tips yet;
   the first approved tip in an area opens it. New tips go to hello@divefolk.com by email for review.
   Nothing is stored, tracked or loaded from anywhere else. */
(function () {
const dataEl = document.getElementById("tipreef-data"), stageWrap = document.getElementById("tr-stagewrap");
if (!dataEl || !stageWrap) return;
const TYPES = {
  dest: {n: "Dive destination", c: "anemone", lab: "Sea anemone", plant: 1, col: "#4fe3c1"},
  resort: {n: "Dive resort", c: "coral", lab: "Coral", plant: 1, col: "#ff6b6b"},
  site: {n: "Dive site", c: "seafan", lab: "Sea fan", plant: 1, col: "#b48cff"},
  shop: {n: "Dive shop", c: "clown", lab: "Clownfish", col: "#ffa23a"},
  travel: {n: "Travel organizer", c: "manta", lab: "Manta ray", col: "#7aa7ff"},
  liveaboard: {n: "Liveaboard", c: "turtle", lab: "Sea turtle", col: "#a6d65e"},
  tip: {n: "Insider tip", c: "octopus", lab: "Octopus", col: "#ff7fbf"},
  heads: {n: "Heads-up", c: "puffer", lab: "Pufferfish", col: "#f2d230"}};
/* map areas: centre [lon,lat] and half-size in degrees; an area opens when its first tip is approved */
const REG = {
  dc: {n: "Around DC", ll: [-77.8, 37.8], rx: 4.6, ry: 3.8},
  gulf: {n: "Gulf of Mexico", ll: [-90, 25], rx: 10, ry: 6},
  carib: {n: "Caribbean", ll: [-76, 16], rx: 17, ry: 7.5},
  bahamas: {n: "Bahamas and Bermuda", ll: [-70, 28], rx: 9, ry: 5.5},
  natl: {n: "North Atlantic", ll: [-42, 46], rx: 20, ry: 11},
  brazil: {n: "Brazil and South Atlantic", ll: [-33, -12], rx: 10, ry: 12},
  medit: {n: "Mediterranean", ll: [18, 37], rx: 20, ry: 6.5},
  redsea: {n: "Red Sea", ll: [38, 21], rx: 6, ry: 9},
  indian: {n: "Indian Ocean and Maldives", ll: [68, -6], rx: 20, ry: 17},
  andaman: {n: "Thailand and Andaman Sea", ll: [97, 10], rx: 6, ry: 7},
  coraltri: {n: "Coral Triangle", ll: [123, 2.5], rx: 14, ry: 14},
  japan: {n: "Japan and Okinawa", ll: [133, 30], rx: 9, ry: 8},
  micro: {n: "Palau and Micronesia", ll: [146, 8], rx: 14, ry: 6},
  gbr: {n: "Great Barrier Reef", ll: [152, -18], rx: 10, ry: 9},
  melan: {n: "Fiji and the South Pacific", ll: [172, -16], rx: 12, ry: 10},
  hawaii: {n: "Hawaii and Polynesia", ll: [-153, 2], rx: 13, ry: 22},
  epac: {n: "Galápagos and Eastern Pacific", ll: [-99, 5], rx: 14, ry: 15},
  any: {n: "Anywhere"}};
const AREAS = Object.values(REG).filter(r => r.ll).length;
let raw = [];
try { raw = JSON.parse(dataEl.textContent); } catch (e) { return; }
const okLink = u => typeof u === "string" && (/^https:\/\/[^\s"<>]+$/.test(u) || /^[a-z0-9-]+\.html(#[a-z0-9-]+)?$/.test(u));
const tips = raw.filter(t => TYPES[t.t] && REG[t.r]).map((t, i) => ({...t, link: okLink(t.link) ? t.link : "", pending: false, ph: i * 1.7}));
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
const outside = u => /^https:/.test(u);
const linkText = t => t.label || (outside(t.link) ? "Visit " + host(t.link) : "Read more on DiveFolk");
const mix = (c, w, p) => `color-mix(in srgb,${c} ${p}%,${w})`;
const LOCK = `<svg viewBox="0 0 16 18" aria-hidden="true"><path d="M4 8V5.5a4 4 0 0 1 8 0V8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2" y="8" width="12" height="9" rx="2" fill="currentColor"/></svg>`;
function art(type, C) {
  const L = mix(C, "#fff", 45), D = mix(C, "#062a44", 55), K = "#0a2236";
  if (type === "turtle") return `<svg viewBox="0 0 120 72" aria-hidden="true"><ellipse cx="26" cy="52" rx="13" ry="5" transform="rotate(28 26 52)" style="fill:${L}"/><ellipse cx="74" cy="58" rx="22" ry="6.5" transform="rotate(32 74 58)" style="fill:${L}"/><ellipse cx="72" cy="14" rx="22" ry="6.5" transform="rotate(-32 72 14)" style="fill:${L}"/><ellipse cx="104" cy="36" rx="13" ry="10" style="fill:${L}"/><circle cx="109" cy="32" r="2.4" fill="${K}"/><ellipse cx="60" cy="36" rx="36" ry="23" style="fill:${C}"/><path d="M46 26 L60 20 L74 26 L74 44 L60 50 L46 44Z M46 26 L30 22 M74 26 L88 22 M74 44 L90 48 M46 44 L30 48 M60 20 L60 13 M60 50 L60 59" fill="none" style="stroke:${D}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="48" cy="23" rx="12" ry="4.5" fill="#fff" opacity=".3"/></svg>`;
  if (type === "clown") return `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M18 30 L3 15 Q9 30 3 45Z" style="fill:${C}" stroke="${K}" stroke-width="1.5"/><path d="M38 12 Q52 0 66 12Z" style="fill:${C}" stroke="${K}" stroke-width="1.5"/><ellipse cx="52" cy="30" rx="38" ry="19" style="fill:${C}" stroke="${K}" stroke-width="1.5"/><path d="M71 14 Q78 30 71 46 L78 45 Q85 30 78 15Z M45 11 Q51 30 45 49 L56 49 Q61 30 56 11Z M24 17 Q28 30 24 43 L29 45 Q33 30 29 15Z" fill="#fff" stroke="${K}" stroke-width="1.4"/><ellipse cx="52" cy="38" rx="7" ry="4" style="fill:${D}" transform="rotate(-20 52 38)"/><circle cx="83" cy="26" r="4.2" fill="#fff"/><circle cx="84" cy="26" r="2.2" fill="${K}"/></svg>`;
  if (type === "manta") return `<svg viewBox="0 0 132 80" aria-hidden="true"><path d="M2 40 L36 39" stroke="${K}" stroke-width="2" stroke-linecap="round"/><path d="M120 40 Q104 31 84 31 Q66 2 42 4 Q54 22 50 34 L32 38 L32 42 L50 46 Q54 58 42 76 Q66 78 84 49 Q104 49 120 40Z" style="fill:${C}"/><path d="M84 33 Q66 10 50 8 Q60 22 56 34Z" style="fill:${L}" opacity=".55"/><path d="M114 34 q10 -2 12 6 M114 46 q10 2 12 -6" fill="none" style="stroke:${D}" stroke-width="4" stroke-linecap="round"/><circle cx="108" cy="36" r="2" fill="${K}"/><circle cx="108" cy="44" r="2" fill="${K}"/></svg>`;
  if (type === "puffer") {
    let sp = "";
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, p = (r, o) => `${(50 + Math.cos(a + o) * r).toFixed(1)},${(42 + Math.sin(a + o) * r).toFixed(1)}`; sp += `<polygon points="${p(27, -.13)} ${p(39, 0)} ${p(27, .13)}"/>`; }
    return `<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M22 42 L4 30 L9 42 L4 54Z" style="fill:${D}"/><g style="fill:${D}">${sp}</g><circle cx="50" cy="42" r="30" style="fill:${C}"/><ellipse cx="50" cy="57" rx="23" ry="12" style="fill:${L}"/><circle cx="40" cy="30" r="2" style="fill:${D}"/><circle cx="32" cy="40" r="2" style="fill:${D}"/><circle cx="44" cy="44" r="2" style="fill:${D}"/><circle cx="64" cy="33" r="8.5" fill="#fff"/><circle cx="66.5" cy="33" r="4.2" fill="${K}"/><circle cx="68" cy="31" r="1.4" fill="#fff"/><circle cx="80" cy="47" r="3" style="fill:${D}"/></svg>`;
  }
  if (type === "octopus") return `<svg viewBox="0 0 90 106" aria-hidden="true"><g fill="none" style="stroke:${C}" stroke-width="8" stroke-linecap="round"><path d="M24 48 Q10 70 22 82 Q32 92 18 100"/><path d="M36 54 Q30 76 38 88 Q44 96 36 102"/><path d="M46 56 Q50 78 44 94"/><path d="M56 54 Q64 74 56 86 Q50 96 60 102"/><path d="M66 48 Q82 68 72 82 Q64 92 78 98"/></g><path d="M14 44 Q12 4 46 4 Q80 4 78 44 Q76 58 46 58 Q16 58 14 44Z" style="fill:${C}"/><ellipse cx="34" cy="20" rx="10" ry="6" fill="#fff" opacity=".3"/><circle cx="35" cy="40" r="5.5" fill="#fff"/><circle cx="57" cy="40" r="5.5" fill="#fff"/><circle cx="36" cy="41" r="2.6" fill="${K}"/><circle cx="58" cy="41" r="2.6" fill="${K}"/></svg>`;
  if (type === "seafan") {
    let r = "";
    for (let k = 0; k < 9; k++) { const a = Math.PI * (1.08 + k * .105); r += `M48 74 L${(48 + Math.cos(a) * 44).toFixed(1)} ${(74 + Math.sin(a) * 64).toFixed(1)} `; }
    return `<svg viewBox="0 0 96 100" aria-hidden="true"><ellipse cx="48" cy="94" rx="26" ry="5" fill="#6f7f86"/><path d="M48 94 L48 72" style="stroke:${D}" stroke-width="6" stroke-linecap="round"/><path d="M48 74 Q4 70 8 36 Q16 6 48 8 Q80 6 88 36 Q92 70 48 74Z" style="fill:${C}" opacity=".35"/><path d="${r}M16 52 Q48 40 80 52 M12 32 Q48 18 84 32 M22 18 Q48 6 74 18" fill="none" style="stroke:${C}" stroke-width="3" stroke-linecap="round"/><path d="M48 74 Q4 70 8 36 Q16 6 48 8 Q80 6 88 36 Q92 70 48 74Z" fill="none" style="stroke:${D}" stroke-width="3"/></svg>`;
  }
  if (type === "anemone") {
    let tn = "", tp = "";
    for (let k = 0; k < 11; k++) { const a = Math.PI * (1.1 + k * .08), x = 48 + Math.cos(a) * 34, y = 60 + Math.sin(a) * 48, cx = 48 + Math.cos(a + .25) * 18, cy = 60 + Math.sin(a + .25) * 30; tn += `<path d="M48 62 Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}"/>`; tp += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; }
    return `<svg viewBox="0 0 96 100" aria-hidden="true"><ellipse cx="48" cy="94" rx="26" ry="5" fill="#6f7f86"/><path d="M30 93 Q27 72 35 62 L61 62 Q69 72 66 93Z" style="fill:${D}"/><path d="M36 70 Q48 74 60 70" fill="none" style="stroke:${C}" stroke-width="2" opacity=".6"/><g fill="none" style="stroke:${C}" stroke-width="6" stroke-linecap="round">${tn}</g><g style="fill:${L}">${tp}</g><ellipse cx="48" cy="62" rx="14" ry="4.5" style="fill:${L}"/></svg>`;
  }
  return `<svg viewBox="0 0 96 96" aria-hidden="true"><ellipse cx="48" cy="90" rx="32" ry="6" fill="#6f7f86"/><path d="M48 88 L48 58 L32 40 L30 16 M48 58 L64 40 L68 14 M32 40 L16 30 L12 18 M64 40 L80 32 L86 20 M48 72 L35 62" fill="none" style="stroke:${C}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><g style="fill:${L}"><circle cx="30" cy="15" r="5.5"/><circle cx="68" cy="13" r="5.5"/><circle cx="12" cy="17" r="5"/><circle cx="86" cy="19" r="5"/><circle cx="35" cy="62" r="4.5"/></g></svg>`;
}
const $ = id => document.getElementById("tr-" + id);
const scene = $("scene"), scroller = $("scroll"), reef = $("reefin"), layer = $("layer"), sheet = $("sheet"), mapEl = $("map");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fType = new Set(), fReg = new Set();
let paused = false, sel = null, W = 0, H = 0, uid = 0, view = "reef";
const shown = t => (!fType.size || fType.has(t.t)) && (!fReg.size || fReg.has(t.r));
const find = id => tips.find(t => t.id === id);
const goTo = (el, then) => { el.scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"}); if (then) setTimeout(then, reduce ? 0 : 500); };

/* reef */
function make(t) {
  const T = TYPES[t.t], b = document.createElement("button"); b.type = "button";
  b.className = "cr " + T.c + (T.plant ? " plant" : " swim") + (t.pending ? " pending" : "");
  b.style.setProperty("--rc", T.col);
  b.innerHTML = `<span class="art">${art(T.c, T.col)}</span><span class="ctag"></span>`;
  b.querySelector(".ctag").textContent = t.title;
  b.setAttribute("aria-label", `${T.lab}, ${T.n}: ${t.title}, ${t.place}` + (t.pending ? ", waiting for review" : ""));
  b.onclick = () => open(t.id);
  b.onpointerenter = () => t.hover = true; b.onpointerleave = () => t.hover = false;
  b.onfocus = () => t.hover = true; b.onblur = () => t.hover = false;
  layer.appendChild(b); t.el = b; t.art = b.querySelector(".art");
  makePin(t);
}
function layout() {
  const vw = scroller.clientWidth; H = scene.clientHeight; if (!vw) return;
  const pl = tips.filter(t => TYPES[t.t].plant), m = pl.length;
  /* plants need about 84px each, so on a phone the reef is wider than the screen and scrolls sideways */
  W = Math.max(vw, Math.ceil(m * (vw < 600 ? 66 : 84)) + 40);
  reef.style.width = W + "px";
  $("swipe").hidden = W <= vw + 4;
  const sw = tips.filter(t => !TYPES[t.t].plant), n = sw.length || 1, top = 64, bot = Math.max(top + 80, H - 300), lane = (bot - top) / n;
  sw.forEach((t, i) => { t.y0 = top + lane * i + lane / 2 - 30; if (t.dir == null) { t.dir = i % 2 ? -1 : 1; t.sp = 13 + (i * 7) % 11; } if (t.x == null) t.x = ((i * .41 + .07) % 1) * (W - 120); t.art.style.transform = t.dir < 0 ? "scaleX(-1)" : ""; });
  pl.forEach((t, i) => {
    const back = i % 2 === 1; t.el.classList.toggle("back", back); t.el.classList.toggle("front", !back);
    t.el.style.bottom = (back ? Math.round(H * .17) : 14) + "px"; t.el.style.left = "0px";
    const ew = t.el.offsetWidth || 90;
    t.el.style.transform = `translateX(${Math.round(Math.max(4, Math.min(W - ew - 4, (i + .5) / m * W - ew / 2)))}px)`;
  });
}
let last = performance.now();
function loop(ts) {
  const dt = Math.min(.05, (ts - last) / 1000); last = ts;
  if (!document.hidden && view === "reef") for (const t of tips) {
    if (TYPES[t.t].plant || !t.el) continue;
    const w = t.el.offsetWidth;
    if (!reduce && !paused && !t.hover && sel !== t.id) { t.x += t.dir * t.sp * dt; if (t.dir > 0 && t.x > W + 20) t.x = -w - 20; if (t.dir < 0 && t.x < -w - 20) t.x = W + 20; }
    const y = t.y0 + (reduce ? 0 : Math.sin(ts / 1000 * .7 + t.ph) * 9);
    t.el.style.transform = `translate3d(${t.x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  }
  requestAnimationFrame(loop);
}

/* world map: equirectangular, 2000 x 789 world units, latitude 84 N to 58 S */
const WX = lon => (lon + 180) / 360 * 2000, WY = lat => (84 - lat) * 2000 / 360, DEG = 2000 / 360;
const NS = "http://www.w3.org/2000/svg";
const M = {b: 1, k: 1, tx: 0, ty: 0, W: 0, H: 0, ready: false, dragged: false};
const KMAX = () => 26 / M.b, kFill = () => Math.max(1, M.H / (789 * M.b));
/* the land outline (tipreef-world.js, 265 KB) loads the first time someone opens the World map, not with the page */
let worldAsked = false;
function loadWorld() {
  if (worldAsked || window.DF_WORLD) return; worldAsked = true;
  const sc = document.createElement("script"); sc.src = "tipreef-world.js"; sc.async = true;
  sc.onload = () => { if (window.DF_WORLD) $("land").setAttribute("d", window.DF_WORLD); };
  sc.onerror = () => { worldAsked = false; };
  document.head.appendChild(sc);
}
function drawMap() {
  if (window.DF_WORLD) $("land").setAttribute("d", window.DF_WORLD);
  let g = "";
  for (let lo = -150; lo <= 150; lo += 30) g += `<path d="M${WX(lo)} 0V789" vector-effect="non-scaling-stroke"/>`;
  for (let la = 60; la >= -30; la -= 30) g += `<path d="M0 ${WY(la)}H2000" vector-effect="non-scaling-stroke"/>`;
  $("grat").innerHTML = g;
  for (const [k, r] of Object.entries(REG)) {
    if (!r.ll) continue;
    const e = document.createElementNS(NS, "ellipse");
    e.setAttribute("cx", WX(r.ll[0])); e.setAttribute("cy", WY(r.ll[1])); e.setAttribute("rx", r.rx * DEG); e.setAttribute("ry", r.ry * DEG);
    e.setAttribute("stroke", "#dde6eb"); e.setAttribute("stroke-opacity", ".5"); e.setAttribute("stroke-width", "1.5"); e.setAttribute("stroke-dasharray", "6 6"); e.setAttribute("vector-effect", "non-scaling-stroke");
    $("rings").appendChild(e); r.ring = e;
    const b = document.createElement("button"); b.type = "button"; b.className = "lock"; b.innerHTML = `${LOCK}<b></b><span></span>`;
    b.querySelector("b").textContent = r.n; b.onclick = () => { if (M.dragged) return; startIn(k); };
    $("labels").appendChild(b); r.el = b;
  }
}
function addHole(r, anim) {
  const e = document.createElementNS(NS, "ellipse"), fx = r.rx * DEG * 1.18, fy = r.ry * DEG * 1.18;
  e.setAttribute("cx", WX(r.ll[0])); e.setAttribute("cy", WY(r.ll[1])); e.setAttribute("fill", "url(#tr-hg)"); $("holes").appendChild(e); r.hole = e;
  const set = p => { e.setAttribute("rx", (fx * p).toFixed(2)); e.setAttribute("ry", (fy * p).toFixed(2)); };
  if (!anim || reduce) { set(1); return; }
  const t0 = performance.now(), step = now => { const p = Math.min(1, (now - t0) / 1400); set(1 - Math.pow(1 - p, 3)); if (p < 1) requestAnimationFrame(step); };
  set(0); requestAnimationFrame(step);
}
function mapSize() {
  const w = mapEl.clientWidth, h = mapEl.clientHeight; if (!w || !h) return false;
  if (M.ready) { const s = M.b * M.k, cx = (M.W / 2 - M.tx) / s, cy = (M.H / 2 - M.ty) / s, keepFill = M.k <= kFill() + .001; M.W = w; M.H = h; M.b = w / 2000; setK(keepFill ? Math.max(M.k, kFill()) : M.k, cx, cy); }
  else { M.W = w; M.H = h; M.b = w / 2000; M.ready = true; home(); }
  return true;
}
function clampT() { const s = M.b * M.k, ww = 2000 * s, wh = 789 * s; M.tx = ww <= M.W ? (M.W - ww) / 2 : Math.min(0, Math.max(M.W - ww, M.tx)); M.ty = wh <= M.H ? (M.H - wh) / 2 : Math.min(0, Math.max(M.H - wh, M.ty)); }
function setK(k, cx, cy) { M.k = Math.min(KMAX(), Math.max(1, k)); const s = M.b * M.k; M.tx = M.W / 2 - cx * s; M.ty = M.H / 2 - cy * s; clampT(); render(); }
function zoomAt(px, py, f) { const s = M.b * M.k, wx = (px - M.tx) / s, wy = (py - M.ty) / s; M.k = Math.min(KMAX(), Math.max(1, M.k * f)); const s2 = M.b * M.k; M.tx = px - wx * s2; M.ty = py - wy * s2; clampT(); render(); }
const center = () => { const s = M.b * M.k; return [(M.W / 2 - M.tx) / s, (M.H / 2 - M.ty) / s]; };
let flyId = 0;
function fly(k, cx, cy) {
  if (!M.ready) return; const id = ++flyId; k = Math.min(KMAX(), Math.max(1, k));
  if (reduce) { setK(k, cx, cy); return; }
  const k0 = M.k, c0 = center(), t0 = performance.now();
  const step = now => {
    if (id !== flyId) return; const p = Math.min(1, (now - t0) / 520), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    setK(Math.exp(Math.log(k0) + (Math.log(k) - Math.log(k0)) * e), c0[0] + (cx - c0[0]) * e, c0[1] + (cy - c0[1]) * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function home() { setK(kFill(), WX(-50), WY(14)); }
/* map detail (tipreef-detail.js, Natural Earth) loads the first time someone zooms in. zl() matches web map zoom levels. */
const zl = s => Math.log2(s * 7.8125);
const DL = {}, cityPool = []; let DET = null, detAsked = false;
const LAYERS = [
  ["land", 3.5, {fill: "#efe1b8", stroke: "#a88d55", "stroke-width": ".8", "stroke-linejoin": "round"}],
  ["lakes", 3.5, {fill: "#7cc0e4", stroke: "#4f9fcf", "stroke-width": ".6"}],
  ["rivers1", 3.5, {fill: "none", stroke: "#4f9fcf", "stroke-width": "1.1", "stroke-linecap": "round"}],
  ["rivers2", 5.5, {fill: "none", stroke: "#4f9fcf", "stroke-width": ".9", "stroke-linecap": "round"}],
  ["states", 3, {fill: "none", stroke: "#8f7646", "stroke-width": "1", "stroke-dasharray": "5 3"}],
  ["roads1", 4, {fill: "none", stroke: "#d0643a", "stroke-width": "1.5", "stroke-opacity": ".85", "stroke-linecap": "round"}],
  ["roads2", 5.5, {fill: "none", stroke: "#d0643a", "stroke-width": "1.2", "stroke-opacity": ".8", "stroke-linecap": "round"}]];
function loadDetail() {
  if (detAsked) return; detAsked = true;
  // The detail file is large (about 1.8 MB), so say so while it loads on a slow connection.
  let note = document.getElementById("tr-loading");
  if (!note) { note = document.createElement("p"); note.id = "tr-loading"; note.className = "tr-loading small"; note.setAttribute("role", "status"); $("tr-map").appendChild(note); }
  note.textContent = "Loading coastlines, rivers and roads..."; note.hidden = false;
  const sc = document.createElement("script"); sc.src = "tipreef-detail.js"; sc.async = true;
  sc.onload = () => { note.hidden = true; if (window.DF_DETAIL) { DET = window.DF_DETAIL; buildDetail(); render(); } };
  sc.onerror = () => { detAsked = false; note.textContent = "Map detail couldn't load. Zoom again to try once more."; };
  document.head.appendChild(sc);
}
function buildDetail() {
  for (const [k, , at] of LAYERS) {
    const p = document.createElementNS(NS, "path"); p.setAttribute("d", DET[k] || ""); p.setAttribute("transform", "scale(.1)");
    p.setAttribute("vector-effect", "non-scaling-stroke"); for (const a in at) p.setAttribute(a, at[a]);
    p.style.display = "none"; $("detail").appendChild(p); DL[k] = p;
  }
}
function placeDetail(s) {
  const z = zl(s);
  if (z >= 2.8) loadDetail();
  if (!DET) { $("cities").hidden = true; return; }
  for (const [k, min] of LAYERS) DL[k].style.display = z >= min ? "" : "none";
  $("land").style.display = z >= 3.5 ? "none" : "";
  const box = $("cities"); box.hidden = z < 3; if (z < 3) return;
  const used = [], pins = tips.filter(t => t.ll && !t.pin.classList.contains("inclu")).map(t => ({x: M.tx + WX(t.ll[0]) * s - 24, y: M.ty + WY(t.ll[1]) * s - 56, w: 48, h: 58}));
  /* keep city names out from under the map's own boxes */
  const mr = $("map").getBoundingClientRect(), huds = [...document.querySelectorAll("#tr-map .tr-mhud, #tr-map .tr-zoom, #tr-tray")].filter(e => !e.hidden).map(e => { const b = e.getBoundingClientRect(); return {x: b.left - mr.left - 4, y: b.top - mr.top - 4, w: b.width + 8, h: b.height + 8}; }).filter(b => b.w > 8);
  pins.push(...huds);
  const hit = r => used.concat(pins).some(u => r.x < u.x + u.w && u.x < r.x + r.w && r.y < u.y + u.h && u.y < r.y + r.h);
  let n = 0;
  for (const c of DET.cities) {
    if (c[2] > z + .6) break;
    const x = M.tx + c[0] * s, y = M.ty + c[1] * s;
    if (x < -10 || y < -10 || x > M.W + 10 || y > M.H + 10) continue;
    const r = {x: x - 5, y: y - 9, w: c[3].length * 6.4 + 16, h: 18};
    if (hit(r)) continue;
    used.push(r);
    let el = cityPool[n]; if (!el) { el = document.createElement("span"); el.className = "city"; box.appendChild(el); cityPool.push(el); }
    el.textContent = c[3]; el.style.transform = `translate(${(x - 4).toFixed(1)}px,${(y - 9).toFixed(1)}px)`; el.hidden = false;
    if (++n >= 80) break;
  }
  for (let i = n; i < cityPool.length; i++) cityPool[i].hidden = true;
}
function render() {
  if (!M.ready || view !== "map") return; const s = M.b * M.k;
  $("world").setAttribute("transform", `translate(${M.tx.toFixed(1)} ${M.ty.toFixed(1)}) scale(${s.toFixed(5)})`);
  placePins(s); placeLabels(s); placeDetail(s);
  $("zout").disabled = M.k <= 1.001; $("zin").disabled = M.k >= KMAX() - .001;
}
const clPool = [];
function placePins(s) {
  const pts = tips.filter(t => t.ll).map(t => ({t, x: M.tx + WX(t.ll[0]) * s, y: M.ty + WY(t.ll[1]) * s}));
  const act = pts.filter(p => !p.t.pin.classList.contains("dim")), groups = [];
  if (s < 3) {
    const used = new Set();
    for (const p of act) { if (used.has(p)) continue; const g = [p]; used.add(p); for (const q of act) if (!used.has(q) && Math.hypot(q.x - p.x, q.y - p.y) < 48) { g.push(q); used.add(q); } groups.push(g); }
  } else {
    for (let k = 0; k < 10; k++) for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
      const a = act[i], b = act[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < 46) { if (d < .01) { dx = 1; dy = 0; d = 1; } const push = (46 - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
    }
    act.forEach(p => groups.push([p]));
  }
  pts.forEach(p => p.t.pin.classList.remove("inclu", "lab"));
  /* zoomed in: name each pin whose label has room */
  if (s >= 3) { const boxes = act.map(p => ({x: p.x - 24, y: p.y - 56, w: 48, h: 58, p})); for (const p of act) { const w = Math.min(200, p.t.title.length * 7.4 + 18), r = {x: p.x - w / 2, y: p.y - 82, w, h: 26}; if (boxes.some(u => u.p !== p && r.x < u.x + u.w && u.x < r.x + r.w && r.y < u.y + u.h && u.y < r.y + r.h)) continue; boxes.push(r); p.t.pin.classList.add("lab"); } }
  let ci = 0;
  for (const g of groups) {
    if (g.length === 1) { const p = g[0]; p.t.pin.style.transform = `translate(${(p.x - 22).toFixed(1)}px,${(p.y - 54).toFixed(1)}px)`; continue; }
    const x = g.reduce((a, p) => a + p.x, 0) / g.length, y = g.reduce((a, p) => a + p.y, 0) / g.length;
    g.forEach(p => p.t.pin.classList.add("inclu"));
    let c = clPool[ci];
    if (!c) { c = document.createElement("button"); c.type = "button"; c.className = "cl"; c.innerHTML = "<b></b>"; $("pins").appendChild(c); clPool.push(c); }
    ci++; c.hidden = false; c.style.transform = `translate(${(x - 26).toFixed(1)}px,${(y - 26).toFixed(1)}px)`;
    const cols = g.map(p => TYPES[p.t.t].col), n = cols.length;
    c.style.background = `conic-gradient(${cols.map((col, i) => `${col} ${(i / n * 100).toFixed(1)}% ${((i + 1) / n * 100).toFixed(1)}%`).join(",")})`;
    c.querySelector("b").textContent = g.length;
    c.setAttribute("aria-label", `${g.length} tips here: ${g.map(p => p.t.title).join(", ")}. Zoom in`);
    const wx = g.reduce((a, p) => a + WX(p.t.ll[0]), 0) / g.length, wy = g.reduce((a, p) => a + WY(p.t.ll[1]), 0) / g.length;
    c.onclick = () => { if (M.dragged) return; fly(Math.max(M.k * 1.6, 4.2 / M.b), wx, wy); };
  }
  pts.filter(p => p.t.pin.classList.contains("dim")).forEach(p => { p.t.pin.style.transform = `translate(${(p.x - 22).toFixed(1)}px,${(p.y - 54).toFixed(1)}px)`; });
  for (let i = ci; i < clPool.length; i++) clPool[i].hidden = true;
}
function placeLabels(s) {
  const L = [], mini = s < .42;
  for (const r of Object.values(REG)) {
    if (!r.el) continue; r.el.hidden = !!r.open; if (r.open) continue;
    r.el.classList.toggle("mini", mini); L.push({r, x: M.tx + WX(r.ll[0]) * s, y: M.ty + WY(r.ll[1]) * s});
  }
  L.forEach(l => { l.w = l.r.el.offsetWidth || 120; l.h = l.r.el.offsetHeight || 40; l.x -= l.w / 2; l.y -= l.h / 2; });
  for (let k = 0; k < 8; k++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + 4, oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + 4;
    if (ox > 0 && oy > 0) { if (oy < ox) { const d = (a.y < b.y ? -1 : 1) * oy / 2; a.y += d; b.y -= d; } else { const d = (a.x < b.x ? -1 : 1) * ox / 2; a.x += d; b.x -= d; } }
  }
  L.forEach(l => { l.r.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`; });
}
function updateRegions() {
  let open = 0;
  for (const [k, r] of Object.entries(REG)) {
    if (!r.ll) continue;
    const n = tips.filter(t => t.r === k && !t.pending).length, p = tips.filter(t => t.r === k && t.pending).length, was = !!r.open;
    r.open = n > 0; r.count = n; if (r.open) open++;
    if (r.open && !was) addHole(r, false);
    r.ring.style.display = r.open ? "none" : "";
    r.el.classList.toggle("wait", p > 0);
    r.el.querySelector("span").textContent = p ? "Tip written. Send it from your email." : "No tips yet. Be the first to open it.";
    r.el.setAttribute("aria-label", `${r.n}: ${p ? "tip written, send it from your email" : "no tips yet. Drop the first tip to open it"}`);
  }
  $("areas").textContent = `${open} of ${AREAS} areas opened`;
  $("areabar").style.width = (open / AREAS * 100).toFixed(1) + "%";
}
function startIn(k) {
  $("region").value = k;
  $("msg").hidden = false;
  $("msg").textContent = `Your tip would be the first for ${REG[k].n}. Once Alex approves it, that part of the map opens for everyone.`;
  goTo($("form"), () => $("place").focus({preventScroll: true}));
}
function makePin(t) {
  const T = TYPES[t.t], b = document.createElement("button"); b.type = "button";
  b.className = "pin" + (t.pending ? " pending" : ""); b.style.setProperty("--cc", T.col);
  b.innerHTML = `<span class="head">${art(T.c, T.col)}</span><span class="ptag"></span>`;
  const tag = b.querySelector(".ptag"), note = t.note.length > 110 ? t.note.slice(0, 107).replace(/\s+\S*$/, "") + "..." : t.note;
  tag.innerHTML = "<b></b><span class=\"pd\"></span><span class=\"pn\"></span>";
  tag.querySelector("b").textContent = t.title + (t.pending ? " (waiting for review)" : "");
  tag.querySelector(".pd").textContent = `${T.n}, ${t.place}`; tag.querySelector(".pn").textContent = note;
  b.setAttribute("aria-label", `${T.lab}, ${T.n}: ${t.title}, ${t.place}`);
  b.onclick = () => { if (M.dragged) return; open(t.id); };
  (t.ll ? $("pins") : $("traypins")).appendChild(b); t.pin = b;
  $("tray").hidden = !$("traypins").children.length;
}

/* map gestures */
const ptrs = new Map(); let pinch = null;
mapEl.addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse" && e.button !== 0) return; if (e.target.closest(".tr-zoom,.tr-mhud,.tr-tray,.tr-sheet")) return;
  ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY});
  if (ptrs.size === 1) M.dragged = false;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = {d: Math.hypot(a.x - b.x, a.y - b.y) || 1}; }
});
mapEl.addEventListener("pointermove", e => {
  const p = ptrs.get(e.pointerId); if (!p || !M.ready) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 1) {
    if (!M.dragged && Math.hypot(p.x - p.x0, p.y - p.y0) > 6) { M.dragged = true; flyId++; try { mapEl.setPointerCapture(e.pointerId); } catch (_) {} mapEl.classList.add("grab"); }
    if (M.dragged) { M.tx += dx; M.ty += dy; clampT(); render(); }
  } else if (ptrs.size === 2 && pinch) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = mapEl.getBoundingClientRect(); M.dragged = true; flyId++;
    M.tx += dx / 2; M.ty += dy / 2; zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / pinch.d); pinch.d = d;
  }
});
const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { mapEl.classList.remove("grab"); setTimeout(() => { M.dragged = false; }, 0); } };
mapEl.addEventListener("pointerup", up); mapEl.addEventListener("pointercancel", up);
let hintT;
mapEl.addEventListener("wheel", e => {
  if (!M.ready) return;
  if (!(e.ctrlKey || e.metaKey)) { $("hint").hidden = false; clearTimeout(hintT); hintT = setTimeout(() => $("hint").hidden = true, 1400); return; }
  e.preventDefault(); flyId++; const r = mapEl.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(Math.max(-.6, Math.min(.6, -e.deltaY * .01))));
}, {passive: false});
mapEl.addEventListener("dblclick", e => { if (e.target.closest("button,.tr-mhud,.tr-tray,.tr-sheet")) return; const r = mapEl.getBoundingClientRect(), s = M.b * M.k; fly(M.k * 2, (e.clientX - r.left - M.tx) / s, (e.clientY - r.top - M.ty) / s); });
mapEl.addEventListener("keydown", e => {
  if (e.target !== mapEl || !M.ready) return; const c = center(), s = M.b * M.k, step = 90 / s;
  const act = {ArrowLeft: () => setK(M.k, c[0] - step, c[1]), ArrowRight: () => setK(M.k, c[0] + step, c[1]), ArrowUp: () => setK(M.k, c[0], c[1] - step), ArrowDown: () => setK(M.k, c[0], c[1] + step), "+": () => fly(M.k * 2, c[0], c[1]), "=": () => fly(M.k * 2, c[0], c[1]), "-": () => fly(M.k / 2, c[0], c[1]), "0": () => fly(1, 1000, 394.5)}[e.key];
  if (act) { e.preventDefault(); act(); }
});
$("zin").onclick = () => { const c = center(); fly(M.k * 2, c[0], c[1]); };
$("zout").onclick = () => { const c = center(); fly(M.k / 2, c[0], c[1]); };
$("zall").onclick = () => fly(1, 1000, 394.5);
$("mtog").onclick = () => { const open = $("mmore").hidden; $("mmore").hidden = !open; $("mtog").setAttribute("aria-expanded", open); };
function setView(v) {
  view = v; $("vreef").setAttribute("aria-pressed", v === "reef"); $("vmap").setAttribute("aria-pressed", v === "map");
  scene.hidden = v !== "reef"; mapEl.hidden = v !== "map";
  if (v === "map") { loadWorld(); mapSize(); render(); } else layout();
  if (sel) open(sel);
}
$("vreef").onclick = () => setView("reef"); $("vmap").onclick = () => setView("map");

/* filters and list */
let regSig = "";
function chips() {
  if (!$("ftype").querySelector(".kchip")) {
    $("ftype").insertAdjacentHTML("beforeend", Object.entries(TYPES).map(([k, v]) => `<button type="button" class="kchip" data-k="${k}">${art(v.c, v.col)}${v.lab}: ${v.n}</button>`).join(""));
    $("ftype").querySelectorAll(".kchip").forEach(b => b.onclick = () => toggle(fType, b.dataset.k));
  }
  const regs = Object.entries(REG).filter(([k, r]) => r.open || (!r.ll && tips.some(t => t.r === k && !t.pending)));
  for (const k of [...fReg]) if (!regs.some(([kk]) => kk === k)) fReg.delete(k);
  const sig = regs.map(([k, r]) => k + (r.count || "")).join();
  if (sig !== regSig) {
    regSig = sig;
    $("freg").innerHTML = "<b>Where</b>" + regs.map(([k, v]) => `<button type="button" class="kchip plain" data-k="${k}">${v.n}</button>`).join("");
    $("freg").querySelectorAll(".kchip").forEach(b => b.onclick = () => toggle(fReg, b.dataset.k));
  }
  $("ftype").querySelectorAll(".kchip").forEach(b => b.setAttribute("aria-pressed", fType.has(b.dataset.k)));
  $("freg").querySelectorAll(".kchip").forEach(b => b.setAttribute("aria-pressed", fReg.has(b.dataset.k)));
}
function toggle(set, k) { set.has(k) ? set.delete(k) : set.add(k); refresh(); }
function card(t) {
  const T = TYPES[t.t], ext = outside(t.link);
  return `<div class="tcard">${art(T.c, T.col)}<div><h3><button type="button" data-id="${esc(t.id)}">${esc(t.title)}</button></h3><span class="where">${esc(T.n)}, ${esc(t.place)}</span></div><p>${esc(t.note)}</p>`
    + (t.link ? `<a href="${esc(t.link)}"${ext ? ' rel="noopener" target="_blank"' : ""}>${esc(linkText(t))}</a>` : "")
    + `<span class="credit">${esc(t.by || "From a DiveFolk diver")}</span></div>`;
}
function refresh() {
  updateRegions(); chips();
  const vis = tips.filter(t => !t.pending && shown(t));
  tips.forEach(t => { const off = !shown(t); for (const e of [t.el, t.pin]) { e.classList.toggle("dim", off); e.tabIndex = off ? -1 : 0; } });
  $("count").textContent = `${vis.length} ${vis.length === 1 ? "tip" : "tips"} on the reef`;
  $("listnote").textContent = fType.size || fReg.size ? "Filtered. Tap a chip again to clear it." : "The same tips as the reef and map, for a quick scan.";
  $("list").innerHTML = vis.length ? vis.map(card).join("") : `<p>No tips match those filters yet.</p>`;
  $("list").querySelectorAll("h3 button").forEach(c => c.onclick = () => {
    const t = find(c.dataset.id); goTo(stageWrap); open(t.id);
    if (view === "map" && t.ll) fly(Math.max(M.k, 4.2 / M.b), WX(t.ll[0]), WY(t.ll[1]));
  });
  render();
}

/* detail card */
function relBtn(o) { const T = TYPES[o.t]; return `<button type="button" data-id="${esc(o.id)}">${art(T.c, T.col)}${esc(o.title)}</button>`; }
function open(id) {
  const t = find(id); if (!t) return;
  for (const o of tips) { o.el.classList.remove("sel"); o.pin.classList.remove("sel"); }
  sel = id; t.el.classList.add("sel"); t.pin.classList.add("sel");
  const T = TYPES[t.t];
  $("skind").innerHTML = art(T.c, T.col) + "<span></span>";
  $("skind").querySelector("span").textContent = `${T.n} (${T.lab.toLowerCase()}), ${t.place}`;
  $("stitle").textContent = t.title; $("snote").textContent = t.note;
  const kids = tips.filter(o => o.in === t.id && !o.pending), par = t.in && find(t.in);
  $("srel").hidden = !kids.length && !par;
  $("srel").innerHTML = par ? `<span>Part of</span>${relBtn(par)}` : kids.length ? `<span>Here</span>${kids.map(relBtn).join("")}` : "";
  $("srel").querySelectorAll("button").forEach(b => b.onclick = () => open(b.dataset.id));
  $("slinkp").hidden = !t.link;
  if (t.link) {
    const a = $("slink"); a.href = t.link; a.textContent = linkText(t);
    if (outside(t.link)) { a.target = "_blank"; a.rel = "noopener"; } else { a.removeAttribute("target"); a.removeAttribute("rel"); }
  }
  $("sby").textContent = t.pending ? "Waiting for review. Only you can see this, and only until you leave the page." : (t.by || "From a DiveFolk diver");
  sheet.hidden = false;
}
function close() { for (const o of tips) { o.el.classList.remove("sel"); o.pin.classList.remove("sel"); } sel = null; sheet.hidden = true; }
$("close").onclick = close;
document.addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.hidden) close(); });
$("bubble").onclick = () => {
  const t = find(sel); if (!t || reduce) return;
  const el = view === "map" ? t.pin : t.el, r = el.getBoundingClientRect(), s = $("stage").getBoundingClientRect();
  for (let i = 0; i < 7; i++) { const b = document.createElement("span"); b.className = "bub"; b.style.left = (r.left - s.left + r.width / 2 + (i - 3) * 7) + "px"; b.style.top = (r.top - s.top + 6) + "px"; b.style.animationDelay = (i * .09) + "s"; $("stage").appendChild(b); setTimeout(() => b.remove(), 2400); }
};
if (reduce) $("bubble").hidden = true;
$("pause").onclick = () => { paused = !paused; $("pause").textContent = paused ? "Let them swim" : "Pause the reef"; };
if (reduce) $("pause").hidden = true;
$("goform").onclick = e => { e.preventDefault(); goTo($("form"), () => $("place").focus({preventScroll: true})); };

/* drop a tip: opens the diver's own email app with the tip filled in, addressed to hello@divefolk.com */
$("pick").insertAdjacentHTML("beforeend", Object.entries(TYPES).map(([k, v]) => `<label><input type="radio" name="trkind" value="${k}" ${k === "site" ? "checked" : ""}>${art(v.c, v.col)}<span>${v.lab}<br>${v.n}</span></label>`).join(""));
$("region").innerHTML = `<option value="" selected disabled>Pick an area</option>` + Object.entries(REG).filter(([k, v]) => v.ll).map(([k, v]) => `<option value="${k}">${esc(v.n)}</option>`).join("") + `<option value="any">Anywhere (travel companies, general tips)</option>`;
$("form").addEventListener("submit", e => {
  e.preventDefault();
  const v = id => $(id).value.trim(), r = $("region").value, kind = (document.querySelector("input[name=trkind]:checked") || {}).value;
  const pub = (document.querySelector("input[name=trpub]:checked") || {}).value;
  const say = s => { $("msg").textContent = s; $("msg").hidden = false; };
  if (!r || !kind || !v("place") || !v("title") || !v("note") || !pub) return say("Please pick a kind of tip and fill in where, the area, a title and your tip.");
  const T = TYPES[kind], R = REG[r], first = R.ll && !R.open;
  const body = [
    "Tip for the DiveFolk Tip Reef", "",
    "Kind: " + T.n + " (" + T.lab.toLowerCase() + ")",
    "Where: " + v("place"), "Area: " + R.n,
    "Title: " + v("title"), "Tip: " + v("note"),
    "Website: " + (v("web") || "none"),
    "First name: " + (v("by") || "not given"),
    "Publish with my first name? " + pub].join("\n");
  location.href = "mailto:hello@divefolk.com?subject=" + encodeURIComponent("Tip Reef: " + v("title")) + "&body=" + encodeURIComponent(body);
  /* show it on this screen only, see-through, so the diver sees where it would go */
  const a = R.ll;
  const t = {id: "u" + (uid++), t: kind, r, title: v("title"), place: v("place"), note: v("note"), pending: true, ph: Math.random() * 6,
    ll: a ? [a[0] + (Math.random() - .5) * R.rx * .6, a[1] + (Math.random() - .5) * R.ry * .6] : null};
  tips.push(t); make(t);
  if (T.plant) t.el.classList.add("grow"); else { t.dir = Math.random() < .5 ? 1 : -1; t.sp = 16; t.x = t.dir > 0 ? -170 : W + 20; }
  layout(); refresh();
  say("Your email app should open with your tip filled in. Press Send there to get it to Alex, who reads every tip before it joins the reef. "
    + (first ? `It would be the first for ${R.n}, so approving it opens that part of the map. ` : "")
    + "If no email opened, send your tip to hello@divefolk.com. Your " + T.lab.toLowerCase() + " shows see-through here until you leave the page.");
  $("form").reset();
});

/* start */
stageWrap.hidden = false; $("nojs").hidden = true; $("form").hidden = false;
drawMap(); tips.forEach(make); refresh(); layout();
new ResizeObserver(layout).observe(scroller);
new ResizeObserver(() => { if (view === "map") mapSize(); }).observe(mapEl);
if (!reduce) for (let i = 0; i < 10; i++) { const b = document.createElement("span"); b.className = "amb"; b.style.left = (5 + i * 9.5) + "%"; b.style.animationDelay = (-i * 1.3) + "s"; b.style.animationDuration = (7 + i % 4 * 2) + "s"; b.setAttribute("aria-hidden", "true"); reef.insertBefore(b, layer); }
requestAnimationFrame(loop);
})();
