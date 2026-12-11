/* Rendu canvas : plateau, pions, caméra (zoom / déplacement), effets visuels. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const f = (c) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  function lum(hex) {
    const [r, g, b] = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  GM.shade = shade;
  GM.lum = lum;

  function symbolPath(ctx, sym, r) {
    const k = r * 0.48;
    ctx.beginPath();
    switch (sym) {
      case 'x': ctx.moveTo(-k, -k); ctx.lineTo(k, k); ctx.moveTo(k, -k); ctx.lineTo(-k, k); break;
      case 'o': ctx.arc(0, 0, k * 0.95, 0, Math.PI * 2); break;
      case 'tri': ctx.moveTo(0, -k); ctx.lineTo(k * 0.95, k * 0.75); ctx.lineTo(-k * 0.95, k * 0.75); ctx.closePath(); break;
      case 'sq': ctx.rect(-k * 0.78, -k * 0.78, k * 1.56, k * 1.56); break;
      case 'dia': ctx.moveTo(0, -k * 1.05); ctx.lineTo(k * 0.8, 0); ctx.lineTo(0, k * 1.05); ctx.lineTo(-k * 0.8, 0); ctx.closePath(); break;
      case 'star':
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? k * 0.45 : k * 1.05;
          i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        break;
      case 'plus': ctx.moveTo(0, -k); ctx.lineTo(0, k); ctx.moveTo(-k, 0); ctx.lineTo(k, 0); break;
      case 'heart':
        ctx.moveTo(0, k * 0.9);
        ctx.bezierCurveTo(-k * 1.4, -k * 0.1, -k * 0.6, -k * 1.2, 0, -k * 0.45);
        ctx.bezierCurveTo(k * 0.6, -k * 1.2, k * 1.4, -k * 0.1, 0, k * 0.9);
        ctx.closePath();
        break;
    }
  }

  // Les pions sont dessinés une fois dans une petite image (dégradé + symbole), puis simplement recopiés :
  // bien plus léger que de recalculer dégradé et tracés pour chaque pion à chaque image.
  const sprites = new Map();
  function sprite(color, sym, px) {
    const key = color + '|' + sym + '|' + px;
    let cv = sprites.get(key);
    if (cv) return cv;
    if (sprites.size > 600) sprites.clear();
    const pad = 2, size = px * 2 + pad * 2;
    cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const c = cv.getContext('2d');
    c.translate(size / 2, size / 2);
    paintToken(c, px, color, sym);
    sprites.set(key, cv);
    return cv;
  }

  GM.drawToken = function (ctx, x, y, r, color, sym, alpha) {
    const m = ctx.getTransform();
    const scale = Math.hypot(m.a, m.b);
    const px = Math.round(r * scale);
    if (typeof document !== 'undefined' && px >= 3 && px <= 160 && Math.abs(m.b) < 1e-6) {
      const cv = sprite(color, sym, px);
      const half = (cv.width / 2) / scale;
      if (alpha != null) { const a = ctx.globalAlpha; ctx.globalAlpha = a * alpha; ctx.drawImage(cv, x - half, y - half, half * 2, half * 2); ctx.globalAlpha = a; }
      else ctx.drawImage(cv, x - half, y - half, half * 2, half * 2);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    if (alpha != null) ctx.globalAlpha = alpha;
    paintToken(ctx, r, color, sym);
    ctx.restore();
  };

  // Pion « imprimé » : aplat de couleur, contour sombre, symbole. Un léger croissant clair garde le volume.
  function paintToken(ctx, r, color, sym) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(color, 0.28);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, Math.PI * 1.05, Math.PI * 1.6);
    ctx.arc(-r * 0.05, -r * 0.05, r * 0.7, Math.PI * 1.6, Math.PI * 1.05, true);
    ctx.fill();
    ctx.lineWidth = r * 0.1;
    ctx.strokeStyle = shade(color, -0.55);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    ctx.stroke();
    if (sym) {
      ctx.lineWidth = r * 0.17;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const dark = lum(color) > 0.72;
      ctx.strokeStyle = dark ? 'rgba(20,24,58,.75)' : 'rgba(255,255,255,.88)';
      symbolPath(ctx, sym, r);
      ctx.stroke();
    }
  }
  GM.symbolPath = symbolPath;
  GM.symOf = (v, i) => {
    const p = v.players[i];
    return GM.SYMBOLS[(p && p.sym != null ? p.sym : i) % GM.SYMBOLS.length];
  };
  // Petit hachage déterministe : même apparence pour un pion pendant tout l'effet Daltonien
  function hash(a, b) {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  class Renderer {
    constructor(canvas) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.scene = document.createElement('canvas');
      this.sctx = this.scene.getContext('2d');
      this.mask = document.createElement('canvas');
      this.mctx = this.mask.getContext('2d');
      this.zoom = 1;
      this.zoomShown = 1;
      this.pan = { x: 0, y: 0 };
      this.particles = [];
      this.texts = [];
      this.lastFx = 0;
      this.t = 0;
      this.forced = null;
      this.shake = 0;
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = this.cv.getBoundingClientRect();
      this.W = Math.max(50, r.width);
      this.H = Math.max(50, r.height);
      this.dpr = dpr;
      for (const c of [this.cv, this.scene, this.mask]) { c.width = Math.round(this.W * dpr); c.height = Math.round(this.H * dpr); }
    }
    baseScale(v) {
      return Math.min(this.W / (v.cols + 1.4), this.H / (v.rows + 2.8));
    }
    cam(v) {
      const s = this.baseScale(v) * this.zoomShown;
      const pan = this.forced ? { x: 0, y: 0 } : this.pan;
      return { s, ox: this.W / 2 - (v.cols / 2) * s + pan.x, oy: this.H / 2 - (v.rows / 2 - 0.9) * s + pan.y };
    }
    toWorld(v, px, py) {
      const c = this.cam(v);
      return { x: (px - c.ox) / c.s, y: (py - c.oy) / c.s };
    }
    zoomAt(v, f, px, py) {
      if (this.forced) return;
      const before = this.toWorld(v, px, py);
      this.zoom = Math.max(0.35, Math.min(5, this.zoom * f));
      this.zoomShown = this.zoom;
      const c = this.cam(v);
      this.pan.x += px - (before.x * c.s + c.ox);
      this.pan.y += py - (before.y * c.s + c.oy);
    }
    resetView() { this.zoom = 1; this.pan = { x: 0, y: 0 }; }

    activeEffectList(v, viewer) {
      if (viewer == null || viewer < 0) return [];
      return (v.effects || []).filter((e) => (e.target != null ? e.target === viewer : e.caster !== viewer && !(e.exempt || []).includes(viewer)));
    }
    activeEffects(v, viewer) { return this.activeEffectList(v, viewer).map((e) => e.kind); }

    ingestFx(v) {
      for (const f of v.fx || []) {
        if (f.seq <= this.lastFx) continue;
        this.lastFx = f.seq;
        const P = this.particles;
        const color = (i) => (v.players[i] ? v.players[i].color : '#fff');
        if (f.kind === 'explode') {
          this.shake = 0.5;
          P.push({ ring: true, x: f.x, y: f.y, r: 0.2, max: f.r, life: 0.5, t: 0, color: '#FFD23F' });
          for (let i = 0; i < 46; i++) {
            const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 9;
            P.push({ x: f.x, y: f.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.6, t: 0, size: 0.06 + Math.random() * 0.12, color: ['#FFD23F', '#FF7A1A', '#FF4D6D', '#fff'][i % 4] });
          }
        } else if (f.kind === 'poof' || f.kind === 'stick') {
          for (let i = 0; i < 16; i++) {
            const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
            P.push({ x: f.x, y: f.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, t: 0, size: 0.08, color: f.kind === 'stick' ? '#E8A93B' : f.color || '#fff' });
          }
        } else if (f.kind === 'pickup') {
          P.push({ ring: true, x: f.x, y: f.y, r: 0.2, max: 1.4, life: 0.6, t: 0, color: color(f.owner) });
          const pw = GM.POWER[f.id];
          if (pw) this.texts.push({ x: f.x, y: f.y, text: pw.icon, t: 0, life: 1.4 });
        } else if (f.kind === 'boxspawn') {
          P.push({ ring: true, x: f.x, y: f.y, r: 1.2, max: 0.3, life: 0.5, t: 0, color: '#FFD23F' });
        } else if (f.kind === 'swap') {
          for (const p of [f.a, f.b]) P.push({ ring: true, x: p[0], y: p[1], r: 0.2, max: 1, life: 0.5, t: 0, color: '#fff' });
        } else if (f.kind === 'win') {
          for (let i = 0; i < 120; i++) {
            P.push({ x: Math.random() * v.cols, y: -1 - Math.random() * 3, vx: (Math.random() - 0.5) * 2, vy: Math.random() * 3, life: 3 + Math.random() * 2, t: 0, size: 0.09, color: [color(f.owner), '#FFD23F', '#fff'][i % 3], confetti: true });
          }
        }
      }
    }

    stepParticles(dt) {
      for (const p of this.particles) {
        p.t += dt;
        if (!p.ring) { p.vy += (p.confetti ? 2 : 9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      }
      this.particles = this.particles.filter((p) => p.t < p.life);
      for (const t of this.texts) t.t += dt;
      this.texts = this.texts.filter((t) => t.t < t.life);
      this.shake = Math.max(0, this.shake - dt);
    }

    /** Cache le curseur au-dessus du plateau pendant les Ténèbres. */
    setDark(on) {
      if (on !== !!this.darkOn) { this.darkOn = on; this.cv.classList.toggle('darkcursor', on); }
    }

    /** Retire les effets posés sur le plateau (sortie de partie). */
    clearBoardFx() {
      this.setDark(false);
      if (this.blurOn) { this.blurOn = false; this.cv.classList.remove('blurred'); }
    }

    /** ui : { viewer, aimX, canAim, targeting, selected, hoverId, preview } */
    draw(v, ui, dt) {
      this.t += dt;
      this.ingestFx(v);
      this.stepParticles(dt);
      const effList = this.activeEffectList(v, ui.viewer);
      const eff = effList.map((e) => e.kind);
      const cb = effList.find((e) => e.kind === 'colorblind');
      this.blind = cb ? cb.seed || 1 : 0;
      this.forced = eff.includes('zoomout') ? 0.3 : null;
      // Dézoom : en plus de la vue éloignée, tout l'écran devient flou.
      const blur = eff.includes('zoomout');
      if (blur !== this.blurOn) { this.blurOn = blur; this.cv.classList.toggle('blurred', blur); }
      // Ténèbres : curseur caché, mais seulement au-dessus du plateau (et jamais une fois la partie finie).
      this.setDark(eff.includes('dark') && v.phase !== 'over');
      const target = this.forced || this.zoom;
      this.zoomShown += (target - this.zoomShown) * Math.min(1, dt * 8);
      // Sans Nausée, on dessine directement sur le canvas visible : pas de copie plein écran à chaque image.
      const nausea = eff.includes('nausea');
      const ctx = nausea ? this.sctx : this.ctx, dpr = this.dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.W, this.H);
      const c = this.cam(v);
      ctx.save();
      if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake * 18, (Math.random() - 0.5) * this.shake * 18);
      ctx.translate(c.ox, c.oy);
      ctx.scale(c.s, c.s);
      this.drawBoard(ctx, v, c.s);
      this.drawBoxes(ctx, v);
      const bodies = v.bodies.map(GM.bodyFromSnap);
      const winSet = new Set(v.winTokens || []);
      this.drawWinLinks(ctx, v, bodies, winSet);
      for (const b of bodies) this.drawBody(ctx, v, b, ui, winSet);
      this.drawAim(ctx, v, ui, eff.includes('nausea') || eff.includes('dark'));
      this.drawPreview(ctx, v, ui);
      for (const p of this.particles) {
        const k = 1 - p.t / p.life;
        if (p.ring) {
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = k;
          ctx.lineWidth = 0.08;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + (p.max - p.r) * (p.t / p.life), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.globalAlpha = Math.min(1, k * 1.5);
          ctx.fillStyle = p.color;
          if (p.confetti) ctx.fillRect(p.x, p.y, p.size * 1.6, p.size);
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      ctx.globalAlpha = 1;
      for (const t of this.texts) {
        ctx.globalAlpha = 1 - t.t / t.life;
        ctx.font = '900 0.9px Anybody, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.text, t.x, t.y - 0.6 - t.t * 1.2);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Composition finale + effets réservés aux autres joueurs
      const m = this.ctx;
      if (nausea) {
        m.setTransform(1, 0, 0, 1, 0, 0);
        m.clearRect(0, 0, this.cv.width, this.cv.height);
        const t = this.t, H = this.cv.height, Wd = this.cv.width;
        const bands = 70, strip = Math.ceil(H / bands);
        m.save();
        m.translate(Wd / 2, H / 2);
        m.rotate(Math.sin(t * 0.9) * 0.07);
        m.scale(1 + Math.sin(t * 1.3) * 0.05, 1 + Math.cos(t * 1.1) * 0.05);
        m.translate(-Wd / 2, -H / 2);
        for (let y = 0; y < H; y += strip) {
          const h = Math.min(strip + 1, H - y);
          const off = Math.sin(y * 0.012 + t * 2.6) * 22 * dpr + Math.sin(y * 0.031 - t * 1.7) * 8 * dpr;
          m.drawImage(this.scene, 0, y, Wd, h, off, y, Wd, h);
        }
        m.restore();
        m.fillStyle = `hsla(${100 + Math.sin(t * 0.7) * 40}, 80%, 50%, 0.13)`;
        m.fillRect(0, 0, Wd, H);
      }
      if (eff.includes('dark')) this.drawDark(v, bodies, c);
    }

    drawDark(v, bodies, c) {
      const mk = this.mctx, dpr = this.dpr;
      mk.setTransform(dpr, 0, 0, dpr, 0, 0);
      mk.globalCompositeOperation = 'source-over';
      mk.clearRect(0, 0, this.W, this.H);
      mk.fillStyle = 'rgba(2,3,10,0.985)';
      mk.fillRect(0, 0, this.W, this.H);
      mk.globalCompositeOperation = 'destination-out';
      const flick = 1 + Math.sin(this.t * 7) * 0.04;
      for (const b of bodies) {
        const x = b.x * c.s + c.ox, y = b.y * c.s + c.oy, R = (b.r * 3.2) * c.s * flick;
        const g = mk.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, 'rgba(0,0,0,0.95)');
        g.addColorStop(0.45, 'rgba(0,0,0,0.6)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        mk.fillStyle = g;
        mk.beginPath();
        mk.arc(x, y, R, 0, Math.PI * 2);
        mk.fill();
      }
      mk.globalCompositeOperation = 'source-over';
      this.ctx.drawImage(this.mask, 0, 0);
    }

    /** Cuve mise en cache : redessinée seulement si la taille du plateau ou l'échelle change. */
    drawBoard(ctx, v, s) {
      const W = v.cols, H = v.rows, wall = 0.18;
      const k = Math.abs(ctx.getTransform().a);           // pixels par unité de plateau
      const pw = Math.ceil((W + wall * 2) * k), ph = Math.ceil((H + 0.6 + wall) * k);
      if (typeof document === 'undefined' || pw * ph > 9e6 || ctx.getTransform().b !== 0) { this.paintBoard(ctx, v, s); return; }
      const key = W + 'x' + H + '@' + k.toFixed(2);
      if (this.boardKey !== key) {
        this.boardKey = key;
        const cv = this.boardCv || (this.boardCv = document.createElement('canvas'));
        cv.width = pw; cv.height = ph;
        const b = cv.getContext('2d');
        b.setTransform(k, 0, 0, k, wall * k, 0.6 * k);
        this.paintBoard(b, v, s);
      }
      ctx.drawImage(this.boardCv, -wall, -0.6, this.boardCv.width / k, this.boardCv.height / k);
    }

    paintBoard(ctx, v, s) {
      const W = v.cols, H = v.rows, wall = 0.18;
      // cuve
      ctx.fillStyle = '#1D2B2C';
      ctx.beginPath();
      ctx.rect(-wall, -0.6, W + wall * 2, H + 0.6 + wall);
      ctx.fill();
      // repères (points à chaque case)
      ctx.fillStyle = 'rgba(159,211,214,0.12)';
      const dot = Math.max(0.03, 1.2 / s);
      if (W * H < 4000) for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, dot, 0, Math.PI * 2); ctx.fill(); }
      // ligne limite haute
      ctx.strokeStyle = 'rgba(255,108,47,0.75)';
      ctx.lineWidth = 0.05;
      ctx.setLineDash([0.18, 0.14]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.stroke();
      ctx.setLineDash([]);
      // parois
      ctx.fillStyle = '#00838A';
      ctx.fillRect(-wall, -0.6, wall, H + 0.6);
      ctx.fillRect(W, -0.6, wall, H + 0.6);
      ctx.fillRect(-wall, H, W + wall * 2, wall);
    }

    drawBoxes(ctx, v) {
      for (const b of v.boxes || []) {
        const bob = Math.sin(this.t * 2.4 + b.id) * 0.06, sz = 0.62;
        ctx.save();
        ctx.translate(b.x, b.y + bob);
        ctx.rotate(Math.sin(this.t * 1.6 + b.id) * 0.12);
        ctx.fillStyle = '#FF6C2F';
        ctx.fillRect(-sz / 2 + 0.08, -sz / 2 + 0.08, sz, sz);
        ctx.fillStyle = '#FBFBF8';
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.fillStyle = '#00838A';
        ctx.fillRect(-0.06, -sz / 2, 0.12, sz);
        ctx.fillRect(-sz / 2, -0.06, sz, 0.12);
        ctx.fillStyle = '#1D2B2C';
        ctx.font = '900 0.36px Anybody, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 0.02);
        ctx.restore();
      }
    }

    drawWinLinks(ctx, v, bodies, winSet) {
      if (!winSet.size) return;
      const win = bodies.filter((b) => winSet.has(b.id));
      ctx.strokeStyle = '#FF6C2F';
      ctx.lineWidth = 0.14;
      ctx.lineCap = 'round';
      for (let i = 0; i < win.length; i++) for (let j = i + 1; j < win.length; j++) {
        const a = win[i], b = win[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 0.08) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
    }

    drawBody(ctx, v, b, ui, winSet) {
      if (b.kind === 'bomb') {
        ctx.save();
        ctx.translate(b.x, b.y);
        const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
        g.addColorStop(0, '#5a5f7a'); g.addColorStop(1, '#0c0e1c');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#C9A26B'; ctx.lineWidth = 0.06;
        ctx.beginPath(); ctx.moveTo(b.r * 0.4, -b.r * 0.8); ctx.quadraticCurveTo(b.r * 0.9, -b.r * 1.4, b.r * 0.6, -b.r * 1.6); ctx.stroke();
        ctx.fillStyle = Math.random() < 0.5 ? '#FFD23F' : '#FF7A1A';
        ctx.beginPath(); ctx.arc(b.r * 0.6, -b.r * 1.6, 0.09 + Math.random() * 0.06, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }
      const p = v.players[b.owner];
      let color = p ? p.color : '#888';
      let sym = GM.symOf(v, b.owner);
      if (this.blind) {
        color = GM.COLORS[Math.floor(hash(this.blind, b.id) * GM.COLORS.length)];
        sym = GM.SYMBOLS[Math.floor(hash(b.id, this.blind) * GM.SYMBOLS.length)];
      }
      if (b.helium > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.lineWidth = 0.03;
        ctx.beginPath(); ctx.moveTo(b.x, b.y - b.r); ctx.quadraticCurveTo(b.x + 0.15, b.y - b.r - 0.4, b.x, b.y - b.r - 0.8); ctx.stroke();
        ctx.fillStyle = '#FF4D6D';
        ctx.beginPath(); ctx.ellipse(b.x, b.y - b.r - 1.15, 0.3, 0.38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        ctx.beginPath(); ctx.ellipse(b.x - 0.1, b.y - b.r - 1.27, 0.07, 0.11, -0.4, 0, Math.PI * 2); ctx.fill();
      }
      const win = winSet.has(b.id);
      if (win) {
        ctx.fillStyle = 'rgba(255,210,63,' + (0.35 + 0.25 * Math.sin(this.t * 6)) + ')';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 1.3, 0, Math.PI * 2); ctx.fill();
      }
      const hl = ui.hoverId === b.id || (ui.selected && ui.selected.includes(b.id));
      GM.drawToken(ctx, b.x, b.y, b.r, color, sym);
      if (b.sticky) {
        // Pion collant : anneau de miel bien visible, il colle toute la partie
        ctx.strokeStyle = 'rgba(232,169,59,' + (0.75 + 0.2 * Math.sin(this.t * 3 + b.id)) + ')';
        ctx.lineWidth = 0.11;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 0.04, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#E8A93B';
        ctx.beginPath(); ctx.ellipse(b.x + b.r * 0.35, b.y + b.r + 0.07, 0.07, 0.11, 0, 0, Math.PI * 2); ctx.fill();
      } else if (b.static) {
        // Pion resté collé au miel
        ctx.strokeStyle = '#E8A93B'; ctx.lineWidth = 0.05;
        ctx.setLineDash([0.12, 0.08]);
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 0.03, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (b.bounce > 0 && b.fresh) {
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.04;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 0.1, 0, Math.PI * 2); ctx.stroke();
      }
      if (p && p.shield > 0 && !this.blind) {
        ctx.strokeStyle = 'rgba(160,220,255,.55)'; ctx.lineWidth = 0.035;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 0.06, 0, Math.PI * 2); ctx.stroke();
      }
      if (hl) {
        ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 0.09;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 0.1, 0, Math.PI * 2); ctx.stroke();
      }
    }

    drawAim(ctx, v, ui, noLine) {
      if (v.phase !== 'aim' || ui.targeting) return;
      let x = null;
      const cur = v.players[v.turn];
      if (ui.canAim && ui.aimX != null && !ui.targeting) x = ui.aimX;
      else if (v.aims && v.aims[v.turn] != null) x = v.aims[v.turn];
      if (x == null) return;
      const pend = cur.pending || {};
      let r = 0.5 * (pend.grow ? 1.5 : 1) * (pend.shrink ? 0.5 : 1);
      x = Math.max(r, Math.min(v.cols - r, x));
      const y = -r - 0.3;
      // Trait de visée, retiré pendant la Nausée et les Ténèbres pour qu'on ne puisse plus viser à coup sûr.
      if (!noLine) {
        ctx.strokeStyle = 'rgba(255,255,255,.18)';
        ctx.lineWidth = 0.04;
        ctx.setLineDash([0.1, 0.16]);
        ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, v.rows); ctx.stroke();
        ctx.setLineDash([]);
      }
      const bob = Math.sin(this.t * 4) * 0.04;
      if (pend.bomb) {
        ctx.fillStyle = '#1b1e30'; ctx.beginPath(); ctx.arc(x, y + bob, r, 0, Math.PI * 2); ctx.fill();
        ctx.font = `${r}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💣', x, y + bob);
      } else if (this.blind) {
        const k = v.turnCount + 1;
        GM.drawToken(ctx, x, y + bob, r, GM.COLORS[Math.floor(hash(this.blind, -k) * GM.COLORS.length)], GM.SYMBOLS[Math.floor(hash(-k, this.blind) * GM.SYMBOLS.length)], 0.85);
      } else GM.drawToken(ctx, x, y + bob, r, cur.color, GM.symOf(v, v.turn), 0.85);
    }

    drawPreview(ctx, v, ui) {
      const pv = ui.preview;
      if (!pv || v.phase !== 'aim') return;
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      for (const pt of pv.path) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 0.04, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,.6)';
      ctx.lineWidth = 0.04;
      ctx.setLineDash([0.08, 0.08]);
      ctx.beginPath(); ctx.arc(pv.aim, -pv.r0 - 0.3, pv.r0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      if (pv.gone) return;
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.2 * Math.sin(this.t * 5);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.06;
      ctx.setLineDash([0.14, 0.1]);
      ctx.beginPath(); ctx.arc(pv.x, pv.y, pv.r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `${pv.r * 1.1}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👻', pv.x, pv.y);
      ctx.restore();
    }

    hitToken(v, wx, wy) {
      let best = null, bd = Infinity;
      for (const a of v.bodies) {
        const b = GM.bodyFromSnap(a);
        if (b.kind !== 'token' || b.owner < 0) continue;
        const d = Math.hypot(b.x - wx, b.y - wy);
        if (d < b.r && d < bd) { bd = d; best = b; }
      }
      return best;
    }
  }

  GM.Renderer = Renderer;
})();
