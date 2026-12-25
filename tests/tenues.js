/* Refait les images des tenues de Riposte d'après la vraie 3D du jeu : node tests/tenues.js  (serveur local sur le port 8123) */
const { chromium } = require('/home/shadoow/projets/tiktok/node_modules/playwright'), fs = require('fs'), path = require('path'), dos = path.join(__dirname, '..', 'img', 'riposte');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message));
  await p.route(/peerjs/, (r) => r.abort()); await p.goto('http://127.0.0.1:8123/'); fs.mkdirSync(dos, { recursive: true });
  for (const id of await p.evaluate(() => GM.Tenues.PERSOS.map((x) => x.id))) {
    const d = await p.evaluate(async (i) => { const im = new Image(); im.src = GM.Tenues.portrait(i, 660, 1040); await im.decode(); const c = document.createElement('canvas'); c.width = 198; c.height = 312; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 198, 312); return c.toDataURL('image/webp', 0.88); }, id);
    fs.writeFileSync(path.join(dos, id + '.webp'), Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})();
