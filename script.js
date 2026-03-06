// Простая 3D‑сцена города для фонового hero‑блока

let scene, camera, renderer;
let cityGroup;
let mouseX = 0;
let targetRotationX = 0;

function initScene() {
  const canvas = document.getElementById("hero-scene");
  if (!canvas || !window.THREE) return;

  scene = new THREE.Scene();
  scene.background = null;

  const fov = 40;
  const aspect = canvas.clientWidth / canvas.clientHeight || window.innerWidth / window.innerHeight;
  const near = 0.1;
  const far = 200;
  camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
  camera.position.set(-12, 16, 26);

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  resizeRendererToDisplaySize();

  // Свет
  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xfff2e3, 1.2);
  dirLight.position.set(12, 18, 8);
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0x3b82f6, 0.9);
  fillLight.position.set(-14, 10, -10);
  scene.add(fillLight);

  // Небольшой туман для глубины
  scene.fog = new THREE.FogExp2(0x050816, 0.04);

  createCity();
  addGround();
  animate();

  window.addEventListener("resize", onWindowResize);
  window.addEventListener("pointermove", onPointerMove);
}

function createCity() {
  cityGroup = new THREE.Group();

  const buildingGeometry = new THREE.BoxGeometry(1, 1, 1);

  const materials = [
    new THREE.MeshStandardMaterial({
      color: 0xf97373,
      emissive: 0xf97373,
      emissiveIntensity: 0.4,
      metalness: 0.3,
      roughness: 0.3,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      metalness: 0.25,
      roughness: 0.35,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x111827,
      emissiveIntensity: 0.7,
      metalness: 0.1,
      roughness: 0.5,
    }),
  ];

  const gridSize = 9;
  const spacing = 2.1;

  for (let x = -gridSize; x <= gridSize; x++) {
    for (let z = -gridSize; z <= gridSize; z++) {
      const distance = Math.sqrt(x * x + z * z);
      if (distance > gridSize + 0.8) continue;

      const heightBase = Math.max(0.8, 4 - distance * 0.2);
      const heightVariation = Math.random() * (6 - distance * 0.25);
      const height = THREE.MathUtils.clamp(heightBase + heightVariation, 1, 11);

      const material =
        distance < 2
          ? materials[0]
          : distance < 5
          ? materials[2]
          : materials[1];

      const building = new THREE.Mesh(buildingGeometry, material);
      building.scale.set(
        0.9 + Math.random() * 0.4,
        height,
        0.9 + Math.random() * 0.4
      );

      building.position.set(
        x * spacing + (Math.random() - 0.5) * 0.5,
        building.scale.y / 2,
        z * spacing + (Math.random() - 0.5) * 0.5
      );

      // Лёгкая динамика высоты
      building.userData = {
        baseHeight: building.scale.y,
        heightOffset: Math.random() * Math.PI * 2,
        pulseSpeed: 0.4 + Math.random() * 0.4,
      };

      cityGroup.add(building);
    }
  }

  cityGroup.rotation.y = -Math.PI / 6;
  scene.add(cityGroup);
}

function addGround() {
  const geometry = new THREE.CircleGeometry(40, 64);
  const material = new THREE.MeshStandardMaterial({
    color: 0x020617,
    metalness: 0.6,
    roughness: 0.7,
  });
  const ground = new THREE.Mesh(geometry, material);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  const ringGeometry = new THREE.RingGeometry(30, 39, 80);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x4b9dff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.12,
  });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  scene.add(ring);
}

function resizeRendererToDisplaySize() {
  if (!renderer || !camera) return;
  const canvas = renderer.domElement;
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;

  const needsResize = canvas.width !== width || canvas.height !== height;
  if (needsResize) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
}

function onWindowResize() {
  resizeRendererToDisplaySize();
}

function onPointerMove(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  mouseX = x * 2 - 1; // от -1 до 1
}

function animate() {
  requestAnimationFrame(animate);
  if (!cityGroup) {
    renderer.render(scene, camera);
    return;
  }

  const time = performance.now() * 0.001;

  // Плавное вращение городка
  cityGroup.rotation.y += 0.002;

  // Небольшой отклик на движение мыши
  targetRotationX = THREE.MathUtils.lerp(targetRotationX, mouseX * 0.25, 0.08);
  cityGroup.rotation.x = THREE.MathUtils.lerp(
    cityGroup.rotation.x,
    0.08 + targetRotationX,
    0.1
  );

  // Дыхание высоток
  cityGroup.children.forEach((building) => {
    const { baseHeight, heightOffset, pulseSpeed } = building.userData;
    const pulse = Math.sin(time * pulseSpeed + heightOffset) * 0.12;
    const targetHeight = baseHeight + pulse;
    building.scale.y = THREE.MathUtils.lerp(
      building.scale.y,
      targetHeight,
      0.25
    );
    building.position.y = building.scale.y / 2;
  });

  resizeRendererToDisplaySize();
  renderer.render(scene, camera);
}

// Инициализация после загрузки страницы
window.addEventListener("DOMContentLoaded", () => {
  initScene();

  // Анимация появления блоков при скроллинге
  const animatable = document.querySelectorAll(".animatable");
  if ("IntersectionObserver" in window && animatable.length) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.18,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    animatable.forEach((el) => observer.observe(el));
  } else {
    // Если IntersectionObserver недоступен
    animatable.forEach((el) => el.classList.add("is-visible"));
  }

  // Простейший fake-submit формы, чтобы страница не перезагружалась
  const form = document.querySelector(".form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      form.reset();
      const btn = form.querySelector("button[type='submit']");
      const originalText = btn.textContent;
      btn.textContent = "Заявка отправлена";
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 2000);
    });
  }
});

