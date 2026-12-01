
window.SKYFORCE = window.SKYFORCE || {};

SKYFORCE.Weapons = class {
  constructor(game) {
    this.game = game;
    this.playerBullets = [];
    this.enemyBullets = [];
    this.fireCooldown = 0;
  }

  firePlayer() {
    const player = this.game.player;
    if (!player) return;

    const x = player.mesh.position.x;
    const y = player.mesh.position.y;

    this.create(x - 0.42, y + 0.8, false);
    this.create(x + 0.42, y + 0.8, false);

    this.game.effects.muzzle(
      new THREE.Vector3(x, y + 1, 0.4)
    );
  }

  fireEnemy(x, y) {
    this.create(x, y - 0.6, true);
  }

  create(x, y, hostile) {
    const color = hostile ? 0xff547f : 0x43f4ff;

    const geometry = new THREE.CapsuleGeometry(
      hostile ? 0.09 : 0.075,
      hostile ? 0.25 : 0.38,
      4,
      8
    );

    const material = new THREE.MeshBasicMaterial({
      color,
      toneMapped: false
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, 0.5);

    if (hostile) mesh.rotation.z = Math.PI;

    this.game.scene.add(mesh);

    const bullet = {
      mesh,
      hostile,
      speed: hostile ? -6 : 18,
      damage: hostile ? 10 : 1
    };

    (hostile ? this.enemyBullets : this.playerBullets)
      .push(bullet);
  }

  update(delta) {
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);

    const game = this.game;

    if (
      game.running &&
      game.player &&
      (game.input.fire || game.input.space) &&
      this.fireCooldown <= 0
    ) {
      this.firePlayer();
      this.fireCooldown = 0.17;
    }

    this.updateList(this.playerBullets, delta);
    this.updateList(this.enemyBullets, delta);
  }

  updateList(list, delta) {
    for (let i = list.length - 1; i >= 0; i--) {
      const bullet = list[i];

      bullet.mesh.position.y += bullet.speed * delta;

      if (
        bullet.mesh.position.y > 12 ||
        bullet.mesh.position.y < -12
      ) {
        this.removeBullet(list, i);
      }
    }
  }

  removeBullet(list, index) {
    const bullet = list[index];

    this.game.scene.remove(bullet.mesh);
    bullet.mesh.geometry.dispose();
    bullet.mesh.material.dispose();

    list.splice(index, 1);
  }

  clear() {
    for (const list of [this.playerBullets, this.enemyBullets]) {
      for (let i = list.length - 1; i >= 0; i--) {
        this.removeBullet(list, i);
      }
    }

    this.fireCooldown = 0;
  }
};
