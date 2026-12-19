// Patchwork Ace II — procedural painting: gradient sky, low parallax hills,
// big muted patchwork fields running to a fogged horizon, sparse named
// landmarks, clean spray gates, and the biplane in rear three-quarter view.
import { CROPS, LANDMARKS, clamp, lerp } from "./data.js";

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
function rgbOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, f) {
  const [r, g, b] = rgbOf(hex);
  return `rgb(${clamp(r * f, 0, 255) | 0},${clamp(g * f, 0, 255) | 0},${clamp(b * f, 0, 255) | 0})`;
}
// Field colour: crop hue pulled hard toward sage/olive so the quilt reads
// as farmland, not a rainbow — lavender becomes mauve-grey, poppy rust.
function fieldColour(hex, bright) {
  const [r, g, b] = rgbOf(hex);
  const m = 0.46, sage = [104, 138, 72];
  const mix = (c, s) => clamp((c * (1 - m) + s * m) * bright, 0, 255) | 0;
  return `rgb(${mix(r, sage[0])},${mix(g, sage[1])},${mix(b, sage[2])})`;
}

// ---- sky, sun, clouds, birds ---------------------------------------------
export function drawSky(ctx, W, H, t, weather, camX, dist) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, weather.sky[0]);
  g.addColorStop(0.55, weather.sky[1]);
  g.addColorStop(1, weather.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const sx = W * 0.82 - camX * 2, sy = H * 0.14;
  for (const [r, a] of [[190, 0.16], [120, 0.22], [64, 0.35]]) {
    const rg = ctx.createRadialGradient(sx, sy, 4, sx, sy, r);
    rg.addColorStop(0, `rgba(255,244,190,${a})`);
    rg.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#fff7d6";
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffe98a";
  ctx.beginPath(); ctx.arc(sx, sy, 27, 0, 7); ctx.fill();
  for (let band = 0; band < 3; band++) {
    const speed = [0.6, 1.4, 3.2][band];
    const baseY = H * [0.10, 0.20, 0.30][band];
    const scale = [0.55, 0.9, 1.5][band];
    for (let i = 0; i < 7; i++) {
      const span = W + 420;
      const x = ((i * 331 + band * 173 - dist * speed - camX * (4 + band * 5) - t * (2 + band)) % span + span) % span - 210;
      const y = baseY + Math.sin(i * 2.7 + band) * 16;
      cloud(ctx, x, y, scale * (0.8 + hash2(i, band) * 0.5), 0.55 + band * 0.16);
    }
  }
  ctx.strokeStyle = "rgba(38,58,84,0.75)";
  ctx.lineWidth = 2.2; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 97 + t * 26) % (W + 160)) - 80;
    const by = H * 0.20 + Math.sin(t * 1.3 + i * 1.7) * 12 + (i % 3) * 17;
    const flap = Math.sin(t * 7 + i * 2.1) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
    ctx.stroke();
  }
}
function cloud(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s * 0.62);
  const puffs = [[0, 0, 46], [-42, 8, 32], [44, 9, 34], [-16, -14, 30], [20, -16, 28], [0, 14, 40]];
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  for (const [px, py, r] of puffs) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = `rgba(190,216,240,${alpha * 0.55})`;
  for (const [px, py, r] of puffs) { ctx.beginPath(); ctx.arc(px, py + r * 0.42, r * 0.82, 0, Math.PI); ctx.fill(); }
  ctx.restore();
}

// Low, muted hill layers — a thin backdrop band, not a flat green wall.
// The patchwork fields run right up to the horizon line beneath them.
export function drawHills(ctx, W, H, horizon, camX, dist) {
  const layers = [
    { amp: 38, base: 4, col: "#8ab586", par: 0.25, seed: 3 },
    { amp: 26, base: 10, col: "#679a63", par: 0.55, seed: 7 },
    { amp: 15, base: 16, col: "#4c7f47", par: 1.0, seed: 11 },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.col;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 3);
    for (let x = 0; x <= W; x += 16) {
      const u = (x + camX * 14 * L.par + dist * 2.2 * L.par) / W;
      const y = horizon - L.base
        - Math.abs(Math.sin(u * 5.1 + L.seed)) * L.amp
        - Math.sin(u * 11.7 + L.seed * 2) * L.amp * 0.28;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizon + 3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,240,180,0.30)";
    ctx.lineWidth = 2; ctx.stroke();
  }
  // sparse tree dots on the front hill band
  for (let i = 0; i < 46; i++) {
    const span = W + 160;
    const x = ((i * 211 - camX * 16 - dist * 2.4) % span + span) % span - 80;
    const y = horizon - 4 - hash2(i, 21) * 26;
    ctx.fillStyle = i % 2 ? "#35663a" : "#417a40";
    ctx.beginPath(); ctx.arc(x, y, 3.5 + hash2(i, 8) * 4.5, 0, 7); ctx.fill();
  }
  // a few distant village roofs on the middle layer
  for (let i = 0; i < 8; i++) {
    const span = W + 200;
    const x = ((i * 311 - camX * 9 - dist * 1.4) % span + span) % span - 100;
    const y = horizon - 10 - Math.abs(Math.sin((x / W) * 5.1 + 7)) * 18;
    const w = 11 + hash2(i, 5) * 12, h = 8 + hash2(i, 9) * 10;
    ctx.fillStyle = i % 4 === 0 ? "#b85a42" : "#e2d6bc";
    ctx.fillRect(x, y - h, w, h);
    ctx.fillStyle = "#7d4a34";
    ctx.beginPath();
    ctx.moveTo(x - 2, y - h); ctx.lineTo(x + w / 2, y - h - 6); ctx.lineTo(x + w + 2, y - h);
    ctx.closePath(); ctx.fill();
  }
}

// ---- perspective patchwork ground -----------------------------------------
// Camera model shared by ground, gates, landmarks and the plane shadow.
export function makeCamera(W, H, plane, camX) {
  const horizon = H * 0.40 - (plane.alt - 16) * 2.0;
  const f = 340;
  return {
    W, H, horizon, f, cx: W / 2,
    project(x, alt, ahead) {
      const s = f / (f + Math.max(0, ahead));
      return {
        x: W / 2 + (x - camX) * 23 * s,
        y: horizon + (30 - alt) * 15.5 * s,
        s,
      };
    },
    groundY(ahead) { return horizon + 30 * 15.5 * (f / (f + Math.max(0, ahead))); },
  };
}

export const LANE_W = 22, SEG_LEN = 52;

export function drawGround(ctx, cam, plane, dist, sprayed, t, weather) {
  const { W, H, horizon } = cam;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, "#7fae5e"); g.addColorStop(1, "#4e7d38");
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, W, H - horizon);
  const lanes = [];
  for (let x = -132; x <= 132; x += LANE_W) lanes.push(x);
  const baseSeg = Math.floor(dist / SEG_LEN);
  const rows = 48;
  // far to near so nearer fields paint over. A "field" is a block of
  // 2 lanes x 3 segments sharing one crop and one row direction, so the
  // quilt is made of big coherent fields instead of confetti stripes.
  for (let r = rows - 1; r >= 0; r--) {
    const seg = baseSeg + r;
    const ahead0 = r * SEG_LEN - (dist % SEG_LEN);
    const ahead1 = ahead0 + SEG_LEN;
    const y0 = cam.groundY(ahead0), y1 = cam.groundY(ahead1);
    if (y0 < horizon - 2) continue;
    const riverLane = 6 + Math.round(Math.sin(seg * 0.16) * 1.6);
    for (let li = 0; li < lanes.length - 1; li++) {
      const x0 = lanes[li], x1 = lanes[li + 1];
      const p00 = cam.project(x0, 0, ahead0), p10 = cam.project(x1, 0, ahead0);
      const p11 = cam.project(x1, 0, ahead1), p01 = cam.project(x0, 0, ahead1);
      if (p10.x < -60 || p00.x > W + 60) continue;
      const isRiver = li === riverLane;
      const bx = Math.floor(li / 2), bz = Math.floor(seg / 3);
      const blockHash = hash2(bx * 7 + 3, bz * 13 + 5);
      const crop = CROPS[Math.floor(blockHash * CROPS.length) % CROPS.length];
      
      ctx.fillStyle = fieldColour(crop.hue, 0.86 + blockHash * 0.20);
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y);
      ctx.closePath(); ctx.fill();
      if (isRiver) {
        // the river is a band inside its lane, banks of field either side
        const rg = ctx.createLinearGradient(0, y1, 0, y0);
        rg.addColorStop(0, "#84c2d6"); rg.addColorStop(1, "#4389b0");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(lerp(p00.x, p10.x, 0.24), p00.y);
        ctx.lineTo(lerp(p00.x, p10.x, 0.76), p00.y);
        ctx.lineTo(lerp(p01.x, p11.x, 0.76), p01.y);
        ctx.lineTo(lerp(p01.x, p11.x, 0.24), p01.y);
        ctx.closePath(); ctx.fill();
      }
      // crop rows near the camera; direction is per-field, so neighbouring
      // fields visibly run different ways
      if (!isRiver && r < 10) {
        ctx.strokeStyle = shade(crop.deep, 0.92);
        ctx.globalAlpha = 0.20;
        ctx.lineWidth = Math.max(1, 3.0 * p00.s);
        const rowDir = hash2(bx * 11 + 1, bz * 7 + 2) > 0.38;
        for (let k = 1; k <= 4; k++) {
          const u = k / 5;
          ctx.beginPath();
          if (rowDir) {
            ctx.moveTo(lerp(p00.x, p10.x, u), lerp(p00.y, p10.y, u));
            ctx.lineTo(lerp(p01.x, p11.x, u), lerp(p01.y, p11.y, u));
          } else {
            ctx.moveTo(lerp(p00.x, p01.x, u), lerp(p00.y, p01.y, u));
            ctx.lineTo(lerp(p10.x, p11.x, u), lerp(p10.y, p11.y, u));
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (r < 6) { // bloom / grain flecks, muted
          ctx.fillStyle = crop.row;
          ctx.globalAlpha = 0.55;
          for (let k = 0; k < 4; k++) {
            const u = hash2(li * 31 + k, seg * 7), v = hash2(li * 17 + k, seg * 11);
            const fx = lerp(lerp(p00.x, p10.x, u), lerp(p01.x, p11.x, u), v);
            const fy = lerp(lerp(p00.y, p10.y, u), lerp(p01.y, p11.y, u), v);
            ctx.fillRect(fx, fy, 3.2 * p00.s + 1, 2.0 * p00.s + 1);
          }
          ctx.globalAlpha = 1;
        }
      }
      if (isRiver && r < 10) { // water sparkle
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = Math.max(1, 2 * p00.s);
        for (let k = 0; k < 2; k++) {
          const u = 0.25 + 0.5 * hash2(seg, k * 9 + li);
          const sxp = lerp(lerp(p00.x, p10.x, u), lerp(p01.x, p11.x, u), 0.5);
          const syp = lerp(p00.y, p01.y, 0.5);
          ctx.beginPath();
          ctx.moveTo(sxp - 9 * p00.s, syp);
          ctx.lineTo(sxp + 9 * p00.s, syp);
          ctx.stroke();
        }
      }
      // fresh spray sheen on cells the plane has treated
      if (sprayed.has(`${li}:${seg}`)) {
        ctx.fillStyle = "rgba(190,240,255,0.17)";
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y);
        ctx.closePath(); ctx.fill();
      }
      // hedgerow edges at every distance, fading with depth — this is what
      // keeps the far quilt readable right up to the horizon
      const edgeA = clamp(0.60 - r * 0.009, 0.20, 0.60);
      ctx.strokeStyle = `rgba(38,82,36,${seg % 3 === 0 ? edgeA : edgeA * 0.35})`;
      ctx.lineWidth = Math.max(1, 3.2 * p00.s);
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y);
      ctx.stroke();
      ctx.strokeStyle = `rgba(38,82,36,${li % 2 === 0 ? edgeA : edgeA * 0.35})`;
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y); ctx.lineTo(p01.x, p01.y);
      ctx.stroke();
    }
  }
  drawRunway(ctx, cam, dist);
  // horizon fog: fields melt into the sky instead of ending at a hard band
  const misty = weather.name === "River Mist";
  const hz = ctx.createLinearGradient(0, horizon - 12, 0, horizon + 118);
  hz.addColorStop(0, misty ? "rgba(238,246,248,0.66)" : "rgba(255,241,204,0.42)");
  hz.addColorStop(0.4, misty ? "rgba(238,246,248,0.26)" : "rgba(255,241,204,0.16)");
  hz.addColorStop(1, "rgba(255,241,204,0)");
  ctx.fillStyle = hz;
  ctx.fillRect(0, horizon - 12, W, 130);
}

function drawRunway(ctx, cam, dist) {
  const x0 = -76, x1 = -58;
  for (let r = 12; r >= 0; r--) {
    const ahead0 = r * 34 - (dist % 34), ahead1 = ahead0 + 34;
    const a = cam.project(x0, 0, ahead0), b = cam.project(x1, 0, ahead0);
    const c = cam.project(x1, 0, ahead1), d = cam.project(x0, 0, ahead1);
    ctx.fillStyle = r % 2 ? "#97805c" : "#a58a62";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath(); ctx.fill();
    if (r % 2 === 0) {
      ctx.fillStyle = "rgba(255,250,230,0.8)";
      ctx.beginPath();
      ctx.moveTo(lerp(a.x, b.x, 0.46), a.y); ctx.lineTo(lerp(a.x, b.x, 0.54), a.y);
      ctx.lineTo(lerp(d.x, c.x, 0.54), d.y); ctx.lineTo(lerp(d.x, c.x, 0.46), d.y);
      ctx.closePath(); ctx.fill();
    }
  }
}

// ---- named landmarks, one every LANDMARK_EVERY metres ---------------------
// The 24 names from data.js each own a painter kind, cycle in order along
// the flight path, and are announced by a floater as the plane passes them
// (main.js tracks the segment). Sparse on purpose: one or two per screen.
export const LANDMARK_EVERY = 150;
const LANDMARK_KINDS = [
  "barn", "windmill", "pond", "tower", "silo", "tree", "tree", "chapel",
  "bridge", "pond", "chapel", "hay", "bridge", "tree", "barn", "bridge",
  "hay", "hay", "pond", "windmill", "tree", "barn", "silo", "tower",
];
export function landmarkForSeg(seg) {
  const i = ((seg % LANDMARKS.length) + LANDMARKS.length) % LANDMARKS.length;
  return { name: LANDMARKS[i], kind: LANDMARK_KINDS[i], side: hash2(seg, 77) > 0.5 ? 1 : -1 };
}

export function drawLandmarks(ctx, cam, dist, t) {
  const baseSeg = Math.floor(dist / LANDMARK_EVERY);
  const items = [];
  for (let r = 11; r >= 0; r--) {
    const seg = baseSeg + r;
    const ahead = r * LANDMARK_EVERY - (dist % LANDMARK_EVERY) + 40;
    const lm = landmarkForSeg(seg);
    let x;
    if (lm.kind === "bridge") {
      // arch over the river lane where it runs at that distance
      const gseg = Math.floor((dist + ahead) / SEG_LEN);
      x = (Math.round(Math.sin(gseg * 0.16) * 1.6)) * LANE_W + 11;
    } else if (lm.kind === "pond") {
      x = lm.side * (40 + hash2(seg, 13) * 26);
    } else {
      x = lm.side * (56 + hash2(seg, 13) * 40);
    }
    items.push({ seg, ahead, x, kind: lm.kind });
    // an occasional lone tree on the far side, small — texture, not clutter
    if (r < 6 && hash2(seg, 61) > 0.72) {
      items.push({ seg: seg + 900, ahead: ahead + 60, x: -lm.side * (66 + hash2(seg, 41) * 36), kind: "tree" });
    }
  }
  items.sort((a, b) => b.ahead - a.ahead);
  for (const it of items) {
    const p = cam.project(it.x, 0, it.ahead);
    if (p.x < -180 || p.x > cam.W + 180 || p.s < 0.05) continue;
    const s = p.s;
    ctx.fillStyle = "rgba(20,60,20,0.22)";
    ctx.beginPath();
    ctx.ellipse(p.x + 14 * s, p.y + 3 * s, 52 * s, 9 * s, 0, 0, 7);
    ctx.fill();
    if (it.kind === "barn") barn(ctx, p.x, p.y, s);
    else if (it.kind === "windmill") windmill(ctx, p.x, p.y, s, t);
    else if (it.kind === "silo") siloFarm(ctx, p.x, p.y, s);
    else if (it.kind === "tower") waterTower(ctx, p.x, p.y, s);
    else if (it.kind === "bridge") stoneBridge(ctx, p.x, p.y, s);
    else if (it.kind === "pond") pond(ctx, p.x, p.y, s, it.seg);
    else if (it.kind === "chapel") chapel(ctx, p.x, p.y, s);
    else if (it.kind === "tree") tree(ctx, p.x, p.y, s * (0.95 + hash2(it.seg, 3) * 0.6), it.seg);
    else hayBales(ctx, p.x, p.y, s, it.seg);
  }
}
function barn(ctx, x, y, s) {
  const w = 118 * s, h = 72 * s;
  ctx.fillStyle = "#a8432f"; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = "rgba(0,0,0,0.14)"; ctx.fillRect(x, y - h, w / 2, h);
  ctx.strokeStyle = "rgba(255,235,210,0.45)"; ctx.lineWidth = Math.max(1, 2.4 * s);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * w / 5, y - h); ctx.lineTo(x + i * w / 5, y); ctx.stroke();
  }
  ctx.fillStyle = "#6e3a26";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.58, y - h); ctx.lineTo(x - w * 0.3, y - h - 32 * s);
  ctx.lineTo(x + w * 0.3, y - h - 32 * s); ctx.lineTo(x + w * 0.58, y - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7c2d1e"; ctx.fillRect(x - 16 * s, y - 44 * s, 32 * s, 44 * s);
  ctx.strokeStyle = "#f4e8d2"; ctx.lineWidth = Math.max(1, 3.2 * s);
  ctx.strokeRect(x - 16 * s, y - 44 * s, 32 * s, 44 * s);
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y - 44 * s); ctx.lineTo(x + 16 * s, y);
  ctx.moveTo(x + 16 * s, y - 44 * s); ctx.lineTo(x - 16 * s, y);
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8"; ctx.fillRect(x - 8 * s, y - h + 10 * s, 16 * s, 12 * s);
}
function windmill(ctx, x, y, s, t) {
  const h = 146 * s;
  const g = ctx.createLinearGradient(x - 26 * s, 0, x + 26 * s, 0);
  g.addColorStop(0, "#cfc0a4"); g.addColorStop(0.6, "#eadfc6"); g.addColorStop(1, "#ac9c7c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y); ctx.lineTo(x - 13 * s, y - h);
  ctx.lineTo(x + 13 * s, y - h); ctx.lineTo(x + 26 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7d4a34";
  ctx.beginPath();
  ctx.moveTo(x - 17 * s, y - h); ctx.lineTo(x, y - h - 25 * s); ctx.lineTo(x + 17 * s, y - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5a3a26"; ctx.fillRect(x - 8 * s, y - 32 * s, 16 * s, 32 * s);
  ctx.fillStyle = "#ffe9a8"; ctx.fillRect(x - 6 * s, y - h + 32 * s, 12 * s, 13 * s);
  const cx = x, cy = y - h - 5 * s, R = 70 * s, a0 = t * 0.55;
  for (let i = 0; i < 4; i++) {
    const a = a0 + i * Math.PI / 2;
    const ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R;
    ctx.strokeStyle = "#6e5136"; ctx.lineWidth = Math.max(1, 4 * s);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
    const px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2);
    ctx.fillStyle = "rgba(248,240,218,0.92)";
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.32, cy + Math.sin(a) * R * 0.32);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex + px * 16 * s, ey + py * 16 * s);
    ctx.lineTo(cx + Math.cos(a) * R * 0.32 + px * 16 * s, cy + Math.sin(a) * R * 0.32 + py * 16 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(110,81,54,0.7)"; ctx.lineWidth = Math.max(1, 1.6 * s); ctx.stroke();
  }
  ctx.fillStyle = "#7d4a34";
  ctx.beginPath(); ctx.arc(cx, cy, 8 * s, 0, 7); ctx.fill();
}
function siloFarm(ctx, x, y, s) {
  barn(ctx, x - 30 * s, y, s * 0.78);
  const sx = x + 50 * s, w = 33 * s, h = 114 * s;
  const g = ctx.createLinearGradient(sx - w / 2, 0, sx + w / 2, 0);
  g.addColorStop(0, "#93a8b4"); g.addColorStop(0.45, "#dde7ec"); g.addColorStop(1, "#74909e");
  ctx.fillStyle = g; ctx.fillRect(sx - w / 2, y - h, w, h);
  ctx.strokeStyle = "rgba(90,110,124,0.6)"; ctx.lineWidth = Math.max(1, 2 * s);
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(sx - w / 2, y - h + i * h / 6); ctx.lineTo(sx + w / 2, y - h + i * h / 6); ctx.stroke();
  }
  ctx.fillStyle = "#b85a42";
  ctx.beginPath(); ctx.arc(sx, y - h, w / 2, Math.PI, 0); ctx.closePath(); ctx.fill();
}
function waterTower(ctx, x, y, s) {
  const legH = 104 * s, tankW = 72 * s, tankH = 52 * s;
  ctx.strokeStyle = "#5d4a36"; ctx.lineWidth = Math.max(1, 5 * s); ctx.lineCap = "round";
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x + d * 30 * s, y); ctx.lineTo(x + d * 20 * s, y - legH); ctx.stroke();
  }
  ctx.lineWidth = Math.max(1, 3 * s);
  ctx.beginPath();
  ctx.moveTo(x - 27 * s, y - legH * 0.35); ctx.lineTo(x + 24 * s, y - legH * 0.75);
  ctx.moveTo(x + 27 * s, y - legH * 0.35); ctx.lineTo(x - 24 * s, y - legH * 0.75);
  ctx.stroke();
  const ty = y - legH - tankH;
  const g = ctx.createLinearGradient(x - tankW / 2, 0, x + tankW / 2, 0);
  g.addColorStop(0, "#8a6a4c"); g.addColorStop(0.45, "#b08a5e"); g.addColorStop(1, "#6e5138");
  ctx.fillStyle = g;
  rr(ctx, x - tankW / 2, ty, tankW, tankH, 10 * s); ctx.fill();
  ctx.strokeStyle = "rgba(70,48,28,0.65)"; ctx.lineWidth = Math.max(1, 2.4 * s);
  for (const f of [0.28, 0.55, 0.82]) {
    ctx.beginPath(); ctx.moveTo(x - tankW / 2, ty + tankH * f); ctx.lineTo(x + tankW / 2, ty + tankH * f); ctx.stroke();
  }
  ctx.fillStyle = "#7d4a34";
  ctx.beginPath();
  ctx.moveTo(x - tankW * 0.58, ty + 2 * s); ctx.lineTo(x, ty - 26 * s); ctx.lineTo(x + tankW * 0.58, ty + 2 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f4e8d2";
  ctx.font = `900 ${Math.round(15 * s)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("ACE", x, ty + tankH * 0.62);
  ctx.textAlign = "left";
}
function stoneBridge(ctx, x, y, s) {
  const w = 150 * s, deckY = y - 34 * s;
  ctx.fillStyle = "#b9ac94";
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x, deckY - 16 * s, x + w / 2, y);
  ctx.lineTo(x + w / 2, y + 4 * s);
  ctx.quadraticCurveTo(x, deckY + 22 * s, x - w / 2, y + 4 * s);
  ctx.closePath(); ctx.fill();
  // arch opening over the water
  ctx.fillStyle = "rgba(46,96,128,0.9)";
  ctx.beginPath();
  ctx.moveTo(x - 34 * s, y + 3 * s);
  ctx.quadraticCurveTo(x, deckY + 6 * s, x + 34 * s, y + 3 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,78,58,0.8)"; ctx.lineWidth = Math.max(1, 2.4 * s);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 20 * s, deckY - 12 * s + Math.abs(i) * 4 * s);
    ctx.lineTo(x + i * 20 * s, deckY + 8 * s + Math.abs(i) * 5 * s);
    ctx.stroke();
  }
  // parapet + lamp posts
  ctx.strokeStyle = "#8f8065"; ctx.lineWidth = Math.max(1, 4.5 * s); ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - w / 2, deckY - 2 * s);
  ctx.quadraticCurveTo(x, deckY - 20 * s, x + w / 2, deckY - 2 * s);
  ctx.stroke();
  for (const d of [-0.32, 0.32]) {
    const lx = x + d * w, ly = deckY - 14 * s;
    ctx.strokeStyle = "#4a3a28"; ctx.lineWidth = Math.max(1, 3 * s);
    ctx.beginPath(); ctx.moveTo(lx, ly + 8 * s); ctx.lineTo(lx, ly - 14 * s); ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath(); ctx.arc(lx, ly - 18 * s, 5 * s, 0, 7); ctx.fill();
  }
}
function pond(ctx, x, y, s, seed) {
  const rx = 86 * s, ry = 21 * s;
  const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.5, 4, x, y, rx);
  g.addColorStop(0, "#a8d8ea"); g.addColorStop(0.7, "#5da3c4"); g.addColorStop(1, "#3d84ad");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = Math.max(1, 2.2 * s);
  for (let i = 0; i < 3; i++) {
    const yy = y - ry * 0.35 + i * ry * 0.36;
    ctx.beginPath();
    ctx.moveTo(x - rx * (0.55 - i * 0.12), yy);
    ctx.quadraticCurveTo(x, yy + 4 * s, x + rx * (0.5 - i * 0.1), yy);
    ctx.stroke();
  }
  // reeds + a duck or two
  ctx.strokeStyle = "#3f7d38"; ctx.lineWidth = Math.max(1, 2.6 * s); ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const rxp = x - rx * 0.92 + i * rx * 0.3 + hash2(seed, i) * 8 * s;
    const side = i % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(rxp, y + side * ry * 0.55);
    ctx.quadraticCurveTo(rxp + 3 * s, y + side * ry * 0.55 - 16 * s, rxp + 6 * s, y + side * ry * 0.55 - 26 * s);
    ctx.stroke();
  }
  for (const d of [-0.3, 0.22]) {
    const dx = x + d * rx, dy = y + 2 * s;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(dx, dy, 10 * s, 6 * s, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(dx + 9 * s, dy - 6 * s, 4.4 * s, 0, 7); ctx.fill();
    ctx.fillStyle = "#f2a71b";
    ctx.beginPath();
    ctx.moveTo(dx + 12 * s, dy - 6 * s); ctx.lineTo(dx + 18 * s, dy - 4.4 * s); ctx.lineTo(dx + 12 * s, dy - 3 * s);
    ctx.closePath(); ctx.fill();
  }
}
function chapel(ctx, x, y, s) {
  const w = 74 * s, h = 62 * s;
  ctx.fillStyle = "#f2ead8"; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = "rgba(0,0,0,0.10)"; ctx.fillRect(x, y - h, w / 2, h);
  ctx.fillStyle = "#6e5138";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.6, y - h); ctx.lineTo(x, y - h - 34 * s); ctx.lineTo(x + w * 0.6, y - h);
  ctx.closePath(); ctx.fill();
  // spire tower
  const tx = x - w * 0.34;
  ctx.fillStyle = "#e8dcc2"; ctx.fillRect(tx - 13 * s, y - h - 44 * s, 26 * s, 44 * s);
  ctx.fillStyle = "#4c6b7a";
  ctx.beginPath();
  ctx.moveTo(tx - 17 * s, y - h - 44 * s); ctx.lineTo(tx, y - h - 96 * s); ctx.lineTo(tx + 17 * s, y - h - 44 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#f2c94c"; ctx.lineWidth = Math.max(1, 3 * s); ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(tx, y - h - 108 * s); ctx.lineTo(tx, y - h - 92 * s);
  ctx.moveTo(tx - 6 * s, y - h - 102 * s); ctx.lineTo(tx + 6 * s, y - h - 102 * s);
  ctx.stroke();
  // arched windows + door
  ctx.fillStyle = "#7fbcd2";
  for (const d of [-0.05, 0.28]) {
    const wx = x + d * w;
    ctx.beginPath();
    ctx.moveTo(wx - 7 * s, y - 12 * s); ctx.lineTo(wx - 7 * s, y - 34 * s);
    ctx.arc(wx, y - 34 * s, 7 * s, Math.PI, 0);
    ctx.lineTo(wx + 7 * s, y - 12 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#5a3a26";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.36, y); ctx.lineTo(x + w * 0.36, y - 26 * s);
  ctx.arc(x + w * 0.36 + 8 * s, y - 26 * s, 8 * s, Math.PI, 0);
  ctx.lineTo(x + w * 0.36 + 16 * s, y);
  ctx.closePath(); ctx.fill();
}
function tree(ctx, x, y, s, seed) {
  ctx.strokeStyle = "#5f4028"; ctx.lineWidth = Math.max(1, 7 * s); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4 * s, y - 34 * s, x, y - 56 * s); ctx.stroke();
  ctx.lineWidth = Math.max(1, 4 * s);
  ctx.beginPath(); ctx.moveTo(x, y - 38 * s); ctx.lineTo(x - 23 * s, y - 64 * s);
  ctx.moveTo(x, y - 44 * s); ctx.lineTo(x + 25 * s, y - 70 * s); ctx.stroke();
  const greens = ["#2f7034", "#3c8a3e", "#4da348", "#67b356"];
  for (let i = 0; i < 9; i++) {
    const a = hash2(seed, i) * 6.28, d = hash2(seed, i + 20) * 32 * s;
    const cx = x + Math.cos(a) * d, cy = y - 80 * s + Math.sin(a) * d * 0.62;
    ctx.fillStyle = greens[i % 4];
    ctx.beginPath(); ctx.arc(cx, cy, (23 + hash2(seed, i + 40) * 15) * s, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,246,190,0.42)";
  ctx.beginPath(); ctx.arc(x - 13 * s, y - 95 * s, 19 * s, 0, 7); ctx.fill();
  if (seed % 3 === 0) {
    ctx.fillStyle = "#d0402e";
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(x + (hash2(seed, i + 60) - 0.5) * 62 * s, y - 64 * s - hash2(seed, i + 70) * 38 * s, 3.5 * s, 0, 7);
      ctx.fill();
    }
  }
}
function hayBales(ctx, x, y, s, seed) {
  for (let i = 0; i < 3; i++) {
    const bx = x + (i - 1) * 43 * s, r = (16 + hash2(seed, i) * 6) * s;
    const g = ctx.createRadialGradient(bx - r * 0.3, y - r * 1.3, 2, bx, y - r, r * 1.4);
    g.addColorStop(0, "#ecd078"); g.addColorStop(1, "#bd9234");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, y - r, r, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(150,104,30,0.7)"; ctx.lineWidth = Math.max(1, 2 * s);
    for (const f of [0.72, 0.46, 0.22]) {
      ctx.beginPath(); ctx.arc(bx, y - r, r * f, 0, 7); ctx.stroke();
    }
  }
}

// ---- spray gates -----------------------------------------------------------
// Only the next gate is dressed: full gold ring plus a label badge riding
// ABOVE the ring where the plane can never cover it. Later gates are small
// translucent rings with no labels — the sky stays clean.
export function drawGate(ctx, cam, gate, ahead, t, isNext) {
  const p = cam.project(gate.x, gate.alt, ahead);
  const R = 176 * p.s * (gate.r || 1);
  if (R < 4 || p.x < -R - 60 || p.x > cam.W + R + 60) return p;
  if (gate.done) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = "rgba(110,220,140,0.55)";
    ctx.lineWidth = Math.max(2, 6 * p.s);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = Math.max(2, 5 * p.s); ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-R * 0.27, 0); ctx.lineTo(-R * 0.08, R * 0.24); ctx.lineTo(R * 0.32, -R * 0.26);
    ctx.stroke();
    ctx.restore();
    return p;
  }
  if (!isNext) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = "rgba(220,240,255,0.05)";
    ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,222,140,0.48)";
    ctx.lineWidth = Math.max(2, 6 * p.s);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.30)";
    ctx.lineWidth = Math.max(1, 2 * p.s);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.8 - 5 * p.s, 0, 7); ctx.stroke();
    ctx.restore();
    return p;
  }
  // next gate: the one hero ring
  const pulse = 1 + Math.sin(t * 4.2) * 0.04;
  ctx.save();
  ctx.translate(p.x, p.y); ctx.scale(pulse, pulse * 0.95);
  const halo = ctx.createRadialGradient(0, 0, R * 0.55, 0, 0, R * 1.4);
  halo.addColorStop(0, "rgba(255,214,90,0.18)");
  halo.addColorStop(1, "rgba(255,214,90,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, 0, R * 1.4, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,236,170,0.12)";
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  const seg = 10, rot = t * 0.45;
  for (let i = 0; i < seg; i++) {
    const a0 = rot + (i / seg) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2 / seg) * 0.8;
    ctx.strokeStyle = i % 2 ? "#fff6da" : "#ffb81e";
    ctx.lineWidth = Math.max(3, 12 * p.s);
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(120,70,10,0.5)";
  ctx.lineWidth = Math.max(1, 2.2 * p.s);
  ctx.beginPath(); ctx.arc(0, 0, R + 8 * p.s, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, R - 8 * p.s, 0, 7); ctx.stroke();
  // side chevrons pointing in
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#ffb81e";
    const cx = dir * R * 1.24, cy = Math.sin(t * 4.2) * 5;
    ctx.beginPath();
    ctx.moveTo(cx - dir * 9 * p.s, cy - 15 * p.s);
    ctx.lineTo(cx + dir * 11 * p.s, cy);
    ctx.lineTo(cx - dir * 9 * p.s, cy + 15 * p.s);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // label badge above the ring top — never behind the plane, never clipped
  if (R > 26) {
    const label = `GATE ${gate.n}`;
    ctx.save();
    ctx.font = "900 17px system-ui, sans-serif";
    const bw = ctx.measureText(label).width + 34, bh = 32;
    const bx = clamp(p.x - bw / 2, 10, cam.W - bw - 10);
    const by = Math.max(92, p.y - R * pulse - bh - 16);
    ctx.shadowColor = "rgba(90,50,0,0.4)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = "#ffb81e";
    rr(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "rgba(120,70,0,0.55)"; ctx.lineWidth = 2;
    rr(ctx, bx + 1, by + 1, bw - 2, bh - 2, bh / 2); ctx.stroke();
    // little pointer down to the ring
    ctx.fillStyle = "#ffb81e";
    ctx.beginPath();
    ctx.moveTo(p.x - 8, by + bh - 2); ctx.lineTo(p.x + 8, by + bh - 2); ctx.lineTo(p.x, by + bh + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#4a2c00";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }
  return p;
}

// ---- the biplane, rear three-quarter chase view ----------------------------
// We sit behind and slightly above-left of the plane: tail feathers nearest
// the camera at the bottom, fuselage foreshortening away to a small nose
// and prop disc, pilot seen from behind. Banking rolls the whole airframe
// hard and deflects the ailerons, so a turn reads instantly.
export function drawPlane(ctx, x, y, s, bank, pitch, t, spraying, skin) {
  ctx.save();
  ctx.translate(x + bank * 14, y);
  ctx.rotate(bank * 0.78);
  ctx.scale(s * 1.05, s * 0.85 * (1 - pitch * 0.06));
  const body = skin ? "#e8734a" : "#d94835";
  const cream = "#fff3da", teal = "#1f7a72";

  // prop disc at the far nose (drawn first, everything else overlaps it)
  ctx.save();
  ctx.translate(25, -72);
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.beginPath(); ctx.ellipse(0, 0, 56, 44, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 0, 56, 44, 0, 0, 7); ctx.stroke();
  ctx.rotate(t * 2.4);
  for (let i = 0; i < 2; i++) {
    ctx.rotate(Math.PI);
    const pg = ctx.createLinearGradient(0, 0, 0, -46);
    pg.addColorStop(0, "rgba(90,60,35,0.75)");
    pg.addColorStop(1, "rgba(90,60,35,0.10)");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(0, -25, 6.5, 22, 0.14, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#f2c94c";
  ctx.beginPath(); ctx.arc(25, -72, 6, 0, 7); ctx.fill();

  // spray boom under the lower wing
  if (spraying) {
    ctx.strokeStyle = "rgba(70,80,90,0.9)"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-158, 36); ctx.lineTo(150, 36); ctx.stroke();
    ctx.fillStyle = "rgba(190,235,255,0.9)";
    for (let i = 0; i < 11; i++) {
      ctx.beginPath(); ctx.arc(-150 + i * 30, 41, 2.6, 0, 7); ctx.fill();
    }
  }

  // lower wing (nearer, lower), then fuselage over its centre
  wingRear(ctx, -174, 162, 16, 23, 9, body, cream, teal, bank);
  // fuselage: wide at the tail (bottom), tapering away to the nose
  const fg = ctx.createLinearGradient(-24, 0, 30, 0);
  fg.addColorStop(0, shade(body, 0.66)); fg.addColorStop(0.4, body);
  fg.addColorStop(0.66, shade(body, 1.2)); fg.addColorStop(1, shade(body, 0.78));
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-19, 66);
  ctx.quadraticCurveTo(-25, 8, -8, -34);
  ctx.quadraticCurveTo(-1, -60, 10, -68);
  ctx.quadraticCurveTo(24, -64, 27, -38);
  ctx.quadraticCurveTo(30, 10, 20, 66);
  ctx.quadraticCurveTo(0, 76, -19, 66);
  ctx.fill();
  // cream cheatline running away along the flank + side roundel
  ctx.strokeStyle = cream; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(19, 58); ctx.quadraticCurveTo(27, 6, 22, -36); ctx.stroke();
  ctx.fillStyle = teal;
  ctx.beginPath(); ctx.ellipse(17, 30, 8.5, 11, 0.1, 0, 7); ctx.fill();
  ctx.fillStyle = "#f6d97a";
  ctx.beginPath(); ctx.ellipse(17, 30, 4.5, 6, 0.1, 0, 7); ctx.fill();
  // engine cowling at the far end
  ctx.fillStyle = shade(body, 0.82);
  ctx.beginPath(); ctx.ellipse(23, -65, 14, 10, 0, 0, 7); ctx.fill();

  // interplane struts, then the upper wing above everything but the fin
  ctx.strokeStyle = "#6e5136"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const sx of [-146, -82, 80, 142]) {
    ctx.beginPath(); ctx.moveTo(sx, 12); ctx.lineTo(sx * 1.04, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx, 12); ctx.lineTo(sx * 0.88, -40); ctx.stroke();
  }
  wingRear(ctx, -194, 180, -44, 25, 12, body, cream, teal, bank);
  // cabane struts down to the fuselage
  ctx.strokeStyle = "#6e5136"; ctx.lineWidth = 4.5;
  for (const sx of [-26, 34]) {
    ctx.beginPath(); ctx.moveTo(sx * 0.45, -28); ctx.lineTo(sx, -48); ctx.stroke();
  }

  // cockpit + pilot from behind: helmet dome, strap, trailing scarf
  ctx.fillStyle = "#3a2a1c";
  ctx.beginPath(); ctx.ellipse(2, -14, 18, 12, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8a5a38"; ctx.lineWidth = 3.2; ctx.stroke();
  const flutter = Math.sin(t * 9) * 5;
  ctx.fillStyle = "#c0392b"; // scarf streaming back toward the camera
  ctx.beginPath();
  ctx.moveTo(-4, -20);
  ctx.quadraticCurveTo(-34, -6 + flutter, -58, 16 + flutter * 1.7);
  ctx.quadraticCurveTo(-34, 12 + flutter, -8, 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.moveTo(-30, -8 + flutter * 0.7); ctx.lineTo(-20, -12 + flutter * 0.7);
  ctx.lineTo(-24, 4 + flutter); ctx.lineTo(-34, 8 + flutter);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = teal; // jacket shoulders
  ctx.beginPath(); ctx.ellipse(2, -6, 16, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#7a4a2a"; // leather helmet, back of the head only
  ctx.beginPath(); ctx.arc(2, -22, 13.5, 0, 7); ctx.fill();
  ctx.fillStyle = shade("#7a4a2a", 1.3);
  ctx.beginPath(); ctx.arc(-2, -27, 8, 0, 7); ctx.fill();
  ctx.fillStyle = "#4a3220"; // goggle strap around the back
  ctx.fillRect(-11, -24, 26, 4.6);
  ctx.fillStyle = "#e8b48c"; // ears
  ctx.beginPath(); ctx.arc(-11, -18, 3.4, 0, 7); ctx.arc(15, -18, 3.4, 0, 7); ctx.fill();

  // tail feathers, nearest the camera: stabiliser + tall fin with rudder
  ctx.fillStyle = teal;
  ctx.beginPath();
  ctx.moveTo(-90, 56);
  ctx.quadraticCurveTo(-46, 44, 0, 46);
  ctx.quadraticCurveTo(46, 44, 90, 56);
  ctx.quadraticCurveTo(48, 70, 0, 68);
  ctx.quadraticCurveTo(-48, 70, -90, 56);
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.fillRect(-90, 53, 180, 4.5);
  ctx.fillStyle = shade(teal, 0.8); // elevator hinge line
  ctx.fillRect(-84, 62, 168, 3);
  // vertical fin: profile seen three-quarter, rising from the tail
  const finG = ctx.createLinearGradient(-14, 0, 20, 0);
  finG.addColorStop(0, shade(body, 0.78)); finG.addColorStop(0.55, body);
  finG.addColorStop(1, shade(body, 1.18));
  ctx.fillStyle = finG;
  ctx.beginPath();
  ctx.moveTo(-13, 66);
  ctx.quadraticCurveTo(-16, 18, -4, -8);
  ctx.quadraticCurveTo(3, -20, 11, -14);
  ctx.quadraticCurveTo(19, 16, 17, 66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,30,20,0.5)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(9, -10); ctx.quadraticCurveTo(13, 26, 12, 64); ctx.stroke();
  ctx.fillStyle = "#f2c94c"; // quilt patch on the fin
  ctx.beginPath();
  ctx.moveTo(-6, 30); ctx.lineTo(8, 16); ctx.lineTo(11, 38); ctx.lineTo(-2, 50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 16px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("II", 3, 58);
  ctx.textAlign = "left";

  // landing gear + wheel spats below the lower wing
  ctx.strokeStyle = "#4a3a28"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-18, 34); ctx.lineTo(-44, 76); ctx.moveTo(20, 34); ctx.lineTo(44, 76); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-44, 76); ctx.lineTo(44, 76); ctx.stroke();
  for (const sx of [-48, 48]) {
    ctx.fillStyle = teal;
    ctx.beginPath(); ctx.ellipse(sx, 82, 11, 16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(sx, 87, 6, 9.5, 0, 0, 7); ctx.fill();
  }
  // tailwheel
  ctx.fillStyle = "#33302c";
  ctx.beginPath(); ctx.arc(1, 76, 5.5, 0, 7); ctx.fill();
  ctx.restore();
}

// One wing seen from behind: dihedral tips, quilt patches, roundels, and
// ailerons that deflect opposite each other with bank.
function wingRear(ctx, x0, x1, y, thick, dihedral, body, cream, teal, bank) {
  const g = ctx.createLinearGradient(0, y - thick / 2, 0, y + thick / 2);
  g.addColorStop(0, shade(body, 1.3)); g.addColorStop(0.55, body); g.addColorStop(1, shade(body, 0.68));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0, y - dihedral);
  ctx.quadraticCurveTo(x0 + 10, y - dihedral - thick / 2, x0 + 46, y - thick / 2 + 2);
  ctx.lineTo(x1 - 46, y - thick / 2 + 2);
  ctx.quadraticCurveTo(x1 - 10, y - dihedral - thick / 2, x1, y - dihedral);
  ctx.quadraticCurveTo(x1 - 10, y - dihedral + thick / 2, x1 - 46, y + thick / 2);
  ctx.lineTo(x0 + 46, y + thick / 2);
  ctx.quadraticCurveTo(x0 + 10, y - dihedral + thick / 2, x0, y - dihedral);
  ctx.fill();
  // cream leading edge along the top
  ctx.strokeStyle = cream; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0 + 18, y - dihedral - thick / 2 + 5);
  ctx.quadraticCurveTo(0, y - thick / 2 + 3, x1 - 18, y - dihedral - thick / 2 + 5);
  ctx.stroke();
  // muted quilt patches
  const patches = ["#e8c85a", teal, "#7a6ba8", "#5d9c52"];
  const span = x1 - x0;
  for (let i = 0; i < 8; i++) {
    if (i === 3 || i === 4) continue;
    const px = x0 + span * (i / 8) + 6;
    const lift = Math.abs(i - 3.5) / 3.5 * dihedral * 0.8;
    ctx.fillStyle = patches[i % 4];
    ctx.globalAlpha = 0.62;
    ctx.fillRect(px, y - thick / 2 + 7 - lift, span / 8 - 12, thick - 13);
  }
  ctx.globalAlpha = 1;
  for (const u of [0.15, 0.85]) {
    const cx = x0 + span * u;
    const cy = y - dihedral * 0.55;
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(cx, cy, 15, thick * 0.34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = teal;
    ctx.beginPath(); ctx.ellipse(cx, cy, 9.5, thick * 0.22, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f6d97a";
    ctx.beginPath(); ctx.ellipse(cx, cy, 4.5, thick * 0.11, 0, 0, 7); ctx.fill();
  }
  // rib lines
  ctx.strokeStyle = "rgba(90,30,20,0.26)"; ctx.lineWidth = 1.6;
  for (let i = 1; i < 16; i++) {
    const x = x0 + span * i / 16;
    const lift = Math.abs(x) / (span / 2) * dihedral * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y - thick / 2 + 4 - lift);
    ctx.lineTo(x, y + thick / 2 - 4 - lift);
    ctx.stroke();
  }
  // ailerons: outer trailing-edge flaps, deflected by bank
  if (Math.abs(bank) > 0.04) {
    for (const dir of [-1, 1]) {
      const ax0 = dir < 0 ? x0 + 14 : x1 - span * 0.30;
      const ax1 = dir < 0 ? x0 + span * 0.30 : x1 - 14;
      const drop = dir * bank * 13; // down on the rising wing, up on the other
      ctx.fillStyle = shade(body, 0.82);
      ctx.beginPath();
      ctx.moveTo(ax0, y + thick / 2 - dihedral * 0.7);
      ctx.lineTo(ax1, y + thick / 2 - dihedral * 0.35);
      ctx.lineTo(ax1, y + thick / 2 - dihedral * 0.35 + 7 + drop);
      ctx.lineTo(ax0, y + thick / 2 - dihedral * 0.7 + 7 + drop);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(90,30,20,0.5)"; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }
}
