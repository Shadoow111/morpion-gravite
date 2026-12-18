/* Logique et rendu Tetris multijoueur. Tour par tour, chaque joueur pose ses pièces
   sur sa propre grille. Lignes complètes = points, dépassement = élimination.
   L'hôte fait autorité ; les clients reçoivent des snapshots et les affichent. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    O: [[0, 1, 1], [0, 1, 1], [0, 0, 0]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  };
  const SHAPE_KEYS = Object.keys(SHAPES); // I, J, L, O, S, T, Z

  function rotate(matrix) {
    const n = matrix.length, m = matrix[0].length;
    const out = Array.from({ length: m }, () => Array(n).fill(0));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < m; x++) out[x][n - 1 - y] = matrix[y][x];
    return out;
  }
  function shapeW(s) { return s[0].length; }
  function shapeH(s) { return s.length; }

  class TetrisGame {
    constructor(config) {
      this.config = {
        cols: config.cols || 10,
        rows: config.rows || 20,
        fallSpeed: config.fallSpeed || 1,
        antiTower: config.antiTower !== false,
        bonusOn: config.bonusOn !== false,
        bonusRate: Math.max(0, Math.min(1, config.bonusRate || 0.3)),
        maxPieces: config.maxPieces || 25,
        ...config,
      };
      this.players = (config.players || []).map((p, i) => ({
        idx: i, name: p.name || 'Joueur ' + (i + 1), color: p.color || '#888',
        type: p.type || 'human', sym: p.sym != null ? p.sym : i,
        score: 0, pieces: 0, out: false, skip: false, shield: 0,
        inv: [], grid: Array(this.config.rows).fill().map(() => Array(this.config.cols).fill(null)),
      }));
      this.turn = 0;
      this.phase = 'aim'; // aim | lock | over
      this.winner = null;
      this.fx = [];
      this.msgs = [];
      this.msgSeq = 0;
      this.fxSeq = 0;
      this.dirty = true;

      // Pièce courante
      this.piece = null;
      this.next = null;
      this.dropAcc = 0;
      this.dropInterval = 700 / this.config.fallSpeed;

      // Bonus actifs (effets visuels sur les clients)
      this.effects = [];

      this._spawnPiece();
      this.dirty = true;
    }

    get cur() { return this.players[this.turn]; }
    active() { return this.players.filter((p) => !p.out); }

    say(text) { this.msgs.push({ seq: ++this.msgSeq, text }); if (this.msgs.length > 12) this.msgs.shift(); this.dirty = true; }
    emit(kind, data) { this.fx.push(Object.assign({ seq: ++this.fxSeq, kind }, data)); if (this.fx.length > 40) this.fx.shift(); this.dirty = true; }

    _randPieceType() {
      return SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
    }

    _spawnPiece() {
      const p = this.cur;
      if (p.out) { this._advanceTurn(); return; }
      const type = this.next || this._randPieceType();
      this.next = this._randPieceType();
      const grid = SHAPES[type];
      const w = shapeW(grid), h = shapeH(grid);
      const x = Math.max(0, Math.min(this.config.cols - w, Math.floor((this.config.cols - w) / 2)));
      this.piece = { type, grid, w, h, x, y: -h, owner: this.turn, locked: false };
      this.dropAcc = 0;
      this.phase = 'aim';
      this.dirty = true;
    }

    _advanceTurn() {
      const n = this.players.length;
      for (let k = 0; k < n; k++) {
        this.turn = (this.turn + 1) % n;
        if (!this.players[this.turn].out) break;
      }
      const stillActive = this.active().length;
      if (stillActive <= 1) {
        const survivor = this.players.find((p) => !p.out);
        this._endGame(survivor ? survivor.idx : null);
      } else {
        this._spawnPiece();
      }
    }

    move(dx) {
      if (this.phase !== 'aim' || !this.piece || this.piece.locked) return false;
      const p = this.piece;
      const nx = p.x + dx;
      if (nx < 0 || nx + p.w > this.config.cols) return false;
      if (this._collides(p.grid, nx, p.y)) return false;
      p.x = nx;
      this.dirty = true;
      return true;
    }

    rotate() {
      if (this.phase !== 'aim' || !this.piece || this.piece.locked) return false;
      const p = this.piece;
      const ng = rotate(p.grid);
      const nw = shapeW(ng), nh = shapeH(ng);
      const nx = Math.max(0, Math.min(this.config.cols - nw, p.x));
      const ny = Math.max(0, Math.min(this.config.rows - nh, p.y));
      if (this._collides(ng, nx, ny)) return false;
      p.grid = ng; p.w = nw; p.h = nh; p.x = nx; p.y = ny;
      this.dirty = true;
      return true;
    }

    stepDown() {
      if (this.phase !== 'aim' || !this.piece || this.piece.locked) return false;
      const p = this.piece;
      if (this._collides(p.grid, p.x, p.y + 1)) {
        this._lock();
        return false;
      }
      p.y += 1;
      this.dirty = true;
      return true;
    }

    hardDrop() {
      if (this.phase !== 'aim' || !this.piece || this.piece.locked) return false;
      const p = this.piece;
      while (!this._collides(p.grid, p.x, p.y + 1)) p.y += 1;
      this._lock();
    }

    _collides(grid, x, y) {
      for (let gy = 0; gy < grid.length; gy++) {
        for (let gx = 0; gx < grid[0].length; gx++) {
          if (!grid[gy][gx]) continue;
          const wx = x + gx, wy = y + gy;
          if (wx < 0 || wx >= this.config.cols || wy >= this.config.rows) return true;
          if (wy >= 0 && this.cur.grid[wy][wx] != null) return true;
        }
      }
      return false;
    }

    _lock() {
      const p = this.piece;
      p.locked = true;
      const owner = this.cur;
      for (let gy = 0; gy < p.grid.length; gy++) {
        for (let gx = 0; gx < p.grid[0].length; gx++) {
          if (!p.grid[gy][gx]) continue;
          const wx = p.x + gx, wy = p.y + gy;
          if (wx >= 0 && wx < this.config.cols && wy >= 0 && wy < this.config.rows) {
            owner.grid[wy][wx] = owner.idx;
          }
        }
      }
      owner.pieces++;
      this._clearLines(owner);
      this._checkTopOut(owner);
      this.emit('lock', { owner: owner.idx, x: p.x, y: p.y, w: p.w, h: p.h, grid: p.grid.map((r) => r.slice()) });
      this._maybeBonus(owner);
      this._advanceTurn();
    }

    _clearLines(owner) {
      let cleared = 0;
      for (let y = this.config.rows - 1; y >= 0; y--) {
        const row = owner.grid[y];
        if (row.every((cell) => cell != null)) {
          owner.grid.splice(y, 1);
          owner.grid.unshift(Array(this.config.cols).fill(null));
          cleared++;
          y++;
        }
      }
      if (cleared > 0) {
        const pts = [0, 40, 100, 300, 1200][cleared] || (1200 + (cleared - 5) * 300);
        owner.score += pts * this.config.fallSpeed;
        this.say(`${owner.name} efface ${cleared} ligne${cleared > 1 ? 's' : ''} (+${pts} pts)`);
        this.emit('lineclear', { owner: owner.idx, y: 0, count: cleared, pts });
      }
      return cleared;
    }

    _checkTopOut(owner) {
      for (let y = 0; y < Math.min(2, this.config.rows); y++) {
        for (let x = 0; x < this.config.cols; x++) {
          if (owner.grid[y][x] != null) {
            owner.out = true;
            this.say(`${owner.name} est éliminé (tour trop haute)`);
            this.emit('topout', { owner: owner.idx });
            return;
          }
        }
      }
    }

    _maybeBonus(owner) {
      if (!this.config.bonusOn) return;
      if (Math.random() > this.config.bonusRate) return;
      const pool = ['nausea', 'grow', 'skip', 'shield'];
      const id = pool[Math.floor(Math.random() * pool.length)];
      const targets = this.players.filter((p) => p.idx !== owner.idx && !p.out && p.shield <= 0);
      if (!targets.length) return;
      const target = targets[Math.floor(Math.random() * targets.length)];
      this._applyBonus(owner.idx, id, target.idx);
    }

    _applyBonus(casterIdx, id, targetIdx) {
      const caster = this.players[casterIdx];
      const target = this.players[targetIdx];
      if (!target || target.out) return;
      target.inv.push(id);
      this.effects.push({ kind: id, caster: casterIdx, target: targetIdx, until: Date.now() + 8000 });
      this.emit('bonus', { id, by: casterIdx, to: targetIdx });
      let txt = '';
      if (id === 'nausea') txt = `${caster.name} rend ${target.name} nauséeux (plateau qui ondule)`;
      else if (id === 'grow') txt = `${caster.name} donne une pièce géante à ${target.name}`;
      else if (id === 'skip') { target.skip = true; txt = `${caster.name} fait passer le tour de ${target.name}`; }
      else if (id === 'shield') { target.shield = 2; txt = `${caster.name} donne un bouclier à ${target.name}`; }
      this.say(txt);
    }

    _endGame(winnerIdx) {
      this.phase = 'over';
      this.winner = winnerIdx;
      const w = this.players[winnerIdx];
      if (w) this.say(`${w.name} gagne la partie !`);
      else this.say('Match nul');
      this.dirty = true;
    }

    handle(action, from) {
      if (!action) return false;
      if (action.type === 'cheat') {
        if (GM.isAdminName && this.players[from] && GM.isAdminName(this.players[from].name)) {
          if (action.give) this.players[from].inv.push(action.give);
          this.dirty = true;
          return true;
        }
        return false;
      }
      if (this.phase === 'over') return false;
      const p = this.players[from];
      if (!p || p.out || p.skip) return false;
      if (from !== this.turn) return false;
      if (action.type === 'move') return this.move(action.dx);
      if (action.type === 'rotate') return this.rotate();
      if (action.type === 'step') return this.stepDown();
      if (action.type === 'drop') { this.hardDrop(); return true; }
      if (action.type === 'power') return this._usePower(from, action.id, action.target);
      return false;
    }

    _usePower(pi, id, target) {
      const p = this.players[pi];
      const k = p.inv.indexOf(id);
      if (k < 0) return false;
      switch (id) {
        case 'skip': {
          const t = this.players[target];
          if (!t || t.idx === pi || t.out) return false;
          t.skip = true;
          p.inv.splice(k, 1);
          this.say(`${p.name} fait passer le tour de ${t.name}`);
          this.emit('power', { id, by: pi });
          return true;
        }
        case 'shield': {
          p.shield = 2;
          p.inv.splice(k, 1);
          this.say(`${p.name} prend un bouclier`);
          this.emit('power', { id, by: pi });
          return true;
        }
        default:
          p.inv.splice(k, 1);
          this.emit('power', { id, by: pi });
          return true;
      }
    }

    update(dt) {
      if (this.phase === 'over') return;
      const p = this.cur;
      if (p.skip) {
        p.skip = false;
        this.say(`${p.name} passe son tour`);
        this._advanceTurn();
        return;
      }

      // IA Tetris basique
      if (p.type === 'bot' && this.phase === 'aim') {
        if (!this.botActionAt || Date.now() > this.botActionAt) {
          const act = Math.random();
          if (act < 0.15) this.rotate();
          else if (act < 0.4) this.move(Math.random() < 0.5 ? -1 : 1);
          else if (act < 0.5) this.hardDrop();
          this.botActionAt = Date.now() + 200 + Math.random() * 400;
        }
      }

      this.dropAcc += dt * 1000;
      while (this.dropAcc >= this.dropInterval) {
        this.dropAcc -= this.dropInterval;
        this.stepDown();
      }
      const now = Date.now();
      this.effects = this.effects.filter((e) => e.until > now);
      this.dirty = true;
    }

    snapshot() {
      return {
        phase: this.phase,
        turn: this.turn,
        winner: this.winner,
        cols: this.config.cols,
        rows: this.config.rows,
        fallSpeed: this.config.fallSpeed,
        antiTower: this.config.antiTower,
        bonusOn: this.config.bonusOn,
        bonusRate: this.config.bonusRate,
        maxPieces: this.config.maxPieces,
        msgs: this.msgs.map((m) => ({ seq: m.seq, text: m.text })),
        players: this.players.map((p) => ({
          idx: p.idx, name: p.name, color: p.color, type: p.type, sym: p.sym,
          score: p.score, pieces: p.pieces, out: p.out, skip: p.skip, shield: p.shield,
          inv: p.inv.slice(), grid: p.grid.map((row) => row.slice()),
        })),
        piece: this.piece ? {
          type: this.piece.type, x: this.piece.x, y: this.piece.y, w: this.piece.w, h: this.piece.h,
          grid: this.piece.grid.map((r) => r.slice()), owner: this.piece.owner,
        } : null,
        next: this.next,
        effects: this.effects.slice(),
        msg: this.msgs[this.msgs.length - 1],
      };
    }

    applySnapshot(s) {
      this.phase = s.phase;
      this.turn = s.turn;
      this.winner = s.winner;
      this.next = s.next;
      this.effects = s.effects || [];
      this.players.forEach((p, i) => {
        const sp = s.players[i];
        if (!sp) return;
        p.score = sp.score; p.pieces = sp.pieces; p.out = sp.out; p.skip = sp.skip;
        p.shield = sp.shield; p.inv = sp.inv.slice();
      });
      this.piece = s.piece ? {
        type: s.piece.type, x: s.piece.x, y: s.piece.y, w: s.piece.w, h: s.piece.h,
        grid: s.piece.grid.map((r) => r.slice()), owner: s.piece.owner, locked: true,
      } : null;
      this.dirty = true;
    }

    /* ---------- Rendu ---------- */

    /* Dessine à partir d'un objet `state` (cette instance ou un snapshot client).
       `state` doit exposer : config, players, piece, next, effects, turn, winner, phase. */
    draw(ctx, width, height, ui, state) {
      const s = state || this;
      if (!s || !s.config || !s.config.cols || !s.config.rows) return;
      ui = ui || {};
      const viewer = ui.viewer != null ? ui.viewer : s.turn;
      const cols = s.config.cols, rows = s.config.rows;
      const cell = Math.min(width / (cols + 4), height / (rows + 2));
      const ox = (width - cols * cell) / 2;
      const oy = (height - rows * cell) / 2;

      ctx.fillStyle = '#0b0e16';
      ctx.fillRect(0, 0, width, height);

      // Ligne rouge (limite d'élimination / tour trop haute)
      const limitY = Math.floor(s.config.rows * 0.2);
      ctx.fillStyle = 'rgba(255, 77, 109, 0.35)';
      ctx.fillRect(ox, oy + limitY * cell - 2, cols * cell, 4);

      // Grille vide
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= cols; x++) { ctx.moveTo(ox + x * cell, oy); ctx.lineTo(ox + x * cell, oy + rows * cell); }
      for (let y = 0; y <= rows; y++) { ctx.moveTo(ox, oy + y * cell); ctx.lineTo(ox + cols * cell, oy + y * cell); }
      ctx.stroke();

      // Une mini-grille par joueur (disposition en 3 colonnes)
      s.players.forEach((p) => {
        if (p.out) return;
        const gx = ox + (p.idx % 3) * (cols * cell + 12);
        const gy = oy + Math.floor(p.idx / 3) * (rows * cell + 12);
        const active = p.idx === s.turn && s.phase !== 'over';
        TetrisGame._drawGrid(ctx, p, s, gx, gy, cell, active);
      });

      // Pièce courante
      if (s.piece && !s.piece.locked) {
        const p = s.players[s.piece.owner];
        const gx = ox + (p.idx % 3) * (cols * cell + 12);
        const gy = oy + Math.floor(p.idx / 3) * (rows * cell + 12);
        TetrisGame._drawPiece(ctx, s.piece, gx, gy, cell, p.color);
      }

      TetrisGame._drawHUD(ctx, s, width, height, ui);

      // Effet actif sur le spectateur
      if (ui.viewer != null) {
        const mine = s.players[ui.viewer];
        if (mine) {
          const activeEff = (s.effects || []).filter((e) => e.target === ui.viewer);
          if (activeEff.length) {
            ctx.fillStyle = 'rgba(255, 0, 0, 0.25)';
            ctx.fillRect(0, 0, width, height);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 20px sans-serif';
            ctx.fillText('EFFET ACTIF: ' + activeEff.map((e) => (GM.POWER[e.kind] && GM.POWER[e.kind].name) || e.kind).join(', '), 20, 40);
          }
        }
      }
    }

    /* Rendu à partir d'un snapshot client (pas d'instance de jeu disponible). */
    static drawSnapshot(ctx, width, height, v, ui) {
      if (!v || !v.cols || !v.rows) return;
      const state = {
        config: {
          cols: v.cols, rows: v.rows, fallSpeed: v.fallSpeed || 1,
          antiTower: v.antiTower !== false, bonusOn: v.bonusOn !== false,
          bonusRate: v.bonusRate || 0, maxPieces: v.maxPieces || 25,
        },
        players: v.players || [],
        piece: v.piece || null,
        next: v.next || null,
        effects: v.effects || [],
        turn: v.turn || 0,
        winner: v.winner || null,
        phase: v.phase || 'aim',
        get cur() { return this.players[this.turn] || null; },
      };
      const bound = Object.create(state);
      bound.cur = state.players[state.turn] || null;
      TetrisGame.prototype.draw.call(bound, ctx, width, height, ui);
    }

    static _drawGrid(ctx, p, s, ox, oy, cell, active) {
      const rows = s.config.rows, cols = s.config.cols;
      ctx.fillStyle = p.out ? '#666' : (active ? p.color : '#ccc');
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(p.name + (p.out ? '  (éliminé)' : ''), ox, oy - 8);

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const owner = p.grid[y][x];
          if (owner == null) {
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.strokeRect(ox + x * cell, oy + y * cell, cell, cell);
            continue;
          }
          const oc = s.players[owner];
          const color = oc ? oc.color : '#888';
          ctx.fillStyle = color;
          ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
        }
      }
      ctx.fillStyle = '#aaa';
      ctx.font = '12px sans-serif';
      ctx.fillText(`Score: ${p.score}  Pièces: ${p.pieces}/${s.config.maxPieces}`, ox, oy + rows * cell + 14);
      if (p.inv.length) {
        ctx.fillStyle = '#fff';
        ctx.font = '14px sans-serif';
        ctx.fillText(p.inv.map((id) => (GM.POWER[id] && GM.POWER[id].icon) || '?').join(' '), ox, oy + rows * cell + 32);
      }
    }

    static _drawPiece(ctx, piece, ox, oy, cell, color) {
      ctx.fillStyle = color;
      for (let gy = 0; gy < piece.grid.length; gy++) {
        for (let gx = 0; gx < piece.grid[0].length; gx++) {
          if (!piece.grid[gy][gx]) continue;
          const wx = piece.x + gx, wy = piece.y + gy;
          if (wy < 0) continue;
          ctx.fillRect(ox + wx * cell + 1, oy + wy * cell + 1, cell - 2, cell - 2);
        }
      }
    }

    static _drawHUD(ctx, s, width, height, ui) {
      const hx = width - 180;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(hx, 10, 170, height - 20);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('Tetris', hx + 10, 35);
      ctx.font = '12px sans-serif';
      const cur = s.players[s.turn];
      ctx.fillText('Joueur actuel: ' + (cur ? cur.name : '?'), hx + 10, 60);
      ctx.fillText('Tour: ' + (s.turn + 1), hx + 10, 80);
      ctx.fillText('Pièce suivante: ' + (s.next || '?'), hx + 10, 100);

      let yy = 130;
      s.players.forEach((p, i) => {
        ctx.fillStyle = p.out ? '#666' : (i === s.turn ? p.color : '#ccc');
        ctx.fillText(`${p.name}: ${p.score} pts`, hx + 10, yy);
        yy += 18;
      });

      yy += 20;
      ctx.fillStyle = '#aaa';
      ctx.font = '11px sans-serif';
      ctx.fillText('← → : déplacer', hx + 10, yy); yy += 15;
      ctx.fillText('↑ / Espace : tourner', hx + 10, yy); yy += 15;
      ctx.fillText('↓ : descente rapide', hx + 10, yy); yy += 15;
      ctx.fillText('Entrée : poser', hx + 10, yy);
    }
  }

  GM.Tetris = TetrisGame;
})();
