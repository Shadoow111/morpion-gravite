/* Deux navigateurs en vrai réseau : node tests/reseau.js <prive|public|camps|jeux|tournoi|revanche|records|listes> [jeu…]  (serveur local sur le port 8123) */
const { chromium } = require('/home/shadoow/projets/tiktok/node_modules/playwright'), what = process.argv[2], games = process.argv.slice(3);
const ok = (c, t) => { console.log((c ? 'ok   ' : 'RATÉ ') + t); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const errs = [], open = async (name, url) => { const c = await b.newContext({ viewport: { width: 1000, height: what === 'prive' ? 1100 : 640 } }), p = await c.newPage(); p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errs.push(name + ': ' + e.message)); await p.addInitScript((n) => localStorage.setItem('mg-name', n), name); await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { const o = GM.ArcadeHost.prototype.update; GM.ArcadeHost.prototype.update = function (dt) { if (window.FIN && this.cd <= 0) { window.FIN = false; this.g.sc = this.g.sc.map((x, i) => x + i); this.forceEnd(); } return o.call(this, dt); }; })); /* window.FIN : termine la partie */ await p.goto('http://127.0.0.1:8123/' + (url || '')); return p; };
  const wait = (p, f, a) => p.waitForFunction(f, a, { timeout: 25000 }).then(() => true, () => false), vis = (p, id) => wait(p, (i) => { const e = document.getElementById(i); return e && !e.hidden; }, id);
  try {
    if (what === 'public') {
      const g = games[0] || 'raquettes', A = await open('Ana'); await A.waitForTimeout(1500); await A.click(`[data-game="${g}"] .gplay`);
      ok(await wait(A, () => !document.getElementById('lobby').hidden && /publique/.test(document.getElementById('lobbyTitle').textContent)), 'A ouvre la salle publique');
      const B = await open('Ben'); ok(await wait(B, (i) => document.querySelector(`[data-game="${i}"] .gcount b`).textContent === '1', g), 'B voit 1 joueur en attente sur la vignette');
      ok(await A.isHidden('#settingsForm') && await A.isHidden('#lobbyStart'), 'réglages verrouillés');
      await B.click(`[data-game="${g}"] .gplay`); ok(await wait(B, () => /Départ dans/.test(document.getElementById('lobbyMsg').textContent)), 'compte à rebours chez B');
      ok(await vis(A, 'arcade') && await vis(B, 'arcade'), 'départ automatique');
      ok(await wait(B, () => GM.Arcade.state && GM.Arcade.state.last), 'B reçoit la partie');
      const C = await open('Cléo'); await C.waitForTimeout(1500); await C.click(`[data-game="${g}"] .gplay`); ok(await wait(C, () => !document.getElementById('lobby').hidden), 'C ouvre une autre salle, la première étant en jeu');
      await C.click('#lobbySolo'); ok(await vis(C, 'arcade'), 'C joue tout de suite avec des bots');
      await A.close(); ok(await wait(B, () => !document.getElementById('lobby').hidden), 'l’hôte part : B est replacé dans un salon');
    } else if (what === 'camps') {
      // chacun choisit son camp dans une partie publique, sans hôte : node tests/reseau.js camps <jeu> <camp de A> <camp de B>
      const [g = 'cache', ca = '1', cb = '1'] = games, camp = (p, n) => p.evaluate((x) => { const s = GM.Arcade.state; return s.C.P[s.C.me].team === x; }, +n), enJeu = (p) => wait(p, () => GM.Arcade.state && GM.Arcade.state.C.me >= 0 && !document.getElementById("arcade").hidden);
      const A = await open('Ana'); await A.waitForTimeout(1200); await A.click(`[data-game="${g}"] .gplay`); ok(await vis(A, 'campBox'), `${g} : A peut choisir`);
      const B = await open('Ben'); await B.waitForTimeout(1200); await B.click(`[data-game="${g}"] .gplay`); ok(await vis(B, 'campBox'), `${g} : B (invité) peut choisir`);
      ok(await wait(A, () => /Ben/.test(document.getElementById('seatList').textContent)), 'dans la même salle');
      await A.click(`[data-camp="${ca}"]`); await B.click(`[data-camp="${cb}"]`); ok(await wait(A, (c) => { let t = -1; for (const li of document.querySelectorAll('#seatList li')) { if (li.classList.contains('team')) t++; else if (/Ben/.test(li.textContent)) return t === +c; } return false; }, cb), 'A voit le camp choisi par B');
      await B.screenshot({ path: `/tmp/camps-${g}.png` }); await A.click('#lobbySolo'); await B.click('#lobbySolo'); ok(await enJeu(A) && await enJeu(B), 'partie lancée'); const ra = await camp(A, ca), rb = await camp(B, cb);
      if (g === 'souris' && ca === '0' && cb === '0') ok(ra !== rb, 'souris demandée deux fois : une seule l’obtient'); else ok(ra && rb, `camps respectés (A ${ca}, B ${cb})`);
    } else if (what === 'records') {
      // meilleur tour fait chez A : B le reçoit par l'annuaire, le garde, et le passe à C une fois A parti
      const A = await open('Ana'), B = await open('Ben'); await A.waitForTimeout(6000); await A.evaluate(() => {
        const g = GM.GAME_BY_ID.karts, cfg = GM.gameConfig(g, Object.assign(GM.gameDefaults(g, 'chrono'), { map: 'haricot', laps: 2, botLevel: 'hard' })), P = [{ name: 'Ana', color: '#ff0000', type: 'bot', team: 0 }], h = new GM.ArcadeHost(GM.ENG.karts, cfg, P), G = h.g, ch = G.chrono.bind(G), ev = G.ev.bind(G);
        G.chrono = (s) => { P[0].type = 'human'; ch(s); P[0].type = 'bot'; }; G.ev = (s, x, y, d) => { if (s === 'tour') GM.Records.tour(d.k, 'Ana', d.t, d.p || []); ev(s, x, y, d); }; while (!G.over) h.update(1 / 30); });
      const lu = (p) => wait(p, () => { const f = GM.Records.fantome('haricot|1'); return f && f.n === 'Ana' && GM.Records.liste('haricot|1').length === 1; }); ok(await lu(A), 'record gardé chez A'); ok(await lu(B), 'record et fantôme reçus par B'); await B.reload(); await B.waitForTimeout(500); ok(await lu(B), 'B le garde après rechargement'); await A.close(); await B.waitForTimeout(9000); const C = await open('Cléo'); ok(await lu(C), 'A est parti, C le reçoit de B');
    } else if (what === 'revanche') {
      // partie publique à deux : la revanche part quand les deux l'ont demandée
      const g = games[0] || 'raquettes', A = await open('Ana'); await A.waitForTimeout(1200); await A.click(`[data-game="${g}"] .gplay`); ok(await vis(A, 'lobby'), 'A attend'); const B = await open('Ben'); await B.waitForTimeout(1200); await B.click(`[data-game="${g}"] .gplay`);
      ok(await vis(B, 'arcade') && await vis(A, 'arcade'), 'partie lancée'); await A.waitForTimeout(4500); await A.evaluate(() => window.FIN = true); ok(await vis(A, 'aover') && await vis(B, 'aover'), 'fin de partie'); await B.click('#aAgain'); ok(await wait(A, () => /1\/2/.test(document.getElementById('aAgain').textContent)), 'A voit la demande : ' + await A.textContent('#aAgain'));
      ok(/Ben veut une revanche/.test(await A.textContent('#atoasts')), 'annonce chez A'); await A.click('#aAgain'); ok(await wait(B, () => document.getElementById('aover').hidden && GM.Arcade.state.last && !GM.Arcade.state.last.ov) && await A.isHidden('#aover'), 'revanche lancée chez les deux'); ok(await B.evaluate(() => GM.Arcade.state.C.me >= 0), 'Ben rejoue');
    } else {
      const A = await open('Ana'); await A.waitForTimeout(800); await A.click('#createBtn'); ok(await wait(A, () => document.querySelector('#party h2 span')), 'partie privée créée');
      const code = await A.textContent('#party h2 span'); if (what === 'prive') { await A.fill('#pPass', 'secret'); await A.press('#pPass', 'Enter'); }
      const B = await open('Ben', '?join=' + code);
      if (what === 'prive') { ok(await vis(B, 'passBox'), 'mot de passe demandé'); await B.fill('#joinPass', 'faux'); await B.click('#passBtn'); await B.waitForTimeout(700); ok(await B.isHidden('#party'), 'mauvais mot de passe refusé'); await B.fill('#joinPass', 'secret'); await B.click('#passBtn'); }
      ok(await vis(B, 'party'), 'B est dans la partie'); ok(await wait(A, () => document.querySelectorAll('#party .p-list li').length === 2), 'A voit 2 membres');
      if (what === 'tournoi') {
        await B.click('#chatToggle'); await B.fill('#chatInput', 'Coucou Ana !'); await B.press('#chatInput', 'Enter'); ok(await wait(A, () => /Coucou Ana/.test(document.getElementById('chatNotif').textContent)), 'notification du chat chez A'); await A.screenshot({ path: '/tmp/mj/notif.png' });
        await B.click('#chatReacts [data-e="6"]'); ok(await wait(A, () => /Ben/.test(document.getElementById('reacts').textContent)) && await wait(B, () => /Ben/.test(document.getElementById('reacts').textContent)), 'réaction visible chez les deux'); await A.waitForTimeout(500); await A.screenshot({ path: '/tmp/mj/react.png' });
        await A.click('#chatNotif button'); ok(await A.isVisible('#chatPanel'), 'clic sur la notification : chat ouvert'); await A.click('#chatToggle'); await B.click('#chatToggle');
        ok(await B.isHidden('#pTour').catch(() => true) && !(await B.$('#pTour')), 'pas de bouton Tournoi chez l’invité'); await A.click('#pTour'); ok(/2 joueurs/.test(await A.textContent('.tour-n')), 'compte des joueurs'); for (const g of ['taupes', 'taupes', 'hockey', 'murs', 'golf']) await A.click(`[data-g="${g}"]`); await A.click('#tourGo');
        for (let k = 0; k < 5; k++) { ok(await vis(B, 'arcade'), `épreuve ${k + 1} chez B`); await A.waitForTimeout(3600); await A.evaluate(() => { window.FIN = true; }); ok(await wait(B, (n) => !document.getElementById('aover').hidden && new RegExp(n).test(document.getElementById('aTour').textContent), k < 4 ? `après ${k + 1}` : 'final'), 'classement chez B'); if (k === 1) await B.screenshot({ path: '/tmp/mj/tourB.png' }); if (k < 4) { await A.waitForTimeout(1000); await A.click('#aAgain'); await A.waitForTimeout(600); } }
        console.log(await B.innerText('#aTour')); await B.click('#aReplay'); await B.waitForTimeout(400); ok(await B.isVisible('#rejeu'), 'B revoit la partie'); await A.click('#aChange'); await B.waitForTimeout(800); ok(await B.isVisible('#rejeu'), 'l’hôte change de jeu, B garde sa rediffusion'); await B.click('#rejeu .q'); ok(await vis(B, 'hub'), 'puis B rejoint l’accueil');
        await A.click('[data-game="taupes"] .gplay'); await A.click('#lobbyStart'); ok(await vis(B, 'arcade'), 'partie privée'); await A.waitForTimeout(3600); await A.evaluate(() => { window.FIN = true; }); await vis(B, 'aover'); await B.click('#aAgain'); ok(await wait(A, () => /1\/2/.test(document.getElementById('aAgain').textContent)), 'l’hôte voit la demande de revanche'); await A.click('#aAgain'); ok(await wait(B, () => document.getElementById('aover').hidden), 'revanche');
      } else if (what === 'listes') {
        await A.click('[data-game="dessin"] .gplay'); await A.fill('textarea[data-p]', 'Zanzibarov\nKwakwouille\nTrucmuche'); await A.press('textarea[data-p]', 'Tab');
        ok(await wait(B, () => /Tes mots à dessiner\s*3/.test(document.getElementById('settingsView').textContent)), 'B voit seulement le nombre de mots'); ok(!/Zanzibarov/.test(await B.content()), 'aucun mot en clair chez B');
        await A.click('#lobbyStart'); ok(await vis(B, 'arcade'), 'partie lancée'); ok(await wait(B, () => GM.Arcade.state && GM.Arcade.state.cfg.mots === 3), 'réglages reçus par B sans les mots');
      } else if (what === 'prive') {
        await B.click('[data-game="golf"] .gplay'); ok(/Seul l/.test(await B.textContent('#setupMsg')), 'B ne peut pas choisir le jeu');
        await A.click('[data-game="chars"] .gplay'); ok(await vis(B, 'lobby'), 'B suit dans le salon'); await A.click('[data-m="teams"]'); ok(await wait(B, () => document.querySelectorAll('#seatList .team').length >= 2), 'B voit les équipes');
        const team = () => B.evaluate(() => { let t = -1; for (const li of document.querySelectorAll('#seatList li')) { if (li.classList.contains('team')) t = +li.dataset.team; else if (/Ben/.test(li.textContent)) return t; } }), t0 = await team();
        await A.dragAndDrop('#seatList .seat:has-text("Ben")', `#seatList .team[data-team="${1 - t0}"]`, { sourcePosition: { x: 60, y: 20 } }); await A.waitForTimeout(500); ok(await team() === 1 - t0, 'glisser Ben vers l’autre équipe');
        await A.dragAndDrop('#seatList .seat:has-text("Ben")', '#specList', { sourcePosition: { x: 60, y: 20 } }); ok(await wait(B, () => /Ben/.test(document.getElementById('specList').textContent)), 'glisser Ben vers les spectateurs');
        await A.click('#lobbyStart'); ok(await wait(B, () => GM.Arcade.state && GM.Arcade.state.last), 'spectateur : B voit la partie'); await A.click('#aRoom');
        await A.keyboard.press('Escape'); await A.evaluate(() => { GM.App.closeModal(); document.activeElement.blur(); }); for (const k of ['Up', 'Up', 'Down', 'Down', 'Left', 'Right', 'Left', 'Right']) await A.keyboard.press('Arrow' + k); await A.waitForTimeout(200); ok(await A.isVisible('#aAdmin'), 'code Konami'); await A.click('#aAdmin'); await A.waitForTimeout(200); await A.click('#admOk');
        await A.evaluate(() => document.getElementById('aChange').click()); ok(await vis(B, 'party'), 'changer de jeu ramène tout le monde à l’accueil');
        await A.click('[data-game="gravity-tictactoe"] .gplay'); ok(await vis(B, 'lobbyMorpion'), 'morpion : B suit'); await A.click('#lobbyStartM'); ok(await vis(B, 'game'), 'morpion lancé'); await A.click('#quitBtn'); await A.waitForTimeout(300);
      } else if (what === 'actions') {
        const go = async (g) => { await A.click(`[data-game="${g}"] .gplay`); await vis(B, 'lobby'); await A.selectOption('#count', '2').catch(() => {}); await A.waitForTimeout(250); await A.click('#lobbyStart'); await wait(B, () => GM.Arcade.state && GM.Arcade.state.last); }, back = async () => { await A.evaluate(() => document.getElementById('aChange').click()); await vis(B, 'party'); };
        const st = (p) => p.evaluate(() => { const s = GM.Arcade.state, v = s.C.snap; return { me: s.C.me, tu: v.tu, g: v.g, sc: v.sc, cam: s.C.cam }; });
        if (games[0] === '1') {
        await go('dessin'); await A.waitForTimeout(400); let d = (await st(A)).me === (await st(A)).tu ? A : B, e = d === A ? B : A; await d.click('.gb-choix button'); await d.waitForTimeout(500); const word = (await st(d)).g.w, hid = (await st(e)).g.w; ok(hid !== word && /_/.test(hid), 'dessin : le mot est caché au devineur');
        const c = (await st(d)).cam; await d.mouse.move(c.x + 200 * c.s, c.y + 200 * c.s); await d.mouse.down(); for (let k = 1; k < 20; k++) await d.mouse.move(c.x + (200 + k * 20) * c.s, c.y + (200 + k * 9) * c.s); await d.mouse.up(); ok(await wait(e, () => GM.Arcade.state.C.snap.g.n > 12), 'dessin : le trait arrive chez l’autre'); await e.fill('.gb-cote input', word); await e.press('.gb-cote input', 'Enter'); ok(await wait(d, () => GM.Arcade.state.C.snap.sc.some((x) => x > 50)), 'dessin : bonne réponse comptée'); await back();
        await go('dactylo'); await wait(B, () => GM.Arcade.state.C.snap.g.ph === 'jeu'); await B.waitForTimeout(200); const tx = (await st(B)).g.x; await B.type('.dt input', tx.toLowerCase(), { delay: 45 }); ok(await wait(A, () => GM.Arcade.state.C.snap.g.p.some((x) => x === 1)), 'dactylo : texte tapé reconnu jusqu’au bout'); await back();
        } else {
        await go('echecs'); await A.waitForTimeout(300); const W = (await st(A)).me === 0 ? A : B, z = (await st(W)).cam, sq = async (x, y) => { await W.mouse.click(z.x + (x + 0.5) * 100 * z.s, z.y + (y + 0.5) * 100 * z.s); await W.waitForTimeout(150); }; await sq(4, 6); await sq(4, 4); ok(await wait(W === A ? B : A, () => GM.Arcade.state.C.snap.g.b[36] === 'P'), 'échecs : e2-e4 vu par l’adversaire'); await back();
        await go('huit'); await A.waitForTimeout(300); const T = (await st(A)).me === (await st(A)).tu ? A : B, n0 = (await st(T)).g.n[(await st(T)).me]; const pl = T.locator('.ht-h .cj:not([disabled])'); if (await pl.count()) { await pl.first().click(); if (await T.locator('.ht-f button').count()) await T.locator('.ht-f button').first().click(); } else await T.click('#htP'); ok(await wait(T, (n) => { const s = GM.Arcade.state.C; return s.snap.g.n[s.me] !== n; }, n0), 'huit : carte jouée ou piochée'); const o = await st(T === A ? B : A); ok(o.g.all === null && o.g.h.length === o.g.n[o.me], 'huit : la main des autres reste secrète'); await back();
        for (const [g, sel] of [['reversi', null], ['quiz', '.qz-r button'], ['paires', null], ['phrases', null]]) {
          await go(g); await A.waitForTimeout(500);
          if (g === 'quiz') { await B.click(sel); ok(await wait(B, () => GM.Arcade.state.C.snap.g.me >= 0 || GM.Arcade.state.C.snap.g.ph === 'r'), 'quiz : réponse enregistrée'); }
          else if (g === 'phrases') { const j = (await st(A)).me === (await st(A)).tu ? A : B, x = j === A ? B : A; const bot = (await st(j)).me !== (await st(j)).tu; /* le juge, tiré au sort, peut être le bot */ await x.click('.main .blanche >> nth=0'); if (bot) await j.click('.main .blanche >> nth=0'); else { await wait(j, () => GM.Arcade.state.C.snap.g.ph === 'juge'); await j.click('.props .blanche >> nth=0'); } ok(await wait(x, () => GM.Arcade.state.C.snap.sc.some((q) => q > 0)), 'phrases : le juge désigne la gagnante'); }
          else { const X = (await st(A)).me === (await st(A)).tu ? A : B, s = await st(X), q = g === 'reversi' ? s.g.m[0] : 0, n = g === 'reversi' ? 8 : s.g.w, u = g === 'reversi' ? 100 : 104; await X.mouse.click(s.cam.x + (q % n + 0.5) * u * s.cam.s, s.cam.y + (Math.floor(q / n) + 0.5) * u * s.cam.s); ok(await wait(X === A ? B : A, (r) => { const v = GM.Arcade.state.C.snap.g; return r ? v.l >= 0 : v.c.some((z) => z >= 0); }, g === 'reversi'), g + ' : le clic joue le coup'); }
          await back();
        }
        await go('des'); await A.waitForTimeout(300); const Y = (await st(A)).me === (await st(A)).tu ? A : B; await Y.click('#deR'); await Y.waitForTimeout(400); await Y.click('.de-d button >> nth=0'); await Y.waitForTimeout(300); const f0 = (await st(Y)).g.d[0]; await Y.click('#deR'); await Y.waitForTimeout(400); ok((await st(Y)).g.d[0] === f0, 'dés : le dé gardé ne bouge pas'); await Y.click('[data-p="12"]'); ok(await wait(Y === A ? B : A, () => GM.Arcade.state.C.snap.g.g.some((x) => x[12] > 0)), 'dés : case remplie');
        }
      } else for (const g of games) {
        await A.click(`[data-game="${g}"] .gplay`); await vis(B, 'lobby'); await A.waitForTimeout(200); await A.click('#lobbyStart'); const r = await wait(B, () => GM.Arcade.state && GM.Arcade.state.last && GM.Arcade.state.C.me >= 0);
        await B.waitForTimeout(3600); await B.mouse.move(500, 320); await B.mouse.click(520, 330); await B.keyboard.down('KeyD'); await B.waitForTimeout(900); await B.keyboard.up('KeyD'); const n = errs.length; ok(r && !n, `${g} à deux en réseau ${errs.splice(0).join(' | ')}`);
        await A.evaluate(() => { if (document.pointerLockElement) document.exitPointerLock(); document.getElementById('aChange').click(); }); await vis(B, 'party');
      }
    }
  } catch (e) { ok(false, e.message.split('\n')[0]); }
  if (errs.length) ok(false, [...new Set(errs)].join(' | ')); await b.close();
})();
