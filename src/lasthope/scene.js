// "The Last Hope": 32 s. The picture is the storyboard's own footage
// (public/lasthope/plate.mp4, its burnt-in words taken out); the words are
// drawn here, sharp, at the storyboard's places and sizes. The token (if any)
// appears only at the very end, after the grey flash.
//
//  0-4.78      black
//  4.78-7.72   the crystal        "The people wished."            (subtitle bar)
//  7.72-10.88  white clouds       "At the very least, ..."        (dark band across the middle)
//  10.88-12.47 dark grunge        "People's wishes reach an unexpected being,"
//  12.47-14.03 white grunge       and humanity obtains its "true last hope."
//  14.03-17.13 the magic circle   "The people saw."               (subtitle bar)
//  17.13-20.0  the sword, glass   "A dazzling sword tearing through the dark sky."
//  20.0-23.42  the temple         "Be a torch that illuminates the darkness." (framed box)
//  23.42-25.73 THE LAST HOPE      (in the footage)
//  25.73-26.55 the sword's gleam; 26.55-27.7 grey fading to black; then the token in the dark
import { clamp, hash, smooth } from "../cutscene/util.js";

export const T = { end: 32.08 };

const SERIF = '"Shippori Mincho", "Noto Serif", Georgia, serif';

/** Where the 16:9 plate lands on screen (it covers the screen). */
function plateRect(W, H) {
  const k = Math.max(W / 1920, H / 1080);
  const pw = 1920 * k;
  const ph = 1080 * k;
  return { x: (W - pw) / 2, y: (H - ph) / 2, w: pw, h: ph };
}

/** Font size that makes `str` span `frac` of the plate's width. */
const fits = new Map();
function fitSize(ctx, str, frac, P, weight = 400) {
  const key = `${str}|${weight}`;
  let adv = fits.get(key);
  if (!adv) {
    ctx.save();
    ctx.font = `${weight} 100px ${SERIF}`;
    adv = ctx.measureText(str).width / 100;
    ctx.restore();
    if (document.fonts?.check?.(`100px "Shippori Mincho"`)) fits.set(key, adv);
  }
  return (P.w * frac) / adv;
}

// the subtitle bar's size, from "The people wished." (23.3% of the width)
function barSize(ctx, P) {
  return fitSize(ctx, "The people wished.", 0.233, P);
}

function text(ctx, str, x, y, size, color, opts = {}) {
  const { alpha = 1, glow = 0, glowColor = "rgba(255,255,255,0.6)", spacing = 0, sy = 1, weight = 400 } = opts;
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.font = `${weight} ${size}px ${SERIF}`;
  if (spacing) ctx.letterSpacing = `${spacing}px`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(x, y);
  ctx.scale(1, sy);
  if (glow) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glow;
  }
  ctx.fillStyle = color;
  // letterSpacing adds space after the last letter too: nudge back by half
  ctx.fillText(str, spacing / 2, 0);
  ctx.restore();
}

/** In and out the grunge lines stutter: a doubled, smeared copy that slips. */
function glitchText(ctx, str, x, y, size, color, t, t0, t1, opts) {
  const into = t - t0;
  const outOf = t1 - t;
  const g = into < 0.14 ? 1 - into / 0.14 : outOf < 0.1 ? 1 - outOf / 0.1 : 0;
  if (g > 0) {
    const f = Math.floor(t * 30);
    const dx = (hash(f * 3) - 0.5) * size * 0.4 * g;
    const dy = size * 0.45 * g * (hash(f * 7) > 0.5 ? 1 : -1);
    ctx.save();
    ctx.filter = `blur(${(size * 0.06 * g).toFixed(1)}px)`;
    text(ctx, str, x + dx, y + dy, size, color, { ...opts, alpha: 0.55 * g });
    text(ctx, str, x - dx * 0.5, y, size * (1 + 0.02 * g), color, { ...opts, alpha: 0.6 });
    ctx.restore();
    return;
  }
  text(ctx, str, x, y, size, color, opts);
}

/**
 * The token, only at the very end: a dark shape burnt into the grey flash after
 * the sword's gleam (26.55 s), then, as the grey drains to black, the token
 * itself in faint colour with a pale rim, fading away as the song ends.
 */
function endToken(ctx, st, P, t) {
  const tok = st.tok;
  if (!tok || t < 26.55) return;
  // laid out on the screen (the plate may be cropped on wide or tall screens)
  const { W, H } = st;
  const base = Math.min(H, W * 0.75);
  const s = base * 0.44 * (1 + (t - 26.55) * 0.006); // a very slow push in
  const x = W / 2;
  const y = H * (st.name ? 0.44 : 0.5);
  // in the flash: a soft dark shape, strongest while the grey is brightest
  const shadow = smooth(t, 26.55, 26.75) * (1 - smooth(t, 27.2, 27.75));
  if (shadow > 0.005) {
    ctx.save();
    ctx.globalAlpha = shadow * 0.55;
    ctx.filter = "brightness(0) blur(2px)";
    ctx.drawImage(tok.img, x - s / 2, y - s / 2, s, s);
    ctx.restore();
  }
  // in the dark: the token itself, faint, with a pale rim of light
  const lit = smooth(t, 27.35, 28.6) * (1 - smooth(t, 31.2, 31.95));
  if (lit > 0.005) {
    const breathe = 1 + 0.06 * Math.sin(t * 1.7);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = lit * 0.32 * breathe;
    const gs = s * (tok.glowScale || 1) * 1.04;
    ctx.drawImage(tok.glow, x - gs / 2, y - gs / 2, gs, gs);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = lit * 0.85;
    ctx.filter = "brightness(0.85) saturate(0.8)";
    ctx.drawImage(tok.img, x - s / 2, y - s / 2, s, s);
    ctx.restore();
  }
}

/**
 * The name under the token: it settles in from wide letter-spacing and a
 * blur, a thin line drawn out beneath it, in the storyboard's spaced serif.
 */
function endName(ctx, st, P, t) {
  const name = (st.name || "").trim();
  if (!name || t < 28.2) return;
  const a = smooth(t, 28.3, 29.3) * (1 - smooth(t, 31.2, 31.95));
  if (a <= 0.005) return;
  const settle = smooth(t, 28.3, 29.8);
  const { W, H } = st;
  const size = Math.min(H, W * 0.75) * 0.05;
  const spacing = size * (0.28 + (1 - settle) * 0.5);
  const x = W / 2;
  const y = H * 0.8;
  ctx.save();
  const blur = (1 - settle) * size * 0.15;
  if (blur > 0.2) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  text(ctx, name, x, y, size, "#ececec", { alpha: a, spacing, glow: size * 0.35, glowColor: "rgba(255,255,255,0.45)" });
  ctx.restore();
  // a hairline beneath, drawn out from the centre
  const half = Math.min(W * 0.2, size * 7) * smooth(t, 28.6, 29.8);
  if (half > 1) {
    const g = ctx.createLinearGradient(x - half, 0, x + half, 0);
    g.addColorStop(0, "rgba(230,230,235,0)");
    g.addColorStop(0.5, `rgba(230,230,235,${0.7 * a})`);
    g.addColorStop(1, "rgba(230,230,235,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - half, y + size * 0.85, half * 2, Math.max(1, P.h * 0.0015));
  }
}

export function render(ctx, st, t) {
  const { W, H } = st;
  ctx.save();
  // the footage is a <video> under this canvas (object-fit: cover), so the
  // canvas only clears and draws the words and the token on top
  ctx.clearRect(0, 0, W, H);
  const P = plateRect(W, H);
  const cx = P.x + P.w / 2;
  const barY = P.y + P.h * 0.931;
  const bs = barSize(ctx, P);
  const sub = (str) => text(ctx, str, cx, barY, bs, "#dcdcdc", { glow: bs * 0.25, glowColor: "rgba(255,255,255,0.25)" });

  if (t >= 4.78 && t < 7.72) sub("The people wished.");
  else if (t >= 7.72 && t < 10.88) {
    // the band opens from a thin line; its words open with it
    const open = smooth(t, 7.72, 7.86);
    const str = '"At the very least, wherever I reach out my hand... If only there was someone, something that could respond..."';
    const size = fitSize(ctx, str, 0.944, P);
    const bandH = P.h * 0.068 * Math.max(0.15, open);
    const by = P.y + P.h * 0.5;
    const band = ctx.createLinearGradient(P.x, 0, P.x + P.w, 0);
    band.addColorStop(0, "rgba(52,52,52,0.96)");
    band.addColorStop(0.5, "rgba(30,30,32,0.9)");
    band.addColorStop(1, "rgba(52,52,52,0.96)");
    ctx.fillStyle = band;
    ctx.fillRect(P.x, by - bandH / 2, P.w, bandH);
    const blur = (1 - open) * size * 0.12;
    ctx.save();
    if (blur > 0.2) ctx.filter = `blur(${blur.toFixed(1)}px)`;
    text(ctx, str, cx, by, size, "#e9e9e9", { sy: Math.max(0.15, open), alpha: 0.4 + 0.6 * open });
    ctx.restore();
  } else if (t >= 10.88 && t < 12.47) {
    const str = "People's wishes reach an unexpected being,";
    const size = fitSize(ctx, str, 0.531, P);
    glitchText(ctx, str, cx, P.y + P.h * 0.5, size, "#ffffff", t, 10.88, 12.47, { glow: size * 0.16, glowColor: "rgba(255,255,255,0.75)" });
  } else if (t >= 12.47 && t < 14.03) {
    const str = 'and humanity obtains its "true last hope."';
    const size = fitSize(ctx, str, 0.516, P);
    glitchText(ctx, str, cx, P.y + P.h * 0.5, size, "#9b9b9b", t, 12.47, 14.03, { glow: size * 0.2, glowColor: "rgba(120,120,120,0.35)" });
  } else if (t >= 14.03 && t < 17.13) {
    sub("The people saw.");
  } else if (t >= 17.13 && t < 20.0) {
    sub("A dazzling sword tearing through the dark sky.");
  } else if (t >= 20.0 && t < 23.42) {
    // the framed line fades in with the temple
    const a = smooth(t, 20.15, 21.4);
    const bx0 = P.x + P.w * 0.27;
    const bx1 = P.x + P.w * 0.7305;
    const by0 = P.y + P.h * 0.4685;
    const by1 = P.y + P.h * 0.526;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(8,8,10,0.62)";
    ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.strokeStyle = "rgba(225,225,230,0.85)";
    ctx.lineWidth = Math.max(1, P.h * 0.0019);
    ctx.shadowColor = "rgba(255,255,255,0.35)";
    ctx.shadowBlur = P.h * 0.006;
    ctx.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.restore();
    const str = '"Be a torch that illuminates the darkness."';
    // the letters are spread wide: size from the height, spacing to fill 38.9%
    const size = P.h * 0.0255;
    ctx.save();
    ctx.font = `400 ${size}px ${SERIF}`;
    const plain = ctx.measureText(str).width;
    ctx.restore();
    const spacing = Math.max(0, (P.w * 0.389 - plain) / (str.length - 1));
    text(ctx, str, cx, (by0 + by1) / 2, size, "#e6e6e6", { alpha: a, spacing, glow: size * 0.3, glowColor: "rgba(255,255,255,0.3)" });
  }
  endToken(ctx, st, P, t);
  endName(ctx, st, P, t);
  ctx.restore();
}
