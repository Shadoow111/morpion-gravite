/* Accueil : profil, grille des jeux, partie privée en cours. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const $ = (id) => document.getElementById(id);
  const esc = GM.U.esc;
  const cleanColor = (c, d) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : d);

  // Profil local, partagé par tous les écrans
  const ME = {
    name: localStorage.getItem('mg-name') || '',
    color: cleanColor(localStorage.getItem('mg-color'), GM.COLORS[Math.floor(Math.random() * 6)]),
    skin: GM.SKINS.includes(localStorage.getItem('mg-skin')) ? localStorage.getItem('mg-skin') : GM.SKINS[1 + Math.floor(Math.random() * (GM.SKINS.length - 1))],
    cid: localStorage.getItem('mg-cid') || Math.random().toString(36).slice(2) + Date.now().toString(36),
  };
  localStorage.setItem('mg-cid', ME.cid);
  if (!ME.name) ME.name = 'Joueur ' + Math.floor(100 + Math.random() * 900);
  function saveMe() { for (const k of ['name', 'color', 'skin']) localStorage.setItem('mg-' + k, ME[k]); }
  saveMe();

  const art = (g) => `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g.art}</svg>`;

  /** Deux flèches qui se croisent, blanches sur fond noir. */
  const HASARD = '<path d="M0 0h160v90H0z" fill="#000"/><g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M42 27h13c17 0 33 36 50 36h12"/><path d="M42 63h13c6 0 11-4 16-10M89 37c5-6 10-10 16-10h12"/><path d="M107 16l12 11-12 11M107 52l12 11-12 11"/></g>';

  function initHub() {
    const grid = $('hubGrid');
    let filtre = null; // catégorie affichée : « Aléatoire » pioche dedans
    grid.innerHTML = `
      <div class="gcard" role="listitem" data-random style="--bg:#000">
        <button type="button" class="gplay" aria-label="Aléatoire : un jeu au hasard">${art({ art: HASARD })}<span class="gname">Aléatoire</span></button>
        <button type="button" class="ginfo" aria-label="À propos de Aléatoire">i</button>
        <div class="gtip" role="tooltip"><p>Un jeu tiré au hasard dans la catégorie affichée.</p><small>${GM.GAMES.length} jeux possibles</small></div>
      </div>` + GM.GAMES.map((g) => `
      <div class="gcard" role="listitem" data-game="${g.id}" style="--bg:${g.bg}">
        <button type="button" class="gplay" aria-label="${esc(g.nom)}">${art(g)}<span class="gname">${esc(g.nom)}</span></button>
        <span class="gcount" title="Joueurs en attente dans la partie publique / places"><b>0</b>/${g.max}</span>
        <button type="button" class="ginfo" aria-label="À propos de ${esc(g.nom)}">i</button>
        <div class="gtip" role="tooltip"><p>${esc(g.desc)}</p><small>${g.min === g.max ? g.max : `${g.min} à ${g.max}`} places · ${g.modes.map((m) => esc(m.l)).join(', ')}</small></div>
      </div>`).join('') + `
      <div class="gcard" role="listitem" data-faux style="--bg:${GM.Belek.bg}">
        <button type="button" class="gplay" aria-label="${esc(GM.Belek.nom)}">${art(GM.Belek)}<span class="gname">${esc(GM.Belek.nom)}</span></button>
      </div>`; // faux jeu : ni salon, ni tournoi, ni tirage au hasard
    grid.querySelectorAll('.gcard').forEach((c) => {
      c.querySelector('.gplay').onclick = () => ('faux' in c.dataset ? GM.Belek.ouvrir() : c.dataset.game ? GM.App.pick(GM.GAME_BY_ID[c.dataset.game]) : GM.App.pickRandom(filtre));
      const info = c.querySelector('.ginfo'); if (info) info.onclick = () => c.classList.toggle('tip');
      c.onmouseleave = () => c.classList.remove('tip');
    });
    const cats = $('hubCats');
    cats.innerHTML = GM.CATS.map(([n, l], i) => `<button type="button" class="${i ? '' : 'on'}" aria-pressed="${!i}">${esc(n)} <small>${l ? l.length : GM.GAMES.length}</small></button>`).join('');
    [...cats.children].forEach((b, i) => (b.onclick = () => {
      [...cats.children].forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      const l = filtre = GM.CATS[i][1];
      grid.querySelectorAll('.gcard[data-game]').forEach((c) => { c.hidden = !!l && !l.includes(c.dataset.game); }); grid.querySelector('[data-faux]').hidden = !!l;
    }));
    GM.Dir.onChange = counts;
    counts({});
  }

  /** « 3/8 » : joueurs qui attendent dans la partie publique ; en dessous, ceux déjà en partie. */
  function counts(c) {
    document.querySelectorAll('.gcard[data-game]').forEach((el) => {
      const g = GM.GAME_BY_ID[el.dataset.game], [w, p] = c[g.id] || [0, 0], b = el.querySelector('.gcount');
      b.innerHTML = `<b>${w}</b>/${g.max}${p ? ` · ${p} en jeu` : ''}`;
      b.classList.toggle('live', w + p > 0);
    });
  }

  GM.Hub = { ME, saveMe, initHub, art };
})();
