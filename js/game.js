
window.SKYFORCE = window.SKYFORCE || {};

SKYFORCE.Game = class {
  constructor(container) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050817);
    this.scene.fog = new THREE.FogExp2(0x050817, 0.009);

    this.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      150
    );

    this.camera.position.set(0, 0, 18);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.8)
    );

    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    container.appendChild(this.renderer.domElement);

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerPlane = new THREE.Plane(
      new THREE.Vector3(0, 0, 1), 0
    );

    this.input = {
      left: false,
      right: false,
      up: false,
      down: false,
      space: false,
      fire: false,
      aimActive: false,
      aim: new THREE.Vector3(),
      joystickActive: false,
      joystickX: 0,
      joystickY: 0
    };

    this.running = false;
    this.destroyed = false;
    this.elapsed = 0;
    this.elapsedInWave = 0;
    this.score = 0;
    this.health = 100;
    this.wave = 1;
    this.kills = 0;
    this.damageCooldown = 0;
    this.shake = 0;
    this.boss = null;

    this.createWorld();

    this.effects = new SKYFORCE.Effects(this);
    this.weapons = new SKYFORCE.Weapons(this);
    this.player = new SKYFORCE.Player(this);
    this.enemies = new SKYFORCE.Enemies(this);

    this.bindEvents();
    this.resize();

    this.animate();
  }

  createWorld() {
    this.scene.add(new THREE.AmbientLight(0x8ba9ce, 1.3));

    const blueLight = new THREE.PointLight(0x168cff, 100, 50);
    blueLight.position.set(-7, 4, 8);
    this.scene.add(blueLight);

    const cyanLight = new THREE.PointLight(0x20eaff, 75, 40);
    cyanLight.position.set(7, -4, 6);
    this.scene.add(cyanLight);

    this.createStars();
    this.createNebulas();
    this.createPlanet();
    this.createGrid();
  }

  createStars() {
    const positions = [];
    const colors = [];

    for (let i = 0; i < 1800; i++) {
      positions.push(
        (Math.random() - 0.5) * 55,
        (Math.random() - 0.5) * 75,
        -Math.random() * 35 - 4
      );

      const brightness = 0.55 + Math.random() * 0.45;

      colors.push(
        brightness * 0.6,
        brightness * 0.8,
        brightness
      );
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );

    this.starField = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        size: 0.075,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        sizeAttenuation: true
      })
    );

    this.scene.add(this.starField);
  }

  createNebulas() {
    this.nebulas = [];

    for (let i = 0; i < 9; i++) {
      const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(3 + Math.random() * 3, 48),
        new THREE.MeshBasicMaterial({
          color: i % 2 ? 0x164f9a : 0x32246e,
          transparent: true,
          opacity: 0.12,
          depthWrite: false
        })
      );

      mesh.position.set(
        (Math.random() - 0.5) * 28,
        (Math.random() - 0.5) * 32,
        -10 - Math.random() * 8
      );

      mesh.scale.set(
        1.7 + Math.random(),
        0.6 + Math.random(),
        1
      );

      this.scene.add(mesh);
      this.nebulas.push(mesh);
    }
  }

  createPlanet() {
    this.planet = new THREE.Group();

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 48, 48),
      new THREE.MeshStandardMaterial({
        color: 0x18366e,
        roughness: 0.85,
        metalness: 0.15,
        emissive: 0x071a48,
        emissiveIntensity: 0.7
      })
    );

    this.planet.add(sphere);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(3.35, 48, 48),
      new THREE.MeshBasicMaterial({
        color: 0x258cff,
        transparent: true,
        opacity: 0.15,
        side: THREE.BackSide
      })
    );

    this.planet.add(atmosphere);

    this.planet.position.set(8.5, 6.5, -8);
    this.planet.rotation.set(0.3, 0.4, 0.2);

    this.scene.add(this.planet);
  }

  createGrid() {
    const grid = new THREE.GridHelper(
      80,
      40,
      0x153b70,
      0x0b1c39
    );

    grid.rotation.x = Math.PI / 2;
    grid.position.z = -5;
    grid.position.y = -10;
    grid.material.transparent = true;
    grid.material.opacity = 0.12;

    this.scene.add(grid);
  }

  bindEvents() {
    this.onKeyDown = (event) => {
      const code = event.code;

      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']
          .includes(code)
      ) {
        event.preventDefault();
      }

      if (code === 'KeyA' || code === 'ArrowLeft') {
        this.input.left = true;
      }

      if (code === 'KeyD' || code === 'ArrowRight') {
        this.input.right = true;
      }

      if (code === 'KeyW' || code === 'ArrowUp') {
        this.input.up = true;
      }

      if (code === 'KeyS' || code === 'ArrowDown') {
        this.input.down = true;
      }

      if (code === 'Space') {
        this.input.space = true;
      }
    };

    this.onKeyUp = (event) => {
      const code = event.code;

      if (code === 'KeyA' || code === 'ArrowLeft') {
        this.input.left = false;
      }

      if (code === 'KeyD' || code === 'ArrowRight') {
        this.input.right = false;
      }

      if (code === 'KeyW' || code === 'ArrowUp') {
        this.input.up = false;
      }

      if (code === 'KeyS' || code === 'ArrowDown') {
        this.input.down = false;
      }

      if (code === 'Space') {
        this.input.space = false;
      }
    };

    this.onBlur = () => {
      this.input.left = false;
      this.input.right = false;
      this.input.up = false;
      this.input.down = false;
      this.input.space = false;
      this.input.fire = false;
      this.input.joystickActive = false;
    };

    this.onPointerMove = (event) => {
      const rect = this.renderer.domElement.getBoundingClientRect();

      this.pointer.x =
        ((event.clientX - rect.left) / rect.width) * 2 - 1;

      this.pointer.y =
        -((event.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);

      const hit = new THREE.Vector3();

      if (this.raycaster.ray.intersectPlane(this.pointerPlane, hit)) {
        this.input.aim.copy(hit);
        this.input.aimActive = true;
      }

      const crosshair = document.getElementById('crosshair');

      if (crosshair && event.pointerType === 'mouse') {
        crosshair.style.left = `${event.clientX}px`;
        crosshair.style.top = `${event.clientY}px`;
        crosshair.style.opacity = '0.8';
      }
    };

    this.onPointerLeave = () => {
      const crosshair = document.getElementById('crosshair');
      if (crosshair) crosshair.style.opacity = '0';
    };

    this.onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      this.input.fire = true;
    };

    this.onPointerUp = () => {
      this.input.fire = false;
    };

    this.onResize = () => this.resize();

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointerup', this.onPointerUp);

    this.renderer.domElement.addEventListener(
      'pointermove', this.onPointerMove
    );

    this.renderer.domElement.addEventListener(
      'pointerdown', this.onPointerDown
    );

    this.renderer.domElement.addEventListener(
      'pointerleave', this.onPointerLeave
    );

    this.bindMobileControls();
  }

  bindMobileControls() {
    const fireButton = document.getElementById('fire-button');
    const pad = document.querySelector('.pad-ring');
    const stick = document.getElementById('pad-stick');

    fireButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.input.fire = true;
      fireButton.setPointerCapture(event.pointerId);
    });

    const releaseFire = () => {
      this.input.fire = false;
    };

    fireButton.addEventListener('pointerup', releaseFire);
    fireButton.addEventListener('pointercancel', releaseFire);
    fireButton.addEventListener('lostpointercapture', releaseFire);

    let padPointer = null;

    const movePad = (event) => {
      if (padPointer !== event.pointerId) return;

      const rect = pad.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = event.clientX - centerX;
      let dy = event.clientY - centerY;

      const max = 33;
      const length = Math.hypot(dx, dy);

      if (length > max) {
        dx = dx / length * max;
        dy = dy / length * max;
      }

      this.input.joystickX = dx / max;
      this.input.joystickY = -dy / max;
      this.input.joystickActive = true;

      stick.style.transform =
        `translate(${dx}px, ${dy}px)`;
    };

    pad.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      padPointer = event.pointerId;
      pad.setPointerCapture(event.pointerId);
      movePad(event);
    });

    pad.addEventListener('pointermove', movePad);

    const resetPad = () => {
      padPointer = null;
      this.input.joystickX = 0;
      this.input.joystickY = 0;
      this.input.joystickActive = false;
      stick.style.transform = 'translate(0, 0)';
    };

    pad.addEventListener('pointerup', resetPad);
    pad.addEventListener('pointercancel', resetPad);
    pad.addEventListener('lostpointercapture', resetPad);
  }

  resize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  start() {
    this.reset();
    this.running = true;
    this.clock.getDelta();
    SKYFORCE.UI.hideOverlays();
  }

  reset() {
    this.weapons.clear();
    this.enemies.clear();
    this.effects.clear();

    this.score = 0;
    this.health = 100;
    this.wave = 1;
    this.kills = 0;
    this.elapsed = 0;
    this.elapsedInWave = 0;
    this.damageCooldown = 0;
    this.shake = 0;

    this.input.space = false;
    this.input.fire = false;
    this.input.joystickActive = false;

    this.player.reset();
    SKYFORCE.UI.update(this);
  }

  damagePlayer(amount) {
    if (!this.running || this.damageCooldown > 0) return;

    this.health = Math.max(0, this.health - amount);
    this.damageCooldown = 0.65;
    this.shake = 0.3;

    this.effects.explosion(
      this.player.mesh.position.clone(),
      0x43eaff,
      12,
      5
    );

    SKYFORCE.UI.damage();
    SKYFORCE.UI.update(this);

    if (this.health <= 0) {
      this.endGame();
    }
  }

  collisions() {
    const playerPosition = this.player.mesh.position;

    // Player bullets against ordinary enemies.
    for (
      let i = this.weapons.playerBullets.length - 1;
      i >= 0;
      i--
    ) {
      const bullet = this.weapons.playerBullets[i];
      let hit = false;

      for (const enemy of [...this.enemies.list]) {
        if (
          bullet.mesh.position.distanceTo(enemy.mesh.position) <
          1.05 * enemy.mesh.scale.x
        ) {
          this.enemies.damage(enemy);
          hit = true;
          break;
        }
      }

      // Player bullets against the boss.
      if (
        !hit &&
        this.boss &&
        bullet.mesh.position.distanceTo(this.boss.mesh.position) < 3.1
      ) {
        this.enemies.damageBoss(1);
        hit = true;
      }

      if (hit) {
        this.weapons.removeBullet(
          this.weapons.playerBullets,
          i
        );
      }
    }

    // Enemy bullets against the player.
    for (
      let i = this.weapons.enemyBullets.length - 1;
      i >= 0;
      i--
    ) {
      const bullet = this.weapons.enemyBullets[i];

      if (bullet.mesh.position.distanceTo(playerPosition) < 0.85) {
        this.weapons.removeBullet(
          this.weapons.enemyBullets,
          i
        );

        this.damagePlayer(10);
        if (!this.running) return;
      }
    }

    // Enemy ships colliding with the player.
    for (let i = this.enemies.list.length - 1; i >= 0; i--) {
      const enemy = this.enemies.list[i];

      if (enemy.mesh.position.distanceTo(playerPosition) < 1.1) {
        this.effects.explosion(
          enemy.mesh.position.clone(),
          0xff547f,
          18,
          7
        );

        this.enemies.removeEnemy(i);
        this.damagePlayer(20);
        if (!this.running) return;
      }
    }

    if (
      this.boss &&
      this.boss.mesh.position.distanceTo(playerPosition) < 2.5
    ) {
      this.damagePlayer(20);
    }
  }

  update(delta) {
    this.elapsed += delta;
    this.elapsedInWave += delta;
    this.damageCooldown = Math.max(0, this.damageCooldown - delta);
    this.shake = Math.max(0, this.shake - delta);

    this.player.update(delta);
    this.enemies.update(delta);
    this.weapons.update(delta);
    this.collisions();
    this.effects.update(delta);

    this.planet.rotation.y += delta * 0.035;
    this.starField.rotation.z += delta * 0.002;

    for (const nebula of this.nebulas) {
      nebula.rotation.z += delta * 0.004;
    }

    if (
      this.elapsedInWave >= 22 &&
      !this.boss &&
      this.wave % 3 !== 0
    ) {
      this.wave++;
      this.elapsedInWave = 0;
      SKYFORCE.UI.update(this);
    }

    if (this.shake > 0) {
      this.camera.position.x = (Math.random() - 0.5) * this.shake;
      this.camera.position.y = (Math.random() - 0.5) * this.shake;
    } else {
      this.camera.position.x = 0;
      this.camera.position.y = 0;
    }

    SKYFORCE.UI.update(this);
  }

  endGame() {
    if (!this.running) return;

    this.running = false;
    this.player.mesh.visible = false;

    this.effects.explosion(
      this.player.mesh.position.clone(),
      0x43eaff,
      55,
      10
    );

    SKYFORCE.UI.showGameOver(this.score);
  }

  animate() {
    if (this.destroyed) return;

    requestAnimationFrame(() => this.animate());

    const delta = Math.min(this.clock.getDelta(), 0.04);

    if (this.running) {
      this.update(delta);
    } else {
      this.effects.update(delta);

      this.camera.position.x *= 0.9;
      this.camera.position.y *= 0.9;
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.destroyed = true;
    this.running = false;

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerup', this.onPointerUp);

    this.renderer.domElement.removeEventListener(
      'pointermove', this.onPointerMove
    );

    this.renderer.domElement.removeEventListener(
      'pointerdown', this.onPointerDown
    );

    this.renderer.domElement.removeEventListener(
      'pointerleave', this.onPointerLeave
    );

    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
};
