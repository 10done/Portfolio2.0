import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const host = document.getElementById("desk3d");
const tip = document.getElementById("desktip");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

function ok() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);

  // Theme tokens drive the room colours, so the room follows light, dark and multi.
  const css = (n) => {
    const [h, s, l] = getComputedStyle(document.documentElement).getPropertyValue(n).trim().split(/\s+/);
    return new THREE.Color(`hsl(${h}, ${s}, ${l})`);
  };
  const themed = []; // [material, token, lightness shift]
  const tmat = (token, shift = 0, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...extra });
    themed.push([m, token, shift]);
    return m;
  };
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  const line = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.35 });

  const add = (mesh, x, y, z, parent = scene) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), line));
    return mesh;
  };
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, p) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), m), x, y, z, p);

  const tex = (w, h, draw) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const face = (w, h, map, x, y, z, p = scene) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    m.position.set(x, y, z); p.add(m); return m;
  };

  // Shell: slab, two walls, hairline grid
  box(6, 0.24, 6, tmat("--muted"), 0, -0.12, 0);
  box(0.12, 3, 6, tmat("--card", -2), -2.94, 1.5, 0);
  box(5.88, 3, 0.12, tmat("--card", -2), 0.06, 1.5, -2.94);
  const grid = new THREE.GridHelper(6, 12);
  grid.material.transparent = true; grid.material.opacity = 0.12; grid.position.y = 0.002;
  scene.add(grid);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), mat("#e2513a", { roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(-0.8, 0.004, -1.35); rug.receiveShadow = true; scene.add(rug);

  // Clickable groups
  const props = [];
  const prop = (label, target) => { const g = new THREE.Group(); g.userData = { label, target }; scene.add(g); props.push(g); return g; };

  // Desk
  const wood = mat("#c9a77c", { roughness: 0.7 });
  box(2.6, 0.08, 1.1, wood, -0.8, 0.78, -2.25);
  for (const x of [-2.0, 0.4]) for (const z of [-2.7, -1.8]) box(0.07, 0.74, 0.07, wood, x, 0.37, z);

  // Monitor: Walter on screen -> Built
  const monitor = prop("Plate8 · Walter", "#built");
  const shell = mat("#1b1b1b", { roughness: 0.4 });
  box(1.1, 0.68, 0.05, shell, -0.8, 1.22, -2.6, monitor);
  box(0.06, 0.32, 0.05, shell, -0.8, 0.97, -2.64, monitor);
  box(0.36, 0.02, 0.2, shell, -0.8, 0.83, -2.6, monitor);
  face(1.02, 0.6, tex(512, 300, (c) => {
    c.fillStyle = "#0f3d2e"; c.fillRect(0, 0, 512, 300);
    c.fillStyle = "#7be0b0"; c.font = "bold 22px 'IBM Plex Mono', monospace"; c.fillText("WALTER", 28, 44);
    c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(28, 64, 456, 1);
    c.fillStyle = "#1f6b4f"; c.fillRect(200, 84, 284, 52);
    c.fillStyle = "#fff"; c.font = "20px Inter, sans-serif"; c.fillText("Real food cost this week?", 216, 117);
    c.fillStyle = "#f6f3ea"; c.fillRect(28, 152, 300, 112);
    c.fillStyle = "#555"; c.font = "14px 'IBM Plex Mono', monospace"; c.fillText("FOOD COST · THIS WEEK", 44, 180);
    c.fillStyle = "#111"; c.font = "300 54px 'Inter Tight', Inter, sans-serif"; c.fillText("36.4%", 44, 240);
  }), -0.8, 1.22, -2.572, monitor);

  // Keyboard, mug, phone -> Contact
  box(0.62, 0.03, 0.2, mat("#efefef"), -0.8, 0.835, -2.05);
  cyl(0.07, 0.06, 0.16, mat("#e2513a"), -1.75, 0.9, -2.25);
  const phone = prop("Say hi", "#contact");
  box(0.16, 0.02, 0.3, mat("#111", { roughness: 0.3 }), 0.1, 0.83, -2.05, phone);
  face(0.14, 0.27, tex(64, 128, (c) => { c.fillStyle = "#0f3d2e"; c.fillRect(0, 0, 64, 128); c.fillStyle = "#7be0b0"; c.fillRect(10, 20, 44, 8); c.fillRect(10, 36, 30, 8); }), 0.1, 0.842, -2.05, phone).rotation.x = -Math.PI / 2;

  // Plate8 plate -> Plate8 site
  const plate = prop("plate8.io ↗", "https://www.plate8.io/");
  cyl(0.22, 0.17, 0.03, mat("#f5f1e8"), -1.5, 0.835, -1.95, plate);
  face(0.2, 0.2, tex(128, 128, (c) => { c.fillStyle = "#f5f1e8"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#e2513a"; c.font = "italic 96px 'Instrument Serif', serif"; c.textAlign = "center"; c.fillText("8", 64, 98); }), -1.5, 0.852, -1.95, plate).rotation.x = -Math.PI / 2;

  // Wall board with job notes -> Jobs
  const board = prop("Jobs", "#work");
  box(1.5, 0.95, 0.04, mat("#d8b98a", { roughness: 1 }), 1.25, 1.85, -2.86, board);
  const notes = [["Plate8", "#ffcf5c"], ["Skyportal", "#7be0b0"], ["Oblivus", "#ff7aa2"], ["OSL", "#6aa6ff"], ["IIT J", "#c4a7ff"], ["DMD", "#ffb07a"]];
  notes.forEach(([t, col], i) => {
    const x = 0.8 + (i % 3) * 0.45, y = 2.08 - Math.floor(i / 3) * 0.44;
    const n = face(0.34, 0.32, tex(128, 120, (c) => { c.fillStyle = col; c.fillRect(0, 0, 128, 120); c.fillStyle = "#222"; c.font = "bold 20px 'IBM Plex Mono', monospace"; c.textAlign = "center"; c.fillText(t, 64, 68); }), x, y, -2.835, board);
    n.rotation.z = (i % 2 ? 1 : -1) * 0.06;
  });

  // Framed photo on the left wall -> Me
  const frame = prop("Off the clock", "#me");
  box(0.04, 1.0, 0.8, mat("#fff"), -2.86, 1.85, -1.1, frame);
  new THREE.TextureLoader().load("../photos/anubhav-river.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    face(0.68, 0.88, t, -2.835, 1.85, -1.1, frame).rotation.y = Math.PI / 2;
  });

  // Plant, lamp light
  cyl(0.18, 0.14, 0.34, mat("#e9e4da"), 2.2, 0.17, -2.3);
  const leaf = mat("#2f7d55", { flatShading: true });
  [[0, 0.62, 0, 0.28], [0.12, 0.85, 0.05, 0.2], [-0.1, 0.8, -0.06, 0.18]].forEach(([x, y, z, r]) => add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leaf), 2.2 + x, y, -2.3 + z));

  // Persona at the desk: white shirt, curly hair, typing
  const me = new THREE.Group(); me.position.set(-0.8, 0, 0); scene.add(me);
  const shirt = mat("#f4f1ea"), skin = mat("#b98060"), hair = mat("#1d1a1c"), jeans = mat("#a9c3dc"), chair = mat("#2a2a2a");
  box(0.5, 0.06, 0.5, chair, 0, 0.5, -1.45, me); box(0.5, 0.55, 0.06, chair, 0, 0.8, -1.2, me); cyl(0.03, 0.03, 0.46, mat("#666"), 0, 0.24, -1.45, me);
  box(0.34, 0.14, 0.26, jeans, 0, 0.6, -1.5, me);
  for (const x of [-0.09, 0.09]) { box(0.13, 0.13, 0.42, jeans, x, 0.6, -1.72, me); box(0.11, 0.52, 0.11, jeans, x, 0.3, -1.9, me); box(0.12, 0.07, 0.2, mat("#fff"), x, 0.035, -1.96, me); }
  const torso = new THREE.Group(); torso.position.set(0, 0.66, -1.47); torso.rotation.x = -0.12; me.add(torso);
  box(0.38, 0.46, 0.22, shirt, 0, 0.25, 0, torso);
  const head = new THREE.Group(); head.position.set(0, 0.52, 0); torso.add(head);
  box(0.2, 0.22, 0.2, skin, 0, 0.13, -0.01, head);
  [[0, 0.27, 0, 0.09], [-0.07, 0.25, 0.04, 0.07], [0.07, 0.25, 0.04, 0.07], [0, 0.22, 0.09, 0.08]].forEach(([x, y, z, r]) => add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), hair), x, y, z, head));
  const arms = [];
  for (const x of [-0.24, 0.24]) {
    const f = new THREE.Group(); f.position.set(x * 0.85, 0.84, -1.62); f.rotation.y = -x * 0.35; me.add(f);
    box(0.08, 0.08, 0.42, shirt, 0, 0, -0.21, f); box(0.08, 0.04, 0.1, skin, 0, 0, -0.46, f);
    arms.push(f);
  }

  // Light
  scene.add(new THREE.HemisphereLight("#ffffff", "#b9b2a6", 1.6));
  const sun = new THREE.DirectionalLight("#fff4e6", 2.2);
  sun.position.set(4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  scene.add(sun);

  function applyTheme() {
    themed.forEach(([m, token, shift]) => { const c = css(token); if (shift) c.offsetHSL(0, 0, shift / 100); m.color.copy(c); });
    line.color.copy(css("--fg"));
    grid.material.color = css("--fg");
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  // Camera: isometric, drag to turn
  const target = new THREE.Vector3(-0.35, 1.05, -1.1);
  let az = 0, el = Math.atan(1 / Math.SQRT2), dragAz = 0, dragging = false, lastX = 0, moved = 0;
  function size() {
    const w = host.clientWidth, h = host.clientHeight, a = w / h, s = a < 1 ? 3.7 : 2.55;
    camera.left = -s * a; camera.right = s * a; camera.top = s; camera.bottom = -s; camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(size).observe(host); size();

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hover = null;
  function pick(e) {
    const r = host.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(props, true).find((h) => h.object.isMesh);
    if (!hit) return null;
    let o = hit.object; while (o && !props.includes(o)) o = o.parent;
    return o;
  }
  host.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; moved = 0; host.setPointerCapture(e.pointerId); });
  host.addEventListener("pointerup", (e) => {
    dragging = false;
    if (moved < 6) { const p = pick(e); if (p) { const t = p.userData.target; t.startsWith("http") ? open(t, "_blank", "noopener") : document.querySelector(t)?.scrollIntoView({ behavior: "smooth" }); } }
  });
  host.addEventListener("pointermove", (e) => {
    if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); dragAz = Math.max(-0.7, Math.min(0.7, dragAz - dx * 0.006)); }
    const p = dragging ? null : pick(e);
    if (p !== hover) {
      hover = p; host.style.cursor = p ? "pointer" : "grab";
      props.forEach((g) => g.traverse((m) => m.isMesh && m.material.emissive && m.material.emissive.setHex(g === p ? 0x221100 : 0)));
    }
    if (p) { const r = host.getBoundingClientRect(); tip.textContent = p.userData.label; tip.style.left = e.clientX - r.left + 14 + "px"; tip.style.top = e.clientY - r.top + 14 + "px"; tip.hidden = false; }
    else tip.hidden = true;
  });
  host.addEventListener("pointerleave", () => { tip.hidden = true; });

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = clock.getElapsedTime();
    const sway = reduced ? 0 : Math.sin(t * 0.25) * 0.12;
    az += (dragAz + sway - az) * 0.08;
    const a = Math.PI / 4 + az, d = 20;
    camera.position.set(target.x + d * Math.cos(el) * Math.sin(a), target.y + d * Math.sin(el), target.z + d * Math.cos(el) * Math.cos(a));
    camera.lookAt(target);
    if (!reduced) {
      arms.forEach((f, i) => (f.position.y = 0.84 + Math.max(0, Math.sin(t * 14 + i * 2)) * 0.015));
      head.rotation.y = Math.sin(t * 0.6) * 0.15;
    }
    renderer.render(scene, camera);
  });
}

if (ok()) new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: "300px" }).observe(host);
else host.innerHTML = '<p class="mono dim" style="padding:24px">This browser cannot draw 3D. The rest of the page works.</p>';
