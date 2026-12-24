/* Cartes personnalisées, sans navigateur : node tests/cartes.js [jeu…]
   SORTIE=<dossier> y écrit aussi les cartes. Contrôle ce qui manque, joue chaque carte jusqu'au bout avec des bots, puis essaie des fichiers abîmés. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', 'js');
global.window = { GM: {} };
const load = (f) => new Function('window', fs.readFileSync(path.join(root, f), 'utf8') + '\n//# sourceURL=' + f)(global.window);
load('arcade.js'); for (const f of fs.readdirSync(path.join(root, 'jeux')).filter((x) => x.endsWith('.js'))) load('jeux/' + f);
load('cartes-perso.js'); load('games-list.js');
const GM = global.window.GM, P = GM.Perso, only = process.argv.slice(2); let ko = 0;
const dit = (ok, t) => { if (!ok) ko++; console.log(ok ? 'ok ' : 'KO ', t); };
const rond = (x, y, a, b, n) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * 6.283) * a, y + Math.sin(k / n * 6.283) * b]);
const grille = (W, H, f) => { let s = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s += f(x, y); return s; };
const carte = (jeu, opt, pages) => P.nettoyer(jeu, { multijeux: 'carte', v: 1, jeu, nom: 'Essai', opt, pages });
const O = (t, x, y, o) => Object.assign({ t, x, y }, o), dep = (l) => l.map(([x, y, e]) => O('dep', x, y, { e: e || 0 }));

const golf = [
  { par: 3, o: [O('depart', 100, 300), O('trou', 880, 300), O('mur', 300, 100, { l: 26, h2: 300 }), { t: 'etang', p: rond(520, 420, 90, 120, 20) }, { t: 'sable', p: rond(700, 200, 80, 60, 16) }, O('moulin', 520, 160, { n: 4, r: 90, v: 0.8 }), O('mobile', 760, 60, { l: 26, h2: 120, dx: 0, dy: 300, v: 1 })] },
  { par: 4, o: [O('depart', 100, 480), O('trou', 890, 480), { t: 'etang', p: [[360, 0], [640, 0], [640, 599], [360, 599], [360, 300]] }, O('ascenseur', 290, 410, { l: 120, h2: 140, dx: 300, dy: 0, v: 0.9 }), O('tapis', 700, 100, { l: 200, h2: 100, s: 0, v: 120 }), O('balancier', 220, 0, { r: 250, v: 1.5, a: 0.4 })] },
];
const meubles = []; for (let k = 0; k < 16; k++) meubles.push(O('o' + (k % 6), 2 + (k % 8) * 3, k < 8 ? 3 : 14, { a: 90 }));
const rip = (mode, extra) => ({ opt: { mode, taille: 'petite', theme: 'ville', eq: 4, places: 4 }, o: [O('mur', 10, 12, { l: 6, h2: 0.5, h: 3, z: 0, c: 1 }), O('plateforme', 16, 16, { l: 8, h2: 8, z: 2.6 }), O('rampe', 11, 18, { l: 5, h2: 3, h: 2.6, d: 0 }), O('conteneur', 28, 10), O('maison', 4, 28), O('caisse', 25, 30), O('arbre', 30, 25), O('lampe', 8, 8), ...extra] });
const D4 = [[4, 4, 0], [36, 36, 1], [36, 4, 2], [4, 20, 3]];
const BONNES = [
  ['golf', {}, golf, {}], ['karts', {}, [{ o: [{ t: 'circuit', p: rond(1200, 850, 900, 560, 24) }, O('ligne', 2100, 850, { s: -1 }), O('boite', 300, 850), O('boite', 1200, 290)] }], {}],
  ['karts', {}, [{ o: [{ t: 'circuit', p: Array.from({ length: 40 }, (_, k) => { const a = k / 40 * 6.283; return [1200 + Math.sin(a) * 1000, 850 + Math.sin(2 * a) * 650]; }) }, O('ligne', 2100, 500, { s: 1 }), O('boite', 200, 850)] }], {}, 'croisé en huit'],
  ...[['ffa', ['ffa', 'course'], dep(D4)], ['teams', ['teams'], dep(D4)], ['zone', ['zone'], [...dep(D4), O('zone', 20, 20, { r: 4 })]], ['zonet', ['zonet'], [...dep(D4), O('zone', 32, 20, { r: 4 })]], ['ctf', ['ctf'], [...dep(D4.slice(0, 2)), O('drapeau', 3, 6, { e: 0 }), O('drapeau', 36, 33, { e: 1 })]]].flatMap(([m, modes, x]) => modes.map((mode) => { const r = rip(m, x); return ['riposte', r.opt, [{ o: r.o }], { mode, nTeams: 3, duration: 120, scoreLimit: 8 }, `carte ${m}`]; })),
  ['chars', { mode: 'ffa', places: 4 }, [{ g: grille(27, 17, (x, y) => (x % 4 === 0 && y % 5 !== 2 ? '#' : '.')), o: dep([[1, 1], [25, 15], [25, 1], [1, 15]]) }], { mode: 'ffa' }],
  ['chars', { mode: 'teams', eq: 4 }, [{ g: grille(27, 17, (x, y) => (x % 6 === 0 && y % 3 ? '#' : '.')), o: dep([[1, 1, 0], [25, 15, 1], [25, 1, 2], [1, 15, 3]]) }], { mode: 'teams', nTeams: 3 }, '4 équipes jouées à 3'],
  ['souris', { taille: 'moyenne' }, [{ g: grille(21, 15, (x, y) => (x % 2 === 0 && y % 2 === 0 ? '#' : '.')), o: [O('souris', 1, 13), O('panier', 10, 5), O('piment', 1, 1), O('piment', 19, 13)] }], {}],
  ['cache', { taille: 'moyenne', theme: 'musee' }, [{ o: [O('dep', 13, 8), O('etagere', 6, 6, { l: 1, h2: 5 }), O('mur', 18, 5, { l: 0.3, h2: 6 }), O('tapis', 9, 6, { l: 8, h2: 5 }), ...meubles] }], { duration: 60 }],
  ['petards', { taille: 'petite', places: 4 }, [{ g: grille(15, 11, (x, y) => (x % 2 === 0 && y % 2 === 0 ? '#' : x === 7 ? 'T' : '?')), o: dep([[1, 1], [13, 9], [13, 1], [1, 9]]) }], { wins: 1 }],
  ['patates', { places: 4 }, [{ h: Array.from({ length: 201 }, (_, i) => 520 + Math.sin(i / 12) * 120), o: dep([[150, 0], [600, 0], [1000, 0], [1450, 0]]) }], {}],
];
for (const [jeu, opt, pages, st0, note] of BONNES) {
  if (only.length && !only.includes(jeu)) continue; const c = carte(jeu, opt, pages), g = GM.GAME_BY_ID[jeu], nom = `${jeu}${st0.mode ? '/' + st0.mode : ''}${note ? ` (${note})` : ''}`;
  if (!c) { dit(false, `${nom} : carte refusée`); continue; } const t0 = Date.now(), m = P.ko(c); dit(!m.length, `${nom} complète, contrôle en ${Date.now() - t0} ms${m.length ? ' : ' + m.map((x) => x.t).join(' ; ') : ''}`);
  if (process.env.SORTIE) fs.writeFileSync(path.join(process.env.SORTIE, `${jeu}-${st0.mode || 'x'}${note && note.includes('huit') ? '-huit' : ''}.json`), JSON.stringify(P.finale(c)));
  dit(JSON.stringify(P.lire(JSON.stringify(P.finale(c)), jeu).carte) === JSON.stringify(P.finale(c)), `${nom} : relue à l'identique (${(JSON.stringify(c).length / 1000).toFixed(1)} ko)`);
  for (const n of [Math.max(2, g.min), 4]) {
    const st = Object.assign(GM.gameDefaults(g, st0.mode), st0, { perso: c }), k = P.cle(g, st); st[k] = 'perso'; const cfg = GM.gameConfig(g, JSON.parse(JSON.stringify(GM.masque(g, st, true)))), nb = GM.modeOf(g, st).n || n; if (nb < (cfg.teams && cfg.teams.length)) continue;
    const r = P.refus(g, st, nb); if (r) { dit(false, `${nom} n=${nb} : ${r}`); continue; }
    const J = Array.from({ length: nb }, (_, i) => ({ name: 'Bot ' + (i + 1), color: '#ff4d6d', skin: '', type: 'bot', team: cfg.teams ? GM.autoTeam(cfg.teams, nb, i) : 0 }));
    try { const h = new GM.ArcadeHost(GM.ENG[jeu], cfg, J); let t = 0; if (cfg[k] !== 'perso') throw new Error('carte perdue'); while (!h.g.over && t < 2500) { h.update(1 / 30); t += 1 / 30; if (Math.round(t * 30) % 60 === 0) JSON.stringify(h.snapshot(0)); } dit(!!h.g.over, `${nom} n=${nb} : ${Math.round(t)} s, ${h.g.over ? h.g.over.t : 'BLOQUÉ'} [${h.g.sc}]`); } catch (e) { dit(false, `${nom} n=${nb} ${e.stack.split('\n').slice(0, 4).join(' | ')}`); }
  }
}
if (!only.length) {
  for (const j of P.jeux) { const c = P.neuve(j), m = P.ko(c); dit(m.length > 0, `${j} vide : non enregistrable (${m.map((x) => x.t).join(', ')})`); }
  const faux = (n, jeu, opt, pages, mot) => { const c = carte(jeu, opt, pages), m = c ? P.ko(c).map((x) => x.t).join(' ; ') : 'refusée'; dit(m.includes(mot), `${n} → ${m || 'ACCEPTÉE'}`); };
  faux('golf muré', 'golf', {}, [{ o: [O('depart', 100, 300), O('trou', 880, 300), O('mur', 500, 0, { l: 26, h2: 600 })] }], 'inaccessible');
  faux('golf trou dans l’eau', 'golf', {}, [{ o: [O('depart', 100, 300), O('trou', 880, 300), { t: 'etang', p: rond(880, 300, 60, 60, 12) }] }], 'dans l’eau');
  faux('piste superposée', 'karts', {}, [{ o: [{ t: 'circuit', p: [[300, 300], [2100, 300], [2200, 600], [2100, 800], [400, 420], [250, 380]] }, O('ligne', 1200, 300), O('boite', 1500, 300)] }], 'superposent');
  faux('boîte hors piste', 'karts', {}, [{ o: [{ t: 'circuit', p: rond(1200, 850, 900, 560, 24) }, O('ligne', 2100, 850), O('boite', 1200, 850)] }], 'hors de la piste');
  const clos = rip('ffa', [...dep(D4), O('mur', 2, 2, { l: 5, h2: 0.5, h: 5 }), O('mur', 2, 6.5, { l: 5, h2: 0.5, h: 5 }), O('mur', 2, 2, { l: 0.5, h2: 5, h: 5 }), O('mur', 6.5, 2, { l: 0.5, h2: 5, h: 5 })]); faux('riposte départ enfermé', 'riposte', clos.opt, [{ o: clos.o }], 'enfermé');
  const sans = rip('ctf', dep(D4.slice(0, 2))); faux('riposte sans drapeau', 'riposte', sans.opt, [{ o: sans.o }], 'Drapeau Rouge'); const trois = rip('teams', dep(D4.slice(0, 3))); faux('riposte 3 départs sur 4 équipes', 'riposte', trois.opt, [{ o: trois.o }], 'Jaune');
  faux('char muré', 'chars', { mode: 'ffa', places: 2 }, [{ g: grille(27, 17, (x) => (x === 13 ? '#' : '.')), o: dep([[1, 1], [25, 15]]) }], 'enfermé');
  const R = GM.GAME_BY_ID.riposte, z = rip('teams', dep(D4)); z.opt.eq = 2; const c2 = carte('riposte', z.opt, [{ o: z.o }]), st = Object.assign(GM.gameDefaults(R, 'teams'), { map: 'perso', perso: c2, nTeams: 3 });
  dit(/2 équipes/.test(P.refus(R, st, 6)), `2 équipes jouées à 3 → ${P.refus(R, st, 6)}`); st.mode = 'ffa'; dit(/mode/.test(P.refus(R, st, 4)), `mauvais mode → ${P.refus(R, st, 4)}`);
  // fichiers abîmés ou malveillants : jamais de plantage, jamais de valeur hors bornes
  let n = 0; for (let k = 0; k < 4000; k++) { const [jeu, opt, pages] = GM.U.pick(BONNES), c = JSON.parse(JSON.stringify(carte(jeu, opt, pages))), vals = [null, 1e99, -5, 'x', [], {}, true, NaN, '__proto__', undefined]; const abime = (o, d) => { const l = Object.keys(o); if (!l.length) return; const q = GM.U.pick(l); if (o[q] && typeof o[q] === 'object' && Math.random() < 0.8) abime(o[q], d + 1); else o[q] = GM.U.pick(vals); }; for (let i = 0; i < 4; i++) abime(c, 0); try { const r = P.lire(JSON.stringify(c)); if (r.carte && k % 8 === 0 && !P.ko(r.carte).length) { const g = GM.GAME_BY_ID[r.carte.jeu], s = Object.assign(GM.gameDefaults(g, r.carte.opt.mode), { perso: r.carte }); s[P.cle(g, s)] = 'perso'; const cfg = GM.gameConfig(g, s), J = [0, 1].map((i) => ({ name: 'B', color: '#ffffff', type: 'bot', team: i })), h = new GM.ArcadeHost(GM.ENG[g.id], cfg, J.slice(0, GM.modeOf(g, s).n || 2)); h.cd = 0; for (let i = 0; i < 20; i++) h.update(1 / 30); } n++; } catch (e) { dit(false, `fichier abîmé (${jeu}) : ${e.stack.split('\n').slice(0, 3).join(' | ')}`); if (ko > 8) break; } } dit(n === 4000, `${n} fichiers abîmés lus sans plantage`);
  for (const t of ['', '[]', 'null', '{"multijeux":"carte","jeu":"__proto__","pages":[{}]}', '{"a":1}']) dit(!!P.lire(t).erreur, `texte refusé : ${t || '(vide)'}`);
}
console.log(ko ? `${ko} problème(s)` : 'Tout est bon'); process.exit(ko ? 1 : 0);
