/* QR code dessiné ici même, sans service extérieur : GM.QR.svg(texte). Octets, correction M (L si le texte est long), versions 1 à 40. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const EC = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
  const NB = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
  const brut = (v) => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r; }, utiles = (v, e) => Math.floor(brut(v) / 8) - EC[e][v - 1] * NB[e][v - 1];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  function diviseur(n) { const r = new Array(n - 1).fill(0).concat(1); let k = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], k); if (j + 1 < n) r[j] ^= r[j + 1]; } k = mul(k, 2); } return r; }
  function reste(d, g) { const r = new Array(g.length).fill(0); for (const b of d) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; }

  function grille(texte) {
    const oct = [...new TextEncoder().encode(texte)]; let e = 'M', v = 0; const tient = (n) => 4 + (n < 10 ? 8 : 16) + oct.length * 8 <= utiles(n, e) * 8;
    if (oct.length > 300) e = 'L'; for (v = 1; v <= 40 && !tient(v); v++); if (v > 40) return null;
    // suite de bits, puis blocs et codes de correction entrelacés
    const B = []; const met = (x, n) => { for (let i = n - 1; i >= 0; i--) B.push((x >>> i) & 1); }; met(4, 4); met(oct.length, v < 10 ? 8 : 16); oct.forEach((o) => met(o, 8));
    const cap = utiles(v, e) * 8; met(0, Math.min(4, cap - B.length)); while (B.length % 8) B.push(0); for (let p = 0xec; B.length < cap; p ^= 0xec ^ 0x11) met(p, 8);
    const D = []; for (let i = 0; i < B.length; i += 8) D.push(parseInt(B.slice(i, i + 8).join(''), 2));
    const nb = NB[e][v - 1], ec = EC[e][v - 1], tot = Math.floor(brut(v) / 8), courts = nb - (tot % nb), lc = Math.floor(tot / nb), g = diviseur(ec), bl = []; for (let i = 0, k = 0; i < nb; i++) { const d = D.slice(k, k + lc - ec + (i < courts ? 0 : 1)); k += d.length; const r = reste(d, g); if (i < courts) d.push(-1); bl.push(d.concat(r)); }
    const F = []; for (let i = 0; i < bl[0].length; i++) for (const b of bl) if (b[i] >= 0) F.push(b[i]);
    // dessin
    const n = v * 4 + 17, M = Array.from({ length: n }, () => new Array(n).fill(0)), R = Array.from({ length: n }, () => new Array(n).fill(false)), pose = (x, y, c) => { M[y][x] = c ? 1 : 0; R[y][x] = true; };
    for (let i = 0; i < n; i++) { pose(6, i, i % 2 === 0); pose(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < n && y < n) pose(x, y, d !== 2 && d !== 4); }
    const al = []; if (v > 1) { const c = Math.floor(v / 7) + 2, pas = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (c * 2 - 2)) * 2; al.push(6); for (let p = n - 7; al.length < c; p -= pas) al.splice(1, 0, p); }
    al.forEach((x, i) => al.forEach((y, j) => { const z = al.length - 1; if ((!i && !j) || (!i && j === z) || (i === z && !j)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pose(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = (m) => { const d = ((e === 'L' ? 1 : 0) << 3) | m; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, t = (i) => (b >>> i) & 1; for (let i = 0; i <= 5; i++) pose(8, i, t(i)); pose(8, 7, t(6)); pose(8, 8, t(7)); pose(7, 8, t(8)); for (let i = 9; i < 15; i++) pose(14 - i, 8, t(i)); for (let i = 0; i < 8; i++) pose(n - 1 - i, 8, t(i)); for (let i = 8; i < 15; i++) pose(8, n - 15 + i, t(i)); pose(8, n - 8, 1); };
    format(0); if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), c = Math.floor(i / 3), t = (b >>> i) & 1; pose(a, c, t); pose(c, a, t); } }
    let k = 0; for (let d = n - 1; d >= 1; d -= 2) { if (d === 6) d = 5; for (let w = 0; w < n; w++) for (let j = 0; j < 2; j++) { const x = d - j, y = ((d + 1) & 2) === 0 ? n - 1 - w : w; if (!R[y][x] && k < F.length * 8) { M[y][x] = (F[k >>> 3] >>> (7 - (k & 7))) & 1; k++; } } }
    // masque : le moins pénalisé
    const MQ = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
    const applique = (m) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!R[y][x] && MQ[m](x, y) === 0) M[y][x] ^= 1; };
    const peine = () => { let p = 0, noirs = 0; const ligne = (f) => { for (let a = 0; a < n; a++) { let c = -1, l = 0, s = ''; for (let b = 0; b < n; b++) { const q = f(a, b); s += q; if (q === c) { l++; if (l === 5) p += 3; else if (l > 5) p++; } else { c = q; l = 1; } } for (const t of ['10111010000', '00001011101']) for (let i = s.indexOf(t); i >= 0; i = s.indexOf(t, i + 1)) p += 40; } }; ligne((a, b) => M[a][b]); ligne((a, b) => M[b][a]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { noirs += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3; } return p + Math.floor(Math.abs(noirs * 20 - n * n * 10) / (n * n)) * 10; };
    let best = 0, min = Infinity; for (let m = 0; m < 8; m++) { applique(m); format(m); const p = peine(); if (p < min) { min = p; best = m; } applique(m); } applique(best); format(best); return M;
  }
  GM.QR = {
    grille,
    /** Image prête à poser dans la page, ou '' si le texte est trop long. */
    svg(texte) { const M = grille(texte); if (!M) return ''; const n = M.length + 8; let d = ''; M.forEach((l, y) => l.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="QR code" shape-rendering="crispEdges"><path d="M0 0h${n}v${n}H0z" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; },
  };
})();
