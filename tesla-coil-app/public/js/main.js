/**
 * main.js — Entry point: Three.js scene + WebSocket integration
 * Requires: Three.js (r128+), OrbitControls, EffectComposer, UnrealBloomPass
 */

// ─── Scene Setup ──────────────────────────────────────────────────────────────

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020913);
scene.fog = new THREE.FogExp2(0x020913, 0.03);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(5, 3.5, 7);
camera.lookAt(0, 2.5, 0);

const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById('three-canvas'),
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.outputEncoding = THREE.sRGBEncoding;

// ─── OrbitControls ────────────────────────────────────────────────────────────
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2.5, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 3;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI * 0.85;
controls.update();

// ─── Lighting ─────────────────────────────────────────────────────────────────

// Ambient
scene.add(new THREE.AmbientLight(0x0a1a2e, 2.0));

// Main key light (blue-white)
const keyLight = new THREE.DirectionalLight(0x88aaff, 1.5);
keyLight.position.set(5, 10, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 50;
keyLight.shadow.camera.left = -8;
keyLight.shadow.camera.right = 8;
keyLight.shadow.camera.top = 12;
keyLight.shadow.camera.bottom = -2;
scene.add(keyLight);

// Fill light (purple, from below-right)
const fillLight = new THREE.PointLight(0x6633aa, 1.2, 15);
fillLight.position.set(-4, 1, -3);
scene.add(fillLight);

// Rim light (cyan, from behind)
const rimLight = new THREE.PointLight(0x00ffff, 0.6, 20);
rimLight.position.set(0, 8, -8);
scene.add(rimLight);

// ─── Post-processing: Bloom ───────────────────────────────────────────────────

let composer = null;

function setupBloom() {
  try {
    const renderPass = new THREE.RenderPass(scene, camera);
    const bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.4,    // strength
      0.5,    // radius
      0.15    // threshold
    );
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    console.log('[Bloom] Post-processing enabled');
  } catch (e) {
    console.warn('[Bloom] Not available, using standard renderer:', e.message);
    composer = null;
  }
}

// ─── Scene Objects ────────────────────────────────────────────────────────────

const teslaCoil = new TeslaCoilModel(scene);
const lightning = new LightningManager(scene);

// Dynamic point light at coil top for arc illumination
const arcLight = new THREE.PointLight(0x44aaff, 0, 8);
arcLight.position.set(0, 4.85, 0);
scene.add(arcLight);

// ─── UI & WebSocket ───────────────────────────────────────────────────────────

const ui = new TeslaUI();
const sciPanel = new SciencePanel();

// WebSocket URL — same host, root path
const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
const wsUrl = `${wsProtocol}//${location.host}`;

const wsClient = new TeslaWebSocket(wsUrl, (data) => {
  ui.handleMessage(data);
  handleGameEvent(data);
});

wsClient.onStatus((state) => {
  ui.setStatus(state);
});

// ─── Game Event Handler ───────────────────────────────────────────────────────

function handleGameEvent(data) {
  switch (data.type) {
    case 'note_on':
      lightning.triggerArc(data.pitch, data.velocity);
      // Flash arc light based on velocity
      arcLight.intensity = (data.velocity / 127) * 3.0;
      arcLight.color.setHSL(
        0.7 - (data.pitch / 127) * 0.57,
        1.0,
        0.7
      );
      break;

    case 'note_off':
      lightning.releaseArc(data.pitch);
      break;

    case 'control_change':
      // CC 1 (mod wheel) → bloom strength / arc intensity modifier
      if (data.cc === 1 && composer) {
        const bloomPass = composer.passes[1];
        if (bloomPass) {
          bloomPass.strength = 0.8 + (data.value / 127) * 1.5;
        }
      }
      break;

    case 'mode_change':
      lightning.setMode(data.mode);
      break;
  }
}

// ─── Resize Handler ───────────────────────────────────────────────────────────

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
});

// ─── Animation Loop ───────────────────────────────────────────────────────────

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  controls.update();
  teslaCoil.update(time);
  lightning.update(time);

  // Slowly dim arc light when no notes active
  if (arcLight.intensity > 0.01) {
    arcLight.intensity *= 0.95;
  } else {
    arcLight.intensity = 0;
  }

  // Subtle dynamic point light pulse (ambient atmosphere)
  fillLight.intensity = 0.8 + Math.sin(time * 0.7) * 0.2;

  if (composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// ─── Init ─────────────────────────────────────────────────────────────────────

setupBloom();
animate();

console.log('[TeslaCoil] Scene initialized');
