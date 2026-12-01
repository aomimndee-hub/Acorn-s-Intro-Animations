import OBR from "@owlbear-rodeo/sdk";
import { BASE, MODAL_ID, loadSettings } from "./shared.js";
import { T, render } from "./eye/scene.js";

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
    title: "????",
    reveal: !!data.reveal,
    revealBy: String(data.revealBy || ""),
  };
}

const payload = readPayload();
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

/**
 * A faint shadow of the token: its shape in soft grey, blurred a little.
 * (Drawing a cross-origin image is allowed; nothing is ever read back.)
 */
function shadeOf(img) {
  if (!img) return null;
  const S = 512;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const k = Math.min(S / iw, S / ih);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  x.filter = "grayscale(1) brightness(1.4) blur(3px)";
  x.drawImage(img, (S - iw * k) / 2, (S - ih * k) / 2, iw * k, ih * k);
  return c;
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
        document.fonts.load('40px "VT323"'),
      ]),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } catch {
    /* fall back to system serif */
  }
}

// ---- clock: the song is the master ------------------------------------------
const audio = new Audio(`${BASE}audio/eye.mp3`);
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

function waitForAudio() {
  return new Promise((resolve) => {
    if (audio.readyState >= 3) return resolve();
    audio.addEventListener("canplaythrough", resolve, { once: true });
    audio.addEventListener("error", resolve, { once: true });
    setTimeout(resolve, 3500);
  });
}

async function boot() {
  resize();
  addEventListener("resize", resize);
  skip.addEventListener("click", finish);
  addEventListener("keydown", (e) => e.key === "Escape" && finish());
  if (inOBR) await Promise.race([new Promise((r) => OBR.onReady(r)), new Promise((r) => setTimeout(r, 4000))]);

  await Promise.all([loadFonts(), waitForAudio()]);
  state.atlas = await loadImage(`${BASE}eye/eye-atlas.jpg`);
  // the token's shadow is only needed at the very end: load it in the background
  if (payload.imageUrl) {
    const shade = loadImage(payload.imageUrl, 15000).then((img) => (state.shade = shadeOf(img)));
    if (params.has("seek")) await shade;
  }
  state.grain = grain();
  for (const t of [2, 4, 9, 14, 18, 21]) render(ctx, state, t);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, state.W, state.H);

  if (params.has("seek")) {
    gate.hidden = true;
    skip.hidden = true;
    render(ctx, state, Number(params.get("seek")) || 0);
    document.body.dataset.ready = "1";
    return;
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gate.hidden = true;
    render(ctx, state, 4.5);
    setTimeout(finish, 3500);
    return;
  }

  begin();
}

boot();
