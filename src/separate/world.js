// 3D half of "SEPARATE": blocky figures, fog, crystal hearts, the neon grids
// and the slabs of the title. The 2D layer (scene.js) draws on top of it.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soft cloudy puff, used for fog banks. */
function puffTex(seed) {
  return canvasTex(256, 256, (x, w, h) => {
    const r = rand(seed);
    for (let i = 0; i < 40; i++) {
      const px = w * (0.2 + r() * 0.6);
      const py = h * (0.3 + r() * 0.4);
      const rr = w * (0.08 + r() * 0.18);
      const g = x.createRadialGradient(px, py, 0, px, py, rr);
      g.addColorStop(0, "rgba(255,255,255,0.22)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    }
  });
}

/** Neon grid lines on transparent. */
function gridTex(color) {
  return canvasTex(256, 256, (x, w, h) => {
    x.strokeStyle = color;
    x.lineWidth = 2;
    x.shadowColor = color;
    x.shadowBlur = 4;
    x.strokeRect(1, 1, w - 2, h - 2);
  }, [110, 110]);
}

/** Lavender slab face with a halftone dot screen. */
function halftoneTex() {
  return canvasTex(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#efe6ff");
    g.addColorStop(1, "#a99ae6");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(90,70,170,0.28)";
    for (let y = 0; y < h; y += 8) for (let xx = (y / 8) % 2 ? 4 : 0; xx < w; xx += 8) {
      x.beginPath();
      x.arc(xx, y, 1.6 + (y / h) * 1.6, 0, TAU);
      x.fill();
    }
  });
}

/** A blocky R6 figure: head, torso, arms, legs with rounded edges. */
function figure(color, emissive) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.35, roughness: 0.45, metalness: 0.1 });
  const part = (w, h, d, x, y, r = 0.14) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
    mesh.position.set(x, y, 0);
    g.add(mesh);
    // a bright rim of edges, like the glowing outline in the storyboard
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: emissive, transparent: true, opacity: 0.7 }));
    e.position.copy(mesh.position);
    g.add(e);
    return mesh;
  };
  part(2, 2, 1, 0, 3);
  part(1, 2, 1, -1.5, 3);
  part(1, 2, 1, 1.5, 3);
  part(1, 2, 1, -0.5, 1);
  part(1, 2, 1, 0.5, 1);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 24), m);
  head.position.y = 4.65;
  g.add(head);
  g.userData.mat = m;
  return g;
}

/** A plump extruded heart. */
function heartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(-0.2, -0.6, -1.4, -0.1, -1.1, 0.55);
  s.bezierCurveTo(-0.9, 1.05, -0.2, 1.05, 0, 0.5);
  s.bezierCurveTo(0.2, 1.05, 0.9, 1.05, 1.1, 0.55);
  s.bezierCurveTo(1.4, -0.1, 0.2, -0.6, 0, -1);
  return new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.22, bevelSegments: 2, curveSegments: 7 }).center();
}

export function createWorld() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  if (!renderer.getContext()) return null;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 600);
  const hemi = new THREE.HemisphereLight("#d8c8ff", "#2a1040", 1.3);
  scene.add(hemi);
  const key = new THREE.DirectionalLight("#ffffff", 1.6);
  key.position.set(-6, 10, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#ff7ad0", 2.2);
  rim.position.set(6, 4, -8);
  scene.add(rim);

  // ---- shot 1: the pink figure in the fog --------------------------------------------
  const fogShot = new THREE.Group();
  const lone = figure("#c8407a", "#ff5aa6");
  fogShot.add(lone);
  const puffs = [puffTex(3), puffTex(7), puffTex(11)];
  const r = rand(5);
  const fogBanks = [];
  for (let i = 0; i < 26; i++) {
    const mat = new THREE.SpriteMaterial({ map: puffs[i % 3], color: i % 2 ? "#5a46e0" : "#7650d8", transparent: true, opacity: 0.5, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(14 + r() * 10, 7 + r() * 4, 1);
    sp.position.set((r() - 0.5) * 26, -0.4 + r() * 1.6, (r() - 0.5) * 18);
    sp.userData.drift = (r() - 0.5) * 0.6;
    fogShot.add(sp);
    fogBanks.push(sp);
  }
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.SpriteMaterial({ map: puffs[i % 3], color: "#b8a8c8", transparent: true, opacity: 0.6, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(30, 10, 1);
    sp.position.set((r() - 0.5) * 60, 22 + r() * 6, -30 - r() * 20);
    fogShot.add(sp);
  }
  scene.add(fogShot);

  // ---- shot 2: the two figures pulling apart -----------------------------------------
  const splitShot = new THREE.Group();
  const pinkFig = figure("#b8306a", "#ff4fa6");
  const blueFig = figure("#2a3a90", "#9fb4ff");
  splitShot.add(pinkFig, blueFig);
  const shardMat = new THREE.LineBasicMaterial({ color: "#d8e4ff", transparent: true, opacity: 0.9 });
  const shards = [];
  for (let i = 0; i < 12; i++) {
    const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.8, 0), new THREE.Vector3(-0.4, -0.5, 0), new THREE.Vector3(0.5, -0.4, 0), new THREE.Vector3(0, 0.8, 0)]);
    const l = new THREE.Line(tri, shardMat);
    l.scale.setScalar(0.4 + r() * 1.4);
    l.position.set(2 + r() * 8, 3 + r() * 8, (r() - 0.5) * 4);
    l.userData.spin = [(r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2];
    splitShot.add(l);
    shards.push(l);
  }
  scene.add(splitShot);

  // ---- shot 3: the title (grids, slabs, crystal hearts, triangle) ---------------------
  const titleShot = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: gridTex("#6f8dff"), transparent: true, opacity: 0.7, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -9;
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: gridTex("#ff3a7a"), transparent: true, opacity: 0.9, depthWrite: false }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 9;
  titleShot.add(floor, ceiling);
  const slabMat = new THREE.MeshStandardMaterial({ map: halftoneTex(), emissive: "#6a5ac0", emissiveIntensity: 0.18, roughness: 0.6 });
  const slabs = new THREE.Group();
  for (const [x, y, w, h] of [[0, 3.4, 8, 3.6], [-1.6, -0.6, 3.6, 3.0], [1.9, -0.6, 3.6, 3.0], [0, -4.6, 8, 3.6]]) {
    const s = new THREE.Mesh(new RoundedBoxGeometry(w, h, 1.2, 2, 0.08), slabMat);
    s.position.set(x, y, 0);
    slabs.add(s);
  }
  // two small dark blocks tumbling in the gap, like the figure's pieces
  for (const [x, y] of [[-0.5, 0.9], [0.4, 1.4]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: "#5a4aa8" }));
    b.position.set(x, y, 0.8);
    b.rotation.set(0.4, 0.6, 0.2);
    slabs.add(b);
  }
  slabs.rotation.z = -0.62;
  slabs.position.set(3.4, -1.0, 0);
  slabs.scale.setScalar(1.12);
  titleShot.add(slabs);
  const heartMat = new THREE.MeshPhysicalMaterial({ color: "#f39ae6", emissive: "#c050b0", emissiveIntensity: 0.45, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.5, clearcoat: 1, flatShading: true, depthWrite: false });
  const hearts = [];
  for (const [x, y, z, s] of [[-9.2, 4.4, 0, 1.55], [-6.2, 0.6, 1, 1.3]]) {
    const h = new THREE.Mesh(heartGeo(), heartMat);
    h.position.set(x, y, z);
    h.scale.setScalar(s);
    h.userData.base = [x, y, z];
    titleShot.add(h);
    hearts.push(h);
  }
  const triangle = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.9, -0.6, 0), new THREE.Vector3(0.9, -0.6, 0), new THREE.Vector3(0, 1, 0)]),
    new THREE.LineBasicMaterial({ color: "#ffffff" }),
  );
  triangle.position.set(8.5, 2.6, 1);
  triangle.visible = false; // drawn in 2D, thicker
  titleShot.add(triangle);
  scene.add(titleShot);

  /** A figure's feet and head in world space, following its rotation and scale. */
  function span(f) {
    f.updateMatrixWorld(true);
    const a = f.localToWorld(new THREE.Vector3(0, 0, 0));
    const b = f.localToWorld(new THREE.Vector3(0, 5.3, 0));
    return [a.toArray(), b.toArray()];
  }

  let size = "";
  function setSize(W, H, dpr) {
    const k = `${W}x${H}@${dpr}`;
    if (k === size) return;
    size = k;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }

  return {
    canvas: renderer.domElement,
    /** shot: "fog" | "split" | "title"; k: 0..1 through the shot; t: song time. */
    render(W, H, dpr, t, shot, k, hidePink = false, hideBlue = false) {
      setSize(W, H, dpr);
      lone.visible = !hidePink;
      pinkFig.visible = !hidePink;
      blueFig.visible = !hideBlue;
      fogShot.visible = shot === "fog";
      splitShot.visible = shot === "split";
      titleShot.visible = shot === "title";
      scene.fog = null;
      camera.up.set(0, 1, 0);
      if (shot === "fog") {
        // the camera rises out of the fog behind the figure, tilting up toward it
        lone.position.set(0, -0.5, 0);
        lone.rotation.set(0, Math.PI + 0.25, 0);
        lone.userData.mat.emissiveIntensity = 0.55;
        fogBanks.forEach((sp, i) => (sp.material.rotation = Math.sin(t * 0.2 + i) * 0.1));
        // first huge from below, half in the fog; then from behind at a distance
        const rise = k * k * (3 - 2 * k);
        camera.position.set(lerp(0.6, 1.2, rise), lerp(0.2, 2.4, rise), lerp(3.2, 8.2, rise));
        camera.lookAt(0, lerp(4.8, 3.2, rise), 0);
        camera.fov = lerp(70, 44, rise);
        hemi.intensity = 1.1;
      } else if (shot === "split") {
        // seen from below: pink holds still at the lower left, blue tumbles away upside down
        pinkFig.position.set(-4.4, -7.6, 2);
        pinkFig.scale.setScalar(1.35);
        pinkFig.rotation.set(0.25, 0.4, 0.1);
        blueFig.scale.setScalar(1.7);
        blueFig.position.set(4.4 + k * 1.2, 7.4 + k * 2.2, 2.5);
        blueFig.rotation.set(Math.PI - 0.15, -0.5 + k * 0.4, -0.25 - k * 0.3);
        shards.forEach((l, i) => {
          l.visible = false; // the 2D layer draws the shards now
          l.rotation.set(t * l.userData.spin[0], t * l.userData.spin[1], t * l.userData.spin[2]);
          l.position.y += 0;
        });
        camera.position.set(0, -2, 12);
        camera.lookAt(0, 0, 0);
        camera.fov = 58;
        hemi.intensity = 1.1;
      } else if (shot === "title") {
        // tilted frame between the pink grid above and the blue grid below
        const roll = -0.3;
        camera.position.set(-0.4 + k * 1.6, 0.6 - k * 1.2, 14 - k * 1.5);
        camera.lookAt(0.5, 0, 0);
        camera.up.set(Math.sin(roll), Math.cos(roll), 0);
        camera.fov = 62;
        floor.material.map.offset.y = -t * 0.35;
        ceiling.material.map.offset.y = t * 0.35;
        slabs.rotation.set(Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.4) * 0.08, -0.62 + Math.sin(t * 0.5) * 0.02);
        hearts.forEach((h, i) => {
          h.rotation.set(Math.sin(t * 0.7 + i) * 0.25, Math.sin(t * 0.6 + i * 2) * 0.55, -0.25 + Math.sin(t * 0.5 + i) * 0.15);
          h.position.set(h.userData.base[0], h.userData.base[1] + Math.sin(t * 1.3 + i * 2) * 0.35, h.userData.base[2]);
        });
        triangle.rotation.z = t * 0.6;
        hemi.intensity = 1.3;
        scene.fog = new THREE.Fog("#07040f", 20, 120);
      }
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return renderer.domElement;
    },
    /** Feet and head of the pink figure in the current shot (world space), for the token. */
    pinkSpan(shot) {
      return span(shot === "fog" ? lone : pinkFig);
    },
    /** Feet and head of the blue figure (it tumbles upside down). */
    blueSpan() {
      return span(blueFig);
    },
    project(p, W, H) {
      const v = new THREE.Vector3(...p).project(camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
    },
  };
}
