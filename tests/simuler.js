/* Joue chaque jeu jusqu'au bout avec des bots, sans navigateur : node tests/simuler.js [jeu…]
   Vérifie qu'aucune partie ne plante, ne se bloque ou n'envoie d'instantané illisible. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', 'js');
global.window = { GM: {} };
const load = (f) => new Function('window', fs.readFileSync(path.join(root, f), 'utf8') + '\n//# sourceURL=' + f)(global.window);
load('arcade.js'); for (const f of fs.readdirSync(path.join(root, 'jeux')).filter((x) => x.endsWith('.js'))) load('jeux/' + f);
load('cartes-perso.js'); load('games-list.js');
const GM = global.window.GM, only = process.argv.slice(2); let ko = 0;
for (const g of GM.GAMES.concat(GM.CACHES)) {
  const def = GM.ENG[g.id]; if (g.special || (only.length && !only.includes(g.id))) continue;
  if (!def) { console.log('ABSENT', g.id); ko++; continue; }
  for (const mode of g.modes) for (const n of new Set([mode.n || Math.max(2, g.min), mode.n || g.reco, mode.n || Math.min(g.max, 10)])) for (const bot of ['easy', 'hard']) {
    const st = GM.gameDefaults(g, mode.v); st.botLevel = bot; const cfg = GM.gameConfig(g, st), t0 = Date.now();
    const P = Array.from({ length: n }, (_, i) => ({ name: 'Bot ' + (i + 1), color: '#ff4d6d', skin: '', type: 'bot', team: cfg.teams ? GM.autoTeam(cfg.teams, n, i) : 0 }));
    try {
      const h = new GM.ArcadeHost(def, cfg, P); let t = 0, max = 0, lent = 0; if (mode.endless) { for (let k = 0; k < 6000; k++) h.update(1 / 30); h.forceEnd(); } // partie sans fin : on vérifie la fin forcée
      while (!h.g.over && t < 4000) { const a = process.hrtime.bigint(); h.update(1 / 30); lent = Math.max(lent, Number(process.hrtime.bigint() - a) / 1e6); t += 1 / 30; if (Math.round(t * 30) % 15 === 0) { const s = JSON.stringify(h.snapshot(Math.floor(t) % n)); max = Math.max(max, s.length); if (/null/.test(s) && /NaN|Infinity/.test(String(Object.values(h.g.sc)))) throw new Error('score invalide'); } }
      const ok = h.g.over && h.g.sc.every(Number.isFinite); if (!ok) ko++;
      console.log(`${ok ? 'ok ' : 'KO '} ${g.id}/${mode.v} n=${n} ${bot} ${Math.round(t)}s jeu, ${Date.now() - t0}ms calcul, pas max ${lent.toFixed(1)}ms, instantané ${(max / 1000).toFixed(1)}ko, ${h.g.over ? h.g.over.t : 'BLOQUÉ'} [${h.g.sc}]`);
    } catch (e) { ko++; console.log('KO ', g.id, mode.v, n, e.stack.split('\n').slice(0, 4).join(' | ')); }
  }
}
console.log(ko ? `${ko} problème(s)` : 'Tout est bon'); process.exit(ko ? 1 : 0);
