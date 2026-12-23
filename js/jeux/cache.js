/* Cache-Objets : les uns se déguisent en objets du grenier, les autres les cherchent. Vue 2D de dessus ou 3D. Habillage : grenier en bois et lumière dorée. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, TAU = 6.2832;
  const TAILLES = { petite: [18, 12, 30], moyenne: [24, 16, 52], grande: [32, 20, 84] };
  const NOMS = ['Caisse', 'Chaise', 'Plante', 'Tonneau', 'Lampe', 'Pile de livres'];
  const RAYON = [0.55, 0.45, 0.45, 0.5, 0.35, 0.4], R = 0.38;
  /* Modèles 3D : boîtes [x, y, z, largeur, profondeur, hauteur, couleur], centrées en x et y. */
  const MOD = [
    [[0, 0, 0, 0.9, 0.9, 0.85, '#b07d48'], [0, 0, 0.32, 0.96, 0.96, 0.14, '#7a4f2a']],
    [[0, 0, 0.45, 0.7, 0.7, 0.1, '#a44a3f'], [-0.3, 0, 0.55, 0.1, 0.7, 0.65, '#a44a3f'], [0.26, 0.26, 0, 0.09, 0.09, 0.45, '#6b3029'], [-0.26, 0.26, 0, 0.09, 0.09, 0.45, '#6b3029'], [0.26, -0.26, 0, 0.09, 0.09, 0.45, '#6b3029'], [-0.26, -0.26, 0, 0.09, 0.09, 0.45, '#6b3029']],
    [[0, 0, 0, 0.45, 0.45, 0.4, '#c8663c'], [0, 0, 0.4, 0.75, 0.75, 0.35, '#3f8f4f'], [0.05, 0.05, 0.75, 0.5, 0.5, 0.35, '#57a85f'], [-0.05, 0, 1.1, 0.25, 0.25, 0.22, '#6fc16f']],
    [[0, 0, 0, 0.72, 0.72, 1.1, '#8d5b3a'], [0, 0, 0.18, 0.8, 0.8, 0.1, '#4a4e58'], [0, 0, 0.82, 0.8, 0.8, 0.1, '#4a4e58']],
    [[0, 0, 0, 0.45, 0.45, 0.08, '#3d405b'], [0, 0, 0.08, 0.08, 0.08, 1.15, '#3d405b'], [0, 0, 1.2, 0.6, 0.6, 0.4, '#ffd97d']],
    [[0, 0, 0, 0.72, 0.56, 0.16, '#3a6ea5'], [0.03, 0, 0.16, 0.66, 0.52, 0.14, '#e8d8b0'], [-0.02, 0.02, 0.3, 0.6, 0.5, 0.16, '#9b2f4a'], [0, 0, 0.46, 0.52, 0.42, 0.12, '#4f8a6a']],
  ];
  /** Même graine chez tous : les vrais objets ne voyagent pas sur le réseau. [x, y, type, angle] */
  function grenier(seed, taille) {
    const [W, H, n] = TAILLES[taille], r = U.seeded(seed), l = [];
    for (let k = 0; k < 2000 && l.length < n; k++) { const x = 1 + r() * (W - 2), y = 1 + r() * (H - 2), ty = Math.floor(r() * 6); if (Math.hypot(x - W / 2, y - H / 2) > 2.6 && l.every((o) => Math.hypot(x - o[0], y - o[1]) > 1.5)) l.push([x, y, ty, Math.floor(r() * 8) * 0.785]); }
    return { W, H, l };
  }
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.seed = U.int(1, 1e6); this.m = grenier(this.seed, c.mapSize); this.ph = 'cache'; this.tm = c.hideTime; this.pts = 0;
      const { W, H, l } = this.m;
      let cherche = P.map((p, i) => i).filter((i) => P[i].team === 0); if (!cherche.length) cherche = [0]; if (cherche.length === P.length && P.length > 1) cherche = [0];
      this.s = P.map((p, i) => ({ i, c: cherche.includes(i) ? 1 : 0, x: W / 2 + Math.cos(i) * 1.4, y: H / 2 + Math.sin(i) * 1.4, a: 0, rot: 0, ty: U.pick(l)[2], cd: 0, mv: 0, but: null, re: 0, vu: 0 }));
    }
    objets() { return this.m.l; }
    /** Ce que vise un chercheur : le premier objet ou joueur caché devant lui. */
    cible(s) {
      let b = null, bd = 1.9;
      const tester = (x, y, o) => { const d = Math.hypot(x - s.x, y - s.y); if (d < bd && (d < 0.7 || Math.abs(U.dang(s.a, Math.atan2(y - s.y, x - s.x))) < 0.6)) { bd = d; b = o; } };
      for (const o of this.m.l) tester(o[0], o[1], { fixe: o });
      for (const q of this.s) if (!q.c && !this.P[q.i].out) tester(q.x, q.y, { joueur: q });
      return b;
    }
    fouiller(s) {
      if (s.cd > 0 || this.ph !== 'cherche') return; s.cd = 0.8; const t = this.cible(s); this.ev('tock', s.x, s.y, s.i);
      if (!t) return;
      if (t.fixe) { s.cd = 2; this.sc[s.i] = Math.max(0, this.sc[s.i] - 1); this.ev('bad', t.fixe[0], t.fixe[1], s.i); return; }
      const q = t.joueur; this.sc[s.i] += 10; this.ev('boom', q.x, q.y); this.say(`${this.P[s.i].name} a démasqué ${this.P[q.i].name} (${NOMS[q.ty].toLowerCase()})`);
      q.c = 2; if (this.cfg.renfort) { q.c = 1; q.cd = 3; q.but = null; }
      this.verifier();
    }
    verifier() {
      if (this.over) return;
      if (!this.s.some((q) => !q.c && !this.P[q.i].out)) this.finish('Les chercheurs ont tout trouvé !');
      else if (!this.s.some((q) => q.c === 1 && !this.P[q.i].out)) this.finish('Plus de chercheurs : les objets gagnent !');
    }
    deguiser(s) { let b = null, bd = 2.2; for (const o of this.m.l) { const d = Math.hypot(o[0] - s.x, o[1] - s.y); if (d < bd) { bd = d; b = o; } } if (b) { s.ty = b[2]; s.rot = b[3]; this.ev('pop', s.x, s.y, s.i); } }
    input(i, a) {
      const s = this.s[i]; if (s.c === 2) return;
      if (a.t === 'a' && U.num(a.a)) s.a = a.a % TAU;
      if (a.t === 'f') { if (U.num(a.a)) s.a = a.a % TAU; if (s.c) this.fouiller(s); else this.deguiser(s); }
      if (a.t === 'e' && !s.c) { s.rot = (s.rot + 0.785) % TAU; this.ev('tick', s.x, s.y, s.i); }
    }
    pousser(s, dx, dy, v) {
      const { W, H, l } = this.m; s.x = U.clamp(s.x + dx * v, R, W - R); s.y = U.clamp(s.y + dy * v, R, H - R);
      for (const o of l) { const ex = s.x - o[0], ey = s.y - o[1], d = Math.hypot(ex, ey) || 1, min = R * 0.7 + RAYON[o[2]]; if (d < min) { s.x = U.clamp(o[0] + (ex / d) * min, R, W - R); s.y = U.clamp(o[1] + (ey / d) * min, R, H - R); } }
    }
    robot(s, dt) {
      s.re -= dt; const lv = this.cfg.bot;
      if (!s.c) {
        if (!s.but || (this.ph === 'cherche' && s.re <= 0 && Math.random() < [0.5, 0.2, 0.08][lv])) { const o = U.pick(this.m.l), a = U.rnd(0, TAU); s.but = { x: U.clamp(o[0] + Math.cos(a) * 1.2, R, this.m.W - R), y: U.clamp(o[1] + Math.sin(a) * 1.2, R, this.m.H - R), o, t: 6 }; s.ty = o[2]; s.rot = o[3]; }
        if (s.re <= 0) s.re = U.rnd(9, 16);
      } else {
        if (this.ph === 'cache') return [0, 0];
        if (!s.but) {
          const caches = this.s.filter((q) => !q.c && !this.P[q.i].out), bouge = caches.find((q) => q.mv > 0 && Math.hypot(q.x - s.x, q.y - s.y) < [2, 3.5, 5][lv]);
          const q = bouge || (Math.random() < [0.01, 0.03, 0.06][lv] ? U.pick(caches) : null), o = q ? null : U.pick(this.m.l);
          s.but = q ? { q, t: 9 } : { x: o[0], y: o[1], o, t: 7 };
        }
      }
      const b = s.but; if (b.q) { if (b.q.c) { s.but = null; return [0, 0]; } b.x = b.q.x; b.y = b.q.y; }
      b.t -= dt; const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy) || 1;
      if (s.c && d < 1.4) { s.a = Math.atan2(dy, dx); if (s.cd <= 0) { if (b.q || Math.random() < [0.3, 0.18, 0.1][lv]) this.fouiller(s); s.but = null; s.cd = Math.max(s.cd, [3, 2.2, 1.5][lv]); } return [0, 0]; }
      if (b.t <= 0) { if (s.c) s.but = null; return [0, 0]; }
      if (!s.c && d < 0.25) return [0, 0];
      let x = dx / d, y = dy / d;
      for (const o of this.m.l) { const ex = s.x - o[0], ey = s.y - o[1], e = Math.hypot(ex, ey) || 1; if (e < 1.3 && o !== b.o) { x += (ex / e) * 0.7 - (ey / e) * 0.6; y += (ey / e) * 0.7 + (ex / e) * 0.6; } }
      const n = Math.hypot(x, y) || 1; return [x / n, y / n];
    }
    step(dt) {
      this.tm -= dt; const caches = this.s.filter((q) => !q.c && !this.P[q.i].out).length;
      this.info = this.ph === 'cache' ? `Cachez-vous ! ${Math.max(0, Math.ceil(this.tm))} s` : `${Math.max(0, Math.ceil(this.tm))} s · ${caches} objet(s) à trouver`;
      if (this.tm <= 0) {
        if (this.ph === 'cache') { this.ph = 'cherche'; this.tm = this.cfg.duration; this.ev('win'); this.say('Les chercheurs sont lâchés !'); }
        else { for (const q of this.s) if (!q.c && !this.P[q.i].out) this.sc[q.i] += 10; return this.finish('Temps écoulé : les objets gagnent !'); }
      }
      this.pts += dt; if (this.ph === 'cherche' && this.pts >= 5) { this.pts = 0; for (const q of this.s) if (!q.c && !this.P[q.i].out) this.sc[q.i] += 1; }
      for (const s of this.s) {
        if (this.P[s.i].out || s.c === 2) continue; s.cd = Math.max(0, s.cd - dt); s.mv = Math.max(0, s.mv - dt);
        if (s.c === 1 && this.ph === 'cache') continue;
        let dx, dy;
        if (this.bot(s.i)) { [dx, dy] = this.robot(s, dt); if (dx || dy) s.a = Math.atan2(dy, dx); }
        else {
          [dx, dy] = U.dir(this.P[s.i].k);
          // en 3D, les flèches suivent le regard
          if (this.cfg.vue === '3d') { const av = -dy, co = dx; dx = Math.cos(s.a) * av - Math.sin(s.a) * co; dy = Math.sin(s.a) * av + Math.cos(s.a) * co; }
          else if (dx || dy) s.a = Math.atan2(dy, dx);
        }
        if (dx || dy) { if (!s.c) s.mv = 0.6; this.pousser(s, dx, dy, (s.c ? 4.2 : 3.4) * dt); }
      }
    }
    drop() { this.verifier(); }
    view(i) {
      const me = i >= 0 ? this.s[i] : null, noir = this.ph === 'cache' && me && me.c === 1, vivant = (q) => !this.P[q.i].out && q.c !== 2;
      return { sd: this.seed, sz: this.cfg.mapSize, v3: this.cfg.vue === '3d' ? 1 : 0, ph: this.ph, tm: Math.max(0, Math.ceil(this.tm)), noir: noir ? 1 : 0,
        ch: this.s.filter((q) => q.c === 1 && vivant(q)).map((q) => ({ i: q.i, x: U.r2(q.x), y: U.r2(q.y), a: U.r2(q.a) })),
        o: noir ? [] : this.s.filter((q) => !q.c && vivant(q)).map((q) => ({ x: U.r2(q.x), y: U.r2(q.y), t: q.ty, r: U.r2(q.rot), moi: q.i === i ? 1 : 0 })),
        moi: me ? { c: me.c, t: me.ty, x: U.r2(me.x), y: U.r2(me.y), a: U.r2(me.a) } : null };
    }
  }

  /* ---------- Vue de dessus ---------- */
  function objet2d(c, t, x, y, a, s) {
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(30,15,5,.3)'; c.beginPath(); c.ellipse(s * 0.1, s * 0.14, s * RAYON[t] * 1.05, s * RAYON[t] * 0.9, 0, 0, TAU); c.fill(); c.rotate(a);
    for (const [bx, by, , w, d, , col] of MOD[t]) { c.fillStyle = col; if (t === 2 || t === 3 || t === 4) U.circ(c, bx * s, by * s, (w * s) / 2); else { c.beginPath(); c.rect((bx - w / 2) * s, (by - d / 2) * s, w * s, d * s); } c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke(); }
    c.restore();
  }
  /* ---------- Vue 3D : petit moteur WebGL maison (faces pleines ombrées d'avance) ---------- */
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  /** Boîte tournée de « a » autour de (px, py). */
  function boite(v, px, py, a, x, y, z, w, d, h, col) {
    const ca = Math.cos(a), sa = Math.sin(a), k = rgb(col);
    const p = (i, j, l) => { const X = x + (i - 0.5) * w, Y = y + (j - 0.5) * d; return [px + X * ca - Y * sa, py + X * sa + Y * ca, z + l * h]; };
    for (const [f, q] of [[1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0.82, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [0.68, [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]]], [0.74, [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]], [0.6, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]]) {
      const P = q.map((e) => p(...e)); for (const n of [0, 1, 2, 0, 2, 3]) v.push(P[n][0], P[n][1], P[n][2], k[0] * f, k[1] * f, k[2] * f);
    }
  }
  const objet3d = (v, t, x, y, a) => { for (const [bx, by, z, w, d, h, col] of MOD[t]) boite(v, x, y, a, bx, by, z, w, d, h, col); };
  function decor(m) {
    const v = [], { W, H } = m;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y += 4) boite(v, 0, 0, 0, x + 0.5, y + 2, -0.1, 0.98, Math.min(3.98, H - y), 0.1, (x + y / 4) % 2 ? '#c99a66' : '#bb8a58');
    for (const [x, y, w, d] of [[W / 2, -0.15, W + 0.6, 0.3], [W / 2, H + 0.15, W + 0.6, 0.3], [-0.15, H / 2, 0.3, H], [W + 0.15, H / 2, 0.3, H]]) { boite(v, 0, 0, 0, x, y, 0, w, d, 3, '#e3c9a0'); boite(v, 0, 0, 0, x, y, 3, w + 0.05, d + 0.05, 0.25, '#6b4a2f'); }
    for (const [x, y, t, a] of m.l) objet3d(v, t, x, y, a);
    return v;
  }
  function moteur(avant) {
    const cv = document.createElement('canvas'); cv.className = 'gl'; const gl = cv.getContext('webgl', { alpha: false, antialias: true }); if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec3 c;uniform mat4 M;varying vec3 k;void main(){gl_Position=M*vec4(p,1.);float d=gl_Position.w;k=mix(c,vec3(.16,.1,.08),clamp((d-8.)/34.,0.,.75));}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 k;void main(){gl_FragColor=vec4(k,1.);}'));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    const M = gl.getUniformLocation(p, 'M'), ap = gl.getAttribLocation(p, 'p'), ac = gl.getAttribLocation(p, 'c'), fixe = gl.createBuffer(), vif = gl.createBuffer(); let n = 0;
    avant.before(cv); gl.enable(gl.DEPTH_TEST); gl.enableVertexAttribArray(ap); gl.enableVertexAttribArray(ac);
    const envoyer = (b, v, usage) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), usage); };
    const tracer = (b, nb) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(ap, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(ac, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, nb); };
    return {
      cv,
      decor(v) { n = v.length / 6; envoyer(fixe, v, gl.STATIC_DRAW); },
      dessiner(w, h, oeil, a, t, v) {
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h); gl.clearColor(0.16, 0.1, 0.08, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const fy = 1 / Math.tan(0.6), fx = fy * (h / w), N = 0.08, F = 90, A = (F + N) / (F - N), B = (-2 * F * N) / (F - N);
        const d = [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)], r = [-Math.sin(a), Math.cos(a), 0], u = [-Math.cos(a) * Math.sin(t), -Math.sin(a) * Math.sin(t), Math.cos(t)];
        const dot = (q) => -(q[0] * oeil[0] + q[1] * oeil[1] + q[2] * oeil[2]);
        gl.uniformMatrix4fv(M, false, new Float32Array([r[0] * fx, u[0] * fy, d[0] * A, d[0], r[1] * fx, u[1] * fy, d[1] * A, d[1], r[2] * fx, u[2] * fy, d[2] * A, d[2], dot(r) * fx, dot(u) * fy, dot(d) * A + B, dot(d)]));
        tracer(fixe, n); envoyer(vif, v, gl.DYNAMIC_DRAW); tracer(vif, v.length / 6);
      },
      fermer() { cv.remove(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
  }

  GM.engine('cache', {
    create: (c, P) => new G(c, P), lerp: ['ch', 'o'], jump: 3, hud: 'left', perPlayer: true, pads: 'UDLRFE', tlabel: { F: 'Fouiller / Copier', E: 'Tourner' }, board: ['mapSize', 'vue'],
    keys: '{MOVE} : se déplacer. Objet : {F} copie l’objet voisin, {E} pivote. Chercheur : {F} ou clic pour fouiller. En 3D, la souris tourne le regard',
    theme: { bg: '#2a1a14', fg: '#fff1d6', ac: '#ffb454', panel: 'rgba(52,32,22,.93)', font: "'Fredoka',sans-serif", gfont: 'Fredoka:wght@500;700', rad: '12px' },
    client(C) {
      let m = null, cle = '', gl = null, sansGl = false, yaw = 0, pitch = -0.1, envoi = 0, dernier = null, v3 = false, moiC = 0;
      const souris = (e) => { if (document.pointerLockElement !== C.cv) return; yaw = (yaw + e.movementX * 0.0025) % TAU; pitch = U.clamp(pitch - e.movementY * 0.0022, -0.9, 0.7); };
      addEventListener('mousemove', souris);
      const agir = () => C.send(v3 ? { t: 'f', a: yaw } : { t: 'f' });
      return {
        close() { removeEventListener('mousemove', souris); if (gl) gl.fermer(); gl = null; },
        key(k, e) { if (e.repeat) return; if (k === 'F') agir(); if (k === 'E') C.send({ t: 'e' }); },
        press(x, y, b, e) {
          if (v3) { if (e.pointerType === 'touch') { dernier = [C.mx, C.my]; return; } if (document.pointerLockElement !== C.cv) { const r = C.cv.requestPointerLock && C.cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); return; } agir(); }
          else if (moiC === 1 && C.v.moi) C.send({ t: 'f', a: Math.atan2(y / 40 - C.v.moi.y, x / 40 - C.v.moi.x) });
        },
        moved(x, y, e) { if (!v3 || e.pointerType !== 'touch' || !C.down || !dernier) return; yaw += (C.mx - dernier[0]) * 0.008; pitch = U.clamp(pitch - (C.my - dernier[1]) * 0.005, -0.9, 0.7); dernier = [C.mx, C.my]; },
        draw(c, w, h, g, dt) {
          const k = g.sd + g.sz; if (k !== cle) { cle = k; m = grenier(g.sd, g.sz); if (gl) gl.decor(decor(m)); yaw = g.moi ? g.moi.a : 0; }
          v3 = !!g.v3 && !sansGl; moiC = g.moi ? g.moi.c : 0;
          if (v3 && !gl) { gl = moteur(C.cv); if (!gl) { sansGl = true; v3 = false; } else gl.decor(decor(m)); }
          if (gl) gl.cv.hidden = !v3 || !!g.noir;
          c.clearRect(0, 0, w, h);
          if (g.noir) { c.fillStyle = '#140b07'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff1d6'; c.textAlign = 'center'; c.font = '700 26px Fredoka,sans-serif'; c.fillText('Ferme les yeux et compte…', w / 2, h / 2 - 20); c.font = '700 64px Fredoka,sans-serif'; c.fillStyle = '#ffb454'; c.fillText(g.tm, w / 2, h / 2 + 56); return; }
          if (v3) {
            const moi = g.moi && g.moi.c !== 2 ? g.moi : null, suivi = moi || g.ch[0] || { x: m.W / 2, y: m.H / 2, a: 0, c: 0 };
            envoi += dt; if (moi && envoi > 0.05) { envoi = 0; C.send({ t: 'a', a: U.r2(yaw) }); }
            const v = [];
            for (const p of g.ch) { if (moi && p.i === C.me) continue; const col = C.P[p.i].color; boite(v, p.x, p.y, p.a, 0, 0, 0, 0.4, 0.5, 0.5, '#3d405b'); boite(v, p.x, p.y, p.a, 0, 0, 0.5, 0.5, 0.66, 0.7, col); boite(v, p.x, p.y, p.a, 0, 0, 1.2, 0.46, 0.46, 0.44, '#f2cfae'); boite(v, p.x, p.y, p.a, 0.24, 0.1, 1.42, 0.03, 0.09, 0.09, '#222222'); boite(v, p.x, p.y, p.a, 0.24, -0.1, 1.42, 0.03, 0.09, 0.09, '#222222'); boite(v, p.x, p.y, p.a, 0.02, 0, 1.64, 0.56, 0.56, 0.14, col); boite(v, p.x, p.y, p.a, 0.4, 0.34, 0.8, 0.34, 0.1, 0.1, '#ffd97d'); }
            for (const o of g.o) objet3d(v, o.t, o.x, o.y, o.r);
            let oeil, t = pitch;
            if (moi && moi.c === 1) { const moiL = g.ch.find((p) => p.i === C.me) || moi; oeil = [moiL.x, moiL.y, 1.5]; }
            else { const q = g.o.find((o) => o.moi) || suivi, a = moi ? yaw : suivi.a; t = moi ? Math.min(0.1, pitch) - 0.25 : -0.4; oeil = [U.clamp(q.x - Math.cos(a) * 3.2, 0.2, m.W - 0.2), U.clamp(q.y - Math.sin(a) * 3.2, 0.2, m.H - 0.2), U.clamp(1.2 - Math.sin(t) * 3.2, 0.5, 3.4)]; }
            const d = Math.min(1.5, window.devicePixelRatio || 1);
            gl.dessiner(Math.round(w * d), Math.round(h * d), oeil, moi ? yaw : suivi.a, t, v);
            if (moi && moi.c === 1) { c.strokeStyle = '#fff1d6'; c.lineWidth = 2; U.circ(c, w / 2, h / 2, 7); c.stroke(); }
            c.fillStyle = '#fff1d6'; c.textAlign = 'center'; c.font = '700 15px Fredoka,sans-serif';
            if (moi) c.fillText(moi.c ? 'Chercheur : vise un objet suspect et fouille' : `Tu es : ${NOMS[moi.t]}`, w / 2, 58);
            if (moi && !C.touch && document.pointerLockElement !== C.cv) c.fillText('Clique pour prendre la souris', w / 2, h / 2 + 40);
            return;
          }
          const S = 40; c.fillStyle = '#2a1a14'; c.fillRect(0, 0, w, h); C.fit(c, m.W * S, m.H * S);
          c.fillStyle = '#c99a66'; c.fillRect(0, 0, m.W * S, m.H * S); c.fillStyle = '#bb8a58'; for (let x = 0; x < m.W; x += 2) c.fillRect(x * S, 0, S, m.H * S); c.strokeStyle = 'rgba(70,40,15,.35)'; c.lineWidth = 1; for (let y = 2; y < m.H; y += 4) { c.beginPath(); c.moveTo(0, y * S); c.lineTo(m.W * S, y * S); c.stroke(); } c.strokeStyle = '#6b4a2f'; c.lineWidth = 8; c.strokeRect(-4, -4, m.W * S + 8, m.H * S + 8);
          for (const [x, y, t, a] of m.l) objet2d(c, t, x * S, y * S, a, S);
          for (const o of g.o) { objet2d(c, o.t, o.x * S, o.y * S, o.r, S); if (o.moi) { c.strokeStyle = C.P[C.me].color; c.lineWidth = 2; c.setLineDash([5, 4]); U.circ(c, o.x * S, o.y * S, S * 0.65); c.stroke(); c.setLineDash([]); } }
          for (const p of g.ch) {
            const x = p.x * S, y = p.y * S, col = C.P[p.i].color; c.fillStyle = 'rgba(255,230,160,.18)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 1.9 * S, p.a - 0.6, p.a + 0.6); c.fill();
            c.fillStyle = col; U.circ(c, x, y, 15); c.fill(); c.strokeStyle = p.i === C.me ? '#fff' : 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#f2cfae'; U.circ(c, x + Math.cos(p.a) * 5, y + Math.sin(p.a) * 5, 8); c.fill(); c.fillStyle = '#222'; for (const s of [-0.5, 0.5]) { U.circ(c, x + Math.cos(p.a + s) * 11, y + Math.sin(p.a + s) * 11, 2); c.fill(); }
            c.font = '700 13px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(C.P[p.i].name, x, y - 21);
          }
        },
      };
    },
  });
})();
