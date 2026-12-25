/* Fige chaque partie en route, la rouvre comme chez un nouvel hôte, et va jusqu'au bout : node tests/etat.js [jeu…] */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', 'js');
global.window = { GM: {} };
const load = (f) => new Function('window', fs.readFileSync(path.join(root, f), 'utf8') + '\n//# sourceURL=' + f)(global.window);
for (const f of ['physics.js', 'powers.js', 'game.js', 'arcade.js']) load(f); for (const f of fs.readdirSync(path.join(root, 'jeux')).filter((x) => x.endsWith('.js'))) load('jeux/' + f);
load('cartes-perso.js'); load('games-list.js'); load('etat.js');
const GM = global.window.GM, only = process.argv.slice(2); let ko = 0; const dit = (c, t) => { if (!c) { ko++; console.log('KO  ' + t); } };
const passe = (f) => JSON.parse(JSON.stringify(f)); // comme à travers le réseau
for (const g of GM.GAMES.concat(GM.CACHES)) {
  if (only.length && !only.includes(g.id)) continue;
  if (g.special) {
    const P = [0, 1, 2].map((i) => ({ name: 'B' + i, color: '#ff4d6d', type: 'bot', sym: i })), h = new GM.Game({ cols: 8, rows: 6, winCount: 5, winMode: 'group', powersOn: true, powers: GM.POWERS.map((p) => p.id), boxChance: 1, maxBoxes: 2, maxInv: 3, gravity: 28, friction: 0.3, botLevel: 'easy', players: P });
    let t = 0; const va = (x, s) => { const f = Date.now() + 8000; for (let k = 0; k < s * 60 && x.phase !== 'over' && Date.now() < f; k++) { x.botAt = Math.min(x.botAt, performance.now()); x.update(1 / 60); t++; } };
    va(h, 12); const f = GM.Etat.figer(h), r = GM.Etat.rouvrir(g.id, passe(f)); dit(r.world.bodies.length === h.world.bodies.length && r.turn === h.turn, 'morpion : état différent'); dit(GM.Etat.figer(r).x.length > 100, 'morpion'); va(r, 600); dit(r.phase === 'over' || t > 3000, 'morpion : bloqué'); console.log(`ok  morpion ${h.world.bodies.length} pions, ${(f.x.length / 1000).toFixed(1)}ko, fin ${r.phase}`); continue;
  }
  for (const mode of g.modes) for (const quand of [0.2, 9, 47]) {
    const def = GM.ENG[g.id], n = mode.n || Math.min(g.max, 6), cfg = GM.gameConfig(g, GM.gameDefaults(g, mode.v)), P = Array.from({ length: n }, (_, i) => ({ name: 'Bot ' + (i + 1), color: '#ff4d6d', skin: '', type: 'bot', team: cfg.teams ? GM.autoTeam(cfg.teams, n, i) : 0 })), nom = `${g.id}/${mode.v} à ${quand}s`;
    try {
      const h = new GM.ArcadeHost(def, cfg, P); if (quand > 1) h.cd = 0; for (let t = 0; t < quand && !h.g.over; t += 1 / 30) h.update(1 / 30);
      const vues = (x) => JSON.stringify(P.map((_, i) => x.snapshot(i))), a = vues(h), t0 = process.hrtime.bigint(), f = GM.Etat.figer(h), ms = Number(process.hrtime.bigint() - t0) / 1e6, r = GM.Etat.rouvrir(g.id, passe(f));
      const b = vues(r); if (a !== b && vues(h) === a) dit(false, `${nom} : vue différente après réouverture`); dit(r.g.P === r.players, nom + ' : joueurs détachés');
      const c = GM.Etat.figer(r).x; if (c !== f.x && g.id !== 'cuisine') dit(false, `${nom} : état différent`);
      let t = 0; while (!r.g.over && t < 4000 && !mode.endless) { r.update(1 / 30); t += 1 / 30; } dit(r.g.over || mode.endless, nom + ' : bloqué après réouverture'); dit(r.g.sc.every(Number.isFinite), nom + ' : score');
      if (quand === 9) console.log(`..  ${nom} ${(f.x.length / 1000).toFixed(1)}ko, figé en ${ms.toFixed(1)}ms`);
    } catch (e) { ko++; console.log('KO  ' + nom, e.stack.split('\n').slice(0, 4).join(' | ')); }
  }
}
console.log(ko ? `${ko} problème(s)` : 'Tout est bon'); process.exit(ko ? 1 : 0);
