// Entry hall: the viewer stands inside a sphere of artworks and drags to look around.
import * as THREE from 'three';

const VERT = /* glsl */`
  uniform vec3 uCenter;
  uniform float uHover;
  varying vec2 vUv;
  varying float vEdge;
  void main(){
    vUv = uv;
    vec3 p = uCenter + (position - uCenter) * (1. + uHover * .045);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vEdge = abs(mv.x) / max(-mv.z, 0.001);
    gl_Position = projectionMatrix * mv;
  }`;

const FRAG = /* glsl */`
  uniform sampler2D map;
  uniform vec2 uTile;
  uniform float uImg, uRadius, uHover, uVel, uReveal, uEdgeBlur;
  varying vec2 vUv;
  varying float vEdge;
  float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
  void main(){
    vec2 p = (vUv - .5) * uTile;
    float d = sdRound(p, uTile * .5, uRadius);
    float aa = fwidth(d);
    float m = 1. - smoothstep(-aa, aa, d);
    float ta = uTile.x / uTile.y;
    vec2 s = ta > uImg ? vec2(1., uImg / ta) : vec2(ta / uImg, 1.);
    vec2 uv = (vUv - .5) * s / (1. + uHover * .07) + .5;
    float b = smoothstep(.55, 1.45, vEdge) * uEdgeBlur + min(abs(uVel), 1.) * .05;
    vec4 c = vec4(0.);
    for (int i = -5; i <= 5; i++) { float f = float(i) / 5.; c += texture2D(map, uv + vec2(f * b, 0.)); }
    c /= 11.;
    gl_FragColor = vec4(c.rgb, m * uReveal);
    #include <colorspace_fragment>
  }`;

export function initHero({ canvas, section, works, onProgress, onReady, onOpen, tag }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 100);
  camera.rotation.order = 'YXZ';

  const R = 10, COLS = 19, ROWS = 5;
  const arcW = (Math.PI * 2 * R) / COLS;
  const tileW = arcW * 0.9, tileH = tileW * 1.24;
  const rowStep = (tileH + arcW * 0.1) / R;

  const loader = new THREE.TextureLoader();
  const textures = new Map();
  let loaded = 0;
  const uniq = works.slice();
  uniq.forEach(w => {
    const t = loader.load(w.thumb, () => { loaded++; onProgress?.(loaded / uniq.length); if (loaded === uniq.length) start(); },
      undefined, () => { loaded++; if (loaded === uniq.length) start(); });
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(w.id, t);
  });

  const meshes = [];
  for (let r = 0; r < ROWS; r++) {
    const phi = (r - (ROWS - 1) / 2) * rowStep;
    const offset = (r % 2) * 0.5;
    for (let c = 0; c < COLS; c++) {
      const theta = ((c + offset) / COLS) * Math.PI * 2;
      const geo = new THREE.PlaneGeometry(1, 1, 18, 18);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i), v = pos.getY(i);
        const th = theta + (u * tileW) / R;
        const ph = phi + (v * tileH) / R;
        pos.setXYZ(i, R * Math.cos(ph) * Math.sin(th), R * Math.sin(ph), -R * Math.cos(ph) * Math.cos(th));
      }
      const w = works[(r * COLS + c * 3 + r * 5) % works.length];
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide,
        uniforms: {
          map: { value: textures.get(w.id) }, uTile: { value: new THREE.Vector2(tileW, tileH) },
          uImg: { value: w.ratio }, uRadius: { value: 0.12 }, uHover: { value: 0 }, uVel: { value: 0 },
          uReveal: { value: 0 }, uEdgeBlur: { value: 0.035 },
          uCenter: { value: new THREE.Vector3(R * Math.cos(phi) * Math.sin(theta), R * Math.sin(phi), -R * Math.cos(phi) * Math.cos(theta)) },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = { work: w, hover: 0, delay: Math.abs(c - COLS / 2) * 0.03 + Math.abs(r - 1.5) * 0.08 };
      scene.add(mesh);
      meshes.push(mesh);
    }
  }

  // ---- interaction
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, vel = 0, dragging = false, moved = 0;
  let lx = 0, ly = 0, idle = 0, started = false, visible = true;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(-9, -9);
  let hovered = null;

  section.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true; moved = 0; lx = e.clientX; ly = e.clientY;
    section.classList.add('is-drag');
  });
  addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    if (tag) { tag.style.left = e.clientX + 'px'; tag.style.top = e.clientY + 'px'; }
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    tYaw += dx * 0.0038; tPitch = Math.max(-0.32, Math.min(0.32, tPitch + dy * 0.0024));
    vel = dx * 0.0038; idle = 0;
  });
  addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false; section.classList.remove('is-drag');
    if (moved < 6 && hovered) onOpen?.(hovered.userData.work);
  });
  const off = () => { ndc.set(-9, -9); hovered = null; tag?.classList.remove('is-on'); section.style.cursor = ''; };
  section.addEventListener('pointerleave', off);
  addEventListener('scroll', () => { if (scrollY > 40) off(); }, { passive: true });

  function resize() {
    const w = section.clientWidth, h = section.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 86 : 70;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) off(); }).observe(section);

  let t0 = 0;
  function start() {
    if (started) return; started = true; t0 = performance.now();
    onReady?.();
  }

  let scrollP = 0;
  function setScroll(p) { scrollP = p; }

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible || !started) return;
    const t = (performance.now() - t0) / 1000;

    if (!dragging) { idle += dt; tYaw += vel; vel *= 0.94; if (idle > 1.2) tYaw += dt * 0.035; }
    const intro = Math.min(1, t / 2.4);
    const ease = 1 - Math.pow(1 - intro, 4);
    yaw += (tYaw - yaw) * 0.08; pitch += (tPitch - pitch) * 0.08;
    camera.rotation.y = -yaw - (1 - ease) * 1.6;
    camera.rotation.x = -pitch + scrollP * 0.35;
    const baseFov = camera.aspect < 0.8 ? 86 : 70;
    camera.fov = baseFov + (1 - ease) * 30 + scrollP * 18;
    camera.updateProjectionMatrix();

    ray.setFromCamera(ndc, camera);
    const hit = dragging ? null : ray.intersectObjects(meshes)[0];
    hovered = hit ? hit.object : null;
    section.style.cursor = hovered ? 'pointer' : '';
    tag?.classList.toggle('is-on', !!hovered);

    const v = yaw - (camera.userData.prevYaw ?? yaw);
    camera.userData.prevYaw = yaw;
    for (const m of meshes) {
      const u = m.material.uniforms;
      m.userData.hover += ((m === hovered ? 1 : 0) - m.userData.hover) * 0.12;
      u.uHover.value = m.userData.hover;
      u.uVel.value = v * 14;
      u.uReveal.value = Math.max(0, Math.min(1, (t - 0.2 - m.userData.delay) / 0.9));
    }
    renderer.render(scene, camera);
  }
  tick();

  return { setScroll };
}
