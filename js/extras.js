/* Sons synthétisés, farces (rickroll / screamer) et animation d'accueil. */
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
      if (ac.state === 'suspended') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); } // Safari/iOS : peut refuser sans périphérique audio
      if (kind === 'drop') tone(320, 0, 0.18, 'triangle', 0.15, 140);
      else if (kind === 'pickup') { tone(660, 0, 0.12, 'square', 0.06); tone(880, 0.08, 0.12, 'square', 0.06); tone(1320, 0.16, 0.2, 'square', 0.06); }
      else if (kind === 'power') tone(200, 0, 0.35, 'sawtooth', 0.07, 900);
      else if (kind === 'boom') { noise(0.7, 0.6); tone(90, 0, 0.5, 'sine', 0.4, 40); }
      else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.15));
      else if (kind === 'tick') tone(900, 0, 0.05, 'square', 0.04);
    } catch (e) { /* audio indisponible */ }
  };

  /* ---------- Farces ---------- */
  const RICK = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  const box = () => document.getElementById('prank');

  GM.rickroll = function (fromName) {
    const w = window.open(RICK, '_blank');
    if (w) { try { w.opener = null; } catch (e) { /* ignore */ } return; } // la page ouverte ne peut pas piloter notre onglet
    // Fenêtre bloquée par le navigateur : on l'affiche dans la page.
    const el = box();
    el.className = 'rick';
    el.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'rick-card';
    const h = document.createElement('p');
    h.textContent = (fromName ? fromName + ' te fait un cadeau' : 'Un cadeau pour toi');
    const fr = document.createElement('iframe');
    fr.src = 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1';
    fr.allow = 'autoplay; encrypted-media';
    fr.title = 'Rickroll';
    const close = document.createElement('button');
    close.textContent = 'Fermer';
    close.onclick = () => { el.hidden = true; el.innerHTML = ''; };
    card.append(h, fr, close);
    el.append(card);
    el.hidden = false;
  };

  function drawScreamer(cv) {
    const W = (cv.width = window.innerWidth), H = (cv.height = window.innerHeight);
    const c = cv.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    const s = Math.min(W, H) / 100, cx = W / 2, cy = H / 2;
    c.save();
    c.translate(cx, cy);
    const skin = c.createRadialGradient(0, -10 * s, 5 * s, 0, 0, 55 * s);
    skin.addColorStop(0, '#e9e4d6'); skin.addColorStop(0.6, '#a9a28d'); skin.addColorStop(1, '#2a2620');
    c.fillStyle = skin;
    c.beginPath(); c.ellipse(0, 0, 34 * s, 46 * s, 0, 0, Math.PI * 2); c.fill();
    for (const sx of [-1, 1]) {
      const g = c.createRadialGradient(sx * 13 * s, -10 * s, 1, sx * 13 * s, -10 * s, 11 * s);
      g.addColorStop(0, '#000'); g.addColorStop(0.7, '#050000'); g.addColorStop(1, 'rgba(40,0,0,0)');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(sx * 13 * s, -10 * s, 10 * s, 12 * s, sx * 0.25, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff1a1a';
      c.beginPath(); c.arc(sx * 13 * s, -9 * s, 1.3 * s, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(120,0,0,.8)'; c.lineWidth = 0.8 * s;
      c.beginPath(); c.moveTo(sx * 11 * s, 1 * s); c.quadraticCurveTo(sx * 12 * s, 12 * s, sx * 9 * s, 26 * s); c.stroke();
    }
    c.fillStyle = '#070000';
    c.beginPath(); c.ellipse(0, 25 * s, 13 * s, 17 * s, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d8d0b8';
    for (let i = -5; i <= 5; i++) {
      c.beginPath(); c.moveTo(i * 2.3 * s - s, 9.5 * s); c.lineTo(i * 2.3 * s + s, 9.5 * s); c.lineTo(i * 2.3 * s, 14 * s); c.fill();
      c.beginPath(); c.moveTo(i * 2.3 * s - s, 41 * s); c.lineTo(i * 2.3 * s + s, 41 * s); c.lineTo(i * 2.3 * s, 36 * s); c.fill();
    }
    c.restore();
    const v = c.createRadialGradient(cx, cy, Math.min(W, H) * 0.3, cx, cy, Math.max(W, H) * 0.7);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,0,0,.85)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
  }

  GM.screamer = function () {
    const el = box();
    el.className = 'scream';
    el.innerHTML = '<canvas></canvas>';
    drawScreamer(el.firstChild);
    el.hidden = false;
    setTimeout(() => { el.hidden = true; el.innerHTML = ''; el.className = ''; }, 1700);
  };

  /* ---------- Animation d'accueil : une vraie pluie de pions ---------- */
  GM.startDemo = function (cv) {
    const ctx = cv.getContext('2d');
    const screen = cv.closest('.screen');
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    let world, t = 0, next = 0, alive = true, last = performance.now(), raf = 0, idle = 0;
    const cols = 9, rows = 7;
    const reset = () => { world = new GM.World(cols, rows, { gravity: 24 }); };
    const spawn = () => world.add({ x: 0.5 + Math.random() * (cols - 1), y: -1, r: 0.5, owner: Math.floor(Math.random() * 4) });
    reset();
    function draw() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      // Marge de HEAD rangées au-dessus de la cuve : les pions apparaissent à y = -1, ils doivent rester dans le canvas.
      const HEAD = 1.6;
      const s = Math.min(cv.width / cols, cv.height / (rows + HEAD));
      ctx.translate((cv.width - cols * s) / 2, cv.height - rows * s);
      ctx.scale(s, s);
      for (const b of world.bodies) GM.drawToken(ctx, b.x, b.y, b.r, GM.COLORS[b.owner], GM.SYMBOLS[b.owner]);
    }
    // Mouvement réduit : un tas de pions immobile, redessiné seulement au redimensionnement.
    function drawStill() {
      reset();
      for (let i = 0; i < 16; i++) { spawn(); for (let k = 0; k < 90; k++) world.step(GM.DT); }
      draw();
    }
    function frame(ts) {
      raf = 0;
      if (!alive) return;
      // Écran d'accueil caché (partie, salon) ou onglet en arrière-plan : on ne calcule plus rien.
      if ((screen && screen.hidden) || document.hidden) { idle = setTimeout(() => { idle = 0; last = performance.now(); loop(); }, 400); return; }
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      t += dt;
      if (t > next) {
        next = t + 0.45 + Math.random() * 0.35;
        let high = false;
        for (const b of world.bodies) if (b.y > 0 && b.y < 1.2 && Math.abs(b.vy) < 0.2) high = true;
        if (high || world.bodies.length > 70) reset();
        spawn();
      }
      for (let i = 0; i < 2; i++) world.step(GM.DT);
      draw();
      loop();
    }
    function loop() { if (alive && !raf && !idle) raf = requestAnimationFrame(frame); }
    function start() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (idle) { clearTimeout(idle); idle = 0; }
      if (still && still.matches) { drawStill(); return; }
      last = performance.now(); loop();
    }
    window.addEventListener('resize', () => { if (still && still.matches) draw(); });
    if (still && still.addEventListener) still.addEventListener('change', start);
    start();
    return () => { alive = false; if (raf) cancelAnimationFrame(raf); if (idle) clearTimeout(idle); };
  };
})();
