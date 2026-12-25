/* Figer une partie en texte et la rouvrir ailleurs : changement d'hôte, page rechargée.
   Les règles des jeux ne sont que des données ; ce qui n'en est pas (fonctions, décor calculé) est repris d'une partie neuve aux mêmes réglages. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), TYPES = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, Uint8ClampedArray };
  const brut = (o) => { const p = Object.getPrototypeOf(o); return p === null || p === Object.prototype || p === Array.prototype; };
  const aFonction = (o) => { for (const k in o) if (typeof o[k] === 'function' && Object.prototype.hasOwnProperty.call(o, k)) return true; return false; };

  const MEMO = new WeakMap(); // gros décors calculés : parcourus une seule fois
  /** racine : objet à figer. classes : { nom: prototype } des objets à recopier en entier ; les autres objets « calculés » deviennent un chemin. */
  function geler(racine, classes) {
    const nom = new Map(Object.entries(classes || {}).map(([k, p]) => [p, k])), N = [], vus = new Map(), dehors = new Map();
    /** Tout ce qui est dans un objet calculé se retrouvera au même endroit de la partie neuve. */
    const recense = (o, ch) => { let L = MEMO.get(o); if (!L) { L = []; const fait = new Set(), pile = [[o, []]]; while (pile.length) { const [x, c] = pile.pop(); if (!x || typeof x !== 'object' || fait.has(x)) continue; fait.add(x); L.push([x, c]); if (ArrayBuffer.isView(x) || x instanceof Map || x instanceof Set) continue; for (const k of Object.keys(x)) pile.push([x[k], c.concat(k)]); } MEMO.set(o, L); } for (const [x, c] of L) if (!dehors.has(x)) dehors.set(x, ch.concat(c)); };
    const calcule = (o) => !nom.has(Object.getPrototypeOf(o)) && !(o instanceof Set) && !(o instanceof Map) && !ArrayBuffer.isView(o) && (!brut(o) || aFonction(o));
    const deja = new Set(); (function cherche(o, ch) { const pile = [[o, ch]]; while (pile.length) { const [x, c] = pile.pop(); if (!x || typeof x !== 'object' || deja.has(x)) continue; deja.add(x); if (calcule(x)) { recense(x, c); continue; } if (ArrayBuffer.isView(x) || x instanceof Map || x instanceof Set) continue; for (const k of Object.keys(x)) pile.push([x[k], c.concat(k)]); } })(racine, []);
    const val = (v) => {
      if (v === undefined || typeof v === 'function') return [0];
      if (typeof v === 'number' && !isFinite(v)) return [1, String(v)];
      if (v === null || typeof v !== 'object') return v;
      if (vus.has(v)) return [2, vus.get(v)];
      if (dehors.has(v)) return [3, dehors.get(v)];
      const id = N.length; vus.set(v, id); N.push(null);
      if (v instanceof Set) N[id] = ['s', [...v].map(val)]; else if (v instanceof Map) N[id] = ['m', [...v].map(([a, b]) => [val(a), val(b)])];
      else if (ArrayBuffer.isView(v)) N[id] = ['t', v.constructor.name, Array.from(v, (x) => (isFinite(x) ? x : String(x)))];
      else if (Array.isArray(v)) N[id] = ['a', Array.from(v, val)];
      else { const o = {}; for (const k of Object.keys(v)) if (typeof v[k] !== 'function') o[k] = val(v[k]); N[id] = ['o', o, nom.get(Object.getPrototypeOf(v)) || 0]; }
      return [2, id];
    };
    return JSON.stringify([val(racine), N]);
  }
  /** neuve : partie neuve où reprendre les objets calculés (même forme que la racine). */
  function degeler(texte, classes, neuve) {
    const [r, N] = JSON.parse(texte), C = classes || {}, T = N.map((n) => (n[0] === 's' ? new Set() : n[0] === 'm' ? new Map() : n[0] === 'a' ? [] : n[0] === 't' ? TYPES[n[1]].from(n[2], Number) : Object.create(n[2] && C[n[2]] ? C[n[2]] : Object.prototype)));
    const val = (v) => (!Array.isArray(v) ? v : v[0] === 0 ? undefined : v[0] === 1 ? Number(v[1]) : v[0] === 2 ? T[v[1]] : v[1].reduce((o, k) => (o == null ? undefined : o[k]), neuve));
    N.forEach((n, i) => { const o = T[i]; if (n[0] === 's') n[1].forEach((x) => o.add(val(x))); else if (n[0] === 'm') n[1].forEach(([a, b]) => o.set(val(a), val(b))); else if (n[0] === 'a') n[1].forEach((x) => o.push(val(x))); else if (n[0] === 'o') for (const k of Object.keys(n[1])) if (k !== '__proto__') o[k] = val(n[1][k]); });
    return val(r);
  }

  const CHAMPS = ['cfg', 'players', 'g', 'cd', 'acc', 'clock', 'seq', 'fx', 'ms', 'plv'], copie = (o) => JSON.parse(JSON.stringify(o));
  /** Fige un jeu du catalogue (GM.ArcadeHost) ou un morpion (GM.Game). */
  function figer(h) {
    if (GM.Game && h instanceof GM.Game) return { m: 1, x: geler(h, { Game: GM.Game.prototype, World: GM.World.prototype }) };
    const o = {}; for (const k of CHAMPS) o[k] = h[k]; return { x: geler(o, { G: Object.getPrototypeOf(h.g) }), cfg: copie(h.cfg), pl: copie(h.players) };
  }
  function rouvrir(id, f) {
    if (f.m) { const g = degeler(f.x, { Game: GM.Game.prototype, World: GM.World.prototype }, null); g.lier(); g.botJob = null; g.botAt = performance.now() + 900; g.dirty = true; return g; }
    const def = GM.ENG[id], n = def.create(f.cfg, f.pl), o = degeler(f.x, { G: Object.getPrototypeOf(n) }, { cfg: f.cfg, players: f.pl, g: n }), h = Object.create(GM.ArcadeHost.prototype);
    Object.assign(h, o, { def }); if (h.g.refaire) h.g.refaire(); return h;
  }
  GM.Etat = { figer, rouvrir };
})();
