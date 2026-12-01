// "????": an eye in the dark and lines of redacted text, 22.8 s.
// Every frame is a pure function of the song time.
//
// Storyboard (times in public/audio/eye.mp3):
//  0-3.73     the eye opens out of the black and looks around
//  3.73-6.70  "## ##### ######" over it, doubled and tall
//  6.70-8.50  the eye again
//  8.50-11.17 "##### ### #########"
//  11.17-13.47 the eye
//  13.47-16.9 "###### ####"
//  16.9-20.5  "## ######"
//  20.5-22.33 "######", then black
//
// The eye is real footage packed into public/eye/eye-atlas.jpg: 93 frames
// (25 fps), 260 x 176 each, 10 per row.
import { clamp, hash, smooth } from "../cutscene/util.js";

export const T = { end: 22.83 };

const FRAMES = 93;
const FW = 260;
const FH = 176;
const FPS = 25;

const LINES = [
  [3.73, 6.7, "## ##### ######", true],
  [8.5, 11.17, "##### ### #########", false],
  [13.47, 16.9, "###### ####", false],
  [16.9, 20.5, "## ######", false],
  [20.5, 22.33, "######", false],
];

const FONT = '"VT323", "Lucida Console", "DejaVu Sans Mono", monospace';

function lineAt(t) {
  for (const L of LINES) if (t >= L[0] && t < L[1]) return L;
  return null;
}

// ---- the eye ---------------------------------------------------------------------------------

/** Which footage frame to show: the clip plays on and loops (its first and last frames match). */
function eyeFrame(t) {
  return Math.floor(t * FPS) % FRAMES;
}

function drawEye(ctx, st, t, brightness) {
  const { W, H, atlas } = st;
  if (!atlas || brightness <= 0.005) return;
  const f = eyeFrame(t);
  const sx = (f % 10) * FW;
  const sy = Math.floor(f / 10) * FH;
  // about a third of the screen wide, breathing very slightly
  let dw = W * 0.34 * (1 + Math.sin(t * 0.7) * 0.006);
  let dh = dw * (FH / FW);
  if (dh > H * 0.62) {
    dh = H * 0.62;
    dw = dh * (FW / FH);
  }
  const x = W / 2 - dw / 2 + Math.sin(t * 0.37) * W * 0.002;
  const y = H * 0.47 - dh / 2 + Math.sin(t * 0.53) * H * 0.002;
  ctx.save();
  ctx.globalAlpha = clamp(brightness);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(atlas, sx, sy, FW, FH, x, y, dw, dh);
  ctx.restore();
}

// ---- the redacted lines ----------------------------------------------------------------------

const cache = new Map();

/**
 * A line rendered once: a soft blue glow, red and blue fringes either side,
 * a white core, and fine scanlines through it. `tall` doubles the line in two
 * stacked rows, as in the first card.
 */
function renderLine(str, px, tall) {
  const key = `${str}|${px}|${tall}`;
  if (cache.has(key)) return cache.get(key);
  const m = document.createElement("canvas").getContext("2d");
  m.font = `${px}px ${FONT}`;
  const tw = Math.ceil(m.measureText(str).width);
  const pad = Math.ceil(px * 0.6);
  const rows = tall ? 2 : 1;
  const rowH = px * (tall ? 0.5 : 1);
  const w = tw + pad * 2;
  const h = Math.ceil(rowH * rows + px * 0.4 + pad * 2);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  x.font = `${px}px ${FONT}`;
  x.textBaseline = "middle";
  const rowsY = tall ? [h / 2 - rowH * 0.5, h / 2 + rowH * 0.5] : [h / 2];
  const draw = (fill, dx, op = "source-over", blur = 0, color = "") => {
    x.save();
    x.globalCompositeOperation = op;
    if (blur) {
      x.shadowColor = color;
      x.shadowBlur = blur;
    }
    x.fillStyle = fill;
    for (const ry of rowsY) {
      x.save();
      x.translate(pad + dx, ry);
      if (tall) x.scale(1, 0.62);
      x.fillText(str, 0, 0);
      x.restore();
    }
    x.restore();
  };
  draw("rgba(110,140,255,0.55)", 0, "source-over", px * 0.28, "rgba(80,110,255,0.9)");
  draw("rgba(255,60,80,0.6)", -px * 0.022, "lighter");
  draw("rgba(60,110,255,0.75)", px * 0.022, "lighter");
  draw("#f6f8ff", 0, "source-over", px * 0.05, "rgba(190,210,255,0.8)");
  // scanlines
  x.globalCompositeOperation = "destination-out";
  x.fillStyle = "rgba(0,0,0,0.35)";
  for (let yy = 0; yy < h; yy += 3) x.fillRect(0, yy, w, 1);
  if (cache.size > 40) cache.clear();
  cache.set(key, c);
  return c;
}

/** The last "######" scrambles and resolves, letter by letter, into the token's name. */
const GLYPHS = "#%&@$*+=?/\\|<>XZ01";
function decoded(t, name) {
  const k = clamp((t - 20.85) / 0.75); // 20.85 s .. 21.6 s
  if (k <= 0) return "######";
  const n = name.length;
  let out = "";
  for (let i = 0; i < n; i++) {
    const settle = (i + 1) / n;
    if (k >= settle) out += name[i];
    else out += k > settle - 0.35 ? GLYPHS[Math.floor(hash(i * 31 + Math.floor(t * 30)) * GLYPHS.length)] : "#";
  }
  return out;
}

function drawLine(ctx, st, t, L) {
  const { W, H } = st;
  const [t0, t1, body0, tall] = L;
  const body = t0 === 20.5 && st.name ? decoded(t, st.name) : body0;
  const str = `"${body}"`;
  // character size from the storyboard: each character about 3.4% of the frame wide
  const m = ctx;
  m.save();
  m.font = `100px ${FONT}`;
  const adv = m.measureText("#").width / 100;
  m.restore();
  const px = Math.max(12, Math.round(((W * 0.0345) / adv) / 2) * 2) * (tall ? 1.25 : 1);
  const img = renderLine(str, px, tall);
  const f = Math.floor(t * 24);
  // flicker, and a stutter on the first and last frames
  const edge = t - t0 < 0.08 || t1 - t < 0.06;
  if (edge && hash(f * 3) > 0.5) return;
  const alpha = 0.86 + 0.14 * hash(f * 7);
  const jx = hash(f * 11) > 0.93 ? (hash(f * 13) - 0.5) * W * 0.02 : 0;
  const scale = Math.min(1, (W * 0.94) / img.width);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, W / 2 - dw / 2 + jx, H * 0.47 - dh / 2, dw, dh);
  // now and then a sliver of the line slips sideways
  if (hash(f * 17) > 0.88) {
    const sy = hash(f * 19) * img.height;
    const sh = img.height * 0.18;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(img, 0, sy, img.width, sh, W / 2 - dw / 2 + (hash(f * 23) - 0.5) * W * 0.04, H * 0.47 - dh / 2 + sy * scale, dw, sh * scale);
  }
  ctx.restore();
}

/**
 * The token's shadow, behind the last line: so faint it is almost not there,
 * but a steady eye can still make it out. It drifts very slightly.
 */
function drawShade(ctx, st, t) {
  const { W, H, shade } = st;
  if (!shade) return;
  const a = smooth(t, 20.7, 21.6) * (1 - smooth(t, 22.25, 22.7));
  if (a <= 0.001) return;
  const h = H * 0.95;
  ctx.save();
  ctx.globalAlpha = a * (0.075 + 0.015 * Math.sin(t * 3.1));
  ctx.drawImage(shade, W / 2 - h / 2 + Math.sin(t * 0.8) * W * 0.004, H * 0.5 - h / 2, h, h);
  ctx.restore();
}

// ---- frame ----------------------------------------------------------------------------------

export function render(ctx, st, t) {
  const { W, H } = st;
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  const L = lineAt(t);
  // the eye opens out of the black, dims behind each line, and is gone at the end
  const open = smooth(t, 0.15, 3.0);
  const under = L ? 0.3 : 1;
  const out = 1 - smooth(t, 22.2, 22.7);
  const flick = 0.94 + 0.06 * hash(Math.floor(t * 24) * 5);
  drawEye(ctx, st, t, open * under * out * flick);
  drawShade(ctx, st, t);
  if (L) drawLine(ctx, st, t, L);

  // vignette and grain
  const v = ctx.createRadialGradient(W / 2, H * 0.47, Math.min(W, H) * 0.2, W / 2, H * 0.47, Math.max(W, H) * 0.7);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.85)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  if (st.grain) {
    if (!st._gp || st._gc !== ctx) {
      st._gp = ctx.createPattern(st.grain, "repeat");
      st._gc = ctx;
    }
    ctx.save();
    ctx.globalAlpha = 0.55;
    const gf = Math.floor(t * 24);
    ctx.translate(-Math.floor(hash(gf) * 256), -Math.floor(hash(gf + 3) * 256));
    ctx.fillStyle = st._gp;
    ctx.fillRect(0, 0, W + 256, H + 256);
    ctx.restore();
  }
  ctx.restore();
}
