/* Logique et rendu Pac-Man multijoueur (1 vs Tous ou Pac-Man tournant).
   Pac-Man fuit les fantômes et mange les gommes.
   Une super-gomme permet à Pac-Man de manger les fantômes pendant une durée limitée. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  // Cartes prédéfinies : 1 = mur, 0 = gomme, 2 = super-gomme, 3 = spawn fantômes (maison), 4 = spawn Pacman
  const MAP_PETITE = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,0,0,0,0,1,0,0,0,0,0,2,1],
    [1,0,1,1,0,1,1,0,1,1,0,1,1,0,1],
    [1,0,1,1,0,0,0,0,0,1,0,1,1,0,1],
    [1,0,0,0,0,1,1,3,1,1,0,0,0,0,1],
    [1,1,1,0,1,1,3,3,3,1,1,0,1,1,1],
    [1,0,0,0,0,1,1,1,1,1,0,0,0,0,1],
    [1,0,1,1,0,0,0,4,0,0,0,1,1,0,1],
    [1,0,0,1,0,1,1,1,1,1,0,1,0,0,1],
    [1,1,0,1,0,0,0,0,0,0,0,1,0,1,1],
    [1,2,0,0,0,1,1,0,1,1,0,0,0,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  ];

  const MAP_MOYENNE = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,2,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,0,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,1],
    [1,1,1,1,0,1,3,3,3,3,3,3,3,1,0,1,1,1,1],
    [1,0,0,0,0,1,3,1,1,3,1,1,3,1,0,0,0,0,1],
    [1,1,1,1,0,1,3,3,3,3,3,3,3,1,0,1,1,1,1],
    [1,1,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,2,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,2,1],
    [1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,0,1],
    [1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  ];

  class PacmanGame {
    constructor(config) {
      this.config = {
        pacSpeed: config.pacSpeed || 1.1,
        ghostSpeed: config.ghostSpeed || 0.95,
        powerDur: config.powerDur || 6,
        mapSize: config.mapSize || 'moyenne',
        duration: config.duration || 150,
        mode: config.mode || 'oneVsAll',
        ...config,
      };

      this.mapTemplate = this.config.mapSize === 'petite' ? MAP_PETITE : MAP_MOYENNE;
      this.rows = this.mapTemplate.length;
      this.cols = this.mapTemplate[0].length;

      // Copie de la carte avec gommes
      this.map = this.mapTemplate.map((r) => r.slice());
      this.totalPellets = 0;
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          if (this.map[y][x] === 0 || this.map[y][x] === 2) this.totalPellets++;
        }
      }
      this.pelletsLeft = this.totalPellets;

      // Trouver les points de spawn
      this.ghostSpawn = { x: 9, y: 9 };
      this.pacSpawn = { x: 9, y: 12 };
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          if (this.map[y][x] === 3) this.ghostSpawn = { x, y };
          if (this.map[y][x] === 4) this.pacSpawn = { x, y };
        }
      }

      // Initialiser les joueurs (0 = Pac-Man, 1..N = Fantômes)
      const rawPlayers = config.players || [];
      this.players = rawPlayers.map((p, i) => ({
        idx: i,
        name: p.name || 'Joueur ' + (i + 1),
        color: p.color || GM.COLORS[i % GM.COLORS.length],
        type: p.type || 'human',
        role: i === 0 ? 'pacman' : 'ghost',
        score: 0,
        lives: i === 0 ? 3 : 99,
        x: i === 0 ? this.pacSpawn.x + 0.5 : this.ghostSpawn.x + 0.5 + (i - 1) * 0.2,
        y: i === 0 ? this.pacSpawn.y + 0.5 : this.ghostSpawn.y + 0.5,
        vx: 0, vy: 0,
        nextVx: 0, nextVy: 0,
        respawnTimer: 0,
      }));

      this.powerTimer = 0; // Temps restant de la super-gomme
      this.timeLeft = this.config.duration;
      this.phase = 'play'; // play | over
      this.winner = null;

      this.msgs = [];
      this.msgSeq = 0;
      this.fx = [];
      this.fxSeq = 0;
      this.effects = [];
      this.dirty = true;
    }

    get pacman() { return this.players.find((p) => p.role === 'pacman') || this.players[0]; }
    get ghosts() { return this.players.filter((p) => p.role === 'ghost'); }

    say(text) { this.msgs.push({ seq: ++this.msgSeq, text }); if (this.msgs.length > 12) this.msgs.shift(); this.dirty = true; }
    emit(kind, data) { this.fx.push(Object.assign({ seq: ++this.fxSeq, kind }, data)); if (this.fx.length > 40) this.fx.shift(); this.dirty = true; }

    /* Entrées : changer la direction d'un joueur. */
    handle(action, from) {
      if (this.phase === 'over') return false;
      const p = this.players[from];
      if (!p || p.respawnTimer > 0) return false;
      if (action.type === 'dir') {
        p.nextVx = action.vx || 0;
        p.nextVy = action.vy || 0;
        this.dirty = true;
        return true;
      }
      return false;
    }

    /* Boucle physique. */
    update(dt) {
      if (this.phase === 'over') return;

      // Compte à rebours de la partie
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this._endGame('time');
        return;
      }

      // Compte à rebours de la super-gomme
      if (this.powerTimer > 0) {
        this.powerTimer -= dt;
        if (this.powerTimer <= 0) {
          this.powerTimer = 0;
          this.say('Les fantômes reprennent leurs forces !');
        }
      }

      // Mise à jour de chaque joueur
      for (const p of this.players) {
        if (p.respawnTimer > 0) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.respawnTimer = 0;
            p.x = p.role === 'pacman' ? this.pacSpawn.x + 0.5 : this.ghostSpawn.x + 0.5;
            p.y = p.role === 'pacman' ? this.pacSpawn.y + 0.5 : this.ghostSpawn.y + 0.5;
          }
          continue;
        }

        // Bots : IA basique (changer de direction aux intersections ou poursuivre Pac-Man)
        if (p.type === 'bot') this._updateBot(p, dt);

        // Appliquer la direction voulue si pas de collision
        const baseSpeed = p.role === 'pacman' ? 4 * this.config.pacSpeed : 3.6 * this.config.ghostSpeed;
        const speed = (p.role === 'ghost' && this.powerTimer > 0) ? baseSpeed * 0.6 : baseSpeed;

        if (p.nextVx !== 0 || p.nextVy !== 0) {
          const testX = p.x + p.nextVx * speed * dt;
          const testY = p.y + p.nextVy * speed * dt;
          if (!this._collides(testX, testY, 0.4)) {
            p.vx = p.nextVx;
            p.vy = p.nextVy;
          }
        }

        // Avancer
        const nx = p.x + p.vx * speed * dt;
        const ny = p.y + p.vy * speed * dt;
        if (!this._collides(nx, ny, 0.4)) {
          p.x = nx;
          p.y = ny;
        } else {
          p.vx = 0; p.vy = 0;
        }

        // Pac-Man mange les gommes
        if (p.role === 'pacman') {
          const gx = Math.floor(p.x), gy = Math.floor(p.y);
          if (gx >= 0 && gx < this.cols && gy >= 0 && gy < this.rows) {
            const cell = this.map[gy][gx];
            if (cell === 0) { // Gomme simple
              this.map[gy][gx] = -1;
              p.score += 10;
              this.pelletsLeft--;
              this.emit('eat', { x: gx, y: gy });
            } else if (cell === 2) { // Super-gomme
              this.map[gy][gx] = -1;
              p.score += 50;
              this.pelletsLeft--;
              this.powerTimer = this.config.powerDur;
              this.say('Pac-Man a mangé une super-gomme !');
              this.emit('powerpellet', { x: gx, y: gy });
            }
          }

          // Victoire si toutes les gommes sont mangées
          if (this.pelletsLeft <= 0) {
            this._endGame('pellets');
            return;
          }
        }
      }

      // Collisions entre Pac-Man et Fantômes
      const pac = this.pacman;
      if (pac && pac.respawnTimer <= 0) {
        for (const g of this.ghosts) {
          if (g.respawnTimer > 0) continue;
          const dist = Math.hypot(pac.x - g.x, pac.y - g.y);
          if (dist < 0.6) {
            if (this.powerTimer > 0) {
              // Pac-Man mange le fantôme !
              pac.score += 200;
              g.respawnTimer = 5; // Réapparaît au bout de 5 secondes au centre
              this.say(`Pac-Man a mangé ${g.name} ! (+200 pts)`);
              this.emit('eatghost', { x: g.x, y: g.y, ghost: g.idx });
            } else {
              // Le fantôme attrape Pac-Man !
              pac.lives--;
              g.score += 500;
              this.say(`${g.name} a attrapé Pac-Man !`);
              this.emit('catchpacman', { x: pac.x, y: pac.y, ghost: g.idx });

              if (this.config.mode === 'ffa') {
                // En mode FFA, le fantôme qui a attrapé Pac-Man devient Pac-Man !
                pac.role = 'ghost';
                g.role = 'pacman';
                pac.x = this.ghostSpawn.x + 0.5; pac.y = this.ghostSpawn.y + 0.5;
                g.x = this.pacSpawn.x + 0.5; g.y = this.pacSpawn.y + 0.5;
                this.say(`${g.name} devient le nouveau Pac-Man !`);
              } else {
                // Mode 1 vs Tous : Pac-Man perd une vie
                if (pac.lives <= 0) {
                  this._endGame('pac_dead');
                  return;
                } else {
                  pac.respawnTimer = 2; // Invulnérabilité / replace
                }
              }
            }
          }
        }
      }

      this.dirty = true;
    }

    _updateBot(b, dt) {
      if (Math.random() < 0.05 || (b.vx === 0 && b.vy === 0)) {
        const dirs = [
          { vx: 1, vy: 0 }, { vx: -1, vy: 0 },
          { vx: 0, vy: 1 }, { vx: 0, vy: -1 },
        ];
        const valid = dirs.filter((d) => !this._collides(b.x + d.vx * 0.5, b.y + d.vy * 0.5, 0.4));
        if (valid.length) {
          const chosen = valid[Math.floor(Math.random() * valid.length)];
          b.nextVx = chosen.vx;
          b.nextVy = chosen.vy;
        }
      }
    }

    _collides(x, y, r) {
      const minX = Math.floor(x - r), maxX = Math.floor(x + r);
      const minY = Math.floor(y - r), maxY = Math.floor(y + r);
      for (let cy = minY; cy <= maxY; cy++) {
        for (let cx = minX; cx <= maxX; cx++) {
          if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows) return true;
          if (this.mapTemplate[cy][cx] === 1) return true; // Mur
        }
      }
      return false;
    }

    _endGame(reason) {
      this.phase = 'over';
      const pac = this.pacman;
      if (reason === 'pellets') {
        this.winner = pac.idx;
        this.say(`Pac-Man (${pac.name}) a mangé toutes les gommes et gagne !`);
      } else if (reason === 'pac_dead') {
        const bestGhost = this.ghosts.reduce((prev, curr) => (curr.score > prev.score ? curr : prev), this.ghosts[0]);
        this.winner = bestGhost ? bestGhost.idx : null;
        this.say(`Pac-Man a été éliminé ! Les fantômes gagnent.`);
      } else {
        // Temps écoulé : le joueur au plus haut score gagne
        const best = this.players.reduce((prev, curr) => (curr.score > prev.score ? curr : prev), this.players[0]);
        this.winner = best ? best.idx : null;
        this.say(`Temps écoulé ! ${best ? best.name : 'Personne'} gagne.`);
      }
      this.dirty = true;
    }

    snapshot() {
      return {
        phase: this.phase,
        winner: this.winner,
        timeLeft: Math.ceil(this.timeLeft),
        powerTimer: Math.ceil(this.powerTimer),
        pelletsLeft: this.pelletsLeft,
        totalPellets: this.totalPellets,
        cols: this.cols,
        rows: this.rows,
        msgs: this.msgs.map((m) => ({ seq: m.seq, text: m.text })),
        effects: this.effects.slice(),
        map: this.map.map((r) => r.slice()),
        players: this.players.map((p) => ({
          idx: p.idx, name: p.name, color: p.color, type: p.type, role: p.role,
          score: p.score, lives: p.lives, x: p.x, y: p.y, vx: p.vx, vy: p.vy,
          respawnTimer: p.respawnTimer,
        })),
        msg: this.msgs[this.msgs.length - 1],
      };
    }

    /* Rendu Canvas */
    draw(ctx, width, height, ui, state) {
      const s = state || this;
      if (!s || !s.cols || !s.rows || !s.map || !s.players) return;
      const cell = Math.min(width / (s.cols + 2), height / (s.rows + 2));
      const ox = (width - s.cols * cell) / 2;
      const oy = (height - s.rows * cell) / 2;

      ctx.fillStyle = '#05070c';
      ctx.fillRect(0, 0, width, height);

      // 1. Dessiner la carte (murs et gommes)
      for (let y = 0; y < s.rows; y++) {
        for (let x = 0; x < s.cols; x++) {
          const px = ox + x * cell, py = oy + y * cell;
          const cellType = s.map[y][x];
          if (MAP_MOYENNE[y] && MAP_MOYENNE[y][x] === 1) {
            ctx.fillStyle = '#1e295d';
            ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          } else if (cellType === 0) { // Petite gomme
            ctx.fillStyle = '#ffb8ae';
            ctx.beginPath();
            ctx.arc(px + cell / 2, py + cell / 2, cell * 0.12, 0, Math.PI * 2);
            ctx.fill();
          } else if (cellType === 2) { // Super-gomme
            ctx.fillStyle = '#ffb8ff';
            ctx.beginPath();
            ctx.arc(px + cell / 2, py + cell / 2, cell * 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 2. Dessiner les joueurs
      s.players.forEach((p) => {
        if (p.respawnTimer > 0) return;
        const px = ox + p.x * cell;
        const py = oy + p.y * cell;
        const r = cell * 0.4;

        if (p.role === 'pacman') {
          // Pac-Man (cercle jaune avec bouche)
          ctx.fillStyle = '#ffcc00';
          ctx.beginPath();
          ctx.arc(px, py, r, 0.2 * Math.PI, 1.8 * Math.PI);
          ctx.lineTo(px, py);
          ctx.closePath();
          ctx.fill();
        } else {
          // Fantôme
          const isFrightened = s.powerTimer > 0;
          ctx.fillStyle = isFrightened ? '#2563eb' : p.color;
          ctx.beginPath();
          ctx.arc(px, py - r * 0.2, r, Math.PI, 0, false);
          ctx.lineTo(px + r, py + r);
          ctx.lineTo(px - r, py + r);
          ctx.closePath();
          ctx.fill();

          // Yeux
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(px - r * 0.3, py - r * 0.2, r * 0.25, 0, Math.PI * 2);
          ctx.arc(px + r * 0.3, py - r * 0.2, r * 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000';
          ctx.beginPath();
          ctx.arc(px - r * 0.3, py - r * 0.2, r * 0.12, 0, Math.PI * 2);
          ctx.arc(px + r * 0.3, py - r * 0.2, r * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }

        // Nom du joueur au-dessus
        ctx.fillStyle = '#fff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, px, py - r - 4);
      });

      // 3. HUD à droite
      const hx = width - 180;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(hx, 10, 170, height - 20);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Pac-Man Battle', hx + 10, 35);
      ctx.font = '12px sans-serif';
      ctx.fillText(`Temps: ${s.timeLeft}s`, hx + 10, 60);
      ctx.fillText(`Gommes: ${s.pelletsLeft}/${s.totalPellets}`, hx + 10, 80);
      if (s.powerTimer > 0) {
        ctx.fillStyle = '#60a5fa';
        ctx.fillText(`Power Mode: ${s.powerTimer}s`, hx + 10, 100);
      }

      let yy = 130;
      s.players.forEach((p) => {
        ctx.fillStyle = p.color;
        const roleLbl = p.role === 'pacman' ? '🟡 Pac' : '👻 Fant';
        ctx.fillText(`${roleLbl} ${p.name}: ${p.score} pts`, hx + 10, yy);
        yy += 18;
      });

      yy += 20;
      ctx.fillStyle = '#aaa';
      ctx.font = '11px sans-serif';
      ctx.fillText('Flèches / ZQSD :', hx + 10, yy); yy += 15;
      ctx.fillText('Se diriger', hx + 10, yy);
    }

    static drawSnapshot(ctx, width, height, v, ui) {
      PacmanGame.prototype.draw.call(null, ctx, width, height, ui, v);
    }
  }

  GM.Pacman = PacmanGame;
})();
