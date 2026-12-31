import {
  ACESFilmicToneMapping, DirectionalLight, HemisphereLight,
  PerspectiveCamera, Scene, WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const layer = document.querySelector('.ship');
const fallback = document.querySelector('#probe');
const scene = new Scene();
const camera = new PerspectiveCamera(29, 1, 0.1, 150);
let renderer;
let ship;
let lastDraw = -Infinity;
let lastProgress = null;

const sun = new DirectionalLight(0xffecd6, 3.45);
sun.position.set(4, 3, 3);
const rim = new DirectionalLight(0xb7d2ff, 3.2);
rim.position.set(-4, 2, -4);
const edge = new DirectionalLight(0xffce86, 2.5);
edge.position.set(-3, -4, 1);
scene.add(new HemisphereLight(0xeaf2ff, 0xa5a1a0, 0.96), sun, rim, edge);

function refreshModel() {
  lastProgress = null;
  window.dispatchEvent(new Event('ready3d'));
}

// Keep the image available if WebGL or model loading fails.
try {
  renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  layer.append(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', refreshModel);
  renderer.domElement.addEventListener('webglcontextrestored', refreshModel);

  const modelUrl = new URL('voyager.glb', document.currentScript.src);
  new GLTFLoader().load(modelUrl.href, asset => {
    ship = asset.scene;
    scene.add(ship);
    refreshModel();
  }, undefined, error => console.warn('Voyager model unavailable', error));
} catch {
  fallback.hidden = false;
}

window.showShip = function (x, y, size, yaw, pitch, roll, time, progress, stopped) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const side = Math.min(width * 0.96, height * 1.46);
  const centerX = width * x / 100;
  const centerY = height * y / 100;

  if (!ship || renderer.getContext().isContextLost()) {
    fallback.hidden = false;
    fallback.style.width = side + 'px';
    fallback.style.transform = `translate3d(${centerX - side / 2}px, ${centerY - side / 2}px, 0)
      scale(${size}) rotate(${-roll * 57 - 19}deg)`;
    return;
  }

  // Bound the drawing buffer on high-DPI displays and throttle idle drift.
  const density = Math.min(devicePixelRatio, 1.4, 1550 / width, 1200 / height);
  const pixelsWide = Math.round(width * density);
  const pixelsHigh = Math.round(height * density);
  if (renderer.domElement.width !== pixelsWide || renderer.domElement.height !== pixelsHigh) {
    renderer.setSize(pixelsWide, pixelsHigh, false);
    lastProgress = null;
  }
  if (progress === lastProgress && (stopped || time - lastDraw < 48)) return;

  camera.position.setFromSphericalCoords(28 / size, Math.PI / 2 - pitch, yaw);
  camera.lookAt(0, 0, 0);
  camera.rotateZ(roll);
  camera.setViewOffset(side, side, side / 2 - centerX, side / 2 - centerY, width, height);
  renderer.render(scene, camera);
  fallback.hidden = true;
  lastDraw = time;
  lastProgress = progress;
};
