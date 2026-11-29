window.Game = window.Game || {};

Game.Audio = {
  ctx: null,

  beep(freq, dur = 0.06, type = 'triangle') {
    if (!Game.State.data.sound) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.07, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start();
    o.stop(this.ctx.currentTime + dur);
  },

  toggle() {
    Game.State.data.sound = !Game.State.data.sound;
    Game.Storage.save();
    return Game.State.data.sound;
  }
};
