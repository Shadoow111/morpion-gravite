/* Deux navigateurs en vrai réseau : node tests/reseau.js <prive|public|jeux> [jeu…]  (serveur local sur le port 8123) */
const { chromium } = require('/home/shadoow/projets/tiktok/node_modules/playwright'), what = process.argv[2], games = process.argv.slice(3);
const ok = (c, t) => { console.log((c ? 'ok   ' : 'RATÉ ') + t); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const errs = [], open = async (name, url) => { const c = await b.newContext({ viewport: { width: 1000, height: what === 'prive' ? 1100 : 640 } }), p = await c.newPage(); p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errs.push(name + ': ' + e.message)); await p.addInitScript((n) => localStorage.setItem('mg-name', n), name); await p.goto('http://127.0.0.1:8123/' + (url || '')); return p; };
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
    } else {
      const A = await open('Ana'); await A.waitForTimeout(800); await A.click('#createBtn'); ok(await wait(A, () => document.querySelector('#party h2 span')), 'partie privée créée');
      const code = await A.textContent('#party h2 span'); if (what === 'prive') { await A.fill('#pPass', 'secret'); await A.press('#pPass', 'Enter'); }
      const B = await open('Ben', '?join=' + code);
      if (what === 'prive') { ok(await vis(B, 'passBox'), 'mot de passe demandé'); await B.fill('#joinPass', 'faux'); await B.click('#passBtn'); await B.waitForTimeout(700); ok(await B.isHidden('#party'), 'mauvais mot de passe refusé'); await B.fill('#joinPass', 'secret'); await B.click('#passBtn'); }
      ok(await vis(B, 'party'), 'B est dans la partie'); ok(await wait(A, () => document.querySelectorAll('#party .p-list li').length === 2), 'A voit 2 membres');
      if (what === 'prive') {
        await B.click('[data-game="golf"] .gplay'); ok(/Seul l/.test(await B.textContent('#setupMsg')), 'B ne peut pas choisir le jeu');
        await A.click('[data-game="chars"] .gplay'); ok(await vis(B, 'lobby'), 'B suit dans le salon'); await A.click('[data-m="teams"]'); ok(await wait(B, () => document.querySelectorAll('#seatList .team').length >= 2), 'B voit les équipes');
        const team = () => B.evaluate(() => { let t = -1; for (const li of document.querySelectorAll('#seatList li')) { if (li.classList.contains('team')) t = +li.dataset.team; else if (/Ben/.test(li.textContent)) return t; } }), t0 = await team();
        await A.dragAndDrop('#seatList .seat:has-text("Ben")', `#seatList .team[data-team="${1 - t0}"]`, { sourcePosition: { x: 60, y: 20 } }); await A.waitForTimeout(500); ok(await team() === 1 - t0, 'glisser Ben vers l’autre équipe');
        await A.dragAndDrop('#seatList .seat:has-text("Ben")', '#specList', { sourcePosition: { x: 60, y: 20 } }); ok(await wait(B, () => /Ben/.test(document.getElementById('specList').textContent)), 'glisser Ben vers les spectateurs');
        await A.click('#lobbyStart'); ok(await wait(B, () => GM.Arcade.state && GM.Arcade.state.last), 'spectateur : B voit la partie'); await A.click('#aRoom');
        await A.keyboard.press('Escape'); await A.evaluate(() => { GM.App.closeModal(); document.activeElement.blur(); }); for (const k of ['Up', 'Up', 'Down', 'Down', 'Left', 'Right', 'Left', 'Right']) await A.keyboard.press('Arrow' + k); await A.waitForTimeout(200); ok(await A.isVisible('#aAdmin'), 'code Konami'); await A.click('#aAdmin'); await A.waitForTimeout(200); await A.click('#admOk');
        await A.evaluate(() => document.getElementById('aChange').click()); ok(await vis(B, 'party'), 'changer de jeu ramène tout le monde à l’accueil');
        await A.click('[data-game="gravity-tictactoe"] .gplay'); ok(await vis(B, 'lobbyMorpion'), 'morpion : B suit'); await A.click('#lobbyStartM'); ok(await vis(B, 'game'), 'morpion lancé'); await A.click('#quitBtn'); await A.waitForTimeout(300);
      } else for (const g of games) {
        await A.click(`[data-game="${g}"] .gplay`); await vis(B, 'lobby'); await A.waitForTimeout(200); await A.click('#lobbyStart'); const r = await wait(B, () => GM.Arcade.state && GM.Arcade.state.last && GM.Arcade.state.C.me >= 0);
        await B.waitForTimeout(3600); await B.mouse.move(500, 320); await B.mouse.click(520, 330); await B.keyboard.down('KeyD'); await B.waitForTimeout(900); await B.keyboard.up('KeyD'); const n = errs.length; ok(r && !n, `${g} à deux en réseau ${errs.splice(0).join(' | ')}`);
        await A.evaluate(() => { if (document.pointerLockElement) document.exitPointerLock(); document.getElementById('aChange').click(); }); await vis(B, 'party');
      }
    }
  } catch (e) { ok(false, e.message.split('\n')[0]); }
  if (errs.length) ok(false, [...new Set(errs)].join(' | ')); await b.close();
})();
