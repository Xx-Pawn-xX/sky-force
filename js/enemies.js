
window.SKYFORCE = window.SKYFORCE || {};

SKYFORCE.Enemies = class {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.spawnTimer = 1;
    this.boss = null;
  }

  createEnemy(x, y, health = 1, scale = 1) {
    const enemy = new THREE.Group();

    const material = new THREE.MeshStandardMaterial({
      color: 0x9d345d,
      metalness: 0.7,
      roughness: 0.3,
      emissive: 0x7d123d,
      emissiveIntensity: 0.8
    });

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, -1.2);
    wingShape.lineTo(0.95, 0.65);
    wingShape.lineTo(0.3, 0.38);
    wingShape.lineTo(0, 0.85);
    wingShape.lineTo(-0.3, 0.38);
    wingShape.lineTo(-0.95, 0.65);
    wingShape.closePath();

    enemy.add(
      new THREE.Mesh(
        new THREE.ShapeGeometry(wingShape),
        material
      )
    );

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff547f })
    );

    core.position.set(0, 0, 0.2);
    enemy.add(core);

    enemy.scale.setScalar(scale);
    enemy.position.set(x, y, 0);

    const data = {
      mesh: enemy,
      health,
      maxHealth: health,
      speed: 2 + Math.random() * 1.6,
      shootTimer: 1.7 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
      points: health > 1 ? 250 : 100,
      boss: false
    };

    this.game.scene.add(enemy);
    this.list.push(data);
    return data;
  }

  createBoss() {
    if (this.boss) return;

    const boss = new THREE.Group();

    const material = new THREE.MeshStandardMaterial({
      color: 0x55234d,
      metalness: 0.8,
      roughness: 0.25,
      emissive: 0x6e0e54,
      emissiveIntensity: 1.2
    });

    const body = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.9, 1),
      material
    );

    body.scale.set(1.7, 0.8, 0.8);
    boss.add(body);

    for (const x of [-2.4, 2.4]) {
      const wing = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 2.8, 4),
        material
      );

      wing.rotation.z = Math.PI / 2;
      wing.position.set(x, 0, 0);
      boss.add(wing);
    }

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0xff357d,
        toneMapped: false
      })
    );

    boss.add(core);

    boss.position.set(0, 9, 0);
    this.game.scene.add(boss);

    this.boss = {
      mesh: boss,
      health: 100,
      maxHealth: 100,
      shootTimer: 1,
      phase: 0,
      boss: true
    };

    this.game.boss = this.boss;
  }

  update(delta) {
    this.spawnTimer -= delta;

    if (
      !this.boss &&
      this.game.wave % 3 === 0 &&
      this.game.wave > 0 &&
      this.game.elapsedInWave < 0.5
    ) {
      this.createBoss();
    }

    if (
      !this.boss &&
      this.spawnTimer <= 0 &&
      this.game.wave % 3 !== 0
    ) {
      this.spawnFormation();
      this.spawnTimer = Math.max(
        0.45,
        1.25 - this.game.wave * 0.035
      );
    }

    for (let i = this.list.length - 1; i >= 0; i--) {
      const enemy = this.list[i];
      const mesh = enemy.mesh;

      mesh.position.y -= enemy.speed * delta;
      mesh.position.x +=
        Math.sin(this.game.elapsed * 1.8 + enemy.phase) *
        delta * 1.1;

      mesh.rotation.z =
        Math.sin(this.game.elapsed * 2 + enemy.phase) * 0.13;

      enemy.shootTimer -= delta;

      if (enemy.shootTimer <= 0 && mesh.position.y < 7) {
        this.game.weapons.fireEnemy(
          mesh.position.x,
          mesh.position.y
        );

        enemy.shootTimer = 2.3 + Math.random() * 1.5;
      }

      if (mesh.position.y < -10) {
        this.removeEnemy(i);
      }
    }

    this.updateBoss(delta);
  }

  spawnFormation() {
    const count = this.game.wave >= 4 ? 3 : 1;

    if (count === 1) {
      const x = (Math.random() - 0.5) * 13;
      this.createEnemy(x, 9);
      return;
    }

    const center = (Math.random() - 0.5) * 8;

    for (let i = 0; i < count; i++) {
      this.createEnemy(center + (i - 1) * 2.2, 9 + Math.abs(i - 1) * 0.6);
    }
  }

  updateBoss(delta) {
    if (!this.boss) return;

    const boss = this.boss;
    const mesh = boss.mesh;

    if (mesh.position.y > 6) {
      mesh.position.y -= delta * 2;
      return;
    }

    boss.phase += delta;
    mesh.position.x = Math.sin(boss.phase * 0.7) * 4.3;
    mesh.position.y = 5.8 + Math.sin(boss.phase * 1.5) * 0.4;
    mesh.rotation.z = Math.sin(boss.phase) * 0.08;

    boss.shootTimer -= delta;

    if (boss.shootTimer <= 0) {
      for (const offset of [-1.4, 0, 1.4]) {
        this.game.weapons.fireEnemy(
          mesh.position.x + offset,
          mesh.position.y - 1.4
        );
      }

      boss.shootTimer = 1.1;
    }
  }

  damage(enemy, amount = 1) {
    enemy.health -= amount;

    if (enemy.health <= 0) {
      const position = enemy.mesh.position.clone();

      this.game.effects.explosion(position, 0xff548b, 24, 8);
      this.game.score += enemy.points;
      this.game.kills++;

      const index = this.list.indexOf(enemy);
      if (index !== -1) this.removeEnemy(index);

      return true;
    }

    return false;
  }

  damageBoss(amount = 1) {
    if (!this.boss) return;

    this.boss.health -= amount;

    if (this.boss.health <= 0) {
      const position = this.boss.mesh.position.clone();

      this.game.effects.explosion(position, 0xff4c9a, 90, 12);
      this.game.score += 5000;
      this.game.kills += 1;

      this.game.scene.remove(this.boss.mesh);
      this.boss = null;
      this.game.boss = null;
      this.game.wave++;
      this.game.elapsedInWave = 0;
    }
  }

  removeEnemy(index) {
    const enemy = this.list[index];
    this.game.scene.remove(enemy.mesh);

    enemy.mesh.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });

    this.list.splice(index, 1);
  }

  clear() {
    while (this.list.length) this.removeEnemy(this.list.length - 1);

    if (this.boss) {
      this.game.scene.remove(this.boss.mesh);
      this.boss.mesh.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      this.boss = null;
    }

    this.game.boss = null;
    this.spawnTimer = 1;
  }
};
