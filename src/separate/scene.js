// SEPARATE: a 27 s cutscene in pink and blue, after the storyboard.
// Every frame is a pure function of the song time.
//
//  0-4.70      a pink blocky figure in purple fog, hearts drifting up; the camera rises
//  4.70-5.37   "Gosh, I hate you."
//  5.37-7.73   over pink clouds, sparkles and streaks
//  7.73-8.93   a grey flash, then "...PLEASE COME BACK"
//  8.93-10.13  pink below, blue tumbling away above: "SEPA  RATE", glass shards
//  10.13-20.63 a four-point star bursts and burns in a pink nebula
//  20.63-26.85 white flash into the title: SEPA / RATE in chrome between neon grids,
//              more flashes at 22.43 and 24.23, then it fades out
import { clamp, easeOutCubic, hash, lerp, prog, smooth } from "../cutscene/util.js";

export const T = { end: 26.85 };

const BEAT = 0.6;
const B0 = 10.66;
const beat = (t, d = 0.12) => (t < B0 ? 0 : Math.exp(-((((t - B0) % BEAT) + BEAT) % BEAT) / d));

const ITALIC = '"Playfair Display", Georgia, serif';
const TAU = Math.PI * 2;

// ---- small helpers --------------------------------------------------------------------------

/** A four-point star: two long thin spikes and a soft core. */
function star4(ctx, x, y, size, alpha, rot = 0, color = "255,230,250") {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalCompositeOperation = "lighter";
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.35);
  core.addColorStop(0, `rgba(${color},${alpha})`);
  core.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = core;
  ctx.fillRect(-size * 0.35, -size * 0.35, size * 0.7, size * 0.7);
  for (const [a, len] of [[0, 1], [Math.PI / 2, 1], [Math.PI / 4, 0.32], [-Math.PI / 4, 0.32]]) {
    ctx.save();
    ctx.rotate(a);
    const g = ctx.createLinearGradient(-size * len, 0, size * len, 0);
    g.addColorStop(0, `rgba(${color},0)`);
    g.addColorStop(0.5, `rgba(${color},${alpha})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-size * len, 0);
    ctx.lineTo(0, -size * 0.022);
    ctx.lineTo(size * len, 0);
    ctx.lineTo(0, size * 0.022);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function heart2d(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.2, x - s * 0.45, y - s * 0.85, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.85, x + s * 0.9, y - s * 0.2, x, y + s * 0.35);
  ctx.fill();
}

function lyric(ctx, st, str, alpha = 1, caps = false) {
  const { W, H } = st;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#f2eef4";
  ctx.font = `italic 400 ${Math.max(16, H * 0.05)}px ${ITALIC}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(caps ? 0.82 : 0.9, 1);
  ctx.fillText(str, 0, 0);
  ctx.restore();
  ctx.restore();
}

function scanlines(ctx, st, a) {
  const { W, H } = st;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = "#000";
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  ctx.restore();
}

function halftone(ctx, st, y0, y1, color, a) {
  const { W, U } = st;
  ctx.save();
  ctx.fillStyle = color;
  const step = 7 * U + 3;
  for (let y = y0; y < y1; y += step) {
    const k = 1 - (y - y0) / (y1 - y0);
    ctx.globalAlpha = a * k;
    for (let x = ((y / step) % 2) * step * 0.5; x < W; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, step * 0.28 * k + 0.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- shots -------------------------------------------------------------------------------------

/** 1: fog; the 3D figure is under this, hearts rise past the lens. */
function hearts(ctx, st, t, a) {
  const { W, H } = st;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const sp = 0.06 + hash(i * 3) * 0.06;
    const y = H * (1.15 - (((t * sp + hash(i * 5)) % 1.3)));
    const x = W * (0.15 + hash(i * 7) * 0.7) + Math.sin(t * 0.8 + i) * W * 0.02;
    const s = H * (0.03 + hash(i * 11) * 0.05);
    ctx.globalAlpha = a * (0.12 + 0.2 * hash(i * 13));
    ctx.fillStyle = "#ff6fb8";
    heart2d(ctx, x, y, s);
  }
  ctx.restore();
}

/**
 * 1: the token sits on a rock in still blue water. Its reflection ripples
 * below the waterline, faint hearts drift in the water, grey clouds above.
 */
const ROCK = [[-1, 1], [-0.97, 0.55], [-0.86, 0.2], [-0.66, 0.02], [-0.4, -0.06], [-0.12, -0.1], [0.18, -0.08], [0.46, -0.02], [0.7, 0.12], [0.88, 0.36], [0.98, 0.7], [1, 1]];
function lake(ctx, st, t) {
  const { W, H } = st;
  const hz = H * 0.6; // waterline
  const z = 1 + prog(t, 0, 4.7) * 0.12; // a slow push in, centred on the waterline
  // ---- above the water
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, hz);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, "#030208");
  sky.addColorStop(0.55, "#0d0922");
  sky.addColorStop(1, "#2a1d6a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, hz);
  if (st.plateGrey) {
    ctx.globalAlpha = 0.5 * smooth(t, 1.6, 3.2);
    ctx.drawImage(st.plateGrey, -W * 0.08 - t * W * 0.012, -H * 0.36, W * 1.2, H * 1.0);
    ctx.globalAlpha = 1;
  }
  ctx.translate(W / 2, hz);
  ctx.scale(z, z);
  // a haze glowing along the horizon behind the rock
  const haze = ctx.createLinearGradient(0, -H * 0.16, 0, 0);
  haze.addColorStop(0, "rgba(90,70,220,0)");
  haze.addColorStop(1, "rgba(120,95,255,0.28)");
  ctx.fillStyle = haze;
  ctx.fillRect(-W, -H * 0.16, W * 2, H * 0.16);
  // the rock
  const rw = W * 0.17;
  const rt = -H * 0.17;
  ctx.beginPath();
  ROCK.forEach(([x, y], i) => {
    const px = x * rw;
    const py = rt + (y + 0.1) * (H * 0.17 + H * 0.015) / 1.1;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  });
  ctx.lineTo(rw, H * 0.02);
  ctx.lineTo(-rw, H * 0.02);
  ctx.closePath();
  const rg = ctx.createLinearGradient(0, rt, 0, 0);
  rg.addColorStop(0, "#1c1538");
  rg.addColorStop(0.25, "#0c0819");
  rg.addColorStop(1, "#06040c");
  ctx.fillStyle = rg;
  ctx.fill();
  ctx.strokeStyle = "rgba(170,150,255,0.16)";
  ctx.lineWidth = Math.max(1, H * 0.003);
  ctx.stroke();
  // the token, sitting on top
  const th = H * 0.36;
  const ty = rt - th * 0.34;
  const tok = st.tok;
  if (tok) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.55 + 0.1 * Math.sin(t * 2.2);
    const hs = th * tok.haloScale;
    ctx.drawImage(tok.glow, -hs / 2, ty - hs / 2, hs, hs);
    ctx.restore();
    ctx.drawImage(tok.pink, -th / 2, ty - th / 2, th, th);
  } else {
    // no token: a small pink silhouette sitting there
    ctx.fillStyle = "#c04a8c";
    ctx.fillRect(-th * 0.16, ty - th * 0.1, th * 0.32, th * 0.34);
    ctx.fillRect(-th * 0.1, ty - th * 0.34, th * 0.2, th * 0.22);
  }
  ctx.restore();
  // ---- the water: the scene above, mirrored, rippling
  const water = ctx.createLinearGradient(0, hz, 0, H);
  water.addColorStop(0, "#2c34b8");
  water.addColorStop(0.35, "#1a1f86");
  water.addColorStop(1, "#06082a");
  ctx.fillStyle = water;
  ctx.fillRect(0, hz, W, H - hz);
  const c = ctx.canvas;
  const r = c.width / W;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.55;
  const step = Math.max(2, Math.round(3 * r));
  const top = Math.round(hz * r);
  for (let y = top; y < c.height; y += step) {
    const d = (y - top) / r; // depth below the waterline, CSS px
    const sy = top - d * r * 1.05 - step;
    if (sy < 0) break;
    const amp = (1.5 + d * 0.05) * r;
    const dx = Math.sin(d * 0.11 - t * 2.4) * amp + Math.sin(d * 0.037 + t * 1.3) * amp * 0.6;
    ctx.drawImage(c, 0, sy, c.width, step, dx, y, c.width, step);
  }
  ctx.restore();
  // tint the reflection blue and darken it with depth
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  const tint = ctx.createLinearGradient(0, hz, 0, H);
  tint.addColorStop(0, "#8a96ff");
  tint.addColorStop(1, "#3a46c8");
  ctx.fillStyle = tint;
  ctx.fillRect(0, hz, W, H - hz);
  ctx.globalCompositeOperation = "lighter";
  // light glancing off the surface
  for (let i = 0; i < 26; i++) {
    const d = hash(i * 7) ** 1.6;
    const y = hz + d * (H - hz);
    const len = W * (0.04 + hash(i * 3) * 0.1) * (1 - d * 0.5);
    const x = ((hash(i * 5) * W * 1.4 + t * W * 0.01 * (1 + hash(i))) % (W * 1.4)) - W * 0.2;
    ctx.globalAlpha = (0.06 + 0.1 * (1 - d)) * (0.6 + 0.4 * Math.sin(t * 2 + i));
    ctx.fillStyle = "#b8c4ff";
    ctx.fillRect(x, y, len, Math.max(1, H * 0.0025));
  }
  // the bright waterline
  const wl = ctx.createLinearGradient(0, hz - H * 0.01, 0, hz + H * 0.03);
  wl.addColorStop(0, "rgba(140,130,255,0)");
  wl.addColorStop(0.3, "rgba(150,140,255,0.16)");
  wl.addColorStop(1, "rgba(120,110,255,0)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = wl;
  ctx.fillRect(0, hz - H * 0.01, W, H * 0.04);
  // faint hearts in the water, drifting and fading
  for (let i = 0; i < 12; i++) {
    const life = (t * (0.12 + hash(i * 3) * 0.08) + hash(i * 5)) % 1;
    const x = W * (0.08 + hash(i * 7) * 0.84) + Math.sin(t * 0.7 + i * 2) * W * 0.015;
    const y = hz + (H - hz) * (0.15 + hash(i * 11) * 0.8) - life * H * 0.05;
    const sz = H * (0.018 + hash(i * 13) * 0.03) * (1 - (y - hz) / H * 0.3);
    ctx.globalAlpha = Math.sin(life * Math.PI) * (0.1 + 0.12 * hash(i * 17)) * smooth(t, 0.8, 2.2);
    ctx.fillStyle = i % 3 ? "#ff7fc8" : "#c9a4ff";
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.75); // seen through the water, a little flattened
    heart2d(ctx, 0, 0, sz);
    ctx.restore();
  }
  ctx.restore();
  // low mist over the water
  const mist = ctx.createLinearGradient(0, hz - H * 0.06, 0, hz + H * 0.08);
  mist.addColorStop(0, "rgba(110,90,230,0)");
  mist.addColorStop(0.5, "rgba(110,90,230,0.16)");
  mist.addColorStop(1, "rgba(110,90,230,0)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, hz - H * 0.06, W, H * 0.14);
  // the light catching the token
  const glint = smooth(t, 3.0, 3.3) * (1 - smooth(t, 4.2, 4.6));
  if (glint > 0) star4(ctx, W * 0.53, hz - H * 0.2 * z, H * 0.08, glint * 0.8, 1.1);
  scanlines(ctx, st, 0.15);
  const dark = 1 - smooth(t, 0.4, 2.4);
  if (dark > 0.01) {
    ctx.fillStyle = `rgba(0,0,0,${dark})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/** 3: flying over pink clouds. */
function clouds(ctx, st, t) {
  const { W, H, A } = st;
  const lt = t - 5.37;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#8a1a66");
  sky.addColorStop(0.5, "#5c1046");
  sky.addColorStop(1, "#1a0414");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (st.plate) {
    // the cloud plate from the original, drifting and slowly pushing in
    const z = 1.04 + lt * 0.025;
    const pw = W * z;
    const ph = Math.max(H, (W * 720) / 1280) * z;
    ctx.drawImage(st.plate, (W - pw) / 2 - lt * W * 0.012, (H - ph) / 2, pw, ph);
  }
  if (!st.plate) halftone(ctx, st, 0, H * 0.2, "rgba(255,150,220,1)", 0.35);
  // without the plate: two layers of generated cloud band drifting at different speeds
  for (const [k, y, s, a] of st.plate ? [] : [[0.05, 0.42, 1.25, 0.85], [0.11, 0.5, 1.6, 0.95]]) {
    const w = W * s;
    const off = -((lt * k * W) % w);
    for (let i = -1; i < 3; i++) {
      ctx.globalAlpha = a;
      ctx.drawImage(A.cloudBand, off + i * w, H * y - w * 0.176, w, w * 0.352);
    }
  }
  ctx.globalAlpha = 1;
  // fine diagonal streaks and four-point sparkles
  ctx.save();
  ctx.strokeStyle = "rgba(255,230,250,0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 22; i++) {
    const x = (((hash(i * 3) + lt * (0.15 + hash(i) * 0.2)) % 1.2) - 0.1) * W;
    const y = H * (0.3 + hash(i * 7) * 0.45);
    ctx.moveTo(x, y);
    ctx.lineTo(x - W * 0.04, y + H * 0.012);
  }
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const tw = Math.max(0, Math.sin(t * 2.3 + i * 1.7));
    star4(ctx, W * (0.1 + hash(i * 17) * 0.85), H * (0.25 + hash(i * 19) * 0.5), H * (0.02 + tw * 0.025), 0.4 + tw * 0.6);
  }
  const v = ctx.createLinearGradient(0, H * 0.7, 0, H);
  v.addColorStop(0, "rgba(20,0,16,0)");
  v.addColorStop(1, "rgba(20,0,16,0.9)");
  ctx.fillStyle = v;
  ctx.fillRect(0, H * 0.7, W, H * 0.3);
}

/** 5: the four-point star burning in a pink nebula. */
function starShot(ctx, st, t) {
  const { W, H, A } = st;
  const lt = t - 10.13;
  ctx.fillStyle = "#070309";
  ctx.fillRect(0, 0, W, H);
  const cx = W * 0.5 + Math.sin(t * 0.7) * W * 0.03;
  const cy = H * 0.5 + Math.sin(t * 0.9) * H * 0.03;
  // a faint colour wash: magenta above, deep blue below
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, "rgba(90,10,60,0.55)");
  wash.addColorStop(0.5, "rgba(20,6,28,0)");
  wash.addColorStop(1, "rgba(16,26,60,0.6)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // the light pouring out: two copies of the ray texture, slowly turning and
  // growing so the rays seem to stream outward
  const pulse = 1 + beat(t) * 0.05;
  for (let k = 0; k < 2; k++) {
    const ph = (lt * 0.18 + k * 0.5) % 1;
    const sc = H * (1.9 + ph * 1.1) * pulse;
    ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.95;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(k * 1.7 + lt * 0.02);
    ctx.drawImage(A.rays, -sc / 2, -sc / 2, sc, sc);
    ctx.restore();
  }
  // smoke curling around the star
  ctx.globalAlpha = 0.28;
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.12);
  ctx.drawImage(A.nebula, -H * 0.42, -H * 0.42, H * 0.84, H * 0.84);
  ctx.rotate(-t * 0.25);
  ctx.globalAlpha = 0.2;
  ctx.scale(1.3, 1);
  ctx.drawImage(A.nebula, -H * 0.3, -H * 0.3, H * 0.6, H * 0.6);
  ctx.restore();
  // a few fine streaks flying past
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 24; i++) {
    const a = hash(i * 3) * TAU;
    const sp = 0.3 + hash(i * 5) * 0.4;
    const k = (lt * sp + hash(i * 7)) % 1;
    const r0 = H * (0.12 + k * 0.6);
    const r1 = r0 + H * (0.04 + k * 0.12);
    const below = Math.sin(a) > 0;
    ctx.strokeStyle = below ? `rgba(150,170,235,${Math.sin(k * Math.PI) * 0.25})` : `rgba(240,90,190,${Math.sin(k * Math.PI) * 0.25})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  // tiny stars in the dark
  ctx.fillStyle = "#cfd6ff";
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.3 + 0.5 * hash(i * 41 + Math.floor(t * 3));
    ctx.fillRect(hash(i * 43) * W, hash(i * 47) * H, 1.5, 1.5);
  }
  // drifting droplets
  ctx.fillStyle = "rgba(255,150,220,0.85)";
  for (let i = 0; i < 7; i++) {
    const a = hash(i * 23) * TAU;
    const k = (lt * (0.08 + hash(i) * 0.08) + hash(i * 29)) % 1;
    const r = H * (0.1 + k * 0.5);
    ctx.globalAlpha = Math.sin(k * Math.PI);
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.5, 5, a, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // the star: a burst on arrival, a beat in its glow
  const burst = Math.exp(-lt / 0.35);
  const size = H * (0.26 + burst * 0.3 + beat(t) * 0.04) * (1 + 0.04 * Math.sin(t * 3.1));
  const rot = -0.32 + Math.sin(t * 0.4) * 0.06;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, H * 0.35);
  glow.addColorStop(0, `rgba(255,170,235,${0.14 + burst * 0.12})`);
  glow.addColorStop(1, "rgba(255,120,220,0)");
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = glow;
  ctx.fillRect(cx - H * 0.35, cy - H * 0.35, H * 0.7, H * 0.7);
  ctx.restore();
  star4(ctx, cx, cy, size, 1, rot);
  star4(ctx, cx, cy, size * 0.55, 0.9, rot + 0.04, "255,255,255");
  // the last moments: it swells into the white flash
  const swell = smooth(t, 19.9, 20.63);
  if (swell > 0) star4(ctx, cx, cy, H * (0.5 + swell * 2.5), swell, rot);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.8)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

/** Chrome title lettering with a lens-flare streak. */
function chrome(ctx, st, str, x, y, size, palette, t, flare) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -0.18, 1, 0, 0); // italic lean
  ctx.font = `900 ${size}px ${ITALIC}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const g = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
  palette.forEach(([k, c]) => g.addColorStop(k, c));
  ctx.lineWidth = size * 0.06;
  ctx.strokeStyle = palette[palette.length - 1][1];
  ctx.strokeText(str, 0, 0);
  ctx.fillStyle = g;
  ctx.shadowColor = flare;
  ctx.shadowBlur = size * 0.35;
  ctx.fillText(str, 0, 0);
  ctx.restore();
  // horizontal flare through the word
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const fw = size * (4 + Math.sin(t * 3) * 0.3);
  const fg = ctx.createLinearGradient(x - fw, 0, x + fw, 0);
  fg.addColorStop(0, "rgba(0,0,0,0)");
  fg.addColorStop(0.5, flare);
  fg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fg;
  ctx.fillRect(x - fw, y - size * 0.035, fw * 2, size * 0.07);
  const core = ctx.createRadialGradient(x - size * 0.6, y, 0, x - size * 0.6, y, size * 0.6);
  core.addColorStop(0, "rgba(255,255,255,0.8)");
  core.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = core;
  ctx.fillRect(x - size * 1.2, y - size * 0.6, size * 1.2, size * 1.2);
  ctx.restore();
}

function titleOverlay(ctx, st, t) {
  const { W, H } = st;
  // diagonal speed streaks
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const dark = ctx.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, W * 0.45);
  dark.addColorStop(0, "rgba(0,0,0,0.55)");
  dark.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = dark;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "rgba(230,210,255,0.5)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 60; i++) {
    const k = (t * (0.35 + hash(i) * 0.3) + hash(i * 3)) % 1;
    const x = W * (-0.1 + k * 1.2);
    const y = H * (0.1 + hash(i * 7) * 0.8) + k * H * 0.4;
    ctx.moveTo(x, y);
    ctx.lineTo(x - W * 0.07, y - H * 0.04);
  }
  ctx.stroke();
  ctx.restore();
  const size = H * 0.12;
  chrome(ctx, st, "SEPA", W * 0.26, H * 0.37, size, [[0, "#fff0fb"], [0.45, "#ff9ad6"], [0.55, "#b24fa0"], [1, "#ffd6f2"]], t, "rgba(255,120,210,0.9)");
  chrome(ctx, st, "RATE", W * 0.68, H * 0.69, size, [[0, "#f0f4ff"], [0.45, "#8fb0ff"], [0.55, "#3d55c8"], [1, "#dbe4ff"]], t, "rgba(120,150,255,0.9)");
  for (let i = 0; i < 10; i++) {
    const tw = Math.max(0, Math.sin(t * 2.6 + i * 1.9));
    star4(ctx, W * (0.08 + hash(i * 31) * 0.84), H * (0.15 + hash(i * 37) * 0.7), H * (0.015 + tw * 0.03), 0.3 + tw * 0.7);
  }
  // little hearts drifting
  ctx.save();
  ctx.strokeStyle = "rgba(255,170,230,0.6)";
  for (let i = 0; i < 8; i++) {
    const x = W * (0.1 + hash(i * 41) * 0.4);
    const y = H * (0.3 + hash(i * 43) * 0.5) - ((t * 0.04 * H) % (H * 0.2));
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  halftone(ctx, st, 0, H * 0.12, "rgba(255,120,200,1)", 0.4);
}

/**
 * The player's token in place of the pink figure: tinted pink, with a soft
 * pink glow around its outline, sized to the figure it replaces.
 */
function drawToken(ctx, st, world, shot, t, which = "pink") {
  const { W, H } = st;
  const tok = which === "pink" ? st.tok : st.tok2;
  if (!tok) return;
  const [feet, head] = which === "pink" ? world.pinkSpan(shot) : world.blueSpan();
  const a = world.project(feet, W, H);
  const b = world.project(head, W, H);
  const len = Math.hypot(a.x - b.x, a.y - b.y);
  const h = len * 1.15;
  if (!(h > 2)) return;
  // stand the image along the figure's own axis (feet to head), so a figure
  // tumbling upside down carries its token with it
  const ang = Math.atan2(b.x - a.x, a.y - b.y);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ang);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.8 + 0.15 * Math.sin(t * 2.2);
  const hs = h * tok.haloScale;
  ctx.drawImage(tok.glow, -hs / 2, -hs / 2, hs, hs);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(tok.pink, -h / 2, -h / 2, h, h);
  ctx.restore();
}

/**
 * Soft glow over everything: a small copy of the frame, scaled back up (which
 * blurs it) and added on top. Cheap, and it gives the dreamy bloom of the original.
 */
function bloom(ctx, st, t) {
  const { W, H } = st;
  const c = ctx.canvas;
  const bw = Math.max(32, Math.round(W / 10));
  const bh = Math.max(18, Math.round(H / 10));
  if (!st._bloom || st._bloom.width !== bw || st._bloom.height !== bh) {
    st._bloom = Object.assign(document.createElement("canvas"), { width: bw, height: bh });
  }
  const b = st._bloom.getContext("2d");
  b.globalCompositeOperation = "copy";
  b.drawImage(c, 0, 0, bw, bh);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.3;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(st._bloom, 0, 0, c.width, c.height);
  ctx.restore();
}

// ---- frame -------------------------------------------------------------------------------------

export function render(ctx, st, t) {
  const { W, H, world } = st;
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  if (t < 4.7) {
    lake(ctx, st, t);
  } else if (t < 5.37) {
    lyric(ctx, st, "Gosh, I hate you.", smooth(t, 4.7, 4.78));
  } else if (t < 7.73) {
    clouds(ctx, st, t);
    scanlines(ctx, st, 0.1);
  } else if (t < 8.93) {
    const grey = Math.max(0, 1 - (t - 7.73) / 0.22);
    ctx.fillStyle = `rgba(122,122,122,${grey})`;
    ctx.fillRect(0, 0, W, H);
    lyric(ctx, st, "...PLEASE COME BACK", 1, true);
  } else if (t < 10.13) {
    // pink below, blue tumbling away above
    const bg = ctx.createLinearGradient(0, H, W, 0);
    bg.addColorStop(0, "#7a1468");
    bg.addColorStop(0.35, "#2a0b3c");
    bg.addColorStop(0.6, "#0a0616");
    bg.addColorStop(1, "#16246a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.18;
    ctx.drawImage(st.A.nebula, W * 0.1, -H * 0.2, W * 0.9, H * 1.4);
    ctx.restore();
    halftone(ctx, st, 0, H * 0.18, "rgba(255,90,190,1)", 0.4);
    star4(ctx, W * 0.06, H * 0.62, H * 0.3, 0.9, 0.35, "255,60,170");
    if (world) {
      const cv = world.render(W, H, st.dpr3, t, "split", prog(t, 8.93, 10.13), !!st.tok, !!st.tok2);
      if (st.tok) drawToken(ctx, st, world, "split", t);
      ctx.drawImage(cv, 0, 0, W, H);
      if (st.tok2) drawToken(ctx, st, world, "split", t, "blue");
    }
    ctx.save();
    ctx.fillStyle = "#f3d8ee";
    ctx.shadowColor = "rgba(255,120,210,0.9)";
    ctx.shadowBlur = H * 0.02;
    ctx.font = `italic 500 ${H * 0.06}px ${ITALIC}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(W * 0.5, H * 0.5);
    ctx.scale(0.88, 1);
    ctx.fillText("SEPA", -H * 0.085, 0);
    ctx.fillText("RATE", H * 0.11, 0);
    ctx.restore();
  } else if (t < 20.63) {
    starShot(ctx, st, t);
  } else {
    // the title between the neon grids
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#3a0e30");
    bg.addColorStop(0.5, "#020104");
    bg.addColorStop(1, "#141c55");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (world) ctx.drawImage(world.render(W, H, st.dpr3, t, "title", prog(t, 20.63, 26.85)), 0, 0, W, H);
    titleOverlay(ctx, st, t);
  }

  // white flashes on the cuts into and through the title
  for (const f of [20.63, 22.43, 24.23]) {
    const k = t - f;
    if (k >= 0 && k < 0.6) {
      ctx.fillStyle = `rgba(255,248,255,${Math.exp(-k / 0.16)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  bloom(ctx, st, t);
  // fade out
  const out = smooth(t, 25.6, 26.6);
  if (out > 0.01) {
    ctx.fillStyle = `rgba(0,0,0,${out})`;
    ctx.fillRect(0, 0, W, H);
  }
  // grain
  if (st.grain) {
    if (!st._gp || st._gc !== ctx) {
      st._gp = ctx.createPattern(st.grain, "repeat");
      st._gc = ctx;
    }
    ctx.save();
    ctx.globalAlpha = 0.5;
    const gf = Math.floor(t * 24);
    ctx.translate(-Math.floor(hash(gf) * 256), -Math.floor(hash(gf + 3) * 256));
    ctx.fillStyle = st._gp;
    ctx.fillRect(0, 0, W + 256, H + 256);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Pink versions of the token (built once; nothing is read back from a
 * cross-origin image): the image tinted pink, and a pink glow of its outline.
 */
export function tokenLooks(K, tint = "#e0559c", glowColor = "#ff4fa6") {
  const S = K.base.width;
  const pink = document.createElement("canvas");
  pink.width = pink.height = S;
  const x = pink.getContext("2d");
  x.drawImage(K.base, 0, 0);
  x.globalCompositeOperation = "multiply";
  x.fillStyle = tint;
  x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = "destination-in";
  x.drawImage(K.base, 0, 0);
  const G = K.halo.width;
  const glow = document.createElement("canvas");
  glow.width = glow.height = G;
  const g = glow.getContext("2d");
  g.drawImage(K.halo, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = glowColor;
  g.fillRect(0, 0, G, G);
  return { pink, glow, haloScale: K.haloScale };
}

/** Fractal value noise, for clouds and nebula smoke. */
function makeNoise(seed) {
  const N = 256;
  const g = new Float32Array(N * N);
  let x = seed;
  for (let i = 0; i < g.length; i++) g[i] = (x = (x * 16807) % 2147483647) / 2147483647;
  const at = (i, j) => g[((j & 255) << 8) | (i & 255)];
  const n = (px, py) => {
    const i = Math.floor(px);
    const j = Math.floor(py);
    const fx = px - i;
    const fy = py - j;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  return (px, py, oct = 6) => {
    let v = 0;
    let a = 0.5;
    let f = 1;
    for (let o = 0; o < oct; o++) {
      v += a * n(px * f, py * f);
      f *= 2.03;
      a *= 0.5;
    }
    return v;
  };
}

/** Pre-rendered art: photographic-looking clouds and nebula smoke. */
export function buildArt() {
  const W = 1024;
  const H = 360;
  const fbm = makeNoise(11);
  const cloudBand = document.createElement("canvas");
  cloudBand.width = W;
  cloudBand.height = H;
  const cx = cloudBand.getContext("2d");
  const img = cx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const band = Math.exp(-(((y / H - 0.5) / 0.26) ** 2)); // thickest across the middle
    for (let x = 0; x < W; x++) {
      const u = (x / W) * 6;
      const v = (y / H) * 2.2;
      // tileable across x: blend the noise with a shifted copy
      const k = x / W;
      const wx = fbm(u * 0.7 + 3.1, v * 0.7, 3) * 1.6;
      const wy = fbm(u * 0.7, v * 0.7 + 7.3, 3) * 1.6;
      const d = fbm(u + wx, v + wy) * (1 - k) + fbm(u - 6 + wx, v + wy) * k;
      const dens = Math.max(0, (d - 0.5 + band * 0.2) * 4.5) * band;
      // light from above: compare with the density a little lower
      const d2 = fbm(u + wx, v + wy + 0.05) * (1 - k) + fbm(u - 6 + wx, v + wy + 0.05) * k;
      const shade = 0.72 + Math.max(-0.3, Math.min(0.3, (d - d2) * 6));
      const a = Math.min(1, dens);
      const i = (y * W + x) * 4;
      img.data[i] = 255 * shade;
      img.data[i + 1] = 214 * shade;
      img.data[i + 2] = 236 * shade;
      img.data[i + 3] = 255 * a;
    }
  }
  cx.putImageData(img, 0, 0);
  const S = 384;
  const fbm2 = makeNoise(29);
  const nebula = document.createElement("canvas");
  nebula.width = nebula.height = S;
  const nx = nebula.getContext("2d");
  const nimg = nx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x / S - 0.5;
      const dy = y / S - 0.5;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      // wisps swirling around the centre
      const w = fbm2(Math.cos(a) * 2 + r * 6, Math.sin(a) * 2 + r * 6, 5);
      const v = Math.max(0, w - 0.45) * 2.6 * Math.max(0, 1 - r * 2);
      const i = (y * S + x) * 4;
      const pink = fbm2(x / 60, y / 60, 2);
      nimg.data[i] = 200 + 55 * pink;
      nimg.data[i + 1] = 60 + 50 * (1 - pink);
      nimg.data[i + 2] = 180 + 75 * (1 - pink);
      nimg.data[i + 3] = 255 * Math.min(1, v);
    }
  }
  nx.putImageData(nimg, 0, 0);
  // the light pouring out of the star: thousands of fine soft rays, pink above
  // and blue-grey below, brightest a little way out from the centre
  const R = 512;
  const fbm3 = makeNoise(53);
  const rays = document.createElement("canvas");
  rays.width = rays.height = R;
  const rx = rays.getContext("2d");
  const rimg = rx.createImageData(R, R);
  for (let y = 0; y < R; y++) {
    for (let x = 0; x < R; x++) {
      const dx = x / R - 0.5;
      const dy = y / R - 0.5;
      const r = Math.hypot(dx, dy) * 2; // 0 centre .. 1 edge
      if (r > 1) continue;
      const a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2); // 0..1, seam on the left
      const fine = fbm3(a * 260, 0.3, 2);
      const broad = fbm3(a * 24, 4.1, 3);
      // each ray fades at its own length
      const reach = 0.35 + broad * 0.9;
      const streak = Math.max(0, fine - 0.38) * 2.6 * (0.4 + broad);
      const inner = Math.min(1, Math.max(0, (r - 0.03) / 0.12));
      const fall = Math.exp(-r / (0.22 * reach)) * (1 - r);
      const glow = Math.exp(-r / 0.18) * 0.35; // a soft haze under the rays
      const v = Math.min(1, streak * fall * 1.6 * inner + glow * inner);
      const down = (dy / (r / 2 + 1e-6) + 1) / 2; // 0 top .. 1 bottom
      const i = (y * R + x) * 4;
      rimg.data[i] = 235 - 130 * down;
      rimg.data[i + 1] = 70 + 70 * down;
      rimg.data[i + 2] = 190 + 30 * down;
      rimg.data[i + 3] = 255 * v;
    }
  }
  rx.putImageData(rimg, 0, 0);
  return { cloudBand, nebula, rays };
}
