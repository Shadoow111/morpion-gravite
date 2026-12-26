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

  /** Autres noms sous lesquels on cherche un jeu : le jeu connu dont il s'inspire, ou ce qu'on y fait. */
  const ALIAS = { 'gravity-tictactoe': 'morpion gravité tic tac toe puissance 4', puissance4: 'connect four p4 jetons aligner', briques: 'briques blocs duel', souris: 'pacman labyrinthe fantômes gomme souris chat', riposte: 'tir fps krunker fusil', chars: 'tank char', essaim: 'espace vaisseau space invaders', abysse: 'among us imposteur saboteur', bowling: 'quilles', boulon: 'docteur maboul opération', golf: 'minigolf', hockey: 'palet table', navale: 'touché coulé bateau', serpents: 'snake slither', raquettes: 'pong tennis ping', taupes: 'taupe marteau', intrus: 'undercover imposteur mot', couteaux: 'knife', toupies: 'beyblade', quicache: 'qui est ce', flechettes: 'darts', phrases: 'blanc manger coco cards against humanity limite limite', boule: 'cookie clicker', potager: 'carte deck tour stratégie insectes tower', karts: 'mario kart voiture course', petards: 'bomberman bombe', peinture: 'splatoon paint', lave: 'plateforme floor is lava', foot: 'football ballon', patates: 'worms artillerie', dessin: 'dessiner skribbl gartic', quiz: 'kahoot questions culture générale', dactylo: 'clavier typing', paires: 'memory mémoire', echecs: 'chess', reversi: 'othello', murs: 'quoridor mur pion', huit: 'uno crazy cartes', des: 'yahtzee yams dé', telephone: 'gartic phone téléphone arabe', longueur: 'wavelength longueur d’onde', bluff: 'fibbage mensonge', bac: 'baccalauréat scattergories', chaude: 'patate chaude chat', cache: 'cache cache prop hunt hide and seek', cuisine: 'overcooked cuisinier', sousmarin: 'submarine', poker: 'texas holdem cartes', pendu: 'hangman mot lettres', mastermind: 'code couleurs', loveletter: 'lettre d’amour cartes', codenames: 'code name mots espion', timesup: 'time s up mime célébrités', loupgarou: 'loup garou loups garous lune rousse thiercelieux werewolf mafia' };
  const mots = (s) => GM.U.norm(String(s).replace(/œ/gi, 'oe'));
  /** Une faute de frappe est pardonnée dans un mot d'au moins 5 lettres. */
  function presque(a, b) { let i = 0; while (i < a.length && a[i] === b[i]) i++; return [[1, 1], [1, 0], [0, 1]].some(([x, y]) => b.slice(i + y).startsWith(a.slice(i + x))) || (a[i] === b[i + 1] && a[i + 1] === b[i] && b.slice(i + 2).startsWith(a.slice(i + 2))); }
  /** Jeux qui répondent à la recherche. On élargit seulement si rien ne correspond : nom, puis autres noms, puis description. */
  function chercher(q) {
    const w = mots(q).split(' ').filter(Boolean), colle = w.join(''), l = GM.GAMES.map((g) => ({ id: g.id, n: mots(g.nom), a: mots(ALIAS[g.id] || ''), d: mots(g.desc) })), debut = (t, x) => t.split(' ').some((m) => m.startsWith(x));
    if (!w.length) return null;
    for (const f of [(g) => w.every((x) => debut(g.n, x) || debut(g.a, x)) || (colle.length > 2 && (g.n.replace(/ /g, '').includes(colle) || g.a.replace(/ /g, '').includes(colle))), (g) => w.every((x) => debut(g.n + ' ' + g.a, x) || (x.length > 4 && (g.n + ' ' + g.a).split(' ').some((m) => m.length > 3 && presque(x, m)))), (g) => w.every((x) => x.length > 1 && debut(g.n + ' ' + g.a + ' ' + g.d, x))]) { const r = l.filter(f).map((g) => g.id); if (r.length) return r; }
    return [];
  }

  /** Vignette d'un jeu. */
  const carte = (g) => `
      <div class="gcard" role="listitem" data-game="${g.id}"${g.cle ? ' data-cache' : ''} style="--bg:${g.bg}">
        <button type="button" class="gplay" aria-label="${esc(g.nom)}">${art(g)}<span class="gname">${esc(g.nom)}</span></button>
        <span class="gcount" title="Joueurs en attente dans la partie publique / places"><b>0</b>/${g.max}</span>
        ${g.cle ? '' : `<button type="button" class="gfav" aria-pressed="false" aria-label="Favori : ${esc(g.nom)}" title="Mettre en haut de la liste">★</button>`}<span class="gvotes" hidden></span>
        <button type="button" class="ginfo" aria-label="À propos de ${esc(g.nom)}">i</button>
        <div class="gtip" role="tooltip"><p>${esc(g.desc)}</p><small>${g.min === g.max ? g.max : `${g.min} à ${g.max}`} places · ${g.modes.map((m) => esc(m.l)).join(', ')}</small></div>
      </div>`;
  function brancher(c, filtre) {
    c.querySelector('.gplay').onclick = () => (c.dataset.game ? GM.App.pick(GM.GAME_BY_ID[c.dataset.game]) : GM.App.pickRandom(filtre()));
    const info = c.querySelector('.ginfo'); if (info) info.onclick = () => c.classList.toggle('tip');
    c.onmouseleave = () => c.classList.remove('tip');
    const f = c.querySelector('.gfav'); if (f) f.onclick = () => { GM.Profil.favori(c.dataset.game); ranger(); };
  }
  /** Favoris en tête (après « Aléatoire »), le reste dans l'ordre du catalogue. */
  function ranger() {
    const grid = $('hubGrid'), F = GM.Profil.favoris(), de = (id) => grid.querySelector(`[data-game="${id}"]:not([data-cache])`);
    for (const id of [...F, ...GM.GAMES.map((g) => g.id).filter((id) => !F.includes(id))]) grid.append(de(id));
    grid.querySelectorAll('.gfav').forEach((b) => { const on = F.includes(b.parentNode.dataset.game); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Retirer des favoris' : 'Mettre en haut de la liste'; });
  }
  /** Votes du groupe, posés sur les vignettes. v : { jeu: [{ name, color }] }, ou null. */
  function votes(v) { document.querySelectorAll('#hubGrid .gcard[data-game]').forEach((c) => { const l = (v && v[c.dataset.game]) || [], b = c.querySelector('.gvotes'); c.classList.toggle('vote', !!l.length); b.hidden = !l.length; b.innerHTML = l.map((x) => `<i style="--c:${cleanColor(x.color, '#888888')}">${esc(x.name)}</i>`).join(''); }); }
  /** Montre les vignettes des jeux cachés débloqués (juste après « Aléatoire »), retire les autres. */
  function cache(l) {
    const grid = $('hubGrid'), v = [...grid.querySelectorAll('[data-cache]')]; if (v.map((c) => c.dataset.game).join() === l.map((g) => g.id).join()) return;
    v.forEach((c) => c.remove()); let r = grid.querySelector('[data-random]');
    for (const g of l) { r.insertAdjacentHTML('afterend', carte(g)); r = r.nextElementSibling; brancher(r); r.hidden = !!$('hubQ').value.trim(); }
  }

  function initHub() {
    const grid = $('hubGrid');
    let filtre = null; // catégorie affichée : « Aléatoire » pioche dedans
    grid.innerHTML = `
      <div class="gcard" role="listitem" data-random style="--bg:#000">
        <button type="button" class="gplay" aria-label="Aléatoire : un jeu au hasard">${art({ art: HASARD })}<span class="gname">Aléatoire</span></button>
        <button type="button" class="ginfo" aria-label="À propos de Aléatoire">i</button>
        <div class="gtip" role="tooltip"><p>Un jeu tiré au hasard dans la catégorie affichée.</p><small>${GM.GAMES.length} jeux possibles</small></div>
      </div>` + GM.GAMES.map(carte).join('');
    grid.querySelectorAll('.gcard').forEach((c) => brancher(c, () => filtre));
    ranger();
    const cats = $('hubCats');
    cats.innerHTML = GM.CATS.map(([n, l], i) => `<button type="button" class="${i ? '' : 'on'}" aria-pressed="${!i}">${esc(n)} <small>${l ? l.length : GM.GAMES.length}</small></button>`).join('');
    [...cats.children].forEach((b, i) => (b.onclick = () => {
      [...cats.children].forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      const l = filtre = GM.CATS[i][1];
      $('hubQ').value = ''; montrer(l);
    }));
    // Recherche : dans tous les jeux, quelle que soit la catégorie affichée
    const Q = $('hubQ'), vide = $('hubVide');
    function montrer(l, q) {
      grid.querySelectorAll('.gcard[data-game]').forEach((c) => { c.hidden = c.dataset.cache !== undefined ? !!q : !!l && !l.includes(c.dataset.game); });
      grid.querySelector('[data-random]').hidden = !!q;
      cats.classList.toggle('off', !!q); $('hubX').hidden = !q; vide.hidden = !(q && !grid.querySelector('.gcard:not([hidden])')); vide.textContent = vide.hidden ? '' : `Aucun jeu ne correspond à « ${q} ».`;
    }
    Q.oninput = () => { const q = Q.value.trim(), l = chercher(q); if (l) montrer(l, q); else montrer(filtre); };
    Q.onkeydown = (e) => { if (e.key === 'Escape') { Q.value = ''; Q.oninput(); } else if (e.key === 'Enter' && Q.value.trim()) { const c = grid.querySelector('.gcard:not([hidden]) .gplay'); if (c) { Q.blur(); c.click(); } } };
    $('hubX').onclick = () => { Q.value = ''; Q.oninput(); Q.focus(); };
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

  GM.Hub = { ME, saveMe, initHub, art, cache, ranger, votes };
})();
