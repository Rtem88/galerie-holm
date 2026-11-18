// 360° artist hall: a scroll-driven walk through a gallery room.
// Scroll moves the camera between stops; drag looks around; click opens a work card.
import * as THREE from 'three';

const W = 14, D = 26, H = 5.2;            // room size, metres
const EYE = 1.62;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function floorTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#cbb397'; g.fillRect(0, 0, w, h);
    const plank = 64;
    for (let y = 0; y < h; y += plank) {
      let x = -Math.random() * 400;
      while (x < w) {
        const len = 300 + Math.random() * 420;
        const l = 56 + Math.random() * 9;
        g.fillStyle = `hsl(${30 + Math.random() * 6},${26 + Math.random() * 8}%,${l}%)`;
        g.fillRect(x, y, len, plank);
        g.globalAlpha = 0.07;
        for (let k = 0; k < 14; k++) { g.fillStyle = Math.random() > .5 ? '#6b4f33' : '#fff'; g.fillRect(x, y + Math.random() * plank, len, 1 + Math.random() * 2); }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(80,58,36,.35)'; g.fillRect(x, y, 2, plank);
        x += len;
      }
      g.fillStyle = 'rgba(80,58,36,.28)'; g.fillRect(0, y, w, 2);
    }
  });
}

function glowTex() {
  return canvasTex(256, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.08, 4, w / 2, h * 0.42, h * 0.62);
    gr.addColorStop(0, 'rgba(255,246,228,1)');
    gr.addColorStop(0.45, 'rgba(255,240,215,.42)');
    gr.addColorStop(1, 'rgba(255,240,215,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

function shadowTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.filter = 'blur(18px)';
    g.fillStyle = 'rgba(0,0,0,.9)';
    g.fillRect(40, 44, w - 80, h - 80);
  });
}

function labelTex(work, idx) {
  return canvasTex(512, 300, (g, w, h) => {
    g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#14130F';
    g.font = '600 26px "Instrument Sans", sans-serif'; g.fillText(String(idx).padStart(2, '0'), 34, 58);
    g.font = '600 44px "Inter Tight", "Instrument Sans", sans-serif'; g.fillText(work.title, 34, 128);
    g.font = '400 28px "Instrument Sans", sans-serif'; g.fillStyle = '#5b574f';
    g.fillText(`${work.artist.name}, ${work.year}`, 34, 176);
    g.fillText(`${work.tech} · ${work.size}`, 34, 214);
    g.fillStyle = '#14130F'; g.font = '600 30px "Instrument Sans", sans-serif';
    g.fillText(money(work.price), 34, 266);
  });
}

const UA = {
  introS: 'Вхід до зали', introH: '8 робіт Марти Лунд',
  introP: 'Гортайте — камера пройде вздовж стін і зупиниться біля кожної роботи. Тягніть, щоб роззирнутися.',
  topS: 'План зали', topH: 'Уся експозиція — з одного погляду',
  topP: 'Кожна робота має своє місце, світло й етикетку. Так само вона живе в каталозі й на сторінці роботи.',
  open: 'Відкрити роботу',
};
let money = n => '$' + n.toLocaleString('en-US').replace(',', ' ');

export function initRoom({ section, canvas, works, ui, onOpen, text, fmt }) {
  const T = { ...UA, ...text };
  if (fmt) money = fmt;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9e5dd');
  scene.fog = new THREE.Fog('#e9e5dd', 22, 48);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 120);

  // ---- lights
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcdbfa8, 1.6));
  const sun = new THREE.DirectionalLight(0xfff4e6, 0.9); sun.position.set(2, 8, 4); scene.add(sun);

  // ---- room shell
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f1eee7', roughness: 0.96 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.55, metalness: 0 }));
  floor.material.map.wrapS = floor.material.map.wrapT = THREE.RepeatWrapping;
  floor.material.map.repeat.set(2.2, 4);
  floor.rotation.x = -Math.PI / 2; scene.add(floor);

  const ceiling = new THREE.Group();
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: '#e4e1da' }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; ceiling.add(ceil);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(3.2, D - 3), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  sky.rotation.x = Math.PI / 2; sky.position.y = H - 0.01; ceiling.add(sky);
  const railMat = new THREE.MeshStandardMaterial({ color: '#1b1a17', roughness: 0.5 });
  [-4.2, 4.2].forEach(x => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, D - 2), railMat);
    rail.position.set(x, H - 0.25, 0); ceiling.add(rail);
  });
  scene.add(ceiling);

  const walls = [
    { w: W, p: [0, H / 2, -D / 2], r: 0 },
    { w: W, p: [0, H / 2, D / 2], r: Math.PI },
    { w: D, p: [-W / 2, H / 2, 0], r: Math.PI / 2 },
    { w: D, p: [W / 2, H / 2, 0], r: -Math.PI / 2 },
  ];
  const skirtMat = new THREE.MeshStandardMaterial({ color: '#e2ddd2', roughness: 0.9 });
  walls.forEach(({ w, p, r }) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat);
    m.position.set(...p); m.rotation.y = r; scene.add(m);
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.1), skirtMat);
    sk.position.set(p[0], 0.05, p[2]); sk.rotation.y = r;
    sk.translateZ(0.01); scene.add(sk);
  });

  // wall tops — read as an architectural plan from above
  const capMat = new THREE.MeshBasicMaterial({ color: '#14130F' });
  [[W + 0.5, 0, -D / 2 - 0.12, 0.25], [W + 0.5, 0, D / 2 + 0.12, 0.25], [0.25, -W / 2 - 0.12, 0, D], [0.25, W / 2 + 0.12, 0, D]].forEach(([sx, x, z, sz]) => {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.02, sz), capMat); cap.position.set(x, H + 0.02, z); scene.add(cap);
  });

  // bench
  const benchMat = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6 });
  const bench = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 2.4), benchMat); seat.position.y = 0.44; bench.add(seat);
  [-1, 1].forEach(s => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.06), benchMat); leg.position.set(0, 0.2, s * 1.05); bench.add(leg); });
  bench.position.set(0, 0, 1.5); scene.add(bench);

  // ---- paintings
  const glow = glowTex(), shadow = shadowTex();
  const loader = new THREE.TextureLoader();
  // where each work hangs: wall side, position along the wall, height of the canvas (m)
  const SLOTS = [
    { side: 'L', at: 6.5,  h: 1.55 },
    { side: 'L', at: 0,    h: 1.35 },
    { side: 'L', at: -6.5, h: 1.6 },
    { side: 'E', at: 0,    h: 2.3 },
    { side: 'R', at: -6.5, h: 1.45 },
    { side: 'R', at: 0,    h: 1.7 },
    { side: 'R', at: 6.5,  h: 1.4 },
    { side: 'B', at: 0,    h: 1.6 },
  ];
  const pickables = [];
  const stops = [];
  const mapDots = [];

  SLOTS.forEach((slot, i) => {
    const work = works[i]; if (!work) return;
    const hgt = slot.h, wid = hgt * work.ratio;
    const g = new THREE.Group();
    // frame
    const fr = 0.045, depth = 0.06;
    const frameMat = new THREE.MeshStandardMaterial({ color: '#161513', roughness: 0.45 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(wid + fr * 2, hgt + fr * 2, depth), frameMat);
    frame.position.z = depth / 2; g.add(frame);
    const tex = loader.load(work.img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(wid, hgt), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.93, 0.93, 0.93) }));
    pic.position.z = depth + 0.002; pic.userData = { work, i }; g.add(pic); pickables.push(pic);
    // soft shadow
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(wid * 1.35, hgt * 1.35), new THREE.MeshBasicMaterial({ map: shadow, transparent: true, opacity: 0.32, depthWrite: false }));
    sh.position.set(0.06, -0.12, 0.004); g.add(sh);
    // light pool
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(wid * 2.1, 2.4), hgt * 2.6), new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    gl.position.set(0, hgt * 0.45, 0.003); g.add(gl);
    // wall label
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ map: labelTex(work, i + 1), toneMapped: false }));
    lab.position.set(wid / 2 + 0.42, -hgt / 2 + 0.25, 0.006); g.add(lab);

    const cy = 1.62;
    let pos, look, dir;
    if (slot.side === 'L') { g.position.set(-W / 2 + 0.005, cy, slot.at); g.rotation.y = Math.PI / 2; dir = new THREE.Vector3(1, 0, 0); }
    if (slot.side === 'R') { g.position.set(W / 2 - 0.005, cy, slot.at); g.rotation.y = -Math.PI / 2; dir = new THREE.Vector3(-1, 0, 0); }
    if (slot.side === 'E') { g.position.set(slot.at, cy + 0.15, -D / 2 + 0.005); dir = new THREE.Vector3(0, 0, 1); }
    if (slot.side === 'B') { g.position.set(slot.at, cy, D / 2 - 0.005); g.rotation.y = Math.PI; dir = new THREE.Vector3(0, 0, -1); }
    scene.add(g);
    const dist = Math.max(3.3, hgt * 2.15);
    look = g.position.clone(); look.y = EYE - 0.02 + (slot.side === 'E' ? 0.15 : 0);
    pos = g.position.clone().addScaledVector(dir, dist); pos.y = EYE;
    stops.push({ pos, look, work, idx: i });
    mapDots.push({ x: g.position.x, z: g.position.z, side: slot.side, w: wid });
  });

  // ---- keyframes: entrance → 8 works around the room → overview from above
  const K = [];
  K.push({ pos: new THREE.Vector3(0, EYE, 11.6), look: new THREE.Vector3(0, 1.7, -D / 2), cap: 'intro' });
  stops.forEach(s => K.push({ pos: s.pos, look: s.look, cap: 'work', stop: s }));
  K.push({ pos: new THREE.Vector3(0.01, 21, 1.4), look: new THREE.Vector3(0, 0, 0.6), cap: 'top' });
  const posCurve = new THREE.CatmullRomCurve3(K.map(k => k.pos), false, 'centripetal', 0.4);
  const lookCurve = new THREE.CatmullRomCurve3(K.map(k => k.look), false, 'centripetal', 0.4);

  // ---- UI: ticks + map
  ui.ticks.innerHTML = K.map(() => '<i></i>').join('');
  const tickEls = [...ui.ticks.children];
  ui.mapWorks.innerHTML = mapDots.map(d => {
    const vertical = d.side === 'L' || d.side === 'R';
    const len = d.w;
    return vertical
      ? `<rect x="${d.x - 0.18}" y="${d.z - len / 2}" width=".36" height="${len}" fill="currentColor"/>`
      : `<rect x="${d.x - len / 2}" y="${d.z - 0.18}" width="${len}" height=".36" fill="currentColor"/>`;
  }).join('');

  // ---- input
  let yawOff = 0, pitchOff = 0, tYawOff = 0, tPitchOff = 0, dragging = false, moved = 0, lx = 0, ly = 0, lastDrag = 0;
  const ndc = new THREE.Vector2(-9, -9);
  const ray = new THREE.Raycaster();
  let hovered = null;
  const stick = section.querySelector('.h360-stick');
  stick.addEventListener('pointerdown', e => {
    if (e.target.closest('.h360-card')) return;
    dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; stick.classList.add('is-drag');
    ui.hint.classList.add('is-off');
  });
  addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    tYawOff += dx * 0.004; tPitchOff = Math.max(-0.5, Math.min(0.5, tPitchOff + dy * 0.003));
    lastDrag = performance.now();
  });
  addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false; stick.classList.remove('is-drag');
    if (moved < 6 && hovered) onOpen?.(hovered.userData.work);
  });

  function resize() {
    const w = stick.clientWidth, h = stick.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 74 : 58;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '100px' }).observe(section);

  const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
  let p = 0, pS = 0, lastCap = -1;
  const tmpLook = new THREE.Vector3();
  const N = K.length - 1;

  function caption(i, show) {
    if (i === lastCap && show === ui.cap.classList.contains('is-on')) return;
    lastCap = i;
    ui.cap.classList.toggle('is-on', show);
    if (!show) return;
    const k = K[i];
    if (k.cap === 'intro') ui.cap.innerHTML = `<small>${T.introS}</small><h3>${T.introH}</h3><p>${T.introP}</p>`;
    else if (k.cap === 'top') ui.cap.innerHTML = `<small>${T.topS}</small><h3>${T.topH}</h3><p>${T.topP}</p>`;
    else {
      const w = k.stop.work;
      ui.cap.innerHTML = `<small>${String(k.stop.idx + 1).padStart(2, '0')} / 08 · ${w.tech} · ${w.size}</small><h3>${w.title}</h3><p>${w.artist.name}, ${w.year}</p><div class="row"><b>${money(w.price)}</b><button class="btn" data-open="${w.id}">${T.open}</button></div>`;
    }
    ui.count.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(K.length).padStart(2, '0');
  }
  ui.cap.addEventListener('click', e => {
    const b = e.target.closest('[data-open]'); if (!b) return;
    const w = works.find(x => x.id === b.dataset.open); onOpen?.(w);
  });

  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const r = section.getBoundingClientRect();
    p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
    pS += (p - pS) * 0.12;
    if (p > 0.012) ui.hint.classList.add('is-off');

    const s = pS * N;
    const i = Math.min(N - 1, Math.floor(s));
    const lt = s - i;
    const HOLD = 0.32;
    const mt = smooth(Math.max(0, Math.min(1, (lt - HOLD) / (1 - HOLD))));
    const u = (i + mt) / N;
    camera.position.copy(posCurve.getPoint(u));
    tmpLook.copy(lookCurve.getPoint(u));
    camera.up.set(0, 1, 0);
    if (u > (N - 1) / N) camera.up.set(0, 0, -1).lerp(new THREE.Vector3(0, 1, 0), 1 - mt).normalize();
    camera.lookAt(tmpLook);

    if (!dragging && performance.now() - lastDrag > 1600) { tYawOff *= 0.94; tPitchOff *= 0.94; }
    yawOff += (tYawOff - yawOff) * 0.1; pitchOff += (tPitchOff - pitchOff) * 0.1;
    camera.rotateY(yawOff); camera.rotateX(-pitchOff);

    ceiling.visible = camera.position.y < H - 0.1;

    const near = lt < HOLD ? i : (lt > 0.985 ? i + 1 : -1);
    if (near >= 0) caption(near, true); else caption(lastCap, false);
    tickEls.forEach((el, k) => el.classList.toggle('is-on', k === Math.round(s)));

    // mini map: dot + view cone
    const cp = camera.position;
    const dirv = new THREE.Vector3(); camera.getWorldDirection(dirv);
    const ang = Math.atan2(dirv.x, dirv.z);
    ui.dot.setAttribute('cx', cp.x.toFixed(2)); ui.dot.setAttribute('cy', cp.z.toFixed(2));
    const L = 6, a1 = ang - 0.45, a2 = ang + 0.45;
    ui.cone.setAttribute('d', `M${cp.x},${cp.z} L${cp.x + Math.sin(a1) * L},${cp.z + Math.cos(a1) * L} L${cp.x + Math.sin(a2) * L},${cp.z + Math.cos(a2) * L}Z`);
    ui.cone.style.opacity = cp.y > 6 ? 0 : '';

    ray.setFromCamera(ndc, camera);
    const hit = dragging ? null : ray.intersectObjects(pickables)[0];
    hovered = hit && hit.distance < 14 ? hit.object : null;
    stick.style.cursor = hovered ? 'pointer' : '';

    renderer.render(scene, camera);
  }
  tick();
}
