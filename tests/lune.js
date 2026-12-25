/* Règles des personnages de Lune Rousse et parties complètes des scénarios : node tests/lune.js [parties par cas] */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', 'js');
global.window = { GM: {} };
const load = (f) => new Function('window', fs.readFileSync(path.join(root, f), 'utf8') + '\n//# sourceURL=' + f)(global.window);
load('arcade.js'); for (const f of fs.readdirSync(path.join(root, 'jeux')).filter((x) => x.endsWith('.js'))) load('jeux/' + f);
load('cartes-perso.js'); load('games-list.js');
const GM = global.window.GM, LG = GM.LG, jeu = GM.GAMES.find((g) => g.id === 'loupgarou'), fois = +process.argv[2] || 12; let ko = 0;
const ok = (c, t) => { console.log((c ? 'ok   ' : 'RATÉ ') + t); if (!c) ko++; };
const hote = (n, st, type) => { const s = Object.assign(GM.gameDefaults(jeu, 'role'), st); return new GM.ArcadeHost(GM.ENG.loupgarou, GM.gameConfig(jeu, s), Array.from({ length: n }, (_, i) => ({ name: 'J' + i, color: '#f00', skin: '', type: type || 'human', team: 0 }))); };
/** Partie d'humains immobiles avec ces cartes, dans cet ordre de places. */
const table = (roles, st) => { const o = {}; roles.forEach((r) => { o[r] = (o[r] || 0) + 1; }); const g = hote(roles.length, Object.assign({ compo: LG.ecrire(o), maire: false }, st)).g; g.role = roles.slice(); g.debut = roles.slice(); g.coucher(); return g; };
const passe = (g, stop) => { for (let i = 0; i < 4000 && !g.over && !stop(g); i++) g.step(0.1); return stop(g); }, q = (g, i, k) => passe(g, (x) => x.q[i].length && x.q[i][0].k === k), ph = (g, p) => passe(g, (x) => x.ph === p);
const L = 'loup', V = 'villageois'; let g;

g = table(['mere', 'voyante', V, V, V, L]); q(g, 1, 'voyante'); g.repond(1, 'voyante', [0]); ok(g.sait[1][0] === 'mere', 'la Voyante reconnaît la Louve des Brumes'); q(g, 0, 'loups'); g.repond(0, 'loups', [2]); g.repond(5, 'loups', [2]); q(g, 0, 'mere'); g.repond(0, 'mere', [1]);
ok(g.role[1] === V && /perds ton pouvoir/.test(g.notes[1].join()), 'Louve des Brumes : la cible perd son pouvoir et le sait'); ph(g, 'aube'); ok(!g.vie[2] && g.vie[1], 'la meute dévore toujours sa victime'); g.nuit = 2; ok(!(g.nuit = 3, g.qui('mere').length), 'Louve des Brumes : plus rien après la deuxième nuit');
g = table(['mere', 'voyante', V, V, V, L], { nuits: 'ordre' }); g.eteint.push([1, 'voyante']); g.role[1] = V; g.pas = [['voyante'], ['loups', 'fille']]; g.etape(); ok(g.ks[0] === 'voyante' && !g.q[1].length, 'un pouvoir perdu est appelé quand même : la table n’apprend rien');

g = table([L, 'cire', V, V, V, V]); q(g, 0, 'loups'); g.repond(0, 'loups', [1]); ph(g, 'aube'); ok(g.vie[1] && g.choc[1] && g.view(3).p[1].r === 'cire', 'Cirier : le double encaisse, tout le monde le voit'); ok(/choc/.test(g.muet(1)) && g.electeurs().includes(1), 'Cirier : muet au chat, mais il vote'); g.repli(); g.coucher(); q(g, 0, 'loups'); g.repond(0, 'loups', [1]); ph(g, 'aube'); ok(!g.vie[1], 'Cirier : la deuxième attaque le tue');

g = table([L, 'fouine', V, V, V, V]); q(g, 1, 'fouine'); g.repond(1, 'fouine', [2]); ok(g.q[1].length === 1 && !g.q[1][0].cib.includes(2), 'Fouine : elle continue, sans revoir la même maison'); g.repond(1, 'fouine', []); ok(!g.q[1].length && g.vie[1] && !g.qui('fouine').length, 'Fouine : elle s’arrête, une seule nuit');
g = table([L, 'fouine', V, V, V, V]); q(g, 1, 'fouine'); g.repond(1, 'fouine', [0]); ok(!g.q[1].length, 'Fouine : un loup arrête la visite'); ph(g, 'aube'); ok(!g.vie[1], 'Fouine : elle en meurt');

g = table([L, L, 'forgeron', V, V, V, V]); q(g, 0, 'loups'); g.repond(0, 'loups', [2]); g.repond(1, 'loups', [2]); ph(g, 'choix'); ok(g.view(2).q.cib.join() === '0,1' && !g.view(3).q, 'Forgeron : lui seul voit les loups'); g.repond(2, 'forge', [1]); ok(!g.vie[1] && g.vie[0], 'Forgeron : il emporte le loup choisi');
g = table([L, L, 'forgeron', V, V, V, V]); g.juger(2, 'nuit'); g.repli(); ok(!g.vie[2] && g.ph === 'nuit', 'Forgeron : pas de riposte contre le village');

g = table([L, 'masques', V, V, V, V]); ok(g.troupe.length === 3 && new Set(g.troupe).size === 3, 'Saltimbanque : trois masques différents'); g.troupe = ['voyante', 'juge', 'ours']; g.pas = [['masques'], ['voyante'], ['loups']]; g.etape(); g.repond(1, 'masques', [], 0); g.pasMin = 0; q(g, 1, 'voyante'); g.repond(1, 'voyante', [0]); ok(g.sait[1][0] === L && !g.troupe.includes('voyante'), 'Saltimbanque : le pouvoir sert, le masque disparaît'); g.coucher(); ok(!g.masque[1] && !g.a('voyante').length, 'Saltimbanque : le masque tombe à la nuit suivante');

g = table([L, L, 'apprentie', V, V, V, V]); g.juger(0, 'nuit'); let v = g.view(3); ok(g.ph === 'choix' && v.ag[0] === -1 && !v.q && g.view(2).q.x === 0, 'Apprentie : elle décide sans être désignée'); g.repond(2, 'apprentie', [], 1); ok(g.role[2] === L && !g.vie[0] && g.montre[0] === 'apprentie' && g.camp(0) === 'loups' && g.camp(2) === 'loups', 'Apprentie : elle devient loup, le condamné garde son camp'); g.repli(); ok(!g.over && g.ph === 'nuit' && g.qui('loups').includes(2), 'Apprentie : elle chasse la nuit suivante');
g = table([L, 'idiot', 'apprentie', V, V, V]); g.juger(1, 'nuit'); g.repond(2, 'apprentie', [], 0); ok(g.vie[1] && g.votePlus[1], 'Apprentie : si elle refuse, le Bouffon est gracié'); g = table([L, L, 'apprentie', V, V, V, V]); g.vie[2] = false; g.juger(3, 'nuit'); ok(g.ph === 'choix' && g.agit === -1, 'Apprentie morte : la même attente'); ok(ph(g, 'aube') && !g.vie[3], '… puis le condamné est éliminé');
g = table([L, L, 'apprentie', V, V, V, V]); g.juger(3, 'nuit'); g.P[2].out = true; g.drop(2); ok(g.ph === 'aube' && !g.vie[3], 'Apprentie déconnectée : la partie continue');

ok(jeu.params[0].t === 'c' && GM.cleanParam(jeu.params[0], '@foire') === '@foire' && GM.cleanParam(jeu.params[0], '@constructor') === '' && GM.cleanParam(jeu.params[0], '@rien') === '', 'réglage de scénario nettoyé');
for (const id in LG.SCEN) { const mal = []; for (let n = 4; n <= 18; n++) { const b = LG.bilan({ compo: '@' + id }, n); if (!b.ok) mal.push(n); } ok(!mal.length, `scénario ${id} : bon compte de 4 à 18 joueurs ${mal}`); }
const cas = Object.keys(LG.SCEN).map((x) => '@' + x).concat('loup:2,infect,grand,mere,cire,fouine,forgeron,masques,apprentie,voleur,jumeaux,cupidon,enfant,ange,villageois:2');
for (const compo of cas) { const r = {}; let bloque = 0, planté = ''; for (const n of [4, 6, 9, 12, 15, 18]) for (const nuits of ['ensemble', 'ordre']) for (let k = 0; k < fois; k++) { try { const h = hote(n, { compo, nuits, reveler: k % 2 === 0, egalite: ['second', 'maire', 'personne'][k % 3] }, 'bot'); let t = 0; while (!h.g.over && t < 6000) { h.update(1 / 10); t += 0.1; if (Math.round(t * 10) % 50 === 0) { if (k === 1 && t > 40 && Math.random() < 0.02) { const i = Math.floor(Math.random() * n); if (!h.g.P[i].out) { h.g.P[i].out = true; h.g.drop(i); } } JSON.stringify(h.snapshot(Math.floor(t) % n)); } } if (!h.g.over) bloque++; else { const w = /loups-garous ont/.test(h.g.over.t) ? 'loups' : /village gagne/.test(h.g.over.t) ? 'village' : 'autre'; r[w] = (r[w] || 0) + 1; } } catch (e) { planté = e.stack.split('\n').slice(0, 3).join(' | '); } }
  ok(!bloque && !planté, `parties ${compo.slice(0, 40)} : ${JSON.stringify(r)} ${bloque ? bloque + ' bloquées' : ''} ${planté}`); }
console.log(ko ? `${ko} problème(s)` : 'Tout est bon'); process.exit(ko ? 1 : 0);
