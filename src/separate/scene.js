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
 * 1: the camera starts under the water, looking down at the dark shape of the
 * token's reflection with faint hearts drifting in the water, then tilts up
 * through the purple mist on the surface to the token sitting on its rock,
 * seen against a magenta sky with pink clouds.
 */
function lake(ctx, st, t) {
  const { W, H } = st;
  // camera: oy is how far below the final framing it looks (in screen heights)
  const tilt = smooth(t, 0.9, 3.5);
  const oy = (1 - tilt) * 1.45 * H;
  const zoom = 1.08 - tilt * 0.08 + prog(t, 3.5, 4.7) * 0.03;
  const tok = st.tok;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.rotate((1 - tilt) * 0.04);
  ctx.translate(-W / 2, -H / 2 - oy);

  // ---- the sky (final framing: 0 .. 0.6 H)
  const mag = smooth(t, 3.0, 4.6);
  const sky = ctx.createLinearGradient(0, -H * 0.2, 0, H * 0.6);
  sky.addColorStop(0, `rgb(${90 + mag * 60},${8 + mag * 6},${70 + mag * 30})`);
  sky.addColorStop(0.35, "#2a0828");
  sky.addColorStop(0.7, "#050208");
  sky.addColorStop(1, "#040208");
  ctx.fillStyle = sky;
  ctx.fillRect(-W * 0.2, -H * 0.3, W * 1.4, H * 0.95);
  if (st.plate) {
    // the pink clouds, greyer at first and pinker as the sky lights up
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.filter = `saturate(${0.45 + mag * 0.55}) brightness(${0.75 + mag * 0.2})`;
    const cw = W * 1.25;
    ctx.drawImage(st.plate, 0, 0, st.plate.width, st.plate.height * 0.62, -W * 0.12 - t * W * 0.01, -H * 0.18, cw, H * 0.6);
    ctx.restore();
    // fade the bottom of the clouds into the dark band
    const fade = ctx.createLinearGradient(0, H * 0.22, 0, H * 0.46);
    fade.addColorStop(0, "rgba(5,2,8,0)");
    fade.addColorStop(1, "rgba(5,2,8,1)");
    ctx.fillStyle = fade;
    ctx.fillRect(-W * 0.2, H * 0.22, W * 1.4, H * 0.3);
  }
  halftone(ctx, st, -H * 0.05, H * 0.12, "rgba(255,90,200,1)", 0.25 * mag);
  for (let i = 0; i < 5; i++) {
    const tw = Math.max(0, Math.sin(t * 2.3 + i * 2.1));
    star4(ctx, W * (0.1 + hash(i * 61) * 0.8), H * (0.02 + hash(i * 67) * 0.3), H * (0.01 + tw * 0.018), mag * (0.4 + tw * 0.6), 0, "255,190,240");
  }

  // ---- the rock and the token sitting on it (seen from behind)
  const th = H * 0.56;
  const tcx = W * 0.5;
  const tcy = H * 0.47;
  ctx.fillStyle = "#0b0716";
  ctx.beginPath();
  ctx.ellipse(tcx, H * 0.8, W * 0.17, H * 0.12, 0, Math.PI, 0);
  ctx.lineTo(tcx + W * 0.17, H * 1.0);
  ctx.lineTo(tcx - W * 0.17, H * 1.0);
  ctx.fill();
  if (tok) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.35;
    const hs = th * tok.haloScale;
    ctx.drawImage(tok.glow, tcx - hs / 2, tcy - hs / 2, hs, hs);
    ctx.restore();
    ctx.drawImage(tok.pink, tcx - th / 2, tcy - th / 2, th, th);
    // a cold light along one edge, like the glint on the figure's arm
    const glint = smooth(t, 3.0, 3.4);
    if (glint > 0) star4(ctx, tcx + th * 0.08, tcy + th * 0.02, H * 0.06, glint * 0.7, 1.2);
  } else {
    ctx.fillStyle = "#c04a8c";
    ctx.fillRect(tcx - th * 0.16, tcy - th * 0.05, th * 0.32, th * 0.34);
    ctx.fillRect(tcx - th * 0.08, tcy - th * 0.28, th * 0.16, th * 0.2);
  }

  // ---- under the water (final framing: below 0.62 H)
  const wTop = H * 0.62;
  const deep = ctx.createLinearGradient(0, wTop, 0, H * 2.6);
  deep.addColorStop(0, "rgba(46,26,110,0.6)");
  deep.addColorStop(0.2, "rgba(30,16,80,0.95)");
  deep.addColorStop(0.6, "#120934");
  deep.addColorStop(1, "#060314");
  ctx.fillStyle = deep;
  ctx.fillRect(-W * 0.2, wTop, W * 1.4, H * 2.1);
  // the token's dark reflection, hanging under the surface, rippling
  if (tok) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.filter = "brightness(0.18) saturate(0.5)";
    const S = tok.pink.width;
    const rows = 40;
    const rh = (th * 1.5) / rows;
    for (let r = 0; r < rows; r++) {
      const dy = r * rh;
      const dx = Math.sin(r * 0.5 - t * 2.2) * W * 0.004 * (1 + r / rows);
      // flipped: the bottom of the image first
      const sy = S - ((r + 1) / rows) * S;
      ctx.drawImage(tok.pink, 0, sy, S, S / rows, tcx - th * 0.75 + dx, wTop + H * 0.18 + dy, th * 1.5, rh + 1);
    }
    ctx.restore();
  }
  // shafts of light falling slantwise through the water
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const x0 = W * (0.02 + i * 0.1 + hash(i * 3) * 0.05);
    const g = ctx.createLinearGradient(x0, H * 1.0, x0 + W * 0.25, H * 2.3);
    const a = 0.035 + 0.025 * Math.sin(t * 1.3 + i);
    g.addColorStop(0, "rgba(170,160,255,0)");
    g.addColorStop(0.5, `rgba(170,160,255,${a})`);
    g.addColorStop(1, "rgba(170,160,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 + W * 0.2, H * 1.0);
    ctx.lineTo(x0 + W * 0.24, H * 1.0);
    ctx.lineTo(x0 + W * 0.02, H * 2.4);
    ctx.lineTo(x0 - W * 0.04, H * 2.4);
    ctx.fill();
  }
  ctx.restore();
  // faint hearts drifting in the water
  for (let i = 0; i < 14; i++) {
    const life = (t * (0.1 + hash(i * 3) * 0.07) + hash(i * 5)) % 1;
    const x = W * (0.12 + hash(i * 7) * 0.76) + Math.sin(t * 0.7 + i * 2) * W * 0.012;
    const y = H * (0.75 + hash(i * 11) * 1.6) - life * H * 0.12;
    const sz = H * (0.03 + hash(i * 13) * 0.045);
    ctx.globalAlpha = Math.sin(life * Math.PI) * (0.18 + 0.14 * hash(i * 17)) * smooth(t, 0.6, 1.6);
    ctx.fillStyle = i % 4 ? "#d0408e" : "#9a5ad8";
    heart2d(ctx, x, y, sz);
  }
  ctx.globalAlpha = 1;
  // the mist lying on the surface: soft-edged, lighter purple, over the token's legs
  const mist = ctx.createLinearGradient(0, H * 0.55, 0, H * 1.25);
  mist.addColorStop(0, "rgba(70,50,170,0)");
  mist.addColorStop(0.15, "rgba(84,46,165,0.45)");
  mist.addColorStop(0.4, "rgba(74,40,155,0.7)");
  mist.addColorStop(0.75, "rgba(56,30,130,0.55)");
  mist.addColorStop(1, "rgba(40,26,110,0)");
  ctx.fillStyle = mist;
  ctx.fillRect(-W * 0.2, H * 0.55, W * 1.4, H * 0.7);
  // drifting wisps
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 6; i++) {
    const x = ((hash(i * 9) * W * 1.6 + t * W * 0.02 * (0.5 + hash(i))) % (W * 1.6)) - W * 0.3;
    const y = H * (0.58 + hash(i * 13) * 0.3);
    const g = ctx.createRadialGradient(x, y, 0, x, y, W * 0.22);
    g.addColorStop(0, "rgba(110,90,220,0.07)");
    g.addColorStop(1, "rgba(110,90,220,0)");
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.25);
    ctx.translate(-x, -y);
    ctx.fillRect(x - W * 0.22, y - W * 0.22, W * 0.44, W * 0.44);
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();

  // thin black bars top and bottom, a soft vignette, scanlines, the fade from black
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#000";
  const bar = H * 0.022 * smooth(t, 1.9, 2.3);
  ctx.fillRect(0, 0, W, bar);
  ctx.fillRect(0, H - bar, W, bar);
  scanlines(ctx, st, 0.15);
  const dark = 1 - smooth(t, 0.6, 2.0);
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
  // tiny curled flecks of light drifting through the clouds, like petals
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const sp = 0.03 + hash(i) * 0.05;
    const x = ((((hash(i * 3) - lt * sp) % 1) + 1) % 1) * W * 1.1 - W * 0.05;
    const y = H * (0.05 + hash(i * 7) * 0.75) + Math.sin(lt * 1.3 + i) * H * 0.01 + lt * H * 0.008;
    const len = H * (0.006 + hash(i * 11) * 0.012);
    const rot = hash(i * 13) * TAU + lt * (hash(i * 17) - 0.5) * 3;
    ctx.globalAlpha = (0.35 + 0.45 * hash(i * 19)) * (0.6 + 0.4 * Math.sin(t * 3 + i));
    ctx.strokeStyle = "#ffe6f8";
    ctx.lineWidth = Math.max(1, H * 0.0022);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.arc(0, len * 1.2, len * 1.2, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.6);
    ctx.stroke();
    ctx.restore();
  }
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
/**
 * 2: "SEPA RATE". Black, with a magenta haze on the left and a violet-blue one on
 * the right. The pink token (deep magenta, rim-lit) bottom left, the blue token
 * upside down top right, a wire triangle between them, white shards.
 */
function dots(ctx, st, x0, y0, rx, ry, color, a) {
  const { U } = st;
  const step = 7 * U + 3;
  ctx.save();
  ctx.fillStyle = color;
  for (let y = y0 - ry; y < y0 + ry; y += step) {
    for (let x = x0 - rx + ((Math.round(y / step) % 2) * step) / 2; x < x0 + rx; x += step) {
      const d = Math.hypot((x - x0) / rx, (y - y0) / ry);
      if (d >= 1) continue;
      const k = 1 - d;
      ctx.globalAlpha = a * k;
      ctx.beginPath();
      ctx.arc(x, y, step * 0.22 * Math.min(1, k * 1.5) + 0.3, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
function rimToken(ctx, tok, x, y, size, rot, t, glowA) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = glowA * (0.9 + 0.1 * Math.sin(t * 3));
  const hs = size * tok.haloScale;
  ctx.drawImage(tok.glow, -hs * 0.47, -hs * 0.47, hs * 0.94, hs * 0.94);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(tok.pink, -size / 2, -size / 2, size, size);
  ctx.restore();
}
function splitShot(ctx, st, t, world) {
  const { W, H } = st;
  const lt = t - 8.93;
  const k = prog(t, 8.93, 10.13);
  // the camera starts close and settles back
  const z = 1 + 0.16 * Math.exp(-lt / 0.22) - k * 0.03;
  ctx.fillStyle = "#040108";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, r, c] of [
    [0.2, 0.15, 0.45, "130,12,96,0.42"],
    [0.5, 0.4, 0.22, "110,20,140,0.28"],
    [0.6, 0.18, 0.22, "80,36,160,0.22"],
    [0.88, 0.75, 0.4, "36,40,160,0.38"],
    [0.0, 0.58, 0.2, "190,16,130,0.25"],
  ]) {
    const g = ctx.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r);
    g.addColorStop(0, `rgba(${c})`);
    g.addColorStop(1, `rgba(${c.replace(/[\d.]+$/, "0")})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  dots(ctx, st, W * 0.3, 0, W * 0.45, H * 0.5, "rgba(255,90,200,1)", 0.3);
  dots(ctx, st, W * 0.92, H * 1.0, W * 0.4, H * 0.4, "rgba(110,120,255,1)", 0.3);
  dots(ctx, st, W * 0.85, H * 0.05, W * 0.25, H * 0.25, "rgba(140,140,255,1)", 0.2);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  // a thin pink line, like a thread between them
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const ln = ctx.createLinearGradient(0, H * 0.62, W * 0.58, H * 0.36);
  ln.addColorStop(0, "rgba(255,60,180,0.6)");
  ln.addColorStop(1, "rgba(255,60,180,0)");
  ctx.strokeStyle = ln;
  ctx.lineWidth = Math.max(1, H * 0.002);
  ctx.beginPath();
  ctx.moveTo(0, H * 0.64);
  ctx.lineTo(W * 0.58, H * 0.37);
  ctx.stroke();
  ctx.restore();
  // the wire triangle, turning in depth
  const tw = Math.cos(t * 1.4);
  const tri = [[0.535, 0.13 - k * 0.02], [0.535 + 0.085 * tw, 0.46], [0.535 - 0.01 * tw, 0.47]];
  ctx.save();
  ctx.strokeStyle = "rgba(235,225,255,0.85)";
  ctx.lineWidth = Math.max(1, H * 0.0025);
  ctx.shadowColor = "rgba(200,170,255,0.8)";
  ctx.shadowBlur = H * 0.008;
  ctx.beginPath();
  tri.forEach(([x, y], n) => (n ? ctx.lineTo(W * x, H * y) : ctx.moveTo(W * x, H * y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // the blue one, upside down, drifting away up to the right
  const bx = W * (0.8 + k * 0.03);
  const by = H * (0.2 - k * 0.06);
  const bs = H * 0.95;
  if (st.tok2) rimToken(ctx, st.tok2, bx, by, bs, Math.PI - 0.08 - k * 0.06, t, 0.55);
  else if (world) {
    const cv = world.render(W, H, st.dpr3, t, "split", k, true, false);
    ctx.drawImage(cv, 0, 0, W, H);
  }
  // white shards around the blue one
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = Math.max(1, H * 0.002);
  for (let i = 0; i < 6; i++) {
    const x = W * (0.72 + hash(i * 7) * 0.26) + Math.sin(t * 0.8 + i) * W * 0.01;
    const y = H * (0.25 + hash(i * 11) * 0.6) - lt * H * 0.03;
    const s2 = H * (0.012 + hash(i * 13) * 0.02);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (1 + hash(i)) + i);
    ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(t * 2 + i)));
    ctx.beginPath();
    ctx.moveTo(0, -s2);
    ctx.lineTo(s2 * 0.5, s2 * 0.8);
    ctx.lineTo(-s2 * 0.6, s2 * 0.5);
    ctx.closePath();
    if (i % 3 === 2) ctx.stroke();
    else ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // the pink one, bottom left
  const px = W * 0.25;
  const py = H * (0.8 - k * 0.015);
  const ps = H * 0.92;
  if (st.tokS) rimToken(ctx, st.tokS, px, py, ps, 0.02, t, 0.6);
  // a long magenta flare reaching in from the left edge, and a sparkle by the pink one's head
  star4(ctx, W * 0.075, H * 0.6, H * 0.42, 0.9, 0.42, "255,40,170");
  star4(ctx, W * 0.075, H * 0.6, H * 0.18, 0.7, 0.42, "255,120,210");
  star4(ctx, px + H * 0.03, py - ps * 0.27, H * 0.07, 0.9, 0, "255,235,250");
  ctx.restore();
  // the words
  const tz = 1 + 0.45 * Math.exp(-lt / 0.2);
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.scale(tz, tz);
  ctx.fillStyle = "#f8e2f4";
  ctx.shadowColor = "rgba(255,110,220,0.95)";
  ctx.shadowBlur = H * 0.025;
  ctx.font = `italic 400 ${H * 0.068}px ${ITALIC}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SEPA", -H * 0.105, 0);
  ctx.fillText("RATE", H * 0.115, 0);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.6;
  ctx.fillText("SEPA", -H * 0.105, 0);
  ctx.fillText("RATE", H * 0.115, 0);
  ctx.restore();
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function starShot(ctx, st, t) {
  const { W, H, A } = st;
  const lt = t - 10.13;
  ctx.fillStyle = "#050208";
  ctx.fillRect(0, 0, W, H);
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, "rgba(70,6,46,0.45)");
  wash.addColorStop(0.45, "rgba(10,4,14,0)");
  wash.addColorStop(1, "rgba(18,30,58,0.45)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  const cx = W * 0.5 + Math.sin(t * 0.5) * W * 0.015;
  const cy = H * 0.48 + Math.sin(t * 0.7) * H * 0.015;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // flying through the smoke tunnel: three copies zooming outward, cross-fading
  for (let k = 0; k < 3; k++) {
    const ph = (lt * 0.14 + k / 3) % 1;
    const sc = H * (1.1 + ph * 2.4);
    ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(k * 2.1 + lt * 0.025 * (k % 2 ? 1 : -1));
    ctx.drawImage(A.tunnel, -sc / 2, -sc / 2, sc, sc);
    ctx.restore();
  }
  // a soft magenta haze around the star and a plume of pink rising above it
  const hz = ctx.createRadialGradient(cx, cy, 0, cx, cy, H * 0.38);
  hz.addColorStop(0, "rgba(200,60,170,0.35)");
  hz.addColorStop(1, "rgba(200,60,170,0)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = hz;
  ctx.fillRect(cx - H * 0.4, cy - H * 0.4, H * 0.8, H * 0.8);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.16, 1);
  const pl = ctx.createRadialGradient(0, -H * 0.12, 0, 0, -H * 0.12, H * 0.24);
  const fl = 0.3 + 0.1 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 11.1);
  pl.addColorStop(0, `rgba(255,70,180,${fl})`);
  pl.addColorStop(1, "rgba(255,70,180,0)");
  ctx.fillStyle = pl;
  ctx.fillRect(-H * 0.24, -H * 0.36, H * 0.48, H * 0.48);
  ctx.restore();
  // short fine rays right around the core
  const rs = H * (0.75 + beat(t) * 0.08);
  ctx.globalAlpha = 0.55;
  ctx.drawImage(A.rays, cx - rs / 2, cy - rs / 2, rs, rs);
  // a thin lens ring around the core
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,180,240,0.3)";
  ctx.lineWidth = Math.max(1, H * 0.004);
  ctx.beginPath();
  ctx.arc(cx, cy, H * (0.06 + beat(t) * 0.008), 0, TAU);
  ctx.stroke();
  ctx.restore();

  // the star turns steadily clockwise: upright at 11.4 s, a quarter turn every 0.9 s
  const rot = ((t - 11.4) * Math.PI) / 1.8;
  const burst = Math.exp(-lt / 0.22);
  const arm = H * (0.3 + burst * 0.9 + beat(t) * 0.025);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = "lighter";
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, H * 0.07);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.35, "rgba(255,200,245,0.75)");
  core.addColorStop(1, "rgba(255,120,220,0)");
  ctx.fillStyle = core;
  ctx.fillRect(-H * 0.07, -H * 0.07, H * 0.14, H * 0.14);
  ctx.rotate(rot);
  for (let q = 0; q < 4; q++) {
    const len = arm * (q % 2 ? 0.9 : 1.06);
    const wd = H * 0.02 * (1 + burst);
    // glow under the spike, then the white spike tapering to a point
    for (const [w2, c] of [[wd * 3, "rgba(255,120,220,0.25)"], [wd, "rgba(255,246,255,1)"]]) {
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, c);
      g.addColorStop(1, c.replace(/[\d.]+\)$/, "0)"));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -w2);
      ctx.quadraticCurveTo(len * 0.15, -w2 * 0.25, len, 0);
      ctx.quadraticCurveTo(len * 0.15, w2 * 0.25, 0, w2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.rotate(Math.PI / 2);
  }
  ctx.restore();
  // a horizontal lens streak through the core
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const hf = ctx.createLinearGradient(cx - W * 0.4, 0, cx + W * 0.4, 0);
  hf.addColorStop(0, "rgba(255,90,200,0)");
  hf.addColorStop(0.5, "rgba(255,150,230,0.4)");
  hf.addColorStop(1, "rgba(255,90,200,0)");
  ctx.fillStyle = hf;
  ctx.fillRect(cx - W * 0.4, cy - H * 0.004, W * 0.8, H * 0.008);
  ctx.restore();
  // the arrival: the screen-filling flare breaks up into pixels around the core
  if (burst > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const px = H * 0.022;
    for (let i = 0; i < 90; i++) {
      const a = hash(i * 7) * TAU;
      const r = H * (0.1 + hash(i * 11) * 0.12) * (1 + (1 - burst) * 0.6);
      const x = Math.round((cx + Math.cos(a) * r) / px) * px;
      const y = Math.round((cy + Math.sin(a) * r) / px) * px;
      ctx.fillStyle = `rgba(255,230,250,${burst * (0.4 + 0.6 * hash(i * 13))})`;
      ctx.fillRect(x, y, px * (1 + Math.floor(hash(i * 17) * 3)), px);
    }
    ctx.restore();
  }
  // pink petals drifting down, a small hollow triangle, white stars blinking on
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) {
    const k = (lt * (0.05 + hash(i * 3) * 0.05) + hash(i * 5)) % 1;
    const x = W * (0.45 + hash(i * 7) * 0.5) + k * W * 0.08;
    const y = H * (0.3 + k * 0.7);
    ctx.globalAlpha = Math.sin(k * Math.PI);
    ctx.fillStyle = "#ffd6f2";
    ctx.beginPath();
    ctx.ellipse(x, y, H * 0.006, H * 0.012, 0.4 + Math.sin(t * 2 + i) * 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = "#c8c8e8";
  ctx.lineWidth = Math.max(1, H * 0.002);
  const trK = (lt * 0.06) % 1;
  ctx.save();
  ctx.translate(W * (0.58 + trK * 0.3), H * (0.62 + trK * 0.3));
  ctx.rotate(lt * 0.8);
  ctx.beginPath();
  ctx.moveTo(0, -H * 0.018);
  ctx.lineTo(H * 0.016, H * 0.012);
  ctx.lineTo(-H * 0.016, H * 0.012);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const p = (lt * 0.35 + hash(i * 19)) % 1;
    const on = Math.max(0, Math.sin(p * Math.PI));
    star4(ctx, W * (0.1 + hash(i * 23 + Math.floor(lt * 0.35 + hash(i * 19))) * 0.8), H * (0.08 + hash(i * 29 + Math.floor(lt * 0.35 + hash(i * 19))) * 0.6), H * 0.03, on * 0.9);
  }
  ctx.fillStyle = "#cfd6ff";
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.25 + 0.4 * hash(i * 41 + Math.floor(t * 3));
    ctx.fillRect(hash(i * 43) * W, hash(i * 47) * H, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
  // the last moments: it swells into the white flash
  const swell = smooth(t, 19.9, 20.63);
  if (swell > 0) star4(ctx, cx, cy, H * (0.5 + swell * 2.5), swell, rot);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.75)");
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
  ctx.fillRect(x - fw, y - size * 0.05, fw * 2, size * 0.1);
  ctx.fillRect(x - fw * 0.5, y - size * 0.015, fw, size * 0.03);
  const core = ctx.createRadialGradient(x - size * 0.6, y, 0, x - size * 0.6, y, size * 0.6);
  core.addColorStop(0, "rgba(255,255,255,0.35)");
  core.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = core;
  ctx.fillRect(x - size * 1.2, y - size * 0.6, size * 1.2, size * 1.2);
  ctx.restore();
}

function titleOverlay(ctx, st, t) {
  const { W, H } = st;
  // colour: a magenta haze on the left, a deep blue glow low on the right,
  // a black void through the middle
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const lg = ctx.createRadialGradient(0, H * 0.55, 0, 0, H * 0.55, W * 0.45);
  lg.addColorStop(0, "rgba(210,40,140,0.45)");
  lg.addColorStop(1, "rgba(210,40,140,0)");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(W, H, 0, W, H, W * 0.5);
  rg.addColorStop(0, "rgba(70,80,220,0.35)");
  rg.addColorStop(1, "rgba(70,80,220,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // smoky warp streaks rushing up to the right: pink on the left, pale blue on the
  // right, a dark gap between (drawn small, coloured, then added on top)
  const lw = Math.max(64, Math.round(W / 2));
  const lh = Math.max(36, Math.round(H / 2));
  if (!st._warp || st._warp.width !== lw || st._warp.height !== lh) {
    st._warp = Object.assign(document.createElement("canvas"), { width: lw, height: lh });
  }
  const wc = st._warp.getContext("2d");
  wc.globalCompositeOperation = "copy";
  wc.fillStyle = "rgba(0,0,0,0)";
  wc.fillRect(0, 0, lw, lh);
  wc.globalCompositeOperation = "source-over";
  const tex = st.A.warp;
  for (const [sc, speed, a] of [[1.0, 0.22, 0.9], [1.7, 0.36, 0.6]]) {
    wc.save();
    wc.translate(lw * 0.5, lh * 0.5);
    wc.rotate(-0.52);
    const tw = lw * 1.6 * sc;
    const th2 = lh * 2.6;
    const off = -(((t * speed) % 1) * tw);
    wc.globalAlpha = a;
    for (let n = -1; n <= 1; n++) wc.drawImage(tex, off + n * tw - tw * 0.5, -th2 / 2, tw, th2);
    wc.restore();
  }
  wc.globalCompositeOperation = "source-in";
  const col = wc.createLinearGradient(0, lh, lw, 0);
  col.addColorStop(0, "rgba(255,90,190,0.7)");
  col.addColorStop(0.32, "rgba(230,110,220,0.4)");
  col.addColorStop(0.5, "rgba(60,30,90,0.12)");
  col.addColorStop(0.7, "rgba(190,200,255,0.35)");
  col.addColorStop(1, "rgba(220,230,255,0.6)");
  wc.fillStyle = col;
  wc.fillRect(0, 0, lw, lh);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(st._warp, 0, 0, W, H);
  // glitter: fine glowing dust drifting with the streaks
  for (let i = 0; i < 80; i++) {
    const sp = 0.06 + hash(i * 3) * 0.08;
    const k2 = (t * sp + hash(i * 5)) % 1;
    const x = W * (-0.1 + hash(i * 7) * 0.9) + k2 * W * 0.25;
    const y = H * (0.05 + hash(i * 11) * 1.0) - k2 * H * 0.15;
    const left = x < W * 0.5;
    const r = H * (0.0015 + hash(i * 13) * 0.003);
    ctx.globalAlpha = (0.4 + 0.6 * hash(i * 17 + Math.floor(t * 8))) * Math.sin(k2 * Math.PI);
    ctx.fillStyle = left ? "#ffb3e6" : "#dfe6ff";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // drift: the whole layout slides slowly down-left through the shot
  const k = prog(t, 20.63, 26.85);
  const dx = -k * W * 0.03;
  const dy = k * H * 0.05;
  const size = H * 0.115;
  chrome(ctx, st, "SEPA", W * 0.24 + dx, H * 0.37 + dy, size, [[0, "#ffd0f2"], [0.4, "#ff6cc4"], [0.5, "#a0207a"], [0.62, "#ff5cb8"], [1, "#ffb8e8"]], t, "rgba(255,90,200,0.95)");
  chrome(ctx, st, "RATE", W * 0.76 + dx, H * 0.65 + dy, size, [[0, "#e4ecff"], [0.4, "#7f9cff"], [0.5, "#2a3cb8"], [0.62, "#6f8cff"], [1, "#c8d6ff"]], t, "rgba(110,140,255,0.95)");
  // the white triangle outline, turning slowly
  ctx.save();
  ctx.translate(W * 0.9 + dx, H * 0.33 + dy);
  ctx.rotate(Math.sin(t * 0.8) * 0.25);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, H * 0.006);
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(220,220,255,0.9)";
  ctx.shadowBlur = H * 0.015;
  const ts = H * 0.075;
  ctx.beginPath();
  ctx.moveTo(-ts * 0.3, -ts);
  ctx.lineTo(ts * 0.75, ts * 0.55);
  ctx.lineTo(-ts * 0.75, ts * 0.45);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // sparkles by the hearts and the words
  for (let i = 0; i < 9; i++) {
    const tw = Math.max(0, Math.sin(t * 2.6 + i * 1.9));
    star4(ctx, W * (0.05 + hash(i * 31) * 0.55) + dx, H * (0.2 + hash(i * 37) * 0.65) + dy, H * (0.012 + tw * 0.035), 0.35 + tw * 0.65);
  }
  star4(ctx, W * 0.36 + dx, H * 0.5 + dy, H * 0.07, 0.95, 0.1);
  star4(ctx, W * 0.69 + dx, H * 0.84 + dy, H * 0.035, 0.9, 0, "200,210,255");
  // tiny heart outlines
  ctx.save();
  ctx.strokeStyle = "rgba(255,150,220,0.7)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    const x = W * (0.02 + hash(i * 41) * 0.3) + dx;
    const y = H * (0.45 + hash(i * 43) * 0.35) - ((t * 0.03 * H + hash(i) * H * 0.2) % (H * 0.2)) + dy;
    const s2 = H * 0.012;
    ctx.beginPath();
    ctx.moveTo(x, y + s2 * 0.8);
    ctx.bezierCurveTo(x - s2 * 1.4, y - s2 * 0.2, x - s2 * 0.6, y - s2 * 1.2, x, y - s2 * 0.3);
    ctx.bezierCurveTo(x + s2 * 0.6, y - s2 * 1.2, x + s2 * 1.4, y - s2 * 0.2, x, y + s2 * 0.8);
    ctx.stroke();
  }
  ctx.restore();
  halftone(ctx, st, 0, H * 0.14, "rgba(255,60,120,1)", 0.45);
  halftone(ctx, st, H * 0.86, H, "rgba(110,130,255,1)", 0.35);
  // dark edges left and right
  const v = ctx.createLinearGradient(0, 0, W, 0);
  v.addColorStop(0, "rgba(0,0,0,0.5)");
  v.addColorStop(0.15, "rgba(0,0,0,0)");
  v.addColorStop(0.85, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.6)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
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
    splitShot(ctx, st, t, world);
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
  // smoky warp streaks for the title: noise stretched long along x, tileable in x
  const WW = 1024;
  const WH = 256;
  const fbm4 = makeNoise(71);
  const warp = document.createElement("canvas");
  warp.width = WW;
  warp.height = WH;
  const wx = warp.getContext("2d");
  const wimg = wx.createImageData(WW, WH);
  for (let y = 0; y < WH; y++) {
    for (let x = 0; x < WW; x++) {
      const k = x / WW;
      const u = k * 3;
      const v = (y / WH) * 42;
      const n = (a) => fbm4(a, v + fbm4(a * 0.5, v * 0.1, 2) * 3, 5);
      const d = n(u) * (1 - k) + n(u - 3) * k;
      const w = Math.max(0, d - 0.42) * 2.6;
      const i = (y * WW + x) * 4;
      wimg.data[i] = wimg.data[i + 1] = wimg.data[i + 2] = 255;
      wimg.data[i + 3] = 255 * Math.min(1, w * w * 1.6);
    }
  }
  wx.putImageData(wimg, 0, 0);
  // a tunnel of smoke around the star: wisps stretched along the radius, so that
  // zooming it reads as flying through smoke. Pink above, blue-grey below.
  const TS = 512;
  const fbm5 = makeNoise(97);
  const tunnel = document.createElement("canvas");
  tunnel.width = tunnel.height = TS;
  const tx = tunnel.getContext("2d");
  const timg = tx.createImageData(TS, TS);
  for (let y = 0; y < TS; y++) {
    for (let x = 0; x < TS; x++) {
      const dx = x / TS - 0.5;
      const dy = y / TS - 0.5;
      const r = Math.hypot(dx, dy) * 2;
      if (r > 1) continue;
      const a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
      const lr = Math.log(r + 0.05) * 1.6;
      const f = (aa) => fbm5(aa * 22 + fbm5(aa * 5, lr, 2) * 2.5, lr * 1.3, 5);
      const n = f(a) * (1 - a) + f(a - 1) * a;
      const w = Math.max(0, n - 0.46) * 3.4;
      const ring = Math.min(1, Math.max(0, (r - 0.06) / 0.2)) * Math.pow(Math.max(0, 1 - r), 0.7);
      const v = Math.min(1, w * w * w * ring * 2.2);
      const down = Math.min(1, Math.max(0, dy / (r / 2 + 1e-6) * 0.7 + 0.5));
      const i = (y * TS + x) * 4;
      timg.data[i] = 190 - 110 * down;
      timg.data[i + 1] = 50 + 50 * down;
      timg.data[i + 2] = 150 - 10 * down;
      timg.data[i + 3] = 255 * v;
    }
  }
  tx.putImageData(timg, 0, 0);
  return { cloudBand, nebula, rays, warp, tunnel };
}
