/* Logique de partie (exécutée en local ou chez l'hôte en ligne). */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const now = () => performance.now();

  class Game {
    constructor(config) {
      this.config = JSON.parse(JSON.stringify(config));
      const c = this.config;
      this.world = new GM.World(c.cols, c.rows, { gravity: c.gravity || 28, friction: c.friction != null ? c.friction : 0.3 });
      this.lier();
      this.players = c.players.map((p, i) => ({
        idx: i, name: p.name, color: p.color, type: p.type, lv: p.lv, sym: p.sym != null ? p.sym : i, inv: [], shield: 0, skip: false, out: false, pending: {},
      }));
      this.puppet = null; // joueur contrôlé par un admin (panneau de triche)
      this.puppetBy = null; // place de l'admin qui le contrôle
      this.effSeq = 0;
      this.turn = 0;
      this.turnCount = 0;
      this.phase = 'aim';
      this.dropsLeft = 1;
      this.effects = [];
      this.boxes = [];
      this.boxId = 1;
      this.winner = null;
      this.winTokens = [];
      this.draw = false;
      this.preview = false;
      this.afterResolve = null;
      this.rs = { t: 0, calm: 0 };
      this.acc = 0;
      this.fx = [];
      this.fxSeq = 0;
      this.msgs = [];
      this.msgSeq = 0;
      this.aims = {};
      this.botAt = 0;
      this.botUsed = false;
      this.dirty = true;
      this.startTurn();
    }

    lier() { this.world.shieldFactor = (owner) => (owner >= 0 && this.players[owner] && this.players[owner].shield > 0 ? 0.3 : 1); }
    get cur() { return this.players[this.turn]; }
    say(text) { this.msgs.push({ seq: ++this.msgSeq, text }); if (this.msgs.length > 12) this.msgs.shift(); this.dirty = true; }
    emit(kind, data) { this.fx.push(Object.assign({ seq: ++this.fxSeq, kind }, data)); if (this.fx.length > 40) this.fx.shift(); }
    enabledPowers() { return this.config.powers.filter((id) => GM.POWER[id]); }
    shielded(i) { return i >= 0 && this.players[i] && this.players[i].shield > 0; }
    active() { return this.players.filter((p) => !p.out); }

    /** Passe au joueur suivant encore en jeu (l'ordre reste le même toute la partie). */
    advance() {
      const n = this.players.length;
      for (let k = 0; k < n; k++) {
        this.turn = (this.turn + 1) % n;
        if (!this.players[this.turn].out) return;
      }
    }

    startTurn() {
      let guard = 0;
      if (this.cur.out) this.advance();
      for (;;) {
        const p = this.cur;
        this.effects = this.effects.filter((e) => e.caster !== this.turn);
        if (p.shield > 0) p.shield--;
        if (p.skip && guard++ < 20) {
          p.skip = false;
          this.say(`${p.name} passe son tour`);
          this.turnCount++;
          this.advance();
          continue;
        }
        break;
      }
      this.dropsLeft = 1;
      this.preview = false;
      this.botUsed = false;
      this.botJob = null;
      this.phase = 'aim';
      this.botAt = now() + 900;
      const c = this.config;
      if (c.powersOn && this.enabledPowers().length && this.boxes.length < c.maxBoxes &&
          Math.random() < (c.boxChance || 0)) this.spawnBox();
      this.dirty = true;
    }

    spawnBox() {
      const c = this.config, w = this.world;
      for (let tries = 0; tries < 80; tries++) {
        const x = 0.6 + Math.random() * (c.cols - 1.2);
        let surface = c.rows;
        for (const b of w.bodies) if (Math.abs(b.x - x) < b.r + 0.45) surface = Math.min(surface, b.y - b.r);
        const hi = surface - 0.55, lo = Math.max(0.9, surface - c.rows * 0.6);
        if (hi < lo) continue;
        const y = lo + Math.random() * (hi - lo);
        let ok = true;
        for (const b of w.bodies) if (Math.hypot(b.x - x, b.y - y) < b.r + 0.5) { ok = false; break; }
        for (const bx of this.boxes) if (Math.hypot(bx.x - x, bx.y - y) < 1.3) { ok = false; break; }
        if (!ok) continue;
        this.boxes.push({ id: this.boxId++, x, y });
        this.emit('boxspawn', { x, y });
        this.dirty = true;
        return true;
      }
      return false;
    }

    dropProps(pi, x) {
      const p = this.players[pi], pend = p.pending;
      let scale = 1;
      if (pend.grow) scale *= 1.5;
      if (pend.shrink) scale *= 0.5;
      const r = 0.5 * scale;
      x = Math.max(r, Math.min(this.config.cols - r, x));
      const bomb = !!pend.bomb;
      return { x, y: -r - 0.3, r, owner: bomb ? -1 : pi, caster: pi, kind: bomb ? 'bomb' : 'token',
        bounce: pend.bounce && !pend.sticky ? 0.82 : 0, sticky: !!pend.sticky && !bomb, fresh: true };
    }

    /** Actions venant de l'interface, du réseau ou d'un bot. */
    handle(a, from) {
      if (!a) return false;
      if (a.type === 'cheat') return this.players[from] && !this.players[from].out ? this.cheat(a, from) : false;
      // L'admin qui joue à la place d'un autre agit pour lui pendant son tour.
      if (this.puppet === this.turn && from === this.puppetBy) from = this.turn;
      // Visée : seulement le joueur dont c'est le tour, et un nombre borné à la largeur de la cuve.
      if (a.type === 'aim') {
        if (from !== this.turn || typeof a.x !== 'number' || !isFinite(a.x)) return false;
        this.aims[from] = Math.max(0, Math.min(this.config.cols, a.x));
        this.dirty = true;
        return true;
      }
      if (this.phase === 'over') return false;
      if (from !== this.turn || this.phase !== 'aim') return false;
      if (a.type === 'drop') return this.drop(a.x);
      if (a.type === 'power') return this.usePower(from, a.id, a.target);
      return false;
    }

    drop(x) {
      if (typeof x !== 'number' || !isFinite(x)) return false;
      const props = this.dropProps(this.turn, x);
      this.cur.pending = {};
      this.world.add(props);
      this.aims[this.turn] = undefined;
      this.beginResolve('drop');
      GM.sfx && GM.sfx('drop');
      return true;
    }

    beginResolve(kind) {
      this.phase = 'resolve';
      this.afterResolve = kind;
      this.rs = { t: 0, calm: 0 };
      this.acc = 0;
      this.dirty = true;
    }

    validToken(pi, id) {
      const b = this.world.byId(id);
      if (!b || b.kind !== 'token' || b.owner < 0) return null;
      if (b.owner !== pi && this.shielded(b.owner)) return null;
      return b;
    }

    usePower(pi, id, target) {
      const p = this.players[pi];
      const k = p.inv.indexOf(id);
      if (k < 0 || !GM.POWER[id]) return false;
      const others = this.players.filter((o) => o.idx !== pi);
      let ok = true;
      const nm = p.name, pw = GM.POWER[id];
      switch (id) {
        case 'swap': {
          const a = target && this.validToken(pi, target[0]), b = target && this.validToken(pi, target[1]);
          if (!a || !b || a.owner === b.owner) { ok = false; break; }
          const o = a.owner; a.owner = b.owner; b.owner = o;
          this.emit('swap', { a: [a.x, a.y], b: [b.x, b.y] });
          break;
        }
        case 'delete': {
          const b = target != null && this.validToken(pi, target);
          if (!b) { ok = false; break; }
          this.world.remove(b);
          this.emit('poof', { x: b.x, y: b.y, color: this.players[b.owner].color });
          break;
        }
        case 'helium': {
          const b = target != null && this.validToken(pi, target);
          if (!b) { ok = false; break; }
          if (b.static) {
            // Pion collant ou collé au miel : tout le tas s'envole avec lui.
            const pile = this.world.liftCluster(b);
            b.helium = 7; // ballon visible sur le pion visé
            this.say(pile.length > 1 ? `${pile.length} pions collés s’envolent ensemble` : 'Le pion s’envole avec son miel');
          } else b.helium = 7;
          break;
        }
        case 'skip':
        case 'shrink':
        case 'colorblind': {
          const t = this.players[target];
          if (!t || t.idx === pi || t.shield > 0 || t.out) { ok = false; break; }
          if (id === 'skip') t.skip = true;
          else if (id === 'shrink') t.pending.shrink = true;
          else {
            this.effects = this.effects.filter((e) => !(e.kind === id && e.target === t.idx));
            this.effects.push({ kind: id, caster: pi, target: t.idx, seed: ++this.effSeq + Math.floor(Math.random() * 1e6) });
          }
          break;
        }
        case 'bounce':
          for (const o of others) if (o.shield <= 0) o.pending.bounce = true;
          break;
        case 'bomb': p.pending.bomb = true; break;
        case 'grow': p.pending.grow = true; break;
        case 'sticky': p.pending.sticky = true; break;
        case 'double': this.dropsLeft++; break;
        case 'shield': p.shield = 2; break; // décompté au début de ses tours : protège jusqu'à son 2e tour suivant
        case 'preview': this.preview = true; break;
        case 'zoomout': case 'nausea': case 'dark':
          this.effects = this.effects.filter((e) => !(e.kind === id && e.caster === pi));
          this.effects.push({ kind: id, caster: pi, exempt: this.players.filter((o) => o.shield > 0).map((o) => o.idx) });
          break;
        default: ok = false;
      }
      if (!ok) return false;
      p.inv.splice(k, 1);
      let tname = '';
      if (pw.target === 'player') tname = ' sur ' + this.players[target].name;
      this.say(`${nm} utilise ${pw.icon} ${pw.name}${tname}`);
      this.emit('power', { id, by: pi });
      GM.sfx && GM.sfx('power');
      if (id === 'delete' || id === 'helium' || id === 'swap') this.beginResolve('power');
      this.dirty = true;
      return true;
    }

    /** Nouvelle taille de cuve en pleine partie : les pions gardent leur place, puis retombent. */
    resize(cols, rows) {
      const c = this.config, w = this.world, dy = rows - c.rows;
      c.cols = cols; c.rows = rows; w.w = cols; w.h = rows;
      for (const b of w.bodies) { b.y += dy; b.x = Math.max(b.r, Math.min(cols - b.r, b.x)); b.fresh = false; }
      this.boxes = this.boxes.filter((b) => (b.y += dy) > 0.5 && b.x < cols - 0.5);
      this.aims = {};
      if (this.phase === 'aim' && w.bodies.length) this.beginResolve('power');
      this.say(`Nouveau plateau : ${cols} × ${rows}`);
    }

    cheat(a, from) {
      const c = this.config;
      if (a.give && GM.POWER[a.give] && this.players[from]) {
        this.players[from].inv.push(a.give);
        this.emit('pickup', { owner: from, id: a.give, x: c.cols / 2, y: 0 });
      }
      if (a.set) {
        const s = a.set;
        const dim = (v, lo, hi, d) => (isFinite(v) && v ? Math.max(lo, Math.min(hi, v | 0)) : d);
        if (s.cols || s.rows) this.resize(dim(s.cols, 4, 60, c.cols), dim(s.rows, 3, 40, c.rows));
        if (s.winCount) c.winCount = Math.max(2, Math.min(20, s.winCount | 0));
        if (s.winMode) c.winMode = s.winMode === 'line' ? 'line' : 'group';
        if (s.gravity) { c.gravity = Math.max(6, Math.min(60, +s.gravity)); this.world.g = c.gravity; }
        if (s.friction != null) { c.friction = Math.max(0, Math.min(1, +s.friction)); this.world.friction = c.friction; }
        if (s.boxChance != null) c.boxChance = Math.max(0, Math.min(1, +s.boxChance || 0));
        if (s.maxBoxes) c.maxBoxes = Math.max(1, Math.min(8, s.maxBoxes | 0));
        if (s.maxInv) c.maxInv = Math.max(1, Math.min(9, s.maxInv | 0));
        if (s.powersOn != null) c.powersOn = !!s.powersOn;
        if (Array.isArray(s.powers)) c.powers = s.powers.filter((id) => GM.POWER[id]);
      }
      if (a.box) this.spawnBox();
      if (a.force) this.forceEnd();
      if (a.end && this.phase !== 'over') { this.phase = 'over'; this.draw = true; this.winner = null; this.say('Fin de partie forcée : match nul'); }
      if (a.puppet !== undefined) {
        const i = a.puppet;
        const ok = i != null && i !== from && this.players[i] && !this.players[i].out;
        this.puppet = ok ? i : null;
        this.puppetBy = ok ? from : null;
        this.botJob = null;
        if (this.puppet === this.turn) this.botAt = now() + 600;
      }
      this.dirty = true;
      return true;
    }

    /**
     * Fin de tour forcée par l'hôte : si les pions bougent encore, on les fige là où ils sont ;
     * si un joueur tarde à jouer, on passe au suivant.
     */
    forceEnd() {
      if (this.phase === 'resolve') {
        for (const b of this.world.bodies.slice()) {
          if (b.kind === 'bomb') this.world.remove(b);
          b.helium = 0;
          b.fresh = false;
        }
        this.world.flushLift();
        this.worldEvents();
        this.world.freeze();
        this.checkBoxes();
        this.say('L’hôte a forcé la fin du tour');
        this.onSettled();
        return true;
      }
      if (this.phase === 'aim') {
        this.say(`L’hôte a passé le tour de ${this.cur.name}`);
        this.aims[this.turn] = undefined;
        this.turnCount++;
        this.advance();
        this.startTurn();
        return true;
      }
      return false;
    }

    /** Retire un joueur de la partie : ses pions restent, son tour est sauté. */
    removePlayer(i, why) {
      const p = this.players[i];
      if (!p || p.out) return;
      p.out = true;
      p.inv = [];
      p.pending = {};
      p.skip = false;
      this.aims[i] = undefined;
      if (this.puppet === i || this.puppetBy === i) { this.puppet = null; this.puppetBy = null; }
      this.effects = this.effects.filter((e) => e.caster !== i && e.target !== i);
      this.say(`${p.name} ${why || 'est exclu de la partie'}`);
      const left = this.active();
      if (this.phase !== 'over' && left.length <= 1) {
        this.phase = 'over';
        if (left.length === 1) {
          this.winner = left[0].idx;
          this.winTokens = [];
          this.say(`${left[0].name} gagne : il ne reste plus que lui`);
          this.emit('win', { owner: this.winner });
        } else this.draw = true;
      } else if (this.phase === 'aim' && this.turn === i) {
        this.turnCount++;
        this.advance();
        this.startTurn();
      }
      this.dirty = true;
    }

    collect(box, owner) {
      const p = this.players[owner];
      this.boxes = this.boxes.filter((b) => b !== box);
      const list = this.enabledPowers();
      if (!list.length) return;
      const id = list[Math.floor(Math.random() * list.length)];
      this.emit('pickup', { owner, id, x: box.x, y: box.y });
      GM.sfx && GM.sfx('pickup');
      if (p.inv.length >= this.config.maxInv) { this.say(`${p.name} : inventaire plein, ${GM.POWER[id].name} perdu`); return; }
      p.inv.push(id);
      this.say(`${p.name} obtient ${GM.POWER[id].icon} ${GM.POWER[id].name}`);
    }

    checkBoxes() {
      if (!this.boxes.length) return;
      for (const box of this.boxes.slice()) {
        for (const b of this.world.bodies) {
          if (b.kind !== 'token' || b.owner < 0) continue;
          if (Math.hypot(b.x - box.x, b.y - box.y) < b.r + 0.38) { this.collect(box, b.owner); break; }
        }
      }
    }

    worldEvents() {
      let gone = 0;
      for (const e of this.world.events) {
        if (e.type === 'explode') { this.emit('explode', { x: e.x, y: e.y, r: e.r }); GM.sfx && GM.sfx('boom'); }
        else if (e.type === 'escape') { this.emit('escape', { x: e.x }); if (!e.lift) gone++; }
        else if (e.type === 'pop') this.emit('poof', { x: e.x, y: e.y, color: '#ffffff' });
        else if (e.type === 'stick') this.emit('stick', { x: e.x, y: e.y });
      }
      if (gone) this.say(gone > 1 ? `${gone} pions se sont envolés !` : 'Un pion s’est envolé !');
      this.world.events.length = 0;
    }

    update(dt) {
      if (this.phase === 'resolve') {
        this.acc += Math.min(dt, 0.1);
        let n = 0;
        while (this.acc >= GM.DT && n < 6) {
          this.acc -= GM.DT;
          n++;
          const done = GM.settleStep(this.world, this.rs);
          this.worldEvents();
          this.checkBoxes();
          if (done) { this.world.freeze(); this.onSettled(); break; }
        }
        this.dirty = true;
      } else if (this.phase === 'aim' && this.cur.type === 'bot' && this.puppet !== this.turn && now() >= this.botAt) {
        this.botThink();
      }
    }

    checkWin() {
      const best = GM.bestChains(this.world.bodies, this.config.winMode);
      const N = this.config.winCount;
      const order = [this.turn].concat(this.players.map((p) => p.idx).filter((i) => i !== this.turn));
      for (const i of order) if (!this.players[i].out && best[i] && best[i].length >= N) return { owner: i, ids: best[i] };
      return null;
    }

    onSettled() {
      const win = this.checkWin();
      if (win) {
        this.winner = win.owner;
        this.winTokens = win.ids;
        this.phase = 'over';
        this.say(`${this.players[win.owner].name} gagne !`);
        this.emit('win', { owner: win.owner });
        GM.sfx && GM.sfx('win');
        return;
      }
      if (this.afterResolve === 'drop') {
        let full = false;
        for (const b of this.world.bodies) { if (b.fresh && b.y < 0) full = true; b.fresh = false; }
        if (full) {
          this.phase = 'over';
          this.draw = true;
          this.say('Le plateau est plein : match nul');
          return;
        }
        this.dropsLeft--;
        if (this.dropsLeft > 0) { this.phase = 'aim'; this.botAt = now() + 700; this.dirty = true; return; }
        this.turnCount++;
        this.advance();
        this.startTurn();
      } else {
        this.phase = 'aim';
        this.botAt = now() + 600;
      }
      this.dirty = true;
    }

    /* ---------------- Bot ---------------- */
    /**
     * Le bot réfléchit par petits morceaux (quelques ms par image) pour ne jamais figer le jeu.
     */
    botThink() {
      const p = this.cur, pi = this.turn;
      if (!this.botJob || this.botJob.pi !== pi) {
        const lv = Bot.level(p.lv || this.config.botLevel);
        if (!this.botUsed && p.inv.length && Math.random() < lv.power) {
          this.botUsed = true;
          const plan = Bot.pickPower(this, pi);
          if (plan && this.usePower(pi, plan.id, plan.target)) { this.botAt = now() + 800; return; }
        }
        this.botJob = { pi, it: Bot.thinkDrop(this, pi) };
      }
      const end = now() + BOT_BUDGET;
      let r;
      do r = this.botJob.it.next(); while (!r.done && now() < end);
      if (!r.done) return;
      this.botJob = null;
      this.aims[pi] = r.value;
      this.drop(r.value);
    }

    snapshot() {
      return {
        cols: this.config.cols, rows: this.config.rows, config: this.config,
        bodies: this.world.toSnap(),
        players: this.players.map((p) => ({ name: p.name, color: p.color, type: p.type, sym: p.sym, out: p.out, inv: p.inv.slice(), shield: p.shield, skip: p.skip, pending: Object.assign({}, p.pending) })),
        puppet: this.puppet, puppetBy: this.puppetBy,
        turn: this.turn, turnCount: this.turnCount, phase: this.phase, dropsLeft: this.dropsLeft,
        effects: this.effects, boxes: this.boxes, winner: this.winner, winTokens: this.winTokens, draw: this.draw,
        preview: this.preview, fx: this.fx, msgs: this.msgs, aims: this.aims,
      };
    }
  }

  /* ---------------- IA du bot ---------------- */
  const BOT_BUDGET = 6; // ms de réflexion par image
  // Niveaux : nombre de lâchers essayés, part de hasard, envie d'utiliser ses pouvoirs,
  // chance de jouer n'importe où, poids donné aux menaces adverses.
  const LEVELS = {
    easy: { label: 'Facile', samples: 4, noise: 40, power: 0.3, blunder: 0.6, threat: 1 },
    normal: { label: 'Moyen', samples: 22, noise: 3, power: 0.7, blunder: 0, threat: 3 },
    hard: { label: 'Difficile', samples: 30, noise: 0.5, power: 1, blunder: 0, threat: 3, look: 4 },
  };
  const Bot = {
    LEVELS,
    level(id) { return LEVELS[id] || LEVELS.normal; },
    evalWorld(world, pi, N, mode, token, threat) {
      const best = GM.bestChains(world.bodies, mode);
      const mine = best[pi] ? best[pi].length : 0;
      let s = mine * 12;
      if (mine >= N) s += 100000;
      for (const k in best) {
        if (+k === pi) continue;
        const L = best[k].length;
        s -= L * L * (threat || 3);
        if (L >= N) s -= 50000;
      }
      if (token) {
        if (token.y < 0.2) s -= 400;
        // bonus de blocage : toucher des pions adverses
        for (const b of world.bodies) {
          if (b === token || b.kind !== 'token' || b.owner < 0) continue;
          if (Math.hypot(b.x - token.x, b.y - token.y) < b.r + token.r + 0.08) s += b.owner === pi ? 4 : 2;
        }
      }
      return s;
    },
    /** Essaie n lâchers répartis sur la largeur depuis `world` et note chacun (générateur : rend la main souvent). */
    *tryDrops(game, world, pi, n, lv) {
      const c = game.config;
      const out = [];
      for (let i = 0; i < n; i++) {
        const x = 0.5 + ((c.cols - 1) * (i + 0.5)) / n + (Math.random() - 0.5) * 0.15;
        const w = world.clone();
        const tok = w.add(game.dropProps(pi, x));
        let box = 0, k = 0;
        const st = { t: 0, calm: 0 };
        while (!GM.settleStep(w, st)) {
          if (!(k % 4) && game.boxes.length && tok.kind === 'token') {
            for (const bx of game.boxes) if (Math.hypot(tok.x - bx.x, tok.y - bx.y) < tok.r + 0.38) box = 1;
          }
          if (++k % 40 === 0) yield;
        }
        w.freeze();
        const live = w.bodies.indexOf(tok) >= 0 ? tok : null;
        out.push({ x, w, s: Bot.evalWorld(w, pi, c.winCount, c.winMode, live, lv.threat) + box * 25 + Math.random() * lv.noise });
        yield;
      }
      return out;
    },
    *thinkDrop(game, pi) {
      const c = game.config;
      const lv = Bot.level(game.players[pi].lv || c.botLevel);
      if (lv.blunder && Math.random() < lv.blunder) return 0.5 + Math.random() * (c.cols - 1);
      const nB = game.world.bodies.length;
      const cap = nB > 150 ? Math.ceil(lv.samples / 2) : lv.samples;
      const n = Math.max(Math.min(5, cap), Math.min(cap, Math.round(c.cols * (lv.look ? 3 : 2))));
      const cands = (yield* Bot.tryDrops(game, game.world, pi, n, lv)).sort((p, q) => q.s - p.s);
      // Niveau difficile : pour les meilleurs coups, regarde la meilleure réponse du joueur suivant.
      if (lv.look && cands.length > 1 && nB <= 150) {
        let nxt = pi;
        for (let k = 1; k <= game.players.length; k++) {
          const j = (pi + k) % game.players.length;
          if (!game.players[j].out && j !== pi) { nxt = j; break; }
        }
        if (nxt !== pi) {
          const top = cands.slice(0, lv.look);
          for (const cd of top) {
            if (cd.s >= 50000) continue; // coup gagnant : inutile d'aller plus loin
            const rep = yield* Bot.tryDrops(game, cd.w, nxt, Math.max(6, Math.min(10, c.cols)), { threat: 3, noise: 0 });
            cd.s -= Math.max(...rep.map((r) => r.s)) * 0.8;
          }
          top.sort((p, q) => q.s - p.s);
          return top[0].x;
        }
      }
      return cands[0].x;
    },
    /** Version d'un seul tenant (tests). */
    pickDrop(game, pi) {
      const it = Bot.thinkDrop(game, pi);
      let r;
      do r = it.next(); while (!r.done);
      return r.value;
    },
    pickPower(game, pi) {
      const p = game.players[pi];
      const id = p.inv[Math.floor(Math.random() * p.inv.length)];
      const pw = GM.POWER[id];
      if (!pw.target) return { id };
      const others = game.players.filter((o) => o.idx !== pi && o.shield <= 0 && !o.out);
      if (pw.target === 'player') {
        if (!others.length) return null;
        const nxt = others[Math.floor(Math.random() * others.length)];
        return { id, target: nxt.idx };
      }
      const best = GM.bestChains(game.world.bodies, game.config.winMode);
      let bigOwner = -1, bigLen = 0;
      for (const o of others) if (best[o.idx] && best[o.idx].length > bigLen) { bigLen = best[o.idx].length; bigOwner = o.idx; }
      if (bigOwner < 0) return null;
      const victims = best[bigOwner];
      const victim = victims[Math.floor(victims.length / 2)];
      if (pw.target === 'token') return { id, target: victim };
      const mine = game.world.bodies.filter((b) => b.kind === 'token' && b.owner === pi);
      if (!mine.length) return null;
      const myBest = new Set(best[pi] || []);
      const loner = mine.find((b) => !myBest.has(b.id)) || mine[0];
      return { id, target: [loner.id, victim] };
    },
  };

  GM.Bot = Bot;
  GM.Game = Game;
  GM.MorpionGame = Game;
})();
