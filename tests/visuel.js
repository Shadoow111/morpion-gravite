/* Captures de tous les écrans : node tests/visuel.js <dossier> [jeu…]  (serveur local sur le port 8123) */
const { chromium } = require('/home/shadoow/projets/tiktok/node_modules/playwright'), out = process.argv[2], only = process.argv.slice(3);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } }); let errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.route(/peerjs/, (r) => r.abort()); // hors ligne : on teste l'affichage, pas le réseau
  await p.addInitScript(() => { localStorage.setItem('mg-name', 'Zoé'); localStorage.setItem('mg-skin', '🦊'); localStorage.setItem('mg-color', '#ff7a1a'); });
  await p.goto('http://127.0.0.1:8123/'); await p.waitForTimeout(900);
  if (!only.length || only.includes('hub')) await p.screenshot({ path: `${out}/00-hub.png`, fullPage: false });
  const ids = await p.evaluate(() => GM.GAMES.map((g) => g.id));
  for (const id of ids) { if (only.length && !only.includes(id)) continue; errs = [];
    await p.click(`[data-game="${id}"] .gplay`); await p.waitForTimeout(300); if (only.includes('salon') || id === 'souris' || id.startsWith('gravity')) await p.screenshot({ path: `${out}/${id}-salon.png` });
    await p.click(id.startsWith('gravity') ? '#lobbyStartM' : '#lobbyStart'); await p.waitForTimeout(3300); await p.mouse.move(700, 420); await p.waitForTimeout(id === 'abysse' || id === 'riposte' ? 2500 : 4500);
    await p.screenshot({ path: `${out}/${id}.png` }); const ms = await p.evaluate(() => new Promise((r) => { let n = 0, t = performance.now(); const f = () => (++n < 40 ? requestAnimationFrame(f) : r((performance.now() - t) / 40)); requestAnimationFrame(f); }));
    console.log(id, errs.length ? 'ERREURS ' + [...new Set(errs)].slice(0, 3).join(' | ') : 'ok', ms.toFixed(1) + ' ms/image'); await p.click(id.startsWith('gravity') ? '#quitBtn' : '#aQuit'); await p.waitForTimeout(150); }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
