
window.SKYFORCE = window.SKYFORCE || {};

SKYFORCE.Player = class {
  constructor(game) {
    this.game = game;
    this.speed = 8;
    this.mesh = new THREE.Group();
    this.target = new THREE.Vector3(0, -5.2, 0);

    const body = new THREE.MeshStandardMaterial({
      color: 0xb9e8ff,
      metalness: 0.8,
      roughness: 0.22,
      emissive: 0x075080,
      emissiveIntensity: 0.8
    });

    const dark = new THREE.MeshStandardMaterial({
      color: 0x172b48,
      metalness: 0.8,
      roughness: 0.3
    });

    const cockpitMaterial = new THREE.MeshStandardMaterial({
      color: 0x44eaff,
      metalness: 0.8,
      roughness: 0.1,
      emissive: 0x0788ff,
      emissiveIntensity: 1.5
    });

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 1.65);
    wingShape.lineTo(0.42, 0.2);
    wingShape.lineTo(1.45, -0.75);
    wingShape.lineTo(0.95, -0.95);
    wingShape.lineTo(0, -0.48);
    wingShape.lineTo(-0.95, -0.95);
    wingShape.lineTo(-1.45, -0.75);
    wingShape.lineTo(-0.42, 0.2);
    wingShape.closePath();

    const wings = new THREE.Mesh(
      new THREE.ShapeGeometry(wingShape),
      body
    );

    this.mesh.add(wings);

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 20, 20),
      cockpitMaterial
    );

    cockpit.scale.set(0.7, 1.5, 0.6);
    cockpit.position.set(0, 0.45, 0.22);
    this.mesh.add(cockpit);

    const centerBody = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 1.4, 8),
      dark
    );

    centerBody.position.set(0, 0.3, -0.08);
    this.mesh.add(centerBody);

    for (const x of [-0.8, 0.8]) {
      const engine = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.55, 0.25),
        dark
      );

      engine.position.set(x, -0.55, 0.12);
      this.mesh.add(engine);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.17, 0.75, 12),
        new THREE.MeshBasicMaterial({
          color: 0x37eaff,
          toneMapped: false
        })
      );

      flame.rotation.x = Math.PI;
      flame.position.set(x, -1.08, 0.12);
      this.mesh.add(flame);

      const glow = new THREE.PointLight(0x20cfff, 2, 3);
      glow.position.set(x, -1.1, 0.2);
      this.mesh.add(glow);
    }

    game.scene.add(this.mesh);
    this.reset();
  }

  reset() {
    this.mesh.position.set(0, -5.2, 0);
    this.target.set(0, -5.2, 0);
    this.mesh.visible = true;
    this.mesh.rotation.set(0, 0, 0);
  }

  update(delta) {
    const input = this.game.input;
    const keyboard =
      input.left || input.right || input.up || input.down;

    if (keyboard) {
      let x = 0;
      let y = 0;

      if (input.left) x -= 1;
      if (input.right) x += 1;
      if (input.up) y += 1;
      if (input.down) y -= 1;

      const length = Math.hypot(x, y) || 1;

      this.mesh.position.x += x / length * this.speed * delta;
      this.mesh.position.y += y / length * this.speed * delta;
    } else if (input.joystickActive) {
      this.mesh.position.x +=
        input.joystickX * this.speed * delta;

      this.mesh.position.y +=
        input.joystickY * this.speed * delta;
    } else if (input.aimActive) {
      this.target.copy(input.aim);
      this.target.x = THREE.MathUtils.clamp(this.target.x, -7.5, 7.5);
      this.target.y = THREE.MathUtils.clamp(this.target.y, -7.5, 7.5);

      this.mesh.position.lerp(
        this.target,
        1 - Math.exp(-10 * delta)
      );
    }

    this.mesh.position.x = THREE.MathUtils.clamp(
      this.mesh.position.x, -7.5, 7.5
    );

    this.mesh.position.y = THREE.MathUtils.clamp(
      this.mesh.position.y, -7.5, 7.5
    );

    const desiredTilt = -this.mesh.position.x * 0.045;

    this.mesh.rotation.z = THREE.MathUtils.lerp(
      this.mesh.rotation.z,
      desiredTilt,
      Math.min(1, delta * 6)
    );
  }
};
