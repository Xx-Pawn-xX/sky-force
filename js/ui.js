
window.SKYFORCE = window.SKYFORCE || {};

SKYFORCE.UI = {
  set(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  },

  update(game) {
    this.set('score', String(game.score).padStart(6, '0'));
    this.set('wave', String(game.wave).padStart(2, '0'));
    this.set('mission', String(game.wave).padStart(2, '0'));
    this.set('kills', String(game.kills).padStart(3, '0'));
    this.set('health-text', `${Math.ceil(game.health)}%`);

    const health = document.getElementById('health-fill');
    if (health) health.style.width = `${game.health}%`;

    const bossHud = document.getElementById('boss-hud');
    const bossFill = document.getElementById('boss-fill');

    if (game.boss && game.boss.mesh.visible) {
      bossHud.classList.remove('hidden');
      bossFill.style.width =
        `${Math.max(0, game.boss.health / game.boss.maxHealth * 100)}%`;
    } else {
      bossHud.classList.add('hidden');
    }
  },

  damage() {
    const flash = document.getElementById('damage-flash');
    if (!flash) return;

    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 130);
  },

  showStart() {
    document.getElementById('start-screen').classList.remove('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');
  },

  showGameOver(score) {
    this.set('final-score', String(score).padStart(6, '0'));
    document.getElementById('game-over-screen').classList.remove('hidden');
  },

  hideOverlays() {
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');
  }
};
