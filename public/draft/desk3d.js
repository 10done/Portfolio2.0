import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const host = document.getElementById("desk3d");
const tip = document.getElementById("desktip");
const panel = document.getElementById("dpanel");
const pbody = document.getElementById("dpbody");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PINK = "#ff7aa8";
const RESUME = "https://drive.google.com/file/d/1JidDdFBBE62N0Id10tyZvl2sq8i6xyao/view?usp=sharing";

// What each close-up says. Keys match the props below.
const INFO = {
  monitor: { label: "Walter", html: `<p class="mono dim" style="font-size:10px">On the screen</p><h3>Walter, the agent behind Plate8.</h3><p>Restaurant teams ask Walter about stock, orders, prep and bills, in the app, on the web, on the phone or on WhatsApp. He asks before he acts.</p><ul><li><span>Food waste</span><span>−30%</span></li><li><span>Voice answer</span><span>~3 s</span></li><li><span>Eval failures</span><span>21 → 2</span></li></ul><a class="go mono" href="#built">See what he built ↓</a>` },
  board: { label: "Jobs", html: `<p class="mono dim" style="font-size:10px">The board</p><h3>Where he shipped.</h3><ul><li><span>Plate8 · Founder</span><span>Now</span></li><li><span>Skyportal &amp; Oblivus</span><span>2025–26</span></li><li><span>Open Science Labs</span><span>2025</span></li><li><span>IIT Jodhpur · CSE</span><span>2022–26</span></li></ul><a class="go mono" href="#work">All the jobs ↓</a>` },
  phone: { label: "Say hi", html: `<p class="mono dim" style="font-size:10px">The phone</p><h3>Say hi.</h3><p>Open to AI engineering roles and good problems.</p><ul><li><a href="mailto:anubhavtandon6424@gmail.com">Email</a><span>Fastest</span></li><li><a href="https://www.linkedin.com/in/anubhav-tandon-9b8737245/" target="_blank" rel="noopener">LinkedIn</a><span>↗</span></li><li><a href="https://github.com/10done" target="_blank" rel="noopener">GitHub</a><span>↗</span></li><li><a href="${RESUME}" target="_blank" rel="noopener">Resume</a><span>PDF</span></li></ul>` },
  photo: { label: "Off the clock", html: `<p class="mono dim" style="font-size:10px">On the wall</p><h3>Hills, rivers, and a DJ deck.</h3><p>When he is not talking to Walter, he is outdoors or on the decks.</p><a class="go mono" href="#me">Known facts ↓</a>` },
  plate: { label: "Plate8", html: `<p class="mono dim" style="font-size:10px">On the desk</p><h3>Plate8.</h3><p>The conversational AI back-of-house agent for independent restaurants and small chains that bill on a POS.</p><a class="go mono" href="https://www.plate8.io/" target="_blank" rel="noopener">plate8.io ↗</a>` },
  window: { label: "The window", html: `<p class="mono dim" style="font-size:10px">The window</p><h3>Dusk, always.</h3><p>Most of Walter was written after this hour.</p>` },
};

function webgl() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);

  // Theme tokens drive the shell, so the room follows light and dark.
  const css = (n) => {
    const [h, s, l] = getComputedStyle(document.documentElement).getPropertyValue(n).trim().split(/\s+/);
    return new THREE.Color(`hsl(${h}, ${s}, ${l})`);
  };
  const themed = [];
  const tmat = (token, shift = 0) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9 }); themed.push([m, token, shift]); return m; };
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  const line = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.3 });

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

  // Clickable props: a group that lifts and glows pink on hover.
  const props = new Map();
  const prop = (key) => { const g = new THREE.Group(); g.userData.key = key; g.userData.mats = []; scene.add(g); props.set(key, g); return g; };
  const gmat = (g, color, extra = {}) => { const m = mat(color, { emissive: PINK, emissiveIntensity: 0, ...extra }); g.userData.mats.push(m); return m; };

  // Shell
  box(6, 0.24, 6, tmat("--muted"), 0, -0.12, 0);
  box(0.12, 3, 6, tmat("--card", -3), -2.94, 1.5, 0);
  box(5.88, 3, 0.12, tmat("--card", -3), 0.06, 1.5, -2.94);
  const grid = new THREE.GridHelper(6, 12);
  grid.material.transparent = true; grid.material.opacity = 0.1; grid.position.y = 0.002;
  scene.add(grid);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), mat(PINK, { roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(-0.8, 0.004, -1.35); rug.receiveShadow = true; scene.add(rug);

  // Window on the back wall, next to the monitor: a dusk city
  const win = prop("window");
  const city = tex(512, 420, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 420);
    sky.addColorStop(0, "#1a1d5c"); sky.addColorStop(0.55, "#a64d79"); sky.addColorStop(1, "#f6a67a");
    c.fillStyle = sky; c.fillRect(0, 0, 512, 420);
    c.fillStyle = "#fff3d6"; c.beginPath(); c.arc(360, 210, 26, 0, Math.PI * 2); c.fill();
    let x = 0, seed = 7;
    const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    while (x < 512) {
      const w = 30 + rand() * 50, h = 100 + rand() * 190;
      c.fillStyle = "#121638"; c.fillRect(x, 420 - h, w, h);
      c.fillStyle = "#ffd58a";
      for (let wy = 420 - h + 10; wy < 410; wy += 16) for (let wx = x + 6; wx < x + w - 8; wx += 12) if (rand() > 0.62) c.fillRect(wx, wy, 5, 7);
      x += w + 4;
    }
  });
  face(1.0, 0.82, city, -2.15, 1.95, -2.875, win);
  const frameM = gmat(win, "#f2e8cf");
  box(1.1, 0.05, 0.07, frameM, -2.15, 2.38, -2.86, win);
  box(1.1, 0.05, 0.07, frameM, -2.15, 1.52, -2.86, win);
  box(0.05, 0.9, 0.07, frameM, -2.68, 1.95, -2.86, win);
  box(0.05, 0.9, 0.07, frameM, -1.62, 1.95, -2.86, win);
  box(0.035, 0.84, 0.05, frameM, -2.15, 1.95, -2.86, win);
  box(1.2, 0.04, 0.16, frameM, -2.15, 1.49, -2.82, win);
  const glowLight = new THREE.PointLight("#ff9fc0", 3, 4, 1.6);
  glowLight.position.set(-2.15, 1.9, -2.3); scene.add(glowLight);

  // Desk
  const wood = mat("#c9a77c", { roughness: 0.7 });
  box(2.6, 0.08, 1.1, wood, -0.8, 0.78, -2.25);
  for (const x of [-2.0, 0.4]) for (const z of [-2.7, -1.8]) box(0.07, 0.74, 0.07, wood, x, 0.37, z);
  box(0.62, 0.03, 0.2, mat("#efefef"), -0.8, 0.835, -2.05);
  cyl(0.07, 0.06, 0.16, mat("#6aa6ff"), -1.85, 0.9, -2.45);

  // Monitor: Walter on screen
  const mon = prop("monitor");
  const shell = gmat(mon, "#1b1b2a", { roughness: 0.4 });
  box(1.1, 0.68, 0.05, shell, -0.8, 1.22, -2.6, mon);
  box(0.06, 0.32, 0.05, shell, -0.8, 0.97, -2.64, mon);
  box(0.36, 0.02, 0.2, shell, -0.8, 0.83, -2.6, mon);
  face(1.02, 0.6, tex(512, 300, (c) => {
    c.fillStyle = "#0f3d2e"; c.fillRect(0, 0, 512, 300);
    c.fillStyle = "#7be0b0"; c.font = "bold 22px 'IBM Plex Mono', monospace"; c.fillText("WALTER", 28, 44);
    c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(28, 64, 456, 1);
    c.fillStyle = "#1f6b4f"; c.fillRect(200, 84, 284, 52);
    c.fillStyle = "#fff"; c.font = "20px Inter, sans-serif"; c.fillText("Real food cost this week?", 216, 117);
    c.fillStyle = "#f6f3ea"; c.fillRect(28, 152, 300, 112);
    c.fillStyle = "#555"; c.font = "14px 'IBM Plex Mono', monospace"; c.fillText("FOOD COST · THIS WEEK", 44, 180);
    c.fillStyle = "#111"; c.font = "300 54px 'Inter Tight', Inter, sans-serif"; c.fillText("36.4%", 44, 240);
  }), -0.8, 1.22, -2.572, mon);

  // Phone
  const ph = prop("phone");
  box(0.16, 0.02, 0.3, gmat(ph, "#111", { roughness: 0.3 }), 0.1, 0.83, -2.05, ph);
  face(0.14, 0.27, tex(64, 128, (c) => { c.fillStyle = "#1f2757"; c.fillRect(0, 0, 64, 128); c.fillStyle = PINK; c.fillRect(10, 20, 44, 8); c.fillRect(10, 36, 30, 8); }), 0.1, 0.842, -2.05, ph).rotation.x = -Math.PI / 2;

  // Plate8 plate
  const pl = prop("plate");
  cyl(0.22, 0.17, 0.03, gmat(pl, "#f5f1e8"), -1.45, 0.835, -1.95, pl);
  face(0.2, 0.2, tex(128, 128, (c) => { c.fillStyle = "#f5f1e8"; c.fillRect(0, 0, 128, 128); c.fillStyle = PINK; c.font = "italic 96px 'Instrument Serif', serif"; c.textAlign = "center"; c.fillText("8", 64, 98); }), -1.45, 0.852, -1.95, pl).rotation.x = -Math.PI / 2;

  // Board with job notes; notes peel when hovered
  const bd = prop("board");
  box(1.5, 0.95, 0.04, gmat(bd, "#d8b98a", { roughness: 1 }), 1.25, 1.85, -2.86, bd);
  const notes = [];
  [["Plate8", "#ffcf5c"], ["Skyportal", "#7be0b0"], ["Oblivus", "#ff7aa2"], ["OSL", "#6aa6ff"], ["IIT J", "#c4a7ff"], ["DMD", "#ffb07a"]].forEach(([t, col], i) => {
    const n = face(0.34, 0.32, tex(128, 120, (c) => { c.fillStyle = col; c.fillRect(0, 0, 128, 120); c.fillStyle = "#222"; c.font = "bold 20px 'IBM Plex Mono', monospace"; c.textAlign = "center"; c.fillText(t, 64, 68); }), 0.8 + (i % 3) * 0.45, 2.08 - Math.floor(i / 3) * 0.44, -2.835, bd);
    n.userData.tilt = (i % 2 ? 1 : -1) * 0.06; n.rotation.z = n.userData.tilt;
    notes.push(n);
  });

  // Framed photo on the left wall
  const fr = prop("photo");
  box(0.04, 1.0, 0.8, gmat(fr, "#fff"), -2.86, 1.85, -0.6, fr);
  new THREE.TextureLoader().load("/photos/anubhav-river.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    face(0.68, 0.88, t, -2.835, 1.85, -0.6, fr).rotation.y = Math.PI / 2;
  });

  // Plant and shelf
  cyl(0.18, 0.14, 0.34, mat("#e9e4da"), 2.2, 0.17, -2.3);
  const leaf = mat("#2f7d55", { flatShading: true });
  [[0, 0.62, 0, 0.28], [0.12, 0.85, 0.05, 0.2], [-0.1, 0.8, -0.06, 0.18]].forEach(([x, y, z, r]) => add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leaf), 2.2 + x, y, -2.3 + z));
  box(0.26, 0.04, 1.1, mat("#c79a6b"), -2.8, 1.25, 1.0);
  [PINK, "#f2e8cf", "#6aa6ff", "#ffcf5c", "#9a7bff"].forEach((c, i) => box(0.18, 0.24 + (i % 2) * 0.06, 0.07, mat(c), -2.79, 1.39 + (i % 2) * 0.03, 0.62 + i * 0.1));

  // Persona: white shirt, curly hair, typing
  const me = new THREE.Group(); me.position.set(-0.8, 0, 0); scene.add(me);
  const shirt = mat("#f4f1ea"), skin = mat("#b98060"), hair = mat("#1d1a1c"), jeans = mat("#a9c3dc"), chairM = mat("#2a2d4a");
  box(0.5, 0.06, 0.5, chairM, 0, 0.5, -1.45, me); box(0.5, 0.55, 0.06, chairM, 0, 0.8, -1.2, me); cyl(0.03, 0.03, 0.46, mat("#666"), 0, 0.24, -1.45, me);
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

  // Light: soft fill, warm key, pink window glow
  scene.add(new THREE.HemisphereLight("#ffffff", "#b9a6c8", 1.5));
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

  // Camera rig: poses, eased flights, lean toward the pointer (same as the 3D room)
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const ISO = Math.atan(1 / Math.SQRT2);
  const poses = {
    room: { target: v(-0.35, 1.2, -1.1), zoom: 0.86, az: 0, el: ISO },
    monitor: { target: v(-0.8, 1.2, -2.6), zoom: 3.1, az: -0.95, el: 0.42 },
    window: { target: v(-2.15, 1.95, -2.87), zoom: 3.2, az: -0.6, el: 0.25 },
    board: { target: v(1.25, 1.85, -2.86), zoom: 2.9, az: -0.6, el: 0.3 },
    phone: { target: v(0.1, 0.84, -2.05), zoom: 5, az: -0.3, el: 0.95 },
    plate: { target: v(-1.45, 0.84, -1.95), zoom: 5, az: 0.1, el: 0.95 },
    photo: { target: v(-2.86, 1.85, -0.6), zoom: 3.2, az: 0.55, el: 0.28 },
  };
  // Scroll tour: the section is tall and the room is pinned; scroll moves the camera from stop to stop.
  const stops = ["room", "monitor", "window", "board", "phone", "plate", "photo", "room"];
  const section = document.getElementById("desk"), bar = document.getElementById("deskbar"), hint = document.getElementById("deskhint");
  const current = { ...poses.room, target: poses.room.target.clone() }, aim = { ...current, target: current.target.clone() };
  let mode = "room", shown = null, shift = 0, aimShift = 0, lean = 0, aimLean = 0, hovered = null;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (x) => x * x * (3 - 2 * x);
  function progress() {
    const r = section.getBoundingClientRect();
    return clamp01(-r.top / Math.max(1, r.height - innerHeight));
  }
  function readScroll() {
    const f = progress() * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f));
    const k = smooth(clamp01((f - i - 0.35) / 0.3)); // hold at each stop, then move
    const a = poses[stops[i]], b = poses[stops[i + 1]];
    aim.target.lerpVectors(a.target, b.target, k);
    aim.zoom = THREE.MathUtils.lerp(a.zoom, b.zoom, k);
    aim.az = THREE.MathUtils.lerp(a.az, b.az, k);
    aim.el = THREE.MathUtils.lerp(a.el, b.el, k);
    aimShift = THREE.MathUtils.lerp(stops[i] === "room" ? 0 : 1, stops[i + 1] === "room" ? 0 : 1, k);
    mode = stops[Math.round(f)];
    if (bar) bar.style.transform = `scaleX(${f / (stops.length - 1)})`;
    const key = mode + (f < 1);
    if (key !== shown) {
      shown = key;
      if (mode === "room") panel.classList.remove("on");
      else { pbody.innerHTML = INFO[mode].html; panel.classList.add("on"); }
      const n = stops.indexOf(mode, 1);
      hint.textContent = mode === "room" ? (f < 1 ? "Scroll to walk around the desk" : "That's the desk · Keep scrolling") : `${String(n).padStart(2, "0")} / 06 · ${INFO[mode].label}`;
    }
  }
  function goTo(key) { // click a thing: scroll to its stop
    const r = section.getBoundingClientRect();
    const p = stops.indexOf(key) / (stops.length - 1);
    scrollTo({ top: scrollY + r.top + p * (r.height - innerHeight) + 2, behavior: reduced ? "auto" : "smooth" });
  }
  addEventListener("scroll", readScroll, { passive: true });
  addEventListener("resize", readScroll);
  readScroll();

  function setHover(next) {
    if (next === hovered) return;
    hovered = next;
    props.forEach((g, k) => g.userData.mats.forEach((m) => (m.emissiveIntensity = k === next ? 0.35 : 0)));
    host.style.cursor = next ? "pointer" : "default";
    if (!next) tip.hidden = true;
  }

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const groups = [...props.values()];
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(groups, true).find((h) => h.object.isMesh);
    if (!hit) return null;
    let o = hit.object;
    while (o && !o.userData.key) o = o.parent;
    return o ? o.userData.key : null;
  }
  const cv = renderer.domElement;
  let down = null;
  cv.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  cv.addEventListener("pointermove", (e) => {
    const r = cv.getBoundingClientRect();
    aimLean = ((e.clientX - r.left) / r.width - 0.5) * 0.14;
    if (e.pointerType !== "mouse") return;
    const k = pick(e);
    setHover(k);
    if (k) { tip.textContent = INFO[k].label; tip.style.left = e.clientX - r.left + 14 + "px"; tip.style.top = e.clientY - r.top + 14 + "px"; tip.hidden = false; }
  });
  cv.addEventListener("pointerup", (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) {
      const k = pick(e);
      if (k) goTo(k);
    }
    down = null;
  });
  cv.addEventListener("pointerleave", () => { aimLean = 0; if (mode === "room") setHover(null); });

  function size() {
    const w = host.clientWidth, h = host.clientHeight, a = w / h, s = a < 1 ? 3.1 : 2.55;
    Object.assign(camera, { left: -s * a, right: s * a, top: s, bottom: -s });
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(size).observe(host); size();

  let visible = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
  }, { threshold: 0.35 }).observe(host);

  const lerp = THREE.MathUtils.lerp;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(now - last, 100); last = now;
    if (!visible || document.hidden) return;
    const el = now / 1000;
    const q = reduced ? 1 : 1 - Math.pow(0.0015, dt / 1000); // ease toward the scroll pose
    current.target.lerp(aim.target, q);
    current.zoom = lerp(current.zoom, aim.zoom, q);
    current.az = lerp(current.az, aim.az, q);
    current.el = lerp(current.el, aim.el, q);
    shift = lerp(shift, aimShift, q);
    lean += ((mode === "room" && !reduced ? aimLean : 0) - lean) * 0.05;
    const a = Math.PI / 4 + current.az + lean, e = current.el;
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(20).add(current.target);
    camera.lookAt(current.target);
    // Move the object away from the panel: left on wide frames, up on narrow ones.
    const w = host.clientWidth, h = host.clientHeight, side = w > h;
    camera.zoom = current.zoom * (side ? 1 : lerp(1, 0.8, shift));
    if (shift > 0.001) camera.setViewOffset(w, h, side ? 0.2 * w * shift : 0, side ? 0 : 0.24 * h * shift, w, h);
    else if (camera.view?.enabled) camera.clearViewOffset();
    camera.updateProjectionMatrix();

    props.forEach((g, k) => (g.position.y += ((hovered === k && k !== "board" && k !== "window" && k !== "photo" ? 0.06 : 0) - g.position.y) * 0.15));
    notes.forEach((n) => {
      const on = hovered === "board" || mode === "board";
      n.position.z += ((on ? -2.835 + 0.05 : -2.835) - n.position.z) * 0.2;
      n.rotation.x += ((on ? 0.18 : 0) - n.rotation.x) * 0.2;
    });
    if (!reduced) {
      arms.forEach((f, i) => (f.rotation.x = 0.08 + Math.max(0, Math.sin(el * 13 + i * 2.1)) * 0.07));
      head.rotation.y = Math.sin(el * 0.6) * 0.15;
      glowLight.intensity = 3 + Math.sin(el * 0.8) * 0.6;
    }
    renderer.render(scene, camera);
  });
}

if (webgl()) start();
else host.innerHTML = '<p class="mono dim" style="padding:24px">This browser cannot draw 3D. The rest of the page works.</p>';
