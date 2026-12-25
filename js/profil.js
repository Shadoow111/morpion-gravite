/* Profil du joueur : victoires, jeux favoris. Pas d'inscription (le site n'a pas de serveur) : il vit dans ce navigateur,
   et passe sur un autre appareil par un lien ou un QR code. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), CLE = 'mg-profil', esc = GM.U.esc, $ = (id) => document.getElementById(id);
  const n0 = (v) => Math.max(0, Math.min(99999, v | 0));
  /** v : { jeu: [parties, victoires] }, fav : jeux préférés, dans l'ordre choisi. */
  function propre(o) { const d = { v: {}, fav: [] }; if (!o || typeof o !== 'object') return d; for (const id in o.v || {}) if (GM.GAME_BY_ID[id] && Array.isArray(o.v[id])) { const p = n0(o.v[id][0]); if (p) d.v[id] = [p, Math.min(p, n0(o.v[id][1]))]; } if (Array.isArray(o.fav)) d.fav = [...new Set(o.fav.filter((id) => GM.GAME_BY_ID[id] && !GM.GAME_BY_ID[id].cle))]; return d; }
  const lire = () => { try { return propre(JSON.parse(localStorage.getItem(CLE) || 'null')); } catch (e) { return propre(null); } }, ecrire = (d) => localStorage.setItem(CLE, JSON.stringify(d));

  /** Fin d'une partie jouée. cle : évite de la compter deux fois (écran rouvert, page rechargée). */
  function noter(id, gagne, cle) {
    let der = null; try { der = JSON.parse(sessionStorage.getItem('mg-compte') || 'null'); } catch (e) { /* illisible */ } if (der && der.c === cle && Date.now() - der.t < 180000) return;
    sessionStorage.setItem('mg-compte', JSON.stringify({ c: cle, t: Date.now() })); const d = lire(), v = d.v[id] || (d.v[id] = [0, 0]); v[0]++; if (gagne) v[1]++; ecrire(d);
  }
  const favoris = () => lire().fav;
  function favori(id) { const d = lire(), i = d.fav.indexOf(id); if (i >= 0) d.fav.splice(i, 1); else d.fav.push(id); ecrire(d); return i < 0; }
  const total = (d) => Object.values(d.v).reduce((a, [p, g]) => [a[0] + p, a[1] + g], [0, 0]), s = (n) => (n > 1 ? 's' : '');

  /** changer(quoi) : prévient l'accueil (pseudo, couleur, avatar, favoris). */
  function ouvrir(ME, changer) {
    const d = lire(), [p, g] = total(d), l = Object.entries(d.v).sort((a, b) => b[1][1] - a[1][1] || b[1][0] - a[1][0]);
    GM.App.openModal(`<div id="profil"><div class="pf-t"><button type="button" id="pfSkin" class="skinbtn" aria-label="Changer d’avatar">${esc(ME.skin || '🙂')}</button><input id="pfNom" maxlength="16" value="${esc(ME.name)}" aria-label="Ton pseudo"><input type="color" id="pfCol" value="${ME.color}" aria-label="Ta couleur"></div>
      <p class="pf-n"><b>${g}</b> victoire${s(g)} <span>en ${p} partie${s(p)}</span></p>
      <h4>Jeux favoris</h4>${d.fav.length ? `<div class="pf-f">${d.fav.map((id) => `<span>${esc(GM.GAME_BY_ID[id].nom)}<button type="button" data-f="${id}" aria-label="Retirer ${esc(GM.GAME_BY_ID[id].nom)} des favoris">✕</button></span>`).join('')}</div>` : '<p class="hint">Aucun pour l’instant : touche l’étoile d’une vignette, le jeu passera en haut de la liste.</p>'}
      <h4>Victoires par jeu</h4>${l.length ? `<ol class="pf-v">${l.map(([id, [a, b]]) => `<li><span>${esc(GM.GAME_BY_ID[id].nom)}</span><b>${b}</b><small>sur ${a}</small></li>`).join('')}</ol>` : '<p class="hint">Termine une partie et elle apparaîtra ici.</p>'}
      <p class="hint">Pas d’inscription ni de mot de passe : ton profil est gardé dans ce navigateur. Pour le retrouver sur un autre appareil, ouvre son lien là-bas.</p>
      <div id="pfLien" hidden></div><div class="actions"><button type="button" class="ghost" id="pfAutre">Sur un autre appareil</button><button type="button" class="big" id="pfOk">Fermer</button></div></div>`);
    $('pfNom').onchange = () => { changer('nom', $('pfNom').value); $('pfNom').value = ME.name; }; $('pfCol').onchange = () => changer('couleur', $('pfCol').value); $('pfSkin').onclick = () => changer('avatar'); $('pfOk').onclick = GM.App.closeModal;
    $('profil').querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { favori(b.dataset.f); changer('favoris'); ouvrir(ME, changer); }));
    $('pfAutre').onclick = async () => { const u = await GM.Lien.faire('profil', Object.assign({ n: ME.name, c: ME.color, s: ME.skin }, lire())), b = $('pfLien'); if (!b) return; b.hidden = false; b.innerHTML = `${GM.QR.svg(u)}<div><p>Scanne ce code avec l’autre appareil, ou envoie-toi le lien. Les deux profils seront réunis.</p><button type="button" class="dark">Copier le lien</button></div>`; b.querySelector('button').onclick = (e) => GM.App.copier(u, e.target); $('pfAutre').hidden = true; b.scrollIntoView({ block: 'nearest' }); };
  }
  /** Profil reçu par lien : on garde le meilleur des deux. */
  function recevoir(texte, ME, changer) {
    let o; try { o = JSON.parse(texte); } catch (e) { return false; } const r = propre(o), d = lire(), [p, g] = total(r), nom = String(o.n || '').replace(/\s+/g, ' ').trim().slice(0, 16);
    GM.App.openModal(`<h3>Récupérer le profil${nom ? ' de ' + esc(nom) : ''} ?</h3><p class="hint">${g} victoire${s(g)} en ${p} partie${s(p)}, ${r.fav.length} jeu${r.fav.length > 1 ? 'x' : ''} favori${s(r.fav.length)}. Il sera réuni avec celui de ce navigateur.</p><div class="actions"><button type="button" class="ghost" id="pfNon">Non merci</button><button type="button" class="big" id="pfOui">Récupérer</button></div>`);
    $('pfNon').onclick = GM.App.closeModal;
    $('pfOui').onclick = () => { for (const id in r.v) { const a = d.v[id] || [0, 0]; d.v[id] = [Math.max(a[0], r.v[id][0]), Math.max(a[1], r.v[id][1])]; } d.fav = [...new Set([...d.fav, ...r.fav])]; ecrire(d); if (nom) changer('nom', nom); if (/^#[0-9a-f]{6}$/i.test(o.c)) changer('couleur', o.c); if (GM.SKINS.includes(o.s)) changer('skin', o.s); changer('favoris'); ouvrir(ME, changer); };
    return true;
  }
  GM.Profil = { noter, favoris, favori, ouvrir, recevoir };
})();
