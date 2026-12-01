import OBR from "@owlbear-rodeo/sdk";
import { BASE, MODAL_ID, loadSettings } from "./shared.js";
import { T, buildArt, render, tokenLooks } from "./separate/scene.js";
import { buildTokenSprites } from "./cutscene/sprites.js";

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
    imageUrl2: safeUrl(data.imageUrl2),
    mime: String(data.mime || ""),
    name: String(data.name || "").slice(0, 40),
    title: "????",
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
        document.fonts.load('italic 400 40px "Playfair Display"'),
        document.fonts.load('900 40px "Playfair Display"'),
      ]),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } catch {
    /* fall back to system serif */
  }
}

// ---- clock: the song is the master ------------------------------------------
const audio = new Audio(`${BASE}audio/separate.mp3`);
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
  // no loading screen: the opening is black anyway while the eye fades in, so
  // the footage, font and song finish loading while the clock already runs
  obrReady = inOBR ? Promise.race([new Promise((r) => OBR.onReady(r)), new Promise((r) => setTimeout(r, 6000))]) : Promise.resolve();
  state.grain = grain();
  state.A = buildArt();
  // the 3D figures, grids and hearts; without WebGL the 2D layer still plays
  try {
    const { createWorld } = await import("./separate/world.js");
    state.world = createWorld();
  } catch {
    state.world = null;
  }
  for (const t of [3, 9.5, 23]) render(ctx, state, t); // compile shaders before the clock starts
  const assets = loadFonts();
  // the player's token takes the pink figure's place once its image is in
  const sprites = (url) => (url ? loadImage(url, 15000).then((img) => (img ? buildTokenSprites(img) : null)) : Promise.resolve(null));
  loadImage(`${BASE}separate/clouds.jpg`).then((img) => {
    if (!img) return;
    state.plate = img;
    // a dark grey version for the sky above the fog
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 360;
    const x = c.getContext("2d");
    x.filter = "grayscale(1) brightness(0.75) contrast(1.2)";
    x.drawImage(img, 0, 0, 640, 360);
    state.plateGrey = c;
  });
  const shade = Promise.all([
    sprites(payload.imageUrl).then((K) => {
      if (!K) return;
      state.tok = tokenLooks(K, "#e0559c", "#ff4fa6");
      // in the split: deep magenta, lit from behind by a bright pink rim
      state.tokS = tokenLooks(K, "#8a1470", "#ff4fc8");
    }),
    sprites(payload.imageUrl2).then((K) => {
      if (!K) return;
      // deep navy, with a pale blue rim
      state.tok2 = tokenLooks(K, "#26347e", "#9fb8ff");
    }),
  ]);

  if (params.has("seek")) {
    await Promise.all([assets, shade]);
    gate.hidden = true;
    skip.hidden = true;
    render(ctx, state, Number(params.get("seek")) || 0);
    document.body.dataset.ready = "1";
    return;
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    await assets;
    gate.hidden = true;
    render(ctx, state, 23);
    setTimeout(finish, 3500);
    return;
  }

  begin();
}

boot();
