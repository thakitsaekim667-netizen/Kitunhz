import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

// The GLB's hierarchy makes Z-up geometry Y-up. A further -90° around Y
// places Greenwich on +Z and east longitude on +X, matching the news overlay.
export async function createEarthView(stage, onUnavailable) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const element = renderer.domElement;
    element.className = 'earth-model';
    element.setAttribute('aria-hidden', 'true');
    element.hidden = true;
    stage.prepend(element);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, .1, 20);
    scene.add(new THREE.HemisphereLight(0xd9f3ff, 0x25394b, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.1);
    scene.add(sun);
    const gltf = await new GLTFLoader().loadAsync('./assets/earth.glb');
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 2 / Math.max(...bounds.getSize(new THREE.Vector3()).toArray());
    const normalized = new THREE.Group();
    normalized.scale.setScalar(scale);
    normalized.position.copy(center).multiplyScalar(-scale);
    normalized.add(model);
    const earth = new THREE.Group();
    earth.rotation.y = -Math.PI / 2;
    earth.add(normalized);
    scene.add(earth);
    model.traverse(object => {
      if (!object.isMesh) return;
      for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
        if (material.map) material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      }
    });
    let ready = true, visible = false, previousSize = '';
    element.addEventListener('webglcontextlost', event => {
      event.preventDefault(); ready = false; element.hidden = true; onUnavailable();
    });
    return {
      get ready() { return ready; },
      setVisible(value) { visible = value; element.hidden = !visible || !ready; },
      render({ longitude, tilt, width, height, radius }) {
        if (!ready || !visible || !width || !height) return;
        const size = width + ':' + height;
        if (previousSize !== size) {
          renderer.setSize(width, height, false);
          previousSize = size;
        }
        camera.left = -width / (2 * radius); camera.right = -camera.left;
        camera.top = height / (2 * radius); camera.bottom = -camera.top;
        camera.updateProjectionMatrix();
        const lon = longitude * Math.PI / 180, lat = tilt * Math.PI / 180;
        camera.position.set(4 * Math.cos(lat) * Math.sin(lon), 4 * Math.sin(lat), 4 * Math.cos(lat) * Math.cos(lon));
        camera.lookAt(0, 0, 0);
        // Light follows the view so every selected region remains readable.
        sun.position.copy(camera.position).add(new THREE.Vector3(-2, 3, 1));
        renderer.render(scene, camera);
      }
    };
  } catch (error) {
    if (renderer) { renderer.domElement.remove(); renderer.dispose(); }
    throw error;
  }
}
