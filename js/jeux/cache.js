/* Cache-Objets : les uns se déguisent en objets du décor, les autres les cherchent. Vue 2D de dessus ou 3D. Cartes communes aux deux vues dans cache-cartes.js, modèles en petits cubes dans cache-voxels.js. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, TAU = 6.2832, { NOMS, RAYON, PASSE, monter, coupe, grille, champ, suivre } = GM.CC;
  const R = 0.27, VITE = 4.2;
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.seed = U.int(1, 1e6); this.m = monter(c.map, this.seed, c.variante, c.perso); this.G = grille(this.m, R + 0.05); this.ph = 'cache'; this.tm = c.hideTime; this.pts = 0; this.say(`Carte : ${this.m.nom}`);
      const { l, s: dep } = this.m;
      let cherche = P.map((p, i) => i).filter((i) => P[i].team === 0); if (!cherche.length) cherche = [0]; if (cherche.length === P.length && P.length > 1) cherche = [0];
      this.s = P.map((p, i) => ({ i, c: cherche.includes(i) ? 1 : 0, x: dep[0] + Math.cos(i * 2.4) * 0.25 * Math.sqrt(i), y: dep[1] + Math.sin(i * 2.4) * 0.25 * Math.sqrt(i), a: 0, rot: 0, ty: U.pick(l)[2], cd: 0, mv: 0, but: null, re: 0, vu: 0 }));
    }
    /** Ce que vise un chercheur : le premier objet ou joueur caché devant lui. */
    cible(s) {
      let b = null, bd = 1.9;
      const tester = (x, y, o) => { const d = Math.hypot(x - s.x, y - s.y); if (d < bd && !coupe(this.m, s.x, s.y, x, y) && (d < 0.7 || Math.abs(U.dang(s.a, Math.atan2(y - s.y, x - s.x))) < 0.6)) { bd = d; b = o; } };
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
      const { W, H, l, durs } = this.m; s.x += dx * v; s.y += dy * v;
      for (let n = 0; n < 2; n++) {
        for (const o of l) { if (PASSE.includes(o[2])) continue; const ex = s.x - o[0], ey = s.y - o[1], d = Math.hypot(ex, ey) || 1, min = R + RAYON[o[2]]; if (d < min) { s.x = o[0] + (ex / d) * min; s.y = o[1] + (ey / d) * min; } }
        for (const [, a, b, w, h] of durs) {
          const px = U.clamp(s.x, a, a + w), py = U.clamp(s.y, b, b + h), ex = s.x - px, ey = s.y - py, d = Math.hypot(ex, ey);
          if (d >= R) continue;
          if (d > 1e-6) { s.x = px + (ex / d) * R; s.y = py + (ey / d) * R; } else { const c = [s.x - a, a + w - s.x, s.y - b, b + h - s.y], k = c.indexOf(Math.min(...c)); if (k === 0) s.x = a - R; else if (k === 1) s.x = a + w + R; else if (k === 2) s.y = b - R; else s.y = b + h + R; }
        }
        s.x = U.clamp(s.x, R, W - R); s.y = U.clamp(s.y, R, H - R);
      }
    }
    /** Le bot part vers (x, y) en contournant les meubles. */
    aller(s, x, y, plus) { s.but = Object.assign({ x, y, D: champ(this.G, x, y), t: 16 }, plus); s.im = 0; }
    robot(s, dt) {
      s.re -= dt; const lv = this.cfg.bot, m = this.m;
      if (!s.c) {
        if (!s.but || (this.ph === 'cherche' && s.re <= 0 && Math.random() < [0.5, 0.2, 0.08][lv])) {
          // une place laissée vide par la variante est une cachette parfaite ; sinon, on se glisse à côté d'un objet semblable
          const pris = this.s.filter((q) => q !== s && q.but).map((q) => q.but), libres = m.vides.filter((o) => !pris.some((b) => b.o === o)), o = libres.length && Math.random() < 0.6 ? U.pick(libres) : U.pick(m.l);
          if (libres.includes(o)) this.aller(s, o[0], o[1], { o, pile: 1 }); else { const a = U.rnd(0, TAU), k = GM.CC.pres(this.G, o[0] + Math.cos(a) * 1.1, o[1] + Math.sin(a) * 1.1); this.aller(s, ((k % this.G.nx) + 0.5) * GM.CC.P, (Math.floor(k / this.G.nx) + 0.5) * GM.CC.P, { o }); }
          s.ty = o[2]; s.rot = ((o[3] % TAU) + TAU) % TAU;
        }
        if (s.re <= 0) s.re = U.rnd(9, 16);
      } else {
        if (this.ph === 'cache') return [0, 0];
        if (!s.but) {
          const caches = this.s.filter((q) => !q.c && !this.P[q.i].out), bouge = caches.find((q) => q.mv > 0 && Math.hypot(q.x - s.x, q.y - s.y) < [2, 3.5, 5][lv] && !coupe(m, s.x, s.y, q.x, q.y));
          const q = bouge || (Math.random() < [0.01, 0.03, 0.06][lv] ? U.pick(caches) : null);
          // le plus souvent, il fouille le coin où il se trouve avant de traverser la carte
          let o = null; if (!q) { const l = U.shuffle(m.l.slice()).slice(0, 5); o = l.sort((a, b) => Math.hypot(a[0] - s.x, a[1] - s.y) - Math.hypot(b[0] - s.x, b[1] - s.y))[Math.random() < 0.7 ? 0 : 4]; }
          if (q) this.aller(s, q.x, q.y, { q, maj: 0.5 }); else this.aller(s, o[0], o[1], { o });
        }
      }
      const b = s.but;
      if (b.q) { if (b.q.c || this.P[b.q.i].out) { s.but = null; return [0, 0]; } b.x = b.q.x; b.y = b.q.y; if ((b.maj -= dt) <= 0) { b.maj = 0.5; b.D = champ(this.G, b.x, b.y); } }
      if (b.fini) return [0, 0];
      b.t -= dt; const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy) || 1;
      if (s.c && d < 1.6 && !coupe(m, s.x, s.y, b.x, b.y)) { s.a = Math.atan2(dy, dx); if (s.cd <= 0) { if (b.q || Math.random() < [0.3, 0.18, 0.1][lv]) this.fouiller(s); s.but = null; s.cd = Math.max(s.cd, [2.4, 1.7, 1.1][lv]); } return [0, 0]; }
      // plus d'une seconde sans avancer, ou trop long : on renonce au lieu de pousser contre un meuble
      if ((s.im += dt) > 1) { s.im = 0; if (Math.hypot(s.x - (s.px ?? -9), s.y - (s.py ?? -9)) < 0.3) b.t = 0; s.px = s.x; s.py = s.y; }
      if (b.t <= 0) { if (s.c) s.but = null; else b.fini = 1; return [0, 0]; }
      if (!s.c && d < 0.08) { b.fini = 1; return [0, 0]; }
      const v = suivre(this.G, b.D, s.x, s.y);
      return v || (d < 0.05 ? [0, 0] : [(dx / d) * Math.min(1, d * 8), (dy / d) * Math.min(1, d * 8)]);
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
        if (dx || dy) { if (!s.c) s.mv = 0.6; this.pousser(s, dx, dy, VITE * (s.c ? 1 : this.ph === 'cache' ? 0.85 : this.cfg.vitObj) * dt); }
      }
    }
    drop() { this.verifier(); }
    view(i) {
      const me = i >= 0 ? this.s[i] : null, noir = this.ph === 'cache' && me && me.c === 1, vivant = (q) => !this.P[q.i].out && q.c !== 2;
      return { sd: this.seed, map: this.cfg.map, va: this.cfg.variante ? 1 : 0, v3: this.cfg.vue === '3d' ? 1 : 0, ph: this.ph, tm: Math.max(0, Math.ceil(this.tm)), noir: noir ? 1 : 0,
        ch: this.s.filter((q) => q.c === 1 && vivant(q)).map((q) => ({ i: q.i, x: U.r2(q.x), y: U.r2(q.y), a: U.r2(q.a) })),
        o: noir ? [] : this.s.filter((q) => !q.c && vivant(q)).map((q) => ({ x: U.r2(q.x), y: U.r2(q.y), t: q.ty, r: U.r2(q.rot), moi: q.i === i ? 1 : 0 })),
        moi: me ? { c: me.c, t: me.ty, x: U.r2(me.x), y: U.r2(me.y), a: U.r2(me.a) } : null };
    }
  }

  /* ---------- Vue de dessus : vignettes tirées des modèles, triées du fond vers l'avant ---------- */
  const MURH = 0.9, CRAN = 64; // hauteur dessinée du mur du fond ; angles arrondis pour garder les vignettes en mémoire
  const cale = (v) => Math.round(v * 32) / 32, modele = ([g, , , w, d], n, id) => `${g},${w},${d},${['etagere', 'rack', 'vitrine', 'etal'].includes(g) ? n % 2 : 0},${id}`;
  const vus = new Map(), garde = (k, f) => { let v = vus.get(k); if (!v) { if (vus.size > 900) vus.clear(); vus.set(k, (v = f())); } return v; };
  const cran = (a) => ((Math.round((a / TAU) * CRAN) % CRAN) + CRAN) % CRAN;
  const vObjet = (t, a) => { const q = cran(a); return garde(`o${t},${q}`, () => GM.CV.vignette(GM.CV.objet(t), (q / CRAN) * TAU, 0.28)); };
  const vPerso = (map, i, col, pose, a) => { const q = cran(a) >> 1; return garde(`p${map},${i},${col},${pose},${q}`, () => GM.CV.vignette(garde(`m${map},${i},${col},${pose}`, () => GM.CV.perso(i, col, pose, map)), (q / CRAN) * 2 * TAU, 0.62)); };
  const poser = (c, v, x, y, S, im = v.im) => c.drawImage(im, (cale(x) + v.x) * S, (cale(y) + v.y) * S, v.w * S, v.h * S);
  /** Sol peint avec les tapis et les ombres, mur du fond, et liste des meubles et objets fixes. */
  function plan(m, id) {
    const CV = GM.CV, so = CV.sol(m, id), S = 64, fixes = [];
    const fond = CV.image(so.w, so.h, so.px), c = fond.getContext('2d'), k = 96 / Math.round(MURH * 32);
    m.d.forEach((q, n) => { const [g, x, y, w, d] = q, plat = g === 'tapis', tall = m.hauts.includes(q), v = garde(modele(q, n, id), () => CV.vignette(CV.meuble(g, w, d, n % 2, id, true), 0, tall ? 0.19 : 0.28)), cx = x + w / 2, cy = y + d / 2; if (plat) poser(c, v, cx, cy, S); else fixes.push({ v, x: cx, y: cy, k: y + d }); });
    for (const [x, y, t, a] of m.l) fixes.push({ v: vObjet(t, a), x, y, k: PASSE.includes(t) ? y - 0.3 : y });
    for (const f of fixes) poser(c, f.v, f.x, f.y, S, f.v.om);
    const L = so.w, mur = CV.pixels(L, Math.round(MURH * 32), (x, y) => { let r = 0, g = 0, b = 0, n = 0; for (let j = Math.floor(y * k); j < (y + 1) * k; j++) { const p = CV.paroi(id, x, j, 96, L, 0); r += p >> 16; g += (p >> 8) & 255; b += p & 255; n++; } return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n); });
    return { fond, mur: CV.image(mur.w, mur.h, mur.px), fixes: fixes.sort((a, b) => a.k - b.k) };
  }
  // Pour l'éditeur de carte : mêmes images que dans la partie
  GM.CC.vue = { vObjet, vMeuble: (q, id) => garde(modele(q, 0, id), () => GM.CV.vignette(GM.CV.meuble(q[0], q[3], q[4], 0, id, true), 0, GM.CC.HAUT[q[0]] ? 0.19 : 0.28)), poser };
  /* ---------- Vue 3D : petit moteur WebGL maison, textures au pixel près ---------- */
  /** Tous les modèles de la carte dans une seule planche, et la liste de leurs emplacements. */
  function decor(m, id) {
    const CV = GM.CV, P = new CV.Planche(), { W, H } = m, faits = {}, lieux = [];
    P.face([[0, 0, 0], [W, 0, 0], [W, H, 0], [0, H, 0]], CV.sol(m, id), 1);
    [[[0, 0], [W, 0], 11], [[W, H], [0, H], 13], [[0, H], [0, 0], 10], [[W, 0], [W, H], 12]].forEach(([a, b, l], n) => { const L = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 32); P.face([[...a, 3], [...b, 3], [...b, 0], [...a, 0]], CV.pixels(L, 96, (x, y) => CV.paroi(id, x, y, 96, L, n)), l); });
    lieux.push([[0, P.v.length / 6], 0, 0, 0]);
    m.d.forEach((q, n) => { const k = modele(q, n, id), z = faits[k] || (faits[k] = CV.mailler(CV.meuble(q[0], q[3], q[4], n % 2, id), P)); lieux.push([z, q[1] + q[3] / 2, q[2] + q[4] / 2, 0]); });
    const objets = NOMS.map((_, t) => CV.mailler(CV.objet(t), P)); for (const [x, y, t, a] of m.l) lieux.push([objets[t], x, y, a]);
    return { lot: P.finir(), lieux, objets };
  }
  function moteur(avant) {
    const cv = document.createElement('canvas'); cv.className = 'gl'; const gl = cv.getContext('webgl', { alpha: false, antialias: true }); if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
    // l : 1 dessus, 0,5 dessous, 10 à 13 pour les côtés (quart de tour) : la lumière reste fixe quand l'objet tourne
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec2 t;attribute float l;uniform mat4 M;uniform vec4 O;varying vec2 u;varying vec2 k;void main(){gl_Position=M*vec4(O.x+p.x*O.z-p.y*O.w,O.y+p.x*O.w+p.y*O.z,p.z,1.);u=t;float e=l;if(l>9.){float a=(l-10.)*1.5707963;vec2 n=vec2(cos(a),sin(a));e=.74+.08*(n.x*O.z-n.y*O.w)+.07*(n.x*O.w+n.y*O.z);}k=vec2(e,clamp((gl_Position.w-8.)/34.,0.,.75));}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 u;varying vec2 k;uniform sampler2D T;void main(){gl_FragColor=vec4(mix(texture2D(T,u).rgb*k.x,vec3(.16,.1,.08),k.y),1.);}'));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    const M = gl.getUniformLocation(p, 'M'), O = gl.getUniformLocation(p, 'O'), at = ['p', 't', 'l'].map((n) => gl.getAttribLocation(p, n));
    avant.before(cv); gl.enable(gl.DEPTH_TEST); for (const a of at) gl.enableVertexAttribArray(a);
    return {
      cv,
      charger({ v, w, h, im }) {
        const b = gl.createBuffer(), x = gl.createTexture(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, im);
        for (const [q, z] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, z);
        return { b, x };
      },
      liberer(l) { if (l) { gl.deleteBuffer(l.b); gl.deleteTexture(l.x); } },
      /** groupes : [lot, [[tranche, x, y, angle]…]] */
      dessiner(w, h, oeil, a, t, groupes) {
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h); gl.clearColor(0.16, 0.1, 0.08, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const fy = 1 / Math.tan(0.6), fx = fy * (h / w), N = 0.08, F = 90, A = (F + N) / (F - N), B = (-2 * F * N) / (F - N);
        const d = [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)], r = [-Math.sin(a), Math.cos(a), 0], u = [-Math.cos(a) * Math.sin(t), -Math.sin(a) * Math.sin(t), Math.cos(t)];
        const dot = (q) => -(q[0] * oeil[0] + q[1] * oeil[1] + q[2] * oeil[2]);
        gl.uniformMatrix4fv(M, false, new Float32Array([r[0] * fx, u[0] * fy, d[0] * A, d[0], r[1] * fx, u[1] * fy, d[1] * A, d[1], r[2] * fx, u[2] * fy, d[2] * A, d[2], dot(r) * fx, dot(u) * fy, dot(d) * A + B, dot(d)]));
        for (const [lot, l] of groupes) {
          gl.bindTexture(gl.TEXTURE_2D, lot.x); gl.bindBuffer(gl.ARRAY_BUFFER, lot.b); [[3, 0], [2, 12], [1, 20]].forEach(([n, o], k) => gl.vertexAttribPointer(at[k], n, gl.FLOAT, false, 24, o));
          for (const [[o, n], x, y, q] of l) { gl.uniform4f(O, x, y, Math.cos(q), Math.sin(q)); gl.drawArrays(gl.TRIANGLES, o, n); }
        }
      },
      fermer() { cv.remove(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
  }

  GM.engine('cache', {
    create: (c, P) => new G(c, P), lerp: ['ch', 'o'], jump: 3, hud: 'left', perPlayer: true, pads: 'UDLRFE', tlabel: { F: 'Fouiller / Copier', E: 'Tourner' }, board: ['map', 'vue', 'variante'],
    keysT: '[Croix] : se déplacer. Objet : [Fouiller / Copier] copie l’objet voisin, [Tourner] pivote. Chercheur : [Fouiller / Copier] ou touche un objet. En 3D, glisse le doigt pour regarder autour',
    keys: '{MOVE} : se déplacer. Objet : {F} copie l’objet voisin, {E} pivote. Chercheur : {F} ou clic pour fouiller. En 3D, la souris tourne le regard',
    theme: { bg: '#2a1a14', fg: '#fff1d6', ac: '#ffb454', panel: 'rgba(52,32,22,.93)', font: "'Fredoka',sans-serif", gfont: 'Fredoka:wght@500;700', rad: '12px' },
    client(C) {
      let m = null, img = null, cle = '', cle3 = '', dec = null, lot = null, gens = {}, pas = {}, gl = null, sansGl = false, yaw = 0, pitch = -0.1, envoi = 0, dernier = null, v3 = false, moiC = 0;
      const souris = (e) => { if (document.pointerLockElement !== C.cv) return; yaw = (yaw + e.movementX * 0.0025) % TAU; pitch = U.clamp(pitch - e.movementY * 0.0022, -0.9, 0.7); };
      addEventListener('mousemove', souris);
      /** Pose de marche d'un personnage, d'après la distance parcourue. */
      const allure = (p, dt) => { const q = pas[p.i] || (pas[p.i] = { x: p.x, y: p.y, d: 0, r: 0 }), e = Math.hypot(p.x - q.x, p.y - q.y); q.x = p.x; q.y = p.y; if (e > 0.002 && e < 1) { q.d += e; q.r = 0.12; } else q.r -= dt; return q.r > 0 ? [1, 0, 2, 0][Math.floor(q.d / 0.34) % 4] : 0; };
      const corps = (i) => { const col = C.P[i].color, z = gens[i]; if (z && z.col === col && z.map === m.theme) return z; if (z) gl.liberer(z.lot); const P = new GM.CV.Planche(), po = [0, 1, 2].map((n) => GM.CV.mailler(GM.CV.perso(i, col, n, m.theme), P)); return (gens[i] = { col, map: m.theme, po, lot: gl.charger(P.finir()) }); };
      const agir = () => C.send(v3 ? { t: 'f', a: yaw } : { t: 'f' });
      return {
        close() { removeEventListener('mousemove', souris); if (gl) gl.fermer(); gl = null; },
        key(k, e) { if (e.repeat) return; if (k === 'F') agir(); if (k === 'E') C.send({ t: 'e' }); },
        press(x, y, b, e) {
          if (v3) { if (e.pointerType === 'touch') { dernier = [C.mx, C.my]; return; } if (document.pointerLockElement !== C.cv) { const r = C.cv.requestPointerLock && C.cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); return; } agir(); }
          else if (moiC === 1 && C.v.moi) C.send({ t: 'f', a: Math.atan2(y / 40 - MURH - C.v.moi.y, x / 40 - C.v.moi.x) });
        },
        moved(x, y, e) { if (!v3 || e.pointerType !== 'touch' || !C.down || !dernier) return; yaw += (C.mx - dernier[0]) * 0.008; pitch = U.clamp(pitch - (C.my - dernier[1]) * 0.005, -0.9, 0.7); dernier = [C.mx, C.my]; },
        draw(c, w, h, g, dt) {
          const k = `${g.sd}.${g.map}.${g.va}`; if (k !== cle) { cle = k; m = monter(g.map, g.sd, g.va, C.cfg.perso); img = null; pas = {}; yaw = g.moi ? g.moi.a : 0; }
          v3 = !!g.v3 && !sansGl; moiC = g.moi ? g.moi.c : 0;
          if (v3 && !gl) { gl = moteur(C.cv); if (!gl) { sansGl = true; v3 = false; } }
          if (v3 && cle3 !== cle) { cle3 = cle; gl.liberer(lot); dec = decor(m, m.theme); lot = gl.charger(dec.lot); dec.lot = null; }
          if (gl) gl.cv.hidden = !v3 || !!g.noir;
          c.clearRect(0, 0, w, h);
          if (g.noir) { c.fillStyle = '#140b07'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff1d6'; c.textAlign = 'center'; c.font = '700 26px Fredoka,sans-serif'; c.fillText('Ferme les yeux et compte…', w / 2, h / 2 - 20); c.font = '700 64px Fredoka,sans-serif'; c.fillStyle = '#ffb454'; c.fillText(g.tm, w / 2, h / 2 + 56); return; }
          if (v3) {
            const moi = g.moi && g.moi.c !== 2 ? g.moi : null, suivi = moi || g.ch[0] || { x: m.s[0], y: m.s[1], a: 0, c: 0 };
            envoi += dt; if (moi && envoi > 0.05) { envoi = 0; C.send({ t: 'a', a: U.r2(yaw) }); }
            const v = [[lot, dec.lieux.concat(g.o.map((o) => [dec.objets[o.t], o.x, o.y, o.r]))]];
            for (const p of g.ch) { const n = allure(p, dt); if (moi && p.i === C.me) continue; const q = corps(p.i); v.push([q.lot, [[q.po[n], p.x, p.y, p.a]]]); }
            let oeil, t = pitch;
            if (moi && moi.c === 1) { const moiL = g.ch.find((p) => p.i === C.me) || moi; oeil = [moiL.x, moiL.y, 1.5]; }
            else { const q = g.o.find((o) => o.moi) || suivi, a = moi ? yaw : suivi.a; t = moi ? Math.min(0.1, pitch) - 0.25 : -0.4; let rec = 3.2; while (rec > 0.5 && coupe(m, q.x, q.y, q.x - Math.cos(a) * rec, q.y - Math.sin(a) * rec)) rec -= 0.2; oeil = [U.clamp(q.x - Math.cos(a) * rec, 0.2, m.W - 0.2), U.clamp(q.y - Math.sin(a) * rec, 0.2, m.H - 0.2), U.clamp(1.2 - Math.sin(t) * 3.2, 0.5, 2.8)]; }
            const d = Math.min(1.5, window.devicePixelRatio || 1);
            gl.dessiner(Math.round(w * d), Math.round(h * d), oeil, moi ? yaw : suivi.a, t, v);
            if (moi && moi.c === 1) { c.strokeStyle = '#fff1d6'; c.lineWidth = 2; U.circ(c, w / 2, h / 2, 7); c.stroke(); }
            c.fillStyle = '#fff1d6'; c.textAlign = 'center'; c.font = '700 15px Fredoka,sans-serif';
            if (moi) c.fillText(moi.c ? `Chercheur (${GM.CV.TENUES[m.theme].nom}) : vise un objet suspect et fouille` : `Tu es : ${NOMS[moi.t]}`, w / 2, 58);
            if (moi && !C.touch && document.pointerLockElement !== C.cv) c.fillText('Clique pour prendre la souris', w / 2, h / 2 + 40);
            return;
          }
          if (!img) img = plan(m, m.theme);
          const S = 40; c.fillStyle = '#2a1a14'; c.fillRect(0, 0, w, h); C.fit(c, m.W * S, (m.H + MURH) * S); c.translate(0, MURH * S);
          c.fillStyle = '#4a3120'; c.fillRect(-8, -MURH * S - 8, m.W * S + 16, (m.H + MURH) * S + 16); c.fillStyle = '#8a6340'; c.fillRect(-5, -MURH * S - 5, m.W * S + 10, (m.H + MURH) * S + 10);
          c.drawImage(img.fond, 0, 0, m.W * S, m.H * S); c.drawImage(img.mur, 0, -MURH * S, m.W * S, MURH * S);
          const vifs = [];
          for (const o of g.o) vifs.push({ v: vObjet(o.t, o.r), x: o.x, y: o.y, k: PASSE.includes(o.t) ? o.y - 0.3 : o.y });
          for (const p of g.ch) { vifs.push({ v: vPerso(m.theme, p.i, C.P[p.i].color, allure(p, dt), p.a), x: p.x, y: p.y, k: p.y + 0.01 }); const x = p.x * S, y = p.y * S; c.fillStyle = 'rgba(255,230,160,.2)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 1.9 * S, p.a - 0.6, p.a + 0.6); c.fill(); }
          vifs.sort((a, b) => a.k - b.k); for (const o of vifs) poser(c, o.v, o.x, o.y, S, o.v.om);
          let n = 0; for (const f of img.fixes) { while (n < vifs.length && vifs[n].k < f.k) { poser(c, vifs[n].v, vifs[n].x, vifs[n].y, S); n++; } poser(c, f.v, f.x, f.y, S); } for (; n < vifs.length; n++) poser(c, vifs[n].v, vifs[n].x, vifs[n].y, S);
          for (const o of g.o) if (o.moi) { c.strokeStyle = C.P[C.me].color; c.lineWidth = 2; c.setLineDash([5, 4]); U.circ(c, o.x * S, o.y * S, S * 0.65); c.stroke(); c.setLineDash([]); }
          for (const p of g.ch) { const x = p.x * S, y = p.y * S - 54; c.font = '700 13px Fredoka,sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(30,15,5,.75)'; c.strokeText(C.P[p.i].name, x, y); c.fillStyle = p.i === C.me ? '#ffe27a' : '#fff'; c.fillText(C.P[p.i].name, x, y); }
        },
      };
    },
  });
})();
