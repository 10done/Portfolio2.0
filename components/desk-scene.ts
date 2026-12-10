import * as THREE from "three";

export type View = "projects" | "experience" | "about" | "contact";
export type Pick = { view: View; index?: number };

type Pose = { target: THREE.Vector3; zoom: number; az: number; el: number };

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ISO = Math.atan(1 / Math.SQRT2); // true isometric elevation, 35.26°

// az turns the camera from the isometric corner; 0 keeps the classic view.
const poses: Record<View | "room", Pose> = {
  room: { target: v(0, 1.1, -0.2), zoom: 0.9, az: 0, el: ISO },
  experience: { target: v(-1.5, 1.15, -3.0), zoom: 3.2, az: -0.55, el: 0.6 },
  projects: { target: v(2.1, 1.55, -3.3), zoom: 2.7, az: -0.45, el: 0.32 },
  about: { target: v(-2.45, 1.05, 0.7), zoom: 3, az: 0, el: 0.3 },
  contact: { target: v(-2.6, 1.95, -3.3), zoom: 3, az: -0.55, el: 0.3 },
};
const intro: Pose = { target: v(0, 0.4, 0), zoom: 0.5, az: 1.1, el: 0.95 };

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const redraw = () => {
    draw(canvas.getContext("2d")!);
    texture.needsUpdate = true;
  };
  redraw();
  return { texture, redraw };
}

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number) {
  let row = "";
  for (const word of text.split(" ")) {
    const next = row ? `${row} ${word}` : word;
    if (c.measureText(next).width > width && row) {
      c.fillText(row, x, y);
      y += line;
      row = word;
    } else row = next;
  }
  c.fillText(row, x, y);
}

const mono = "'Space Mono', ui-monospace, monospace";
const noteColors = ["#ffcf5c", "#ff7aa2", "#7be0b0", "#6aa6ff", "#c4a7ff", "#ffb07a"];

export function createDeskScene(
  host: HTMLElement,
  data: { projects: string[]; jobs: string[]; reducedMotion: boolean },
  events: { onHover: (pick: Pick | null) => void; onSelect: (pick: Pick) => void; onJob: (index: number) => void },
) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  let pixelRatio = Math.min(window.devicePixelRatio, 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);

  // Hairline edges: every block gets a thin cream outline.
  const line = new THREE.LineBasicMaterial({ color: "#f2e8cf", transparent: true, opacity: 0.22 });
  const outline = (mesh: THREE.Mesh, angle = 20) => mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), line));

  const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  const add = (mesh: THREE.Mesh, x: number, y: number, z: number, parent: THREE.Object3D) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const mesh = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, parent);
    outline(mesh);
    return mesh;
  };
  const cyl = (rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const mesh = add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), m), x, y, z, parent);
    outline(mesh, 40);
    return mesh;
  };
  const plane = (w: number, h: number, texture: THREE.Texture, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // Diorama shell: a slab, two walls, a hairline floor grid
  const wall = mat("#1f2757", { roughness: 0.95 });
  box(7.2, 0.3, 7.2, mat("#2d2140"), 0, -0.15, 0);
  box(0.15, 3.4, 7.2, wall, -3.525, 1.7, 0);
  box(7.05, 3.4, 0.15, wall, 0.075, 1.7, -3.525);
  const grid = new THREE.GridHelper(7, 14, "#f2e8cf", "#f2e8cf");
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.07;
  grid.position.y = 0.003;
  scene.add(grid);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), mat("#8f456a", { roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-0.9, 0.006, 0.3);
  rug.receiveShadow = true;
  scene.add(rug);

  // Window on the left wall with a dusk city
  const city = canvasTexture(512, 360, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 360);
    sky.addColorStop(0, "#1a1d5c");
    sky.addColorStop(0.55, "#a64d79");
    sky.addColorStop(1, "#f6a67a");
    c.fillStyle = sky;
    c.fillRect(0, 0, 512, 360);
    c.fillStyle = "#fff3d6";
    c.beginPath();
    c.arc(380, 200, 26, 0, Math.PI * 2);
    c.fill();
    let x = 0;
    let seed = 7;
    const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    while (x < 512) {
      const w = 30 + rand() * 50;
      const h = 90 + rand() * 170;
      c.fillStyle = "#121638";
      c.fillRect(x, 360 - h, w, h);
      c.fillStyle = "#ffd58a";
      for (let wy = 360 - h + 10; wy < 350; wy += 16)
        for (let wx = x + 6; wx < x + w - 8; wx += 12) if (rand() > 0.62) c.fillRect(wx, wy, 5, 7);
      x += w + 4;
    }
  });
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-3.44, 1.95, -0.9);
  windowGroup.rotation.y = Math.PI / 2;
  scene.add(windowGroup);
  plane(1.7, 1.15, city.texture, 0, 0, 0, windowGroup);
  const frame = mat("#e9dcc6");
  box(1.82, 0.06, 0.08, frame, 0, 0.6, 0.02, windowGroup);
  box(1.82, 0.06, 0.08, frame, 0, -0.6, 0.02, windowGroup);
  box(0.06, 1.26, 0.08, frame, -0.88, 0, 0.02, windowGroup);
  box(0.06, 1.26, 0.08, frame, 0.88, 0, 0.02, windowGroup);
  box(0.04, 1.2, 0.06, frame, 0, 0, 0.02, windowGroup);
  const windowLight = new THREE.PointLight("#ff9fc0", 3, 5, 1.5);
  windowLight.position.set(-2.8, 1.9, -0.9);
  scene.add(windowLight);

  // Big framed photo on the back wall, left of the monitor
  const photoGroup = new THREE.Group();
  photoGroup.position.set(-2.75, 2.15, -3.43);
  scene.add(photoGroup);
  box(1.12, 1.48, 0.06, mat("#e9dcc6", { roughness: 0.6 }), 0, 0, 0, photoGroup);
  const photo = new THREE.TextureLoader().load("/photos/anubhav-outdoors.webp");
  photo.colorSpace = THREE.SRGBColorSpace;
  plane(0.96, 1.28, photo, 0, 0, 0.035, photoGroup);

  // Shelf on the left wall
  box(0.28, 0.04, 1.2, mat("#c79a6b"), -3.31, 1.55, 1.2);
  ["#ff7aa2", "#f2e8cf", "#6aa6ff", "#ffcf5c", "#9a7bff"].forEach((c, i) =>
    box(0.18, 0.24 + (i % 2) * 0.06, 0.07, mat(c), -3.3, 1.69 + (i % 2) * 0.03, 0.8 + i * 0.1));

  // Interactive props
  const hit: THREE.Object3D[] = [];
  const lift = new Map<View, THREE.Group>();
  const glow = new Map<View, THREE.MeshStandardMaterial[]>();
  const prop = (view: View, size: [number, number, number], at: [number, number, number]) => {
    const group = new THREE.Group();
    scene.add(group);
    const target = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    target.position.set(...at);
    target.userData.view = view;
    scene.add(target);
    hit.push(target);
    lift.set(view, group);
    glow.set(view, []);
    return group;
  };
  const glowMat = (view: View, color: string, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = mat(color, { emissive: "#ff7aa2", emissiveIntensity: 0, ...extra });
    glow.get(view)!.push(m);
    return m;
  };

  // Desk corner
  const wood = mat("#8a5a3c", { roughness: 0.6 });
  box(2.3, 0.06, 0.95, wood, -1.5, 0.75, -2.95);
  for (const [x, z] of [[-2.6, -3.35], [-0.4, -3.35], [-2.6, -2.55], [-0.4, -2.55]]) box(0.06, 0.72, 0.06, wood, x, 0.36, z);
  box(0.5, 0.02, 0.16, mat("#2b2f45"), -1.5, 0.79, -2.68);
  cyl(0.045, 0.04, 0.1, mat("#f2e8cf"), -2.2, 0.83, -2.7);
  const chair = mat("#2a2d4a");
  box(0.5, 0.07, 0.5, chair, -1.5, 0.48, -1.95);
  box(0.5, 0.42, 0.06, chair, -1.5, 0.72, -1.72);
  cyl(0.03, 0.03, 0.44, mat("#666"), -1.5, 0.22, -1.95);

  // Persona: me at the desk, typing
  const me = new THREE.Group();
  me.position.x = -1.5;
  scene.add(me);
  const hoodie = mat("#ff7aa8"), skin = mat("#c68a62"), hair = mat("#1d1a24"), jeans = mat("#3b4a7a"), shoe = mat("#f2e8cf");
  box(0.34, 0.14, 0.26, jeans, 0, 0.58, -1.9, me);
  for (const x of [-0.09, 0.09]) {
    box(0.13, 0.13, 0.42, jeans, x, 0.58, -2.12, me);
    box(0.11, 0.5, 0.11, jeans, x, 0.3, -2.3, me);
    box(0.12, 0.07, 0.2, shoe, x, 0.035, -2.36, me);
  }
  const torso = new THREE.Group();
  torso.position.set(0, 0.62, -1.88);
  torso.rotation.x = -0.12;
  me.add(torso);
  box(0.38, 0.46, 0.22, hoodie, 0, 0.25, 0, torso);
  const head = new THREE.Group();
  head.position.set(0, 0.52, 0);
  torso.add(head);
  box(0.2, 0.22, 0.2, skin, 0, 0.13, -0.01, head);
  box(0.22, 0.07, 0.22, hair, 0, 0.26, 0, head);
  box(0.22, 0.16, 0.05, hair, 0, 0.16, 0.1, head);
  const forearms: THREE.Group[] = [];
  for (const x of [-0.24, 0.24]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(x, 1.04, -1.93);
    shoulder.rotation.x = 0.48;
    me.add(shoulder);
    box(0.09, 0.28, 0.09, hoodie, 0, -0.14, 0, shoulder);
    const fore = new THREE.Group();
    fore.position.set(x * 0.85, 0.79, -2.06);
    fore.rotation.y = -x * 0.35;
    me.add(fore);
    box(0.08, 0.08, 0.46, hoodie, 0, 0, -0.23, fore);
    box(0.08, 0.04, 0.1, skin, 0, 0, -0.5, fore);
    forearms.push(fore);
  }
  const lampMetal = mat("#ffcf5c", { metalness: 0.3, roughness: 0.4 });
  cyl(0.09, 0.1, 0.03, lampMetal, -2.45, 0.795, -3.15);
  const arm = cyl(0.012, 0.012, 0.5, lampMetal, -2.4, 1.03, -3.15);
  arm.rotation.z = -0.25;
  const shade = cyl(0.05, 0.12, 0.13, lampMetal, -2.3, 1.27, -3.1);
  shade.rotation.z = -0.5;
  const bulb = new THREE.PointLight("#ffbf7a", 5, 4, 1.6);
  bulb.position.set(-2.25, 1.2, -3.0);
  bulb.castShadow = true;
  bulb.shadow.mapSize.set(1024, 1024);
  scene.add(bulb);

  // Monitor: experience
  const monitor = prop("experience", [1.2, 0.85, 0.3], [-1.5, 1.15, -3.15]);
  const shell = glowMat("experience", "#20243d", { roughness: 0.4 });
  box(1.12, 0.7, 0.05, shell, -1.5, 1.17, -3.2, monitor);
  box(0.06, 0.3, 0.05, shell, -1.5, 0.94, -3.25, monitor);
  box(0.36, 0.02, 0.2, shell, -1.5, 0.79, -3.22, monitor);
  // The monitor is a live list: the ">" pointer follows the selected job.
  let job = 0;
  let caret = true;
  const rowTop = (i: number) => 156 + i * 42;
  const expScreen = canvasTexture(640, 380, (c) => {
    c.fillStyle = "#0d1233";
    c.fillRect(0, 0, 640, 380);
    // Education card at the top, in a gold frame so it stands out.
    const edu = c.createLinearGradient(18, 0, 622, 0);
    edu.addColorStop(0, "#ffcf5c");
    edu.addColorStop(1, "#ff7aa2");
    c.fillStyle = edu;
    c.fillRect(18, 12, 604, 98);
    c.fillStyle = "#14183f";
    c.fillRect(21, 15, 598, 92);
    c.fillStyle = "#ffcf5c";
    c.font = `bold 15px ${mono}`;
    c.fillText("EDUCATION", 36, 38);
    c.fillStyle = "#f2e8cf";
    c.font = `bold 21px ${mono}`;
    c.fillText("B.Tech in Computer Science and Engineering", 36, 68);
    c.fillStyle = "#ff7aa2";
    c.font = `19px ${mono}`;
    c.fillText("IIT Jodhpur  ·  2022 – 2026", 36, 94);
    c.fillStyle = "#ff7aa2";
    c.font = `bold 26px ${mono}`;
    c.fillText("~/experience", 30, 145);
    c.font = `20px ${mono}`;
    data.jobs.slice(0, 4).forEach((name, i) => {
      if (i === job) {
        c.fillStyle = "#ff7aa233";
        c.fillRect(18, rowTop(i), 604, 36);
      }
      c.fillStyle = i === job ? "#f2e8cf" : "#9aa3d6";
      c.fillText(`${i === job ? ">" : " "} ${name}`.slice(0, 44), 30, rowTop(i) + 25);
    });
    c.fillStyle = "#ffcf5c";
    c.font = `22px ${mono}`;
    const slug = (data.jobs[job] ?? "").split(" · ")[0].toLowerCase().replace(/\s+/g, "-");
    c.fillText(`$ open ${slug}${caret ? "_" : " "}`, 30, 366);
    c.fillStyle = "#9aa3d6";
    c.font = `16px ${mono}`;
    c.fillText("↑ ↓ move  ·  click a row", 380, 366);
  });
  const screenMesh = plane(1.04, 0.62, expScreen.texture, -1.5, 1.17, -3.172, monitor);
  const screenLight = new THREE.PointLight("#7d8cff", 0.8, 2.5, 2);
  screenLight.position.set(-1.5, 1.2, -2.8);
  scene.add(screenLight);

  // Phone on the desk: contact
  const phone = prop("contact", [0.4, 0.16, 0.45], [-0.75, 0.8, -2.85]);
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-0.75, 0.785, -2.85);
  phoneGroup.rotation.y = 0.35;
  phone.add(phoneGroup);
  box(0.18, 0.016, 0.34, glowMat("contact", "#111428", { roughness: 0.3 }), 0, 0, 0, phoneGroup);
  const clock = canvasTexture(150, 300, (c) => {
    const time = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date());
    const g = c.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, "#9a7bff");
    g.addColorStop(1, "#ff7aa2");
    c.fillStyle = g;
    c.fillRect(0, 0, 150, 300);
    c.fillStyle = "#fff";
    c.font = `bold 40px ${mono}`;
    c.textAlign = "center";
    c.fillText(time, 75, 120);
    c.font = `14px ${mono}`;
    c.fillText("say hello", 75, 160);
  });
  plane(0.16, 0.31, clock.texture, 0, 0.009, 0, phoneGroup).rotation.x = -Math.PI / 2;

  // Robot with a TV head: about
  const robot = prop("about", [0.8, 1.9, 0.8], [-2.45, 0.95, 0.7]);
  const robotBody = new THREE.Group();
  robotBody.position.set(-2.45, 0, 0.7);
  robotBody.rotation.y = Math.PI / 4;
  robot.add(robotBody);
  const body = glowMat("about", "#c7cbe0", { metalness: 0.1, roughness: 0.5 });
  box(0.12, 0.6, 0.14, body, -0.12, 0.3, 0, robotBody);
  box(0.12, 0.6, 0.14, body, 0.12, 0.3, 0, robotBody);
  box(0.46, 0.5, 0.3, body, 0, 0.86, 0, robotBody);
  box(0.1, 0.42, 0.1, body, -0.3, 0.86, 0, robotBody).rotation.z = 0.12;
  const wave = box(0.1, 0.42, 0.1, body, 0.3, 0.86, 0, robotBody);
  wave.rotation.z = -0.12;
  box(0.56, 0.42, 0.4, glowMat("about", "#ffcf5c", { roughness: 0.5 }), 0, 1.36, 0, robotBody);
  cyl(0.008, 0.008, 0.2, mat("#2b2f45"), -0.1, 1.66, 0, robotBody).rotation.z = 0.4;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: "#ff7aa2" }));
  beacon.position.set(-0.14, 1.76, 0);
  robotBody.add(beacon);
  let blink = false;
  const face = canvasTexture(256, 192, (c) => {
    c.fillStyle = "#0d1233";
    c.fillRect(0, 0, 256, 192);
    c.fillStyle = "#7be0b0";
    if (blink) {
      c.fillRect(60, 86, 40, 8);
      c.fillRect(156, 86, 40, 8);
    } else {
      c.fillRect(66, 62, 26, 50);
      c.fillRect(162, 62, 26, 50);
    }
    c.fillRect(104, 138, 48, 8);
    c.fillStyle = "rgba(255,255,255,0.05)";
    for (let y = 0; y < 192; y += 4) c.fillRect(0, y, 256, 2);
  });
  plane(0.42, 0.3, face.texture, 0, 1.37, 0.202, robotBody);

  // Project corner: its own stage, divider, neon sign and a board of sticky notes
  box(0.12, 1.5, 1.7, mat("#2a3270"), 0.55, 0.75, -2.7);
  box(2.9, 0.08, 2.6, mat("#3b2550"), 2.0, 0.04, -2.2);
  const sign = canvasTexture(512, 128, (c) => {
    c.clearRect(0, 0, 512, 128);
    c.font = `bold 72px ${mono}`;
    c.textAlign = "center";
    c.shadowColor = "#ff7aa2";
    c.shadowBlur = 24;
    c.fillStyle = "#ffd1e0";
    c.fillText("projects/", 256, 88);
  });
  const signMesh = plane(1.6, 0.4, sign.texture, 2.1, 2.62, -3.44);
  (signMesh.material as THREE.MeshBasicMaterial).transparent = true;
  const neon = new THREE.PointLight("#ff7aa2", 4, 4, 1.6);
  neon.position.set(2.1, 2.4, -3.0);
  scene.add(neon);
  const boardGroup = prop("projects", [2.4, 1.5, 0.15], [2.1, 1.55, -3.4]);
  box(2.3, 1.4, 0.04, glowMat("projects", "#b88a5a", { roughness: 1 }), 2.1, 1.55, -3.43, boardGroup);
  const notes: THREE.Mesh[] = [];
  data.projects.slice(0, 6).forEach((name, i) => {
    const note = canvasTexture(256, 256, (c) => {
      c.fillStyle = noteColors[i % noteColors.length];
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = "rgba(0,0,0,0.08)";
      c.fillRect(0, 0, 256, 30);
      c.fillStyle = "#1a1530";
      c.font = `bold 22px ${mono}`;
      c.fillText(String(i + 1).padStart(2, "0"), 22, 70);
      c.font = `bold 30px ${mono}`;
      wrap(c, name, 22, 116, 212, 36);
    });
    const paper = mat(noteColors[i % noteColors.length]);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.56, 0.012),
      [paper, paper, paper, paper, new THREE.MeshStandardMaterial({ map: note.texture, roughness: 0.9 }), paper],
    );
    const col = i % 3;
    const row = Math.floor(i / 3);
    mesh.position.set(1.45 + col * 0.66, 1.88 - row * 0.66, -3.395);
    mesh.rotation.z = (((i * 37) % 7) - 3) * 0.025;
    mesh.castShadow = true;
    mesh.userData = { view: "projects", index: i, base: mesh.position.z, tilt: mesh.rotation.z };
    boardGroup.add(mesh);
    notes.push(mesh);
  });
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), mat("#6aa6ff"));
  bag.scale.set(1, 0.6, 1);
  add(bag, 1.8, 0.33, -1.6, scene);
  cyl(0.16, 0.12, 0.32, mat("#d77c5a"), 3.1, 0.24, -1.0);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat("#3f9b6b"));
    leaf.scale.set(0.7, 1.4, 0.7);
    leaf.position.set(3.1 + Math.cos(i) * 0.12, 0.65 + (i % 3) * 0.12, -1.0 + Math.sin(i) * 0.12);
    leaf.rotation.z = Math.cos(i) * 0.4;
    leaf.castShadow = true;
    scene.add(leaf);
  }

  // Lights
  scene.add(new THREE.HemisphereLight("#8fa0ff", "#2a1a30", 1.1));
  const key = new THREE.DirectionalLight("#ffd9c4", 1.3);
  key.position.set(5, 8, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, far: 30 });
  key.shadow.bias = -0.0005;
  scene.add(key);

  // Camera rig
  const current: Pose = { target: intro.target.clone(), zoom: intro.zoom, az: intro.az, el: intro.el };
  let from: Pose = { ...current, target: current.target.clone() };
  let to: Pose = intro;
  let t = 1;
  let span = 1100;
  let mode: View | "room" = "room";
  let shift = 0;
  let shiftFrom = 0;
  let lean = 0;
  let aimLean = 0;

  function focus(view: View | null, duration = 1100) {
    mode = view ?? "room";
    setHover(null);
    from = { ...current, target: current.target.clone() };
    to = poses[mode];
    t = data.reducedMotion ? 1 : 0;
    span = duration;
    shiftFrom = shift;
    if (data.reducedMotion) {
      Object.assign(current, { ...to, target: to.target.clone() });
      shift = view ? 1 : 0;
    }
  }

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function pick(x: number, y: number): Pick | null {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    if (mode === "experience") {
      const uv = ray.intersectObject(screenMesh)[0]?.uv;
      const row = uv ? Math.floor(((1 - uv.y) * 380 - 156) / 42) : -1;
      if (row >= 0 && row < Math.min(4, data.jobs.length)) events.onJob(row);
      return null;
    }
    const note = ray.intersectObjects(notes)[0];
    if (note) return { view: "projects", index: note.object.userData.index as number };
    const view = ray.intersectObjects(hit)[0]?.object.userData.view as View | undefined;
    return view ? { view } : null;
  }

  const notePick = (x: number, y: number) => {
    const next = pick(x, y);
    return next?.index === undefined ? null : next;
  };

  let hovered: Pick | null = null;
  function setHover(next: Pick | null) {
    if (next?.view === hovered?.view && next?.index === hovered?.index) return;
    hovered = next;
    glow.forEach((list, key) => list.forEach((m) => (m.emissiveIntensity = key === next?.view ? 0.3 : 0)));
    renderer.domElement.style.cursor = next ? "pointer" : "default";
    events.onHover(next);
  }

  let drag: { x: number; y: number; moved: boolean } | null = null;
  const canvas = renderer.domElement;
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "default";
  canvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: false };
  });
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    aimLean = ((e.clientX - r.left) / r.width - 0.5) * 0.12;
    if (drag) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
    }
    if (e.pointerType === "mouse" && !drag?.moved) {
      if (mode === "room") setHover(pick(e.clientX, e.clientY));
      else if (mode === "experience") pick(e.clientX, e.clientY);
      else if (mode === "projects") setHover(notePick(e.clientX, e.clientY));
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (drag && !drag.moved && mode === "experience") pick(e.clientX, e.clientY);
    if (drag && !drag.moved && (mode === "room" || mode === "projects")) {
      const next = mode === "room" ? pick(e.clientX, e.clientY) : notePick(e.clientX, e.clientY);
      if (next) events.onSelect(next);
    }
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => {
    drag = null;
    aimLean = 0;
    setHover(null);
  });

  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const half = Math.max(4.4, 5.4 / aspect);
    Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  let visible = true;
  const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
  seen.observe(host);
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = THREE.MathUtils.lerp;
  let last = performance.now();
  let slow = 0;
  let nextBlink = 2;
  let nextClock = 15;

  renderer.setAnimationLoop((now: number) => {
    const elapsed = now / 1000;
    const dt = Math.min(now - last, 100);
    last = now;
    if (!visible || document.hidden) return;
    if (dt > 34 && pixelRatio > 1) {
      if (++slow > 90) {
        pixelRatio = 1;
        renderer.setPixelRatio(1);
        resize();
      }
    } else slow = Math.max(0, slow - 1);

    if (t < 1) {
      t = Math.min(1, t + dt / span);
      const k = ease(t);
      current.target.lerpVectors(from.target, to.target, k);
      current.zoom = lerp(from.zoom, to.zoom, k);
      current.az = lerp(from.az, to.az, k);
      current.el = lerp(from.el, to.el, k);
      shift = lerp(shiftFrom, mode === "room" ? 0 : 1, k);
    }
    lean += ((mode === "room" ? aimLean : 0) - lean) * 0.05;
    const a = Math.PI / 4 + current.az + lean;
    const e = current.el;
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(20).add(current.target);
    camera.lookAt(current.target);
    // Move the object away from the panel: left on wide screens, up on narrow ones.
    const { clientWidth: w, clientHeight: h } = host;
    const side = w > h || w > 1100;
    // On short portrait screens the space above the panel is small, so zoom out a little.
    const fit = Math.min(1, Math.max(0.7, side ? h / 560 : (0.52 * h - 84) / 355));
    camera.zoom = current.zoom * lerp(1, fit, shift);
    if (shift > 0.001) camera.setViewOffset(w, h, side ? (h <= 500 ? 0.25 : 0.19) * w * shift : 0, side ? 0 : (0.24 * h + 42) * shift, w, h);
    else if (camera.view?.enabled) camera.clearViewOffset();
    camera.updateProjectionMatrix();

    // Hovered props lift; hovered notes peel off the board.
    lift.forEach((group, view) => {
      group.position.y += ((hovered?.view === view && hovered.index === undefined ? 0.06 : 0) - group.position.y) * 0.15;
    });
    for (const note of notes) {
      const on = hovered?.index === note.userData.index;
      note.position.z += ((on ? note.userData.base + 0.08 : note.userData.base) - note.position.z) * 0.2;
      note.rotation.x += ((on ? 0.28 : 0) - note.rotation.x) * 0.2;
      note.rotation.z += ((on ? 0 : note.userData.tilt) - note.rotation.z) * 0.2;
    }

    if (!data.reducedMotion) {
      robotBody.position.y = Math.sin(elapsed * 1.6) * 0.015;
      forearms.forEach((fore, i) => (fore.rotation.x = 0.08 + Math.max(0, Math.sin(elapsed * 13 + i * 2.1)) * 0.07));
      head.rotation.x = Math.sin(elapsed * 0.8) * 0.05;
      wave.rotation.z = hovered?.view === "about" ? -0.6 + Math.sin(elapsed * 9) * 0.35 : -0.12;
      beacon.visible = Math.sin(elapsed * 4) > -0.3;
      neon.intensity = 4 + Math.sin(elapsed * 30) * Math.max(0, Math.sin(elapsed * 0.7) - 0.9) * 20;
      if (elapsed > nextBlink) {
        blink = !blink;
        face.redraw();
        nextBlink = elapsed + (blink ? 0.14 : 2 + Math.random() * 3);
      }
    }
    if (mode === "experience" && caret !== Math.sin(elapsed * 6) > 0) {
      caret = !caret;
      expScreen.redraw();
    }
    if (elapsed > nextClock) {
      clock.redraw();
      nextClock = elapsed + 15;
    }
    renderer.render(scene, camera);
  });

  return {
    focus,
    setJob(i: number) {
      if (i === job) return;
      job = i;
      expScreen.redraw();
    },
    enter: (view: View | null) => focus(view, 1800),
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      seen.disconnect();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          for (const m of [o.material].flat() as THREE.MeshBasicMaterial[]) {
            m.map?.dispose();
            m.dispose();
          }
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
