/* Moteur commun des jeux : simulation chez l'hôte, instantanés réseau, lissage chez les invités,
   touches réglables, sons, scores, fin de partie. Chaque jeu (js/jeux/*.js) ne fournit que ses règles et son dessin. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  /* ================= Outils partagés ================= */
  const U = (GM.U = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    r1: (v) => Math.round(v * 10) / 10,
    r2: (v) => Math.round(v * 100) / 100,
    rnd: (a, b) => a + Math.random() * (b - a),
    int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: (l) => l[Math.floor(Math.random() * l.length)],
    shuffle(l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; },
    /** Écart d'angle le plus court de a vers b. */
    dang(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; },
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    /** Générateur pseudo-aléatoire à graine : hôte et invités fabriquent le même décor. */
    seeded(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
    num: (v) => typeof v === 'number' && isFinite(v),
    /** Rectangle arrondi, sur tous les navigateurs. */
    rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
    /** Dessine une fois dans une image gardée en mémoire : décors lourds, PC modestes. */
    bake(w, h, fn) { const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); fn(cv.getContext('2d')); return cv; },
    circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 6.2832); },
    shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => U.clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; },
  });
  // Touches enfoncées, sous forme de bits
  const K = (GM.K = { U: 1, D: 2, L: 4, R: 8, F: 16, E: 32 });
  U.dir = (k) => { let x = (k & K.R ? 1 : 0) - (k & K.L ? 1 : 0), y = (k & K.D ? 1 : 0) - (k & K.U ? 1 : 0); if (x && y) { x *= 0.7071; y *= 0.7071; } return [x, y]; };
  U.bits = (x, y) => (x < -0.35 ? K.L : x > 0.35 ? K.R : 0) | (y < -0.35 ? K.U : y > 0.35 ? K.D : 0);

  GM.ENG = {};
  const COUPS = ['echecs', 'reversi', 'murs', 'navale', 'huit', 'paires', 'quicache', 'des', 'poker', 'pendu', 'puissance4']; // rediffusion coup par coup
  GM.engine = (id, def) => { def.id = id; def.coups = COUPS.includes(id); GM.ENG[id] = def; };

  /** Fiche d'un jeu selon le mode choisi : touches, boutons et cadrage peuvent changer (Tetris en duel). */
  GM.fiche = (def, cfg) => { const o = def && def.selon && cfg ? def.selon(cfg) : null; return o ? Object.assign({}, def, o) : def; };

  /** Base de toutes les règles de jeu (tourne chez l'hôte, sans aucun accès à la page). */
  GM.Base = class {
    constructor(cfg, P) { this.cfg = cfg; this.P = P; this.teams = cfg.teams || null; this.sc = P.map(() => 0); this.t = 0; this.info = ''; this.over = null; this.turn = -1; this.events = []; this.msgs = []; }
    say(t) { this.msgs.push(t); }
    ev(s, x, y, d) { this.events.push({ s, x: U.r1(x || 0), y: U.r1(y || 0), d }); }
    /** Vrai si la place i est un bot. Au passage, cfg.bot prend le niveau de CE bot : chacun peut avoir le sien. */
    bot(i) { const p = this.P[i]; if (p.type !== 'bot') return false; this.cfg.bot = this.lvl(i); return true; }
    lvl(i) { const n = LV[this.P[i].lv]; return n === undefined ? LV[this.cfg.botLevel] ?? 1 : n; }
    /** Réglage changé en pleine partie : vrai si le jeu l'a appliqué lui-même, sinon l'hôte refait le plateau (voir live). */
    live() { return false; }
    /** Taille demandée trop petite pour ce qui est déjà posé : la partie continue telle quelle. */
    tropPetit() { this.say('Impossible de réduire sans perdre la partie : cette taille servira à la prochaine'); return true; }
    /** Fin demandée par un admin : au score quand il y en a un, sinon égalité. */
    force(draw, low) { if (!this.over) this.finish(draw ? 'Égalité' : null, low); }
    ally(a, b) { return a === b || !!(this.teams && this.P[a].team === this.P[b].team); }
    active() { return this.P.map((_, i) => i).filter((i) => !this.P[i].out); }
    teamSum(t) { return this.P.reduce((s, p, i) => s + (p.team === t ? this.sc[i] : 0), 0); }
    /** Meilleur score atteint (équipe ou joueur). */
    best() { return this.teams ? Math.max(...this.teams.map((_, t) => this.teamSum(t))) : Math.max(...this.sc); }
    nextTurn(from) { const n = this.P.length; for (let k = 1; k <= n; k++) { const j = (from + k) % n; if (!this.P[j].out) return j; } return -1; }
    /** Termine : titre imposé, ou calculé d'après les scores. */
    finish(title, low) {
      if (this.over) return;
      const s = low ? -1 : 1;
      const r = this.P.map((_, i) => i).sort((a, b) => (this.P[a].out ? 1 : 0) - (this.P[b].out ? 1 : 0) || s * (this.sc[b] - this.sc[a]));
      if (!title) {
        if (this.teams) {
          const l = this.teams.map((t, i) => [t.n, this.teamSum(i)]).sort((a, b) => s * (b[1] - a[1]));
          title = l.length > 1 && l[0][1] === l[1][1] ? 'Égalité' : `${l[0][0]} : victoire !`;
        } else title = r.length > 1 && this.sc[r[0]] === this.sc[r[1]] && !this.P[r[1]].out ? 'Égalité' : `${this.P[r[0]].name} gagne !`;
      }
      this.over = { t: title, r };
      this.ev('win');
    }
    input() {} step() {} view() { return {}; } drop() {}
  };

  const LV = { easy: 0, normal: 1, hard: 2 };

  /* ================= Côté hôte ================= */
  const STEP = 1 / 60, VUES = {}; // VUES : dernière carte tirée, par jeu
  GM.ArcadeHost = class {
    constructor(def, cfg, players) {
      this.def = def; this.cfg = cfg;
      this.players = players; this.tirer();
      for (const p of players) { p.k = 0; p.m = null; p.cheat = {}; p.out = false; }
      this.g = def.create(cfg, players);
      this.cd = def.nocount ? 0 : 3; this.acc = 0; this.clock = 0; this.seq = 0; this.fx = []; this.ms = []; this.plv = 1;
    }
    /** « Au hasard » : l'hôte tire une vraie carte, différente de la précédente si possible. */
    tirer() { for (const p of (GM.GAME_BY_ID && GM.GAME_BY_ID[this.def.id] || { params: [] }).params) if (p.carte && this.cfg[p.k] === 'hasard') { const k = this.def.id + p.k, l = p.opts.map((o) => o.v).filter((v) => v !== 'hasard' && v !== 'perso'); this.cfg[p.k] = VUES[k] = U.pick(l.filter((v) => v !== VUES[k])); } }
    update(dt) {
      this.clock += dt;
      if (this.cd > 0) this.cd = Math.max(0, this.cd - dt);
      else {
        this.acc = Math.min(this.acc + dt, 0.12);
        while (this.acc >= STEP) { this.acc -= STEP; if (this.g.over) break; this.g.t += STEP; this.g.step(STEP); }
      }
      this.flush();
    }
    flush() {
      for (const e of this.g.events) { e.q = ++this.seq; e.at = this.clock; this.fx.push(e); }
      for (const t of this.g.msgs) this.ms.push({ q: ++this.seq, t, at: this.clock });
      this.g.events.length = 0; this.g.msgs.length = 0;
      this.fx = this.fx.filter((e) => this.clock - e.at < 0.6).slice(-40);
      this.ms = this.ms.filter((e) => this.clock - e.at < 2);
    }
    handle(a, i) {
      const p = this.players[i];
      if (!p || !a || typeof a !== 'object' || p.type === 'bot') return;
      if (a.t === undefined && a.k !== undefined) { p.k = a.k & 63; return; }
      if (a.t === undefined && a.m !== undefined) { if (Array.isArray(a.m) && a.m.length === 2 && a.m.every(U.num)) p.m = a.m; return; }
      if (p.out && !this.def.ghosts) return;
      if (this.cd > 0 || this.g.over) return;
      try { this.g.input(i, a); } catch (e) { console.warn('Action refusée', e); }
    }
    say(t) { this.g.say(t); }
    forceEnd() { this.cd = 0; this.g.force(this.def.draw, this.def.low); this.flush(); }
    /** Réglage modifié en direct. Renvoie vrai s'il faut rouvrir l'écran de tout le monde (décor refait, scores gardés). */
    live(k, v) {
      const g = this.g; this.cfg[k] = v; this.tirer(); v = this.cfg[k]; if (g.cfg !== this.cfg) g.cfg[k] = v;
      if (g.over || g.live(k, v) || !(this.def.board || []).includes(k)) return false;
      const n = this.def.create(this.cfg, this.players); n.t = g.t; if (!this.def.freshScore) g.sc.forEach((s, i) => { n.sc[i] = s; });
      if (this.def.keep) for (const key of this.def.keep) n[key] = g[key];
      n.msgs.push('Le plateau change !'); this.g = n; return true;
    }
    removePlayer(i, why) { const p = this.players[i]; if (!p || p.out) return; p.out = true; p.k = 0; this.plv++; this.g.say(`${p.name} ${why || 'quitte la partie'}`); this.g.drop(i); const l = this.g.active(); if (l.length < 2 && this.players.length > 1 && !this.g.over) this.g.finish(); }
    toBot(i) { this.players[i].type = 'bot'; this.players[i].k = 0; this.plv++; }
    /** Le joueur reprend la place que tenait un bot. */
    revient(i, type) { const p = this.players[i]; p.type = type || 'online'; p.k = 0; p.m = null; this.plv++; }
    publicPlayers() { return this.players.map((p) => ({ name: p.name, color: p.color, skin: p.skin, team: p.team, type: p.type, out: p.out, perso: p.perso })); }
    snapshot(i) {
      const g = this.g;
      return { q: this.seq, g: g.view(i), sc: g.sc, inf: g.info, tu: g.turn, ov: g.over, cd: Math.ceil(this.cd), fx: this.fx, ms: this.ms, out: this.players.map((p) => (p.out ? 1 : 0)) };
    }
  };

  /** Écran en HTML : redessiné seulement quand « cle » change, sans perdre ce qu'on est en train de taper. */
  GM.ecran = (C) => {
    let sig = ''; const mem = {};
    return (cle, html, brancher) => {
      const k = JSON.stringify(cle); if (k === sig) return false; sig = k;
      const a = document.activeElement, foc = a && C.ui.contains(a) ? a.name : null;
      C.ui.innerHTML = `<div class="soir">${html()}</div>`;
      C.ui.querySelectorAll('input[name]').forEach((e) => { if (mem[e.name] !== undefined && e.type !== 'range') e.value = mem[e.name]; e.addEventListener('input', () => { mem[e.name] = e.value; }); if (e.name === foc) e.focus(); });
      if (brancher) brancher(C.ui, mem); return true;
    };
  };
  /** Liste écrite par l'hôte (une entrée par ligne, ou séparées par sep) : sans vides ni doublons. */
  U.liste = (s, sep, max, long) => { const vus = new Set(), l = []; for (const x of typeof s === 'string' ? s.split(sep) : []) { const m = U.ligne(x, long), k = m.toLowerCase(); if (m && !vus.has(k) && l.length < max) { vus.add(k); l.push(m); } } return l; };
  /** Mêle les mots des joueurs à ceux du jeu : à chaque tirage, « part » de chances d'en avoir un des leurs, quelle que soit la taille des deux listes. */
  U.brasse = (miens, jeu, part) => { const a = U.shuffle(miens.slice()), b = U.shuffle(jeu.slice()), r = []; while (a.length && b.length) r.push(Math.random() < part ? a.pop() : b.pop()); return r.concat(a, b); };
  /** Texte venu d'un joueur : une ligne, taille bornée. */
  U.ligne = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 60);
  /** Comparaison sans accents ni majuscules. */
  U.norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  /* ================= Sons (synthèse, aucun fichier) ================= */
  let AC = null;
  const SND = {
    hit: [220, 90, 0.09, 'square', 0.08], shot: [620, 120, 0.09, 'sawtooth', 0.05], boom: [120, 30, 0.35, 'sawtooth', 0.14], pick: [520, 1040, 0.12, 'triangle', 0.12],
    tick: [900, 900, 0.03, 'square', 0.04], win: [440, 1320, 0.6, 'triangle', 0.15], bad: [180, 70, 0.3, 'square', 0.1], miaou: [760, 430, 0.32, 'triangle', 0.08], pop: [380, 760, 0.07, 'sine', 0.16], tock: [300, 240, 0.05, 'triangle', 0.18], message: [660, 990, 0.16, 'triangle', 0.2], splash: [900, 200, 0.3, 'sine', 0.1], jump: [260, 520, 0.12, 'sine', 0.08],
  };
  function sfx(n) {
    const d = SND[n];
    if (!d || GM.muted || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') { AC.resume(); return; }
      const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = d[3]; o.frequency.setValueAtTime(d[0], t); o.frequency.exponentialRampToValueAtTime(d[1], t + d[2]);
      g.gain.setValueAtTime(d[4], t); g.gain.exponentialRampToValueAtTime(0.0001, t + d[2]);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d[2]);
    } catch (e) { /* son facultatif */ }
  }
  GM.sfx = sfx;
  /** Coup de feu : claquement (bruit filtré), corps grave et écho. v : volume de 0 à 1 selon la distance. */
  const GUN = { fusil: [0.13, 2600, 150, 0.5, 0.3], pistolet: [0.15, 3200, 210, 0.5, 0.22], pompe: [0.32, 1500, 95, 0.9, 0.5], precision: [0.42, 2300, 80, 0.95, 0.75], roquette: [0.5, 700, 70, 0.7, 0.4], patate: [0.24, 950, 120, 0.9, 0.25], splat: [0.14, 1500, 190, 0.55, 0], explosion: [1.1, 520, 46, 1.3, 0.9], vide: [0.03, 5000, 900, 0.12, 0] };
  let NB = null;
  GM.gun = function (n, v) {
    const d = GUN[n]; if (!d || GM.muted || v < 0.03 || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') { AC.resume(); return; }
      if (!NB) { NB = AC.createBuffer(1, AC.sampleRate * 1.5, AC.sampleRate); const b = NB.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
      const t = AC.currentTime, [len, cut, low, vol, echo] = d, out = AC.createDynamicsCompressor(); out.connect(AC.destination);
      const noise = (at, dur, f0, f1, g0, type) => { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), at + dur); g.gain.setValueAtTime(g0, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.3, dur + 0.02); };
      noise(t, 0.022, 7000, 3000, vol * v * 0.7, 'highpass'); noise(t, len, cut * (0.4 + 0.6 * v), cut * 0.12, vol * v); if (echo) noise(t + 0.07, len * 2.4, cut * 0.35, 90, vol * v * echo * 0.22);
      const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(low * 2.2 * U.rnd(0.95, 1.05), t); o.frequency.exponentialRampToValueAtTime(low * 0.45, t + len * 0.8); g.gain.setValueAtTime(vol * v * 0.8, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len * 0.9); o.connect(g).connect(out); o.start(t); o.stop(t + len);
    } catch (e) { /* son facultatif */ }
  };

  /* ================= Touches réglables ================= */
  // e.code désigne l'emplacement physique : ZQSD sur un clavier français = WASD sur un clavier anglais.
  const DEFKEYS = { U: 'KeyW', D: 'KeyS', L: 'KeyA', R: 'KeyD', F: 'Space', E: 'KeyE' };
  const FIXED = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' };
  const KNAME = { U: 'Haut / avancer', D: 'Bas / reculer', L: 'Gauche', R: 'Droite', F: 'Action / tir', E: 'Pouvoir / utiliser' };
  let binds = Object.assign({}, DEFKEYS);
  try { const s = JSON.parse(localStorage.getItem('mg-keys') || '{}'); for (const k in DEFKEYS) if (typeof s[k] === 'string') binds[k] = s[k]; } catch (e) { /* réglage illisible : touches par défaut */ }
  let layout = null;
  if (typeof navigator !== 'undefined' && navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then((m) => { layout = m; }).catch(() => {});
  const FR = { KeyW: 'Z', KeyA: 'Q', KeyQ: 'A', KeyZ: 'W', Semicolon: 'M' };
  const label = (code) => (code === 'Space' ? 'Espace' : (layout && layout.get(code) ? layout.get(code).toUpperCase() : FR[code] || code.replace(/^(Key|Digit)/, '')));
  /** « {MOVE} » et « {F} »… dans un texte d'aide deviennent les touches réelles. */
  const keyText = (s) => U.esc(s).replace(/\{L\}\/\{R\}/, '{L}/{R} ou [← →]').replace(/\{U\}\/\{D\}/, '{U}/{D} ou [↑ ↓]').replace(/\{MOVE\}/g, `<kbd>${['U', 'L', 'D', 'R'].map((k) => U.esc(label(binds[k]))).join('')}</kbd> ou <kbd>flèches</kbd>`).replace(/\{([UDLRFE])\}/g, (_, k) => `<kbd>${U.esc(label(binds[k]))}</kbd>`).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
  GM.keyText = keyText;

  /* ================= Côté affichage (hôte et invités) ================= */
  const $ = (id) => document.getElementById(id);
  let S = null; // partie affichée
  const TOUCH = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)
    || (typeof navigator === 'object' && navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/.test(navigator.userAgent)); // téléphone ou tablette, même s'il annonce aussi une souris ou un stylet
  const dit = new Set(); // jeux pour lesquels on a déjà conseillé de tourner le téléphone
  let bits = 0, sentBits = 0, sentM = '', mAt = 0;

  /** Texte d'aide d'un écran tactile : les touches deviennent les boutons affichés, le clic devient un toucher. */
  function aide(def) {
    if (!TOUCH) return keyText(def.keys || '');
    const L = def.tlabel || {}, b = (t) => `<kbd>${U.esc(t)}</kbd>`;
    if (def.keysT) return U.esc(def.keysT).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
    return U.esc(def.keys || '').replace(/\{L\}\/\{R\}/g, b('◀ ▶')).replace(/\{U\}\/\{D\}/g, b('▲ ▼')).replace(/\{MOVE\}/g, b('flèches')).replace(/\{F\}/g, b(L.F || '●')).replace(/\{E\}/g, b(L.E || 'Pouvoir')).replace(/\{([ULRD])\}/g, (_, k) => b({ U: '▲', L: '◀', R: '▶', D: '▼' }[k])).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>').replace(/Clique/g, 'Touche').replace(/clique/g, 'touche');
  }

  GM.aide = aide;

  /**
   * o : { def, cfg, players, me, send(action), local() → instantané direct chez l'hôte ou null }
   */
  function open(o) {
    close(); o = Object.assign({}, o, { def: GM.fiche(o.def, o.cfg) });
    const def = o.def, root = $('arcade');
    root.className = `screen g-${def.id} hud-${def.hud || 'top'}${TOUCH ? ' tac' : ''}${def.dom ? '' : ' cvs'}`;
    const th = def.theme || {};
    for (const k of ['bg', 'fg', 'ac', 'panel', 'font', 'rad']) root.style.setProperty('--' + k, th[k] || '');
    const lum = (c) => { const m = /^#(..)(..)(..)$/.exec(c || ''); return m ? (0.3 * parseInt(m[1], 16) + 0.59 * parseInt(m[2], 16) + 0.11 * parseInt(m[3], 16)) / 255 : 0.5; };
    root.style.setProperty('--ofg', Math.abs(lum(th.bg) - lum(th.fg)) < 0.4 ? (lum(th.bg) < 0.5 ? '#fff' : '#14183a') : ''); // écran de fin toujours lisible
    if (th.gfont && !$('gf-' + def.id)) { const l = document.createElement('link'); l.id = 'gf-' + def.id; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${th.gfont}&display=swap`; document.head.append(l); }
    $('aui').innerHTML = ''; $('aui').className = ''; $('ainfo').innerHTML = ''; $('ahud').innerHTML = ''; $('aover').hidden = true; $('acount').hidden = true; $('atoasts').innerHTML = '';
    S = Object.assign({ last: null, prev: null, at: 0, gap: 50, q: null, sig: '', ov: false, rec: new GM.Rec() }, o); $('aReplay').hidden = true;
    bits = sentBits = 0; sentM = '';
    const cv = $('acv');
    cv.hidden = !!def.dom;
    cv.style.cursor = def.cursor || 'default';
    const C = (S.C = {
      touch: TOUCH, me: o.me, P: o.players, cfg: o.cfg, ui: $('aui'), cv, W: 0, H: 0, cam: { s: 1, x: 0, y: 0 }, mx: 0, my: 0, down: false,
      get couche() { return TOUCH && C.H < 500 && C.W > C.H; }, send: (a) => { if (S && !S.rj && o.me >= 0) S.send(a); }, sfx, keyText, get bits() { return bits; },
      /** Cadre le monde w × h dans l'écran, en laissant la place aux panneaux. */
      fit(ctx, w, h) {
        if (TOUCH && S && C.W < 600 && C.W < C.H && w > h * 1.3 && !dit.has(def.id)) { dit.add(def.id); setTimeout(() => toast('Tourne ton téléphone : le terrain sera plus grand'), 600); }
        const p = def.pad || ({ top: [64, 12, 44, 12], left: [14, 14, 44, 210], right: [14, 210, 44, 14], bottom: [14, 14, 96, 14] })[def.hud || 'top'];
        const land = C.H < 500 && C.W > C.H, small = C.W < 760, rj = S && S.rj, pd = TOUCH && S && !!(S.def.pads || S.def.tkeys) && !rj && S.me >= 0, q = (land ? [TOUCH ? 42 : 34, 8, 8, 8] : small ? [70, 6, pd ? 242 : TOUCH ? 84 : 60, 6] : p).slice(); if (rj) q[2] = Math.max(q[2], small && !land ? 118 : 74); // la barre de rediffusion ne cache rien
        const libre = () => Math.min((C.W - q[1] - q[3]) / w, (C.H - q[0] - q[2]) / h); let s = libre();
        if (land && TOUCH && !rj && def.padCouche) { q.splice(0, 4, ...def.padCouche); s = libre(); } else if (land && TOUCH && !rj) { q[3] = 138; q[1] = pd && /[FE]/.test(S.def.pads || '') ? 112 : 8; if (pd) q[3] = 176; s = Math.max(libre(), s * 0.86); if (s > libre()) { const m = Math.max(8, C.W - 16 - w * s); q[3] = 8 + (m - 8) * 0.6; q[1] = C.W - q[3] - w * s; } } // le terrain se décale entre les scores, la croix et les boutons
        C.cam = { s, x: q[3] + (C.W - q[1] - q[3] - w * s) / 2, y: q[0] + (C.H - q[0] - q[2] - h * s) / 2 };
        ctx.translate(C.cam.x, C.cam.y); ctx.scale(s, s);
      },
      world: (px, py) => [(px - C.cam.x) / C.cam.s, (py - C.cam.y) / C.cam.s],
      name: (i) => (o.players[i] ? o.players[i].name : '?'),
      /** Couleur du corps : celle de l'équipe s'il y en a, sinon celle du joueur. */
      col: (i) => { const p = o.players[i], T = o.cfg.teams; return T && p && T[p.team] ? T[p.team].c : p ? p.color : '#888888'; },
    });
    const ou = $('aOutil'); ou.hidden = !def.outil; if (def.outil) { ou.innerHTML = def.outil.html(); ou.title = def.outil.titre; ou.setAttribute('aria-label', def.outil.titre); ou.onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); def.outil.clic(C); }; }
    S.inst = def.client(C);
    $('akeys').innerHTML = aide(def);
    pads(def); manette(def);
    resize();
    cv.focus && cv.focus();
  }
  /** Mode salon : la partie est sur le grand écran, ce téléphone ne montre que ses touches. Les jeux à écran secret ou à viser gardent leur image. */
  const MANETTE = ['souris', 'essaim', 'petards', 'peinture', 'foot', 'raquettes', 'toupies', 'chaude', 'cuisine', 'karts', 'briques'];
  function manette(def) {
    const b = $('aManette'), peut = TOUCH && S.salon && S.me >= 0 && MANETTE.includes(def.id), on = peut && localStorage.getItem('mg-ecran') !== '1'; b.hidden = !peut; $('arcade').classList.toggle('manette', on); S.manette = on;
    b.textContent = on ? 'Voir le jeu' : 'Manette'; b.onclick = () => { localStorage.setItem('mg-ecran', on ? '1' : '0'); manette(def); };
    if (on) $('arcade').style.setProperty('--moi', S.C.col(S.me));
  }
  function close() {
    if (S && S.rj) S.rj.ferme(true);
    if (S && S.inst && S.inst.close) S.inst.close();
    if (S && document.pointerLockElement) document.exitPointerLock();
    S = null;
  }
  /* PC sans carte graphique : si l'affichage rame plus de deux secondes, on baisse la finesse du dessin. */
  let scale = 1, lastAt = 0, slow = 0, seen = 0;
  function adapt() {
    const t = performance.now(), d = t - lastAt; lastAt = t;
    if (d > 400 || S.def.dom) { slow = seen = 0; return; } // onglet caché ou interface sans dessin
    slow += d; seen++;
    if (slow < 2000) return;
    if (slow / seen > 30 && scale > 0.5) { scale = Math.max(0.5, scale - 0.2); resize(); }
    slow = seen = 0;
  }
  function resize() {
    if (!S) return;
    const cv = $('acv'), d = Math.min(window.devicePixelRatio || 1, 1.5) * scale;
    S.C.W = innerWidth; S.C.H = innerHeight; S.dpr = d;
    cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
    if (S.inst.resize) S.inst.resize(innerWidth, innerHeight);
  }

  /* ---------- Commandes tactiles (téléphone, tablette) ----------
   * def.pads : directions et boutons F/E utiles ; def.tkeys : [touche, texte] pour les autres touches du jeu ;
   * def.tlabel : texte des boutons F et E. Rien de tout cela n'existe sur ordinateur. */
  function pads(def) {
    const P = def.pads || '', L = def.tlabel || {}, K2 = def.tkeys || [], box = $('apad');
    box.hidden = !TOUCH || !(P || K2.length); if (box.hidden) return;
    const dir = [...'ULRD'].filter((k) => P.includes(k)), pl = S.me < 0;
    box.innerHTML = pl ? '' : (dir.length ? `<div class="pad-dir${dir.length === 2 ? ' ' + (dir[0] === 'L' ? 'h' : 'v') : ''}">${dir.map((k) => `<b data-d="${k}">${{ U: '▲', L: '◀', R: '▶', D: '▼' }[k]}</b>`).join('')}</div>` : '') +
      `<div class="pad-act">${K2.map(([k, t]) => `<button type="button" class="tk" data-k="${k}">${U.esc(t)}</button>`).join('')}${P.includes('E') ? `<button type="button" data-b="E">${U.esc(L.E || 'Pouvoir')}</button>` : ''}${P.includes('F') ? `<button type="button" class="F" data-b="F">${U.esc(L.F || '●')}</button>` : ''}</div>`;
    const hit = (k, e) => { if (S && S.inst.key) S.inst.key(k, e); GM.App.code(k); }, off = (k) => { bits &= ~K[k]; if (S && S.inst.keyup) S.inst.keyup(k); };
    const d = box.querySelector('.pad-dir');
    if (d) {
      let on = [], id = null;
      const set = (l, e) => { for (const k of on) if (!l.includes(k)) off(k); for (const k of l) if (!on.includes(k)) { bits |= K[k]; hit(k, e); } on = l; d.querySelectorAll('b').forEach((b) => b.classList.toggle('on', l.includes(b.dataset.d))); };
      // Une seule zone : le pouce glisse d'une flèche à l'autre, et les diagonales marchent
      const at = (e) => { const r = d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = [], one = def.pad4 || dir.length === 2; if (Math.hypot(x, y) < 0.16) return on; const ax = Math.abs(x), ay = Math.abs(y); if (dir.length === 2) return [dir[0] === 'L' ? (x < 0 ? 'L' : 'R') : (y < 0 ? 'U' : 'D')]; if (one ? ax >= ay : ax > ay * 0.45) l.push(x < 0 ? 'L' : 'R'); if (one ? ay > ax : ay > ax * 0.45) l.push(y < 0 ? 'U' : 'D'); return l.filter((k) => dir.includes(k)); };
      d.onpointerdown = (e) => { e.preventDefault(); id = e.pointerId; d.setPointerCapture(id); set(at(e), e); };
      d.onpointermove = (e) => { if (e.pointerId === id) set(at(e), e); };
      d.onpointerup = d.onpointercancel = d.onlostpointercapture = (e) => { if (e.pointerId === id) { id = null; set([], e); } };
    }
    box.querySelectorAll('button').forEach((b) => {
      const k = b.dataset.b || b.dataset.k, held = !!b.dataset.b; let dn = false;
      b.onpointerdown = (e) => { e.preventDefault(); dn = true; b.classList.add('on'); b.setPointerCapture(e.pointerId); if (held) bits |= K[k]; hit(k, e); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (!dn) return; dn = false; b.classList.remove('on'); if (held) off(k); else if (S && S.inst.keyup) S.inst.keyup(k); };
    });
    box.oncontextmenu = (e) => e.preventDefault();
  }

  /** Nouvel instantané reçu (invité). */
  function push(s) {
    if (!S || S.rj || !s || !s.g) return;
    const t = performance.now();
    S.prev = S.last; S.last = s;
    if (S.at) S.gap = U.clamp(S.gap * 0.8 + (t - S.at) * 0.2, 16, 200);
    S.at = t;
  }
  function blended() {
    const L = S.last, A = S.prev;
    if (!A || !S.def.lerp) return L;
    return melange(L, A, Math.min(1, (performance.now() - S.at) / S.gap));
  }
  /** Image entre A (k = 0) et L (k = 1), pour les listes que le jeu sait lisser. */
  function melange(L, A, k) {
    if (k >= 1 || !S.def.lerp) return L;
    const g = Object.assign({}, L.g);
    for (const key of S.def.lerp) {
      const now = L.g[key], old = A.g[key];
      if (!now || !old) continue;
      const mix = (n, o) => {
        if (!o || Math.abs(n.x - o.x) + Math.abs(n.y - o.y) > (S.def.jump || 120)) return n;
        const c = Object.assign({}, n);
        c.x = o.x + (n.x - o.x) * k; c.y = o.y + (n.y - o.y) * k;
        if (n.z !== undefined && o.z !== undefined) c.z = o.z + (n.z - o.z) * k;
        if (n.a !== undefined && o.a !== undefined) c.a = o.a + U.dang(o.a, n.a) * k;
        if (n.b && o.b && n.b.length === o.b.length && typeof n.b !== 'string') c.b = n.b.map((v, j) => o.b[j] + (v - o.b[j]) * k);
        return c;
      };
      if (Array.isArray(now)) { const m = new Map(old.map((e) => [e.i, e])); g[key] = now.map((e) => mix(e, m.get(e.i))); } else g[key] = mix(now, old);
    }
    return Object.assign({}, L, { g });
  }

  /** Rejoue la partie terminée sur le même écran. */
  function revoir() {
    if (!S || S.rj || !S.rec.bon) return; const o = S, rec = S.rec;
    open({ def: o.def, cfg: o.cfg, players: o.players, me: o.def.rejeuLibre ? -1 : o.me, send() {}, local: null, rec });
    $('akeys').innerHTML = ''; $('apad').hidden = true; $('aManette').hidden = true; S.ov = true;
    S.rj = new GM.Rejeu(rec, o.def.coups, () => { if (!S) return; $('aover').hidden = false; $('aReplay').hidden = false; GM.App.finRejeu(); });
  }
  function relu(dt) {
    const j = S.rj, [A, L, k] = j.avance(dt); if (j.saut) { j.saut = false; S.q = A.q; }
    return Object.assign({}, S.def.lerp && k > 0 ? Object.assign({}, A, { g: melange(L, A, k).g }) : A, { ov: null, cd: 0 });
  }

  function frame(dt) {
    if (!S) return;
    const s = S.rj ? relu(dt) : S.local ? S.local() : S.last ? blended() : null;
    if (!s) return;
    if (!S.rj && !s.cd) { const b = S.local ? s : S.last; S.rec.note(b, b.tu, b.ov); }
    adapt();
    const I = S.inst, C = S.C;
    C.snap = s; C.v = s.g;
    // à l'arrivée : pas de vieux sons, mais les annonces du début (tirage au sort, carte…) sont montrées
    if (S.q === null) { S.q = s.q; for (const m of s.ms || []) toast(m.t); }
    let q = S.q;
    for (const e of s.fx || []) if (e.q > S.q) { q = Math.max(q, e.q); if (S.manette) continue; sfx(e.s); if (I.fx) I.fx(e); }
    for (const m of s.ms || []) if (m.q > S.q) { q = Math.max(q, m.q); toast(m.t); }
    S.q = q;
    // Entrées
    if (!S.rj && C.me >= 0 && !(s.out || [])[C.me]) {
      if (bits !== sentBits) { sentBits = bits; S.send({ k: bits }); }
      const now = performance.now();
      if (I.mouse && now - mAt > 33) { const m = I.mouse(); if (m) { const t = m.join(); if (t !== sentM) { sentM = t; mAt = now; S.send({ m }); } } }
    }
    if (S.manette) { /* rien à dessiner */ } else if (!S.def.dom) {
      const ctx = C.cv.getContext('2d');
      ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      if (S.def.clear) ctx.clearRect(0, 0, C.W, C.H);
      ctx.save(); I.draw(ctx, C.W, C.H, s.g, dt, s); ctx.restore();
    } else I.draw(null, C.W, C.H, s.g, dt, s);
    hud(s);
  }

  function hud(s) {
    const o = S, def = S.def;
    const sig = JSON.stringify([s.sc, s.inf, s.tu, s.out, s.cd, !!s.ov, o.plv]);
    if (sig === S.sig) return;
    S.sig = sig;
    const P = o.players, teams = o.cfg.teams;
    const chip = (i) => { const p = P[i]; return `<div class="ac${i === s.tu ? ' now' : ''}${s.out[i] ? ' out' : ''}${i === o.me ? ' me' : ''}" style="--c:${p.color}"><i>${U.esc(p.skin || '')}</i><span>${U.esc(p.name)}${p.type === 'bot' ? ' 🤖' : ''}</span>${def.noscore ? '' : `<b>${U.esc(def.score ? def.score(s.sc[i]) : s.sc[i])}</b>`}</div>`; };
    if (teams) $('ahud').innerHTML = teams.map((t, k) => `<div class="at" style="--c:${t.c}"><h4>${U.esc(t.n)}${def.noscore ? '' : ` <b>${P.reduce((a, p, i) => a + (p.team === k ? s.sc[i] : 0), 0)}</b>`}</h4>${P.map((p, i) => (p.team === k ? chip(i) : '')).join('')}</div>`).join('');
    else { const ord = P.map((_, i) => i); if (!def.fixedOrder) ord.sort((a, b) => (def.low ? s.sc[a] - s.sc[b] : s.sc[b] - s.sc[a])); $('ahud').innerHTML = ord.map(chip).join(''); }
    $('ainfo').textContent = s.inf || '';
    $('ainfo').hidden = !s.inf;
    $('acount').hidden = !s.cd; $('acount').textContent = s.cd || '';
    if (s.cd) sfx('tick');
    if (s.ov && !S.ov) {
      S.ov = true;
      if (document.pointerLockElement) document.exitPointerLock();
      $('aoverT').textContent = s.ov.t;
      $('aoverR').innerHTML = s.ov.r.slice(0, 10).map((i) => `<li style="--c:${P[i].color}"><i>${U.esc(P[i].skin || '')}</i><span>${U.esc(P[i].name)}</span>${def.noscore ? '' : `<b>${U.esc(def.score ? def.score(s.sc[i]) : s.sc[i])}</b>`}</li>`).join('');
      $('aReplay').hidden = !S.rec.bon || def.rejeu === false; GM.App.finPartie();
      setTimeout(() => { if (S === o) $('aover').hidden = false; }, 900);
    }
  }
  function toast(t) {
    const d = document.createElement('div'); d.className = 'atoast'; d.textContent = t; $('atoasts').append(d);
    setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3000);
    while ($('atoasts').children.length > 4) $('atoasts').firstChild.remove();
  }

  /* ---------- Entrées ---------- */
  const typing = () => { const a = document.activeElement; return !!a && /INPUT|SELECT|TEXTAREA/.test(a.tagName); };
  function keyPanel() {
    GM.App.openModal(`<h3>Touches</h3><p class="hint">Clique sur une action puis appuie sur la touche voulue. Les flèches marchent toujours.</p><div class="keylist">${Object.keys(KNAME).map((k) => `<button type="button" data-k="${k}"><span>${KNAME[k]}</span><kbd>${U.esc(label(binds[k]))}</kbd></button>`).join('')}</div><div class="actions"><button type="button" class="ghost" id="kReset">Par défaut</button><button type="button" class="big" id="kOk">Reprendre</button></div>`);
    const save = () => { localStorage.setItem('mg-keys', JSON.stringify(binds)); if (S) $('akeys').innerHTML = aide(S.def); };
    const back = () => GM.App.closeModal();
    $('kOk').onclick = back;
    $('kReset').onclick = () => { binds = Object.assign({}, DEFKEYS); save(); keyPanel(); };
    document.querySelectorAll('.keylist button').forEach((b) => (b.onclick = () => {
      b.querySelector('kbd').textContent = '…';
      addEventListener('keydown', (e) => {
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.code !== 'Escape' && !FIXED[e.code]) { const old = Object.keys(binds).find((k) => binds[k] === e.code); if (old) binds[old] = binds[b.dataset.k]; binds[b.dataset.k] = e.code; save(); }
        keyPanel();
      }, { capture: true, once: true });
    }));
  }
  const which = (code) => Object.keys(binds).find((k) => binds[k] === code) || FIXED[code];
  function init() {
    addEventListener('resize', resize);
    addEventListener('blur', () => { bits = 0; });
    addEventListener('keydown', (e) => {
      if (!S || S.rj || typing()) return;
      if (e.key === 'Escape') { if ($('modal').hidden) keyPanel(); else GM.App.closeModal(); return; }
      if (!$('modal').hidden) return;
      const k = which(e.code);
      if (k) { bits |= K[k]; if (S.def.pads || !S.def.dom) e.preventDefault(); }
      if (!e.repeat || k === 'L' || k === 'R') if (S.inst.key && S.inst.key(k || e.code, e)) e.preventDefault();
    });
    addEventListener('keyup', (e) => { const k = which(e.code); if (k) bits &= ~K[k]; if (S && S.inst.keyup) S.inst.keyup(k || e.code); });
    const cv = $('acv');
    const pos = (e) => { const r = cv.getBoundingClientRect(); S.C.mx = e.clientX - r.left; S.C.my = e.clientY - r.top; };
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => { if (!S || S.rj) return; if (document.activeElement && document.activeElement !== cv) document.activeElement.blur(); pos(e); S.C.down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà relâché */ } if (S.inst.press) S.inst.press(...S.C.world(S.C.mx, S.C.my), e.button, e); });
    cv.addEventListener('pointermove', (e) => { if (!S || S.rj) return; pos(e); if (S.inst.moved) S.inst.moved(...S.C.world(S.C.mx, S.C.my), e); });
    const up = (e) => { if (!S || !S.C.down) return; pos(e); S.C.down = false; if (S.inst.release) S.inst.release(...S.C.world(S.C.mx, S.C.my), e.button); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    $('akeysBtn').onclick = keyPanel;
    if (TOUCH) {
      document.body.classList.add('tac'); const q = $('akeysBtn'); q.textContent = '?'; q.title = 'Comment jouer'; q.setAttribute('aria-label', q.title); q.onclick = () => $('arcade').classList.toggle('aide');
      $('aRoom').textContent = '👥'; $('aRoom').setAttribute('aria-label', 'Joueurs');
      document.addEventListener('pointerdown', (e) => { if (e.target !== q) $('arcade').classList.remove('aide'); }, true);
      if (typeof ResizeObserver === 'function') new ResizeObserver(() => { const l = $('atools').offsetWidth; if (l) document.body.style.setProperty('--ato', l + 'px'); }).observe($('atools')); // le chat se range à côté de la barre
    } $('aReplay').onclick = revoir;
  }

  /** Réglage changé en direct : les écrans déjà ouverts lisent la même configuration. */
  function setCfg(c) { if (!S) return; const t = S.cfg.teams; Object.assign(S.cfg, c); S.cfg.teams = t; S.sig = ''; }
  GM.Arcade = { open, close, push, setCfg, frame, init, resize, toast, players(l) { if (S) { l.forEach((p, i) => { if (S.players[i]) Object.assign(S.players[i], p); }); S.plv = (S.plv || 0) + 1; } }, get state() { return S; }, get rejeu() { return !!(S && S.rj && S.rj.on); } };
})();
