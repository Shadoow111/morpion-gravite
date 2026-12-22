/* L'hébergeur de l'annuaire et d'une salle publique est tué net : les autres doivent se retrouver vite.
   node tests/fantome.js  (serveur local sur le port 8123) */
const { chromium } = require('/home/shadoow/projets/tiktok/node_modules/playwright');
const go = () => chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), g = process.argv[2] || 'karts';
(async () => {
  const open = async (b) => { const p = await (await b.newContext()).newPage(); await p.goto('http://127.0.0.1:8123/'); return p; }, clic = (p) => p.click(`[data-game="${g}"] .gplay`);
  const until = async (l, f) => { const t = Date.now(); while (Date.now() - t < 40000) { if (await f()) return console.log('ok   ', l, ((Date.now() - t) / 1000).toFixed(1) + ' s'); await new Promise((r) => setTimeout(r, 200)); } console.log('RATÉ ', l); process.exitCode = 1; };
  const salon = (p) => p.isVisible('#lobby'), n = (p) => p.textContent(`[data-game="${g}"] .gcount b`);
  const srv = await chromium.launchServer({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), b1 = await chromium.connect(srv.wsEndpoint()), X = await open(b1); await X.waitForTimeout(2000); await clic(X); await until('X ouvre la salle', () => salon(X)); await X.waitForTimeout(1500);
  await srv.kill(); const b2 = await go(), A = await open(b2); await A.waitForTimeout(1000); await clic(A); await until('salle fantôme contournée', () => salon(A));
  const B = await open(b2); await until('compteur revenu', async () => (await n(B)) === '1'); await clic(B); await until('A et B ensemble', () => A.evaluate(() => /Joueur/.test(document.getElementById('seatList').textContent) && document.querySelectorAll('#seatList .seat').length === 2)); await b2.close();
})().catch((e) => { console.log('RATÉ ', e.message.split('\n')[0]); process.exit(1); });
