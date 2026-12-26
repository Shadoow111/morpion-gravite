/* Riposte : le monde en volumes (collisions, tirs, chemins des bots) et les huit cartes. Aucun accès à la page ici. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, C = 2, RAY = 0.34, HT = 1.75, STEP = 0.42, GRAV = 20, JUMP = 7.1;
  // Drapeaux d'un volume : décor sans collision, invisible, traversé par les balles, nénuphar
  const DECOR = 1, INV = 2, VERRE = 4, PAD = 8;
  // Matières (dessinées par le shader) : 1 tôle, 2 brique, 3 bois, 4 herbe, 5 façade, 6 dalles, 7 sable, 8 lumineux
  class World {
    constructor(o) { Object.assign(this, { W: 60, H: 60, sky: [[0.36, 0.66, 0.96], [0.80, 0.92, 1]], cloud: [1, 1, 1], fog: [40, 130], water: null, zone: [30, 30, 0, 5], open: [], pads: [], off: [], sph: [], cyl: [], wedge: [], boxes: [] }, o); this.b = this.b || [0.5, 0.5, this.W - 0.5, this.H - 0.5]; }
    add(x, y, z, w, d, h, c, k, f, p) { this.boxes.push({ x0: x, y0: y, z0: z, x1: x + w, y1: y + d, z1: z + h, c, k: k || 0, f: f || 0, p: p === undefined ? -1 : p }); }
    /** Le même volume et son symétrique par rapport au centre : cartes équitables. */
    two(x, y, z, w, d, h, c, k, f, c2) { this.add(x, y, z, w, d, h, c, k, f); this.add(this.W - x - w, this.H - y - d, z, w, d, h, c2 || c, k, f); }
    /** Plan incliné : marches invisibles pour marcher, une pente pour l'œil. dir : côté le plus haut (0 est, 1 nord+, 2 ouest, 3 sud-). */
    ramp(x, y, z, w, d, h, dir, c, k) { const n = Math.ceil(h / 0.28), al = dir % 2 === 0; for (let i = 0; i < n; i++) { const t = dir < 2 ? i : n - 1 - i, L = (al ? w : d) / n, e = h * (i + 1) / n; if (al) this.add(x + t * L, y, z, L, d, e, c, k, INV); else this.add(x, y + t * L, z, w, L, e, c, k, INV); } this.wedge.push([x, y, z, w, d, h, dir, c, k]); }
    ramp2(x, y, z, w, d, h, dir, c, k) { this.ramp(x, y, z, w, d, h, dir, c, k); this.ramp(this.W - x - w, this.H - y - d, z, w, d, h, (dir + 2) % 4, c, k); }
    wall(h, c, k) { const { W, H } = this; for (const r of [[0, 0, W, 0.5], [0, H - 0.5, W, 0.5], [0, 0, 0.5, H], [W - 0.5, 0, 0.5, H]]) this.add(r[0], r[1], 0, r[2], r[3], h, c, k); }
    done() {
      this.gw = Math.ceil(this.W / C); this.gh = Math.ceil(this.H / C); this.g = Array.from({ length: this.gw * this.gh }, () => []);
      for (const b of this.boxes) if (!(b.f & DECOR)) for (let y = Math.max(0, Math.floor(b.y0 / C)); y < Math.min(this.gh, Math.ceil(b.y1 / C)); y++) for (let x = Math.max(0, Math.floor(b.x0 / C)); x < Math.min(this.gw, Math.ceil(b.x1 / C)); x++) this.g[x + y * this.gw].push(b);
      this.off = this.pads.map(() => false); return this;
    }
    /** Plus haut sommet des volumes qui touchent ce corps, ou -99 si rien ne gêne. */
    hit(x, y, z0, z1, R, pads) {
      let t = -99; const x0 = x - R, x1 = x + R, y0 = y - R, y1 = y + R, a = Math.max(0, Math.floor(x0 / C)), b = Math.min(this.gw - 1, Math.floor(x1 / C)), c = Math.max(0, Math.floor(y0 / C)), d = Math.min(this.gh - 1, Math.floor(y1 / C));
      for (let q = c; q <= d; q++) for (let p = a; p <= b; p++) for (const o of this.g[p + q * this.gw]) if (o.z1 > t && o.z1 > z0 && o.z0 < z1 && o.x1 > x0 && o.x0 < x1 && o.y1 > y0 && o.y0 < y1) { if (o.f & PAD && (!pads || this.off[o.p])) continue; t = o.z1; }
      return t;
    }
    ceil(x, y, z0, z1, R) { let t = 99; const a = Math.max(0, Math.floor((x - R) / C)), b = Math.min(this.gw - 1, Math.floor((x + R) / C)), c = Math.max(0, Math.floor((y - R) / C)), d = Math.min(this.gh - 1, Math.floor((y + R) / C)); for (let q = c; q <= d; q++) for (let p = a; p <= b; p++) for (const o of this.g[p + q * this.gw]) if (!(o.f & PAD) && o.z0 < t && o.z0 >= z0 && o.z0 < z1 && o.x1 > x - R && o.x0 < x + R && o.y1 > y - R && o.y0 < y + R) t = o.z0; return t; }
    /** Distance jusqu'au premier volume qui arrête une balle, au plus max. */
    ray(x, y, z, dx, dy, dz, max) {
      let cx = Math.floor(x / C), cy = Math.floor(y / C), best = max; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1; let tx = ((dx > 0 ? cx + 1 : cx) * C - x) * ix, ty = ((dy > 0 ? cy + 1 : cy) * C - y) * iy;
      for (let n = 0; n < 200; n++) {
        if (cx >= 0 && cy >= 0 && cx < this.gw && cy < this.gh) for (const o of this.g[cx + cy * this.gw]) {
          if (o.f & (VERRE | PAD)) continue; let a = (o.x0 - x) * ix, b = (o.x1 - x) * ix; if (a > b) { const t = a; a = b; b = t; } let c = (o.y0 - y) * iy, d = (o.y1 - y) * iy; if (c > d) { const t = c; c = d; d = t; } let e = (o.z0 - z) * iz, f = (o.z1 - z) * iz; if (e > f) { const t = e; e = f; f = t; }
          const lo = Math.max(a, c, e, 0), hi = Math.min(b, d, f); if (lo <= hi && lo < best) best = lo;
        } else if ((cx < 0 && dx <= 0) || (cy < 0 && dy <= 0) || (cx >= this.gw && dx >= 0) || (cy >= this.gh && dy >= 0)) return best;
        const t = Math.min(tx, ty); if (best <= t || t >= max) return best; if (tx < ty) { tx += Math.abs(C * ix); cx += sx; } else { ty += Math.abs(C * iy); cy += sy; }
      }
      return best;
    }
    /** Déplacement avec murs, marches et plafonds : le même pour les joueurs et les bots. o : { ghost, fly, up } */
    move(q, dx, dy, dt, o) {
      const gh = o && o.ghost, B = this.b; let nx = U.clamp(q.x + dx, B[0] + RAY, B[2] - RAY), ny = U.clamp(q.y + dy, B[1] + RAY, B[3] - RAY);
      const go = (x, y) => { if (gh) return true; const t = this.hit(x, y, q.z + 0.03, q.z + HT, RAY); if (t < -90) return true; if (t - q.z <= STEP && (q.vz || 0) <= 0.1 && this.hit(x, y, t + 0.01, t + HT, RAY) < -90) { q.z = t; return true; } return false; };
      if (nx !== q.x && go(nx, q.y)) q.x = nx; if (ny !== q.y && go(q.x, ny)) q.y = ny;
      if (o && o.fly) { const z = U.clamp(q.z + (o.up || 0), -1, 45); if (gh || this.hit(q.x, q.y, z + 0.03, z + HT, RAY) < -90) q.z = z; q.vz = 0; q.gr = false; return; }
      q.vz = Math.max(-30, (q.vz || 0) - GRAV * dt); let z = q.z + q.vz * dt;
      if (q.vz > 0) { const c = gh ? 99 : this.ceil(q.x, q.y, q.z + HT - 0.1, z + HT, RAY); if (c < 99) { z = c - HT; q.vz = 0; } q.z = z; q.gr = false; return; }
      const g = this.under(q.x, q.y, q.z + (gh ? STEP : 0.06), RAY); if (z <= g) { q.z = g; q.vz = 0; q.gr = true; } else { q.z = z; q.gr = false; }
    }
    /** Sol sous les pieds : plus haut sommet situé sous z. */
    under(x, y, z, R) { let t = -99; const a = Math.max(0, Math.floor((x - R) / C)), b = Math.min(this.gw - 1, Math.floor((x + R) / C)), c = Math.max(0, Math.floor((y - R) / C)), d = Math.min(this.gh - 1, Math.floor((y + R) / C)); for (let q = c; q <= d; q++) for (let p = a; p <= b; p++) for (const o of this.g[p + q * this.gw]) if (o.z1 <= z && o.z1 > t && o.x1 > x - R && o.x0 < x + R && o.y1 > y - R && o.y0 < y + R && !(o.f & PAD && this.off[o.p])) t = o.z1; return t; }

    /* ---------- Chemins des bots : un nœud par mètre et par étage ---------- */
    graph() {
      if (this.nav) return this.nav; const W = Math.floor(this.W), H = Math.floor(this.H), at = Array.from({ length: W * H }, () => []), N = []; const free = (x, y, z) => this.hit(x, y, z + 0.5, z + 1.7, 0.3) < -90, [bx, by, ex, ey] = this.b;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + 0.5, Y = y + 0.5; if (X < bx + 0.4 || Y < by + 0.4 || X > ex - 0.4 || Y > ey - 0.4) continue; const zs = new Set(); for (const o of this.g[Math.floor(X / C) + Math.floor(Y / C) * this.gw]) if (!(o.f & PAD) && o.x0 <= X && o.x1 >= X && o.y0 <= Y && o.y1 >= Y) zs.add(o.z1); for (const z of zs) if (free(X, Y, z)) { at[x + y * W].push(N.length); N.push({ x: X, y: Y, z, e: [] }); } }
      // chute : aucun plancher entre les deux ; saut : assez de place au-dessus de la tête
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const i of at[x + y * W]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; for (const j of at[X + Y * W]) { const A = N[i], B = N[j], d = B.z - A.z; if (d > 1.15 || d < -7) continue; const z = Math.max(A.z, B.z); if (free((A.x + B.x) / 2, (A.y + B.y) / 2, z) && (d < 0.5 || free(A.x, A.y, B.z)) && (d > -0.5 || (free(B.x, B.y, A.z) && this.under(B.x, B.y, A.z + 0.06, 0.05) < B.z + 0.3)) && (d < 0.5 || this.hit(A.x, A.y, B.z + 0.5, B.z + 2.1, 0.3) < -90)) A.e.push(j); } }
      const P0 = N.length; this.pads.forEach((p) => N.push({ x: p[0], y: p[1], z: 0, e: [], pad: true }));
      for (let i = P0; i < N.length; i++) { const A = N[i]; for (let j = 0; j < N.length; j++) { const B = N[j], d = Math.hypot(A.x - B.x, A.y - B.y); if (j === i || B.z < -0.5 || d > (B.pad ? 4.6 : 3.2)) continue; A.e.push(j); if (!B.pad) B.e.push(i); } }
      // On ne garde que la plus grande zone reliée : ni toit isolé, ni recoin sans issue
      const seen = new Int32Array(N.length).fill(-1); let best = 0, bn = 0; for (let s = 0; s < N.length; s++) { if (seen[s] >= 0) continue; const q = [s]; seen[s] = s; for (let k = 0; k < q.length; k++) for (const j of N[q[k]].e) if (seen[j] < 0) { seen[j] = s; q.push(j); } if (q.length > bn) { bn = q.length; best = s; } }
      this.nav = { N, at, W, H, ok: N.map((_, i) => seen[i] === best) }; return this.nav;
    }
    near(x, y, z) { const G = this.graph(); let b = -1, bd = 1e9; const X = Math.floor(x), Y = Math.floor(y); for (let r = 0; r < 4 && b < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const p = X + i, q = Y + j; if (p < 0 || q < 0 || p >= G.W || q >= G.H) continue; for (const k of G.at[p + q * G.W]) { const n = G.N[k], d = Math.hypot(n.x - x, n.y - y) + Math.abs(n.z - z) * 3; if (G.ok[k] && d < bd) { bd = d; b = k; } } } return b; }
    route(a, b) { const G = this.graph(), s = this.near(a.x, a.y, a.z), e = this.near(b.x, b.y, b.z); if (s < 0 || e < 0) return []; const P = new Int32Array(G.N.length).fill(-1), q = [s]; P[s] = s; for (let n = 0; n < q.length && P[e] < 0; n++) { const l = G.N[q[n]].e, o = Math.floor(Math.random() * 4); for (let k = 0; k < l.length; k++) { const j = l[(k + o) % l.length]; if (P[j] < 0) { P[j] = q[n]; q.push(j); } } } if (P[e] < 0) return []; const p = []; for (let k = e; k !== s; k = P[k]) p.unshift(G.N[k]); return p; }
    /** Places où l'on peut apparaître. team : camp en capture de drapeau. */
    spots(team) { const k = team === undefined ? 9 : team; this.sp = this.sp || {}; if (!this.sp[k]) { const G = this.graph(), l = G.N.filter((n, i) => G.ok[i] && !n.pad && (this.flags && team !== undefined ? n.z < 0.1 && Math.abs(n.x - this.flags[team][0]) < 12 : this.spawn ? this.spawn(n) : n.z < 0.1)); this.sp[k] = l.length ? l : G.N; } return this.sp[k]; }
  }

  /* ================= Couleurs ================= */
  const K = { gris: [0.62, 0.65, 0.70], beton: [0.74, 0.75, 0.76], sol: [0.78, 0.76, 0.72], rouge: [0.86, 0.33, 0.27], bleu: [0.22, 0.48, 0.75], vert: [0.30, 0.62, 0.45], jaune: [0.95, 0.74, 0.28], orange: [0.93, 0.52, 0.25], blanc: [0.93, 0.93, 0.91], bois: [0.72, 0.52, 0.34], fonce: [0.25, 0.27, 0.34], herbe: [0.46, 0.70, 0.36], sable: [0.90, 0.78, 0.52], terre: [0.55, 0.42, 0.30], rose: [0.93, 0.62, 0.55], ocre: [0.90, 0.70, 0.45], creme: [0.95, 0.88, 0.74], roche: [0.78, 0.52, 0.36] };
  const PAL = [K.rouge, K.bleu, K.jaune, K.vert, K.orange, K.blanc];
  const caisse = (m, x, y, z, s, two) => { const f = two === false ? 'add' : 'two'; m[f](x, y, z, s, s, s, K.bois, 3); m[f](x - 0.03, y - 0.03, z + s - 0.12, s + 0.06, s + 0.06, 0.13, [0.55, 0.38, 0.24], 0, DECOR); };
  function maison(m, x, y, w, d, h, c, two) { const f = two === false ? 'add' : 'two'; m[f](x, y, 0, w, d, h, c, 5); m[f](x - 0.25, y - 0.25, h, w + 0.5, d + 0.5, 0.35, [0.72, 0.36, 0.28], 0); m[f](x - 0.04, y - 0.04, 0, w + 0.08, d + 0.08, 0.5, [0.55, 0.52, 0.5], 0, DECOR); if (w > 4) m[f](x + w * 0.25, y + d * 0.3, h + 0.35, w * 0.45, d * 0.4, 1, [0.66, 0.32, 0.25], 0); }
  function lampe(m, x, y) { for (const [a, b] of [[x, y], [m.W - x, m.H - y]]) { m.cyl.push([a, b, 0, 0.09, 3.6, K.fonce]); m.sph.push([a, b, 3.75, 0.5, 0.5, 0.42, [1.15, 1.08, 0.85]]); m.add(a - 0.1, b - 0.1, 0, 0.2, 0.2, 3.6, K.fonce, 0, INV); } }
  function arbre(m, x, y, z, h, r, c) { m.cyl.push([x, y, z, r * 0.16, h, [0.45, 0.31, 0.2]]); m.sph.push([x, y, z + h + r * 0.35, r * 2, r * 2, r * 1.6, c || [0.36, 0.62, 0.30]], [x + r * 0.6, y + r * 0.3, z + h, r * 1.3, r * 1.3, r * 1.1, c || [0.42, 0.68, 0.34]], [x - r * 0.55, y - r * 0.4, z + h + 0.1, r * 1.4, r * 1.4, r * 1.1, c || [0.32, 0.57, 0.28]]); }

  /* ================= Cartes ================= */
  const MAPS = {
    /* Le Quai : l'ancienne carte du port, caisses et entrepôts. */
    quai() {
      const m = new World({ sky: [[0.33, 0.64, 0.95], [0.82, 0.93, 1]] }); m.add(0, 0, -1, 60, 60, 1, K.sol, 6); m.wall(2.4, K.beton, 6);
      const T = [0, K.orange, K.bleu, K.jaune, 0, [0.55, 0.47, 0.68]];
      for (const [x, y, w, d, h, t] of [[4, 4, 5, 2, 2.6, 1], [9, 5, 1, 1, 1.2, 4], [4, 6, 1, 1, 1.2, 4], [13, 3, 2, 5, 2.6, 2], [12, 7, 1, 1, 1.2, 4], [18, 4, 6, 2, 2.6, 3], [17, 5, 1, 1, 1.2, 4], [25, 8, 2, 5, 2.6, 1], [24, 12, 1, 1, 1.2, 4], [4, 11, 2, 4, 2.6, 3], [6, 11, 1, 1, 1.2, 4], [9, 10, 4, 1, 1.2, 4], [10, 13, 2, 2, 4.2, 5], [16, 10, 3, 2, 1.2, 4], [8, 8, 1, 1, 1.2, 4], [21, 9, 1, 3, 1.2, 4], [14, 13, 2, 2, 1.2, 2]]) { const X = x * 2, Y = y * 2; if (t === 4) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { m.two(X + i * 2, Y + j * 2, 0, 2, 2, 1.2, K.bois, 3); m.two(X + i * 2 + 0.05, Y + j * 2 + 0.05, 1.2, 1.9, 1.9, 0.02, [0.8, 0.6, 0.4], 3, DECOR); } } else { m.two(X, Y, 0, w * 2, d * 2, h, T[t], 1); m.two(X - 0.05, Y - 0.05, h - 0.18, w * 2 + 0.1, d * 2 + 0.1, 0.2, T[t].map((v) => v * 0.7), 0, DECOR); } }
      for (const [x, y] of [[8, 20], [27, 5], [50, 14], [22, 25]]) lampe(m, x, y);
      m.sea = 1; bateau(m, -26, 10); grue(m, 66, 14); grue(m, 66, 40); return m;
    },
    /* Les Ruelles : pâtés de maisons. */
    ruelles() {
      const m = new World({ sky: [[0.42, 0.70, 0.96], [0.90, 0.95, 0.98]] }); m.add(0, 0, -1, 60, 60, 1, [0.80, 0.74, 0.66], 6); m.wall(5, K.creme, 2);
      const T = [0, K.rose, K.ocre, K.creme, 0, [0.85, 0.75, 0.62]]; for (const [x, y, w, d, h, t] of [[3, 3, 5, 4, 4.5, 5], [10, 3, 4, 6, 5.5, 1], [16, 3, 6, 3, 4.5, 3], [24, 3, 3, 7, 6, 2], [3, 9, 4, 5, 5.5, 3], [9, 11, 5, 2, 4.5, 5], [16, 8, 6, 4, 5, 1]]) maison(m, x * 2, y * 2, w * 2, d * 2, h, T[t]);
      for (const [x, y] of [[16, 16], [30, 12], [44, 22], [14, 26], [28, 28], [4, 14]]) caisse(m, x, y, 0, 1.2); m.two(28.5, 28, 0, 1.2, 1.2, 1.2, K.bois, 3); for (const [x, y] of [[17, 9], [31, 18], [13, 16], [46, 8]]) lampe(m, x, y);
      m.cyl.push([30, 30, 0, 1.6, 0.6, K.beton], [30, 30, 0, 0.3, 1.8, K.beton]); m.sph.push([30, 30, 1.9, 0.9, 0.9, 0.5, [0.5, 0.8, 0.95]]); m.add(28.8, 28.8, 0, 2.4, 2.4, 0.6, K.beton, 0, INV); m.zone = [30, 30, 0, 5]; return m;
    },
    /* L'Étang : un marais au centre, des nénuphars qui coulent, des îlots en périphérie. */
    etang() {
      const m = new World({ sky: [[0.30, 0.66, 0.90], [0.80, 0.95, 0.94]], water: -0.3, zone: [30, 30, 0, 4.6] }); m.add(0, 0, -2, 60, 60, 0.95, [0.34, 0.40, 0.28], 7); // fond à -1,05
      const ile = (x, y, r) => { for (let q = -r; q < r; q += 1) { const l = Math.sqrt(Math.max(0, r * r - (q + 0.5) * (q + 0.5))); m.add(x - l, y + q, -1.2, l * 2, 1, 1.2, K.herbe, 4); } }, R = U.seeded(7), I = [];
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + 0.39, x = 30 + Math.cos(a) * 24.4, y = 30 + Math.sin(a) * 24.4, r = i % 2 ? 4.5 : 5; I.push([x, y, r]); ile(x, y, r); }
      ile(30, 30, 5); I.push([30, 30, 5]);
      // Grand arbre, entre le milieu et le bord de l'île centrale : le tronc protège un peu, le feuillage est un décor
      const AX = 31.15, AY = 28.75; m.add(AX - 0.55, AY - 0.55, 0, 1.1, 1.1, 5, [0.45, 0.31, 0.2], 3, INV); m.cyl.push([AX, AY, 0, 0.62, 5.2, [0.45, 0.31, 0.2]]); for (const [x, y, z, r, c] of [[0, 0, 7, 7, 0.6], [2.4, 1, 6, 4.6, 0.66], [-2.2, 1.5, 6.2, 4.6, 0.55], [0.4, -2.6, 6, 4.6, 0.63], [-1, 0.5, 8.4, 4.4, 0.7]]) m.sph.push([AX + x, AY + y, z, r, r, r * 0.66, [0.32, c, 0.28]]); for (let k = 0; k < 5; k++) { const a = k * 1.257; m.sph.push([AX + Math.cos(a) * 0.55, AY + Math.sin(a) * 0.55, 0.03, 0.6, 0.6, 0.4, [0.42, 0.29, 0.18]]); }
      for (const [x, y] of I.slice(0, 8)) { const a = Math.atan2(30 - y, 30 - x), X = x + Math.cos(a) * 1.8, Y = y + Math.sin(a) * 1.8; m.add(X - 0.9, Y - 0.7, 0, 1.8, 1.4, 1.25, [0.60, 0.62, 0.60], 0, INV); m.sph.push([X, Y, 0.5, 2.3, 1.9, 1.9, [0.60, 0.63, 0.61]], [X + 0.7, Y + 0.4, 0.3, 1.2, 1.2, 1.1, [0.52, 0.56, 0.54]]); const tx = x - Math.cos(a) * 2.6, ty = y - Math.sin(a) * 2.6; arbre(m, tx, ty, 0, 2.6, 1.7); m.add(tx - 0.28, ty - 0.28, 0, 0.56, 0.56, 2.6, K.bois, 0, INV); }
      for (let y = 3; y < 58; y += 3.7) for (let x = 3 + (Math.round(y / 3.7) % 2) * 1.8; x < 58; x += 3.7) { const X = x + (R() - 0.5) * 0.7, Y = y + (R() - 0.5) * 0.7; if (I.some(([a, b, r]) => Math.hypot(a - X, b - Y) < r + 1.25) || R() < 0.12) continue; const p = m.pads.length; m.pads.push([X, Y, 1.05]); m.add(X - 0.92, Y - 0.92, -0.12, 1.84, 1.84, 0.12, K.herbe, 0, INV | PAD | VERRE, p); }
      for (let k = 0; k < 90; k++) { const [x, y, r] = I[k % 9], a = R() * 6.28, d = r + 0.2 + R() * 0.8; m.cyl.push([x + Math.cos(a) * d, y + Math.sin(a) * d, -0.8, 0.05, 1.6 + R() * 0.9, [0.45, 0.62, 0.3]]); if (k % 3 === 0) m.cyl.push([x + Math.cos(a) * d, y + Math.sin(a) * d, 0.7 + R() * 0.7, 0.1, 0.4, [0.42, 0.26, 0.15]]); }
      for (const [x, y, w, d] of [[-6, -6, 72, 6], [-6, 60, 72, 6], [-6, 0, 6, 60], [60, 0, 6, 60]]) m.add(x, y, -1.2, w, d, 1.6, K.herbe, 4, DECOR); for (let k = 0; k < 44; k++) { const s = k % 4, t = R() * 62, o = -3 - R() * 2; const [x, y] = [[t, o], [t, 60 - o], [o, t], [60 - o, t]][s]; arbre(m, x, y, 0.4, 2.4 + R() * 2, 1.8 + R() * 1.2); }
      m.spawn = (n) => n.z > -0.1 && n.z < 0.1 && Math.hypot(n.x - 30, n.y - 30) > 15; return m;
    },
    /* Le Port : conteneurs sur deux niveaux, rampes de sable, cachettes ouvertes. */
    port() {
      const m = new World({ sky: [[0.28, 0.58, 0.92], [0.78, 0.90, 0.98]] }); m.add(0, 0, -1, 60, 60, 1, [0.70, 0.72, 0.74], 6); m.wall(1.3, K.jaune, 0); let n = 0; const Lg = 6.1, La = 2.5, Ht = 2.6;
      const cont = (x, y, v, t) => { const c = PAL[(n * 5 + n) % 6 === 5 ? 1 : n % 5], c2 = PAL[(n + 2) % 5]; n++; const w = v ? La : Lg, d = v ? Lg : La, dk = (q) => q.map((e) => e * 0.6);
        if (t === 'o') { m.two(x, y, 0, w, d, 0.1, K.bois, 3, 0); m.two(x, y, Ht - 0.12, w, d, 0.12, c, 1, 0, c2); if (v) { m.two(x, y, 0.1, 0.1, d, Ht - 0.2, c, 1, 0, c2); m.two(x + w - 0.1, y, 0.1, 0.1, d, Ht - 0.2, c, 1, 0, c2); m.two(x - 0.75, y - 0.05, 0.1, 0.8, 0.07, Ht - 0.25, c, 1, DECOR, c2); } else { m.two(x, y, 0.1, w, 0.1, Ht - 0.2, c, 1, 0, c2); m.two(x, y + d - 0.1, 0.1, w, 0.1, Ht - 0.2, c, 1, 0, c2); m.two(x - 0.05, y - 0.75, 0.1, 0.07, 0.8, Ht - 0.25, c, 1, DECOR, c2); } m.open.push([x + w / 2, y + d / 2, 0.1], [60 - x - w / 2, 60 - y - d / 2, 0.1]); } else { m.two(x, y, 0, w, d, Ht, c, 1, 0, c2); m.two(x + w * 0.3, y + d * 0.3, Ht, w * 0.4, d * 0.4, 0.015, dk(c), 0, DECOR, dk(c2)); }
        for (const a of [0, w - 0.14]) for (const b of [0, d - 0.14]) m.two(x + a - 0.03, y + b - 0.03, 0, 0.2, 0.2, Ht + 0.03, dk(c), 0, DECOR, dk(c2)); };
      const sable = (x, y, dir) => { const v = dir % 2, w = v ? La : Lg, d = v ? Lg : La, c = PAL[n++ % 5]; m.ramp2(x, y, 0, w, d, Ht, dir, K.sable, 7); if (v) { m.two(x - 0.08, y, 0, 0.1, d, 0.45, c, 1, DECOR); m.two(x + w - 0.02, y, 0, 0.1, d, 0.45, c, 1, DECOR); } else { m.two(x, y - 0.08, 0, w, 0.1, 0.45, c, 1, DECOR); m.two(x, y + d - 0.02, 0, w, 0.1, 0.45, c, 1, DECOR); } };
      cont(5, 5); cont(11.1, 5); sable(17.2, 5, 2); cont(5, 11, 1); cont(5, 17.1, 1); cont(12, 12.5, 0, 'o'); cont(21.5, 12.5); cont(27.6, 12.5); sable(13.5, 15, 3); cont(20, 19, 0, 'o'); cont(28, 4, 0, 'o'); cont(37, 4, 1); cont(37, 10.1, 1); sable(37, 16.2, 3); cont(43, 5); cont(49.1, 5, 0, 'o'); cont(44, 12, 1); cont(44, 18.1, 1, 'o'); cont(51, 12, 1); sable(51, 18.1, 3); cont(23, 24); cont(9.5, 24.5, 0, 'o'); cont(31, 19); cont(4, 26, 1, 'o');
      for (const [x, y, w, d] of [[18.1, 13.4, 3.4, 0.8], [33.7, 13.4, 3.3, 0.8], [39.5, 6, 3.5, 0.8], [46.5, 14, 4.5, 0.8]]) m.two(x, y, Ht - 0.1, w, d, 0.1, K.bois, 3); for (const [x, y, s] of [[26, 8, 1.1], [27.1, 8, 0.8], [11, 20, 1.2], [34, 25, 1.2], [18.5, 9.5, 1.1], [48.5, 10, 1.1], [30.2, 16.2, 1.1]]) caisse(m, x, y, 0, s);
      for (const [x, y] of [[20.5, 23], [42, 24], [15, 10]]) for (const [a, b] of [[x, y], [60 - x, 60 - y]]) { m.cyl.push([a, b, 0, 0.35, 1.05, K.rouge], [a + 0.75, b + 0.1, 0, 0.35, 1.05, K.bleu]); m.add(a - 0.35, b - 0.35, 0, 1.45, 0.75, 1.05, K.rouge, 0, INV); }
      m.sea = 1; bateau(m, -30, 8); grue(m, 65, 8); grue(m, 65, 30); grue(m, 20, 66); m.spawn = (q) => q.z < 0.2; return m;
    },
    /* Le Building : quatre étages de bureaux et un toit à ciel ouvert (niveau 4), un escalier qui relie tout, des trous et quatre escaliers de service. */
    building() {
      const F = 3.2, X0 = 4, Y0 = 4, X1 = 30, Y1 = 22, m = new World({ W: 35, H: 26, sky: [[0.34, 0.62, 0.94], [0.86, 0.93, 0.99]], zone: [19.5, 13, F * 2, 3.7], fog: [30, 120], b: [2, 4, 33, 22] }), blanc = [0.90, 0.91, 0.92], mur = [0.84, 0.82, 0.78];
      const slab = (z, r, holes, c) => { let l = [r]; for (const h of holes) l = l.flatMap(([a, b, e, d]) => { if (h[0] >= e || h[2] <= a || h[1] >= d || h[3] <= b) return [[a, b, e, d]]; const o = [], y0 = Math.max(b, h[1]), y1 = Math.min(d, h[3]); if (h[1] > b) o.push([a, b, e, h[1]]); if (h[3] < d) o.push([a, h[3], e, d]); if (h[0] > a) o.push([a, y0, h[0], y1]); if (h[2] < e) o.push([h[2], y0, e, y1]); return o; }); for (const [a, b, e, d] of l) m.add(a, b, z - 0.3, e - a, d - b, 0.3, c, 6); };
      const MOQ = [[0.72, 0.70, 0.66], [0.48, 0.58, 0.68], [0.60, 0.52, 0.62], [0.50, 0.63, 0.55], [0.66, 0.50, 0.42]], CLO = [K.bleu, [0.35, 0.60, 0.65], K.orange, K.vert, [0.6, 0.35, 0.3]];
      // Escaliers de service : [côté, y de départ, étage du bas]
      const ESC = [[1, 5, 0], [1, 12.5, 2], [0, 9, 1], [0, 9, 3]], TROU = [null, [22, 12, 24, 14], [10.4, 12, 12.4, 14], [27, 12, 29, 14], [18, 12, 20, 14]];
      const ISO = 1.75, LI = 3.1, PI = 2.3; // isoloirs : hauteur des cloisons, largeur et profondeur d'une case
      const stair = (x, y, z, w, up, c) => { for (let i = 0; i < 10; i++) { const Y = up ? y + i * 0.5 : y + 4.5 - i * 0.5; m.add(x, Y, z + Math.max(0, i * 0.32 - 0.12), w, 0.5, i ? 0.44 : 0.32, c, 0); } };
      for (let f = 0; f < 5; f++) { const z = f * F, h = []; if (f) { const L = (f - 1) % 2; h.push([L ? 6.8 : 5, 8, L ? 8.4 : 6.6, 13], TROU[f]); } slab(z, [X0, Y0, X1, Y1], h, f === 4 ? K.beton : MOQ[f]); if (f) { const t = TROU[f]; m.add(t[0] - 0.12, t[1] - 0.12, z, 2.24, 0.12, 0.06, K.jaune, 0, DECOR); m.add(t[0] - 0.12, t[3], z, 2.24, 0.12, 0.06, K.jaune, 0, DECOR); m.add(t[0] - 0.12, t[1], z, 0.12, 2, 0.06, K.jaune, 0, DECOR); m.add(t[2], t[1], z, 0.12, 2, 0.06, K.jaune, 0, DECOR); } }
      const porte = (f, s, a, b) => ESC.some(([c, y, k]) => c === s && ((k === f && a < y + 1.9 && b > y) || (k + 1 === f && a < y + 8.9 && b > y + 7)));
      for (let f = 0; f < 4; f++) {
        const z = f * F;
        for (const [x, s] of [[X0 - 0.3, 0], [X1, 1]]) for (let y = Y0; y < Y1; y += 1) { const D = porte(f, s, y, y + 1); if (!D) { m.add(x, y, z, 0.3, 1, 1, mur, 2); m.add(x, y, z + 1, 0.3, 1, 1.4, blanc, 0, INV | VERRE); } m.add(x, y, z + 2.4, 0.3, 1, 0.8, mur, 2); if ((y - Y0) % 3 === 0) m.add(x - 0.03, y - 0.15, z, 0.36, 0.3, F, blanc, 0, D ? DECOR : 0); }
        for (const y of [Y0 - 0.3, Y1]) { m.add(X0, y, z, X1 - X0, 0.3, 1, mur, 2); m.add(X0, y, z + 1, X1 - X0, 0.3, 1.4, blanc, 0, INV | VERRE); m.add(X0, y, z + 2.4, X1 - X0, 0.3, 0.8, mur, 2); for (let x = X0; x <= X1; x += 3.25) m.add(x - 0.15, y - 0.03, z, 0.3, 0.36, F, blanc, 0); }
        stair(f % 2 ? 6.8 : 5, 8, z, 1.6, f % 2 === 0, [0.70, 0.72, 0.75]); m.add(6.62, 8.2, z, 0.16, 4.6, 1.1, K.fonce, 0); m.add(8.6, 7.6, z, 0.15, 5.8, F - 0.3, blanc, 0); // cage d'escalier
        for (const [x, y] of [[13, 13], [26, 13]]) if (f !== 2) m.add(x - 0.3, y - 0.3, z, 0.6, 0.6, F - 0.3, blanc, 0); for (let x = 12; x < 30; x += 6) m.add(x, 8, z + F - 0.36, 0.5, 10, 0.06, [1.25, 1.25, 1.15], 8, DECOR);
        const clo = (x, y, w, d) => { m.add(x, y, z, w, d, ISO, CLO[f], 0); m.add(x - 0.02, y - 0.02, z + ISO, w + 0.04, d + 0.04, 0.05, K.gris, 0, DECOR); }, plante = (x, y) => { m.cyl.push([x, y, z, 0.25, 0.45, K.terre]); m.sph.push([x, y, z + 0.95, 0.9, 0.9, 1.1, [0.32, 0.60, 0.32]]); m.add(x - 0.25, y - 0.25, z, 0.5, 0.5, 1.1, K.vert, 0, INV); };
        const chaise = (x, y, dx, dy) => { m.add(x - 0.24, y - 0.24, z, 0.48, 0.48, 0.4, CLO[f], 0, INV); m.cyl.push([x, y, z, 0.05, 0.42, K.fonce], [x, y, z, 0.26, 0.05, K.fonce], [x, y, z + 0.42, 0.26, 0.1, CLO[f]]); if (dx) m.add(x + dx * 0.235 - 0.035, y - 0.22, z + 0.5, 0.07, 0.44, 0.5, CLO[f], 0, DECOR); else m.add(x - 0.22, y + dy * 0.235 - 0.035, z + 0.5, 0.44, 0.07, 0.5, CLO[f], 0, DECOR); };
        /** Poste de travail contre la cloison du fond (y) ; s : côté où l'on s'assoit (1 vers les grands y, -1 vers les petits). */
        const poste = (x, y, s) => {
          const a = (u, v, h, w, d, t, c, k, fl) => m.add(x + u, s > 0 ? y + v : y - v - d, z + h, w, d, t, c, k, fl);
          a(0, 0, 0, 2.2, 0.8, 0.76, K.bois, 0, INV); a(0, 0, 0.7, 2.2, 0.8, 0.06, [0.80, 0.64, 0.46], 3, DECOR); a(0, 0, 0, 0.05, 0.8, 0.7, K.gris, 0, DECOR); a(1.65, 0.05, 0, 0.5, 0.7, 0.7, K.gris, 0, DECOR); // plateau, pied, caisson
          a(0.65, 0.18, 0.88, 0.7, 0.05, 0.4, K.fonce, 0, DECOR); a(0.68, 0.235, 0.91, 0.64, 0.01, 0.34, [0.45, 0.85, 1.05], 8, DECOR); a(0.93, 0.16, 0.76, 0.14, 0.12, 0.14, K.fonce, 0, DECOR); a(0.72, 0.46, 0.76, 0.5, 0.18, 0.025, K.blanc, 0, DECOR); a(1.65, 0.3, 0.76, 0.32, 0.4, 0.05, K.creme, 0, DECOR); chaise(x + 1, y + s * 1.2, 0, s);
        };
        /** Rangée d'isoloirs alignés contre une même cloison : n cases à partir de x, d'un côté ou dos à dos. */
        const rangee = (x, y, n, cotes) => { clo(x, y - 0.04, n * LI, 0.08); for (const s of cotes) for (let i = 0; i <= n; i++) { clo(x + i * LI - (i === n ? 0.08 : 0), s > 0 ? y + 0.04 : y - PI, 0.08, PI - 0.04); if (i < n) poste(x + i * LI + 0.45, y + s * 0.06, s); } };
        plante(4.6, 21.4); plante(29.4, 4.6); plante(29.4, 21.4); const DEUX = [-1, 1], [XA, XB, YA, YB] = [10.6, 18.8, 8.2, 17.8]; // deux lignes de bureaux, coupées par une allée
        if (f === 0) { // accueil
          m.add(17, 11.5, z, 0.7, 4, 1.1, [0.45, 0.33, 0.26], 3); m.add(17, 11.5, z, 3, 0.7, 1.1, [0.45, 0.33, 0.26], 3); m.add(18.2, 13.2, z, 0.8, 1.6, 0.76, K.bois, 3); m.add(18.38, 13.7, z + 0.8, 0.05, 0.6, 0.4, K.fonce, 0, DECOR); m.add(18.435, 13.73, z + 0.83, 0.01, 0.54, 0.34, [0.45, 0.85, 1.05], 8, DECOR); chaise(19.45, 14, 1, 0);
          for (const y of [6, 18]) { m.add(22, y, z, 2.4, 0.9, 0.45, K.rouge, 0); m.add(22, y + 0.7, z, 2.4, 0.25, 0.95, K.rouge, 0); } rangee(XA, YA, 2, [-1]); rangee(XA, YB, 2, [1]); plante(18, 7); plante(18, 19);
        }
        if (f === 1) for (const y of [YA, YB]) { rangee(XA, y, 2, DEUX); rangee(XB, y, 3, DEUX); }
        if (f === 2) { for (const [y, s] of [[YA, -1], [YB, 1]]) { rangee(XA, y, 2, [s]); rangee(XB, y, 3, [s]); } m.add(18.9, 12.4, z, 1.2, 1.2, 1.15, K.gris, 0); } // le centre reste libre pour la zone
        if (f === 3) { // salle de réunion à la place d'une rangée
          rangee(XA, YA, 2, DEUX); rangee(XB, YA, 3, DEUX); rangee(XA, YB, 2, DEUX); const M = (x, y, w, d) => m.add(x, y, z, w, d, F - 0.3, blanc, 0);
          M(19, 15.5, 0.12, 4.7); M(28, 15.5, 0.12, 4.7); M(19, 15.5, 3.2, 0.12); M(23.8, 15.5, 4.2, 0.12); M(19, 20.1, 5.4, 0.12); M(26, 20.1, 2.1, 0.12); m.add(21.4, 17.2, z, 4.2, 1.4, 0.76, K.bois, 3); for (const x of [22.2, 23.5, 24.8]) { chaise(x, 16.75, 0, -1); chaise(x, 19.05, 0, 1); } m.add(19.13, 16.9, z + 1, 0.04, 2, 1.1, [0.45, 0.85, 1.05], 8, DECOR);
        }
      }
      { // Le toit : murets, sortie d'escalier, ventilation, château d'eau et aire d'hélicoptère
        const z = 4 * F, tole = [0.70, 0.73, 0.76], murB = (x, y, w, d) => { m.add(x, y, z, w, d, 1, mur, 2); m.add(x - 0.05, y - 0.05, z + 1, w + 0.1, d + 0.1, 0.08, blanc, 0, DECOR); };
        for (const [x, s] of [[X0 - 0.3, 0], [X1, 1]]) for (let y = Y0; y < Y1; y += 1) if (!porte(4, s, y, y + 1)) { murB(x, y, 0.3, 1); m.add(x, y, z + 1, 0.3, 1, 7, blanc, 0, INV | VERRE); } // on ne saute pas dans le vide
        for (const y of [Y0 - 0.3, Y1]) murB(X0 - 0.3, y, X1 - X0 + 0.6, 0.3);
        m.add(6.55, 7.9, z, 0.15, 5.4, 2.6, mur, 2); m.add(8.45, 7.9, z, 0.15, 5.4, 2.6, mur, 2); m.add(6.55, 13.15, z, 2.05, 0.15, 2.6, mur, 2); m.add(6.45, 7.8, z + 2.6, 2.25, 5.6, 0.15, K.fonce, 0);
        const clim = (x, y) => { m.add(x, y, z, 2.6, 1.6, 1.5, tole, 1); for (const k of [0.7, 1.9]) m.cyl.push([x + k, y + 0.8, z + 1.5, 0.5, 0.08, K.fonce]); }, chemin = (x, y) => { m.cyl.push([x, y, z, 0.28, 1, tole], [x, y, z + 1, 0.4, 0.14, K.gris]); m.add(x - 0.28, y - 0.28, z, 0.56, 0.56, 1.1, tole, 0, INV); };
        clim(11, 6); clim(15.4, 6); clim(11, 18.2); clim(20.4, 18.6); m.add(16.2, 15.6, z, 3.4, 0.35, 1.15, mur, 2); m.add(16.2, 9.8, z, 3.4, 0.35, 1.15, mur, 2); m.add(11.4, 11.2, z, 0.35, 3.6, 1.15, mur, 2); for (const [x, y] of [[9.8, 16], [14.6, 13], [21.4, 8.6], [27.8, 19.4], [9.8, 5]]) chemin(x, y);
        m.cyl.push([26.4, 6.6, z + 0.7, 1.3, 2.6, K.bois], [26.4, 6.6, z + 3.3, 1.42, 0.14, K.fonce]); m.add(25.4, 5.6, z, 2, 2, 3.3, K.bois, 3, INV); for (const [a, b] of [[25.5, 5.7], [27.1, 5.7], [25.5, 7.3], [27.1, 7.3]]) m.add(a, b, z, 0.2, 0.2, 0.7, K.fonce, 0, DECOR); // château d'eau
        for (const [x, y, w, d] of [[22.6, 10.4, 5.2, 0.15], [22.6, 15.45, 5.2, 0.15], [22.6, 10.4, 0.15, 5.2], [27.65, 10.4, 0.15, 5.2], [24, 11.6, 0.4, 2.8], [26, 11.6, 0.4, 2.8], [24.4, 12.8, 1.6, 0.4]]) m.add(x, y, z, w, d, 0.02, K.jaune, 0, DECOR); caisse(m, 24.6, 17.6, z, 1.2, false); caisse(m, 12.6, 15.6, z, 1.1, false);
        m.add(7.4, 10.4, z + 2.75, 0.1, 0.1, 4, K.fonce, 0, DECOR); for (const k of [4.6, 5.4, 6.2]) m.add(6.9, 10.4, z + k, 1.1, 0.06, 0.06, K.fonce, 0, DECOR); // antenne
      }
      for (const [s, y, f] of ESC) { const x = s ? X1 + 0.3 : X0 - 1.9, z = f * F, c = [0.30, 0.33, 0.40]; m.add(x, y, z - 0.12, 1.6, 2.2, 0.12, c, 0); stair(x, y + 2, z, 1.6, true, c); m.add(x, y + 7, z + F - 0.12, 1.6, 2, 0.12, c, 0); const o = s ? x + 1.6 : x - 0.1; m.add(o, y - 0.1, z - 0.2, 0.1, 9.2, F * 2 + 0.2, c, 0, INV | VERRE); m.add(x, y - 0.12, z, 1.6, 0.1, F * 2, c, 0, INV | VERRE); m.add(x, y + 9, z, 1.6, 0.1, F * 2, c, 0, INV | VERRE); for (let k = 0; k < 10; k++) m.add(o + 0.02, y + k, z + (k < 2 ? 0 : k > 6 ? F : (k - 2) * 0.64), 0.06, 0.06, 1, c, 0, DECOR); m.add(o, y, z + 1, 0.08, 2.1, 0.07, c, 0, DECOR); m.add(o, y + 7, z + F + 1, 0.08, 2, 0.07, c, 0, DECOR); }
      m.add(-60, -60, -0.35, 160, 150, 0.02, [0.55, 0.57, 0.60], 6, DECOR); const R = U.seeded(3); for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, d = 48 + R() * 26, w = 9 + R() * 7; m.add(17 + Math.cos(a) * d - w / 2, 13 + Math.sin(a) * d - w / 2, -0.35, w, w, 10 + R() * 26, [K.creme, K.gris, K.ocre, [0.6, 0.7, 0.8]][k % 4], 5, DECOR); }
      m.spawn = (n) => { const k = n.z / F; return Math.abs(k - Math.round(k)) < 0.01 && n.x > 9.2 && n.x < 29.6; }; return m;
    },
    /* Capture : Les Ruelles du Drapeau, longues rues entre maisons. */
    cruelles() {
      const m = new World({ W: 84, H: 40, sky: [[0.42, 0.70, 0.96], [0.90, 0.95, 0.98]], flags: [[5, 20, 0], [79, 20, 0]], zone: [42, 20, 0, 5] }); m.add(0, 0, -1, 84, 40, 1, [0.80, 0.74, 0.66], 6); m.wall(5, K.creme, 2);
      [[12, 3, 8, 8, 5, K.rose], [12, 15.5, 4, 9, 4.5, K.ocre], [12, 29, 8, 8, 5.5, K.creme], [24, 2, 6, 11, 6, K.creme], [21, 16.5, 9, 7, 5, K.rose], [24, 27, 7, 10, 5, K.ocre], [34, 5, 5, 9, 5, K.ocre], [35, 18, 3, 9, 4.5, K.creme]].forEach((b) => maison(m, ...b)); for (const [x, y] of [[9, 12], [9, 27], [21, 13], [32, 15], [32, 25], [40, 14.4], [22, 25], [40.5, 30], [18, 13.5]]) caisse(m, x, y, 0, 1.2); for (const [x, y] of [[8, 8], [22.5, 14.8], [32.5, 4], [33, 33]]) lampe(m, x, y); return m;
    },
    /* Capture : Le Canyon, rochers, buttes et pentes de sable. */
    ccanyon() {
      const m = new World({ W: 88, H: 42, sky: [[0.22, 0.56, 0.92], [0.96, 0.92, 0.80]], flags: [[5.5, 21, 0], [82.5, 21, 0]], zone: [44, 21, 0, 5] }); m.add(0, 0, -1, 88, 42, 1, [0.92, 0.76, 0.52], 7); m.wall(6, K.roche, 7);
      const roc = (x, y, w, d, h) => { m.two(x, y, 0, w, d, h, K.roche, 7); m.two(x + 0.4, y + 0.4, h, w - 0.8, d - 0.8, 0.35, [0.86, 0.60, 0.42], 7); for (const [a, b] of [[x, y], [x + w, y + d], [x, y + d], [x + w, y]]) for (const [p, q] of [[a, b], [88 - a, 42 - b]]) m.sph.push([p, q, h * 0.3, 1.5, 1.5, h * 0.9, [0.74, 0.48, 0.33]]); };
      roc(12, 16, 4, 10, 2.6); roc(12, 4, 6, 6, 4); roc(12, 32, 6, 6, 4); roc(23, 9, 8, 5, 3.4); roc(24, 26, 7, 6, 3.4); roc(22, 18, 5, 4, 1.4); roc(34, 3, 6, 6, 4); roc(33, 31, 5, 7, 3); // butte centrale, accessible par deux pentes
      m.add(40, 15, 0, 8, 12, 2.2, [0.84, 0.60, 0.42], 7); m.ramp2(34, 17, 0, 6, 4, 2.2, 0, K.sable, 7); m.ramp2(41, 9, 0, 4, 6, 2.2, 1, K.sable, 7); m.add(43, 20, 2.2, 2, 2, 1.3, K.roche, 7); m.zone = [44, 21, 2.2, 4];
      const cactus = (x, y) => { for (const [a, b] of [[x, y], [88 - x, 42 - y]]) { m.cyl.push([a, b, 0, 0.28, 2.2, [0.36, 0.58, 0.32]], [a + 0.5, b, 0.9, 0.16, 0.9, [0.36, 0.58, 0.32]], [a - 0.5, b, 0.7, 0.16, 0.8, [0.36, 0.58, 0.32]]); m.sph.push([a, b, 2.2, 0.56, 0.56, 0.4, [0.4, 0.62, 0.36]]); m.add(a - 0.3, b - 0.3, 0, 0.6, 0.6, 2.2, K.vert, 0, INV); } }; for (const [x, y] of [[9, 9], [20, 13], [30, 22], [20, 29], [31, 16], [38, 28]]) cactus(x, y); for (const [x, y] of [[9, 15], [9, 26], [28, 36], [20, 24]]) caisse(m, x, y, 0, 1.2); return m;
    },
    /* Capture : Les Forteresses, rez-de-chaussée, étage et pont suspendu. */
    cforts() {
      const m = new World({ W: 90, H: 40, sky: [[0.34, 0.62, 0.93], [0.88, 0.94, 0.97]], flags: [[5, 20, 0], [85, 20, 0]], zone: [45, 20, 0, 5] }), P = [0.76, 0.73, 0.68], Z = 3.2; m.add(0, 0, -1, 90, 40, 1, K.herbe, 4); m.wall(3, P, 2); m.two(2, 8, 0, 18, 24, 0.02, K.sol, 6, DECOR);
      // Murs du fort : portes au centre et sur les côtés, étage percé vers le pont
      const mur = (x, y, w, d, z, h) => m.two(x, y, z, w, d, h, P, 2); mur(19, 8, 0.8, 9.5, 0, 3); mur(19, 22.5, 0.8, 9.5, 0, 3); mur(19, 17.5, 0.8, 5, 2.4, 0.6); for (const y of [7.6, 31.6]) { mur(2, y, 7, 0.8, 0, 3); mur(12, y, 7.8, 0.8, 0, 3); mur(9, y, 3, 0.8, 2.4, 0.6); } mur(1, 7.6, 1, 24.8, 0, 6.2);
      m.two(13, 8, Z - 0.3, 6.8, 24, 0.3, K.bois, 3); m.two(2, 8, Z - 0.3, 11, 3.2, 0.3, K.bois, 3); m.two(2, 28.8, Z - 0.3, 11, 3.2, 0.3, K.bois, 3); // étage en U autour de la cour du drapeau
      m.ramp2(5.4, 12.4, 0, 7.6, 2, Z, 0, P, 2); m.ramp2(5.4, 25.6, 0, 7.6, 2, Z, 0, P, 2);
      for (const [y, d] of [[8, 9.8], [22.2, 9.8]]) mur(19.2, y, 0.6, d, Z, 1); for (let y = 8; y < 32; y += 1.6) if (y < 16.5 || y > 22) mur(19.2, y, 0.6, 0.8, Z + 1, 0.7); for (const y of [7.6, 31.8]) { mur(2, y, 17.8, 0.6, Z - 0.2, 1.2); for (let x = 2; x < 19; x += 1.6) mur(x, y, 0.8, 0.6, Z + 1, 0.7); }
      m.add(19.8, 18.4, Z - 0.3, 50.4, 3.2, 0.3, K.bois, 3); for (const y of [18.4, 21.45]) for (const [x, w] of [[19.8, 21.2], [49, 21.2]]) m.add(x, y, Z, w, 0.15, 0.9, [0.55, 0.4, 0.27], 3); // pont
      for (const x of [28, 36, 53.4, 61.4]) for (const y of [18.5, 21]) m.add(x, y, 0, 0.5, 0.5, Z - 0.3, K.bois, 3); m.ramp(41, 9.4, 0, 8, 9, Z, 1, P, 2); m.ramp(41, 21.6, 0, 8, 9, Z, 3, P, 2);
      const T = (x, y) => { for (const [a, b] of [[x, y], [90 - x, 40 - y]]) { arbre(m, a, b, 0, 2.6, 1.6); m.add(a - 0.28, b - 0.28, 0, 0.56, 0.56, 2.6, K.bois, 0, INV); } }; for (const [x, y] of [[24, 6], [32, 11], [25, 33], [37, 34], [36, 4]]) T(x, y); m.two(26, 13, 0, 4, 1.2, 1.3, P, 2); m.two(26, 26, 0, 4, 1.2, 1.3, P, 2); m.two(33, 15.5, 0, 1.2, 1.2, 1.2, K.bois, 3); m.two(34, 24, 0, 1.2, 4, 1.3, P, 2); caisse(m, 15, 10, 0, 1.2); caisse(m, 16, 28, 0, 1.2); caisse(m, 15, 19.4, Z, 1.1); caisse(m, 9, 16.5, 0, 1.2); m.zone = [45, 20, Z, 4];
      for (const [i, c] of [[0, [1, 0.36, 0.36]], [1, [0.23, 0.63, 1]]]) for (const y of [8, 32]) { const x = i ? 70.6 : 19.4; m.cyl.push([x, y, Z, 0.08, 4, K.fonce]); m.add(i ? x : x - 1.6, y - 0.03, Z + 2.9, 1.6, 0.06, 1, c, 0, DECOR); } return m;
    },
  };
  function grue(m, x, y) { for (const [a, b] of [[0, 0], [0, 7], [7, 0], [7, 7]]) m.add(x + a, y + b, -2, 0.8, 0.8, 20, K.rouge, 0, DECOR); m.add(x - 24, y + 3, 18, 40, 1.4, 1.4, K.rouge, 0, DECOR); m.add(x, y, 17, 7.8, 7.8, 1, K.blanc, 0, DECOR); m.add(x - 14, y + 3.4, 10, 0.12, 0.12, 8, K.fonce, 0, DECOR); m.add(x - 17, y + 2.6, 8, 6, 2.5, 2.5, K.bleu, 1, DECOR); }
  function bateau(m, x, y) { m.add(x, y, -3, 14, 44, 6, [0.20, 0.26, 0.38], 0, DECOR); m.add(x, y, 3, 14, 44, 0.5, K.rouge, 0, DECOR); m.add(x + 2, y + 2, 3.5, 10, 6, 9, K.blanc, 5, DECOR); for (let k = 0; k < 10; k++) m.add(x + 1 + (k % 2) * 6.2, y + 10 + Math.floor(k / 2) * 6.6, 3.5, 5.9, 6.2, 2.6 + (k * 7 % 3) * 2.6, PAL[k % 5], 1, DECOR); }

  /* ================= Cartes personnalisées (js/cartes-perso.js) ================= */
  const TINT = [K.rouge, K.bleu, K.jaune, K.vert, K.orange, K.blanc, K.gris, K.creme];
  const DECO = { ville: [K.sol, 6, K.beton, 6, [[0.33, 0.64, 0.95], [0.82, 0.93, 1]]], herbe: [K.herbe, 4, K.bois, 3, [[0.34, 0.62, 0.93], [0.88, 0.94, 0.97]]], desert: [K.sable, 7, K.roche, 7, [[0.30, 0.60, 0.92], [0.98, 0.90, 0.76]]], soir: [[0.62, 0.56, 0.58], 6, [0.55, 0.45, 0.50], 2, [[0.36, 0.30, 0.55], [1, 0.66, 0.44]]] };
  function monde(c) {
    const [W, H] = GM.Perso.SCH.riposte.dim(c.opt), D = DECO[c.opt.theme], m = new World({ W, H, sky: D[4], zone: [W / 2, H / 2, 0, 5] }), O = c.pages[0].o; m.add(0, 0, -1, W, H, 1, D[0], D[1]); m.wall(3, D[2], D[3]);
    for (const o of O) {
      const t = TINT[o.c] || K.gris, { x, y, l, h2 } = o;
      if (o.t === 'mur') m.add(x, y, o.z, l, h2, o.h, t, 2);
      else if (o.t === 'conteneur') { m.add(x, y, o.z, l, h2, 2.6, t, 1); m.add(x - 0.04, y - 0.04, o.z + 2.42, l + 0.08, h2 + 0.08, 0.19, t.map((v) => v * 0.7), 0, DECOR); }
      else if (o.t === 'maison') maison(m, x, y, l, h2, o.h, t, false);
      else if (o.t === 'plateforme') m.add(x, y, o.z - 0.3, l, h2, 0.3, K.bois, 3);
      else if (o.t === 'rampe') m.ramp(x, y, 0, l, h2, o.h, o.d, K.beton, 6);
      else if (o.t === 'caisse') caisse(m, x - o.s / 2, y - o.s / 2, o.z, o.s, false);
      else if (o.t === 'arbre') { arbre(m, x, y, 0, 2.6, o.r); m.add(x - 0.28, y - 0.28, 0, 0.56, 0.56, 2.6, K.bois, 0, INV); }
      else if (o.t === 'lampe') { m.cyl.push([x, y, 0, 0.09, 3.6, K.fonce]); m.sph.push([x, y, 3.75, 0.5, 0.5, 0.42, [1.15, 1.08, 0.85]]); m.add(x - 0.1, y - 0.1, 0, 0.2, 0.2, 3.6, K.fonce, 0, INV); }
    }
    m.done(); const G = m.graph(), sol = (o) => { const k = poste(m, o.x, o.y); return k < 0 ? 0 : G.N[k].z; }, z = O.find((o) => o.t === 'zone'); if (z) m.zone = [z.x, z.y, sol(z), z.r];
    if (c.opt.mode === 'ctf') m.flags = [0, 1].map((e) => { const f = O.find((o) => o.t === 'drapeau' && o.e === e) || { x: e ? W - 5 : 5, y: H / 2 }; return [f.x, f.y, sol(f)]; });
    // autour de chaque départ, les places où l'on tient debout
    m.dep = O.filter((o) => o.t === 'dep').map((o) => { const k = poste(m, o.x, o.y); return { e: o.e, l: k < 0 ? [] : G.N.filter((n, i) => G.ok[i] && Math.hypot(n.x - o.x, n.y - o.y) < 1.6 && Math.abs(n.z - G.N[k].z) < 0.3).concat([G.N[k]]) }; });
    return m;
  }
  /** Endroit accessible le plus haut à cette place (dessus d'une plateforme plutôt que dessous), ou -1. */
  function poste(m, x, y) { const G = m.graph(); let b = -1, bd = 1e9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = Math.floor(x) + i, q = Math.floor(y) + j; if (p < 0 || q < 0 || p >= G.W || q >= G.H) continue; for (const k of G.at[p + q * G.W]) { const n = G.N[k], d = Math.hypot(n.x - x, n.y - y); if (G.ok[k] && d < 1.05 && d - n.z * 0.3 < bd) { bd = d - n.z * 0.3; b = k; } } } return b; }

  const cache = {}, persos = new WeakMap();
  GM.R3 = { monde, poste, perso: (c) => { let m = persos.get(c); if (!m) persos.set(c, (m = monde(c))); return m; }, JUMP, HT, PAD, INV, get: (k) => cache[k] || (cache[k] = (MAPS[k] || MAPS.quai)().done()), names: Object.keys(MAPS) };
})();
