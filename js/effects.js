
window.SKYFORCE = window.SKYFORCE || {};

SKYFORCE.Effects = class {
  constructor(game) {
    this.game = game;
    this.particles = [];
  }

  explosion(position, color = 0x40eaff, amount = 24, power = 7) {
    const game = this.game;

    for (let i = 0; i < amount; i++) {
      const geometry = new THREE.SphereGeometry(
        0.035 + Math.random() * 0.075,
        6,
        6
      );

      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      game.scene.add(mesh);

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * power,
        (Math.random() - 0.5) * power,
        (Math.random() - 0.5) * power * 0.3
      );

      this.particles.push({
        mesh,
        velocity,
        life: 0.4 + Math.random() * 0.55,
        maxLife: 0.95
      });
    }
  }

  muzzle(position, color = 0x50f5ff) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 8),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9
      })
    );

    mesh.position.copy(position);
    this.game.scene.add(mesh);

    this.particles.push({
      mesh,
      velocity: new THREE.Vector3(0, 1, 0),
      life: 0.1,
      maxLife: 0.1
    });
  }

  update(delta) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];

      particle.life -= delta;
      particle.mesh.position.addScaledVector(
        particle.velocity,
        delta
      );

      particle.velocity.multiplyScalar(0.97);

      const alpha = Math.max(
        0,
        particle.life / particle.maxLife
      );

      particle.mesh.material.opacity = alpha;
      particle.mesh.scale.setScalar(alpha);

      if (particle.life <= 0) {
        this.game.scene.remove(particle.mesh);
        particle.mesh.geometry.dispose();
        particle.mesh.material.dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  clear() {
    for (const particle of this.particles) {
      this.game.scene.remove(particle.mesh);
      particle.mesh.geometry.dispose();
      particle.mesh.material.dispose();
    }

    this.particles.length = 0;
  }
};
