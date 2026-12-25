/* L'hôte change, on perd la connexion, on recharge : node tests/hote.js <transmettre|claim|brutal|recharge|invite|salon|publique|morpion> [jeu]  (serveur local sur le port 8123) */
const { chromium } = require('/home/shadoow/projets/tiktok/node_modules/playwright'), what = process.argv[2], jeu = process.argv[3] || 'raquettes';
const ok = (c, t) => { console.log((c ? 'ok   ' : 'RATÉ ') + what + ' : ' + t); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }), errs = [];
  const open = async (nom, url, tel) => { const c = await b.newContext(Object.assign({ viewport: { width: 1000, height: 700 } }, tel && { viewport: tel, hasTouch: true, isMobile: true })), p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(nom + ': ' + e.message)); p.on('console', (m) => { if (/^(warning|error)$/.test(m.type()) && !/WebGL|GPU|fonts|Failed to load/.test(m.text())) console.log('   ', nom, m.text().slice(0, 200)); }); await p.addInitScript((n) => { if (!localStorage.getItem('mg-name')) localStorage.setItem('mg-name', n); addEventListener('DOMContentLoaded', () => { const o = GM.ArcadeHost.prototype.update; GM.ArcadeHost.prototype.update = function (dt) { window.JEU = this.g; window.HOTE = this; if (window.FIN) { window.FIN = false; this.cd = 0; this.g.finish(); } return o.call(this, dt); }; }); }, nom); await p.goto('http://localhost:8123/' + (url || '')); return p; };
  const wait = (p, f, a, t) => p.waitForFunction(f, a, { timeout: t || 25000 }).then(() => true, () => false), txt = (p, s) => p.evaluate((x) => (document.querySelector(x) || {}).textContent || '', s);
  const suit = (p) => wait(p, () => !document.getElementById('arcade').hidden && GM.Arcade.state && GM.Arcade.state.last && document.getElementById('relais').hidden), dernier = (p) => p.evaluate(() => GM.Arcade.state.last && GM.Arcade.state.last.q), noms = (p) => p.evaluate(() => GM.Arcade.state.C.P.map((x) => x.name + (x.type === 'bot' ? '*' : '')).join());
  const bouge = async (p) => { const a = await p.evaluate(() => JSON.stringify(GM.Arcade.state.last)); await p.waitForTimeout(4500); return a !== await p.evaluate(() => JSON.stringify(GM.Arcade.state.last)); };
  try {
    if (what === 'publique') {
      const A = await open('Ana'); await A.waitForTimeout(1500); await A.click(`[data-game="${jeu}"] .gplay`); await wait(A, () => !document.getElementById('lobby').hidden); const B = await open('Ben'); await B.waitForTimeout(1000); await B.click(`[data-game="${jeu}"] .gplay`);
      ok(await wait(A, () => !document.getElementById('arcade').hidden, 0, 40000) && await suit(B), 'partie à deux'); const s = await A.evaluate(() => { JEU.sc[0] = 3; return JEU.sc.join(); }); await B.waitForTimeout(600); await A.click('#aQuit');
      ok(await wait(B, () => window.JEU && !document.getElementById('arcade').hidden, 0, 20000), 'l’hôte quitte : Ben devient l’hôte sans rien faire'); ok(await B.evaluate(() => JEU.sc[0]) >= 3 && s, 'score gardé'); ok(await wait(B, () => HOTE.players.some((p) => p.type === 'bot')), 'un bot remplace Ana');
      return;
    }
    const A = await open('Ana'); await A.click('#createBtn'); await wait(A, () => /^[A-Z0-9]{5}$/.test((document.querySelector('#party h2 span') || {}).textContent)); const code = await txt(A, '#party h2 span');
    const B = await open('Ben', '?join=' + code), C = await open('Cléo', '?join=' + code); ok(await wait(A, () => document.querySelectorAll('.p-list li').length === 3), 'trois joueurs dans ' + code);
    if (what === 'salon') {
      await A.click(`[data-game="${jeu}"] .gplay`); await wait(B, () => !document.getElementById('lobby').hidden); await A.fill('#roomPass', 'secret'); await A.press('#roomPass', 'Tab'); await A.waitForTimeout(500);
      await B.reload(); ok(await wait(B, () => !document.getElementById('lobby').hidden && /Ben/.test(document.getElementById('seatList').textContent)), 'Ben recharge : de retour au salon sans redonner le mot de passe'); ok(!/Ben 2/.test(await txt(A, '#seatList')), 'pas de double');
      await A.click('#lobbyBack'); await A.click('#partir [data-id]:nth-child(1)'); ok(await wait(B, () => !document.getElementById('settingsForm').hidden || 0) || await wait(C, () => !document.getElementById('settingsForm').hidden), 'le salon a un nouvel hôte'); const H = await B.evaluate(() => !document.getElementById('settingsForm').hidden) ? B : C, I = H === B ? C : B;
      ok(await wait(I, () => document.getElementById('relais').hidden && /Hôte : (Ben|Cléo)/.test(document.getElementById('lobbySub').textContent)), 'l’autre suit'); ok(await wait(H, () => /Ben/.test(document.getElementById('seatList').textContent) && /Cléo/.test(document.getElementById('seatList').textContent)), 'chacun a sa place'); await H.click('#lobbyStart'); ok(await suit(I), 'le nouvel hôte lance la partie');
      return;
    }
    if (what === 'morpion') {
      const G = (p) => p.evaluate(() => [...document.querySelectorAll('#chips .chip')].map((x) => x.querySelector('.nm').textContent + (/🤖/.test(x.textContent) ? '*' : '')).join()), vu = (p) => wait(p, () => !document.getElementById('game').hidden && document.getElementById('relais').hidden && document.querySelector('#chips .chip'));
      await A.click('[data-game="gravity-tictactoe"] .gplay'); await wait(A, () => !document.getElementById('lobbyMorpion').hidden); await A.click('#lobbyStartM'); ok(await vu(B) && await vu(C), 'partie lancée'); await A.waitForTimeout(1500); await A.click('#quitBtn'); await A.click('#partir [data-id]:has-text("Ben")');
      ok(await wait(B, () => !document.getElementById('roomBtn').hidden && !document.getElementById('game').hidden), 'Ben héberge'); await C.waitForTimeout(1500); ok(await vu(C) && /Ana.*\*/.test(await G(C)) && /Cléo[^,]*toi/.test(await G(C)), 'Cléo suit : ' + await G(C));
      await B.reload(); ok(await vu(B) && await vu(C) && await wait(B, () => !document.getElementById('roomBtn').hidden), 'Ben recharge et héberge encore : ' + await G(B)); await C.reload(); ok(await vu(C) && await wait(C, () => /toi/.test(document.getElementById('chips').textContent)), 'Cléo recharge : ' + await G(C)); return;
    }
    await A.click(`[data-game="${jeu}"] .gplay`); if (jeu === 'raquettes') await A.click('[data-m="double"]'); await A.click('#lobbyStart'); ok(await suit(B) && await suit(C), 'partie lancée'); await A.waitForTimeout(3500);
    await A.evaluate(() => { JEU.sc[0] = 2; }); const avant = await noms(B), moi = (p) => p.evaluate(() => GM.Arcade.state.C.me), mB = await moi(B), mC = await moi(C); await A.waitForTimeout(6000);
    if (what === 'transmettre' || what === 'claim') {
      await A.click('#aQuit'); ok(await A.isVisible('#partir'), 'l’hôte est prévenu avant de partir'); await A.click('#parNon'); ok(await A.isHidden('#modal') && await bouge(B), 'annuler : la partie continue');
      await A.click('#aQuit'); let N = B, S = C;
      if (what === 'claim') { await A.click('#parClaim'); ok(await wait(B, () => /Claim/.test(document.getElementById('relais').textContent)) && await wait(C, () => /Claim/.test(document.getElementById('relais').textContent)), 'bouton Claim chez les deux'); await C.screenshot({ path: '/tmp/claim.png' }); await C.click('#relais .big'); N = C; S = B; }
      else { await A.screenshot({ path: '/tmp/partir.png' }); await A.click('#partir [data-id]:has-text("Ben")'); }
      const t = Date.now(); ok(await wait(N, () => window.JEU && !document.getElementById('arcade').hidden && document.getElementById('relais').hidden), 'nouvel hôte en ' + (Date.now() - t) + ' ms'); ok(await suit(S) && await bouge(S), 'l’autre invité suit, la partie avance (' + (Date.now() - t) + ' ms)');
      ok(await N.evaluate(() => JEU.sc[0]) >= 2, 'score gardé'); ok(await moi(S) === (S === B ? mB : mC) && await moi(N) === (N === B ? mB : mC), 'chacun garde sa place'); ok(await wait(S, () => GM.Arcade.state.C.P.some((p) => p.name === 'Ana' && p.type === 'bot')), 'un bot joue pour Ana : ' + avant + ' → ' + await noms(S));
      ok(await A.isVisible('#hub') && new RegExp(code).test(await txt(A, '#setupMsg')), 'Ana est à l’accueil : ' + await txt(A, '#setupMsg'));
      await A.fill('#joinCode', code); await A.click('#joinForm button'); ok(await suit(A) && !/Ana\*/.test(await noms(A)) && await moi(A) >= 0, 'Ana revient et reprend sa place'); await N.evaluate(() => { window.FIN = true; }); ok(await wait(S, () => !document.getElementById('aover').hidden), 'fin de partie chez tous'); await N.click('#aAgain'); ok(await wait(S, () => document.getElementById('aover').hidden) && await suit(A), 'le nouvel hôte relance');
    } else if (what === 'brutal') {
      await A.context().close(); ok(await wait(B, () => /perdue/.test(document.getElementById('relais').textContent)), 'Ben voit la coupure'); ok(await wait(B, () => /Claim/.test(document.getElementById('relais').textContent)) && await wait(C, () => /Claim/.test(document.getElementById('relais').textContent)), 'Claim proposé');
      const t = Date.now(); await Promise.all([B.click('#relais .big'), C.click('#relais .big')]); const q = await Promise.race([wait(B, () => window.JEU && document.getElementById('relais').hidden, 0, 40000).then((x) => x && B), wait(C, () => window.JEU && document.getElementById('relais').hidden, 0, 40000).then((x) => x && C)]); ok(!!q, 'les deux appuient en même temps, un seul gagne (' + (Date.now() - t) + ' ms)'); const S = q === B ? C : B;
      ok(await suit(S) && await bouge(S), 'l’autre suit la partie (' + (Date.now() - t) + ' ms)'); ok(!(await S.evaluate(() => !!window.JEU)), 'un seul hôte'); ok(await q.evaluate(() => JEU.sc[0]) >= 2, 'score repris de la copie');
    } else if (what === 'recharge') {
      const t = Date.now(); await A.reload(); ok(await wait(A, () => window.JEU && !document.getElementById('arcade').hidden && document.getElementById('relais').hidden), 'l’hôte recharge : sa partie revient (' + (Date.now() - t) + ' ms)'); ok(await suit(B) && await suit(C) && await bouge(B), 'les invités sont reconnectés (' + (Date.now() - t) + ' ms)');
      ok(await A.evaluate(() => JEU.sc[0]) >= 2 && await noms(B) === avant && await moi(B) === mB && await moi(C) === mC, 'mêmes scores, mêmes places : ' + await noms(B));
    } else if (what === 'invite') {
      await B.reload(); ok(await suit(B) && await moi(B) === mB, 'Ben recharge et reprend sa place'); ok(await noms(C) === avant, 'aucun bot n’a pris sa place : ' + await noms(C)); await C.context().setOffline(true); await C.evaluate(() => { for (const c of [1]) GM.Net.couper && GM.Net.couper(c); });
      await C.close(); ok(await wait(A, () => HOTE.players.some((p) => p.type === 'bot' && p.name === 'Cléo'), 0, 30000), 'Cléo ferme l’onglet : un bot la remplace après quelques secondes'); 
    }
  } catch (e) { ok(false, e.message.split('\n').slice(0, 3).join(' ')); }
  finally { ok(!errs.length, 'aucune erreur : ' + errs.join(' | ')); await b.close(); }
})();
