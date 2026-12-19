// Patchwork Ace II — HUD instruments and the four authored panels:
// contract board, farm map with crop inspection cards, day ledger, menu.
import { CROPS, FARMS, CONTRACTS, WEATHERS, CALENDAR, ACHIEVEMENTS, UPGRADES, clamp } from "./data.js";
import { rr } from "./art.js";

export const INK = "#17352e", CREAM = "#fff8e8", GOLD = "#ffb81e", TEAL = "#1f7a72";
export function font(ctx, size, weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
}
export function panel(ctx, x, y, w, h, r = 20) {
  ctx.save();
  ctx.shadowColor = "rgba(24,48,38,0.38)";
  ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#fffdf4"); g.addColorStop(1, "#ffefc9");
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(146,104,44,0.55)"; ctx.lineWidth = 2;
  rr(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.4;
  rr(ctx, x + 5, y + 5, w - 10, h - 10, r - 4); ctx.stroke();
  ctx.restore();
}
export function button(ctx, state, id, x, y, w, h, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w &&
                state.mouse.y >= y && state.mouse.y <= y + h;
  state.buttons.push({ id, x, y, w, h });
  ctx.save();
  ctx.shadowColor = "rgba(24,48,38,0.35)"; ctx.shadowBlur = hover ? 16 : 9;
  ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.ghost) { g.addColorStop(0, "rgba(255,253,244,0.96)"); g.addColorStop(1, "rgba(255,238,196,0.96)"); }
  else if (opts.teal) { g.addColorStop(0, "#2a9a8c"); g.addColorStop(1, "#17665c"); }
  else { g.addColorStop(0, "#ffc93e"); g.addColorStop(1, "#f0960a"); }
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.ghost ? "rgba(146,104,44,0.7)" : "rgba(120,70,0,0.45)";
  ctx.lineWidth = 2; rr(ctx, x + 1, y + 1, w - 2, h - 2, h / 2); ctx.stroke();
  ctx.fillStyle = opts.teal ? "#ffffff" : INK;
  font(ctx, opts.size || 19, 900);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return hover;
}
function bar(ctx, x, y, w, h, frac, colA, colB) {
  ctx.fillStyle = "rgba(23,53,46,0.16)";
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  const fw = Math.max(h, w * clamp(frac, 0, 1));
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, colA); g.addColorStop(1, colB);
  ctx.fillStyle = g;
  rr(ctx, x, y, fw, h, h / 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  rr(ctx, x + 2, y + 2, fw - 4, h * 0.38, h / 2); ctx.fill();
}
function chip(ctx, x, y, text, bg, fg = "#fff", size = 14) {
  font(ctx, size, 900);
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, size + 13, (size + 13) / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + (size + 13) / 2 + 1);
  return w;
}
export function weatherIcon(ctx, x, y, kind, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "#ffb81e";
  ctx.beginPath(); ctx.arc(-6, -4, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = "#ffb81e"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(-6 + Math.cos(a) * 12, -4 + Math.sin(a) * 12);
    ctx.lineTo(-6 + Math.cos(a) * 16, -4 + Math.sin(a) * 16);
    ctx.stroke();
  }
  if (kind !== "sun") {
    ctx.fillStyle = "#ffffff";
    for (const [px, py, r] of [[6, 4, 10], [16, 6, 8], [-2, 7, 8]]) {
      ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "rgba(170,205,235,0.8)";
    ctx.beginPath(); ctx.ellipse(7, 11, 14, 5, 0, 0, Math.PI); ctx.fill();
  }
  if (kind === "wind" || kind === "gust") {
    ctx.strokeStyle = TEAL; ctx.lineWidth = 2.6;
    for (const dy of [16, 22]) {
      ctx.beginPath(); ctx.moveTo(-14, dy); ctx.quadraticCurveTo(2, dy - 5, 16, dy); ctx.stroke();
    }
  }
  ctx.restore();
}
export function calendarStrip(ctx, state, x, y, w) {
  const day = state.day;
  const cell = w / 14;
  for (let i = 0; i < 14; i++) {
    const d = CALENDAR[(day - 1 + i) % 28];
    const cx = x + i * cell;
    const today = i === 0;
    ctx.fillStyle = today ? GOLD : "rgba(255,253,244,0.92)";
    rr(ctx, cx + 2, y, cell - 4, 46, 9); ctx.fill();
    ctx.strokeStyle = today ? "#b96e00" : "rgba(146,104,44,0.4)";
    ctx.lineWidth = today ? 2.4 : 1.2;
    rr(ctx, cx + 2, y, cell - 4, 46, 9); ctx.stroke();
    ctx.fillStyle = INK; ctx.textAlign = "center";
    font(ctx, 13, 900); ctx.fillText(`D${d.day}`, cx + cell / 2, y + 15);
    weatherIcon(ctx, cx + cell / 2 - 3, y + 31, WEATHERS[d.weather].icon, 0.52);
    if (d.event) {
      ctx.fillStyle = "#c0392b";
      ctx.beginPath(); ctx.arc(cx + cell - 9, y + 9, 4, 0, 7); ctx.fill();
    }
  }
}

// ---- in-flight HUD --------------------------------------------------------
function gauge(ctx, x, y, r, label, value, unit, frac, needle) {
  ctx.save();
  ctx.shadowColor = "rgba(10,30,26,0.45)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 4, x, y, r);
  g.addColorStop(0, "#2c5a50"); g.addColorStop(1, "#122e28");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "#d9b96a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r - 2, 0, 7); ctx.stroke();
  // lit arc
  ctx.strokeStyle = "#7ee2a8"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x, y, r - 10, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * clamp(frac, 0, 1)); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16));
    ctx.lineTo(x + Math.cos(a) * (r - 21), y + Math.sin(a) * (r - 21));
    ctx.stroke();
  }
  // needle
  const na = Math.PI * 0.75 + Math.PI * 1.5 * clamp(needle, 0, 1);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * (r - 15), y + Math.sin(na) * (r - 15)); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffe9a8"; ctx.textAlign = "center";
  font(ctx, 10, 900); ctx.fillText(label, x, y - r * 0.42);
  font(ctx, 19, 900); ctx.fillStyle = "#ffffff";
  ctx.fillText(value, x, y + r * 0.52);
  font(ctx, 9, 800); ctx.fillStyle = "rgba(255,233,168,0.85)";
  ctx.fillText(unit, x, y + r * 0.74);
  ctx.restore();
}

export function drawHUD(ctx, state) {
  const { W, H } = state;
  const c = state.contract, farm = FARMS[c.farm], crop = CROPS[c.crop];
  const weather = WEATHERS[state.weather];
  // top-left: active contract card
  panel(ctx, 18, 16, 330, 118, 18);
  ctx.fillStyle = crop.hue;
  rr(ctx, 34, 32, 54, 54, 12); ctx.fill();
  ctx.strokeStyle = crop.deep; ctx.lineWidth = 2.4;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(34 + i * 13.5, 34); ctx.lineTo(34 + i * 13.5, 84); ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(61, 59, 12, 0, 7); ctx.fill();
  ctx.fillStyle = crop.deep; font(ctx, 17, 900); ctx.textAlign = "center";
  ctx.fillText(crop.name[0], 61, 65);
  ctx.textAlign = "left"; ctx.fillStyle = INK;
  font(ctx, 21, 900); ctx.fillText(farm.name, 100, 44);
  font(ctx, 14.5, 750); ctx.fillStyle = "#5a6b60";
  ctx.fillText(`${crop.name} · ${farm.acres} acres · for ${farm.farmer}`, 100, 66);
  chip(ctx, 100, 76, `CONTRACT ${c.id + 1}/18`, TEAL, "#fff", 12);
  chip(ctx, 232, 76, `GRADE ${c.grade}`, "#8a5a10", "#fff", 12);
  // gate pips
  for (let i = 0; i < 10; i++) {
    const gx = 36 + i * 31, gy = 112;
    ctx.fillStyle = state.gates[i] && state.gates[i].done ? "#37b34d"
      : i === state.nextGate ? GOLD : "rgba(23,53,46,0.18)";
    ctx.beginPath(); ctx.arc(gx, gy, 10.5, 0, 7); ctx.fill();
    ctx.strokeStyle = i === state.nextGate ? "#b96e00" : "rgba(23,53,46,0.3)";
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff"; font(ctx, 11, 900); ctx.textAlign = "center";
    ctx.fillText(state.gates[i] && state.gates[i].done ? "✓" : String(i + 1), gx, gy + 4);
  }
  ctx.textAlign = "left";
  // top-centre: day / weather / market ticker
  panel(ctx, W / 2 - 252, 16, 504, 64, 32);
  weatherIcon(ctx, W / 2 - 206, 48, weather.icon, 1.05);
  ctx.fillStyle = INK; font(ctx, 19, 900);
  ctx.fillText(`Day ${state.day} · ${weather.name}`, W / 2 - 172, 44);
  font(ctx, 13.5, 750); ctx.fillStyle = "#5a6b60";
  const best = CROPS[CALENDAR[state.day - 1].bestCrop];
  ctx.fillText(`Best today: ${best.name} ${best.price + 14}c · spray now · wind ${weather.wind === 0 ? "calm" : Math.round(weather.wind * 22) + " kt"}`, W / 2 - 172, 66);
  chip(ctx, W / 2 + 138, 30, `PAY ×${weather.pay.toFixed(2)}`, "#c0392b", "#fff", 12.5);
  // top-right: coins + coverage
  panel(ctx, W - 268, 16, 250, 118, 18);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(W - 232, 48, 16, 0, 7); ctx.fill();
  ctx.strokeStyle = "#b96e00"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = "#8a5a10"; font(ctx, 17, 900); ctx.textAlign = "center";
  ctx.fillText("c", W - 232, 54);
  ctx.textAlign = "left"; ctx.fillStyle = INK; font(ctx, 26, 900);
  ctx.fillText(state.coins.toLocaleString("en-US"), W - 206, 57);
  font(ctx, 12, 850); ctx.fillStyle = "#5a6b60";
  ctx.fillText("COINS", W - 206, 76);
  chip(ctx, W - 118, 34, state.mode === "endless" ? "ENDLESS" : `RATING ${state.liveRating}`, TEAL, "#fff", 12.5);
  ctx.fillStyle = INK; font(ctx, 14, 900); ctx.textAlign = "left";
  ctx.fillText(`Coverage ${Math.round(state.coverage)}%`, W - 248, 104);
  bar(ctx, W - 140, 94, 104, 13, state.coverage / 100, "#37b34d", "#a8e063");
  // bottom-left instruments: altitude, speed, heading
  gauge(ctx, 76, H - 82, 58, "ALTITUDE", String(Math.round(state.plane.alt * 12)), "FEET", state.plane.alt / 42, state.plane.alt / 42);
  gauge(ctx, 196, H - 82, 58, "AIRSPEED", String(Math.round(state.plane.speed * 2.1)), "KNOTS", state.plane.speed / 78, state.plane.speed / 78);
  gauge(ctx, 316, H - 82, 58, "HEADING", `${String(Math.round((state.heading % 360 + 360) % 360)).padStart(3, "0")}°`, state.headingLabel, 0.72, ((state.heading % 360 + 360) % 360) / 360);
  // bottom-right: spray tank + next gate arrow card
  panel(ctx, W - 292, H - 140, 274, 122, 18);
  ctx.textAlign = "left";
  ctx.fillStyle = INK; font(ctx, 15, 900);
  ctx.fillText(state.spraying ? "SPRAYING — mist on" : "SPRAY TANK", W - 272, H - 112);
  bar(ctx, W - 272, H - 102, 234, 17, state.tank / state.tankMax, "#2f9fd8", "#9fe8ff");
  font(ctx, 13, 800); ctx.fillStyle = "#5a6b60";
  ctx.fillText(`${Math.round(state.tank)} / ${state.tankMax} L · hold SPACE`, W - 272, H - 66);
  ctx.fillStyle = INK; font(ctx, 15, 900);
  const ng = state.gates[state.nextGate];
  ctx.fillText(ng ? `Gate ${ng.n} of 10 · ${Math.max(0, Math.round(ng.dist - state.dist))} m ahead` : "Contract complete!", W - 272, H - 40);
  // bottom-centre control hint
  ctx.fillStyle = "rgba(18,46,40,0.72)";
  rr(ctx, W / 2 - 268, H - 46, 536, 34, 17); ctx.fill();
  ctx.fillStyle = "#fff8e8"; font(ctx, 14.5, 800); ctx.textAlign = "center";
  ctx.fillText("← → bank · ↑ ↓ climb / sink · SPACE spray · P pause · H help", W / 2, H - 24);
  ctx.textAlign = "left";
  // off-centre next-gate arrow
  if (ng && state.mode === "fly") {
    const dx = ng.x - state.plane.x;
    if (Math.abs(dx) > 9) {
      const dir = Math.sign(dx);
      ctx.fillStyle = GOLD;
      ctx.save();
      ctx.translate(W / 2 + dir * 330, H * 0.42 + Math.sin(state.t * 4) * 6);
      ctx.beginPath();
      ctx.moveTo(dir * 26, 0); ctx.lineTo(-dir * 14, -17); ctx.lineTo(-dir * 14, 17);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#b96e00"; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
    }
  }
}

// ---- menu / cover ---------------------------------------------------------
// The cover is a flight scene first: title and quantified strip top-left,
// the plane banking through its gate centre-frame, and only a compact
// translucent menu card bottom-right so the flying owns the picture.
export function drawMenu(ctx, state) {
  const { W, H } = state;
  ctx.save();
  ctx.shadowColor = "rgba(18,46,40,0.5)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "left";
  font(ctx, 25, 900);
  ctx.fillText("✈  A CROP-DUSTING FLIGHT OVER THE QUILT FIELDS", 42, 58);
  font(ctx, 88, 900);
  ctx.fillText("PATCHWORK", 38, 140);
  ctx.fillStyle = GOLD;
  ctx.fillText("ACE II", 38, 224);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = "rgba(18,46,40,0.80)";
  rr(ctx, 42, 244, 618, 42, 21); ctx.fill();
  ctx.fillStyle = "#fff8e8"; font(ctx, 19.5, 900);
  ctx.fillText("36 Farms · 180 Spray Gates · 18 Crop Contracts · 8 Weathers", 62, 271);
  ctx.restore();
  // compact translucent menu card, bottom-right
  const mx = W - 322, my = H - 408, mw = 282, mh = 348;
  ctx.save();
  ctx.shadowColor = "rgba(18,46,40,0.4)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = "rgba(255,248,232,0.88)";
  rr(ctx, mx, my, mw, mh, 22); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(146,104,44,0.6)"; ctx.lineWidth = 2;
  rr(ctx, mx + 1, my + 1, mw - 2, mh - 2, 22); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = INK; ctx.textAlign = "center";
  font(ctx, 22, 900); ctx.fillText("Today's flying", mx + mw / 2, my + 38);
  font(ctx, 13.5, 750); ctx.fillStyle = "#5a6b60";
  const c = state.contract, farm = FARMS[c.farm];
  ctx.fillText(`Day ${state.day} · ${WEATHERS[state.weather].name} · ${farm.name}`, mx + mw / 2, my + 62);
  button(ctx, state, "fly", mx + 24, my + 78, mw - 48, 54, "▶  FLY CONTRACT", { size: 20 });
  button(ctx, state, "contracts", mx + 24, my + 144, mw - 48, 46, "Contract Board · 18", { ghost: true, size: 17 });
  button(ctx, state, "map", mx + 24, my + 200, mw - 48, 46, "Farm Map · 36 farms", { ghost: true, size: 17 });
  button(ctx, state, "endless", mx + 24, my + 256, mw - 48, 46, "Endless Sky", { teal: true, size: 17 });
  button(ctx, state, "help", mx + 24, my + 310, 112, 30, "Help", { ghost: true, size: 14 });
  button(ctx, state, "sound", mx + mw - 136, my + 310, 112, 30, state.sound ? "♪ Sound on" : "♪ Sound off", { ghost: true, size: 14 });
  ctx.textAlign = "left";
  // bottom depth strip
  ctx.fillStyle = "rgba(18,46,40,0.84)";
  ctx.fillRect(0, H - 44, W, 44);
  ctx.fillStyle = "#ffe9a8"; font(ctx, 18, 900); ctx.textAlign = "center";
  ctx.fillText("36 NAMED FARMS  ·  12 CROPS  ·  24 LANDMARKS  ·  28-DAY SEASON  ·  6 UPGRADES  ·  8 ACHIEVEMENTS  ·  ENDLESS MODE", W / 2, H - 16);
  ctx.textAlign = "left";
}

// ---- contract board -------------------------------------------------------
export function drawContracts(ctx, state) {
  const { W, H } = state;
  dim(ctx, W, H);
  panel(ctx, 56, 34, W - 112, H - 68, 26);
  ctx.fillStyle = INK; font(ctx, 36, 900);
  ctx.fillText("Contract Board", 92, 88);
  font(ctx, 16, 750); ctx.fillStyle = "#5a6b60";
  ctx.fillText("18 contracts · 10 spray gates each · 180 gates in the season book", 92, 116);
  const best = CROPS[CALENDAR[state.day - 1].bestCrop];
  chip(ctx, 92, 128, `BEST TODAY: ${best.name} ${best.price + 14}c — spray it now`, "#c0392b", "#fff", 14);
  chip(ctx, 560, 128, `DAY ${state.day} · ${WEATHERS[state.weather].name.toUpperCase()} · PAY ×${WEATHERS[state.weather].pay.toFixed(2)}`, TEAL, "#fff", 14);
  calendarStrip(ctx, state, 92, 166, W - 184);
  // six cards, page by selected group
  const page = Math.floor(state.selected / 6);
  for (let i = 0; i < 6; i++) {
    const c = CONTRACTS[page * 6 + i];
    const farm = FARMS[c.farm], crop = CROPS[c.crop];
    const x = 92 + (i % 3) * 372, y = 232 + Math.floor(i / 3) * 176;
    const sel = c.id === state.selected;
    const done = state.completed.has(c.id);
    ctx.save();
    ctx.shadowColor = "rgba(24,48,38,0.28)"; ctx.shadowBlur = sel ? 20 : 10; ctx.shadowOffsetY = 5;
    ctx.fillStyle = done ? "#e6f2df" : "#ffffff";
    rr(ctx, x, y, 348, 156, 18); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = sel ? GOLD : "rgba(146,104,44,0.45)";
    ctx.lineWidth = sel ? 4 : 1.6;
    rr(ctx, x + 1, y + 1, 346, 154, 18); ctx.stroke();
    ctx.restore();
    state.buttons.push({ id: `contract:${c.id}`, x, y, w: 348, h: 156 });
    // crop swatch with rows
    ctx.fillStyle = crop.hue; rr(ctx, x + 16, y + 16, 76, 76, 13); ctx.fill();
    ctx.strokeStyle = crop.deep; ctx.lineWidth = 2.6;
    for (let k = 1; k < 5; k++) {
      ctx.beginPath(); ctx.moveTo(x + 16 + k * 15.2, y + 19); ctx.lineTo(x + 16 + k * 15.2, y + 89); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath(); ctx.arc(x + 54, y + 54, 17, 0, 7); ctx.fill();
    ctx.fillStyle = crop.deep; font(ctx, 22, 900); ctx.textAlign = "center";
    ctx.fillText(crop.name[0], x + 54, y + 62);
    ctx.textAlign = "left";
    ctx.fillStyle = INK; font(ctx, 21, 900);
    ctx.fillText(farm.name, x + 106, y + 40);
    font(ctx, 13.5, 750); ctx.fillStyle = "#5a6b60";
    ctx.fillText(`${crop.name} · ${farm.acres} acres · ${c.note}`, x + 106, y + 63);
    ctx.fillText(`for ${farm.farmer} · coverage ${Math.round(state.farmCoverage[c.farm])}%`, x + 106, y + 85);
    chip(ctx, x + 16, y + 106, `10 GATES`, TEAL, "#fff", 12.5);
    chip(ctx, x + 112, y + 106, `GRADE ${c.grade}`, "#8a5a10", "#fff", 12.5);
    ctx.fillStyle = INK; font(ctx, 23, 900); ctx.textAlign = "right";
    ctx.fillText(done ? "✓ DONE" : `${c.pay}c`, x + 328, y + 128);
    ctx.textAlign = "left";
    if (!done) {
      font(ctx, 12.5, 800); ctx.fillStyle = "#5a6b60"; ctx.textAlign = "right";
      ctx.fillText(`+${c.bonus}c clean bonus`, x + 328, y + 146);
      ctx.textAlign = "left";
    }
  }
  // upgrade shop strip: six one-time buys, paid from banked coins
  ctx.fillStyle = INK; font(ctx, 14.5, 900); ctx.textAlign = "left";
  ctx.fillText(`Upgrades · ${state.coins.toLocaleString("en-US")}c banked`, 92, 590);
  UPGRADES.forEach((u, i) => {
    const x = 92 + i * 186, y = 598;
    const owned = state.upgrades.has(i);
    const afford = state.coins >= u.cost;
    state.buttons.push({ id: `upgrade:${i}`, x, y, w: 176, h: 40 });
    ctx.fillStyle = owned ? "#dff2d8" : afford ? "#ffffff" : "rgba(255,255,255,0.55)";
    rr(ctx, x, y, 176, 40, 12); ctx.fill();
    ctx.strokeStyle = owned ? "#37b34d" : "rgba(146,104,44,0.5)";
    ctx.lineWidth = owned ? 2.4 : 1.4;
    rr(ctx, x + 1, y + 1, 174, 38, 12); ctx.stroke();
    ctx.fillStyle = INK; font(ctx, 13, 900);
    ctx.fillText(owned ? `✓ ${u.name}` : u.name, x + 10, y + 17);
    font(ctx, 11, 800); ctx.fillStyle = "#5a6b60";
    ctx.fillText(owned ? u.desc : `${u.cost}c · ${u.desc}`, x + 10, y + 33);
  });
  // footer: paging + actions
  button(ctx, state, "page", 92, H - 70, 210, 44, `Contracts ${page * 6 + 1}–${page * 6 + 6} ▸`, { ghost: true, size: 16 });
  button(ctx, state, "map", 318, H - 70, 190, 44, "Farm Map", { ghost: true, size: 16 });
  button(ctx, state, "menu", 524, H - 70, 150, 44, "← Menu", { ghost: true, size: 16 });
  const sel = CONTRACTS[state.selected];
  button(ctx, state, "fly", W - 430, H - 74, 338, 50,
    `▶ FLY ${FARMS[sel.farm].name.toUpperCase()} · ${sel.pay}c`, { size: 19 });
}

function dim(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(16,42,52,0.42)");
  g.addColorStop(1, "rgba(16,46,34,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// ---- farm map + crop inspection cards -------------------------------------
export function drawMap(ctx, state) {
  const { W, H } = state;
  dim(ctx, W, H);
  panel(ctx, 44, 28, W - 88, H - 56, 26);
  ctx.fillStyle = INK; font(ctx, 34, 900);
  ctx.fillText("The Quilt Fields — 36 Farms", 80, 80);
  font(ctx, 15.5, 750); ctx.fillStyle = "#5a6b60";
  ctx.fillText("Coverage % and moisture % persist overnight.", 80, 106);
  chip(ctx, 920, 52, `SEASON COVERAGE ${Math.round(state.seasonCoverage)}%`, TEAL, "#fff", 14);
  // 6x6 patchwork map
  const mx = 80, my = 126, cell = 86, gap = 5;
  for (const farm of FARMS) {
    const crop = CROPS[farm.crop];
    const x = mx + farm.col * (cell + gap), y = my + farm.row * (cell * 0.78 + gap);
    const cov = state.farmCoverage[farm.id];
    const moist = state.farmMoisture[farm.id];
    ctx.fillStyle = crop.hue;
    rr(ctx, x, y, cell, cell * 0.78, 10); ctx.fill();
    // crop rows
    ctx.strokeStyle = crop.deep; ctx.globalAlpha = 0.55; ctx.lineWidth = 2.2;
    for (let k = 1; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(x + k * cell / 5, y + 3);
      ctx.lineTo(x + k * cell / 5, y + cell * 0.78 - 3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // coverage sheen from the bottom
    if (cov > 2) {
      ctx.fillStyle = "rgba(160,235,255,0.5)";
      const hh = (cell * 0.78) * cov / 100;
      rr(ctx, x, y + cell * 0.78 - hh, cell, hh, 8); ctx.fill();
    }
    ctx.strokeStyle = farm.id === state.contract.farm ? GOLD : "rgba(34,84,32,0.65)";
    ctx.lineWidth = farm.id === state.contract.farm ? 3.6 : 1.6;
    rr(ctx, x + 1, y + 1, cell - 2, cell * 0.78 - 2, 10); ctx.stroke();
    // labels: name, coverage, moisture
    ctx.fillStyle = "rgba(18,46,40,0.82)";
    rr(ctx, x + 4, y + 4, cell - 8, 30, 7); ctx.fill();
    ctx.fillStyle = "#fff8e8"; font(ctx, 11.5, 900); ctx.textAlign = "center";
    ctx.fillText(farm.name.replace(" ", "\n").split("\n")[0], x + cell / 2, y + 17);
    font(ctx, 10.5, 800); ctx.fillStyle = "#ffe9a8";
    ctx.fillText(crop.name, x + cell / 2, y + 30);
    ctx.fillStyle = "rgba(255,253,244,0.94)";
    rr(ctx, x + 4, y + cell * 0.78 - 24, cell - 8, 20, 7); ctx.fill();
    ctx.fillStyle = INK; font(ctx, 11.5, 900);
    ctx.fillText(`${Math.round(cov)}% · 💧${Math.round(moist)}%`, x + cell / 2, y + cell * 0.78 - 10);
    ctx.textAlign = "left";
  }
  // river through the map
  ctx.strokeStyle = "rgba(70,170,220,0.42)"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const x = mx + (i / 20) * (cell * 6 + gap * 5);
    const y = my + 170 + Math.sin(i * 0.34) * 42 + i * 8;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2.6;
  ctx.stroke();
  // crop inspection cards, 12 crops in 3 columns
  const cx0 = 668, cy0 = 126;
  ctx.fillStyle = INK; font(ctx, 20, 900);
  ctx.fillText("Crop inspection cards · 12", cx0, cy0 - 14);
  CROPS.forEach((crop, i) => {
    const x = cx0 + (i % 3) * 172, y = cy0 + 8 + Math.floor(i / 3) * 104;
    ctx.fillStyle = "#ffffff";
    rr(ctx, x, y, 160, 94, 14); ctx.fill();
    ctx.strokeStyle = "rgba(146,104,44,0.45)"; ctx.lineWidth = 1.5;
    rr(ctx, x + 1, y + 1, 158, 92, 14); ctx.stroke();
    ctx.fillStyle = crop.hue; rr(ctx, x + 10, y + 10, 52, 52, 10); ctx.fill();
    ctx.strokeStyle = crop.deep; ctx.lineWidth = 2.2;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath(); ctx.moveTo(x + 10 + k * 13, y + 12); ctx.lineTo(x + 10 + k * 13, y + 60); ctx.stroke();
    }
    ctx.fillStyle = INK; font(ctx, 16.5, 900);
    ctx.fillText(crop.name, x + 70, y + 30);
    font(ctx, 12.5, 800); ctx.fillStyle = "#5a6b60";
    ctx.fillText(`${crop.price}c / bale`, x + 70, y + 49);
    ctx.fillText(`${crop.spray} spray`, x + 70, y + 66);
    bar(ctx, x + 10, y + 74, 140, 9, crop.water / 100, "#2f9fd8", "#9fe8ff");
    font(ctx, 11, 850); ctx.fillStyle = "#2c6b8a";
    ctx.fillText(`💧${crop.water}%`, x + 10, y + 70);
  });
  button(ctx, state, "contracts", 80, H - 84, 220, 48, "Contract Board", { ghost: true, size: 16 });
  button(ctx, state, "menu", 316, H - 84, 150, 48, "← Menu", { ghost: true, size: 16 });
  button(ctx, state, "fly", W - 400, H - 90, 320, 56, "▶ FLY SELECTED CONTRACT", { size: 18 });
}

// ---- day ledger / results ---------------------------------------------------
export function drawLedger(ctx, state) {
  const { W, H } = state;
  dim(ctx, W, H);
  const r = state.result;
  panel(ctx, 150, 40, W - 300, H - 80, 28);
  ctx.fillStyle = INK; ctx.textAlign = "center";
  font(ctx, 38, 900);
  ctx.fillText(r.title, W / 2, 102);
  font(ctx, 16, 750); ctx.fillStyle = "#5a6b60";
  ctx.fillText(r.subtitle, W / 2, 130);
  // medal
  const mx = 320, my = 268;
  const mg = ctx.createRadialGradient(mx - 22, my - 26, 8, mx, my, 86);
  mg.addColorStop(0, "#ffe98a"); mg.addColorStop(0.6, GOLD); mg.addColorStop(1, "#c97a0a");
  ctx.fillStyle = "#c0392b";
  ctx.beginPath();
  ctx.moveTo(mx - 34, my - 66); ctx.lineTo(mx - 8, my - 40); ctx.lineTo(mx - 30, my + 6); ctx.lineTo(mx - 52, my - 30);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx + 34, my - 66); ctx.lineTo(mx + 52, my - 30); ctx.lineTo(mx + 30, my + 6); ctx.lineTo(mx + 8, my - 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, 80, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(mx, my, 66, 0, 7); ctx.stroke();
  ctx.fillStyle = "#6e4400"; font(ctx, 64, 900);
  ctx.fillText(r.rating, mx, my + 12);
  font(ctx, 14, 900); ctx.fillText("RATING", mx, my + 42);
  drawFarmer(ctx, 320, 486, 1.15, state.t);
  chip(ctx, 226, 540, `+${Math.round(r.coverage)}% COVERAGE`, TEAL, "#fff", 15);
  // stat rows
  const rows = [
    ["Spray gates threaded", `${r.gates} / ${r.gatesTotal}`],
    ["Field coverage", `${Math.round(r.coverage)}%`],
    ["Soil moisture kept", `${Math.round(r.moisture)}% overnight`],
    ["Contract pay", `${r.pay}c`],
    ["Clean bonus", r.bonus ? `+${r.bonus}c` : "—"],
    ["Coins banked", `${state.coins.toLocaleString("en-US")}c`],
    ["Contracts finished", `${state.completed.size} / 18`],
    ["Season coverage", `${Math.round(state.seasonCoverage)}% of 36 farms`],
  ];
  let ry = 170;
  for (const [k, v] of rows) {
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    rr(ctx, 470, ry - 26, 560, 42, 12); ctx.fill();
    ctx.fillStyle = "#5a6b60"; font(ctx, 16.5, 800); ctx.textAlign = "left";
    ctx.fillText(k, 492, ry + 2);
    ctx.fillStyle = INK; font(ctx, 20, 900); ctx.textAlign = "right";
    ctx.fillText(v, 1008, ry + 2);
    ry += 44;
  }
  ctx.textAlign = "left";
  bar(ctx, 470, ry - 8, 560, 15, r.coverage / 100, "#37b34d", "#a8e063");
  // achievements row
  ctx.fillStyle = INK; font(ctx, 16, 900);
  ctx.fillText("Achievements", 470, ry + 36);
  ACHIEVEMENTS.forEach((a, i) => {
    const x = 470 + i * 71, y = ry + 46;
    const got = state.achievements.has(i);
    ctx.fillStyle = got ? GOLD : "rgba(23,53,46,0.14)";
    ctx.beginPath(); ctx.arc(x + 28, y + 21, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = got ? "#b96e00" : "rgba(23,53,46,0.3)"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = got ? "#6e4400" : "#8a968c"; font(ctx, 19, 900); ctx.textAlign = "center";
    ctx.fillText(got ? "★" : "☆", x + 28, y + 28);
    ctx.textAlign = "left";
  });
  button(ctx, state, "nextday", 470, H - 92, 250, 48, `▶ DAY ${state.day + 1} — NEXT CONTRACT`, { size: 16.5 });
  button(ctx, state, "contracts", 736, H - 92, 190, 48, "Board · 18", { ghost: true, size: 16 });
  button(ctx, state, "endless", 942, H - 92, 170, 48, "Endless", { teal: true, size: 16 });
}

// Farmer character in overalls, waving — the human in the frame.
export function drawFarmer(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(20,60,20,0.22)";
  ctx.beginPath(); ctx.ellipse(0, 62, 44, 9, 0, 0, 7); ctx.fill();
  // legs / boots
  ctx.fillStyle = "#2c5a8a";
  ctx.fillRect(-19, 18, 15, 38); ctx.fillRect(5, 18, 15, 38);
  ctx.fillStyle = "#4a3220";
  rr(ctx, -23, 52, 22, 11, 4); ctx.fill();
  rr(ctx, 2, 52, 22, 11, 4); ctx.fill();
  // overalls + shirt
  ctx.fillStyle = "#2c5a8a"; rr(ctx, -23, -22, 46, 46, 9); ctx.fill();
  ctx.fillStyle = "#d94f3d";
  rr(ctx, -30, -44, 60, 30, 11); ctx.fill();
  ctx.fillStyle = "#2c5a8a";
  ctx.fillRect(-17, -44, 9, 24); ctx.fillRect(8, -44, 9, 24);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(-12, -24, 3.4, 0, 7); ctx.arc(12, -24, 3.4, 0, 7); ctx.fill();
  // arms, one waving
  ctx.strokeStyle = "#d94f3d"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-27, -36); ctx.quadraticCurveTo(-44, -14, -40, 8); ctx.stroke();
  const wave = Math.sin(t * 5) * 9;
  ctx.beginPath(); ctx.moveTo(27, -36); ctx.quadraticCurveTo(48, -52, 54 + wave, -76); ctx.stroke();
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(-40, 12, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(55 + wave, -80, 8.5, 0, 7); ctx.fill();
  // head + straw hat
  ctx.beginPath(); ctx.arc(0, -62, 19, 0, 7); ctx.fill();
  ctx.fillStyle = "#f2c94c";
  ctx.beginPath(); ctx.ellipse(0, -74, 34, 8, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -76, 18, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c0392b"; ctx.fillRect(-18, -79, 36, 6);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(-6.5, -62, 2.4, 0, 7); ctx.arc(6.5, -62, 2.4, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, -56, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = "rgba(240,120,110,0.55)";
  ctx.beginPath(); ctx.arc(-12, -55, 4.6, 0, 7); ctx.arc(12, -55, 4.6, 0, 7); ctx.fill();
  ctx.restore();
}

// ---- help / pause -----------------------------------------------------------
export function drawHelp(ctx, state) {
  const { W, H } = state;
  dim(ctx, W, H);
  panel(ctx, W / 2 - 400, 70, 800, H - 140, 26);
  ctx.fillStyle = INK; ctx.textAlign = "center"; font(ctx, 34, 900);
  ctx.fillText(state.paused ? "Paused — tea break" : "How to fly the quilt", W / 2, 128);
  const lines = [
    ["← →  or  A D", "bank left / right across the fields"],
    ["↑ ↓  or  W S", "climb and sink — low passes spray wider"],
    ["SPACE (hold)", "open the spray booms, lay the mist"],
    ["Mouse / touch drag", "steer toward your finger"],
    ["P · H · M", "pause · help · sound on/off"],
    ["Goal", "thread all 10 gates of a contract,"],
    ["", "raise the farm's coverage %, bank the pay"],
    ["No crashes here", "miss a gate and circle back — it waits"],
    ["Season", "36 farms · 18 contracts · 180 gates ·"],
    ["", "8 weathers · 28 days · then Endless Sky"],
  ];
  let y = 182;
  for (const [k, v] of lines) {
    ctx.textAlign = "right"; ctx.fillStyle = TEAL; font(ctx, 18, 900);
    ctx.fillText(k, W / 2 - 24, y);
    ctx.textAlign = "left"; ctx.fillStyle = INK; font(ctx, 18, 750);
    ctx.fillText(v, W / 2 + 8, y);
    y += 38;
  }
  button(ctx, state, "resume", W / 2 - 150, H - 168, 300, 54,
    state.paused ? "▶ BACK TO THE SKY" : "▶ LET'S FLY", { size: 19 });
  ctx.textAlign = "left";
}
