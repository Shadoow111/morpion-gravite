/* Modèles de Cache-Objets en petits cubes (32 par mètre). Le même modèle donne le maillage 3D texturé et la vignette pixelisée de la vue de dessus. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, { T } = GM.CC, N = 32, TAU = 6.2832, OPAQUE = 0xff000000;
  /* ---------- Couleurs : entiers 0xRRVVBB, nuancés par paliers pour garder l'air pixelisé ---------- */
  const H = (c) => (typeof c === 'number' ? c : parseInt(c.slice(1), 16));
  const h3 = (x, y, z) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const te = (c, k) => { const f = (v) => { v = Math.round(v * k); return v > 255 ? 255 : v; }; return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
  const grain = (c, q = 0.07) => { c = H(c); return (u, v, t) => te(c, 1 + (Math.floor(h3(u, v, t) * 3) - 1) * q); };
  const veine = (c, a, b, e) => { const n = h3((a + Math.floor(h3(b, e, 1) * 9)) >> 3, b, e); return te(c, n < 0.16 ? 0.8 : n < 0.4 ? 0.91 : n > 0.88 ? 1.13 : 1); };
  /** Bois veiné dans le sens « dir », avec un joint toutes les « pl » cases. */
  const bois = (c, dir = 'x', pl = 0) => { c = H(c); return (u, v, t) => { const a = dir === 'x' ? u : dir === 'y' ? v : t, b = dir === 'x' ? v : u, e = dir === 'z' ? v : t; return pl && b % pl === pl - 1 ? te(c, 0.6) : veine(te(c, pl ? 0.94 + h3(Math.floor(b / pl), 5, 2) * 0.14 : 1), a, b, e); }; };
  const reflet = (c) => { c = H(c); return (u, v, t, ang) => te(c, 1 + Math.round(Math.cos(ang * 2 - 0.8) * 2) * 0.1 + (h3(u, v, t) > 0.9 ? 0.1 : 0)); };
  /* Lettres 3 × 5 pour les étiquettes, le tableau et les affiches. */
  const L35 = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '+': '02720', '=': '07070', '-': '00700', '!': '22202' };
  const lettre = (s, x, y) => { if (y < 0 || y > 4 || x < 0) return false; const g = L35[s[x >> 2]]; return !!g && (x & 3) < 3 && ((g.charCodeAt(y) - 48) >> (2 - (x & 3))) % 2 === 1; };

  class Vox {
    constructor(w, d, h) { this.nx = 2 * Math.ceil((w * N) / 2) + 2; this.ny = 2 * Math.ceil((d * N) / 2) + 2; this.nz = Math.ceil(h * N) + 1; this.a = new Uint32Array(this.nx * this.ny * this.nz); }
    /** null : on ne touche à rien ; -1 : on creuse. */
    set(i, j, k, c) { if (c === null || i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return; this.a[i + this.nx * (j + this.ny * k)] = c < 0 ? 0 : (c | OPAQUE) >>> 0; }
    zone(x, y, z, rx, ry, rz, f) {
      const X = x * N + this.nx / 2, Y = y * N + this.ny / 2, Z = z * N, b = (c, r, m) => [Math.max(0, Math.floor(c - r * N - 1)), Math.min(m - 1, Math.ceil(c + r * N + 1))];
      const [i0, i1] = b(X, rx, this.nx), [j0, j1] = b(Y, ry, this.ny), [k0, k1] = b(Z, rz, this.nz);
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = f(i + 0.5 - X, j + 0.5 - Y, k + 0.5 - Z, i, j, k); if (c !== null) this.set(i, j, k, c); }
      return this;
    }
    /** Boîte centrée en x et y, posée sur z ; la couleur reçoit les cases locales (u, v, t) et les dimensions. */
    b(x, y, z, w, d, h, col, a = 0) {
      const f = typeof col === 'function' ? col : grain(col, 0.05);
      if (!a) {
        const q = (c, l, m) => { const p = Math.round((c - l / 2) * N + m); return [p, Math.max(p + 1, Math.round((c + l / 2) * N + m))]; }, [i0, i1] = q(x, w, this.nx / 2), [j0, j1] = q(y, d, this.ny / 2), k0 = Math.round(z * N), k1 = Math.max(k0 + 1, Math.round((z + h) * N));
        for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) this.set(i, j, k, f(i - i0, j - j0, k - k0, i1 - i0, j1 - j0, k1 - k0));
        return this;
      }
      const ca = Math.cos(a), sa = Math.sin(a), nu = Math.round(w * N), nv = Math.round(d * N), k0 = Math.round(z * N), nt = Math.max(1, Math.round(h * N)), r = Math.hypot(w, d) / 2;
      return this.zone(x, y, z + h / 2, r, r, h / 2, (p, q, s, i, j, k) => { const u = Math.floor(p * ca + q * sa + nu / 2), v = Math.floor(-p * sa + q * ca + nv / 2), t = k - k0; return u < 0 || v < 0 || t < 0 || u >= nu || v >= nv || t >= nt ? null : f(u, v, t, nu, nv, nt); });
    }
    /** Cylindre debout ; le rayon peut varier avec la hauteur. La couleur reçoit (u, v, t, angle, distance relative, hauteur). */
    c(x, y, z, r, h, col) {
      const f = typeof col === 'function' ? col : grain(col, 0.05), R = typeof r === 'function' ? r : () => r, k0 = Math.round(z * N), nt = Math.max(1, Math.round(h * N)); let m = 0; for (let t = 0; t <= 8; t++) m = Math.max(m, R(t / 8));
      return this.zone(x, y, z + h / 2, m, m, h / 2, (p, q, s, i, j, k) => { const t = k - k0; if (t < 0 || t >= nt) return null; const e = Math.hypot(p, q) / (R((t + 0.5) / nt) * N); return e > 1 ? null : f(Math.floor(p), Math.floor(q), t, Math.atan2(q, p) + Math.PI, e, nt); });
    }
    /** Ellipsoïde ; la couleur reçoit la position relative (-1 à 1). */
    s(x, y, z, rx, ry, rz, col) { const f = typeof col === 'function' ? col : ((g) => (a, b, c, i, j, k) => g(i, j, k))(grain(col, 0.05)); return this.zone(x, y, z, rx, ry, rz, (p, q, s, i, j, k) => { const a = p / rx / N, b = q / ry / N, c = s / rz / N; return a * a + b * b + c * c > 1 ? null : f(a, b, c, i, j, k); }); }
    /** Tube d'épaisseur e entre deux points. */
    l(x0, y0, z0, x1, y1, z1, e, col) {
      const f = typeof col === 'function' ? col : grain(col, 0.06), dx = (x1 - x0) * N, dy = (y1 - y0) * N, dz = (z1 - z0) * N, n = dx * dx + dy * dy + dz * dz || 1, r = Math.max(0.72, (e * N) / 2);
      return this.zone((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2 + e, Math.abs(y1 - y0) / 2 + e, Math.abs(z1 - z0) / 2 + e, (p, q, s, i, j, k) => { const m = U.clamp((p * dx + q * dy + s * dz) / n + 0.5, 0, 1), o = m - 0.5; return Math.hypot(p - dx * o, q - dy * o, s - dz * o) > r ? null : f(i, j, k, m); });
    }
    /** Roue d'axe y. */
    roue(x, y, r, e) { return this.zone(x, y, r, r, e / 2, r, (p, q, s, i, j, k) => { const d = Math.hypot(p, s) / N; return d > r || Math.abs(q) > (e * N) / 2 ? null : d > r * 0.62 ? te(0x2b2d33, h3(i, 1, k) > 0.7 ? 1.4 : 1) : d < r * 0.25 ? 0xe8edf2 : 0x8d98a5; }); }
    /** Livre fermé : couverture, dos titré, tranche de pages. */
    livre(x, y, z, w, d, h, col, a = 0) {
      const C = H(col); return this.b(x, y, z, w, d, h, (u, v, t, nu, nv, nt) => {
        const bord = Math.min(u, v, nu - 1 - u, nv - 1 - v);
        if (u === 0) return t > 0 && t < nt - 1 && (v % 7 === 2 || (v > nv * 0.35 && v < nv * 0.65 && t === nt >> 1)) ? 0xf0cf7a : te(C, 0.85);
        if (t === 0 || t === nt - 1) return bord === 2 ? 0xe2bd62 : Math.abs(u - nu / 2) + Math.abs(v - nv / 2) < 2.6 ? 0xf0cf7a : te(C, h3(u, v, t) > 0.8 ? 1.12 : 1);
        return v === 0 || v === nv - 1 || u === nu - 1 ? null : t % 2 ? 0xf6ecd2 : 0xd8c8a2;
      }, a);
    }
  }

  /* ---------- Objets copiables, dans l'ordre de GM.CC.T, tournés vers +x ---------- */
  const scotch = (c, txt) => { c = H(c); return (u, v, t, nu, nv, nt) => {
    const y = nt - 1 - t, av = v === nv - 1, ar = v === 0, cu = av ? u : nu - 1 - u;
    if (Math.abs(v - (nv - 1) / 2) < 2 && (t === nt - 1 || ((u === 0 || u === nu - 1) && y < 5))) return te(0xe9d6a4, u % 5 === 0 ? 0.92 : 1);
    if (t === nt - 1 && Math.abs(u - (nu - 1) / 2) < 0.6) return te(c, 0.7);
    if ((av || ar) && txt && nt > 13) {
      if (cu >= 2 && cu < 11 && y >= 2 && y < 8) return y > 4 && cu > 2 && cu < 10 ? (h3(cu, 3, 1) > 0.45 ? 0x24262b : 0xfaf6ea) : y === 3 && cu > 2 && cu < 9 ? 0x9aa0a8 : 0xfaf6ea;
      if (lettre(txt, cu - 2, y - (nt - 6))) return 0x7a4a24;
      const q = nu - 1 - cu; for (const o of [3, 7]) { const p = Math.abs(q - o); if ((y === 4 && p === 0) || (y === 5 && p <= 1) || (y > 5 && y < 10 && p === 0)) return 0xb23b2e; }
    }
    if ((u === 0 || u === nu - 1) && y > 5 && y < 8 && Math.abs(v - nv / 2) < 3) return 0x5b3d22;
    return te(c, (t % 4 === 0 ? 0.95 : 1) * (h3(u, v, t) > 0.93 ? 0.86 : h3(v, u, t) > 0.8 ? 1.06 : 1));
  }; };
  const OBJETS = [
    () => { // caisse
      const m = new Vox(0.98, 0.98, 0.94), c = H('#b98350'), f = bois('#8a5a30', 'z');
      m.b(0, 0, 0.02, 0.86, 0.86, 0.86, (u, v, t, nu, nv, nt) => { if (t === nt - 1) { if (lettre('ART 12', u - 2, v - 11)) return 0x4a2c16; return u % 7 === 6 ? te(c, 0.5) : veine(te(c, 0.95 + h3(Math.floor(u / 7), 1, 1) * 0.14), v, u, 0); } return t % 7 === 6 ? te(c, 0.45) : veine(te(c, 0.92 + h3(Math.floor(t / 7), 2, 1) * 0.14), u + v, t, 0); });
      for (const s of [-1, 1]) {
        for (const z of [0, 0.8]) { m.b(0, s * 0.44, z, 0.86, 0.07, 0.1, bois('#8a5a30', 'x')); m.b(s * 0.44, 0, z, 0.07, 0.86, 0.1, bois('#8a5a30', 'y')); }
        m.l(-0.36 * s, s * 0.44, 0.12, 0.36 * s, s * 0.44, 0.78, 0.09, bois('#9a6837', 'x')); m.l(s * 0.44, 0.36 * s, 0.12, s * 0.44, -0.36 * s, 0.78, 0.09, bois('#9a6837', 'y'));
        for (const r of [-1, 1]) { m.b(s * 0.43, r * 0.43, 0, 0.12, 0.12, 0.92, f); for (const z of [0.07, 0.86]) { m.b(s * 0.48, r * 0.41, z, 0.03, 0.03, 0.03, '#d8dde2'); m.b(s * 0.41, r * 0.48, z, 0.03, 0.03, 0.03, '#d8dde2'); } }
      }
      return m;
    },
    () => { // chaise
      const m = new Vox(0.7, 0.64, 1.24), w = '#7a3a2a';
      for (const x of [-0.23, 0.23]) for (const y of [-0.23, 0.23]) { m.c(x, y, 0, (t) => 0.03 + 0.022 * Math.abs(Math.sin(t * 9)), 0.44, reflet(w)); m.c(x, y, 0, 0.045, 0.04, '#3d1d15'); }
      for (const s of [-0.23, 0.23]) { m.l(-0.23, s, 0.17, 0.23, s, 0.17, 0.04, '#8f4a36'); m.l(s, -0.23, 0.24, s, 0.23, 0.24, 0.04, '#8f4a36'); }
      m.b(0, 0, 0.41, 0.58, 0.58, 0.06, bois('#8f4632', 'y'));
      const r = H('#c9483a'); m.b(0.02, 0, 0.47, 0.5, 0.52, 0.09, (u, v, t, nu, nv, nt) => { const e = Math.min(u, nu - 1 - u, v, nv - 1 - v); if ((e < 1 && t === nt - 1) || (u + v < 2 || nu + nv - 2 - u - v < 2 || nu - 1 - u + v < 2 || nv - 1 - v + u < 2)) return null; if (e < 1) return t === 1 ? 0xf0c265 : te(r, 0.8); if (e === 1) return 0xf0c265; return u % 5 === 2 && v % 5 === 2 ? te(r, 0.55) : te(r, (u + v) % 5 === 4 || (u - v + 50) % 5 === 0 ? 0.88 : 1.06); });
      for (const s of [-1, 1]) { m.l(-0.25, s * 0.24, 0.42, -0.3, s * 0.24, 1.12, 0.065, bois(w, 'z')); m.s(-0.3, s * 0.24, 1.17, 0.04, 0.04, 0.045, '#e0b04e'); }
      m.b(-0.29, 0, 0.96, 0.06, 0.44, 0.19, (u, v, t, nu, nv, nt) => { const p = Math.abs(v - (nv - 1) / 2); return t > nt - 1 - (p * p) / 26 ? null : p < 1.2 && t === 2 ? 0xe0b04e : veine(H('#8f4632'), v, t, u); });
      m.b(-0.275, 0, 0.6, 0.05, 0.44, 0.05, bois('#8f4632', 'y'));
      for (const y of [-0.15, 0, 0.15]) m.b(-0.28, y, 0.5, 0.04, y ? 0.05 : 0.13, 0.48, (u, v, t, nu, nv) => (!y && t > 7 && t < 12 && v > 0 && v < nv - 1 ? null : veine(H('#a35640'), t, v, 0)));
      return m;
    },
    () => { // plante
      const m = new Vox(1, 1, 1.36), p = H('#c8663c');
      m.c(0, 0, 0, 0.24, 0.04, '#8f4526'); m.c(0, 0, 0.03, (t) => 0.15 + 0.06 * t, 0.3, (u, v, t, a, e, nt) => (t === 4 ? 0xf0b98a : t === 5 && Math.floor(a * 5) % 2 ? 0xf0b98a : te(p, (h3(u, v, t) > 0.85 ? 0.88 : 1) * (0.94 + 0.1 * Math.round(Math.cos(a - 0.6)))))); m.c(0, 0, 0.32, 0.235, 0.075, reflet('#d6764a')); m.c(0, 0, 0.36, 0.195, 0.05, (u, v, t) => (h3(u, v, t) > 0.8 ? 0x8a6a4a : h3(v, u, t) > 0.5 ? 0x4a2f1d : 0x3a2415));
      m.l(0, 0, 0.38, 0.02, 0.01, 0.95, 0.06, '#5d7a3a');
      const vt = ['#2f7a45', '#3f9152', '#56a85c', '#2a6b45', '#6cbc62'];
      for (let n = 0; n < 24; n++) {
        const a = n * 2.4, z0 = 0.42 + n * 0.024, lg = 0.43 - n * 0.008, c = H(vt[n % 5]), ca = Math.cos(a), sa = Math.sin(a), mo = 0.28 + (n % 3) * 0.08;
        for (let q = 0; q <= 40; q++) { const s = q / 40, w = 0.075 * Math.sin(Math.PI * Math.pow(s, 0.8)) + 0.012, z = z0 + mo * s - 0.36 * s * s; for (let e = -5; e <= 5; e++) { const o = (e / 5) * w; m.set(Math.floor((ca * lg * s - sa * o) * N + m.nx / 2), Math.floor((sa * lg * s + ca * o) * N + m.ny / 2), Math.floor((z - Math.abs(o) * 0.35) * N), Math.abs(e) < 1 ? te(c, 1.32) : s > 0.93 ? 0xc9c25a : te(c, Math.abs(e) > 3 ? 0.84 : q % 7 === 0 ? 0.9 : 1)); } }
      }
      for (const [x, y, z] of [[0.05, 0.02, 1.2], [-0.16, 0.12, 1.06], [0.13, -0.17, 1.02], [-0.08, -0.12, 1.14]]) { m.l(x * 0.4, y * 0.4, 0.85, x, y, z, 0.02, '#5d9a4a'); m.s(x, y, z, 0.065, 0.065, 0.05, (a, b, c) => (Math.hypot(a, b) < 0.4 ? 0xffe27a : c > 0.4 ? 0xffa9c6 : 0xf0709c)); }
      return m;
    },
    () => { // tonneau
      const m = new Vox(0.84, 0.84, 1.14), c = H('#9a633d'), r = (t) => 0.335 + 0.05 * Math.sin(Math.PI * t);
      m.c(0, 0, 0, r, 1.1, (u, v, t, a, e, nt) => { const s = (a / TAU) * 18, k = Math.floor(s) % 18; if (t >= nt - 2 && e < 0.86) return null; if (t === nt - 3 && e < 0.86) return Math.abs(u) < 2 && Math.abs(v - 5) < 2 ? 0x3a2415 : (u + 60) % 6 === 5 ? te(c, 0.6) : veine(te(c, 1.12), v, u, 0); return s - Math.floor(s) < 0.13 && e > 0.8 ? te(c, 0.55) : veine(te(c, 0.88 + h3(k, 3, 3) * 0.26), t, k, 1); });
      for (const z of [0.05, 0.3, 0.72, 0.97]) m.c(0, 0, z, () => r((z + 0.035) / 1.1) + 0.02, 0.07, (u, v, t, a, e) => { if (e < 0.85) return null; const s = (a / TAU) * 12; return t === 1 && s - Math.floor(s) < 0.2 ? 0xc9d2da : te(0x59616e, 1 + Math.round(Math.cos(a * 2 - 0.8) * 2) * 0.13); });
      m.l(0.36, 0, 0.2, 0.44, 0, 0.2, 0.05, '#d9a441'); m.b(0.42, 0, 0.21, 0.03, 0.08, 0.04, '#b5533f');
      return m;
    },
    () => { // lampe
      const m = new Vox(0.7, 0.7, 1.66);
      m.c(0, 0, 0, 0.21, 0.04, reflet('#41456a')); m.c(0, 0, 0.04, 0.16, 0.03, reflet('#e0b04e')); m.c(0, 0, 0.06, (t) => 0.09 - 0.06 * t, 0.1, reflet('#41456a')); m.c(0, 0, 0.1, 0.028, 1.2, reflet('#5a5f8a'));
      for (const z of [0.42, 0.78]) { m.s(0, 0, z, 0.055, 0.055, 0.05, '#e0b04e'); m.c(0, 0, z - 0.08, 0.042, 0.03, '#41456a'); }
      m.c(0, 0, 1.14, (t) => 0.31 - 0.11 * t, 0.44, (u, v, t, a, e, nt) => { if (e < 0.84) return null; if (t < 2 || t > nt - 3) return t === 1 || t === nt - 2 ? 0xc98a2e : 0xe8b04a; if (t === 4) return Math.floor((a / TAU) * 40) % 2 ? 0xe07a5f : 0xffd97d; return te(0xffdd8a, (Math.floor((a / TAU) * 26) % 2 ? 0.9 : 1.05) * (t < nt * 0.45 ? 1.08 : 0.97)); });
      m.b(0, 0, 1.52, 0.4, 0.03, 0.03, '#8a8fb0'); m.b(0, 0, 1.52, 0.03, 0.4, 0.03, '#8a8fb0'); m.s(0, 0, 1.38, 0.075, 0.075, 0.09, (a, b, c) => (c > 0.2 ? 0xffffff : 0xfff3b8));
      for (let k = 0; k < 9; k++) m.b(0.14, 0.02, 0.96 + k * 0.03, 0.03, 0.03, 0.03, k ? (k % 2 ? '#d8dde2' : '#8d98a5') : '#e07a5f');
      return m;
    },
    () => { // pile de livres
      const m = new Vox(0.86, 0.8, 0.68); let z = 0;
      for (const [w, d, h, c, a, x] of [[0.6, 0.46, 0.13, '#3a6ea5', 0.05, 0], [0.54, 0.42, 0.1, '#b0384f', -0.16, 0.02], [0.56, 0.38, 0.13, '#4f8a6a', 0.12, -0.02], [0.46, 0.36, 0.1, '#6b4f8a', -0.3, 0.02], [0.42, 0.3, 0.1, '#d98a35', 0.22, 0]]) { m.livre(x, 0, z, w, d, h, c, a); z += h; }
      m.b(0.2, 0.1, 0.33, 0.16, 0.05, 0.03, '#d8344a'); m.b(0.27, 0.1, 0.24, 0.03, 0.05, 0.1, '#d8344a');
      m.l(-0.1, -0.05, z + 0.02, 0.1, 0.06, z + 0.02, 0.03, (i, j, k, q) => (q > 0.85 ? 0xe88aa0 : q < 0.12 ? 0x333333 : 0xf2c23e));
      return m;
    },
    () => { // tabouret
      const m = new Vox(0.6, 0.6, 0.74);
      for (const x of [-1, 1]) for (const y of [-1, 1]) { m.l(x * 0.12, y * 0.12, 0.55, x * 0.19, y * 0.19, 0.03, 0.05, bois('#6f4a2c', 'z')); m.b(x * 0.19, y * 0.19, 0, 0.07, 0.07, 0.04, '#2d2f36'); }
      m.c(0, 0, 0.2, 0.235, 0.035, (u, v, t, a, e) => (e > 0.86 ? (Math.floor(a * 6) % 5 ? 0xb8c1ca : 0xe8edf2) : null)); m.c(0, 0, 0.52, 0.23, 0.05, bois('#8a5e38', 'x'));
      m.c(0, 0, 0.57, (t) => 0.255 - 0.04 * t * t, 0.11, (u, v, t, a, e, nt) => { const s = (a / TAU) * 8; if (e > 0.8 && t === 1) return Math.floor(s * 4) % 2 ? 0xfff0b0 : 0x9a6a1e; return e < 0.13 && t > nt - 2 ? 0x8a5a18 : t > nt - 2 && s - Math.floor(s) < 0.1 ? 0xb07a24 : te(0xdfa53f, (Math.floor(s) % 2 ? 1.08 : 0.95) * (h3(u, v, t) > 0.85 ? 0.93 : 1)); });
      return m;
    },
    () => { // escabeau
      const m = new Vox(0.86, 0.66, 1.36), al = (i, j, k) => te(0xaab4be, k % 9 === 0 ? 0.8 : h3(i, j, k) > 0.8 ? 1.12 : 1), X = (z) => 0.34 - 0.46 * (z / 1.25);
      for (const s of [-1, 1]) {
        m.l(0.35, s * 0.25, 0.04, X(1.25), s * 0.24, 1.25, 0.065, al); m.l(-0.36, s * 0.24, 0.04, -0.17, s * 0.22, 1.24, 0.05, al); m.b(0.35, s * 0.25, 0, 0.1, 0.09, 0.07, '#c23b2e'); m.b(-0.36, s * 0.24, 0, 0.08, 0.08, 0.07, '#c23b2e'); m.l(0.12, s * 0.25, 0.58, -0.27, s * 0.24, 0.58, 0.03, '#59616e');
      }
      const marche = (u, v, t, nu, nv, nt) => (t === nt - 1 ? (u === nu - 1 ? 0xffd45e : u % 2 ? 0xb4532a : v % 3 ? 0xe88348 : 0xd06a35) : u === nu - 1 ? (Math.floor(v / 3) % 2 ? 0x2b2d33 : 0xffd45e) : 0xc4612b);
      for (const z of [0.3, 0.62, 0.94]) m.b(X(z) - 0.04, 0, z, 0.21, 0.46, 0.06, marche); m.b(-0.15, 0, 1.25, 0.3, 0.56, 0.07, marche);
      for (const z of [0.26, 0.86]) m.l(-0.36 + z * 0.15, -0.24, z, -0.36 + z * 0.15, 0.24, z, 0.03, '#8d98a5'); m.l(-0.36, -0.23, 0.3, -0.24, 0.23, 0.84, 0.025, '#8d98a5');
      return m;
    },
    () => { // livre ouvert
      const m = new Vox(0.66, 0.5, 0.14); m.b(0, 0, 0, 0.6, 0.42, 0.03, (u, v, t, nu, nv) => (Math.min(u, v, nu - 1 - u, nv - 1 - v) === 0 ? 0xe2bd62 : 0x8a2f42));
      m.b(0, 0, 0.03, 0.55, 0.37, 0.1, (u, v, t, nu, nv) => {
        const g = u < nu / 2, x = g ? u : nu - 1 - u, z = [0, 1, 1, 2, 2, 2, 2, 1, 0][x] ?? 0, y = v; if (t > z) return null; if (u === nu >> 1 || x === (nu >> 1) - 1) return 0xb8a47c; if (t < z) return t % 2 ? 0xd8c8a2 : 0xf0e4c4;
        if (g) return y > 1 && y < 6 && x > 0 && x < 7 ? (y > 4 ? 0x5a9a56 : x === 5 && y === 2 ? 0xffd45e : y > 3 && x > 1 && x < 5 ? 0x7a8aa0 : 0x9fd0ea) : y > 6 && y < nv - 1 && y % 2 === 1 && x > 0 && x < 7 - (y % 3) ? 0x7d705a : 0xfbf3dc;
        return y > 0 && y < 4 && x > 4 && x < 8 ? 0xb0384f : y > 1 && y < nv - 1 && y % 2 === 0 && x > 0 && x < (y < 4 ? 4 : 7) ? 0x6a5e4a : 0xf6ecd2;
      });
      m.b(0.02, 0.22, 0, 0.05, 0.1, 0.03, '#e0344a'); return m;
    },
    () => { // table ronde
      const m = new Vox(1.28, 1.28, 1.06), w = H('#a8703f');
      for (const x of [-1, 1]) for (const y of [-1, 1]) { m.l(0, 0, 0.22, x * 0.2, y * 0.2, 0.07, 0.08, bois('#6b4326', 'x')); m.s(x * 0.23, y * 0.23, 0.045, 0.06, 0.06, 0.045, '#4a2c18'); }
      m.c(0, 0, 0.08, (t) => 0.055 + 0.04 * Math.abs(Math.sin(t * 7)), 0.6, reflet('#7a4d2c')); m.c(0, 0, 0.64, 0.2, 0.05, '#6b4326'); m.c(0, 0, 0.68, 0.57, 0.03, '#7a4d2c');
      m.c(0, 0, 0.71, 0.61, 0.07, (u, v, t, a, e, nt) => { if (e > 0.94) return t === 1 ? 0xd9a566 : te(0x7a4d2c, Math.floor(a * 14) % 2 ? 1.1 : 0.95); if (t < nt - 1) return te(w, 0.8); return e > 0.76 && e < 0.81 ? 0x6b4326 : e >= 0.81 ? veine(0xb98050, Math.round(a * 20), Math.round(e * 20), 1) : (v + 63) % 7 === 6 ? te(w, 0.72) : veine(te(w, 0.95 + h3(Math.floor((v + 63) / 7), 1, 4) * 0.16), u, v, 0); });
      m.c(0, 0, 0.78, 0.13, 0.03, (u, v, t, a, e) => (e > 0.75 && Math.floor(a * 8) % 2 ? null : 0xfaf6ea)); m.c(0, 0, 0.8, (t) => 0.05 + 0.03 * Math.sin(t * 3), 0.12, reflet('#4f8fc0')); for (const [x, y, c] of [[0.05, 0.02, '#f0709c'], [-0.05, 0.03, '#ffd45e'], [0, -0.05, '#ff8a5e']]) { m.l(0, 0, 0.9, x, y, 0.99, 0.02, '#4f9a4a'); m.s(x, y, 1.0, 0.04, 0.04, 0.035, c); }
      m.c(0.32, 0.12, 0.78, 0.09, 0.03, (u, v, t, a, e) => (e > 0.8 ? 0x4f8fc0 : 0xffffff)); m.c(0.32, 0.12, 0.8, 0.05, 0.08, (u, v, t, a, e, nt) => (e < 0.7 && t === nt - 1 ? null : e < 0.7 ? 0x4a2a18 : t === 1 ? 0x4f8fc0 : 0xffffff)); m.b(0.32, 0.19, 0.81, 0.03, 0.05, 0.05, '#ffffff');
      m.c(-0.28, -0.18, 0.78, 0.12, 0.03, (u, v, t, a, e) => (e > 0.82 ? 0xe07a5f : 0xfaf6ea)); m.s(-0.3, -0.2, 0.82, 0.05, 0.05, 0.03, '#c98a45'); m.s(-0.25, -0.15, 0.82, 0.05, 0.05, 0.03, '#8a5428'); m.b(-0.26, 0.16, 0.78, 0.2, 0.13, 0.03, (u, v) => (v % 2 && u > 0 && u < 5 ? 0x8a93a0 : 0xfdfaf0), 0.4);
      return m;
    },
    () => { // globe
      const m = new Vox(0.76, 0.76, 1.12), br = '#d9a441';
      m.c(0, 0, 0, 0.23, 0.04, reflet('#6b4326')); m.c(0, 0, 0.04, 0.19, 0.03, reflet('#8a5a34')); m.c(0, 0, 0.06, (t) => 0.035 + 0.045 * Math.abs(Math.cos(t * 5)), 0.32, reflet('#7a4d2c')); m.c(0, 0, 0.36, 0.06, 0.04, reflet(br));
      m.zone(0, 0, 0.72, 0.34, 0.03, 0.34, (p, q, s, i, j, k) => { const d = Math.hypot(p, s) / N; return Math.abs(q) > 1 || d < 0.3 || d > 0.335 ? null : te(H(br), (Math.floor(Math.atan2(s, p) * 12) & 1 ? 0.82 : 1.1)); });
      m.s(0, 0, 0.72, 0.28, 0.28, 0.28, (a, b, c, i, j, k) => {
        const la = c * 0.92 + a * 0.39, x = a * 0.92 - c * 0.39, lo = Math.atan2(b, x), f = Math.sin(lo * 2 + 0.6) + Math.sin(la * 5 + lo) * 0.7 + Math.sin(lo * 5 - la * 4) * 0.35;
        if (Math.abs(la) > 0.86) return h3(i, j, k) > 0.8 ? 0xd4e8f2 : 0xffffff; if (f > 0.55) return f > 1.45 ? 0xb58a4a : Math.abs(la) < 0.22 && f > 0.9 ? 0xe3c46a : h3(i, j, k) > 0.7 ? 0x4e9a4c : 0x66b056; if (f > 0.4) return 0xe8dca0;
        return Math.abs(la) < 0.05 ? 0xa8d8ee : te(0x3b86c4, f < -0.8 ? 0.85 : h3(i, j, k) > 0.9 ? 1.2 : 1);
      });
      m.s(-0.12, 0, 1.03, 0.04, 0.04, 0.04, '#f0cf7a'); m.s(0.12, 0, 0.41, 0.04, 0.04, 0.04, '#f0cf7a'); return m;
    },
    () => { // carton
      const m = new Vox(0.82, 0.76, 0.6); m.b(0, 0, 0, 0.72, 0.6, 0.5, scotch('#cda26a', 'HAUT'));
      for (const s of [-1, 1]) { m.l(-0.34, s * 0.29, 0.5, -0.08, s * 0.29, 0.52, 0.03, '#b88a52'); m.l(0.1, s * 0.3, 0.5, 0.33, s * 0.31, 0.54, 0.03, '#b88a52'); } m.b(0.2, -0.14, 0.5, 0.16, 0.12, 0.03, (u, v) => (u === 2 || v === 2 ? 0xffffff : 0xd8344a), 0.2);
      return m;
    },
    () => { // poubelle
      const m = new Vox(0.66, 0.66, 0.92), r = (t) => 0.205 + 0.05 * t;
      m.c(0, 0, 0, r, 0.64, (u, v, t, a, e, nt) => { const s = (a / TAU) * 20; if (t < 2 || (t > 12 && t < 15 && nt)) return te(0x8d9aa6, Math.cos(a - 2.5) > 0.5 ? 1.2 : 1); return te(0x6b7a86, (s - Math.floor(s) < 0.35 ? 0.72 : 1.05) * (h3(u, v, t) > 0.95 ? 0.75 : 1)); });
      m.b(0.225, 0, 0.27, 0.05, 0.2, 0.22, (u, v, t, nu, nv, nt) => { const x = v - (nv - 1) / 2, y = t, d = Math.abs(x) - (nt - 2 - y) * 0.55; return y < 1 || y > nt - 1 ? 0x2f7d4a : Math.abs(d) < 0.9 || (y === 1 && d < 0) ? 0xffffff : 0x3fa35f; });
      for (const s of [-1, 1]) { m.l(-0.07, s * 0.27, 0.5, 0.07, s * 0.27, 0.5, 0.03, '#c9d2da'); m.l(-0.07, s * 0.27, 0.5, -0.07, s * 0.24, 0.56, 0.03, '#c9d2da'); m.l(0.07, s * 0.27, 0.5, 0.07, s * 0.24, 0.56, 0.03, '#c9d2da'); }
      m.c(0, 0, 0.64, 0.285, 0.05, reflet('#54626d')); m.zone(0, 0, 0.68, 0.27, 0.27, 0.12, (p, q, s, i, j, k) => { const d = Math.hypot(p, q) / N; return s < 0 || (d / 0.26) ** 2 + (s / N / 0.12) ** 2 > 1 ? null : te(0x6b7a86, Math.floor(d * N) % 4 === 0 ? 0.8 : Math.cos(Math.atan2(q, p) - 3.8) > 0.6 ? 1.25 : 1); });
      m.l(-0.07, 0, 0.8, -0.05, 0, 0.87, 0.035, '#c9d2da'); m.l(0.07, 0, 0.8, 0.05, 0, 0.87, 0.035, '#c9d2da'); m.l(-0.05, 0, 0.87, 0.05, 0, 0.87, 0.04, '#e8edf2'); m.b(0.1, 0.26, 0.6, 0.1, 0.06, 0.05, '#fdfaf0', 0.5);
      return m;
    },
    () => { // chariot
      const m = new Vox(1.06, 0.7, 1.08), bl = '#3f6ea8';
      for (const x of [-0.33, 0.33]) for (const y of [-0.23, 0.23]) { m.roue(x, y, 0.085, 0.07); m.b(x, y, 0.13, 0.1, 0.1, 0.06, '#8d98a5'); }
      m.b(0, 0, 0.18, 0.95, 0.6, 0.07, (u, v, t, nu, nv, nt) => { const e = Math.min(u, v, nu - 1 - u, nv - 1 - v); return e < 1 ? (t === 1 && (u + v) % 6 === 0 ? 0xdfe6ec : H(bl)) : e < 2 ? te(H(bl), 1.25) : u % 6 === 5 ? 0x6b4a2c : veine(0xb98a55, v, u, t); });
      for (const s of [-1, 1]) m.l(-0.44, s * 0.25, 0.2, -0.47, s * 0.25, 0.98, 0.05, bl); m.l(-0.47, -0.25, 0.99, -0.47, 0.25, 0.99, 0.055, (i, j, k, q) => (q > 0.2 && q < 0.8 ? (j % 2 ? 0x24262b : 0x3d4048) : 0x3f6ea8)); for (const z of [0.45, 0.72]) m.l(-0.455, -0.25, z, -0.455, 0.25, z, 0.035, '#6f98c8');
      m.b(0.14, 0, 0.25, 0.54, 0.48, 0.34, scotch('#cda26a', 'VINS')); m.b(0.1, -0.03, 0.59, 0.3, 0.26, 0.17, scotch('#b98a52'), 0.3); m.b(0.3, 0.1, 0.59, 0.12, 0.16, 0.1, '#5a9ac0', -0.2);
      m.b(0.34, 0, 0.25, 0.05, 0.5, 0.36, (u, v, t, nu, nv, nt) => (v < 1 || v === nv - 1 || t === nt - 1 ? (t % 5 === 4 ? 0xb23b2e : 0xe0563f) : null)); return m;
    },
    () => { // cageot de fruits
      const m = new Vox(0.86, 0.72, 0.5), F = [[0xe0563f, 0xf08a5a], [0xf0a030, 0xf8c860], [0x7ab648, 0xa8d870]];
      for (const s of [-1, 1]) { for (const z of [0.02, 0.13, 0.24]) { m.b(0, s * 0.3, z, 0.76, 0.04, 0.09, bois('#c99a62', 'x')); m.b(s * 0.36, 0, z, 0.04, 0.6, 0.09, bois('#c99a62', 'y')); } for (const e of [-1, 1]) m.b(s * 0.34, e * 0.27, 0, 0.07, 0.07, 0.38, bois('#a87a46', 'z')); }
      m.b(0, 0, 0, 0.72, 0.56, 0.2, bois('#a87a46', 'x'));
      for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const [c, k] = F[a < 2 ? 0 : a < 4 ? 1 : 2], x = -0.27 + a * 0.135, y = -0.2 + b * 0.135; m.s(x, y, 0.28 + h3(a, b, 1) * 0.05, 0.075, 0.075, 0.075, (u, v, t) => (t > 0.75 && Math.abs(u) < 0.3 ? 0x4f7a34 : u + t > 0.7 ? k : te(c, t < -0.1 ? 0.8 : 1))); }
      m.b(0.38, 0, 0.14, 0.03, 0.26, 0.12, (u, v, t, nu, nv, nt) => (t === 0 || t === nt - 1 || !v || v === nv - 1 ? 0x2f7a45 : 0xfdfaf0)); return m;
    },
    () => { // vase antique
      const m = new Vox(0.72, 0.72, 1.1), c = H('#c8693f'), n = 0x2a1f1c, pr = (t) => (t < 0.08 ? 0.15 : t < 0.14 ? 0.1 : t < 0.72 ? 0.13 + 0.16 * Math.sin(((t - 0.12) / 0.62) * 2.6) : t < 0.9 ? 0.1 : 0.17);
      m.c(0, 0, 0, pr, 1.02, (u, v, t, a, e, nt) => { const q = t / nt, s = (a / TAU) * 16; if (q > 0.93 && e < 0.7) return n; if (q < 0.14 || q > 0.88) return te(n, 1.3); if (q > 0.62 && q < 0.7) return (Math.floor(s * 2) + t) % 2 ? n : 0xf0c79a; if (q > 0.22 && q < 0.28) return Math.floor(s) % 2 ? n : te(c, 1.15); if (q > 0.36 && q < 0.56) { const k = Math.floor(s / 4), x = s - k * 4 - 2, y = (q - 0.46) * 22; return (Math.abs(x) < 0.35 && Math.abs(y) < 2) || (Math.abs(y - Math.abs(x) * 1.2 + 0.6) < 0.5 && Math.abs(x) < 1.3) ? n : te(c, Math.cos(a - 0.7) > 0.5 ? 1.12 : 1); } return te(c, Math.cos(a - 0.7) > 0.5 ? 1.15 : Math.cos(a - 0.7) < -0.5 ? 0.85 : 1); });
      for (const s of [-1, 1]) { m.l(0, s * 0.12, 0.9, 0, s * 0.29, 0.82, 0.05, te(n, 1.3)); m.l(0, s * 0.29, 0.82, 0, s * 0.25, 0.62, 0.05, te(n, 1.3)); } return m;
    },
    () => { // buste sur colonne
      const m = new Vox(0.8, 0.8, 1.56), mb = (u, v, t) => te(0xe9e7e1, (h3(u >> 1, v >> 1, t >> 2) > 0.86 ? 0.88 : 1) * (h3(u, v, t) > 0.9 ? 0.95 : 1));
      m.b(0, 0, 0, 0.62, 0.62, 0.08, mb); m.b(0, 0, 0.08, 0.52, 0.52, 0.05, mb); m.c(0, 0, 0.13, 0.2, 0.6, (u, v, t, a, e) => (e > 0.82 && Math.floor((a / TAU) * 24) % 2 ? 0xbdb9b0 : mb(u, v, t))); m.b(0, 0, 0.73, 0.5, 0.5, 0.05, mb); m.b(0, 0, 0.78, 0.56, 0.56, 0.05, mb); m.b(0.28, 0, 0.8, 0.02, 0.2, 0.03, '#d9a441');
      m.s(0, 0, 0.94, 0.17, 0.27, 0.15, mb); m.c(0, 0, 1.02, 0.08, 0.12, mb); m.s(0.01, 0, 1.26, 0.15, 0.13, 0.18, mb); m.b(0.16, 0, 1.22, 0.05, 0.04, 0.08, mb); for (const e of [-1, 1]) m.b(0.14, e * 0.06, 1.29, 0.04, 0.04, 0.03, '#a8a49a'); m.b(0.14, 0, 1.16, 0.04, 0.08, 0.03, '#b8b4aa');
      m.zone(-0.02, 0, 1.33, 0.17, 0.15, 0.14, (p, q, s, i, j, k) => { const e = (p * p) / 30 + (q * q) / 23 + (s * s) / 20; return e > 1 || (p > 2 && s < 2) ? null : (i + j * 2 + k) % 3 ? 0xd8d5cd : 0xf4f2ec; }); return m;
    },
    () => { // poteau à corde
      const m = new Vox(0.5, 1.0, 1.02), o = reflet('#d9a441'); m.c(0, 0, 0, (t) => 0.17 - 0.05 * t, 0.06, o); m.c(0, 0, 0.05, 0.035, 0.82, o); m.s(0, 0, 0.92, 0.07, 0.07, 0.07, '#f0cf7a'); m.c(0, 0, 0.78, 0.06, 0.05, o);
      for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const a = k / 8, b = (k + 1) / 8, z = (q) => 0.8 - 0.26 * Math.sin((q * Math.PI) / 2); m.l(0, s * (0.05 + a * 0.42), z(a), 0, s * (0.05 + b * 0.42), z(b), 0.07, (i, j, t) => ((i + j + t) % 3 ? 0xb0243a : 0x8a1a2c)); } return m;
    },
    () => { // citrouille
      const m = new Vox(0.78, 0.8, 0.74); m.zone(0, 0, 0.3, 0.36, 0.37, 0.3, (p, q, s, i, j, k) => {
        const a = Math.atan2(q, p), R = 1 - 0.07 * Math.abs(Math.cos(a * 5)), e = Math.sqrt((p * p + q * q) / (11.4 * 11.4) + (s * s) / 88) / R; if (e > 1) return null; const f = Math.abs(Math.cos(a * 5)) > 0.9;
        if (p > 5 && e > 0.72) { const y = Math.abs(q), oeil = s > 0 && s < 4 && y > 2 && y < 7 - s * 0.8, nez = y < 1.2 && s > -2 && s < 0, b = s < -2 && s > -6 && y < 7 && !(y > 1.6 && y < 3.4 && s > -4); if (oeil || nez || b) return e > 0.88 ? null : 0xffd84a; } return te(f ? 0xc25a14 : 0xf0852a, h3(i, j, k) > 0.9 ? 0.92 : p + s > 6 ? 1.12 : 1); });
      m.c(0, 0, 0.55, (t) => 0.055 - 0.02 * t, 0.12, '#5d7a3a'); m.l(0, 0, 0.66, 0.05, 0.05, 0.7, 0.06, '#4a6230'); m.l(0, 0.05, 0.6, -0.1, 0.18, 0.58, 0.04, '#5d9a4a'); return m;
    },
    () => { // chandelier
      const m = new Vox(0.76, 0.76, 1.5), o = reflet('#8a7a4a'); m.c(0, 0, 0, (t) => 0.2 - 0.09 * t, 0.08, o); m.c(0, 0, 0.08, (t) => 0.03 + 0.02 * Math.abs(Math.sin(t * 9)), 0.94, o);
      const bg = (x, y, z) => { m.c(x, y, z, 0.07, 0.03, o); m.c(x, y, z + 0.03, 0.04, 0.17, (u, v, t, a, e, nt) => (Math.cos(a * 3) > 0.7 && t > nt - 4 ? 0xffffff : 0xf0e6cc)); m.s(x, y, z + 0.26, 0.035, 0.035, 0.065, (a, b, c) => (c > 0.2 ? 0xffb52e : 0xfff3b8)); };
      bg(0, 0, 1.06); for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.785, x = Math.cos(a) * 0.27, y = Math.sin(a) * 0.27; m.l(0, 0, 0.72, x * 0.8, y * 0.8, 0.74, 0.05, o); m.l(x * 0.8, y * 0.8, 0.74, x, y, 0.9, 0.05, o); bg(x, y, 0.9); } m.s(0, 0, 0.7, 0.06, 0.06, 0.06, '#c9b060'); return m;
    },
  ];

  /* ---------- Gros meubles, centrés sur leur emprise (« ouvert » : sans le dessus, pour voir les livres d'en haut) ---------- */
  const DOS = ['#9b2f4a', '#3a6ea5', '#4f8a6a', '#d9a441', '#6b4f8a', '#c4612b', '#e0cfa2', '#2f4858', '#a8475f', '#5a8fc0', '#7a5a3a', '#37796b'];
  const boisV = bois;
  function meuble(g, w, d, n, map, ouvert) {
    const HZ = { tapis: 0.05, mur: 2.42, tableau: 2.12, comptoir: 1.42, fourneau: 1.42, grandetable: 1.16, etagere: 2.26, rack: 2.2, frigo: 2.1, caissier: 1.6, etal: 1.24, vitrine: 1.72, dino: 2.7, banc: 0.62, cercueil: 1, cheminee: 2.42 }[g], m = new Vox(w + 0.1, d + 0.1, HZ), r = U.seeded(n * 97 + 13), long = w >= d, L = long ? w : d, E = long ? d : w;
    // p : boîte repérée le long du meuble (a) et en profondeur (e) ; la couleur reçoit toujours (le long, profondeur, hauteur)
    const p = (a, e, z, la, le, h, col) => { const f = typeof col === 'function' ? col : grain(col, 0.05); if (long) m.b(a, e, z, la, le, h, f); else m.b(e, a, z, le, la, h, (u, v, t, nu, nv, nt) => f(v, u, t, nv, nu, nt)); };
    if (g === 'tapis') {
      const D = map === 'ecole' ? ['#3f7fae', '#f2d16b', '#2f5d86', '#7cc08a'] : map === 'hantee' ? ['#5a2f6b', '#a88a4a', '#2a2038', '#6e3f80'] : ['#8c2f39', '#d9b26f', '#2f3d5c', '#a83d49'], [c1, c2, c3, c4] = D.map(H);
      m.b(0, 0, 0, w, d, 0.03, (u, v, t, nu, nv) => {
        const pu = Math.min(u, nu - 1 - u), pv = Math.min(v, nv - 1 - v), e = Math.min(pu, pv), s = pu < pv ? v : u, k = h3(u, v, 1) > 0.75 ? 0.92 : (u + v) % 2 ? 1 : 0.97, q = (c) => te(c, k);
        if (pu < 4) return v % 2 ? null : 0xe8dcc0; if (e < 6) return q(c3); if (e < 9) return q(s % 6 < 3 ? c2 : c1); if (e < 21) { const a = Math.abs((s % 16) - 8) + Math.abs(e - 15); return q(a < 2 ? c4 : a < 4 ? c2 : a === 6 ? te(c3, 1.5) : c3); } if (e < 24) return q(c2); if (e < 26) return q(c1);
        const x = u - nu / 2, y = v - nv / 2, o = Math.hypot(x / nu, y / nv) * 2, a = Math.atan2(y, x * (nv / nu)), z = o * (1 + 0.1 * Math.cos(a * 8)); if (z < 0.5) return q(z < 0.09 ? c2 : z < 0.17 ? c1 : z < 0.2 ? c2 : z < 0.34 ? (Math.cos(a * 16) > 0.2 ? c4 : c3) : z < 0.38 ? c2 : z < 0.47 ? c3 : c2);
        const f = Math.abs((pu % 24) - 12) + Math.abs((pv % 24) - 12); return q(f < 2 ? c2 : f === 4 || f === 5 ? te(c4, 1.25) : f === 12 ? te(c4, 0.75) : c4);
      });
    }
    if (g === 'mur') p(0, 0, 0, L, E, 2.4, (u, v, t, nu, nv, nt) => paroi(map, u, nt - 1 - t, nt, nu, -1));
    if (g === 'mur') { p(0, 0, 0, L + 0.06, E + 0.06, 0.14, map === 'entrepot' ? (u, v, t) => ((u + t) % 12 < 6 ? 0xf2c23e : 0x2b2d33) : bois('#6b4a2f', 'x')); p(0, 0, 2.32, L + 0.06, E + 0.06, 0.1, bois('#6b4a2f', 'x')); }
    if (g === 'tableau') {
      const cr = (c, x, y) => { const E1 = ['BONJOUR', '3+4=7', 'A B C D'], q = [[8, 5], [8, 19], [96, 5]]; for (let k = 0; k < 3; k++) if (lettre(E1[k], (x - q[k][0]) >> 1, (y - q[k][1]) >> 1) && x >= q[k][0] && y >= q[k][1]) return k === 1 ? 0xffe27a : 0xf4f7f2; const s = Math.hypot(x - 76, y - 14); if (s < 6 || (s > 8 && s < 12 && Math.floor(Math.atan2(y - 14, x - 76) * 2.55 + 9) % 2 === 0)) return 0xffd45e; if (x > 160 && x < 194 && y > 6 && y < 30) { const a = x - 177, b = y - 18; if ((b >= 0 && b < 10 && Math.abs(a) < 9 && (b === 0 || b === 9 || Math.abs(a) === 8 || (Math.abs(a) < 2 && b > 4))) || (b < 0 && Math.abs(Math.abs(a) + b * -1 - 11) < 1)) return 0x9fd0ea; } if (lettre('8X6=48', (x - 100) >> 1, (y - 20) >> 1) && x >= 100) return 0xffa9c6; return te(c, h3(x >> 2, y >> 1, 3) > 0.8 ? 1.14 : h3(x, y, 9) > 0.93 ? 1.25 : 1); };
      p(0, 0, 0.7, L, E, 1.4, bois('#8a5a30', 'x')); m.b(w / 2 - 0.05, 0, 0.78, 0.12, d - 0.16, 1.24, (u, v, t, nu, nv, nt) => cr(H('#2c5a45'), nv - 1 - v, nt - 1 - t)); m.b(w / 2, 0, 0.72, 0.1, d - 0.3, 0.05, '#a8703f'); for (const [y, c] of [[-1.2, '#ffffff'], [-0.9, '#ffa9c6'], [0.4, '#ffe27a'], [1.7, '#ffffff']]) m.b(w / 2, y, 0.77, 0.04, 0.14, 0.03, c); m.b(w / 2, 2.3, 0.77, 0.08, 0.22, 0.07, (u, v, t) => (t ? 0x3a6ea5 : 0xe8dcc0));
    }
    if (g === 'comptoir') {
      const c = map === 'entrepot' ? '#5d7488' : '#7b4a2d', C = H(c), haut = map === 'restaurant' ? (u, v) => (h3(u >> 1, v >> 1, 5) > 0.82 ? 0x9a8f86 : h3(u, v, 6) > 0.9 ? 0xffffff : 0xe2d8cc) : bois('#c98f55', 'x', 9);
      p(0, 0, 0, L - 0.16, E - 0.16, 0.1, '#33241a'); p(0, 0, 0.1, L - 0.08, E - 0.08, 0.86, (u, v, t, nu, nv, nt) => { const s = u % 26, y = t, b = Math.min(s, 25 - s, y - 2, nt - 3 - y); if (b === 3) return te(C, 0.6); if (b === 4) return te(C, 1.35); if (b > 7 && b < 9) return te(C, 1.15); return veine(te(C, b > 4 ? 1.1 : 1), y, u, v > 1 ? 1 : 0); });
      p(0, 0, 0.95, L, E, 0.08, haut); p(0, 0, 0.92, L, E, 0.03, te(H('#c98f55'), 0.7));
      if (L > 2.8) { p(-L / 2 + 0.6, 0, 1.03, 0.44, 0.36, 0.2, (u, v, t, nu, nv, nt) => (v > nv / 2 && t > 2 ? (u % 2 && t % 2 ? 0xfdfaf0 : 0x8a3040) : t === nt - 1 ? 0xb54a5a : 0xa03c4c)); p(-L / 2 + 0.6, -0.08, 1.23, 0.3, 0.1, 0.15, (u, v, t, nu) => (t > 0 && t < 4 && u > 0 && u < nu - 1 ? 0xa8f0b0 : 0x3a3d45)); m.c(long ? 0 : 0.1, long ? 0.1 : 0, 1.03, 0.07, 0.03, '#6b4326'); m.s(long ? 0 : 0.1, long ? 0.1 : 0, 1.06, 0.06, 0.06, 0.06, '#f0cf7a'); if (long) { m.livre(L / 2 - 0.7, 0, 1.03, 0.34, 0.26, 0.09, '#3a6ea5', 0.2); m.livre(L / 2 - 0.7, 0, 1.12, 0.3, 0.24, 0.07, '#d98a35', -0.2); } for (let k = 0; k < 3; k++) p(0.6 + k * 0.05, -0.1, 1.03, 0.2, 0.26, 0.03, '#fdfaf0'); }
    }
    if (g === 'fourneau') {
      const k = Math.max(1, Math.floor(L / 0.8)), P = L / k; p(0, 0, 0, L, E, 0.92, (u, v, t, nu, nv, nt) => { const s = u % Math.round(P * N), q = Math.round(P * N), y = t; if (v < nv - 1) return te(0x9aa4ad, h3(u, v, t) > 0.9 ? 1.1 : 1); if (s === 0) return 0x59616e; if (y > nt - 6) return (s % 7 === 3 || s % 7 === 4) && y > nt - 5 && y < nt - 1 ? (y === nt - 2 ? 0xffffff : 0x2b2d33) : 0xc5ced6; if (y > 5 && y < nt - 8 && s > 3 && s < q - 3) { if (y > nt - 11) return 0xe8edf2; if (y > 9 && y < nt - 13 && s > 6 && s < q - 6) return y < 13 ? 0xff9a3e : (s + y) % 9 === 0 ? 0x7a6a5a : 0x33241f; return 0x7a858f; } return te(0xa7b1ba, h3(u, v, t) > 0.9 ? 1.1 : 1); });
      p(0, 0, 0.92, L, E, 0.03, '#c5ced6');
      for (let q = 0; q < k; q++) { const x = -L / 2 + (q + 0.5) * P; p(x, 0, 0.95, 0.6, 0.6, 0.03, (u, v, t, nu, nv) => { const e = Math.hypot(u - nu / 2 + 0.5, v - nv / 2 + 0.5); return Math.abs(u - nu / 2 + 0.5) < 1 || Math.abs(v - nv / 2 + 0.5) < 1 ? 0x2b2d33 : e < 5 && e > 2.5 ? (q % 2 ? 0x4aa8ff : 0xff7a3e) : e < 9 && e > 7 ? 0x3d4048 : null; });
        const c = long ? [x, 0] : [0, x]; if (q % 2 === 0) { m.c(c[0], c[1], 0.98, 0.2, 0.22, (u, v, t, a, e, nt) => (t > nt - 3 && e < 0.86 ? (h3(u, v, 1) > 0.75 ? 0x5a9a4a : h3(v, u, 1) > 0.8 ? 0xffd45e : 0xd9612b) : t === nt - 1 ? 0xf2c2a0 : te(0xc4502f, 1 + Math.round(Math.cos(a * 2)) * 0.12))); m.l(c[0] + 0.2, c[1], 1.12, c[0] + 0.28, c[1], 1.12, 0.05, '#2b2d33'); m.l(c[0] - 0.2, c[1], 1.12, c[0] - 0.28, c[1], 1.12, 0.05, '#2b2d33'); } else { m.c(c[0], c[1], 0.98, 0.19, 0.06, (u, v, t, a, e) => (t && e < 0.85 ? (Math.hypot(u - 1, v) < 1.6 ? 0xffb52e : e < 0.65 ? 0xffffff : 0x33363d) : 0x3d4048)); m.l(c[0], c[1] + 0.18, 1.02, c[0] + 0.05, c[1] + 0.42, 1.04, 0.045, '#7a4d2c'); } }
    }
    if (g === 'grandetable') {
      const c = map === 'ecole' ? '#c99a5c' : map === 'hantee' ? '#5f3f40' : '#9a6437', pied = map === 'ecole' ? '#5d6b75' : '#6b4326';
      for (const a of [-1, 1]) for (const e of [-1, 1]) { const x = a * (L / 2 - 0.13), y = e * (E / 2 - 0.13), q = long ? [x, y] : [y, x]; m.c(q[0], q[1], 0, map === 'ecole' ? 0.045 : (t) => 0.045 + 0.03 * Math.abs(Math.sin(t * 8)), 0.62, reflet(pied)); m.b(q[0], q[1], 0, 0.1, 0.1, 0.04, '#2d2f36'); }
      p(0, 0, 0.58, L - 0.16, E - 0.16, 0.1, (u, v, t, nu, nv) => { const s = u % 30; return v > 0 && v < nv - 1 && u > 0 && u < nu - 1 ? te(H(c), 0.5) : s > 9 && s < 21 && t === 1 ? 0xf0cf7a : s === 0 ? te(H(c), 0.55) : veine(te(H(c), 0.8), u, t, 1); });
      p(0, 0, 0.68, L, E, 0.09, (u, v, t, nu, nv, nt) => { const e = Math.min(u, v, nu - 1 - u, nv - 1 - v); return e === 0 ? te(H(c), t === nt - 1 ? 1.25 : 0.78) : e === 3 ? te(H(c), 0.66) : e < 3 ? veine(te(H(c), 1.08), u + v, e, 1) : v % 9 === 8 ? te(H(c), 0.68) : veine(te(H(c), 0.96 + h3(Math.floor(v / 9), 3, 7) * 0.16), u, v, 1); });
      const z = 0.77, at = (a, e) => (long ? [a, e] : [e, a]);
      if (map === 'hantee') { p(0, 0, z, L - 0.3, 0.46, 0.03, (u, v, t, nu, nv) => (v < 1 || v > nv - 2 ? 0xa88a4a : (u + v) % 6 === 0 ? 0x7a4a8a : 0x4a2a5a)); [-1.8, 0, 1.8].forEach((a, q) => { const [x, y] = at(a, 0); if (q === 1) { m.s(x, y, z + 0.16, 0.12, 0.1, 0.13, (e, f, c) => (f > 0.4 && c > -0.1 && c < 0.45 && Math.abs(Math.abs(e) - 0.42) < 0.2 ? 0x1d181c : f > 0.5 && c < -0.4 && Math.floor(e * 6) % 2 ? 0x59524a : 0xe8e0cc)); return; } m.c(x, y, z, 0.1, 0.03, '#a88a4a'); m.c(x, y, z + 0.03, 0.035, 0.3, '#f0e6cc'); m.s(x, y, z + 0.4, 0.035, 0.035, 0.06, '#ffb52e'); }); for (const a of [-2.2, -0.9, 0.9, 2.2]) for (const e of [-0.48, 0.48]) if (Math.abs(a) < L / 2 - 0.3) { const [x, y] = at(a, e); m.c(x, y, z, 0.15, 0.03, (u, v, t, q, f) => (f > 0.84 ? 0x8a8496 : 0xc9c4d0)); m.c(x + 0.24, y, z, 0.05, 0.16, (u, v, t) => (t > 2 ? 0x8a2f4a : 0xa88a4a)); } }
      else if (map === 'restaurant') { p(0, 0, z, L - 0.2, 0.5, 0.03, (u, v, t, nu, nv) => (v < 1 || v > nv - 2 ? 0xf0cf7a : (u >> 2) % 2 === (v >> 2) % 2 ? 0xd8485a : 0xfaf0e6)); for (const a of [-1.4, 0, 1.4]) for (const e of [-0.5, 0.5]) { const [x, y] = at(a, e); m.c(x, y, z, 0.16, 0.03, (u, v, t, q, f) => (f > 0.86 ? 0x4f8fc0 : f > 0.6 && f < 0.68 ? 0xd4dde4 : 0xffffff)); m.b(x - 0.22, y, z, 0.03, 0.18, 0.03, '#b8c1ca'); m.b(x + 0.22, y, z, 0.03, 0.18, 0.03, '#b8c1ca'); m.c(x + 0.24, y - Math.sign(e) * 0.2, z, 0.045, 0.12, reflet('#a8d4e6')); } for (const a of [-0.7, 0.7]) { m.c(a, 0, z + 0.03, 0.07, 0.04, '#e0b04e'); m.c(a, 0, z + 0.06, 0.03, 0.18, '#fff6e0'); m.s(a, 0, z + 0.28, 0.03, 0.03, 0.05, '#ffb52e'); } }
      else if (map === 'ecole' && L < 2.9) for (const a of [-0.65, 0.65]) { const [x, y] = at(a, 0.05); m.b(x, y, z, 0.32, 0.42, 0.03, (u, v, t, nu, nv) => (u === 0 ? 0x8d98a5 : u === 2 ? 0xe88aa0 : v % 3 === 1 && u > 3 && v < nv - 4 ? 0x5a6fa0 : 0xfdfdf6), a * 0.2); m.l(x + 0.22, y - 0.18, z + 0.02, x + 0.24, y + 0.06, z + 0.02, 0.03, (i, j, k, q) => (q > 0.85 ? 0x333333 : q < 0.15 ? 0xe88aa0 : a > 0 ? 0xf2c23e : 0x4f9a6a)); m.b(x - 0.05, y + (a > 0 ? 0.4 : -0.4), z, 0.12, 0.28, 0.08, (u, v, t, nu, nv, nt) => (t === nt - 1 && u === 2 ? 0xe8edf2 : a > 0 ? 0xd8485a : 0x3a8f9a)); }
      else { const k = L > 3 ? [-1.05, 0.3, 1.1] : [-0.6, 0.6]; k.forEach((a, q) => { const [x, y] = at(a, (q % 2 ? -1 : 1) * 0.22); m.livre(x, y, z, 0.32, 0.26, 0.09, DOS[(q * 3 + n) % 12], 0.3 - q * 0.4); if (!q) m.livre(x, y, z + 0.09, 0.28, 0.22, 0.07, DOS[(q + 7) % 12], -0.3); }); const [x, y] = at(-0.35, 0); m.c(x, y, z, 0.1, 0.03, reflet('#d9a441')); m.c(x, y, z, 0.02, 0.26, '#d9a441'); m.b(x, y, z + 0.24, 0.4, 0.18, 0.11, (u, v, t, nu, nv, nt) => (Math.abs(v - (nv - 1) / 2) > nv / 2 - t * 0.7 ? null : u < 1 || u > nu - 2 || !t ? 0xd9a441 : v === 1 ? 0x7ad09a : te(0x2f9a63, 1 + (h3(u, v, t) > 0.8 ? 0.12 : 0)))); const [X, Y] = at(0.72, 0.3); m.b(X, Y, z, 0.24, 0.3, 0.03, (u, v) => (v % 2 && u > 0 && u < 6 ? 0x8a93a0 : 0xfdfaf0), 0.2); m.l(X - 0.2, Y, z + 0.02, X - 0.1, Y + 0.16, z + 0.02, 0.03, '#c23b2e'); }
    }
    if (g === 'etagere') {
      const sup = map === 'supermarche', cui = map === 'restaurant', bois = (c, ax, k) => (sup ? grain(c === '#5a3a24' ? '#c9d2d8' : '#e4e9ec', 0.04) : map === 'hantee' ? boisV(c.replace(/^#(..)(..)(..)$/, (_, a, b, d) => '#' + [parseInt(a, 16) * 0.62, parseInt(b, 16) * 0.62, parseInt(d, 16) * 0.85].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')), ax, k) : boisV(c, ax, k)), w1 = H(sup ? '#c3ccd3' : map === 'hantee' ? '#4a3038' : '#74492c');
      for (const s of [-1, 1]) p(s * (L / 2 - 0.05), 0, 0, 0.1, E, 2.1, (u, v, t, nu, nv, nt) => { const b = Math.min(v, nv - 1 - v, t % 32, 31 - (t % 32)); return b === 3 ? te(w1, 0.62) : b === 4 ? te(w1, 1.25) : veine(w1, t, v, 1); });
      p(0, 0, 0, L - 0.1, 0.06, 2.08, bois('#5a3a24', 'z', 8)); p(0, 0, 0, L, E, 0.1, bois('#5a3720', 'x')); if (!ouvert) { p(0, 0, 2.08, L + 0.06, E + 0.06, 0.05, bois('#8f5f3a', 'x')); p(0, 0, 2.13, L, E, 0.05, bois('#a8734a', 'x', 11)); p(0, 0, 2.03, L, E, 0.05, (u, v, t) => (u % 5 < 2 ? 0x5a3720 : 0x9a6840)); }
      const nb = Math.max(1, Math.round(L / 1.4)); for (let q = 1; q < nb; q++) p(-L / 2 + (q * L) / nb, 0, 0.1, 0.05, E - 0.04, 1.95, bois('#74492c', 'z'));
      [0.1, 0.6, 1.08, 1.56].forEach((z, et) => {
        if (et) p(0, 0, z - 0.06, L - 0.1, E, 0.06, sup ? (u, v, t, nu, nv) => ((v === 0 || v === nv - 1) ? (u % 11 > 1 && u % 11 < 8 ? (u % 11 === 4 && t ? 0xd8344a : 0xffe27a) : 0xf4f7f8) : 0xdfe5e9) : bois('#865636', 'x'));
        for (const s of E > 0.8 ? [-1, 1] : [1]) for (let q = 0; q < nb; q++) {
          let u = -L / 2 + (q * L) / nb + 0.07; const fin = -L / 2 + ((q + 1) * L) / nb - 0.05, ye = (s * E) / 4, pr = E / 2 - 0.09, pos = (a) => (long ? [a, ye] : [ye, a]);
          while (u < fin - 0.05) {
            const q1 = r();
            if (sup) { // paquets, conserves, bouteilles, par petits groupes identiques
              const k = Math.floor(r() * 3), c = [0xd8344a, 0xf2a02e, 0x3a8fd0, 0x4f9a4a, 0x8a4fb0, 0xf2d13e, 0x2fa39a, 0xe86a9a][Math.floor(r() * 8)], nq = 2 + Math.floor(r() * 2), la = [0.17, 0.12, 0.1][k], h = [0.32, 0.17, 0.3][k] - (et === 3 ? 0.02 : 0); if (q1 < 0.06) { u += 0.16; continue; }
              for (let g1 = 0; g1 < nq && u + la < fin; g1++, u += la + 0.015) { const [x, y] = pos(u + la / 2);
                if (!k) p(u + la / 2, ye, z, la, pr, h, (a, v, t, nu, nv, nt) => { const e = Math.abs(t - nt * 0.55); return e < 1.6 ? 0xffffff : t < 2 ? te(c, 0.75) : e < 3.6 && a > 0 && a < nu - 1 ? te(c, 1.35) : c; });
                else m.c(x, y, z, k === 1 ? 0.055 : (t) => (t < 0.62 ? 0.048 : 0.024), h, (a, b, t, g2, e, nt) => (k === 1 ? (t === 0 || t === nt - 1 ? 0xc8d0d6 : t === nt >> 1 ? 0xffffff : c) : t > nt - 2 ? 0xffffff : t > 2 && t < nt * 0.42 ? (t === 4 ? 0xffffff : te(c, 1.2)) : te(c, 0.8))); }
              u += 0.03; continue;
            }
            if (cui && q1 < 0.75 && fin - u > 0.2) { const [x, y] = pos(u + 0.09), c = ['#c8663c', '#e8b04a', '#7aa85a', '#b0384f', '#e8dcc0'][Math.floor(r() * 5)], h = 0.18 + r() * 0.1; if (q1 < 0.2) for (let k = 0; k < 6; k++) m.c(x, y, z + k * 0.035, 0.085, 0.035, k % 2 ? '#ffffff' : '#c8d4dc'); else { m.c(x, y, z, 0.075, h, (a, b, t, g1, e, nt) => (t > 2 && t < nt - 1 && Math.cos(g1 - (long ? 4.71 : 0)) > 0.3 && t < 6 ? 0xfdfaf0 : te(H(c), Math.cos(g1 * 2) > 0.4 ? 1.12 : 1))); m.c(x, y, z + h, q1 < 0.45 ? 0.03 : 0.08, q1 < 0.45 ? 0.1 : 0.04, q1 < 0.45 ? c : '#8a5a34'); } u += 0.2; continue; }
            if (q1 < 0.035 && fin - u > 0.26) { const [x, y] = pos(u + 0.13), k = Math.floor(r() * 3); if (!k) { m.c(x, y, z, (t) => 0.05 + 0.05 * Math.sin(t * 3), 0.22, (a, b, t) => (t === 3 || t === 4 ? 0xffffff : 0x4f8fc0)); } else if (k === 1) { m.c(x, y, z, 0.05, 0.05, '#6b4326'); m.s(x, y, z + 0.15, 0.09, 0.09, 0.09, (a, b, c) => (Math.sin(a * 4) + Math.sin(b * 5 + c * 3) > 0.4 ? 0x66b056 : 0x3b86c4)); } else { m.c(x, y, z, 0.07, 0.12, '#c8663c'); m.s(x, y, z + 0.2, 0.1, 0.1, 0.11, (a, b, c, i, j, t) => (h3(i, j, t) > 0.5 ? 0x3f9152 : 0x6cbc62)); } u += 0.27; continue; }
            if (q1 < 0.1) { u += 0.05 + r() * 0.1; continue; }
            const ep = [0.063, 0.063, 0.094, 0.094, 0.125][Math.floor(r() * 5)], h = 0.24 + r() * 0.16, C = H(DOS[Math.floor(r() * 12)]), st = Math.floor(r() * 4), rec = r() < 0.3 ? 0.03 : 0; if (u + ep > fin) break;
            p(u + ep / 2, ye - (s * rec) / 2, z, ep, pr - rec, h, (a, v, t, nu, nv, nt) => { const f = s > 0 ? v === nv - 1 : v === 0; if (t === nt - 1 && !f && a > 0 && a < nu - 1) return a % 2 ? 0xf6ecd2 : 0xe0d2ae; if (f) { if (st < 3 && (t === 1 || t === nt - 2)) return 0xf0cf7a; if (st === 1 && t > nt * 0.45 && t < nt * 0.75) return 0xf6ecd2; if (st === 2 && t > 3 && t < nt - 3 && a === nu >> 1) return te(C, 1.6); if (st === 3 && t === 3) return te(C, 0.55); } return te(C, nu > 2 && (a === 0 || a === nu - 1) ? 0.8 : 1); });
            u += ep;
          }
        }
      });
    }
    if (g === 'frigo') { // vitrines réfrigérées, portes entrouvertes sur les produits
      const k = Math.max(1, Math.round(L / 1.1)), P = L / k; p(0, 0, 0, L, E, 2.05, (u, v, t, nu, nv, nt) => { const s = u % Math.round(P * N), q = Math.round(P * N); if (v < nv - 7) return 0xd4dbe0; if (t < 7) return t === 5 ? 0x3a8fd0 : 0xb8c2c9; if (t > nt - 9) return lettre('FRAIS', (u % 70) - 26, nt - 3 - t) ? 0xffffff : te(0x2f7fc0, t === nt - 1 ? 1.25 : 1); if (s < 2 || s > q - 2) return 0xf2f5f7; return v === nv - 1 && s === q - 4 && t > 28 && t < 44 ? 0x8d98a5 : -1; });
      p(0, -E / 2 + 0.33, 0.22, L - 0.1, 0.06, 1.5, (u, v, t) => (t % 12 === 11 ? 0x9fd8f0 : 0xeaf6fb)); for (let e = 0; e < 4; e++) { const z = 0.24 + e * 0.38; p(0, 0.05, z - 0.03, L - 0.1, E - 0.24, 0.03, '#f4f7f8'); for (let u = -L / 2 + 0.1; u < L / 2 - 0.2;) { const la = 0.11 + r() * 0.1, h = 0.14 + r() * 0.13, c = [0xffffff, 0x7ac0e8, 0xf0a0b8, 0xf2d13e, 0x5fae5a, 0xd8485a, 0xe8dcc0][Math.floor(r() * 7)]; if (Math.abs(((u + L / 2 + la / 2) % P) - P) > 0.12) p(u + la / 2, 0.1, z, la, 0.3, h, (a, v, t, nu, nv, nt) => (t === nt - 1 ? 0xf4f7f8 : t === nt >> 1 ? te(c, 0.7) : c)); u += la + 0.02; } }
    }
    if (g === 'caissier') { // caisse : tapis roulant, écran, bonbons
      const C = 0xd8344a; p(0, 0, 0, L - 0.1, E - 0.1, 0.72, (u, v, t, nu, nv, nt) => (t < 3 ? 0x3d4048 : t > nt - 5 && t < nt - 2 ? C : te(0xe4e9ec, h3(u, v, t) > 0.9 ? 0.95 : 1))); p(0, 0, 0.72, L, E, 0.06, '#8d98a5'); p(-L * 0.18, 0, 0.78, L * 0.56, E - 0.3, 0.03, (u) => (u % 6 === 0 ? 0x4a4d56 : 0x2b2d33));
      for (const [a, c, h] of [[-1.3, 0xf2a02e, 0.24], [-1, 0x4f9a4a, 0.14], [-0.7, 0xf4f7f8, 0.2], [-0.2, 0x8a4fb0, 0.18]]) if (Math.abs(a) < L / 2 - 0.2) p(a, (h - 0.18) * 1.5, 0.81, 0.16, 0.14, h, (u, v, t) => (t === 2 ? 0xffffff : c)); p(-0.45, 0, 0.81, 0.04, E - 0.32, 0.05, '#3a8fd0');
      p(L * 0.24, -0.1, 0.78, 0.36, 0.4, 0.2, (u, v, t) => (t > 3 ? (u % 2 && v % 2 ? 0xfdfaf0 : 0x59616e) : 0x3d4048)); p(L * 0.24, -0.26, 0.98, 0.34, 0.08, 0.26, (u, v, t, nu, nv, nt) => (v === nv - 1 && t > 0 && t < nt - 1 && u > 0 && u < nu - 1 ? (t % 2 ? 0xa8f0b0 : 0x2f7a45) : 0x2b2d33)); const q = long ? [L * 0.44, 0] : [0, L * 0.44]; m.c(q[0], q[1], 0.78, 0.025, 0.56, '#8d98a5'); m.b(q[0], q[1], 1.32, 0.24, 0.24, 0.2, (u, v, t, nu, nv, nt) => (t === 0 || t === nt - 1 ? 0xffffff : u % 4 === 1 && t > 1 ? 0xffffff : 0x3aa050));
    }
    if (g === 'etal') { // étal de fruits et légumes, sous un liseré rayé
      p(0, 0, 0, L - 0.2, E - 0.2, 0.5, bois('#a87a46', 'z', 6)); for (const a of [-1, 1]) for (const e of [-1, 1]) p(a * (L / 2 - 0.08), e * (E / 2 - 0.08), 0, 0.12, 0.12, 0.62, bois('#7a5230', 'z')); p(0, 0, 0.5, L, E, 0.1, (u, v, t, nu, nv) => (v === 0 || v === nv - 1 ? (Math.floor(u / 5) % 2 ? 0x3f9152 : 0xfdfaf0) : 0x8a6238));
      const F = [[0xd8344a, 0.085], [0xf0a030, 0.085], [0x7ab648, 0.08], [0xf2d13e, 0.07], [0x8a4fb0, 0.055], [0xe8703a, 0.075]], k = Math.max(2, Math.round(L / 0.8)); for (let q = 0; q < k; q++) for (const e of [-1, 1]) { const [c, R] = F[(q * 2 + (e > 0 ? 1 : 0) + n * 3) % 6], x0 = -L / 2 + ((q + 0.5) * L) / k; p(x0, e * E * 0.23, 0.6, L / k - 0.05, E * 0.44, 0.05, '#c99a62'); for (let a = -L / k / 2 + 0.12; a < L / k / 2 - 0.06; a += R * 1.8) for (let b = -E * 0.18; b < E * 0.19; b += R * 1.8) { const o = long ? [x0 + a, e * E * 0.23 + b] : [e * E * 0.23 + b, x0 + a]; m.s(o[0], o[1], 0.67 + (0.16 - Math.hypot(a, b) * 0.35) + r() * 0.03, R, R, R, (u, v, t) => (t > 0.7 && Math.abs(u) + Math.abs(v) < 0.5 ? 0x4f7a34 : u + t > 0.6 ? te(c, 1.25) : te(c, t < -0.2 ? 0.8 : 1))); } p(x0, e * (E / 2 - 0.02), 0.66, 0.26, 0.03, 0.15, (u, v, t, nu, nv, nt) => (t > 1 && t < 3 && u % 2 ? 0xd8344a : 0xfff3a8)); }
    }
    if (g === 'vitrine') { // socle, montants dorés, pièce exposée
      const pose = [0, 0]; p(0, 0, 0, L, E, 0.1, '#4a2e22'); p(0, 0, 0.1, L - 0.08, E - 0.08, 0.62, (u, v, t, nu, nv, nt) => { const b = Math.min(u, nu - 1 - u, 99), q = Math.min(b, t - 1, nt - 2 - t); return (v === nv - 1 || v === 0) && q === 4 ? 0xd9a441 : veine(0x6b3f2c, t, u + v, 1); }); p(0, 0, 0.72, L, E, 0.05, '#8a2f3c'); for (const a of [-1, 1]) for (const e of [-1, 1]) p(a * (L / 2 - 0.03), e * (E / 2 - 0.03), 0.72, 0.05, 0.05, 0.94, '#d9a441');
      p(0, 0, 1.62, L, E, 0.05, (u, v, t, nu, nv) => (Math.min(u, v, nu - 1 - u, nv - 1 - v) < 2 ? 0xd9a441 : null)); p(0, E / 2 - 0.06, 0.6, 0.3, 0.12, 0.06, '#f0cf7a'); const z = 0.77, w0 = pose[0];
      if (n % 2) { m.c(w0, 0, z, 0.16, 0.05, '#3d2a22'); m.s(w0, 0, z + 0.3, 0.17, 0.15, 0.22, (a, b, c, i, j, k) => (b > 0.35 && c > -0.2 && c < 0.35 && Math.abs(Math.abs(a) - 0.4) < 0.2 ? 0x24262b : Math.hypot(a, b) > 0.7 ? (k % 3 ? 0xe0b04e : 0x2f5da0) : 0xf0c860)); m.b(w0, 0.12, z + 0.05, 0.08, 0.08, 0.14, '#2f5da0'); } // masque d'or
      else { m.c(w0, 0, z, 0.2, 0.04, '#e9e7e1'); m.s(w0, 0, z + 0.24, 0.13, 0.13, 0.2, (a, b, c, i, j, k) => ((i + j + k) % 4 === 0 ? 0xbff4ff : te(0x4fc0e0, a + c > 0.3 ? 1.3 : b > 0.3 ? 0.8 : 1))); for (const s of [-1, 1]) { m.livre(w0 + s * 0.42, 0.05, z, 0.24, 0.3, 0.06, s > 0 ? '#8a5a34' : '#4a6a5a', s * 0.2); } }
    }
    if (g === 'dino') { // squelette sur son socle
      const os = (i, j, k) => te(0xe8dcc0, h3(i, j, k) > 0.85 ? 0.86 : (i + k) % 5 === 0 ? 0.93 : 1), pt = (k) => { const q = k / 30, x = -L / 2 + 0.3 + q * (L - 1.1); return [x, Math.sin(q * 5) * 0.12, q < 0.45 ? 0.75 + 0.75 * Math.sin((q / 0.45) * 1.57) : q < 0.7 ? 1.5 - 0.05 * Math.sin((q - 0.45) * 12) : 1.48 + (q - 0.7) * 2.5]; };
      p(0, 0, 0, L, E, 0.18, (u, v, t, nu, nv) => ((v === 0 || v === nv - 1) && t === 3 ? 0xd9a441 : 0x59463c)); p(0, 0, 0.18, L - 0.16, E - 0.16, 0.05, (u, v) => (h3(u, v, 3) > 0.8 ? 0xb89a68 : 0xcdb283)); p(0, E / 2 - 0.02, 0.05, 0.7, 0.05, 0.1, '#f0cf7a');
      for (let k = 0; k < 30; k++) { const a = pt(k), b = pt(k + 1); m.l(...a, ...b, 0.05 + 0.09 * Math.min(1, k / 12), os); if (k > 2) m.l(a[0], a[1], a[2], a[0] - 0.05, a[1], a[2] + 0.1 + 0.08 * Math.min(1, k / 12), 0.04, os); }
      for (let k = 12; k < 21; k++) { const [x, y, z] = pt(k), R = 0.42 - Math.abs(k - 16) * 0.04; for (const s of [-1, 1]) for (let q = 0; q < 6; q++) { const f = (o) => [x + 0.04 * o, y + s * R * Math.sin(o * 0.48), z - R * 1.5 * (1 - Math.cos(o * 0.48))]; m.l(...f(q), ...f(q + 1), 0.045, os); } }
      for (const [k, dx] of [[12, 0.12], [20, -0.1]]) for (const s of [-1, 1]) { const [x, y, z] = pt(k), h = k === 12 ? 1 : 0.86; m.l(x, y, z, x + dx, y + s * 0.4, 0.23 + 0.55 * h, 0.13, os); m.l(x + dx, y + s * 0.4, 0.23 + 0.55 * h, x - dx, y + s * 0.44, 0.27, 0.1, os); for (const e of [-1, 0, 1]) m.l(x - dx, y + s * 0.44, 0.27, x - dx + 0.22, y + s * 0.44 + e * 0.1, 0.25, 0.05, os); }
      const [X, Y, Z] = pt(30); m.s(X + 0.1, Y, Z + 0.04, 0.24, 0.17, 0.17, (a, b, c, i, j, k) => (Math.abs(b) > 0.6 && Math.abs(a + 0.1) < 0.25 && c > -0.1 && c < 0.45 ? 0x33261f : os(i, j, k))); m.b(X + 0.4, Y, Z - 0.03, 0.42, 0.24, 0.13, (u, v, t, nu) => (t === 0 && u % 3 === 0 ? 0xffffff : os(u, v, t))); m.b(X + 0.34, Y, Z - 0.16, 0.44, 0.2, 0.06, (u, v, t, nu, nv, nt) => (t === nt - 1 && u % 3 === 1 ? 0xffffff : os(u, v, t)));
      for (const k of [6, 24]) { const [x, y, z] = pt(k); m.l(x, y, 0.2, x, y, z, 0.035, '#59616e'); }
    }
    if (g === 'banc') { p(0, 0, 0.4, L, E, 0.12, (u, v, t, nu, nv) => (u % 14 === 7 && v % 8 === 4 ? 0x6e1f2c : te(0xa8364a, h3(u, v, t) > 0.85 ? 0.92 : v < 1 || v === nv - 1 ? 0.8 : 1))); p(0, 0, 0.34, L, E, 0.06, bois('#6b4326', 'x')); for (const a of [-1, 1]) p(a * (L / 2 - 0.2), 0, 0, 0.12, E - 0.1, 0.34, reflet('#d9a441')); }
    if (g === 'cercueil') { // posé sur deux tréteaux, couvercle entrouvert
      const fo = (a) => (a < -0.2 ? 0.34 + (a + 0.5) * 0.5 : 0.49 - (a + 0.2) * 0.3); for (const a of [-0.28, 0.28]) p(a * L, 0, 0, 0.14, E * 0.7, 0.3, bois('#3a2a26', 'z'));
      p(0, 0, 0.3, L, E, 0.42, (u, v, t, nu, nv, nt) => { const a = u / nu - 0.5, b = Math.abs(v / nv - 0.5), R = fo(a); if (b > R) return null; if (t === nt - 2) return 0xa88a4a; return veine(0x5a3530, u, t + v, 1); });
      p(0, E * 0.06, 0.72, L, E, 0.12, (u, v, t, nu, nv, nt) => { const a = u / nu - 0.5, b = Math.abs(v / nv - 0.5), R = fo(a) - (t === nt - 1 ? 0.05 : 0); if (b > R) return null; const x = Math.abs(v - nv / 2 + 0.5); return (x < 1.6 && Math.abs(a + 0.06) < 0.26) || (x < 6 && Math.abs(a + 0.18) < 0.03) ? 0xd9b25a : b > R - 0.05 ? 0x7a4a40 : veine(0x6b4038, u, v, 2); });
      for (const a of [-0.25, 0.2]) for (const e of [-1, 1]) p(a * L, e * E * 0.45, 0.48, 0.18, 0.05, 0.05, '#d9b25a');
    }
    if (g === 'cheminee') { // foyer allumé, manteau de pierre, portrait
      p(0, -0.1, 0, L, E - 0.2, 2.4, (u, v, t, nu, nv, nt) => { const y = t, k = Math.floor(y / 7), x = (u + (k % 2) * 6) % 12; return y % 7 === 6 || x === 11 ? 0x3a363f : te(0x6e6a78, 0.86 + h3(Math.floor((u + (k % 2) * 6) / 12), k, 3) * 0.3); }); p(0, 0, 0, L * 0.56, E, 0.95, (u, v, t, nu, nv, nt) => { const x = Math.abs(u - (nu - 1) / 2) / nu; return v > 4 && Math.hypot(x * 2, t / nt) < 0.86 ? -1 : v <= 4 ? 0x1d181c : null; });
      p(0, 0.02, 0.05, L * 0.42, 0.3, 0.1, (u, v, t, nu) => (u % 5 === 0 ? 0xff7a2e : veine(0x4a2f22, u, v, 1))); for (let k = 0; k < 7; k++) { const a = (k - 3) * L * 0.055, h = 0.2 + r() * 0.3, o = long ? [a, 0.05] : [0.05, a]; m.s(o[0], o[1], 0.14 + h / 2, 0.07, 0.07, h / 2 + 0.04, (x, y, c) => (c > 0.4 ? 0xf0602a : c > -0.2 ? 0xffa83a : 0xffe88a)); }
      p(0, 0.04, 1.06, L + 0.06, E, 0.1, '#4a4452'); p(0, 0.02, 1.16, L, E - 0.1, 0.05, '#8a8496'); for (const a of [-0.38, 0.38]) { const o = long ? [a * L, 0.24] : [0.24, a * L]; m.c(o[0], o[1], 1.2, 0.04, 0.22, '#f0e6cc'); m.s(o[0], o[1], 1.48, 0.035, 0.035, 0.06, '#ffb52e'); }
      p(0, E / 2 - 0.2, 1.34, 0.9, 0.08, 0.9, (u, v, t, nu, nv, nt) => { const e = Math.min(u, nu - 1 - u, t, nt - 1 - t), x = u - nu / 2 + 0.5, y = t - nt * 0.55; if (e < 3) return e === 1 ? 0xd9b25a : 0x8a6a34; return Math.hypot(x, y) < 4.6 ? (Math.abs(Math.abs(x) - 2) < 1 && y > 0 && y < 2 ? 0xd8344a : y < -1.6 && y > -3 && Math.abs(x) < 2 ? 0x5a2028 : 0xd4d8c0) : y < -3.6 && Math.abs(x) < 8 ? 0x33262f : 0x3f4a42; });
    }
    if (g === 'rack') {
      for (const a of [-L / 2 + 0.06, 0, L / 2 - 0.06]) { for (const e of [-1, 1]) { p(a, e * (E / 2 - 0.06), 0, 0.11, 0.1, 2.15, (u, v, t, nu) => (t % 5 === 2 && u === nu >> 1 ? 0x4a2410 : t < 12 ? ((u + t) % 6 < 3 ? 0xf2c23e : 0x2b2d33) : te(0xdb6a30, u === 0 ? 0.8 : h3(u, v, t) > 0.93 ? 0.75 : 1))); p(a, e * (E / 2 - 0.06), 0, 0.18, 0.12, 0.03, '#59616e'); } for (const z of [0.3, 1.1]) { const q = E / 2 - 0.08; if (long) m.l(a, -q, z, a, q, z + 0.4, 0.035, '#b8c1ca'); else m.l(-q, a, z, q, a, z + 0.4, 0.035, '#b8c1ca'); } }
      for (const z of [0.12, 0.85, 1.58]) {
        for (const e of [-1, 1]) p(0, e * (E / 2 - 0.03), z, L, 0.07, 0.1, (u, v, t, nu, nv, nt) => { const s = u % 64; return s > 20 && s < 34 && t > 0 && t < nt - 1 ? (s > 22 && s < 32 && h3(u, 1, z * 50) > 0.5 ? 0x24262b : 0xfdfaf0) : te(0x4f6fa0, t === nt - 1 ? 1.25 : t === 0 ? 0.75 : 1); }); p(0, 0, z + 0.05, L - 0.1, E - 0.12, 0.03, (u, v) => (u % 5 === 0 || v % 5 === 0 ? 0xa8b2bc : null));
        for (let u = -L / 2 + 0.2; u < L / 2 - 0.7;) {
          const k = 0.5 + r() * 0.36, q = r(), h = 0.34 + r() * 0.2, x = u + k / 2; u += k; if (Math.abs(x) < k / 2 + 0.05 || q < 0.16) continue; const y = (r() - 0.5) * 0.1, zz = z + 0.09;
          if (q < 0.62) { p(x, y, zz, k - 0.08, E * 0.72, h, scotch(['#cda26a', '#b98a52', '#dcb988'][Math.floor(r() * 3)], ['A7', 'B12', 'D4', 'C3'][Math.floor(r() * 4)])); if (h < 0.42 && r() < 0.6) p(x - 0.05, y, zz + h, k * 0.5, E * 0.4, 0.16, scotch('#c4965c')); }
          else if (q < 0.76) { const c = [0x3f86b8, 0xd8485a, 0x4f9a6a][Math.floor(r() * 3)]; p(x, y, zz, k - 0.1, E * 0.7, 0.32, (a, v, t, nu, nv, nt) => (t > nt - 3 ? te(c, 1.2) : a % 5 === 0 || t === 4 ? te(c, 0.75) : v === 0 || v === nv - 1 ? (t === 6 && Math.abs(a - nu / 2) < 3 ? 0x24262b : c) : c)); }
          else if (q < 0.88) for (const s of [-0.13, 0.13]) for (const e of [-0.2, 0.2]) { const o = long ? [x + s, e] : [e, x + s]; m.c(o[0], o[1], zz, 0.11, 0.3, (a, b, t, g1, e1, nt) => (t === nt - 1 ? (e1 > 0.8 ? 0xe8edf2 : 0xa8b2bc) : t > 2 && t < 7 ? 0xfdfaf0 : te(s > 0 ? 0xd9612b : 0x3a8f9a, Math.cos(g1 * 2) > 0.4 ? 1.15 : 1))); }
          else { p(x, 0, zz, k - 0.06, E * 0.78, 0.08, (a, v, t) => (t === 1 && a % 8 > 2 ? null : veine(0xb98a55, v, a, t))); p(x, 0, zz + 0.08, k - 0.1, E * 0.7, 0.34, (a, v, t, nu, nv, nt) => (t % 5 === 4 ? 0xb8a888 : (a + (Math.floor(t / 5) % 2) * 5) % 10 === 0 ? 0xc8bca0 : te(0xe8dfc8, h3(a, v, t) > 0.85 ? 0.93 : 1))); }
        }
      }
    }
    return m;
  }

  /* ---------- Murs peints et sols ---------- */
  const PAROI = { bibliotheque: ['#4f6b5c', '#7b4e30'], restaurant: ['#d9a27c', '#8a3f34'], ecole: ['#f0e2a8', '#6fa3a8'], entrepot: ['#8c9aa3', '#6b7882'], supermarche: ['#eef2f4', '#3f9152'], musee: ['#8f2f3c', '#e6dfd0'], hantee: ['#54466a', '#33262f'] };
  /** Pixel du mur : x le long, y depuis le haut (h cases). « deco » : fenêtres et affiches (-1 : aucune). */
  function paroi(map, x, y, h, L, deco) {
    const [a, b] = PAROI[map].map(H), bas = h - 34, s = Math.floor(x / 128), u = x - s * 128;
    if (y < 3) return y === 2 ? te(0x6b4a2f, 0.7) : veine(0x8a6340, x, y, 1); if (y > h - 6) return y === h - 6 ? 0xa87a50 : veine(0x5f4029, x, y, 1);
    if (deco >= 0 && x < L - (L % 128 || 0)) {
      if (map === 'supermarche') { const g = (s + deco) % 3, X = u - 14, Y = y - 16, w = [100, 84, 100][g]; if (X >= 0 && X < w && Y >= 0 && Y < 30) { const e = Math.min(X, w - 1 - X, Y, 29 - Y), T1 = ['PROMO', 'BIO', '-50'][g]; if (e < 2) return 0xffffff; if (lettre(T1, (X - 8) >> 2, (Y - 5) >> 2) && X >= 8 && Y >= 5) return g === 1 ? 0xffffff : 0xfff06a; return e === 2 ? 0xffe27a : [0xd8344a, 0x3f9152, 0xe07a1e][g]; } }
      if (map === 'musee') { // tableaux aux cadres dorés
        const g = (s * 2 + deco) % 4, X = u - 64, Y = y - 32, rx = [34, 22, 40, 26][g], ry = [18, 22, 16, 20][g]; if (Math.abs(X) < rx && Math.abs(Y) < ry) { const e = Math.min(rx - Math.abs(X), ry - Math.abs(Y)); if (e < 5) return e < 2 ? 0x8a5a1e : (x + y) % 5 === 0 ? 0xfff0b0 : 0xe0b04e; const n = Math.sin(X * 0.22 + s) * 3;
          if (g === 0) return Math.hypot(X - 12, Y + 6) < 4 ? 0xfff0b0 : Y > 5 + n * 0.5 ? (y % 3 ? 0x3a6ea5 : 0x7ab0d8) : te(0xf2a878, 1 + Y * 0.012); if (g === 1) return Math.hypot(X, Y + 5) < 7 ? (Math.abs(Math.abs(X) - 2.5) < 1 && Y > -7 && Y < -5 ? 0x24303a : 0xf2cfae) : Math.hypot(X, Y + 7) < 9 ? 0x4a2c18 : Y > 2 && Math.abs(X) < 12 ? 0x2f5d86 : 0x5a6b4a; if (g === 2) return [0xd8344a, 0xf2d13e, 0x3a6ea5, 0xfaf6ea, 0x24262b][Math.floor(h3(Math.floor((X + 40) / 11), Math.floor((Y + 20) / 8), s) * 5)]; return Math.abs(Math.hypot(X, Y) % 7 - 3) < 1.6 ? 0x2f7f86 : 0xf0b04e; }
        if (Math.abs(X) < 7 && Math.abs(Y - ry - 5) < 2.5) return 0xf0cf7a;
      }
      const g = (s + deco) % 3, X = u - 64, Y = y - (map === 'entrepot' ? 22 : 36), rx = map === 'entrepot' ? 34 : 22, ry = map === 'entrepot' ? 11 : 24;
      if (g !== 1 && map !== 'supermarche' && map !== 'musee' && Math.abs(X) < rx && Math.abs(Y) < ry && (map !== 'bibliotheque' || Y > -ry + 10 || Math.hypot(X, (Y + ry - 14) * 1.5) < rx)) { // fenêtre
        const e = Math.min(rx - Math.abs(X), ry - Math.abs(Y)); if (e < 3) return e < 2 ? 0xf2ead8 : 0xb8a888; if (Math.abs(X) < 1 || Math.abs(Y) < 1) return 0xf2ead8;
        if (map === 'hantee') { if (Math.hypot(X - 8, Y + 9) < 5) return 0xfff3c0; const vb = Math.abs(X + 8), by = Y + 4; if (vb < 6 && Math.abs(by + (vb < 3 ? vb : 6 - vb)) < 1.3) return 0x15101c; return Math.abs(X * 0.7 + Y - 9) < 0.7 && Y > 0 ? 0x9a90b0 : h3(x, y, 4) > 0.985 ? 0xffffff : te(0x2a2f5a, 1.2 - Y * 0.012); }
        if (map === 'restaurant' && Math.abs(X) > rx - 5 - Math.max(0, Y + 14) * -0.3) return x % 4 < 2 ? 0xc23b4a : 0xe0596a; const n = Math.sin(X * 0.2 + s) * 3 + Y; if (n > ry * 0.45) return h3(x, y, 2) > 0.7 ? 0x5a9a56 : 0x74b566; return Math.abs(X + Y - 6) < 2 || Math.abs(X + Y - 11) < 1 ? 0xe6f6ff : Math.hypot((X - 9) / 2, Y + 9) < 3 ? 0xffffff : te(0x93cdec, 1 + Y * -0.004);
      }
      if (g === 1 && map !== 'supermarche' && map !== 'musee' && Math.abs(X) < 20 && Math.abs(Y) < 14) { // cadre ou affiche
        const e = Math.min(20 - Math.abs(X), 14 - Math.abs(Y)), p = X + 20, q = Y + 14; if (e < 3) return map === 'entrepot' ? 0x2b2d33 : e === 2 ? 0x8a5a1e : 0xe0b04e;
        if (map === 'entrepot') return lettre('DANGER', p - 9, q - 5) || lettre('ZONE B', p - 9, q - 17) ? 0x24262b : 0xf2c23e; if (map === 'ecole') return lettre(['A B C', '1 2 3', 'E F G'][s % 3], (p - 6) >> 1, (q - 9) >> 1) && p >= 6 && q >= 9 ? [0xd8485a, 0x3a6ea5, 0x4f9a6a][(p >> 3) % 3] : 0xfffdf4;
        if (map === 'hantee') { const a = p - 20, c1 = q - 13; return Math.hypot(a, c1) < 6 ? (Math.abs(Math.abs(a) - 2.4) < 1 && c1 > -2 && c1 < 1 ? 0xffe27a : 0xb8c4a8) : Math.hypot(a, c1 - 12) < 9 ? 0x2a1f33 : 0x4a5648; }
        if (map === 'restaurant') return lettre('MENU', p - 12, q - 4) ? 0xffe27a : q > 10 && q % 4 === 0 && p > 6 && p < 24 + ((q * 7) % 8) ? 0xf4f7f2 : 0x2f3a36; const n = Math.sin(p * 0.35 + s * 2) * 3 + Math.sin(p * 0.13) * 4; return q > 19 + n * 0.4 ? 0x3f7a4a : q > 14 + n ? 0x7a8aa8 : Math.hypot(p - 29, q - 7) < 3 ? 0xfff0b0 : q > 9 ? 0xf2b88a : 0xe89a7a;
      }
    }
    if (y === bas || y === bas + 3) return te(b, 0.6); if (y > bas && y < bas + 3) return te(b, 1.3);
    if (map === 'entrepot') { const q = x % 8, c = y > bas + 3 ? b : a; if (y > bas + 3 && y < bas + 10) return (x + y) % 14 < 7 ? 0xf2c23e : 0x2b2d33; return te(c, (q === 0 ? 0.76 : q === 1 ? 1.16 : q > 5 ? 0.92 : 1) * (h3(x, y >> 2, 4) > 0.97 ? 0.75 : 1) * (y % 40 === 39 ? 0.75 : 1)); }
    if (map === 'supermarche') { if (y > bas + 3) return te(b, y % 9 === 0 ? 0.85 : h3(x, y, 4) > 0.93 ? 0.94 : 1); if (y > bas - 5) return 0xffffff; return te(a, x % 32 === 0 ? 0.9 : h3(x, y, 2) > 0.94 ? 0.97 : 1); }
    if (map === 'musee' && y > bas + 3) { const q = x % 48; return q === 0 || y === bas + 4 ? te(b, 0.72) : te(b, h3(x >> 3, (y + x) >> 3, 5) > 0.8 ? 0.9 : h3(x, y, 1) > 0.94 ? 1.06 : 1); }
    if (y > bas) { if (map === 'ecole') return x % 12 === 0 || (y - bas) % 10 === 3 ? 0xdfeeea : te(b, 0.94 + h3(Math.floor(x / 12), Math.floor((y - bas - 3) / 10), 1) * 0.16); const q = x % 32, e = Math.min(q, 31 - q, y - bas - 4, h - 7 - y); return e === 4 ? te(b, 0.6) : e === 5 ? te(b, 1.35) : veine(te(b, e > 5 ? 1.08 : 1), y, x, 2); }
    if (map === 'restaurant') { const l = Math.floor(y / 6), q = (x + (l % 2) * 7) % 14; return y % 6 === 5 || q === 13 ? 0xe8cdb0 : te(0xc27a5c, 0.86 + h3(Math.floor((x + (l % 2) * 7) / 14), l, 3) * 0.28); }
    if (map === 'bibliotheque') { const p = Math.abs((x % 16) - 8), q = Math.abs((y % 20) - 10), e = p + q * 0.8; return e < 2 ? 0xd9b26f : e > 3 && e < 4.6 ? te(a, 1.35) : p === 8 ? te(a, 0.86) : te(a, h3(x, y, 8) > 0.9 ? 1.08 : 1); }
    if (map === 'hantee') { const p = Math.abs((x % 20) - 10), q = Math.abs((y % 24) - 12), e = p * 1.1 + q * 0.7, tr = h3(x >> 5, y >> 4, 6) > 0.9 && h3(x >> 1, y >> 1, 2) > 0.35; return tr ? 0x3a3246 : e < 2 ? 0x8a78a8 : e > 5 && e < 6.4 ? te(a, 1.28) : p === 10 ? te(a, 0.8) : te(a, h3(x, y, 8) > 0.9 ? 0.86 : 1); }
    if (map === 'musee') return te(a, x % 24 === 0 ? 0.86 : h3(x, y, 8) > 0.9 ? 1.07 : 1);
    return te(a, x % 16 < 8 ? 1 : 0.95) - 0;
  }
  function pixels(w, h, f) { const px = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[x + y * w] = (f(x, y) | OPAQUE) >>> 0; return { w, h, px }; }
  /** Sol : parquet, carreaux ou béton. */
  function sol(m, map) {
    const [a, b] = m.sol.map(H);
    return pixels(Math.round(m.W * N), Math.round(m.H * N), (x, y) => {
      if (map === 'entrepot') { const q = x % 128, p = y % 128; if (q === 0 || p === 0) return te(a, 0.72); const e = Math.abs(y - (m.H / 2) * N - 2); if (Math.abs(x - m.s[0] * N) > 40 && e > 14 && e < 18 && x % 40 < 30) return te(0xe8bd45, h3(x >> 1, y >> 1, 4) > 0.8 ? 0.8 : 1); const n = h3(x >> 4, y >> 4, 7); return te(h3(x >> 7, y >> 7, 1) > 0.5 ? a : b, (n > 0.85 ? 0.95 : 1) * (h3(x, y, 2) > 0.92 ? 0.88 : h3(x, y, 3) > 0.92 ? 1.09 : 1)); }
      if (map === 'musee') { const i = Math.floor(x / 48), j = Math.floor(y / 48), u = x % 48, v = y % 48, e = Math.min(u, v, 47 - u, 47 - v), c = (i + j) % 2 ? b : a; if (e === 0) return te(a, 0.7); if (e < 6 && Math.abs(Math.min(u, 47 - u) + Math.min(v, 47 - v) - 5) < 1) return 0x8f2f3c; const n = Math.sin(u * 0.16 + v * 0.1 + h3(i, j, 1) * 9 + Math.sin(v * 0.21) * 1.4); return te(c, (Math.abs(n) < 0.05 ? 0.84 : Math.abs(n) < 0.12 ? 0.93 : 1) * (h3(x, y, 5) > 0.95 ? 1.05 : 1)); }
      if (m.carreaux) { const i = x >> 5, j = y >> 5, u = x & 31, v = y & 31, e = Math.min(u, v, 31 - u, 31 - v), c = (i + j) % 2 ? b : a; if (e === 0) return te(a, 0.68); if (e === 1) return te(c, u < 2 || v < 2 ? 1.12 : 0.9); if (map === 'restaurant') { const d = Math.abs(u - 15.5) + Math.abs(v - 15.5); if ((i + j) % 2 && d > 6 && d < 9) return te(c, 0.8); if ((i + j) % 2 && d < 3) return 0xb5533f; } return te(c, (0.97 + h3(i, j, 3) * 0.06) * (h3(x, y, 5) > 0.93 ? 0.9 : h3(x >> 1, y >> 2, 6) > 0.95 ? 1.08 : 1)); }
      const r = x >> 3, k = (y + Math.floor(h3(r, 1, 1) * 96)) % 96, u = x & 7, l = Math.floor((y + Math.floor(h3(r, 1, 1) * 96)) / 96), c = te(h3(r, l, 2) > 0.5 ? a : b, 0.9 + h3(r, l, 4) * 0.2); if (u === 7 || k === 0) return te(c, 0.66); if (map === 'hantee' && h3(r >> 1, l, 5) > 0.93 && Math.hypot((x & 15) - 8, (k - 40) * 0.5) < 5 + Math.sin(k) * 1.5) return 0x1d1618; if ((k === 3 || k === 93) && (u === 1 || u === 5)) return te(c, 0.55); const no = h3(r, l, 9); if (no > 0.75 && Math.hypot(u - 3, (k - 48) * 0.6) < 2) return te(c, 0.7); return veine(c, y, x, 3);
    });
  }

  /* ---------- Chercheurs : une tenue par carte, la couleur du joueur toujours visible (foulard, casquette, écharpe…) ---------- */
  // c : veste (null = couleur du joueur), pan : pantalon, lun : lunettes imposées, noir : verres fumés
  const TENUES = {
    bibliotheque: { nom: 'bibliothécaire', c: null, pan: 0x4a4a58, ch: 0x9a969c, lun: 1 }, restaurant: { nom: 'chef', c: 0xf4f2ec, pan: 0x5a6b7c }, ecole: { nom: 'professeur', c: 0x7a6448, pan: 0x3d3a44, lun: 1 },
    entrepot: { nom: 'manutentionnaire', c: 0x3f5670, pan: 0x35465a }, supermarche: { nom: 'vigile', c: 0x262b3a, pan: 0x1c2029, noir: 1 }, musee: { nom: 'statue' }, hantee: { nom: 'fantôme' },
  };
  /** Drap flottant, sans jambes ; teinté à la couleur du joueur, avec un nœud papillon et un chapeau. */
  function fantome(i, C, pose) {
    const m = new Vox(1.1, 0.96, 2.06), f = (pose - 1) * 0.7, mix = (k) => { const q = (d) => Math.round(((C >> d) & 255) * k + 246 * (1 - k)); return (q(16) << 16) | (q(8) << 8) | q(0); }, B1 = mix(0.14), B2 = mix(0.42);
    m.c(0, 0, 0.16, (t) => 0.36 - 0.13 * t + 0.02 * Math.sin(t * 7), 1.06, (u, v, t, a, e) => { const bas = 5 + 4 * Math.sin(a * 4 + f * 2); if (t < bas) return null; if (t < 14 && e < 0.7) return null; const pli = Math.cos(a * 9 + t * 0.12) > 0.55; return te(t < bas + 2 ? B2 : t < 13 ? mix(0.26) : B1, pli ? 0.87 : h3(u, v, t >> 1) > 0.9 ? 0.96 : 1); });
    for (const q of [-1, 1]) { m.l(0.04, q * 0.2, 1.02, 0.26, q * 0.36, 0.9 + q * f * 0.05, 0.17, te(B1, 0.95)); m.s(0.32, q * 0.37, 0.88 + q * f * 0.05, 0.09, 0.08, 0.09, B1); }
    m.s(0, 0, 1.38, 0.27, 0.26, 0.29, (a, b, c, u, v, t) => { if (a > 0.5) { const p = Math.abs(b); if (Math.hypot((p - 0.36) * 1.5, c - 0.14) < 0.26) return Math.hypot((p - 0.36) * 1.5 + 0.08, c - 0.24) < 0.1 ? 0xffffff : 0x1b1626; if (Math.hypot(b * 1.5, c + 0.38) < 0.23) return 0x3a2a4a; if (p > 0.48 && c < -0.08 && c > -0.26) return mix(0.55); } return te(B1, h3(u, v, t) > 0.93 ? 0.95 : 1); });
    for (const q of [-1, 1]) m.zone(0.27, q * 0.08, 1.08, 0.06, 0.09, 0.08, (x, y, z) => (Math.abs(z) > Math.abs(y + q * 2.4) * 0.8 + 0.6 || Math.abs(x) > 1.4 ? null : te(C, 0.95))); m.s(0.28, 0, 1.08, 0.05, 0.035, 0.04, te(C, 0.6));
    m.c(-0.02, 0, 1.62, 0.25, 0.04, te(C, 0.7)); m.c(-0.02, 0, 1.65, (t) => 0.16 + 0.015 * t, 0.26, (u, v, t) => (t < 2 ? 0xf0cf7a : te(C, h3(u, v, t) > 0.85 ? 0.85 : 0.95)));
    m.l(0.3, 0.37, 0.86, 0.3, 0.37, 0.72, 0.03, '#8a7a4a'); m.b(0.3, 0.37, 0.52, 0.17, 0.17, 0.21, (u, v, t, nu, nv, nt) => (t === 0 || t === nt - 1 ? 0x3a363f : (u === 0 || u === nu - 1) && (v === 0 || v === nv - 1) ? 0x3a363f : u > 1 && u < nu - 2 ? 0xfff3b8 : 0xffd45e)); // lanterne
    return m;
  }
  /** Tout devient marbre, sauf l'écharpe et la couronne à la couleur du joueur. */
  function statue(i, C, pose) {
    const m = perso(i * 4 + 3, '#c8c8c8', pose); for (let k = 0; k < m.a.length; k++) { const c = m.a[k]; if (!c) continue; const l = (0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255, x = k % m.nx, z = Math.floor(k / m.nx / m.ny); m.a[k] = (te(0xeceae4, (0.66 + 0.36 * Math.sqrt(l)) * (Math.abs(Math.sin(x * 0.5 + z * 0.23 + Math.sin(z * 0.4))) < 0.07 ? 0.84 : 1)) | OPAQUE) >>> 0; }
    const mb = (u, v, t, a) => te(0xf0eee8, Math.cos(a * 8) > 0.4 ? 0.82 : h3(u, v, t) > 0.9 ? 0.94 : 1); m.c(0, 0, 0.2, (t) => 0.27 - 0.07 * t, 0.5, (u, v, t, a, e) => (e < 0.8 ? null : mb(u, v, t, a))); // toge
    m.l(0.19, -0.2, 1.12, 0.21, 0.2, 0.7, 0.12, (a, b, t) => te(C, (a + b + t) % 4 ? 1 : 0.8)); m.l(-0.19, -0.2, 1.12, -0.2, 0.2, 0.7, 0.12, (a, b, t) => te(C, (a + b + t) % 4 ? 1 : 0.8)); m.l(-0.17, -0.22, 1.13, 0.17, -0.22, 1.13, 0.12, C);
    m.zone(0, 0, 1.56, 0.25, 0.25, 0.06, (p, q, z) => { const e = Math.hypot(p, q), a = Math.atan2(q, p); return e > 7.9 || e < 6.2 || Math.abs(a) < 0.3 ? null : te(C, Math.floor(a * 6 + 20 + z) % 2 ? 1.2 : 0.8); }); return m;
  }
  /** Chapeaux et accessoires des autres métiers. */
  function accessoires(m, map, C) {
    if (map === 'bibliotheque') { m.s(-0.12, 0, 1.76, 0.11, 0.11, 0.1, (a, b, c, u, v, t) => te(0x9a969c, (u + v + t) % 3 ? 1 : 1.2)); m.l(-0.14, -0.14, 1.72, -0.1, 0.16, 1.82, 0.03, '#f2c23e'); m.livre(0.1, -0.36, 0.6, 0.3, 0.12, 0.36, '#8a2f3c'); }
    if (map === 'restaurant') { m.c(-0.01, 0, 1.56, 0.225, 0.16, (u, v, t, a, e) => (t < 2 ? C : Math.cos(a * 12) > 0.5 ? 0xe2dfd6 : 0xffffff)); m.s(-0.01, 0, 1.84, 0.29, 0.29, 0.17, (a, b, c, u, v, t) => (Math.cos(Math.atan2(b, a) * 7) > 0.75 ? 0xdedbd2 : 0xffffff)); m.b(0.19, 0, 0.42, 0.04, 0.38, 0.36, (u, v, t, nu, nv, nt) => (t === nt - 1 ? te(C, 0.7) : te(C, h3(v, t, 1) > 0.9 ? 0.9 : 1))); m.l(-0.05, -0.33, 0.68, 0.22, -0.34, 0.98, 0.035, '#c5ced6'); m.s(0.24, -0.34, 1, 0.07, 0.07, 0.06, '#aeb8c0'); }
    if (map === 'ecole') { m.b(-0.01, 0, 1.6, 0.36, 0.38, 0.08, te(C, 0.75)); m.b(-0.01, 0, 1.68, 0.54, 0.54, 0.04, (u, v, t, nu, nv) => (Math.min(u, v, nu - 1 - u, nv - 1 - v) === 0 ? te(C, 0.7) : C)); m.s(-0.01, 0, 1.73, 0.03, 0.03, 0.03, '#f0cf7a'); m.l(-0.01, 0, 1.73, 0.18, -0.26, 1.72, 0.03, '#f0cf7a'); m.l(0.18, -0.26, 1.72, 0.18, -0.28, 1.56, 0.04, '#f0cf7a'); m.l(-0.02, -0.33, 0.62, 0.34, -0.34, 1.02, 0.045, (a, b, t) => (t % 3 ? 0xf2d13e : 0x4a3a1a)); }
    if (map === 'entrepot') { m.zone(-0.01, 0, 1.56, 0.25, 0.25, 0.22, (p, q, z) => (z < 0 || (p * p + q * q) / 58 + (z * z) / 44 > 1 ? null : te(C, Math.abs(q) < 1.2 ? 1.25 : Math.abs(Math.abs(q) - 4) < 0.7 ? 0.82 : 1))); m.c(0.02, 0, 1.56, 0.275, 0.04, (u, v, t, a, e) => te(C, e > 0.9 ? 0.7 : 0.85)); m.b(0.21, 0, 1.62, 0.05, 0.1, 0.08, '#fff3b8'); }
    if (map === 'supermarche') { m.c(-0.01, 0, 1.55, (t) => 0.225 + 0.035 * t, 0.15, (u, v, t) => (t < 2 ? C : 0x262b3a)); m.c(-0.01, 0, 1.7, 0.26, 0.04, '#2f3548'); m.c(0.15, 0, 1.55, 0.17, 0.04, (u) => (u < 0 ? null : 0x12151c)); m.b(0.215, 0, 1.62, 0.04, 0.1, 0.09, (u, v, t) => ((v + t) % 2 ? 0xf0cf7a : 0xd9a441)); m.l(-0.02, -0.33, 0.6, 0.1, -0.34, 0.84, 0.05, '#12151c'); }
  }
  function perso(i, coul, pose, map) {
    if (map === 'hantee') return fantome(i, H(coul), pose); if (map === 'musee') return statue(i, H(coul), pose);
    const TE = TENUES[map], J = H(coul), av0 = map === 'entrepot';
    const m = new Vox(1.1, 0.9, 2.06), c = TE && TE.c !== null ? TE.c : J, pe = [0xf2cfae, 0xd9a27a, 0x9a6242, 0xf6dcc4, 0x70452e][i % 5], ch = (TE && TE.ch) || [0x4a2c18, 0x1f1b1a, 0xc9862e, 0x8a3a1e, 0x2b2530, 0xd8c08a][i % 6], st = TE ? (map === 'bibliotheque' || map === 'ecole' ? 5 : 1) : i % 4, pan = TE ? TE.pan : [0x3d405b, 0x4a4038, 0x2f4858, 0x5a5f6a][i % 4], d = pose === 1 ? 0.13 : pose === 2 ? -0.13 : 0;
    for (const s of [-1, 1]) { const x = d * s, up = Math.abs(d) * 0.25 * (s * d > 0 ? 0 : 1); m.l(x * 0.2, s * 0.1, 0.56, x, s * 0.1, 0.14 + up, 0.17, (a, b, t) => te(pan, t === 6 ? 0.75 : a % 5 === 0 ? 1.15 : 1)); m.b(x + 0.05, s * 0.1, up, 0.3, 0.16, 0.14, (u, v, t, nu, nv) => (t === 0 ? 0xe8dcc0 : u > nu - 4 && t > 2 ? null : u > nu - 7 && u < nu - 3 && t === (u > nu - 5 ? 2 : 3) && v > 0 && v < nv - 1 ? 0xffffff : u < 2 ? 0x3a2018 : 0x6b3a24)); }
    m.c(0, 0, 0.4, (t) => 0.235 - 0.045 * t, 0.26, (u, v, t, a, e) => (Math.cos(a) < -0.96 && u > 0 ? te(c, 0.5) : t === 0 ? te(c, 0.7) : te(c, Math.floor((a / TAU) * 14) % 2 ? 0.88 : 1)));
    m.b(0, 0, 0.62, 0.3, 0.44, 0.52, (u, v, t, nu, nv, nt) => {
      const x = v - (nv - 1) / 2, p = Math.abs(x), y = nt - 1 - t, av = u === nu - 1; if ((u === 0 || av) && (v === 0 || v === nv - 1)) return null; if (y === 0 && p > 5) return null;
      if (av0 && t > 2) { if (t === 6 || t === 7 || (p > 3.2 && p < 5 && t > 7)) return 0xe8edf2; if (!(av && p < 1.6)) return te(0xf2a02e, h3(u, v, t) > 0.9 ? 0.9 : 1); } // gilet fluorescent
      if (map === 'supermarche') { if (u === 0 && t >= 9 && t < 14 && lettre('SECU', v + (v > nv / 2 ? 0 : 0), 13 - t)) return 0xffffff; if (av && x > 2.4 && x < 5 && y > 3 && y < 7) return 0xf0cf7a; }
      if (map === 'restaurant' && av && t >= 4 && t % 3 === 0 && Math.abs(p - 2.5) < 0.6) return J;
      if (t < 3) return av && p < 2 ? (p < 1 && t === 1 ? 0x6b4326 : 0xf0cf7a) : t === 1 && v % 4 === 0 ? 0x8a5a34 : 0x5a3720;
      if (av) { if (y < (TE ? 9 : 7) && p < 3.6 - y * 0.5 + (TE && y > 5 ? 1 : 0)) return p < 1 ? (TE ? te(J, y % 3 ? 1 : 0.75) : y % 3 ? 0xc23b4a : 0xf0cf7a) : 0xfaf6ea; if (y < 9 && Math.abs(p - (4.6 - y * 0.5)) < 1) return te(c, 1.3); if (p < 0.6) return te(c, 0.55); if (y >= 8 && t % 4 === 0 && Math.abs(p - 2.5) < 0.6) return 0xf0cf7a; if (x < -3 && x > -7 && y === 7) return te(c, 0.6); if (x === -4.5 && (y === 5 || y === 6)) return 0xfaf6ea; }
      if (u === 0 && p < 0.6) return te(c, 0.65); return te(c, h3(u, v, t) > 0.88 ? 0.9 : t < 6 && v % 5 === 0 ? 0.82 : 1);
    });
    const man = (a, b, t, q) => (TE && q > 0.3 && q < 0.5 ? (J) : q > 0.86 ? te(c, 0.62) : q > 0.8 ? 0xf0cf7a : te(c, (a + t) % 7 === 0 ? 0.86 : 1)); for (const s of [-1, 1]) m.s(0, s * 0.23, 1.08, 0.1, 0.09, 0.08, te(c, 1.12));
    m.l(0, -0.27, 1.05, d * 1.2 + 0.03, -0.3, 0.72, 0.13, man); m.s(d * 1.3 + 0.03, -0.3, 0.66, 0.055, 0.05, 0.06, pe);
    m.l(0, 0.27, 1.05, 0.06, 0.31, 0.84, 0.13, (a, b, t) => te(c, (a + t) % 7 === 0 ? 0.86 : 1)); m.l(0.06, 0.31, 0.84, 0.24, 0.3, 0.88, 0.12, man); m.s(0.29, 0.3, 0.88, 0.055, 0.055, 0.055, pe);
    m.l(0.22, 0.3, 0.92, 0.4, 0.3, 0.92, 0.065, (a, b, t) => (a % 3 ? 0x3d4048 : 0x6b7078)); m.b(0.43, 0.3, 0.86, 0.08, 0.13, 0.13, (u, v, t, nu, nv, nt) => (Math.min(v, nv - 1 - v) + Math.min(t, nt - 1 - t) < 1 ? null : u === nu - 1 ? (Math.min(v, nv - 1 - v, t, nt - 1 - t) > 0 ? 0xfffbe0 : 0xffd45e) : 0xd9a02e));
    m.c(0, 0, 1.12, 0.09, 0.1, () => te(pe, 0.82)); m.c(0, 0, 1.12, 0.17, 0.07, (u, v, t, a, e) => (e < 0.6 ? null : (Math.floor(a * 5) + t) % 3 ? te(J, 0.8) : te(J, 1.2))); // cou et écharpe
    m.b(0.01, 0, 1.2, 0.38, 0.4, 0.42, (u, v, t, nu, nv, nt) => {
      const p = Math.abs(v - (nv - 1) / 2), eu = Math.min(u, nu - 1 - u), ev = Math.min(v, nv - 1 - v), et = Math.min(t, nt - 1 - t); if (eu + ev < 2 || eu + et < 1 || ev + et < 1) return null; if (u < nu - 2) return te(pe, h3(u, v, t) > 0.9 ? 0.95 : 1);
      if (t === 7 || t === 6) { if (p > 1.4 && p < 4) return p < 2.6 ? (t === 7 ? 0x24303a : 0x3a6ea5) : 0xffffff; } if (t === 9 && p > 1 && p < 4.4) return te(ch, 0.8); if (t === 4 && p > 3 && p < 5) return te(pe, 0.86) | 0x300000; if (t === 2 && p < 2.1) return 0xa83c3c; if (t === 3 && p > 2 && p < 3) return 0xa83c3c; return pe;
    });
    m.b(0.21, 0, 1.33, 0.05, 0.06, 0.07, te(pe, 0.9)); for (const s of [-1, 1]) m.b(0, s * 0.21, 1.34, 0.08, 0.04, 0.1, te(pe, 0.92)); if (TE && TE.noir) m.b(0.215, 0, 1.38, 0.03, 0.34, 0.09, (u, v, t) => (t === 2 && v % 5 === 1 ? 0x6b7a90 : 0x12151c)); else if (TE ? TE.lun : i % 5 === 3) for (const s of [-1, 1]) m.b(0.215, s * 0.08, 1.38, 0.03, 0.12, 0.1, (u, v, t, nu, nv, nt) => (v === 0 || v === nv - 1 || !t || t === nt - 1 ? 0x24262b : null)); if (i % 3 === 2) m.b(0.205, 0, 1.28, 0.04, 0.2, 0.05, te(ch, 0.9));
    const chv = (u, v, t) => te(ch, h3(u, v, t >> 2) > 0.65 ? 1.25 : 1); const nu = st === 1 || st === 2 ? 0.06 : 0; m.b(-0.17, 0, 1.24, 0.07, 0.4, 0.36 - nu, chv); for (const s of [-1, 1]) m.b(-0.06, s * 0.2, 1.4, 0.2, 0.05, 0.2 - nu, chv); if (!nu) m.b(-0.01, 0, 1.58, 0.36, 0.38, 0.07, chv);
    if (TE) { accessoires(m, map, J); return m; }
    if (st === 0) { m.c(-0.04, 0, 1.6, 0.285, 0.04, (u, v, t, a, e) => te(c, e > 0.92 ? 0.6 : 0.8)); m.c(-0.01, 0, 1.61, (t) => 0.215 - 0.03 * t, 0.2, (u, v, t, a, e, nt) => (t < 2 ? 0x2b2530 : t === nt - 1 && Math.abs(v) < 1 && e < 0.8 ? te(c, 0.6) : te(c, h3(u, v, t) > 0.85 ? 0.85 : 0.95))); m.b(0.0, 0.22, 1.63, 0.04, 0.04, 0.14, '#e8b04a'); }
    if (st === 1) { m.c(-0.01, 0, 1.54, 0.23, 0.04, te(c, 0.7)); m.zone(-0.01, 0, 1.56, 0.23, 0.23, 0.22, (p, q, s) => (s < 0 || (p * p + q * q) / 54 + (s * s) / 42 > 1 ? null : te(Math.abs(Math.atan2(q, p)) < 0.55 ? 0xfaf6ea : c, Math.floor(Math.atan2(q, p) * 1.9 + 9.5) % 2 ? 1 : 0.86))); m.c(0.17, 0, 1.6, 0.14, 0.04, (u, v, t, a, e) => (u < 0 ? null : te(c, e > 0.8 ? 0.55 : 0.72))); m.s(-0.01, 0, 1.77, 0.035, 0.035, 0.03, te(c, 0.6)); }
    if (st === 2) { m.zone(-0.01, 0, 1.52, 0.24, 0.24, 0.3, (p, q, s, a, b, t) => (s < 0 || (p * p + q * q) / 56 + (s * s) / 70 > 1 ? null : s < 3 ? ((a + b) % 2 ? 0xfaf6ea : 0xdcd4c4) : te(c, (Math.floor(s) % 4 === 0 ? 1.4 : 1) * ((a + b + t) % 3 ? 1 : 0.85)))); m.s(-0.01, 0, 1.83, 0.075, 0.075, 0.075, (a, b, t, x, y, z) => (h3(x, y, z) > 0.4 ? 0xfaf6ea : 0xd4ccbc)); }
    if (st === 3) { m.zone(-0.02, 0, 1.55, 0.23, 0.23, 0.16, (p, q, s, a, b, t) => (s < 0 || (p * p + q * q) / 52 + (s * s) / 24 > 1 ? null : chv(a, b, t))); m.s(-0.16, 0, 1.72, 0.1, 0.1, 0.1, (a, b, t, x, y, z) => te(ch, (x + z) % 3 ? 1 : 1.3)); m.zone(-0.01, 0, 1.6, 0.24, 0.24, 0.04, (p, q, s) => { const e = Math.hypot(p, q); return s < 0 || s > 2 || e > 7.8 || e < 6.4 ? null : te(c, 1.15); }); }
    return m;
  }

  /* ---------- Maillage : faces fusionnées, couleurs dans une planche de textures ---------- */
  function mailler(V, planche) {
    const { a } = V, D = [V.nx, V.ny, V.nz], P = [1, V.nx, V.nx * V.ny], C = [V.nx / 2, V.ny / 2, 0], deb = planche.v.length / 6;
    for (let d = 0; d < 3; d++) for (const s of [1, -1]) {
      const u = (d + 1) % 3, w = (d + 2) % 3, nu = D[u], nw = D[w], masque = new Uint32Array(nu * nw), lum = d === 2 ? (s > 0 ? 1 : 0.5) : 10 + d + (s > 0 ? 0 : 2);
      for (let q = 0; q < D[d]; q++) {
        if (d === 2 && s < 0 && q === 0) continue; let n = 0; const bord = s > 0 ? q === D[d] - 1 : q === 0, dv = s * P[d]; masque.fill(0);
        for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
          const k = q * P[d] + i * P[u] + j * P[w], c = a[k]; if (!c || (!bord && a[k + dv])) continue; let l = 1;
          // creux assombris, arêtes éclaircies
          if (!bord) { const f = k + dv, o = (i > 0 && a[f - P[u]] ? 1 : 0) + (i < nu - 1 && a[f + P[u]] ? 1 : 0) + (j > 0 && a[f - P[w]] ? 1 : 0) + (j < nw - 1 && a[f + P[w]] ? 1 : 0); l -= Math.min(3, o) * 0.12; }
          if (l === 1 && (i === 0 || j === 0 || i === nu - 1 || j === nw - 1 || !a[k - P[u]] || !a[k + P[u]] || !a[k - P[w]] || !a[k + P[w]])) l = 1.1;
          masque[i + j * nu] = (te(c & 0xffffff, l) | OPAQUE) >>> 0; n++;
        }
        if (!n) continue;
        for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
          if (!masque[i + j * nu]) continue; let x = 1, y = 1; while (i + x < nu && masque[i + x + j * nu]) x++;
          haut: while (j + y < nw) { for (let e = 0; e < x; e++) if (!masque[i + e + (j + y) * nu]) break haut; y++; }
          const px = new Uint32Array(x * y); for (let f = 0; f < y; f++) for (let e = 0; e < x; e++) { const k = i + e + (j + f) * nu; px[e + f * x] = masque[k]; masque[k] = 0; }
          const co = (e, f) => { const r = [0, 0, 0]; r[d] = (q + (s > 0 ? 1 : 0) - C[d]) / N; r[u] = (i + e * x - C[u]) / N + (e ? 1 : -1) * 0.0006; r[w] = (j + f * y - C[w]) / N + (f ? 1 : -1) * 0.0006; return r; };
          planche.face([co(0, 0), co(1, 0), co(1, 1), co(0, 1)], { w: x, h: y, px }, lum);
        }
      }
    }
    return [deb, planche.v.length / 6 - deb];
  }
  /** Rassemble tous les morceaux de texture dans une seule image. */
  class Planche {
    constructor() { this.v = []; this.l = []; }
    face(p, im, lum) { im.o = this.v.length; this.l.push(im); for (const n of [0, 1, 2, 0, 2, 3]) this.v.push(p[n][0], p[n][1], p[n][2], n === 1 || n === 2 ? im.w : 0, n > 1 ? im.h : 0, lum); }
    finir() {
      const W = 2048, l = this.l.slice().sort((a, b) => b.h - a.h || b.w - a.w); let x = 0, y = 0, h = 0; for (const r of l) { if (x + r.w + 2 > W) { x = 0; y += h; h = 0; } r.x = x + 1; r.y = y + 1; x += r.w + 2; h = Math.max(h, r.h + 2); }
      const HT = y + h, im = new Uint32Array(W * HT), v = new Float32Array(this.v);
      for (const r of l) {
        for (let j = -1; j <= r.h; j++) for (let i = -1; i <= r.w; i++) { const c = r.px[U.clamp(i, 0, r.w - 1) + U.clamp(j, 0, r.h - 1) * r.w]; im[r.x + i + (r.y + j) * W] = (OPAQUE | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0; }
        for (let n = 0; n < 6; n++) { const o = r.o + n * 6; v[o + 3] = (v[o + 3] + r.x) / W; v[o + 4] = (v[o + 4] + r.y) / HT; }
      }
      return { v, w: W, h: HT, im: new Uint8Array(im.buffer) };
    }
  }

  /* ---------- Vignette vue de dessus, légèrement penchée ---------- */
  function image(w, h, px, z = 2) {
    const im = U.bake(w, h, (c) => { const d = c.createImageData(w, h), o = d.data; for (let k = 0; k < px.length; k++) if (px[k]) { o[k * 4] = (px[k] >> 16) & 255; o[k * 4 + 1] = (px[k] >> 8) & 255; o[k * 4 + 2] = px[k] & 255; o[k * 4 + 3] = px[k] >>> 24; } c.putImageData(d, 0, 0); });
    return z === 1 ? im : U.bake(w * z, h * z, (c) => { c.imageSmoothingEnabled = false; c.drawImage(im, 0, 0, w * z, h * z); });
  }
  function vignette(V, ang, pente = 0.25) {
    const { nx, ny, nz, a } = V, ca = Math.cos(ang), sa = Math.sin(ang), rx = ang ? Math.ceil((Math.abs(ca) * nx + Math.abs(sa) * ny) / 2) + 1 : nx / 2, ry = ang ? Math.ceil((Math.abs(sa) * nx + Math.abs(ca) * ny) / 2) + 1 : ny / 2, up = Math.ceil(nz * pente), w = rx * 2 + 6, h = ry * 2 + up + 6;
    const px = new Uint32Array(w * h), Z = new Int16Array(w * h).fill(-1), om = new Uint32Array(w * h), NP = nx * ny;
    for (let y = 0; y < ry * 2; y++) for (let x = 0; x < rx * 2; x++) {
      const p = x + 0.5 - rx, q = y + 0.5 - ry, i = Math.floor(p * ca + q * sa + nx / 2), j = Math.floor(-p * sa + q * ca + ny / 2); if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const b = i + j * nx;
      for (let k = 0; k < nz; k++) { const c = a[b + k * NP]; if (!c) continue; const o = x + (y + up - Math.floor(k * pente)) * w; om[x + 4 + (y + up + 5) * w] = 0x4a1e0f05; if (k < Z[o]) continue; Z[o] = k; px[o] = (te(c & 0xffffff, k === nz - 1 || !a[b + (k + 1) * NP] ? 1 : 0.74) | OPAQUE) >>> 0; }
    }
    const out = px.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = x + y * w; if (!px[o]) continue; let l = 1; const g = x ? Z[o - 1] : -1, e = y ? Z[o - w] : -1, d = x < w - 1 ? Z[o + 1] : -1, f = y < h - 1 ? Z[o + w] : -1; if (nz > 3 && Math.min(g, e, d, f) < 0) l = 0.58; else if (g > Z[o] + 3 || e > Z[o] + 5) l = 0.8; else if (g < Z[o] - 3 || e < Z[o] - 3) l = 1.12; out[o] = (te(px[o] & 0xffffff, l) | OPAQUE) >>> 0; }
    return { im: image(w, h, out), om: image(w, h, om), x: -rx / N, y: -(ry + up) / N, w: w / N, h: h / N };
  }

  const memo = {}, objet = (t) => memo[t] || (memo[t] = OBJETS[t]());
  GM.CV = { N, TENUES, objet, meuble, perso, paroi, pixels, sol, mailler, Planche, vignette, image };
})();
