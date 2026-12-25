/* Éditeur de mots : une liste (un mot ou une phrase par ligne), gardée dans un fichier texte ou un lien,
   à mêler aux mots de Codenames, Time's Up, du Pendu et de Pictionnary. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), U = GM.U, esc = U.esc, $ = (id) => document.getElementById(id), CLE = 'mg-mots', MAX = 1000;
  const nu = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  /** Ce que chaque jeu accepte. */
  const JEUX = {
    codenames: { ok: (m) => m.length <= 20, non: 'plus de 20 caractères' },
    timesup: { ok: (m) => m.length <= 40, non: 'plus de 40 caractères' },
    pendu: { ok: (m) => m.length <= 24 && /^[a-z '’-]+$/.test(nu(m)) && (nu(m).match(/[a-z]/g) || []).length > 1, non: 'plus de 24 caractères, chiffres ou symboles' },
    dessin: { ok: (m) => m.length <= 32, non: 'plus de 32 caractères' },
  };
  const lignes = (t) => U.liste(String(t || '').replace(/\r/g, '').split('\n').filter((l) => !/^\s*#/.test(l)).join('\n'), /\n+/, MAX, 60);
  /** Fichier texte : la première ligne « # Nom » donne le nom de la liste. */
  function lire(t) { const m = /^\uFEFF?\s*#\s*(.+)/.exec(String(t || '')); return { nom: U.ligne(m ? m[1] : '', 40), l: lignes(t) }; }
  const texte = (nom, l) => `# ${U.ligne(nom, 40) || 'Mes mots'}\n${l.join('\n')}\n`;

  function choisir(fait) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.csv,text/plain'; i.hidden = true; document.body.append(i); i.oncancel = () => i.remove();
    i.onchange = () => { const f = i.files[0]; i.remove(); if (!f) return; if (f.size > 300000) return GM.App.toast('Ce fichier est trop gros pour une liste de mots.'); f.text().then((t) => { const r = lire(t); if (!r.l.length || /\u0000/.test(t)) return GM.App.toast('Aucun mot dans ce fichier.'); fait(r); }, () => GM.App.toast('Impossible de lire ce fichier.')); }; i.click();
  }
  /** Ajoute une liste à celle déjà écrite dans les réglages. Renvoie [texte, ajoutés, écartés]. */
  function meler(avant, l, jeu) {
    const J = JEUX[jeu], deja = U.liste(avant, jeu === 'timesup' ? /[\n;]+/ : /[\n,;]+/, MAX, 60), vus = new Set(deja.map((m) => m.toLowerCase())), bons = l.map((m) => (jeu === 'timesup' ? m.replace(/;/g, ' ') : m.replace(/[,;]/g, ' ')).replace(/\s+/g, ' ').trim()).filter((m) => m && J.ok(m)), neufs = bons.filter((m) => !vus.has(m.toLowerCase()));
    return [deja.concat(neufs).slice(0, MAX).join('\n'), neufs.length, l.length - bons.length];
  }

  let brouillon = null;
  function garder() { localStorage.setItem(CLE, JSON.stringify(brouillon)); }
  function ouvrir(depart) {
    if (depart) brouillon = { nom: depart.nom, t: depart.l.join('\n') }; else try { brouillon = JSON.parse(localStorage.getItem(CLE)); } catch (e) { /* brouillon illisible */ }
    if (!brouillon || typeof brouillon.t !== 'string') brouillon = { nom: '', t: '' };
    const R = $('editeur'), APPLI = /MultiJeuxApp/.test(navigator.userAgent); R.className = 'screen'; R.innerHTML = `<div class="ed-choix em"><button type="button" class="dark ed-ret" id="emRet">Retour</button><h1>Éditeur de mots</h1>
      <p>Écris un mot ou une phrase par ligne, puis enregistre la liste. Dans les réglages de Codenames, Time’s Up, du Pendu ou de Pictionnary, le bouton « Ajouter une liste » les mêle aux mots du jeu : ils sortent de temps en temps, un peu plus souvent que les autres.</p>
      <div class="em-g"><div><label class="em-n">Nom de la liste<input id="emNom" maxlength="40" autocomplete="off" placeholder="Les mots de la bande"></label><textarea id="emT" spellcheck="false" aria-label="Mots, un par ligne" placeholder="Un mot ou une phrase par ligne"></textarea></div>
      <aside><p class="em-c"><b id="emC">0</b> <span id="emS"></span></p><ul id="emJ"></ul><div class="em-b"><button type="button" class="big" id="emSave">Enregistrer dans un fichier</button><button type="button" class="dark" id="emLien">Partager par lien</button><button type="button" class="dark" id="emOuvrir">Ouvrir un fichier</button><button type="button" class="dark" id="emVider">Tout effacer</button></div></aside></div></div>`;
    const T = $('emT'), N = $('emNom'); T.value = brouillon.t; N.value = brouillon.nom || '';
    const maj = () => {
      const brut = T.value.split('\n').map((x) => x.trim()).filter((x) => x && x[0] !== '#'), l = lignes(T.value); brouillon = { nom: N.value, t: T.value }; garder(); $('emC').textContent = l.length; $('emS').textContent = `${l.length > 1 ? 'entrées' : 'entrée'}${brut.length > l.length ? `, ${brut.length - l.length} en double ou en trop` : ''}`;
      $('emJ').innerHTML = Object.entries(JEUX).map(([id, J]) => { const n = l.filter(J.ok).length; return `<li><b>${esc(GM.GAME_BY_ID[id].nom)}</b> <span>${n === l.length ? (n ? 'toutes' : 'aucune entrée') : `${n} sur ${l.length}`}</span>${n < l.length ? `<small>écartées : ${J.non}</small>` : ''}</li>`; }).join(''); $('emSave').disabled = $('emLien').disabled = !l.length; return l;
    };
    T.oninput = N.oninput = maj; maj(); $('emRet').onclick = () => GM.Editeur.accueil();
    $('emSave').onclick = () => { const l = maj(); if (APPLI) return GM.App.toast('Dans l’appli Android, utilise plutôt « Partager par lien ».'); const nom = (N.value.trim() || 'mes-mots').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mes-mots', u = URL.createObjectURL(new Blob([texte(N.value, l)], { type: 'text/plain' })), a = document.createElement('a'); a.href = u; a.download = nom + '.txt'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); GM.App.toast(`Liste enregistrée : ${a.download}`); };
    $('emLien').onclick = async () => GM.Editeur.partager(await GM.Lien.faire('mots', texte(N.value, maj())), `Liste « ${N.value.trim() || 'Mes mots'} »`);
    $('emOuvrir').onclick = () => choisir((r) => { T.value = r.l.join('\n'); N.value = r.nom; maj(); }); $('emVider').onclick = () => { if (!T.value || confirm('Effacer toute la liste ?')) { T.value = ''; N.value = ''; maj(); T.focus(); } };
  }
  /** Liste reçue par lien. */
  function recevoir(t) {
    const r = lire(t); if (!r.l.length) return false;
    GM.App.openModal(`<h3>${esc(r.nom || 'Liste de mots')}</h3><p class="hint">${r.l.length} entrée${r.l.length > 1 ? 's' : ''}. Choisis un jeu : la liste sera mêlée à ses mots.</p><div class="suite">${Object.keys(JEUX).map((id) => `<button type="button" data-j="${id}">${esc(GM.GAME_BY_ID[id].nom)}</button>`).join('')}</div><div class="actions"><button type="button" class="ghost" id="emNon">Fermer</button><button type="button" class="ghost" id="emVoir">Ouvrir dans l’éditeur de mots</button></div>`);
    $('emNon').onclick = GM.App.closeModal; $('emVoir').onclick = () => { GM.App.closeModal(); GM.App.show('editeur'); ouvrir(r); }; $('modalCard').querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { GM.App.closeModal(); GM.App.jouerAvec('mots', b.dataset.j, r); })); return true;
  }
  GM.Mots = { JEUX, lire, texte, choisir, meler, ouvrir, recevoir };
})();
