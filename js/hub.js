/* Hub d'accueil + salon générique multi-jeux (sauf morpion qui garde son salon spécialisé). */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cleanName = (s, d) => (String(s || '').replace(/[\u0000-\u001f\u007f-\u009f­​-‏‪-‮⁠-⁩﻿]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) || d);
  const cleanColor = (c, d) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : d);

  // Profil local partagé
  const ME = {
    name: localStorage.getItem('mg-name') || '',
    color: cleanColor(localStorage.getItem('mg-color'), GM.COLORS[Math.floor(Math.random() * 6)]),
    cid: localStorage.getItem('mg-cid') || Math.random().toString(36).slice(2) + Date.now().toString(36),
  };
  localStorage.setItem('mg-cid', ME.cid);
  if (!ME.name) ME.name = 'Joueur ' + Math.floor(100 + Math.random() * 900);
  function saveMe() {
    localStorage.setItem('mg-name', ME.name);
    localStorage.setItem('mg-color', ME.color);
  }

  /* ================= HUB : grille de jeux ================= */
  function initHub() {
    $('meName').value = ME.name;
    $('meColor').value = ME.color;
    $('meName').oninput = () => { ME.name = cleanName($('meName').value, ME.name); saveMe(); };
    $('meColor').oninput = () => { ME.color = $('meColor').value; saveMe(); };

    const grid = $('hubGrid');
    grid.innerHTML = '';
    for (const g of GM.GAMES) {
      const card = document.createElement('button');
      card.className = 'game-card';
      card.setAttribute('role', 'listitem');
      card.setAttribute('data-game', g.id);
      card.title = g.desc;
      const liveCount = Math.floor(Math.random() * g.live); // placeholder pour le nombre de joueurs en ligne
      card.innerHTML = `
        <span class="game-card-live ${liveCount ? '' : 'offline'}">${liveCount ? liveCount + ' 🎮' : 'hors ligne'}</span>
        <div class="game-card-header">
          <span class="game-card-icon">${g.icon}</span>
          <div class="game-card-info">
            <h3>${esc(g.nom)}</h3>
            <span class="game-card-players">${g.reco}–${g.max} joueurs</span>
          </div>
        </div>
        <p class="game-card-desc">${esc(g.desc)}</p>
        <div class="game-card-controls">Contrôles : ${esc(g.controls)}</div>
      `;
      card.onclick = () => (g.special === 'morpion' ? GM.App.createRoom() : openGamePanel(g));
      grid.append(card);
    }
  }

  /* ================= PANNEAU DE JEU (choix mode, paramètres, créer/rejoindre) ================= */
  let selectedGame = null;
  let selectedMode = null;

  function openGamePanel(game) {
    selectedGame = game;
    selectedMode = game.defMode;
    const panel = document.createElement('div');
    panel.id = 'gamePanel';
    panel.className = 'modal-card';
    panel.style.maxWidth = '520px';
    panel.style.margin = 'auto';
    const modesHtml = game.modes.map((m) => `<button type="button" class="mode ${m.v === selectedMode ? 'on' : ''}" data-mode="${m.v}">${m.l}</button>`).join('');
    const paramsHtml = renderParamsHtml(game, selectedMode);
    panel.innerHTML = `
      <h3>${game.icon} ${esc(game.nom)}</h3>
      <p class="hint">${esc(game.desc)}</p>
      <p class="hint"><b>Contrôles :</b> ${esc(game.controls)}</p>
      ${game.particular ? `<p class="hint"><b>Particularités :</b> ${esc(game.particular)}</p>` : ''}
      <div class="modes">${modesHtml}</div>
      <div class="params" id="paramsForm">${paramsHtml}</div>
      <div class="actions" style="margin-top: 16px; display: flex; gap: 10px; justify-content: flex-end;">
        <button type="button" class="ghost" id="panelCancel">Annuler</button>
        <button type="button" class="big" id="panelCreate">Créer une partie</button>
      </div>
    `;
    openModalPanel(panel);
    panel.querySelectorAll('.mode').forEach((btn) => {
      btn.onclick = () => {
        selectedMode = btn.dataset.mode;
        panel.querySelectorAll('.mode').forEach((b) => b.classList.toggle('on', b.dataset.mode === selectedMode));
        const newParams = renderParamsHtml(game, selectedMode);
        $('paramsForm').innerHTML = newParams;
      };
    });
    $('panelCancel').onclick = () => GM.App.closeModal();
    $('panelCreate').onclick = () => {
      try {
        console.log('Creating room for', game.id, 'mode', selectedMode);
        const settings = collectParamsForm(game, selectedMode);
        console.log('Settings collected:', settings);
        GM.App.closeModal();
        GM.App.createGenericRoom(game, selectedMode, settings);
      } catch (e) {
        console.error('Erreur création partie:', e);
        const el = document.getElementById('setupMsg');
        if (el) el.textContent = 'Erreur : ' + e.message;
        alert('Erreur création partie : ' + e.message);
      }
    };
  }

  function renderParamsHtml(game, modeId) {
    const params = game.params || [];
    if (!params.length) return '<p class="hint">Aucun paramètre modifiable.</p>';
    return params.map((p) => {
      if (p.t === 'r') {
        return `<label class="row">
          <span>${esc(p.l)}</span>
          <input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.def}" data-param="${p.k}" data-type="r">
          <output>${p.def}${p.unit}</output>
          ${p.help ? `<span class="hint">${esc(p.help)}</span>` : ''}
        </label>`;
      } else if (p.t === 's') {
        const opts = p.opts.map((o) => `<option value="${o.v}" ${o.v === p.def ? 'selected' : ''}>${esc(o.l)}</option>`).join('');
        return `<label class="row">
          <span>${esc(p.l)}</span>
          <select data-param="${p.k}" data-type="s">${opts}</select>
          ${p.help ? `<span class="hint">${esc(p.help)}</span>` : ''}
        </label>`;
      } else if (p.t === 'b') {
        return `<label class="check row">
          <input type="checkbox" data-param="${p.k}" data-type="b" ${p.def ? 'checked' : ''}>
          <span>${esc(p.l)}</span>
          ${p.help ? `<span class="hint">${esc(p.help)}</span>` : ''}
        </label>`;
      }
      return '';
    }).join('');
  }

  function collectParamsForm(game, modeId) {
    const panel = $('gamePanel') || document.querySelector('.modal-card');
    if (!panel) {
      throw new Error('Impossible de lire les réglages : le panneau de jeu n’a pas été trouvé.');
    }
    const settings = { mode: modeId };
    panel.querySelectorAll('[data-param]').forEach((el) => {
      const k = el.dataset.param;
      const t = el.dataset.type;
      if (t === 'r') settings[k] = parseFloat(el.value);
      else if (t === 's') settings[k] = el.value;
      else if (t === 'b') settings[k] = el.checked;
    });
    return settings;
  }

  function openModalPanel(card) {
    $('modalCard').innerHTML = '';
    $('modalCard').appendChild(card);
    $('modal').hidden = false;
    $('modal').onclick = (e) => { if (e.target === $('modal')) GM.App.closeModal(); };
  }

  /* ================= CRÉATION DE PARTIE GÉNÉRIQUE ================= */
  // La logique de salon/réseau réutilise le code de main.js mais avec paramètres dynamiques.
  // On ajoute les fonctions nécessaires ici, qui seront appelées depuis main.js ou directement.
  GM.Hub = {
    ME,
    saveMe,
    initHub,
    openGamePanel,
    selectedGame: () => selectedGame,
    selectedMode: () => selectedMode,
  };
})();