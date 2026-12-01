import OBR from "@owlbear-rodeo/sdk";
import { BASE, MODAL_ID, loadSettings } from "./shared.js";
import { T, render } from "./lasthope/scene.js";

const params = new URLSearchParams(location.search);
const inOBR = params.has("obrref");
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const gate = document.getElementById("gate");
const gateText = document.getElementById("gateText");
const skip = document.getElementById("skip");

function safeUrl(value) {
  try {
    const url = new URL(String(value), location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function readPayload() {
  let data = null;
  try {
    const raw = decodeURIComponent(location.hash.slice(1));
    if (raw) data = JSON.parse(raw);
  } catch {
    /* fall through to demo */
  }
  data = data || { name: "", demo: true };
  return {
    itemId: String(data.itemId || ""),
    imageUrl: safeUrl(data.imageUrl),
    mime: String(data.mime || ""),
    name: String(data.name || "").slice(0, 40),
    title: "The Last Hope",
    reveal: !!data.reveal,
    revealBy: String(data.revealBy || ""),
  };
}

const payload = readPayload();
let obrReady = Promise.resolve();
const state = { W: 0, H: 0, U: 1, name: payload.name, title: payload.title };

// Render scale drops automatically if frames run slow (see frame()).
let quality = 1;

function resize() {
  const W = innerWidth;
  const H = innerHeight;
  let dpr = Math.min(devicePixelRatio || 1, 1.5) * quality;
  const maxPixels = 2.3e6 * quality * quality;
  if (W * H * dpr * dpr > maxPixels) dpr = Math.sqrt(maxPixels / (W * H));
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.W = W;
  state.H = H;
  state.U = Math.min(W, H) / 720;
  state.dpr3 = Math.min(dpr, 1);
}

/** Loads an image, giving up after `ms` so a slow file can never hold the page. */
function loadImage(url, ms = 8000) {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), ms);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

/** For stills: put the plate on one frame and wait for it. */
function seekVideo(at) {
  return new Promise((resolve) => {
    const go = () => {
      video.addEventListener("seeked", () => resolve(), { once: true });
      video.currentTime = Math.min(at, 31.9);
    };
    setTimeout(resolve, 8000);
    if (video.readyState >= 1) go();
    else video.addEventListener("loadedmetadata", go, { once: true });
    video.load();
  });
}

/** The token at a fixed size (cross-origin is fine to draw; nothing is read back). */
function tokenOf(img) {
  if (!img) return null;
  const S = 512;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const k = Math.min(S / iw, S / ih);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  c.getContext("2d").drawImage(img, (S - iw * k) / 2, (S - ih * k) / 2, iw * k, ih * k);
  // the glow gets room around it (twice the size), so the blur fades out softly
  // instead of being cut off square at the token's own edge
  const G = S * 2;
  const glow = document.createElement("canvas");
  glow.width = glow.height = G;
  const g = glow.getContext("2d");
  g.filter = "brightness(0) invert(1) blur(22px)";
  g.drawImage(c, S / 2, S / 2);
  return { img: c, glow, glowScale: 2 };
}

/** Film grain tile. */
function grain() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  const d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.random() * 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 22;
  }
  x.putImageData(d, 0, 0);
  return c;
}

async function loadFonts() {
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('40px "Shippori Mincho"'),
        document.fonts.load('500 40px "Shippori Mincho"'),
      ]),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } catch {
    /* fall back to system serif */
  }
}

// ---- clock: the song is the master ------------------------------------------
const audio = new Audio(`${BASE}audio/lasthope.mp3`);

// ---- the footage plate: a muted video that follows the song's clock ------------
const video = document.getElementById("plate");
video.muted = true;
video.defaultMuted = true;
video.playsInline = true;
video.setAttribute("playsinline", "");
video.setAttribute("muted", "");
video.preload = "auto";
video.src = `${BASE}lasthope/plate.mp4`;
state.video = video;
if (params.has("debug")) window.__lh = { video, audio }; // for automated playback checks

/** Keeps the plate on the song: a hard seek when far off, a gentle speed nudge when close. */
function syncVideo(t) {
  if (video.readyState < 1 || t >= T.end) return;
  const off = t - video.currentTime;
  if (Math.abs(off) > 0.3) {
    try {
      video.currentTime = t;
    } catch {
      /* not seekable yet */
    }
  } else {
    video.playbackRate = Math.max(0.9, Math.min(1.1, 1 + off * 0.6));
  }
  if (video.paused) video.play().catch(() => {});
}
audio.preload = "auto";
audio.volume = loadSettings().volume;
let audioOk = false;
let anchorTime = 0;
let finished = false;

function now() {
  const perf = (performance.now() - anchorTime) / 1000;
  if (audioOk && !audio.paused && !audio.ended) {
    const at = audio.currentTime;
    if (Math.abs(at - perf) > 0.06) {
      anchorTime = performance.now() - at * 1000;
      return at;
    }
  }
  return perf;
}

async function revealOnMap() {
  if (!inOBR || !payload.reveal || !payload.itemId) return;
  try {
    if (OBR.player.id !== payload.revealBy) return;
    await OBR.scene.items.updateItems([payload.itemId], (items) => {
      for (const item of items) item.visible = true;
    });
  } catch {
    /* item deleted or no permission */
  }
}

async function finish() {
  if (finished) return;
  finished = true;
  audio.pause();
  video.pause();
  await obrReady;
  await revealOnMap();
  if (inOBR) OBR.modal.close(MODAL_ID);
}

let lastStamp = 0;
let lastDrop = 0;
let frameMs = 16;

function frame() {
  if (finished) return;
  const stamp = performance.now();
  if (lastStamp) {
    frameMs = frameMs * 0.92 + Math.min(stamp - lastStamp, 100) * 0.08;
    // steadily slow: render fewer pixels (down to 60%), never back up mid-play
    if (frameMs > 24 && quality > 0.6 && stamp - lastDrop > 1500) {
      quality = Math.max(0.6, quality * 0.85);
      lastDrop = stamp;
      resize();
    }
  }
  lastStamp = stamp;
  const t = now();
  syncVideo(t);
  render(ctx, state, Math.min(t, T.end));
  if (t >= T.end) return finish();
  requestAnimationFrame(frame);
}

/**
 * Starts the picture at once and never waits on the sound: some phones never
 * answer play() without a tap. If the song starts, the clock follows it; if it
 * is refused, the first tap brings it in at the right spot.
 */
function begin() {
  gate.hidden = true;
  audio.currentTime = 0;
  anchorTime = performance.now();
  requestAnimationFrame(frame);
  let p;
  try {
    p = audio.play();
  } catch {
    p = Promise.reject();
  }
  Promise.resolve(p).then(
    () => {
      // if the start was late, line the song up with the picture
      const at = (performance.now() - anchorTime) / 1000;
      if (Math.abs(audio.currentTime - at) > 0.15) audio.currentTime = at;
      audioOk = true;
    },
    () => joinSoundOnTouch(),
  );
}

/** Without autoplay the picture runs alone; the first tap or key brings the song in at the right spot. */
function joinSoundOnTouch() {
  const join = async () => {
    if (audioOk || finished) return;
    try {
      audio.currentTime = Math.max(0, (performance.now() - anchorTime) / 1000);
      await audio.play();
      audioOk = true;
      for (const ev of ["pointerdown", "touchstart", "keydown"]) removeEventListener(ev, join, true);
    } catch {
      /* still blocked: try again on the next touch */
    }
  };
  for (const ev of ["pointerdown", "touchstart", "keydown"]) addEventListener(ev, join, true);
}

async function boot() {
  resize();
  addEventListener("resize", resize);
  skip.addEventListener("click", finish);
  addEventListener("keydown", (e) => e.key === "Escape" && finish());
  // no loading screen: the first five seconds are black anyway, so the footage,
  // font and song finish loading while the clock already runs
  obrReady = inOBR ? Promise.race([new Promise((r) => OBR.onReady(r)), new Promise((r) => setTimeout(r, 6000))]) : Promise.resolve();
  state.grain = grain();
  const assets = loadFonts();
  // the token's shadow is only needed at the very end
  const shade = payload.imageUrl ? loadImage(payload.imageUrl, 15000).then((img) => (state.tok = tokenOf(img))) : Promise.resolve();

  if (params.has("seek")) {
    const at = Number(params.get("seek")) || 0;
    await Promise.all([assets, shade, seekVideo(at)]);
    gate.hidden = true;
    skip.hidden = true;
    render(ctx, state, at);
    document.body.dataset.ready = "1";
    return;
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    await assets;
    gate.hidden = true;
    render(ctx, state, 15);
    setTimeout(finish, 3500);
    return;
  }

  begin();
}

boot();
