/* Sons synthétisés et animation d'accueil. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  /* ---------- Sons ---------- */
  let ac = null;
  GM.muted = localStorage.getItem('mg-muted') === '1';
  function tone(f, t0, dur, type, vol, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, ac.currentTime + t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, ac.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, ac.currentTime + t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(ac.currentTime + t0);
    o.stop(ac.currentTime + t0 + dur + 0.05);
  }
  function noise(dur, vol) {
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.value = vol;
    s.buffer = buf;
    s.connect(f).connect(g).connect(ac.destination);
    s.start();
  }
  GM.sfx = function (kind) {
    if (GM.muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      if (kind === 'drop') tone(320, 0, 0.18, 'triangle', 0.15, 140);
      else if (kind === 'pickup') { tone(660, 0, 0.12, 'square', 0.06); tone(880, 0.08, 0.12, 'square', 0.06); tone(1320, 0.16, 0.2, 'square', 0.06); }
      else if (kind === 'power') tone(200, 0, 0.35, 'sawtooth', 0.07, 900);
      else if (kind === 'boom') { noise(0.7, 0.6); tone(90, 0, 0.5, 'sine', 0.4, 40); }
      else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.15));
      else if (kind === 'tick') tone(900, 0, 0.05, 'square', 0.04);
    } catch (e) { /* audio indisponible */ }
  };

  /* ---------- Animation d'accueil : une vraie pluie de pions ---------- */
  GM.startDemo = function (cv) {
    const ctx = cv.getContext('2d');
    let world, t = 0, next = 0, alive = true, last = performance.now();
    const cols = 9, rows = 7;
    const reset = () => { world = new GM.World(cols, rows, { gravity: 24 }); };
    reset();
    function frame(ts) {
      if (!alive) return;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      t += dt;
      if (!cv.offsetParent) { requestAnimationFrame(frame); return; }
      if (t > next) {
        next = t + 0.45 + Math.random() * 0.35;
        let high = false;
        for (const b of world.bodies) if (b.y > 0 && b.y < 1.2 && Math.abs(b.vy) < 0.2) high = true;
        if (high || world.bodies.length > 70) reset();
        const owner = Math.floor(Math.random() * 4);
        world.add({ x: 0.5 + Math.random() * (cols - 1), y: -1, r: 0.5, owner });
      }
      for (let i = 0; i < 2; i++) world.step(GM.DT);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = cv.getBoundingClientRect();
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const s = Math.min(cv.width / cols, cv.height / rows);
      ctx.translate((cv.width - cols * s) / 2, cv.height - rows * s);
      ctx.scale(s, s);
      for (const b of world.bodies) GM.drawToken(ctx, b.x, b.y, b.r, GM.COLORS[b.owner], GM.SYMBOLS[b.owner]);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return () => { alive = false; };
  };
})();
