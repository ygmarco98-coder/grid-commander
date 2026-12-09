import './styles.css';
import * as THREE from 'three';
import { GridSimulation, type GridSnapshot } from './sim/GridSimulation';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#78a6bf');
scene.fog = new THREE.FogExp2('#78a6bf', 0.012);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 500);
camera.position.set(50, 42, 58);
camera.lookAt(0, 0, 0);

scene.add(new THREE.HemisphereLight('#d8efff', '#314833', 2.2));
const sun = new THREE.DirectionalLight('#fff1c7', 3.2);
sun.position.set(-35, 55, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -80;
sun.shadow.camera.right = sun.shadow.camera.top = 80;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180),
  new THREE.MeshStandardMaterial({ color: '#6f8b56', roughness: 0.92 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function makeBuilding(x: number, z: number, color: string, width = 5, height = 7): THREE.Group {
  const group = new THREE.Group();
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, width),
    new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.15 })
  );
  building.position.y = height / 2;
  building.castShadow = true;
  building.receiveShadow = true;
  group.add(building);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.45, 0.4, width * 0.45),
    new THREE.MeshStandardMaterial({ color: '#aab7b8', metalness: 0.7 })
  );
  roof.position.y = height + 0.2;
  roof.castShadow = true;
  group.add(roof);
  group.position.set(x, 0, z);
  return group;
}

for (let i = 0; i < 32; i++) {
  const angle = i * 2.399;
  const radius = 38 + (i % 7) * 5;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  scene.add(makeBuilding(x, z, i % 3 === 0 ? '#8d9d89' : '#a19b86', 3 + i % 4, 4 + i % 6));
}

const stations: THREE.Group[] = [];
function addSubstation(name: string, x: number, z: number, color: string): THREE.Group {
  const group = new THREE.Group();
  group.userData.name = name;
  for (let i = -1; i <= 1; i++) {
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 9, 8),
      new THREE.MeshStandardMaterial({ color: '#7d8a8a', metalness: 0.85, roughness: 0.3 })
    );
    mast.position.set(i * 3.2, 4.5, 0);
    mast.castShadow = true;
    group.add(mast);
  }
  const block = new THREE.Mesh(
    new THREE.BoxGeometry(12, 4, 7),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
  );
  block.position.y = 2;
  block.castShadow = true;
  group.add(block);
  group.position.set(x, 0, z);
  scene.add(group);
  stations.push(group);
  return group;
}

addSubstation('NORTH HUB', -38, -16, '#7b9fc1');
addSubstation('CITY GRID', 38, 16, '#d6b35e');
addSubstation('RIVER PLANT', -25, 35, '#75a57d');

function lineBetween(a: THREE.Vector3, b: THREE.Vector3, sag = 2): THREE.Line {
  const curve = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -sag, 0)), b);
  const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(24));
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#26353b', transparent: true, opacity: 0.9 }));
  scene.add(line);
  return line;
}

lineBetween(new THREE.Vector3(-38, 8, -16), new THREE.Vector3(38, 8, 16));
lineBetween(new THREE.Vector3(-38, 8, -16), new THREE.Vector3(-25, 8, 35));
lineBetween(new THREE.Vector3(-25, 8, 35), new THREE.Vector3(38, 8, 16));

const solarField = new THREE.Group();
for (let x = 0; x < 5; x++) {
  for (let z = 0; z < 3; z++) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.15, 2),
      new THREE.MeshStandardMaterial({ color: '#183e66', metalness: 0.55, roughness: 0.25 })
    );
    panel.position.set(x * 4, 1.2, z * 2.8);
    panel.rotation.x = -0.18;
    panel.castShadow = true;
    solarField.add(panel);
  }
}
solarField.position.set(18, 0, 38);
scene.add(solarField);

const hud = document.createElement('main');
hud.innerHTML = `
  <header class="topbar">
    <div><span class="eyebrow">SYSTEM // 04</span><h1>GRID COMMAND</h1></div>
    <div class="status"><span id="weatherDot"></span><span id="weather">CLEAR</span></div>
  </header>
  <section class="telemetry">
    <div class="metric"><span>DEMAND</span><strong id="demand">780 MW</strong></div>
    <div class="metric"><span>GENERATION</span><strong id="generation">880 MW</strong></div>
    <div class="metric"><span>GRID FREQUENCY</span><strong id="frequency">50.00 Hz</strong></div>
    <div class="metric"><span>RESERVE</span><strong id="reserve">420 MW</strong></div>
  </section>
  <aside class="dispatch">
    <div class="panelTitle"><span>DISPATCH</span><span id="score">SCORE 1000</span></div>
    <div id="generators"></div>
  </aside>
  <aside class="events"><span class="eyebrow">OPERATOR FEED</span><div id="feed">System nominal</div></aside>
  <div class="controls">WASD / ARROWS · PAN &nbsp;&nbsp; MOUSE · ORBIT &nbsp;&nbsp; R · RESET</div>
`;
document.body.append(hud);

const simulation = new GridSimulation();
let snapshot: GridSnapshot;
let orbitAngle = 0;

const generatorEl = document.querySelector('#generators')!;
function renderDispatch(): void {
  generatorEl.innerHTML = simulation.generators.map((generator) => `
    <div class="generator ${generator.available ? '' : 'offline'}">
      <div><b>${generator.name}</b><span>${generator.available ? `${Math.round(generator.outputMW)} MW` : 'OFFLINE'}</span></div>
      <input aria-label="${generator.name} output" data-generator="${generator.id}" type="range" min="0" max="${generator.capacityMW}" value="${Math.round(generator.outputMW)}" ${generator.available ? '' : 'disabled'} />
    </div>`).join('');
}
renderDispatch();

generatorEl.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  const id = input.dataset.generator;
  if (id) {
    simulation.setOutput(id, Number(input.value));
    renderDispatch();
  }
});

const keys = new Set<string>();
addEventListener('keydown', (event) => keys.add(event.key.toLower);
addEventListener('keyup', (event) => keys.delete(event.key.toLower));
addEventListener('keydown', (event) => {
  if (event.key.toLower() === 'r') {
    simulation.reset();
    document.querySelector('#feed')!.textContent = 'Scenario reset';
  }
});

let previousWeather = simulation.weather;
let previousTime = performance.now();
function animate(now: number): void {
  requestAnimationFrame(animate);
  const dt = Math.min((now - previousTime) / 1000, 0.1);
  previousTime = now;
  snapshot = simulation.update(dt);

  if (snapshot.weather !== previousWeather) {
    previousWeather = snapshot.weather;
    document.querySelector('#feed')!.textContent = snapshot.weather === 'STORM'
      ? 'Severe weather: solar field automatically tripped'
      : 'Storm cleared: solar availability restored';
    renderDispatch();
  }

  document.querySelector('#demand')!.textContent = `${Math.round(snapshot.demandMW)} MW`;
  document.querySelector('#generation')!.textContent = `${Math.round(snapshot.generationMW)} MW`;
  document.querySelector('#frequency')!.textContent = `${snapshot.frequencyHz.toFixed(2)} Hz`;
  document.querySelector('#reserve')!.textContent = `${Math.round(snapshot.reserveMW)} MW`;
  document.querySelector('#score')!.textContent = `SCORE ${Math.round(snapshot.score)}`;
  document.querySelector('#weather')!.textContent = `${snapshot.weather} · ${Math.max(0, snapshot.weatherTimeLeft).toFixed(0)}s`;
  document.querySelector('#weatherDot')!.className = snapshot.weather.toLowerCase();

  solarField.visible = snapshot.weather !== 'STORM';

  const pan = new THREE.Vector3();
  if (keys.has('w') || keys.has('arrowup')) pan.z -= dt * 18;
  if (keys.has('s') || keys.has('arrowdown')) pan.z += dt * 18;
  if (keys.has('a') || keys.has('arrowleft')) pan.x -= dt * 18;
  if (keys.has('d') || keys.has('arrowright')) pan.x += dt * 18;
  camera.position.add(pan);

  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -65, 65);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, -65, 65);
  orbitAngle += 0;

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
