// Patchwork Ace II — game state, flight model, input, staging for shots.
// A gentle crop-dusting flight: thread 10 spray gates per contract across
// 36 named farms, raise each farm's coverage %, bank the pay, grow the
// season. No crashes: a missed gate waits and comes round again.
import { CROPS, FARMS, CONTRACTS, WEATHERS, CALENDAR, UPGRADES, ratingFor, makeRng, clamp, lerp } from "./data.js";
import { drawSky, drawHills, makeCamera, drawGround, drawLandmarks, landmarkForSeg, LANDMARK_EVERY, LANE_W, SEG_LEN, drawGate, drawPlane, rr } from "./art.js";
import { drawHUD, drawMenu, drawContracts, drawMap, drawLedger, drawHelp, button, font, INK } from "./panels.js";
import { setSound, chime, sprayNoise } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const W = 1280, H = 720;

const state = {
  W, H, t: 0, mode: "menu", paused: false, showHelp: false, sound: false,
  mouse: { x: -99, y: -99 }, buttons: [], keys: new Set(),
  day: 4, weather: CALENDAR[3].weather, selected: 3,
  contract: CONTRACTS[3], completed: new Set([0, 1]),
  coins: 1240, coverage: 0, liveRating: "—", seasonCoverage: 0,
  farmCoverage: FARMS.map((f, i) => (i * 23) % 55),
  farmMoisture: FARMS.map((f, i) => 34 + ((i * 17) % 48)),
  plane: { x: 0, alt: 17, speed: 46, bank: 0, pitch: 0, vx: 0, vy: 0 },
  camX: 0, dist: 0, heading: 42, headingLabel: "NE",
  gates: [], nextGate: 0, gatesHit: 0, endlessHit: 0,
  tank: 100, tankMax: 100, spraying: false, sprayTouch: false,
  sprayed: new Set(), particles: [], floaters: [], pollen: [],
  achievements: new Set([0]), result: null, bot: params.has("bot"),
  weathersFlown: new Set(), cropsSprayed: new Set(), gatesTotal: 0,
  steerTarget: null, upgrades: new Set(), lastLandmarkSeg: null,
};
window.__patchwork = state;

function seasonCoverage() {
  state.seasonCoverage =
    state.farmCoverage.reduce((a, b) => a + b, 0) / state.farmCoverage.length;
}
function makeGates(contractId, endless = false) {
  const rng = makeRng(1000 + contractId * 97);
  const count = endless ? 40 : 10;
  const gates = [];
  let x = 0;
  for (let i = 0; i < count; i++) {
    x = clamp(x + (rng() - 0.5) * 44, -30, 30);
    gates.push({
      n: i + 1, x, alt: 11 + rng() * 15,
      dist: 150 + i * 200, done: false, r: 1,
    });
  }
  return gates;
}
function startFlight(mode) {
  state.mode = mode;
  state.contract = CONTRACTS[state.selected];
  state.gates = makeGates(state.selected, mode === "endless");
  state.nextGate = 0; state.gatesHit = 0; state.endlessHit = 0;
  state.dist = 0; state.coverage = state.farmCoverage[state.contract.farm] * 0.4;
  state.tank = state.tankMax;
  state.plane = { x: 0, alt: 17, speed: 46, bank: 0, pitch: 0, vx: 0, vy: 0 };
  state.sprayed.clear(); state.particles.length = 0; state.floaters.length = 0;
  state.lastLandmarkSeg = null;
  state.paused = false; state.showHelp = false;
  addFloater(W / 2, 210, `${FARMS[state.contract.farm].name} — gate 1 ahead`, "#fff3c4", 26);
}
function addFloater(x, y, text, color = "#ffffff", size = 21) {
  state.floaters.push({ x, y, text, color, size, life: 0, max: 2.4 });
}
function finishContract() {
  const c = state.contract, weather = WEATHERS[state.weather];
  const clean = state.coverage >= 68;
  const pay = Math.round(c.pay * weather.pay * (state.upgrades.has(3) ? 1.1 : 1));
  const bonus = clean ? c.bonus : 0;
  state.coins += pay + bonus;
  state.completed.add(c.id);
  state.farmCoverage[c.farm] = clamp(Math.max(state.farmCoverage[c.farm], state.coverage), 0, 100);
  state.farmMoisture[c.farm] = clamp(state.farmMoisture[c.farm] + 18, 0, 100);
  seasonCoverage();
  state.weathersFlown.add(state.weather);
  state.cropsSprayed.add(c.crop);
  if (state.weathersFlown.size >= 8) state.achievements.add(4);
  if (state.cropsSprayed.size >= 12) state.achievements.add(6);
  if (state.completed.size >= 5) state.achievements.add(1);
  if (state.farmCoverage.filter((v) => v >= 50).length >= 20) state.achievements.add(2);
  if (state.coins >= 5000) state.achievements.add(5);
  state.result = {
    title: `${FARMS[c.farm].name} — contract complete`,
    subtitle: `${CROPS[c.crop].name} dusted for ${FARMS[c.farm].farmer} · Day ${state.day} · ${weather.name}`,
    rating: ratingFor(state.coverage, state.gatesHit, 10),
    gates: state.gatesHit, gatesTotal: 10,
    coverage: state.coverage, moisture: state.farmMoisture[c.farm],
    pay, bonus,
  };
  state.mode = "ledger";
  chime(5);
}
function finishEndless() {
  state.result = {
    title: "Endless Sky — run complete",
    subtitle: `${state.endlessHit} gates threaded over the quilt fields`,
    rating: ratingFor(state.coverage, Math.min(state.endlessHit, 30), 30),
    gates: state.endlessHit, gatesTotal: Math.max(10, state.endlessHit),
    coverage: state.coverage, moisture: 62,
    pay: state.endlessHit * 12, bonus: 0,
  };
  state.coins += state.endlessHit * 12;
  if (state.endlessHit >= 30) state.achievements.add(7);
  seasonCoverage();
  state.mode = "ledger";
}

// ---- input ----------------------------------------------------------------
function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
  const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
  return {
    x: (cx - rect.left) / rect.width * W,
    y: (cy - rect.top) / rect.height * H,
  };
}
canvas.addEventListener("pointermove", (ev) => {
  state.mouse = toLogical(ev);
  if (state.steerTarget && (state.mode === "fly" || state.mode === "endless")) {
    state.steerTarget = state.mouse;
  }
});
canvas.addEventListener("pointerdown", (ev) => {
  const p = toLogical(ev);
  state.mouse = p;
  canvas.setPointerCapture(ev.pointerId);
  // buttons first
  for (const b of state.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.id === "spray") { state.sprayTouch = true; return; }
      press(b.id);
      return;
    }
  }
  if (state.mode === "fly" || state.mode === "endless") state.steerTarget = p;
});
canvas.addEventListener("pointerup", () => {
  state.steerTarget = null; state.sprayTouch = false;
});
canvas.addEventListener("pointercancel", () => {
  state.steerTarget = null; state.sprayTouch = false;
});
window.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) ev.preventDefault();
  state.keys.add(k);
  if (k === "p" && (state.mode === "fly" || state.mode === "endless")) state.paused = !state.paused;
  if (k === "h") state.showHelp = !state.showHelp;
  if (k === "m") toggleSound();
  if (k === "escape") {
    if (state.showHelp) state.showHelp = false;
    else if (state.mode === "endless") finishEndless();
    else if (state.mode !== "menu") state.mode = "menu";
  }
  if (k === "enter" && state.mode === "menu") startFlight("fly");
});
window.addEventListener("keyup", (ev) => state.keys.delete(ev.key.toLowerCase()));

function toggleSound() {
  state.sound = !state.sound;
  if (!setSound(state.sound)) state.sound = false;
  if (!state.sound) sprayNoise(false);
}
function press(id) {
  if (id === "fly") startFlight("fly");
  else if (id === "endless") startFlight("endless");
  else if (id === "contracts") state.mode = "contracts";
  else if (id === "map") state.mode = "map";
  else if (id === "menu") { state.mode = "menu"; state.paused = false; state.showHelp = false; }
  else if (id === "help") state.showHelp = true;
  else if (id === "resume") { state.showHelp = false; state.paused = false; }
  else if (id === "sound") toggleSound();
  else if (id === "page") state.selected = (Math.floor(state.selected / 6) * 6 + 6) % 18;
  else if (id === "quit") {
    if (state.mode === "endless") finishEndless();
    else state.mode = "menu";
  } else if (id === "nextday") {
    state.day = state.day % 28 + 1;
    state.weather = CALENDAR[state.day - 1].weather;
    // overnight: moisture eases down, coverage stays (the quilt remembers)
    state.farmMoisture = state.farmMoisture.map((m) => clamp(m - 7, 12, 100));
    const next = CONTRACTS.find((c) => !state.completed.has(c.id));
    state.selected = next ? next.id : (state.selected + 1) % 18;
    startFlight("fly");
  } else if (id.startsWith("upgrade:")) {
    const i = Number(id.slice(8)), u = UPGRADES[i];
    if (!state.upgrades.has(i) && state.coins >= u.cost) {
      state.coins -= u.cost;
      state.upgrades.add(i);
      if (i === 2) { state.tankMax = 160; state.tank = 160; }
      chime(4);
    }
  } else if (id.startsWith("contract:")) {
    state.selected = Number(id.slice(9));
    state.contract = CONTRACTS[state.selected];
  }
}

// ---- simulation -------------------------------------------------------------
function step(dt) {
  const flying = state.mode === "fly" || state.mode === "endless" || state.mode === "menu";
  if (!flying || state.paused || state.showHelp) return;
  const p = state.plane, weather = WEATHERS[state.weather];
  const inFlight = state.mode === "fly" || state.mode === "endless";
  let ax = 0, ay = 0;
  if (inFlight) {
    if (state.keys.has("arrowleft") || state.keys.has("a")) ax -= 1;
    if (state.keys.has("arrowright") || state.keys.has("d")) ax += 1;
    if (state.keys.has("arrowup") || state.keys.has("w")) ay += 1;
    if (state.keys.has("arrowdown") || state.keys.has("s")) ay -= 1;
    if (state.steerTarget) {
      ax += clamp((state.steerTarget.x - W / 2) / 260, -1, 1);
      ay += clamp((H * 0.52 - state.steerTarget.y) / 220, -1, 1);
    }
    if (state.bot) {
      const g = state.gates[state.nextGate];
      if (g) {
        ax = clamp((g.x - p.x) / 9, -1, 1);
        ay = clamp((g.alt - p.alt) / 6, -1, 1);
      }
    }
  } else {
    // menu: gentle autopilot sway so the cover scene lives
    ax = Math.sin(state.t * 0.35) * 0.35;
    ay = Math.sin(state.t * 0.5 + 1) * 0.3;
  }
  p.vx = lerp(p.vx, ax * 20, 1 - Math.exp(-dt * 3.2));
  const feather = state.upgrades.has(4);
  p.vy = lerp(p.vy, ay * (feather ? 10.5 : 15), 1 - Math.exp(-dt * (feather ? 2.1 : 3.0)));
  p.x = clamp(p.x + (p.vx + weather.wind * weather.drift * (state.upgrades.has(1) ? 1.0 : 2.2)) * dt, -38, 38);
  p.alt = clamp(p.alt + p.vy * dt, 5, 40);
  p.bank = lerp(p.bank, clamp(p.vx / 20, -1, 1), 1 - Math.exp(-dt * 4.5));
  p.pitch = lerp(p.pitch, clamp(p.vy / (feather ? 20 : 16), -1, 1), 1 - Math.exp(-dt * 4));
  p.speed = lerp(p.speed, 46 + p.pitch * -7 + (state.spraying ? -3 : 0), dt * 1.4);
  state.dist += p.speed * dt;
  state.heading = 42 + p.x * 0.9 + Math.sin(state.dist * 0.0016) * 14;
  state.headingLabel = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
    Math.round(((state.heading % 360 + 360) % 360) / 45) % 8];
  state.camX = lerp(state.camX, p.x, 1 - Math.exp(-dt * 5.5));

  const wantSpray = inFlight
    ? (state.keys.has(" ") || state.sprayTouch || state.bot)
    : true; // menu cover: mist on, showing the job
  state.spraying = wantSpray && state.tank > 0;
  if (state.spraying) {
    state.tank = Math.max(0, state.tank - dt * 3.1);
    if (inFlight && p.alt < 28) {
      const gain = dt * (p.alt < 15 ? 1.05 : 0.62) * (state.upgrades.has(0) ? 1.4 : 1);
      state.coverage = clamp(state.coverage + gain, 0, 100);
      const farmId = state.contract.farm;
      state.farmCoverage[farmId] = clamp(
        Math.max(state.farmCoverage[farmId], state.coverage), 0, 100);
      const li = Math.floor((p.x + 132) / LANE_W), seg = Math.floor(state.dist / SEG_LEN);
      for (let d = -1; d <= 1; d++) state.sprayed.add(`${li + d}:${seg}`);
      if (state.sprayed.size > 900) {
        const keep = [...state.sprayed].slice(-500);
        state.sprayed = new Set(keep);
      }
    }
    spawnMist(dt);
  } else {
    state.tank = Math.min(state.tankMax, state.tank + dt * 2.6);
  }
  sprayNoise(state.spraying && state.sound);
  state.liveRating = ratingFor(state.coverage, state.gatesHit, 10);

  if (inFlight) {
    checkGates();
    const lmSeg = Math.floor((state.dist - 40) / LANDMARK_EVERY);
    if (state.lastLandmarkSeg === null) state.lastLandmarkSeg = lmSeg;
    else if (lmSeg > state.lastLandmarkSeg) {
      state.lastLandmarkSeg = lmSeg;
      const lm = landmarkForSeg(lmSeg);
      addFloater(lm.side > 0 ? W - 310 : 310, 318, `📍 ${lm.name}`, "#fff3c4", 21);
    }
  }
  // particles + floaters + pollen
  for (const pt of state.particles) {
    pt.life += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 26 * dt; pt.r += 30 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life < pt.max);
  for (const f of state.floaters) { f.life += dt; f.y -= 34 * dt; }
  state.floaters = state.floaters.filter((f) => f.life < f.max);
  if (state.pollen.length < 46 && Math.random() < 0.5) {
    state.pollen.push({
      x: Math.random() * W, y: H * 0.3 + Math.random() * H * 0.62,
      r: 1.4 + Math.random() * 2.6, ph: Math.random() * 7,
    });
  }
  for (const po of state.pollen) {
    po.x -= (14 + weather.wind * 30) * dt;
    po.y += Math.sin(state.t * 2 + po.ph) * 9 * dt;
    if (po.x < -8) { po.x = W + 8; po.y = H * 0.3 + Math.random() * H * 0.6; }
  }
}
function planeScreen() {
  const cam = makeCamera(W, H, state.plane, state.camX);
  const p = cam.project(state.plane.x, state.plane.alt, 46);
  return { x: p.x, y: p.y - 6, cam };
}
function spawnMist(dt) {
  const { x, y } = planeScreen();
  const n = Math.round(dt * 130);
  for (let i = 0; i < n; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    state.particles.push({
      x: x + side * (30 + Math.random() * 150) + state.plane.bank * -20,
      y: y + 40 + Math.random() * 16,
      vx: side * (12 + Math.random() * 30) - state.plane.vx * 2,
      vy: 42 + Math.random() * 46,
      r: 5 + Math.random() * 9, life: 0, max: 1.5 + Math.random(),
    });
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}
function checkGates() {
  const g = state.gates[state.nextGate];
  if (!g || state.dist < g.dist) return;
  const p = state.plane;
  const hit = Math.abs(p.x - g.x) < 12.5 && Math.abs(p.alt - g.alt) < 10;
  const { x, y } = planeScreen();
  if (hit) {
    g.done = true;
    state.gatesHit++; state.endlessHit++; state.gatesTotal++;
    state.achievements.add(0);
    if (state.gatesTotal >= 100) state.achievements.add(3);
    const gain = state.spraying ? 4 : 2;
    state.coverage = clamp(state.coverage + gain, 0, 100);
    state.tank = Math.min(state.tankMax, state.tank + 16);
    addFloater(x, y - 128, `+${gain}% COVERAGE`, "#a8ffc0", 25);
    addFloater(x + 92, y - 92, `Gate ${g.n} ✓`, "#ffe98a", 20);
    chime(state.gatesHit);
    state.nextGate++;
    if (state.mode === "fly" && state.nextGate >= 10) { finishContract(); return; }
    if (state.mode === "endless" && state.nextGate >= state.gates.length - 4) {
      const last = state.gates[state.gates.length - 1];
      const rng = makeRng(state.endlessHit * 31 + 7);
      for (let i = 0; i < 12; i++) {
        state.gates.push({
          n: last.n + i + 1, x: clamp((rng() - 0.5) * 56, -30, 30),
          alt: 11 + rng() * 15, dist: last.dist + (i + 1) * 200, done: false, r: 1,
        });
      }
    }
  } else {
    // no punishment: the gate comes round again further ahead
    const shift = 400;
    for (let i = state.nextGate; i < state.gates.length; i++) state.gates[i].dist += shift;
    addFloater(x, y - 120, `Gate ${g.n} waits — circle back`, "#fff3c4", 20);
  }
}

// ---- render -----------------------------------------------------------------
function render() {
  state.buttons.length = 0;
  const weather = WEATHERS[state.weather];
  const cam = makeCamera(W, H, state.plane, state.camX);
  drawSky(ctx, W, H, state.t, weather, state.camX, state.dist);
  drawHills(ctx, W, H, cam.horizon, state.camX, state.dist);
  drawGround(ctx, cam, state.plane, state.dist, state.sprayed, state.t, weather);
  drawLandmarks(ctx, cam, state.dist, state.t);
  // gates, far to near
  const visible = state.gates
    .map((g, i) => ({ g, i, ahead: g.dist - state.dist }))
    .filter((v) => v.ahead > 14 && v.ahead < 1500)
    .sort((a, b) => b.ahead - a.ahead);
  for (const v of visible) {
    drawGate(ctx, cam, v.g, Math.max(0, v.ahead), state.t, v.i === state.nextGate);
  }
  // plane shadow on the fields
  const ps = planeScreen();
  const shadow = cam.project(state.plane.x + 7, 0, 46);
  ctx.fillStyle = "rgba(18,52,24,0.24)";
  ctx.beginPath();
  ctx.ellipse(shadow.x, shadow.y, 132, 15, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "rgba(18,52,24,0.18)";
  ctx.beginPath();
  ctx.ellipse(shadow.x, shadow.y, 205, 24, 0, 0, 7);
  ctx.fill();
  // spray mist behind the plane
  for (const pt of state.particles) {
    const a = 0.58 * (1 - pt.life / pt.max);
    const g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, pt.r);
    g.addColorStop(0, `rgba(225,248,255,${a})`);
    g.addColorStop(1, "rgba(225,248,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
  }
  const bob = Math.sin(state.t * 1.7) * 4;
  drawPlane(ctx, ps.x, ps.y + bob, 1.02, state.plane.bank, state.plane.pitch,
    state.t, state.spraying, state.upgrades.has(5));
  // drifting pollen sparkles
  ctx.fillStyle = "rgba(255,240,170,0.75)";
  for (const po of state.pollen) {
    ctx.beginPath(); ctx.arc(po.x, po.y, po.r, 0, 7); ctx.fill();
  }
  // floaters
  ctx.textAlign = "center";
  for (const f of state.floaters) {
    const a = f.life < 0.18 ? f.life / 0.18 : 1 - Math.max(0, (f.life - f.max + 0.6) / 0.6);
    ctx.globalAlpha = clamp(a, 0, 1);
    font(ctx, f.size, 900);
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(18,46,40,0.75)";
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";

  if (state.mode === "menu") {
    drawMenu(ctx, state);
    instrumentChips();
  } else if (state.mode === "contracts") drawContracts(ctx, state);
  else if (state.mode === "map") drawMap(ctx, state);
  else if (state.mode === "ledger") drawLedger(ctx, state);
  else {
    drawHUD(ctx, state);
    button(ctx, state, "quit", 18, H - 186, 118, 40,
      state.mode === "endless" ? "End run" : "☰ Menu", { ghost: true, size: 15 });
    // big touch spray button, bottom centre-right
    ctx.save();
    ctx.globalAlpha = state.sprayTouch ? 0.95 : 0.78;
    button(ctx, state, "spray", W - 462, H - 118, 150, 58,
      state.spraying ? "💨 SPRAYING" : "💨 SPRAY", { teal: true, size: 17 });
    ctx.restore();
    if (state.paused) drawHelp(ctx, state);
  }
  if (state.showHelp && state.mode !== "fly" && state.mode !== "endless") drawHelp(ctx, state);
  else if (state.showHelp && !state.paused) drawHelp(ctx, state);
  if (innerHeight > innerWidth) {
    // portrait phones: ask for landscape instead of shrinking the quilt
    ctx.fillStyle = "rgba(14,36,32,0.72)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff8e8"; ctx.textAlign = "center";
    font(ctx, 54, 900);
    ctx.fillText("↻ 请横屏游玩", W / 2, H / 2 - 18);
    font(ctx, 26, 800); ctx.fillStyle = "#ffe9a8";
    ctx.fillText("Rotate for landscape — the quilt flies wide", W / 2, H / 2 + 34);
    ctx.textAlign = "left";
  }
}
function instrumentChips() {
  // lit instruments on the cover too: altitude, speed, heading
  const items = [
    ["ALT", `${Math.round(state.plane.alt * 12)} FT`],
    ["SPD", `${Math.round(state.plane.speed * 2.1)} KT`],
    ["HDG", `${String(Math.round((state.heading % 360 + 360) % 360)).padStart(3, "0")}° ${state.headingLabel}`],
  ];
  let x = 44;
  for (const [k, v] of items) {
    ctx.fillStyle = "rgba(18,46,40,0.85)";
    rr(ctx, x, H - 118, 148, 52, 14); ctx.fill();
    ctx.strokeStyle = "#d9b96a"; ctx.lineWidth = 2;
    rr(ctx, x + 1, H - 117, 146, 50, 14); ctx.stroke();
    ctx.fillStyle = "#ffe9a8"; font(ctx, 12, 900);
    ctx.fillText(k, x + 16, H - 94);
    ctx.fillStyle = "#ffffff"; font(ctx, 21, 900);
    ctx.fillText(v, x + 16, H - 72);
    x += 162;
  }
}

// ---- staged scenes for screenshots (?shot=cover|contracts|map|ledger) ------
function stage(name) {
  const rng = makeRng(42);
  state.farmCoverage = FARMS.map((f, i) => 14 + ((i * 29 + 17) % 80));
  state.farmMoisture = FARMS.map((f, i) => 30 + ((i * 19 + 9) % 62));
  state.coins = 2840;
  state.completed = new Set([0, 1, 2, 4]);
  state.achievements = new Set([0, 1, 3, 4, 6]);
  seasonCoverage();
  if (name === "cover") {
    state.mode = "menu";
    state.selected = 3; state.contract = CONTRACTS[3];
    state.day = 4; state.weather = 0;
    state.gates = makeGates(3);
    state.dist = state.gates[3].dist - 168;
    state.nextGate = 3; state.gatesHit = 3;
    state.gates[0].done = state.gates[1].done = state.gates[2].done = true;
    state.coverage = 68; state.liveRating = "A";
    state.plane = { x: state.gates[3].x - 6, alt: state.gates[3].alt, speed: 47, bank: 0.42, pitch: 0.08, vx: 8, vy: 0 };
    state.camX = state.plane.x + 3; // plane sits left-of-centre, menu clear
    state.spraying = true; state.tank = 72;
    for (let li = 3; li < 10; li++)
      for (let s = Math.floor(state.dist / SEG_LEN) - 4; s < Math.floor(state.dist / SEG_LEN) + 2; s++)
        if (rng() > 0.35) state.sprayed.add(`${li}:${s}`);
    addFloater(330, 372, "+6% COVERAGE", "#a8ffc0", 27);
    addFloater(238, 560, "Gate 3 ✓  +40c", "#ffe98a", 22);
    for (const f of state.floaters) f.life = 0.5;
    for (let i = 0; i < 90; i++) {
      state.particles.push({
        x: W / 2 - 90 + (rng() - 0.5) * 430, y: 470 + rng() * 150,
        vx: 0, vy: 30, r: 8 + rng() * 26, life: rng() * 0.8, max: 1.8,
      });
    }
  } else if (name === "contracts") {
    state.mode = "contracts";
    state.selected = 7; state.contract = CONTRACTS[7];
    state.day = 8; state.weather = CALENDAR[7].weather;
    state.gates = makeGates(7); state.dist = 500;
  } else if (name === "map") {
    state.mode = "map";
    state.selected = 3; state.contract = CONTRACTS[3];
    state.day = 8; state.weather = 0;
    state.gates = makeGates(3); state.dist = 500;
  } else if (name === "ledger") {
    state.mode = "ledger";
    state.selected = 3; state.contract = CONTRACTS[3];
    state.day = 8; state.weather = 0;
    state.gates = makeGates(3); state.dist = 500;
    state.coverage = 86;
    state.result = {
      title: `${FARMS[CONTRACTS[3].farm].name} — contract complete`,
      subtitle: `${CROPS[CONTRACTS[3].crop].name} dusted for ${FARMS[CONTRACTS[3].farm].farmer} · Day 8 · Golden Calm`,
      rating: "S", gates: 10, gatesTotal: 10, coverage: 86,
      moisture: 74, pay: 340, bonus: 70,
    };
  } else if (name === "flight" || name === "play") {
    startFlight("fly");
    state.dist = state.gates[2].dist - 185;
    state.nextGate = 2; state.gatesHit = 2;
    state.gates[0].done = state.gates[1].done = true;
    state.coverage = 54; state.spraying = true; state.tank = 66;
    state.plane.x = state.gates[2].x + 5;
    state.plane.alt = state.gates[2].alt - 1;
    state.plane.bank = -0.52; state.plane.vx = -11;
    state.camX = state.plane.x;
    state.lastLandmarkSeg = Math.floor((state.dist - 40) / LANDMARK_EVERY);
    for (let li = 3; li < 10; li++)
      for (let s = Math.floor(state.dist / SEG_LEN) - 4; s < Math.floor(state.dist / SEG_LEN) + 2; s++)
        if (rng() > 0.4) state.sprayed.add(`${li}:${s}`);
    state.floaters.length = 0; // drop the startFlight banner for a clean shot
    addFloater(368, 330, "+6% COVERAGE", "#a8ffc0", 26);
    for (const f of state.floaters) f.life = 0.45;
    for (let i = 0; i < 80; i++) {
      state.particles.push({
        x: W / 2 + (rng() - 0.5) * 430, y: 480 + rng() * 140,
        vx: 0, vy: 30, r: 8 + rng() * 24, life: rng() * 0.8, max: 1.8,
      });
    }
  }
}
const shot = params.get("shot");
if (shot) stage(shot);
else {
  state.gates = makeGates(state.selected);
  seasonCoverage();
}
if (params.has("bot")) startFlight("fly");
// QA fast-forward (?bot=1&ff=70): step the simulation synchronously so a
// headless bot run can finish a whole contract and prove the loop closes.
const ffSeconds = Number(params.get("ff") || 0);
if (ffSeconds > 0) {
  for (let i = 0; i < ffSeconds * 30; i++) { state.t += 1 / 30; step(1 / 30); }
}

// ---- fit + loop ---------------------------------------------------------------
function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener("resize", fit);
fit();

let last = performance.now(), statusTick = 0;
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  state.t += dt;
  step(dt);
  render();
  statusTick += dt;
  if (statusTick > 0.5) {
    statusTick = 0;
    statusEl.textContent =
      `Patchwork Ace II mode=${state.mode} day=${state.day} gates=${state.gatesHit}/10 ` +
      `coverage=${Math.round(state.coverage)}% coins=${state.coins} dist=${Math.round(state.dist)}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
