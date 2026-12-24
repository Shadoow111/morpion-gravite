/* Meilleurs tours du Grand Prix du Salon, partagés entre visiteurs sans serveur : chaque navigateur garde le classement
   et le fantôme du record, et l'annuaire (net.js) les recopie d'un visiteur à l'autre. Tout ce qui arrive est vérifié. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), U = GM.U, MAX = 10, PAS = 100, CLE = 'mg-records';
  let D = {}; // clé (circuit|objets) → { l: [{ n, t, d }], g: { n, t, p: [x, y, angle × 100, …] } }
  const cles = () => { const l = []; for (const m of Object.keys(GM.KARTS || {})) for (const o of [0, 1]) l.push(m + '|' + o); return l; };
  const nom = (s) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff<>]/g, '').trim().slice(0, 20);
  /** Temps le plus court physiquement possible sur ce circuit. */
  const mini = (k) => { const [m, o] = k.split('|'), T = GM.KARTS[m](); return ((T.length * 20) / (o === '1' ? 790 : 470)) * 1000; };
  const bonT = (k, t) => Number.isFinite(t) && t >= mini(k) * 0.9 && t < 180000;
  /** Un fantôme doit faire le tour du circuit, sans saut, dans le temps annoncé. */
  function bonG(k, g) {
    if (!g || !Array.isArray(g.p) || !bonT(k, g.t) || g.p.length % 3 || Math.abs(g.p.length / 3 - g.t / PAS) > 3 || !g.p.every(Number.isFinite)) return false;
    const T = GM.KARTS[k.split('|')[0]](), n = g.p.length / 3, S = T[0], loin = (i) => Math.hypot(g.p[i * 3] - S[0], g.p[i * 3 + 1] - S[1]); if (loin(0) > 260 || loin(n - 1) > 260) return false;
    let L = 0; for (let i = 1; i < n; i++) { const e = Math.hypot(g.p[i * 3] - g.p[i * 3 - 3], g.p[i * 3 + 1] - g.p[i * 3 - 2]); if (e > 190) return false; L += e; } return L > T.length * 20 * 0.75;
  }
  function charger() { try { const s = JSON.parse(localStorage.getItem(CLE) || '{}'); fondre(s, true); } catch (e) { D = {}; } }
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { /* stockage plein ou refusé : le classement reste en mémoire */ } };
  function ajouter(k, r, g) {
    if (!r || !bonT(k, r.t)) return false; const n = nom(r.n); if (!n) return false; const e = D[k] || (D[k] = { l: [], g: null }), t = Math.round(r.t), id = U.norm(n) || n, v = e.l.find((x) => (U.norm(x.n) || x.n) === id); let neuf = false;
    if (!v || t < v.t) { if (v) e.l.splice(e.l.indexOf(v), 1); e.l.push({ n, t, d: Number.isFinite(r.d) ? r.d | 0 : 0 }); e.l.sort((a, b) => a.t - b.t); e.l.length = Math.min(e.l.length, MAX); neuf = e.l.some((x) => x.n === n && x.t === t); }
    if (g && (!e.g || g.t < e.g.t) && bonG(k, g)) { e.g = { n: nom(g.n), t: Math.round(g.t), p: g.p.map(Math.round) }; neuf = true; } return neuf;
  }
  /** Mélange des records reçus. Renvoie les clés qui ont changé. */
  function fondre(s, muet) {
    const ch = []; if (!s || typeof s !== 'object') return ch;
    for (const k of cles()) { const e = s[k]; if (!e || !Array.isArray(e.l)) continue; let c = false; for (const r of e.l.slice(0, MAX)) c = ajouter(k, r) || c; if (e.g && e.l.length) c = ajouter(k, { n: e.g.n, t: e.g.t, d: (e.l.find((r) => r && r.t === e.g.t) || {}).d }, e.g) || c; if (c) ch.push(k); }
    if (ch.length && !muet) garder(); return ch;
  }
  const extrait = (l) => { const o = {}; for (const k of l || Object.keys(D)) if (D[k]) o[k] = D[k]; return o; };
  const temps = (t) => { const s = t / 1000, m = Math.floor(s / 60); return (m ? `${m}:${(s % 60).toFixed(2).padStart(5, '0')}` : s.toFixed(2)).replace('.', ',') + (m ? '' : ' s'); };
  GM.Records = {
    PAS, temps, fondre, extrait, cle: (map, objets) => `${map}|${objets ? 1 : 0}`, liste: (k) => (D[k] ? D[k].l : []), fantome: (k) => (D[k] ? D[k].g : null), envoyer: null,
    /** Tour bouclé dans une partie : gardé ici, puis annoncé à l'annuaire. */
    tour(k, n, t, p) { const avant = D[k] && D[k].l[0]; const ok = ajouter(k, { n, t, d: Math.floor(Date.now() / 864e5) }, { n, t, p }); if (ok) { garder(); if (GM.Records.envoyer) GM.Records.envoyer(extrait([k])); } return ok && (!avant || t < avant.t); },
    charger,
  };
  const PODIUM = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M9 7h6v14H9zM2 12h6v9H2zM16 14h6v7h-6zM12 1l1 2 2 .3-1.500 1.500.4 2.200-1.900-1-1.900 1 .4-2.200L9 3.300 11 3z"/></svg>';
  GM.Records.PODIUM = PODIUM;
  /** Fenêtre du classement, ouverte par le bouton au podium. */
  GM.Records.ouvrir = (map, objets) => {
    const g = GM.GAME_BY_ID.karts, noms = g.params.find((p) => p.k === 'map').opts.filter((o) => GM.KARTS[o.v]); if (!GM.KARTS[map]) map = noms[0].v; const l = GM.Records.liste(GM.Records.cle(map, objets));
    GM.App.openModal(`<div id="podium"><h3>Meilleurs tours</h3><div class="po-t" role="group" aria-label="Circuit">${noms.map((o) => `<button type="button" data-m="${o.v}" class="${o.v === map ? 'on' : ''}">${U.esc(o.l)}</button>`).join('')}</div><div class="po-t" role="group" aria-label="Objets">${[[1, 'Avec objets'], [0, 'Sans objets']].map(([v, t]) => `<button type="button" data-o="${v}" class="${!!v === !!objets ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${l.length ? `<ol>${l.map((r, i) => `<li class="r${i}"><b>${i + 1}</b><span>${U.esc(r.n)}</span><small>${r.d ? new Date(r.d * 864e5).toLocaleDateString('fr-FR') : ''}</small><em>${temps(r.t)}</em></li>`).join('')}</ol>` : '<p class="po-v">Aucun temps pour l’instant : le premier tour bouclé prendra la tête.</p>'}
      <p class="hint">Vitesse normale seulement (réglage à 1×), un temps par pseudo.</p><div class="actions"><button type="button" class="big" id="poOk">Fermer</button></div></div>`);
    const b = document.getElementById('podium'); b.onclick = (e) => { const x = e.target.closest('button'); if (!x) return; if (x.id === 'poOk') return GM.App.closeModal(); GM.Records.ouvrir(x.dataset.m || map, x.dataset.o === undefined ? objets : x.dataset.o === '1'); };
  };
})();
