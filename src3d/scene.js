// Cena 3D da injetora — empacotada com esbuild em web/scene3d.js (window.M3D)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const M3D = { ok: false, onDoor: null };
window.M3D = M3D;

let renderer, scene, camera, controls, host, lblHost;
let cut = true, camGoal = null;
const clipPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.001)];
const cutMats = [];
const R = {}; // referências de objetos
const labels = {};
const tmpV = new THREE.Vector3();
const C = (h) => new THREE.Color(h);

function std(color, rough = 0.55, metal = 0.3, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...opts });
}
function cutStd(color, rough, metal, opts = {}) {
  const m = std(color, rough, metal, { side: THREE.DoubleSide, ...opts });
  m.clippingPlanes = clipPlanes; cutMats.push(m); return m;
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  parent.add(m); return m;
}
// cilindro ao longo do eixo X, origem no centro
function cylX(r, len, seg = 32, rTop = r) { const g = new THREE.CylinderGeometry(rTop, r, len, seg); g.rotateZ(Math.PI / 2); return g; }
// cilindro ao longo de X começando em x=0 e indo para +x
function cylX0(r, len, seg = 32) { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateZ(Math.PI / 2); g.translate(len / 2, 0, 0); return g; }
const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, r);

const Y0 = 3.5; // altura do eixo da máquina

function build() {
  scene.background = C('#0f1215');
  scene.fog = new THREE.Fog('#0f1215', 30, 60);

  // luzes
  scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x15191c, 0.55));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(6, 15, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -6, near: 1, far: 40 });
  sun.shadow.bias = -0.0005; scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9fc4ff, 0.35); fill.position.set(-10, 6, -8); scene.add(fill);

  // piso
  const floor = mesh(new THREE.PlaneGeometry(90, 90), std('#1b2024', 0.92, 0), 0, 0, 0, scene, false);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const grid = new THREE.GridHelper(40, 40, 0x2a3137, 0x22282d); grid.position.y = 0.002; scene.add(grid);
  const lineMat = std('#f5a524', 0.6, 0);
  [-3.4, 3.4].forEach(z => { const l = mesh(new THREE.PlaneGeometry(21, 0.12), lineMat, 0, 0.004, z, scene, false); l.rotation.x = -Math.PI / 2; });
  [-10.5, 10.5].forEach(x => { const l = mesh(new THREE.PlaneGeometry(0.12, 6.92), lineMat, x, 0.004, 0, scene, false); l.rotation.x = -Math.PI / 2; });

  // base
  const paint = std('#bcc3c8', 0.5, 0.15);
  const dark = std('#2b3136', 0.6, 0.2);
  mesh(rbox(18.8, 0.35, 3.3, 0.04), dark, 0, 0.18, 0);
  mesh(rbox(18.6, 1.1, 3.2, 0.08), paint, 0, 0.9, 0);
  mesh(new THREE.BoxGeometry(18.62, 0.06, 3.22), std('#f5a524', 0.5, 0.1), 0, 1.2, 0, scene, false);
  // calha de peças
  mesh(new THREE.BoxGeometry(2.0, 0.05, 2.2), std('#07090a', 0.9, 0), -1.7, 1.46, 0, scene, false);
  mesh(new THREE.BoxGeometry(2.2, 0.06, 2.4), dark, -1.7, 1.44, 0, scene, false);
  // caixa de peças boas na frente
  R.bin = new THREE.Group(); R.bin.position.set(-1.7, 0, 2.75); scene.add(R.bin);
  mesh(rbox(1.9, 0.9, 0.9, 0.05), std('#2f6fd1', 0.6, 0.05), 0, 0.45, 0, R.bin);
  mesh(new THREE.BoxGeometry(1.7, 0.02, 0.7), std('#0b1726', 0.8, 0), 0, 0.91, 0, R.bin, false);
  R.binFill = mesh(new THREE.BoxGeometry(1.66, 1, 0.66), std('#e9e4d4', 0.6, 0), 0, 0.1, 0, R.bin, false);
  R.binFill.scale.y = 0.001;

  // ---- unidade de fechamento ----
  const plate = std('#56616a', 0.45, 0.55);
  const chrome = std('#dfe4e8', 0.18, 1.0);
  mesh(rbox(0.8, 4.2, 4.0), plate, -8.2, Y0 + 0.2, 0);
  [[1.95, 1.55], [1.95, -1.55], [5.05, 1.55], [5.05, -1.55]].forEach(([y, z]) => mesh(cylX(0.16, 9.5, 20), chrome, -3.85, y, z));
  mesh(cylX(0.85, 1.5), std('#3f474e', 0.4, 0.6), -7.05, Y0, 0);
  R.rod = mesh(cylX0(0.38, 1, 24), chrome, -6.3, Y0, 0);
  // placa móvel + molde móvel
  R.mov = new THREE.Group(); scene.add(R.mov);
  mesh(rbox(0.7, 3.8, 3.8), plate, 0, Y0 + 0.1, 0, R.mov);
  R.moldMovMat = cutStd('#8e99a2', 0.32, 0.75);
  R.moldMov = mesh(new THREE.BoxGeometry(1.2, 2.6, 2.6), R.moldMovMat, 0.95, Y0, 0, R.mov);
  R.moldMovFace = mesh(new THREE.BoxGeometry(0.05, 2.6, 2.6), std('#6b757d', 0.4, 0.7), 1.53, Y0, 0, R.mov, false);
  R.coreMat = cutStd('#a7b1b9', 0.25, 0.85);
  R.coreG = new THREE.Group(); R.mov.add(R.coreG);
  // mangueiras de refrigeração
  const hoseB = std('#2c7be5', 0.5, 0.1), hoseR = std('#e5484d', 0.5, 0.1);
  [[0.7, hoseB], [1.2, hoseR]].forEach(([x, m]) => mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 12), m, x, Y0 + 1.65, 0.7, R.mov));
  // placa fixa + molde fixo
  R.platFixMat = cutStd('#56616a', 0.45, 0.55);
  mesh(new THREE.BoxGeometry(0.8, 4.2, 4.0), R.platFixMat, 0.4, Y0 + 0.2, 0);
  R.moldFix = mesh(new THREE.BoxGeometry(1.2, 2.6, 2.6), cutStd('#8e99a2', 0.32, 0.75), -0.6, Y0, 0);
  [[-0.9, hoseB], [-0.35, hoseR]].forEach(([x, m]) => mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 12), m, x, Y0 + 1.65, 0.7));
  mesh(cylX(0.32, 0.12, 24), chrome, 0.86, Y0, 0); // anel de centragem

  // ---- peça (montada por molde) ----
  R.partG = new THREE.Group(); scene.add(R.partG);
  R.partMat = std('#e9e4d4', 0.38, 0.0, { emissive: new THREE.Color('#ff6a00'), emissiveIntensity: 0 });
  R.burnMat = std('#1a120c', 0.9, 0);

  // ---- unidade de injeção ----
  R.inj = new THREE.Group(); scene.add(R.inj);
  const steel = cutStd('#8a949b', 0.3, 0.85);
  mesh(cylX(0.38, 0.6, 28, 0.12), steel, 1.1, Y0, 0, R.inj); // bico
  mesh(cylX(0.55, 6.2, 36), steel, 4.5, Y0, 0, R.inj);       // canhão
  R.bands = {};
  [['z4', 1.85, 0.7], ['z3', 3.25, 1.1], ['z2', 4.65, 1.1], ['z1', 6.05, 1.1]].forEach(([k, x, l]) => {
    const m = cutStd('#6f777e', 0.5, 0.6, { emissive: new THREE.Color('#ff3b00'), emissiveIntensity: 0 });
    const b = mesh(cylX(0.68, l, 36), m, x, Y0, 0, R.inj);
    R.bands[k] = { mesh: b, mat: m, x };
  });
  // rosca
  R.screw = new THREE.Group(); R.screw.position.set(1.45, Y0, 0); R.inj.add(R.screw);
  const scrMat = std('#c9d0d5', 0.22, 1.0);
  mesh(cylX0(0.3, 5.8, 24), scrMat, 0, 0, 0, R.screw);
  mesh(new THREE.ConeGeometry(0.3, 0.3, 24).rotateZ(Math.PI / 2), scrMat, -0.14, 0, 0, R.screw);
  const pts = []; const turns = 10, L = 5.0;
  for (let i = 0; i <= turns * 40; i++) { const t = i / (turns * 40), a = t * turns * Math.PI * 2; pts.push(new THREE.Vector3(0.3 + t * L, Math.cos(a) * 0.4, Math.sin(a) * 0.4)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 500, 0.06, 6, false), scrMat, 0, 0, 0, R.screw);
  // massa fundida à frente da rosca
  R.meltMat = std('#ff8a2a', 0.4, 0, { emissive: new THREE.Color('#ff5a00'), emissiveIntensity: 0.9 });
  R.melt = mesh(cylX0(0.47, 1, 28), R.meltMat, 1.4, Y0, 0, R.inj, false);
  // garganta, funil e secador
  mesh(rbox(0.9, 0.6, 1.0, 0.04), paint, 7.05, Y0 + 0.75, 0, R.inj);
  R.hopperMat = cutStd('#9aa4ab', 0.35, 0.7);
  mesh(new THREE.CylinderGeometry(0.95, 0.28, 1.9, 32, 1, true), R.hopperMat, 7.05, Y0 + 2.0, 0, R.inj);
  mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.08, 32), std('#6b757d', 0.4, 0.6), 7.05, Y0 + 2.98, 0, R.inj);
  R.dryer = mesh(rbox(0.9, 0.5, 0.9, 0.06), std('#3a4249', 0.5, 0.3), 7.05, Y0 + 3.27, 0, R.inj);
  R.dryLedMat = std('#123', 0.4, 0, { emissive: new THREE.Color('#4aa8ff'), emissiveIntensity: 0 });
  mesh(new THREE.SphereGeometry(0.08, 12, 8), R.dryLedMat, 7.05, Y0 + 3.3, 0.46, R.inj, false);
  R.granMat = std('#e9e4d4', 0.85, 0);
  R.gran = mesh(new THREE.CylinderGeometry(0.9, 0.27, 1.75, 28), R.granMat, 7.05, Y0 + 1.95, 0, R.inj, false);
  R.granLv = -1;
  // cilindro de injeção / motor
  mesh(rbox(1.7, 1.6, 1.8, 0.1), paint, 8.45, Y0 - 0.05, 0, R.inj);
  mesh(cylX(0.6, 1.1, 32), std('#2b3136', 0.4, 0.5), 9.85, Y0, 0, R.inj);
  // carro da unidade (sobre a base)
  mesh(rbox(7.6, 0.4, 1.6, 0.05), dark, 5.0, 1.45, 0, R.inj);
  [2.2, 7.4].forEach(x => mesh(new THREE.BoxGeometry(0.4, Y0 - 1.6 - 0.5, 0.9), dark, x, (Y0 - 0.5 + 1.6) / 2, 0, R.inj));

  // purga
  R.purge = mesh(new THREE.SphereGeometry(0.3, 20, 14), R.meltMat, 0, Y0, 0, scene, false); R.purge.visible = false;
  R.puddle = mesh(new THREE.SphereGeometry(0.5, 20, 10), std('#e9e4d4', 0.5, 0), 0.6, 1.5, 0.9, scene, false);
  R.puddle.scale.set(1, 0.18, 1); R.puddle.visible = false; R.puddleT = 0;

  // ---- porta de segurança ----
  R.door = new THREE.Group(); scene.add(R.door);
  const glass = std('#a8d4ff', 0.05, 0.1, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const frame = std('#f5a524', 0.45, 0.2);
  R.doorGlass = mesh(new THREE.BoxGeometry(7.6, 4.5, 0.04), glass, 0, 0, 0, R.door, false);
  [[0, 2.25, 7.7, 0.12], [0, -2.25, 7.7, 0.12]].forEach(([x, y, w, h]) => mesh(new THREE.BoxGeometry(w, h, 0.1), frame, x, y, 0, R.door));
  [-3.8, 3.8].forEach(x => mesh(new THREE.BoxGeometry(0.12, 4.6, 0.1), frame, x, 0, 0, R.door));
  mesh(new THREE.BoxGeometry(0.1, 0.9, 0.14), std('#2b3136', 0.5, 0.3), 3.4, 0, 0.1, R.door); // puxador
  R.door.position.set(-3.75, 3.78, 2.2);
  R.doorPos = 1;
  const back = mesh(new THREE.BoxGeometry(7.6, 4.5, 0.04), glass, -3.75, 3.78, -2.2, scene, false);
  back.renderOrder = 1;

  // ---- torre de sinalização ----
  const tower = new THREE.Group(); tower.position.set(0.7, 5.6, -1.6); scene.add(tower);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), std('#9aa4ab', 0.3, 0.8), 0, 0.4, 0, tower);
  R.lamps = {};
  [['r', '#ef4b4b', 1.0], ['a', '#f5a524', 1.36], ['g', '#3ccf7a', 1.72]].forEach(([k, c, y]) => {
    const m = std(c, 0.3, 0, { emissive: new THREE.Color(c), emissiveIntensity: 0.05, transparent: true, opacity: 0.95 });
    R.lamps[k] = { m, base: c }; mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 20), m, 0, y, 0, tower, false);
  });
  mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 20), std('#2b3136', 0.4, 0.3), 0, 1.92, 0, tower, false);

  // ---- painel IHM ----
  const hmi = new THREE.Group(); hmi.position.set(1.6, 0, -2.6); scene.add(hmi);
  mesh(new THREE.BoxGeometry(0.18, 4.4, 0.18), dark, 0, 2.2, 0, hmi);
  const scr = mesh(rbox(1.4, 1.0, 0.16, 0.04), std('#2b3136', 0.4, 0.3), 0, 4.6, 0.05, hmi);
  scr.rotation.x = -0.25;
  R.hmiMat = std('#0b1a12', 0.3, 0, { emissive: new THREE.Color('#1e8f55'), emissiveIntensity: 0.6 });
  const s2 = mesh(new THREE.PlaneGeometry(1.2, 0.8), R.hmiMat, 0, 4.6, 0.15, hmi, false); s2.rotation.x = -0.25;
}

function makeLabel(key, cls = '') {
  const e = document.createElement('div'); e.className = 'lbl3d ' + cls; lblHost.appendChild(e); labels[key] = e; return e;
}
function placeLabel(key, x, y, z, text, show = true) {
  const e = labels[key]; if (!e) return;
  if (!show) { e.style.display = 'none'; return; }
  tmpV.set(x, y, z).project(camera);
  if (tmpV.z > 1) { e.style.display = 'none'; return; }
  const w = host.clientWidth, h = host.clientHeight;
  e.style.display = 'block';
  e.style.transform = `translate(-50%,-100%) translate(${(tmpV.x * 0.5 + 0.5) * w}px,${(-tmpV.y * 0.5 + 0.5) * h}px)`;
  if (e._t !== text) { e.textContent = text; e._t = text; }
}

// ======== peças por molde ========
// Cada construtor devolve { fill:[{o,mode}], partX, flash:[h,w], burn:[[x,y,z]], cores:[mesh...], ms }
function lathe(prof, seg = 40) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateZ(Math.PI / 2); return g; }
function runnerY(len, x, y = 0, z = 0, par) { return mesh(new THREE.CylinderGeometry(0.055, 0.055, len, 10), R.partMat, x, y, z, par); }
function runnerZ(len, x, y = 0, z = 0, par) { const g = new THREE.CylinderGeometry(0.055, 0.055, len, 10); g.rotateX(Math.PI / 2); return mesh(g, R.partMat, x, y, z, par); }
function gearShape(ro, ri, n, hole) {
  const sh = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, st = Math.PI * 2 / n;
    const pts = [[ri, a0], [ro, a0 + st * 0.18], [ro, a0 + st * 0.5], [ri, a0 + st * 0.68]];
    pts.forEach(([r, a], j) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; (i === 0 && j === 0) ? sh.moveTo(x, y) : sh.lineTo(x, y); });
  }
  sh.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); sh.holes.push(h);
  return sh;
}
const BUILD = {
  copo(g) {
    const cup = mesh(lathe([[0, 0], [0.7, 0], [0.72, 0.05], [0.72, 1.3], [0.62, 1.3], [0.6, 1.25], [0.6, 0.1], [0, 0.1]]), R.partMat, 0, 0, 0, g);
    const core = new THREE.Mesh(cylX(0.58, 0.9, 28), R.coreMat); core.position.set(1.55, Y0, 0); core.castShadow = true;
    const burn = mesh(new THREE.TorusGeometry(0.67, 0.045, 8, 40).rotateY(Math.PI / 2), R.burnMat, -1.29, 0, 0, g, false);
    return { fill: [{ o: cup, mode: 'x' }], partX: -0.5, flash: [1.96, 1.96], burnMeshes: [burn], cores: [core], ms: 2.6 };
  },
  tampa(g) {
    const fill = [], cores = [], burns = [];
    const capG = lathe([[0, 0], [0.4, 0], [0.42, 0.03], [0.42, 0.35], [0.36, 0.35], [0.34, 0.31], [0.34, 0.06], [0, 0.06]], 32);
    const knG = new THREE.BoxGeometry(0.28, 0.035, 0.035);
    [[0.62, 0.62], [0.62, -0.62], [-0.62, 0.62], [-0.62, -0.62]].forEach(([y, z]) => {
      const cap = mesh(capG, R.partMat, 0, y, z, g);
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const k = mesh(knG, R.partMat, -0.18, Math.cos(a) * 0.425, Math.sin(a) * 0.425, cap, false); }
      fill.push({ o: cap, mode: 'x' });
      const c = new THREE.Mesh(cylX(0.32, 0.4, 24), R.coreMat); c.position.set(1.62, Y0 + y, z); cores.push(c);
      burns.push(mesh(new THREE.TorusGeometry(0.39, 0.03, 6, 28).rotateY(Math.PI / 2), R.burnMat, -0.34, y, z, g, false));
    });
    runnerY(1.24, -0.03, 0, 0, g); runnerZ(1.24, -0.03, 0, 0, g);
    return { flat: true, fill, partX: -0.85, flash: [2.3, 2.3], burnMeshes: burns, cores, ms: 2.45 };
  },
  caixa(g) {
    const box = new THREE.Group(); g.add(box);
    const D = 0.95, H = 2.0, W = 1.5, t = 0.07;
    mesh(new THREE.BoxGeometry(t, H, W), R.partMat, -t / 2, 0, 0, box);
    [[H / 2 - t / 2, 0, D, t, W], [-H / 2 + t / 2, 0, D, t, W], [0, W / 2 - t / 2, D, H, t], [0, -W / 2 + t / 2, D, H, t]].forEach(([y, z, dx, dy, dz]) => mesh(new THREE.BoxGeometry(dx, dy, dz), R.partMat, -D / 2, y, z, box));
    // aba na boca
    [[H / 2 + 0.04, 0, 0.05, 0.1, W + 0.2], [-H / 2 - 0.04, 0, 0.05, 0.1, W + 0.2], [0, W / 2 + 0.04, 0.05, H + 0.2, 0.1], [0, -W / 2 - 0.04, 0.05, H + 0.2, 0.1]].forEach(([y, z, dx, dy, dz]) => mesh(new THREE.BoxGeometry(dx, dy, dz), R.partMat, -D + 0.02, y, z, box));
    // nervuras no fundo
    [-0.4, 0.4].forEach(z => mesh(new THREE.BoxGeometry(0.06, H - 0.2, 0.05), R.partMat, -t - 0.03, 0, z, box, false));
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.85, H - 2 * t - 0.02, W - 2 * t - 0.02), R.coreMat); core.position.set(1.95, Y0, 0); core.castShadow = true;
    const burns = [[H / 2, W / 2], [-H / 2, -W / 2], [H / 2, -W / 2]].map(([y, z]) => mesh(new THREE.SphereGeometry(0.07, 10, 8), R.burnMat, -D + 0.04, y * 0.96, z * 0.96, g, false));
    return { fill: [{ o: box, mode: 'x' }], partX: -0.35, flash: [2.45, 1.95], burnMeshes: burns, cores: [core], ms: 2.75 };
  },
  engrenagem(g) {
    const geo = new THREE.ExtrudeGeometry(gearShape(0.56, 0.46, 18, 0.12), { depth: 0.38, bevelEnabled: false, curveSegments: 16 });
    geo.rotateY(-Math.PI / 2);
    const fill = [], burns = [];
    [0.72, -0.72].forEach(y => {
      const gr = mesh(geo, R.partMat, 0, y, 0, g);
      mesh(cylX(0.18, 0.5, 20), R.partMat, -0.19, 0, 0, gr, false); // cubo
      fill.push({ o: gr, mode: 'yz' });
      burns.push(mesh(new THREE.SphereGeometry(0.05, 8, 6), R.burnMat, -0.38, y + 0.5, 0.15, g, false));
    });
    runnerY(1.0, -0.2, 0, 0, g);
    return { flat: true, fill, partX: -0.82, flash: [2.1, 1.4], burnMeshes: burns, cores: [], ms: 2.4 };
  },
  cabide(g) {
    const sh = new THREE.Shape();
    sh.moveTo(-1.2, -0.55); sh.lineTo(1.2, -0.55); sh.lineTo(1.2, -0.42); sh.lineTo(0.08, 0.38); sh.lineTo(-0.08, 0.38); sh.lineTo(-1.2, -0.42); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-0.92, -0.45); hole.lineTo(0, 0.2); hole.lineTo(0.92, -0.45); hole.closePath(); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); geo.rotateY(-Math.PI / 2);
    const body = new THREE.Group(); g.add(body);
    mesh(geo, R.partMat, 0, 0, 0, body);
    const pts = [];
    pts.push(new THREE.Vector3(-0.06, 0.36, 0), new THREE.Vector3(-0.06, 0.62, 0));
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI * 1.25; pts.push(new THREE.Vector3(-0.06, 0.82 + Math.sin(a) * 0.2, Math.cos(a) * 0.2 - 0.0)); }
    const hook = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 8), R.partMat, 0, 0, 0, g);
    const burns = [1.15, -1.15].map(z => mesh(new THREE.SphereGeometry(0.06, 8, 6), R.burnMat, -0.06, -0.5, z, g, false));
    return { flat: true, fill: [{ o: body, mode: 'z' }, { o: hook, mode: 'yz' }], partX: -1.06, flash: [1.6, 2.55], burnMeshes: burns, cores: [], ms: 2.7, yOff: -0.15 };
  }
};
let moldInfo = null;
M3D.setMold = (k) => {
  if (!M3D.ok || !BUILD[k]) return;
  // limpa peça e núcleos
  while (R.partG.children.length) R.partG.remove(R.partG.children[0]);
  while (R.coreG.children.length) R.coreG.remove(R.coreG.children[0]);
  const inner = new THREE.Group(); R.partG.add(inner);
  const info = BUILD[k](inner);
  inner.position.y = info.yOff || 0;
  // canal de injeção (bucha) até o bico
  info.sprue = mesh(cylX0(0.09, 0.82 - info.partX, 12), R.partMat, 0, 0, 0, R.partG);
  info.flashM = mesh(new THREE.BoxGeometry(0.025, info.flash[0], info.flash[1]), R.partMat, -1.2 - info.partX, info.yOff || 0, 0, R.partG, false);
  info.cores.forEach(c => { c.position.x -= 0; R.coreG.add(c); });
  const f = info.ms / 2.6;
  [R.moldMov, R.moldMovFace, R.moldFix].forEach(m => m.scale.set(1, f, f));
  moldInfo = info;
};
function applyFill(fill) {
  if (!moldInfo) return;
  moldInfo.fill.forEach(({ o, mode }) => {
    if (mode === 'x') o.scale.set(fill, 1, 1);
    else if (mode === 'z') o.scale.set(1, 1, fill);
    else { const k = 0.35 + 0.65 * fill; o.scale.set(1, k, k); }
  });
}

const VIEWS = {
  geral: { p: [-3.0, 7.6, 17.0], t: [0.4, 2.3, 0], ref: 1.9 },
  molde: { p: [-4.2, 6.4, 7.8], t: [-1.5, 3.3, 0], ref: 1.2 },
  injecao: { p: [3.8, 5.8, 9.0], t: [4.4, 3.5, 0], ref: 1.4 }
};
function viewPos(v) {
  const t = new THREE.Vector3(...v.t), p = new THREE.Vector3(...v.p);
  const asp = camera ? camera.aspect : 1.6;
  const f = asp < v.ref ? Math.pow(v.ref / asp, 0.85) : 1;
  return { p: t.clone().add(p.sub(t).multiplyScalar(f)), t };
}
let curView = 'geral';
M3D.setView = (k) => { const v = VIEWS[k]; if (v) { curView = k; camGoal = viewPos(v); } };
M3D.setCut = (on) => { cut = on; cutMats.forEach(m => { m.clippingPlanes = on ? clipPlanes : []; m.needsUpdate = true; }); };
M3D.getCut = () => cut;

M3D.init = (el) => {
  host = el;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;
  el.appendChild(renderer.domElement);
  lblHost = document.createElement('div'); lblHost.className = 'lbl3d-host'; el.appendChild(lblHost);
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  camera.position.set(...VIEWS.geral.p);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...VIEWS.geral.t);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 4; controls.maxDistance = 32; controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('start', () => { camGoal = null; });
  build();
  ['z1', 'z2', 'z3', 'z4'].forEach(k => makeLabel(k));
  makeLabel('press', 'press');
  makeLabel('door', 'door');
  // toque na porta
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.intersectObject(R.door, true).length && M3D.onDoor) M3D.onDoor();
  });
  const rs = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(rs).observe(el); rs();
  const g0 = viewPos(VIEWS.geral); camera.position.copy(g0.p); controls.target.copy(g0.t);
  M3D.ok = true; M3D._R = R; M3D._THREE = THREE; return true;
};

const cA = new THREE.Color(), cB = new THREE.Color('#ff7a1a');
function heatRatio(t) { return Math.max(0, Math.min(1, (t - 40) / 260)); }

M3D.frame = (S, MAT, PH, dt) => {
  if (!M3D.ok) return;
  const m = MAT[S.mat];
  // câmera
  if (camGoal) {
    const k = 1 - Math.exp(-dt * 4);
    camera.position.lerp(camGoal.p, k); controls.target.lerp(camGoal.t, k);
    if (camera.position.distanceTo(camGoal.p) < 0.02) camGoal = null;
  }
  controls.update();

  // fechamento
  const px = -2.75 - 2.6 * (1 - S.platen);
  R.mov.position.x = px;
  R.rod.scale.x = Math.max(0.01, px - 0.35 + 6.3);
  // unidade injetora
  const ux = 0.9 * (1 - S.unit);
  R.inj.position.x = ux;
  // rosca e massa
  const tip = 1.45 + S.screw * 0.035;
  R.screw.position.x = tip;
  const dosing = (S.cyc && PH[S.cyc.i].k === 'resfriamento' && S.screw < S.set.dose - 0.3) || (S.anim && S.anim.type === 'dosar');
  if (dosing) R.screw.rotation.x -= dt * 9;
  const ml = tip - 1.42 - 0.12;
  R.melt.visible = ml > 0.03; R.melt.scale.x = Math.max(0.01, ml);
  // resistências
  ['z1', 'z2', 'z3', 'z4'].forEach(k => {
    const b = R.bands[k], hr = heatRatio(S.act[k]);
    b.mat.emissiveIntensity = hr * hr * 1.4;
    b.mat.color.setRGB(0.43 + 0.25 * hr, 0.46 - 0.12 * hr, 0.49 - 0.25 * hr);
  });
  // peça
  const c = S.cyc;
  let showPart = false;
  if (c) { const k = PH[c.i].k; showPart = k !== 'fechar' && k !== 'avanco' && (k !== 'injecao' || S.fill > 0.005); }
  R.partG.visible = showPart && !!moldInfo;
  if (showPart && moldInfo) {
    const Rr = c.R, k = PH[c.i].k;
    const fill = Math.max(0.02, Math.min(1, S.fill > 0 ? S.fill : Rr.fill));
    applyFill(fill);
    cA.set(m.col);
    if (Rr.defects.includes('degradacao')) cA.lerp(new THREE.Color('#9a6a1e'), 0.55);
    if (Rr.defects.includes('umidade')) cA.lerp(new THREE.Color('#ffffff'), 0.25);
    R.partMat.color.copy(cA).lerp(cB, S.partHeat * 0.6);
    R.partMat.emissiveIntensity = S.partHeat * 0.55;
    R.partMat.metalness = Rr.defects.includes('umidade') ? 0.35 : 0;
    moldInfo.flashM.visible = Rr.defects.includes('rebarba') && fill > 0.98 && k !== 'injecao';
    const burn = Rr.defects.includes('queima') && fill > 0.95;
    moldInfo.burnMeshes.forEach(b => b.visible = burn);
    let x = moldInfo.partX - 2.6 * (1 - S.platen), y = Y0, rz = 0, rx = 0, ry = 0;
    if (S.eject >= 0) {
      x += 0.55 * Math.min(1, S.eject * 3);
      const f = Math.max(0, (S.eject - 0.3) / 0.7);
      y = Y0 - f * f * 2.3;
      if (moldInfo.flat) { ry = -Math.min(1, S.eject * 2.2) * 1.15; rx = f * 0.5; rz = f * 0.35; } else { rz = f * 1.4; rx = f * 0.8; }
    }
    R.partG.position.set(x, y, 0); R.partG.rotation.set(rx, ry, rz);
    const warp = Rr.defects.includes('empenamento') && S.eject >= 0 ? 1 - 0.18 * Math.min(1, S.eject * 2) : 1;
    R.partG.children[0].scale.set(1, warp, 1);
  }
  // caixa de peças boas
  R.binFill.material.color.set(m.col);
  const lvl = Math.min(1, (S.stats.good % 200) / 200);
  R.binFill.scale.y = Math.max(0.001, lvl * 0.75); R.binFill.position.y = 0.1 + lvl * 0.75 / 2;
  // funil
  R.granMat.color.set(m.col);
  const hl = Math.round(Math.max(0, Math.min(1, S.hopper / 100)) * 50) / 50;
  if (hl !== R.granLv) {
    R.granLv = hl; R.gran.geometry.dispose();
    const h = Math.max(0.01, 1.75 * hl), rt = 0.27 + (0.9 - 0.27) * hl;
    R.gran.geometry = new THREE.CylinderGeometry(rt, 0.27, h, 28);
    R.gran.position.y = Y0 + 1.95 - 1.75 / 2 + h / 2 + 0.05; R.gran.visible = hl > 0;
  }
  R.dryLedMat.emissiveIntensity = S.dryer ? 1.6 + Math.sin(performance.now() / 200) * 0.6 : (m.dry && S.dryProg >= 100 ? 0.6 : 0);
  // purga
  if (S.purge > 0) {
    R.purge.visible = true;
    const p = S.purge; R.purge.position.set(0.8 + ux - 0.1, Y0 - p * 1.85, 0);
    R.purge.scale.setScalar(0.4 + p * 0.9);
    R.puddleT = 6;
  } else R.purge.visible = false;
  R.puddleT = Math.max(0, R.puddleT - dt); R.puddle.visible = R.puddleT > 0 && S.purge === 0;
  if (R.puddle.visible) { R.puddle.position.set(0.7 + ux, 1.52, 0); R.puddle.material.color.set(m.col); }
  // porta
  const dTarget = S.door ? 1 : 0;
  R.doorPos += (dTarget - R.doorPos) * (1 - Math.exp(-dt * 6));
  R.door.position.x = -3.75 - 6.6 * (1 - R.doorPos);
  // torre de sinalização
  let st = 'off';
  if (S.estop) st = 'r';
  else if (S.cyc && S.door) st = 'g';
  else if (!S.door || S.anim || (S.heat && !S._ready)) st = 'a';
  else if (S._ready) st = 'g';
  const blink = Math.sin(performance.now() / 160) > 0;
  ['r', 'a', 'g'].forEach(k => { const on = st === k && !(k === 'r' && !blink) && !(k === 'g' && !S.cyc && blink && false); R.lamps[k].m.emissiveIntensity = on ? 2.2 : 0.04; });
  R.hmiMat.emissive.set(S.estop ? '#c0282c' : S.cyc ? '#1e8f55' : '#1f5f8f');
  // rótulos
  const showT = true;
  ['z1', 'z2', 'z3', 'z4'].forEach(k => placeLabel(k, R.bands[k].x + ux, Y0 + 0.95, 0, Math.round(S.act[k]) + '°', showT));
  placeLabel('press', 0.9 + ux, Y0 - 1.0, 1.0, Math.round(S.pressNow || 0) + ' bar', !!S.cyc);
  placeLabel('door', -3.75 - 6.6 * (1 - R.doorPos), Y0 + 2.6, 2.2, S.door ? 'Porta' : 'PORTA ABERTA', true);
  labels.door.classList.toggle('open', !S.door);

  renderer.render(scene, camera);
};
