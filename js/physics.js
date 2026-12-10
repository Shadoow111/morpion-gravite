/* Moteur physique maison : cercles, gravité, murs gauche/droite/fond, pas de plafond. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const SLOP = 0.004;
  const MARGIN = 0.02;
  // Des sphères roulent : entre deux pions le frottement est faible, sinon elles tiendraient en équilibre l'une sur l'autre.
  const ROLL = 0.15;
  GM.DT = 1 / 120;
  const LIFT_ACC = 9, LIFT_MAX = 5;

  class World {
    constructor(w, h, o) {
      o = o || {};
      this.w = w;
      this.h = h;
      this.g = o.gravity != null ? o.gravity : 28;
      this.friction = o.friction != null ? o.friction : 0.3;
      this.bombRadius = 2.8;
      this.bombPower = 15;
      this.bodies = [];
      this.nextId = 1;
      this.events = [];
      this.shieldFactor = null; // (owner) => multiplicateur de recul de bombe
      this.perched = false;
    }

    add(p) {
      const b = Object.assign(
        { id: this.nextId, x: 0, y: 0, vx: 0, vy: 0, r: 0.5, owner: -1, caster: -1, kind: 'token',
          bounce: 0, sticky: false, static: false, helium: 0, fuse: -1, fresh: false, lift: 0 },
        p
      );
      if (b.id >= this.nextId) this.nextId = b.id + 1;
      this.bodies.push(b);
      return b;
    }
    remove(b) {
      const i = this.bodies.indexOf(b);
      if (i >= 0) this.bodies.splice(i, 1);
    }
    byId(id) {
      for (const b of this.bodies) if (b.id === id) return b;
      return null;
    }
    clone() {
      const w = new World(this.w, this.h, { gravity: this.g, friction: this.friction });
      w.bodies = this.bodies.map((b) => Object.assign({}, b));
      w.nextId = this.nextId;
      w.shieldFactor = this.shieldFactor;
      w.bombRadius = this.bombRadius;
      w.bombPower = this.bombPower;
      return w;
    }
    inv(b) {
      return b.static ? 0 : 1 / (b.r * b.r);
    }

    contacts() {
      const bs = this.bodies.slice().sort((a, b) => a.x - a.r - (b.x - b.r));
      const cs = [];
      for (let i = 0; i < bs.length; i++) {
        const a = bs[i];
        const reach = a.x + a.r + MARGIN;
        for (let j = i + 1; j < bs.length; j++) {
          const b = bs[j];
          if (b.x - b.r > reach) break;
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r + MARGIN;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr) continue;
          const ia = this.inv(a), ib = this.inv(b);
          if (ia + ib === 0) continue;
          let d = Math.sqrt(d2), nx, ny;
          if (d < 1e-7) { nx = 0; ny = -1; d = 0; } else { nx = dx / d; ny = dy / d; }
          cs.push({ a, b, nx, ny, ia, ib, jn: 0, jt: 0, bias: 0, mn: 1 / (ia + ib), wall: null, mu: this.friction * ROLL });
        }
      }
      for (const b of this.bodies) {
        if (b.static) continue;
        const ib = this.inv(b);
        if (b.x - b.r < MARGIN) cs.push({ a: null, b, nx: 1, ny: 0, ia: 0, ib, jn: 0, jt: 0, bias: 0, mn: 1 / ib, wall: 'L' , mu: this.friction });
        if (b.x + b.r > this.w - MARGIN) cs.push({ a: null, b, nx: -1, ny: 0, ia: 0, ib, jn: 0, jt: 0, bias: 0, mn: 1 / ib, wall: 'R' , mu: this.friction });
        if (b.y + b.r > this.h - MARGIN) cs.push({ a: null, b, nx: 0, ny: -1, ia: 0, ib, jn: 0, jt: 0, bias: 0, mn: 1 / ib, wall: 'B' , mu: this.friction });
      }
      return cs;
    }

    step(dt) {
      const g = this.g;
      for (const b of this.bodies) {
        if (b.static) continue;
        b.vy += g * dt;
        if (b.helium > 0) {
          b.vy -= g * 4.6 * dt;
          b.vx *= 0.98;
          b.helium -= dt;
          if (b.helium <= 0) { b.helium = 0; this.events.push({ type: 'pop', x: b.x, y: b.y }); }
        }
        b.vx *= 0.9995;
        b.vy *= 0.9995;
      }
      // Tas collant gonflé à l'hélium : tous ses pions montent d'un bloc, sans se déformer.
      for (const b of this.bodies) {
        if (!b.lift) continue;
        b.vx = 0;
        b.vy = Math.max(-LIFT_MAX, b.vy - LIFT_ACC * dt);
        b.y += b.vy * dt;
      }
      const cs = this.contacts();
      this.unbalance(cs, dt);
      for (const c of cs) {
        const a = c.a, b = c.b;
        const vn = (b.vx - (a ? a.vx : 0)) * c.nx + (b.vy - (a ? a.vy : 0)) * c.ny;
        // Le collant absorbe tout rebond
        const e = (a && a.sticky) || b.sticky ? 0 : Math.max(a ? a.bounce : 0, b.bounce);
        c.bias = vn < -1.5 ? -e * vn : 0;
      }
      for (let it = 0; it < 10; it++) {
        for (const c of cs) {
          const a = c.a, b = c.b;
          let rvx = b.vx - (a ? a.vx : 0), rvy = b.vy - (a ? a.vy : 0);
          const vn = rvx * c.nx + rvy * c.ny;
          let dj = (c.bias - vn) * c.mn;
          const nj = Math.max(c.jn + dj, 0);
          dj = nj - c.jn;
          c.jn = nj;
          if (a) { a.vx -= dj * c.nx * c.ia; a.vy -= dj * c.ny * c.ia; }
          b.vx += dj * c.nx * c.ib; b.vy += dj * c.ny * c.ib;
          rvx = b.vx - (a ? a.vx : 0); rvy = b.vy - (a ? a.vy : 0);
          const tx = -c.ny, ty = c.nx;
          const vt = rvx * tx + rvy * ty;
          let djt = -vt * c.mn;
          const mx = c.mu * c.jn;
          const nt = Math.max(-mx, Math.min(mx, c.jt + djt));
          djt = nt - c.jt;
          c.jt = nt;
          if (a) { a.vx -= djt * tx * c.ia; a.vy -= djt * ty * c.ia; }
          b.vx += djt * tx * c.ib; b.vy += djt * ty * c.ib;
        }
      }
      for (const b of this.bodies) {
        if (b.static) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      for (let it = 0; it < 3; it++) {
        for (const c of cs) {
          const a = c.a, b = c.b;
          let pen, nx = c.nx, ny = c.ny;
          if (!a) {
            if (c.wall === 'L') pen = b.r - b.x;
            else if (c.wall === 'R') pen = b.x + b.r - this.w;
            else pen = b.y + b.r - this.h;
          } else {
            const dx = b.x - a.x, dy = b.y - a.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > 1e-7) { nx = dx / d; ny = dy / d; }
            pen = a.r + b.r - d;
          }
          if (pen <= SLOP) continue;
          const ia = a ? this.inv(a) : 0, ib = this.inv(b);
          if (ia + ib === 0) continue;
          const k = ((pen - SLOP) * 0.6) / (ia + ib);
          if (a) { a.x -= nx * k * ia; a.y -= ny * k * ia; }
          b.x += nx * k * ib; b.y += ny * k * ib;
        }
      }
      // Collant & mèche des bombes
      // Le pion collant se fige au premier contact et reste collant toute la partie :
      // tout pion qui le touche ensuite y reste collé (sans devenir collant à son tour).
      const glue = (s, by) => {
        s.static = true; s.bounce = 0; s.vx = 0; s.vy = 0;
        // Attrapé par un tas qui s'envole : il part avec lui.
        if (by && by.lift) { s.lift = 1; s.vy = by.vy; s.helium = 0; }
        this.events.push({ type: 'stick', x: s.x, y: s.y });
      };
      for (const c of cs) {
        for (const s of [c.a, c.b]) {
          if (!s) continue;
          if (s.sticky && !s.static && c.wall !== 'L' && c.wall !== 'R') glue(s);
          if (s.kind === 'bomb' && s.fuse < 0) s.fuse = 0.18;
        }
        if (c.a) {
          if (c.a.sticky && !c.b.sticky && !c.b.static && c.b.kind === 'token') glue(c.b, c.a);
          else if (c.b.sticky && !c.a.sticky && !c.a.static && c.a.kind === 'token') glue(c.a, c.b);
        }
      }
      for (const b of this.bodies.slice()) {
        if (b.kind === 'bomb' && b.fuse >= 0) {
          b.fuse -= dt;
          if (b.fuse <= 0) this.explode(b);
        } else if (b.y < -5 && b.vy < 0) {
          this.remove(b);
          this.events.push({ type: 'escape', x: b.x, y: -1, owner: b.owner, lift: !!b.lift });
        }
      }
    }

    /**
     * Une sphère posée sur une seule autre sphère, sans appui sur le côté, est en équilibre instable :
     * on la pousse du côté où elle penche (ou d'un côté fixe si elle est pile au centre) pour qu'elle roule.
     */
    unbalance(cs, dt) {
      const info = new Map();
      const note = (body, other, up) => {
        if (body.static) return;
        let o = info.get(body);
        if (!o) info.set(body, (o = { n: 0, sup: null }));
        o.n++;
        if (up && other) o.sup = other;
      };
      for (const c of cs) {
        if (!c.a) { note(c.b, null, false); continue; }
        note(c.b, c.a, c.ny < -0.5);
        note(c.a, c.b, c.ny > 0.5);
      }
      this.perched = false;
      for (const [b, o] of info) {
        if (o.n !== 1 || !o.sup || b.helium > 0) continue;
        const dx = b.x - o.sup.x;
        if (Math.abs(dx) > (b.r + o.sup.r) * 0.35) continue;
        const dir = Math.abs(dx) > 1e-4 ? Math.sign(dx) : b.id % 2 ? 1 : -1;
        b.vx += dir * this.g * 0.12 * dt;
        this.perched = true;
      }
    }

    /**
     * Hélium sur un pion figé par le miel : le pion collant et tout ce qui y est collé forment un tas
     * (deux pions sont liés si l'un des deux est collant). Tout le tas s'envole d'un bloc.
     */
    liftCluster(start) {
      const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 0.08;
      const seen = new Set([start]);
      const todo = [start];
      while (todo.length) {
        const a = todo.pop();
        for (const b of this.bodies) {
          if (seen.has(b) || !b.static || b.kind !== 'token' || !(a.sticky || b.sticky) || !near(a, b)) continue;
          seen.add(b);
          todo.push(b);
        }
      }
      for (const b of seen) { b.lift = 1; b.vx = 0; b.vy = 0; b.fresh = false; }
      return [...seen];
    }

    /** Fin de tour forcée ou trop longue : le tas en train de s'envoler sort du plateau. */
    flushLift() {
      for (const b of this.bodies.slice()) {
        if (!b.lift) continue;
        this.remove(b);
        this.events.push({ type: 'escape', x: b.x, y: -1, owner: b.owner, lift: true });
      }
    }

    explode(bomb) {
      this.remove(bomb);
      const R = this.bombRadius * (bomb.r / 0.5);
      for (const b of this.bodies) {
        if (b.static) continue;
        let dx = b.x - bomb.x, dy = b.y - bomb.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > R) continue;
        if (d < 1e-6) { dx = 0; dy = -1; } else { dx /= d; dy /= d; }
        const f = this.shieldFactor ? this.shieldFactor(b.owner) : 1;
        const v = this.bombPower * (1 - d / R) * f * (0.5 / b.r);
        b.vx += dx * v;
        b.vy += dy * v - v * 0.25;
      }
      this.events.push({ type: 'explode', x: bomb.x, y: bomb.y, r: R });
    }

    maxSpeed() {
      let m = 0;
      for (const b of this.bodies) {
        if (b.static) continue;
        const s = b.vx * b.vx + b.vy * b.vy;
        if (s > m) m = s;
      }
      return Math.sqrt(m);
    }
    busy() {
      for (const b of this.bodies) if (b.helium > 0 || b.lift || b.kind === 'bomb') return true;
      return false;
    }
    freeze() {
      for (const b of this.bodies) { b.vx = 0; b.vy = 0; }
    }

    toSnap() {
      return this.bodies.map((b) => [b.id, b.x, b.y, b.r, b.owner, b.kind === 'bomb' ? 1 : 0, b.bounce,
        b.sticky ? 1 : 0, b.static ? 1 : 0, b.helium, b.fuse, b.caster, b.fresh ? 1 : 0, b.vx, b.vy, b.lift ? 1 : 0]);
    }
    static fromSnap(arr, w, h, o) {
      const world = new World(w, h, o);
      for (const a of arr) world.add(GM.bodyFromSnap(a));
      return world;
    }
  }

  GM.bodyFromSnap = function (a) {
    return { id: a[0], x: a[1], y: a[2], r: a[3], owner: a[4], kind: a[5] ? 'bomb' : 'token', bounce: a[6],
      sticky: !!a[7], static: !!a[8], helium: a[9], fuse: a[10], caster: a[11], fresh: !!a[12], vx: a[13], vy: a[14], lift: a[15] ? 1 : 0 };
  };

  /** Un pas de "résolution" ; renvoie true quand le monde est au repos. */
  /*
   * Le tour se termine quand plus rien ne bouge à l'œil : soit tout est quasi immobile pendant 0,3 s,
   * soit aucun pion ne s'est déplacé de plus de 0,05 case sur les 0,6 dernière seconde (une glissade
   * d'un pixel ne bloque plus le tour). Au pire, on s'arrête au bout de 7 s.
   */
  const WINDOW = 0.6, CREEP = 0.05;
  GM.settleStep = function (world, st) {
    world.step(GM.DT);
    st.t += GM.DT;
    const busy = world.busy();
    if (world.maxSpeed() < 0.08 && !busy) {
      st.calm += GM.DT;
      if (st.calm > 0.3) return true;
    } else st.calm = 0;
    if (!st.ref || busy) { st.ref = new Map(world.bodies.map((b) => [b.id, [b.x, b.y]])); st.refT = st.t; }
    else if (st.t - st.refT >= WINDOW) {
      let moved = 0;
      for (const b of world.bodies) {
        const r = st.ref.get(b.id);
        moved = r ? Math.max(moved, Math.hypot(b.x - r[0], b.y - r[1])) : Infinity;
      }
      if (moved < CREEP && st.t > 0.5) return true;
      st.ref = new Map(world.bodies.map((b) => [b.id, [b.x, b.y]]));
      st.refT = st.t;
    }
    if (st.t > 7) { world.flushLift(); return true; }
    return false;
  };

  GM.simulate = function (world, onStep) {
    const st = { t: 0, calm: 0 };
    let n = 0;
    while (!GM.settleStep(world, st)) {
      if (onStep) onStep(world, n);
      n++;
    }
    world.freeze();
    return world;
  };

  /* --- Analyse des groupes --- */
  GM.neighbors = function (bodies) {
    const toks = bodies.filter((b) => b.kind === 'token' && b.owner >= 0);
    const nb = new Map();
    for (const t of toks) nb.set(t.id, []);
    const s = toks.slice().sort((a, b) => a.x - a.r - (b.x - b.r));
    for (let i = 0; i < s.length; i++) {
      const a = s[i];
      for (let j = i + 1; j < s.length; j++) {
        const b = s[j];
        if (b.x - b.r > a.x + a.r + 0.08) break;
        const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r + 0.07;
        if (dx * dx + dy * dy <= rr * rr) { nb.get(a.id).push(b); nb.get(b.id).push(a); }
      }
    }
    return { toks, nb };
  };

  /** Plus grand groupe (contact) ou plus longue ligne (alignement) par joueur. */
  GM.bestChains = function (bodies, mode) {
    const { toks, nb } = GM.neighbors(bodies);
    const best = {};
    const put = (owner, ids) => {
      if (!best[owner] || ids.length > best[owner].length) best[owner] = ids;
    };
    if (mode === 'line') {
      const COS = Math.cos((26 * Math.PI) / 180);
      for (const a of toks) {
        put(a.owner, [a.id]);
        for (const b of nb.get(a.id)) {
          if (b.owner !== a.owner) continue;
          let dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          dx /= d; dy /= d;
          const chain = [a.id, b.id];
          const used = new Set(chain);
          let cur = b;
          for (;;) {
            let pick = null, bestDot = COS;
            for (const c of nb.get(cur.id)) {
              if (c.owner !== a.owner || used.has(c.id)) continue;
              const ex = c.x - cur.x, ey = c.y - cur.y, el = Math.hypot(ex, ey) || 1;
              const dot = (ex * dx + ey * dy) / el;
              if (dot > bestDot) { bestDot = dot; pick = c; }
            }
            if (!pick) break;
            chain.push(pick.id); used.add(pick.id); cur = pick;
          }
          put(a.owner, chain);
        }
      }
    } else {
      const seen = new Set();
      for (const t of toks) {
        if (seen.has(t.id)) continue;
        const comp = [], stack = [t];
        seen.add(t.id);
        while (stack.length) {
          const c = stack.pop();
          comp.push(c.id);
          for (const n of nb.get(c.id)) if (n.owner === t.owner && !seen.has(n.id)) { seen.add(n.id); stack.push(n); }
        }
        put(t.owner, comp);
      }
    }
    return best;
  };

  GM.World = World;
})();
