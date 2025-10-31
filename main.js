import * as THREE from "three";

import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"; 
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

let camera, scene, renderer;

init();

function init() {
  const container = document.createElement("div");
  container.className = "viewer3d";

  document.body.appendChild(container);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  container.appendChild(renderer.domElement);

  // Clipping value-------------
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.005, 10);
  camera.position.set(-0.2, 0.1, 0.3);

  const environment = new RoomEnvironment();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcccccc);
  scene.environment = pmremGenerator.fromScene(environment).texture;
  environment.dispose();

  // Grid-------------
  const grid = new THREE.GridHelper(5, 20, 0xffffff, 0xffffff);
  grid.material.opacity = 0.5;
  grid.material.depthWrite = false;
  grid.material.transparent = true;
  scene.add(grid);

  //Camera-------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.addEventListener("change", render); // use if there is no animation loop
  controls.minDistance = 0.2;
  controls.maxDistance = 2;
  controls.target.set(0, 0, 0);
  // controls.enableDamping = true;
  // controls.dampingFactor = .2;
  controls.update();

  //Light-------------
  const color = 0xffffff;
  const intensity = 1;
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.set(0, 10, 0);
  light.target.position.set(-5, 0, 0);
  scene.add(light);
  scene.add(light.target);

  // Model GFTL-------------
  const loader = new GLTFLoader().setPath("public/models/");
  loader.load("FC.090_V4.gltf", async function (gltf) {
    const model = gltf.scene;

    //// Position model in the center of the grid
    // Compute the model's bounding box
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    // Shift the model so its center is at the world origin
    model.position.sub(center);

    // Optionally, raise it so it sits on the ground instead of being half below
    model.position.y += size.y / 2;

    //Texture-------------
    const textureLoader = new THREE.TextureLoader();
    const colorMap = textureLoader.load("public/textures/Poliigon_PlasticMoldDryBlast_7495_BaseColor.png");
    const normalMap = textureLoader.load("public/textures/Poliigon_PlasticMoldDryBlast_7495_Normal.png");
    const roughnessMap = textureLoader.load("public/textures/Poliigon_PlasticMoldDryBlast_7495_Roughness.png");

    const customMaterial = new THREE.MeshStandardMaterial({
      map: colorMap,
      normalMap: normalMap,
      roughnessMap: roughnessMap,
      metalness: 0.9,
      roughness: 1,
      envMapIntensity: 1.0,
    });

    // Apply to every mesh in the model
    model.traverse((child) => {
      if (child.isMesh) {
        child.material = customMaterial;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // wait until the model can be added to the scene without blocking due to shader compilation
    await renderer.compileAsync(model, camera, scene);
    scene.add(model);
    render();
  });

  window.addEventListener("resize", onWindowResize);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  render();
}

function render() {
  renderer.render(scene, camera);
}
