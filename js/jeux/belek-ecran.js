/* Belek à la corde, côté écran : personnages, atelier, champ de réponse toujours tapable, fenêtres de manche. Règles : belek.js. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, esc = U.esc, B = (GM.Belek = GM.Belek || {}), IMG = 'img/belek/';
  B.PERSOS = [['chine', 'Chine'], ['allemagne', 'Allemagne'], ['etats-unis', 'États-Unis'], ['france', 'France'], ['royaume-uni', 'Royaume-Uni'], ['arabie', 'Arabie'], ['ecosse', 'Écosse'], ['grece', 'Grèce'], ['mexique', 'Mexique'], ['russie', 'Russie'], ['espagne', 'Espagne'], ['norvege', 'Norvège'], ['pays-bas', 'Pays-Bas'], ['pologne', 'Pologne'], ['irlande', 'Irlande'], ['japon', 'Japon'], ['inde', 'Inde'], ['coree', 'Corée du Sud'], ['turquie', 'Turquie'], ['egypte', 'Égypte'], ['nigeria', 'Nigeria'], ['canada', 'Canada'], ['perou', 'Pérou'], ['bresil', 'Brésil'], ['australie', 'Australie'], ['nouvelle-zelande', 'Nouvelle-Zélande']].map(([id, nom]) => ({ id, nom }));
  const perso = (id) => B.PERSOS.find((p) => p.id === id) || B.PERSOS[3], img = (id) => `${IMG}${perso(id).id}.svg`;
  B.valide = (id) => (B.PERSOS.some((p) => p.id === id) ? id : null); B.img = img; B.nomPerso = (id) => perso(id).nom;
  B.mots = { bouton: 'Changer de personnage', titre: 'Ton personnage', de: 'Personnage de' };

  /** Charge les mots à la première partie seulement (chez l'hôte) ; nouvel essai si le réseau a manqué. */
  let essai = 0;
  B.charger = () => {
    if (GM.BELEK_MOTS || typeof document === 'undefined' || Date.now() - essai < 5000) return; essai = Date.now();
    const s = document.createElement('script'); s.src = 'js/jeux/belek-mots.js'; s.onerror = () => { s.remove(); }; document.head.append(s);
  };
  B.precharger = () => { if (B.vues) return; B.vues = ['corde-0', 'corde-1', 'corde-2', 'corde-3', 'corde-4', 'rupture'].map((n) => { const i = new Image(); i.src = `${IMG}${n}.svg`; return i; }); };

  B.regles = () => {
    GM.App.openModal(`<h3>Belek à la corde</h3><ol class="bk-regles"><li>Une catégorie s’affiche. Si tu tiens la corde, tape une réponse qui n’a pas encore été dite : la corde passe au suivant.</li><li>La corde s’use et lâche au bout d’une durée secrète. Le poids écrase celui qui la tient : une vie en moins.</li><li>Tu peux préparer ton mot avant ton tour, il reste dans le champ.</li><li>Mot absent de la liste ? Demande un vote. Un seul « non » le refuse ; sans réponse en 5 secondes, c’est oui.</li><li>Un mot pouvoir se cache dans chaque catégorie. Qui le trouve fait tomber le poids sur qui il veut.</li><li>Le dernier en vie, joueur ou équipe, gagne.</li></ol><div class="actions"><button type="button" class="big" id="bkOk">Compris</button></div>`);
    document.getElementById('bkOk').onclick = () => GM.App.closeModal();
  };

  /* ---------- Salon : choix du personnage (aussi les tenues de Riposte : S est la série affichée, B ou GM.Tenues) ---------- */
  let grille = null;
  const cartes = () => { const { pris, moi, col } = grille.etat(), S = grille.S; return S.PERSOS.map((p) => { const q = pris[p.id], on = p.id === moi; return `<button type="button" data-perso="${p.id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${q && !on ? 'disabled' : ''}><img src="${S.img(p.id, col)}" alt="" loading="lazy"><b>${esc(p.nom)}</b>${q && !on ? `<small>${esc(q)}</small>` : ''}</button>`; }).join(''); };
  /** etat() → { pris : { personnage : nom du joueur }, moi } ; la grille suit les choix des autres tant qu'elle est ouverte. */
  B.choisir = (S, titre, etat, prendre) => {
    grille = { S, etat, prendre }; GM.App.openModal(`<h3>${esc(titre)}</h3>${S.mots.note ? `<p class="hint">${esc(S.mots.note)}</p>` : ''}<div class="bk-grille" id="bkGrille"></div>`); B.rafraichir();
    document.getElementById('bkGrille').onclick = (e) => { const b = e.target.closest('[data-perso]'); if (!b || b.disabled) return; GM.App.closeModal(); prendre(b.dataset.perso); };
  };
  B.rafraichir = () => { const g = document.getElementById('bkGrille'); if (g && grille) { const h = cartes(); if (g._h !== h) { g._h = h; g.innerHTML = h; } } };

  /* ---------- Partie ---------- */
  const POIDS = (on) => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><circle cx="12" cy="6" r="3"/><path d="M7 9h10l3 12H4z"/></svg>`;
  const GROS = '<svg class="bk-gros" viewBox="0 0 78 56" aria-hidden="true"><path d="M14 10h50l12 44H2z" fill="#4b4f55" stroke="#1a120c" stroke-width="3"/><circle cx="39" cy="8" r="6" fill="none" stroke="#8a8f96" stroke-width="3"/></svg>';
  const vies = (n, max) => `<span class="bk-vies" role="img" aria-label="${n} vie${n > 1 ? 's' : ''}">${Array.from({ length: Math.max(n, max) }, (_, k) => POIDS(k < n)).join('')}</span>`;
  const pose = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  const reste = (n, equipe, toi) => (n > 0 ? `Il ${equipe ? '' : toi ? 'te ' : 'lui '}reste ${n} vie${n > 1 ? 's' : ''}${equipe ? ' à l’équipe' : ''}.` : equipe ? 'L’équipe est éliminée.' : toi ? 'Tu es hors jeu.' : 'C’est l’élimination.');

  B.client = (C) => {
    B.precharger();
    C.ui.innerHTML = `<div class="bk"><header class="bk-haut"><div class="bk-plaque"><small></small><h2></h2></div><button type="button" class="bk-pause" hidden></button></header><div class="bk-eq"></div><div class="bk-bande"></div>
      <div class="bk-corps"><div class="bk-main"><div class="bk-scene"><div class="bk-poutre"></div><div class="bk-joueurs"></div><div class="bk-sol"></div></div><div class="bk-hero"></div>
      <p class="bk-tape"></p><p class="bk-retour" role="status"></p><div class="bk-voter" hidden><button type="button" class="bk-bois">Demander un vote</button></div><button type="button" class="bk-dits" aria-expanded="false"><span></span><b></b></button>
      <p class="bk-pret" hidden></p><form class="bk-form" autocomplete="off"><input name="mot" maxlength="40" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Ta réponse"><button class="bk-feu">Valider</button></form></div>
      <aside class="bk-cote"><h3>Déjà dit</h3><div class="bk-jetons"></div><h3>Ordre</h3><ol></ol></aside></div>
      <div class="bk-voile" hidden><div class="bk-fen"><div class="bk-txt"></div><form class="bk-form bk-chal" autocomplete="off" hidden><input name="chal" maxlength="40" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Ta réponse au challenge" placeholder="Vite !"><button class="bk-feu">Go</button></form><p class="bk-non" role="alert"></p></div></div></div>`;
    const R = C.ui.querySelector('.bk'), q = (s) => R.querySelector(s), champ = q('[name=mot]'), form = q('.bk-main .bk-form'), chal = q('.bk-chal'), cq = q('[name=chal]'), voile = q('.bk-voile'), txt = q('.bk-txt'), pause = q('.bk-pause');
    const moi = C.me, ici = moi >= 0 && C.P[moi].type === 'human' ? C.P.map((_, i) => i).filter((i) => C.P[i].type === 'human') : moi >= 0 ? [moi] : []; // places jouées sur cet écran
    let sig = '', cle = '', av = {}, envoi = '', refuse = '', dernierFb = 0, haut = 0, large = 0, tel = '', kb = false, tapeA = 0, tapeS = '', fini = false;
    const jeu = () => C.v || null, vit = (g, i) => i >= 0 && !(C.snap.out || [])[i] && (g.tl ? g.tl[C.P[i].team] > 0 : g.l[i] > 0), nom = (i) => esc(C.name(i)), T = () => C.cfg.teams;
    const monTour = (g) => g.ph === 'jeu' && !g.pa && ici.includes(g.tu), feu = (s) => `<b class="bk-or">${s}</b>`, lui = (i) => (ici.length === 1 && i === moi ? 'toi' : nom(i));
    const secoue = (f) => { f.classList.remove('bk-secoue'); void f.offsetWidth; f.classList.add('bk-secoue'); };

    /* Garder le champ actif : toucher un bouton ne ferme ni le clavier, ni la frappe en cours */
    const garde = (e) => { const a = document.activeElement; if ((a === champ || a === cq) && e.target.closest('button')) e.preventDefault(); };
    R.addEventListener('pointerdown', garde); R.addEventListener('mousedown', garde);
    form.onsubmit = (e) => { e.preventDefault(); const g = jeu(), s = champ.value.trim(); if (!g || !s) return; if (!monTour(g)) { pret(g); return; } envoi = s; C.send({ t: 'm', s, n: g.n }); };
    champ.oninput = () => { const g = jeu(); if (g) pret(g); };
    q('.bk-voter button').onclick = () => { const g = jeu(); if (g && g.rj) C.send({ t: 'dv', id: g.rj.id, n: g.n }); };
    q('.bk-dits').onclick = (e) => { const o = R.classList.toggle('bk-ouvert'); e.currentTarget.setAttribute('aria-expanded', o); };
    q('.bk-cote').onclick = () => R.classList.remove('bk-ouvert');
    pause.onclick = () => C.send({ t: 'pa' });
    chal.onsubmit = (e) => { e.preventDefault(); const g = jeu(), s = cq.value.trim(); if (!g || !g.ch || g.ch.s !== 'q' || !s) return; if (B.bonne(g.ch.q, s)) { q('.bk-non').textContent = ''; C.send({ t: 'q', s, i: g.ch.i }); } else { q('.bk-non').textContent = 'Non !'; cq.select(); secoue(chal); } };
    voile.onclick = (e) => { const b = e.target.closest('button[data-a]'), g = jeu(); if (!b || !g) return; const a = b.dataset.a, v = +b.dataset.v; if (a === 'v') C.send({ t: 'v', v }); else if (a === 'c') C.send({ t: 'c', c: v }); else if (a === 'qw') C.send({ t: 'qw', w: v, i: g.ch ? g.ch.i : 0 }); else C.send({ t: a }); };

    function pret(g) { const p = q('.bk-pret'), v = !!champ.value.trim() && !monTour(g) && !champ.disabled; p.hidden = !v; if (v) p.textContent = `Mot prêt. ${C.touch ? 'Touche Valider' : 'Appuie sur Entrée'} dès que la corde arrive ${ici.length > 1 ? 'chez vous' : 'chez toi'}.`; }
    /** Téléphone debout, couché, ou écran large ; le clavier ouvert réduit la zone visible sans changer de disposition. */
    function format() {
      const vv = window.visualViewport, h = vv ? vv.height : innerHeight, a = document.activeElement, saisit = a === champ || a === cq;
      if (innerWidth !== large) { large = innerWidth; haut = 0; } if (!saisit || !haut) haut = Math.max(h, innerHeight); else haut = Math.max(haut, h);
      const k = C.touch && saisit && h < haut * 0.8, m = haut < 500 && large > haut ? 'couche' : large < 760 ? 'tel' : 'pc', ras = k && h < 230;
      const c = `bk bk-${m}${m === 'pc' ? '' : ' bk-petit'}${k ? ' bk-kb' : ''}${ras ? ' bk-ras' : ''}`; if (c !== tel) { R.classList.remove(...tel.split(' ').filter(Boolean)); R.classList.add(...c.split(' ')); tel = c; if (k !== kb) R.classList.remove('bk-ouvert'); kb = k; C.ui.closest('#arcade').classList.toggle('bk-clavier', k); sig = ''; }
      if (k) { R.style.setProperty('--vh', `${h}px`); R.style.setProperty('--vt', `${vv ? vv.offsetTop : 0}px`); }
    }

    /* ---------- Atelier ---------- */
    function atelier(g) {
      const tu = g.tu, corde = `<img class="bk-corde u${g.u}" src="${IMG}corde-${g.u}.svg" alt="La corde et son poids">`, P = C.P, eq = (i) => (g.tl ? `--e:${T()[P[i].team].c}` : ''), mode = g.tl ? ' eq' : '';
      q('.bk-plaque small').textContent = g.r ? `Manche ${g.r} · Catégorie` : 'Belek à la corde'; q('.bk-plaque h2').textContent = g.ca || 'Chargement des mots…';
      pause.hidden = !g.un; pause.textContent = g.pa ? '▶' : 'II'; pause.setAttribute('aria-label', g.pa ? 'Reprendre' : 'Pause');
      pose(q('.bk-eq'), g.tl ? g.tl.map((n, t) => `<div style="--e:${T()[t].c}"><b>${esc(T()[t].n)}</b>${vies(n, g.x)}</div>`).join('') : '');
      const n = P.length, w = Math.min(128, (R.clientWidth - 320) / n), hs = R.clientHeight - (g.tl ? 385 : 335); R.style.setProperty('--s', U.clamp(Math.min(w / 128, hs / 385), 0.4, 1).toFixed(3));
      pose(q('.bk-joueurs'), P.map((p, i) => { const v = vit(g, i), t = v && i === tu; return `<div class="bk-j${t ? ' tour' : ''}${v ? '' : ' mort'}${mode}" style="${eq(i)}"><div class="bk-haut-j">${v ? (t ? corde : '<i></i>') : GROS}</div><img class="bk-p" src="${img(g.c[i])}" alt=""><b>${nom(i)}${ici.length === 1 && i === moi ? ' (toi)' : ''}</b>${v ? (g.tl ? '' : vies(g.l[i], g.x)) : '<small>Éliminé</small>'}</div>`; }).join(''));
      pose(q('.bk-bande'), P.map((p, i) => { const v = vit(g, i); return `<div class="${v && i === tu ? 'tour' : ''}${v ? '' : ' mort'}${mode}" style="${eq(i)}"><i><img src="${img(g.c[i])}" alt=""></i><b>${nom(i)}</b>${v && !g.tl ? vies(g.l[i], g.x) : ''}</div>`; }).join(''));
      pose(q('.bk-hero'), tu < 0 ? '' : `<div class="bk-poutre"></div>${corde}<img class="bk-p" src="${img(g.c[tu])}" alt=""><div class="bk-sol"></div><b>${ici.length === 1 && tu === moi ? 'À toi !' : `Corde chez ${nom(tu)}`}</b>`);
      pose(q('.bk-jetons'), g.us.length ? g.us.map((u) => `<span>${esc(u)}</span>`).join('') : '<em>Rien pour l’instant</em>');
      q('.bk-dits span').textContent = `Déjà dit : ${g.us.length ? g.us.slice(0, 6).join(', ') : 'rien'}`; q('.bk-dits b').textContent = g.nu || '';
      pose(q('.bk-cote ol'), g.or.map((i, k) => `<li class="${k ? '' : 'bk-or'}">${nom(i)}${k ? '' : ' (en cours)'}</li>`).join(''));
    }

    /* ---------- Champ de réponse ---------- */
    function reponse(g) {
      const tour = monTour(g), vivant = ici.some((i) => vit(g, i)), actif = vivant && g.ph !== 'over', f = g.fb;
      champ.disabled = !actif; champ.classList.toggle('attend', !tour); q('.bk-main .bk-feu').disabled = !tour;
      champ.placeholder = !actif ? (moi < 0 ? 'Tu regardes la partie' : g.ph === 'over' ? 'Partie terminée' : 'Tu es hors jeu, regarde la suite') : tour ? (ici.length > 1 ? `${C.name(g.tu)}, à toi !` : 'À toi ! Ta réponse…') : 'Prépare ton mot…';
      if (g.r !== av.r) { champ.value = ''; envoi = refuse = ''; }
      else if ((envoi || refuse) && g.n !== av.n) { if ([envoi, refuse].includes(champ.value.trim())) champ.value = ''; envoi = refuse = ''; } // mot accepté : ce qu'on a tapé entre-temps reste
      q('.bk-retour').textContent = f ? f.t : ''; q('.bk-retour').className = `bk-retour ${f ? 'bk-' + f.k : ''}`;
      if (f && f.id !== dernierFb) { if (f.k === 'bad' && envoi && ici.includes(g.tu)) { secoue(form); if (document.activeElement === champ && champ.value.trim() === envoi) champ.select(); refuse = envoi; envoi = ''; } dernierFb = f.id; }
      q('.bk-voter').hidden = !(tour && g.rj); q('.bk-tape').textContent = g.ph === 'jeu' && g.ty && !ici.includes(g.tu) ? `${C.name(g.tu)} tape : ${g.ty}` : '';
      if (!C.touch && actif && g.ph === 'jeu' && av.ph !== 'jeu' && document.activeElement !== champ && document.getElementById('modal').hidden && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) champ.focus();
      pret(g);
    }

    /* ---------- Fenêtres de manche ---------- */
    const crash = (id) => `<div class="bk-crash"><img class="bk-chute" src="${IMG}rupture.svg" alt=""><img class="bk-plat" src="${img(id)}" alt=""></div>`;
    const secret = (g) => (g.rv ? `<p class="bk-secret">Le mot pouvoir était : ${feu(esc(g.rv.m))} (${g.rv.q >= 0 ? `trouvé par ${nom(g.rv.q)}` : 'personne ne l’a trouvé'})</p>` : ''), cd = '<b data-cd></b>', barre = (n) => `<div class="bk-barre"><i data-barre="${n}"></i></div>`;
    const btn = (a, v, t, c) => `<button type="button" class="${c || 'bk-feu'}" data-a="${a}" data-v="${v}">${t}</button>`;
    const cibles = (l) => `<div class="bk-cibles">${l.map(([a, v, id, t]) => btn(a, v, `<img src="${img(id)}" alt=""><b>${t}</b>`, 'bk-cible')).join('')}</div>`;
    const FEN = {
      charge: () => '<h2>Préparation</h2><p>Chargement des catégories…</p>',
      intro: (g) => `<h2>Manche ${g.r}</h2><small class="bk-lab">Catégorie</small><p class="bk-cat">${esc(g.ca)}</p><p>La corde commence chez ${feu(lui(g.tu))}.</p><p class="bk-note">Un mot pouvoir se cache dans cette catégorie…</p>${g.un ? (ici.length ? btn('go', 0, 'C’est parti !') : '') : `<p class="bk-note">Départ dans ${cd}</p>`}`,
      pop: (g) => `<div class="bk-belek">BELEK !</div>${crash(g.c[g.ms.v])}<p class="bk-fort">La corde a lâché sur ${feu(lui(g.ms.v))}${g.tl ? ` (${esc(T()[g.ms.t].n)})` : ''}.</p><p class="bk-note">${reste(g.ms.l, !!g.tl, ici.length === 1 && g.ms.v === moi)}</p>${secret(g)}${g.bo ? '' : g.un ? (ici.length ? btn('go', 0, 'Manche suivante') : '') : `<p class="bk-note">Manche suivante dans ${cd}</p>`}`,
      coup: (g) => `<div class="bk-belek bk-dore">MOT POUVOIR !</div>${crash(g.c[g.ms.v])}<p class="bk-fort">${feu(nom(g.ms.d))} fait tomber le poids sur ${feu(g.tl ? esc(T()[g.ms.t].n) : lui(g.ms.v))}.</p><p class="bk-note">${reste(g.ms.l, !!g.tl, ici.length === 1 && g.ms.v === moi)}${g.bo ? '' : ' La corde reprend.'}</p>`,
      pouvoir: (g) => { const a = ici.includes(g.pf), l = g.tl ? g.tl.map((n, t) => t).filter((t) => t !== C.P[g.pf].team && g.tl[t] > 0).map((t) => ['c', t, g.c[C.P.findIndex((p, i) => p.team === t && vit(g, i))], esc(T()[t].n)]) : C.P.map((_, i) => i).filter((i) => i !== g.pf && vit(g, i)).map((i) => ['c', i, g.c[i], nom(i)]); return `<div class="bk-belek bk-dore">MOT POUVOIR !</div><p class="bk-fort">${feu(nom(g.pf))} a trouvé le mot secret « ${esc(g.us[0] || '')} ».</p>${a ? `<p>${ici.length > 1 ? `${nom(g.pf)}, choisis` : 'Choisis'} sur qui faire tomber le poids :</p>${cibles(l)}` : '<p>Choix de la victime en cours… La corde est en pause.</p>'}<p class="bk-note">Tirage au hasard dans ${cd}</p>`; },
      vote: (g) => { const o = g.vo, l = ici.filter((i) => o.l.includes(i)), peut = l.some((i) => !(i in o.v)); return `<h2>Vote</h2><p>${nom(o.by)} propose pour <b>${esc(g.ca)}</b> :</p><p class="bk-cat">« ${esc(o.w)} »</p>${peut ? `<div class="bk-rang">${btn('v', 1, ici.length > 1 ? 'Tout le monde accepte' : 'Oui')}${btn('v', 0, ici.length > 1 ? 'Refusé' : 'Non', 'bk-bois')}</div>` : `<p class="bk-fort">${l.length ? 'Vote enregistré.' : 'Les autres votent…'} (${Object.keys(o.v).length} / ${o.l.length})</p>`}${barre(B.T_VOTE)}<p class="bk-note">La corde est en pause. Un seul « non » refuse le mot. Sans réponse en 5 s, c’est oui.</p>`; },
      chal: (g) => {
        const c = g.ch, Q = B.QUESTIONS[c.q], viv = C.P.map((_, i) => i).filter((i) => vit(g, i)), score = `<div class="bk-jetons">${viv.map((i) => `<span>${nom(i)} : ${c.sc[i] || 0}</span>`).join('')}</div>`;
        if (c.s === 'f') return `<div class="bk-belek bk-dore petit">FIN DU CHALLENGE</div>${score}<p class="bk-fort">${c.g.length ? `${c.g.map((x) => feu(g.tl ? esc(T()[x].n) : nom(x))).join(' et ')} ${c.g.length > 1 || g.tl ? 'récupèrent' : 'récupère'} une vie !` : 'Personne ne récupère de vie.'}</p><p class="bk-note">La corde reprend dans ${cd}</p>`;
        const t = `<div class="bk-belek bk-dore petit">CHALLENGE RAPIDITÉ !</div><small class="bk-lab">Question ${c.i + 1} / 3</small><p class="bk-cat">${esc(Q.q)}</p>`;
        if (c.s === 'r') return `${t}<p class="bk-secret">Réponse : ${feu(esc(Q.r))}</p><p class="bk-fort">${c.w < 0 ? 'Personne n’a trouvé.' : ici.length === 1 && c.w === moi ? feu('Tu as été le plus rapide !') : `${feu(nom(c.w))} a été le plus rapide !`}</p>${score}`;
        const l = ici.filter((i) => vit(g, i)); return `${t}${ici.length > 1 ? `<p>Qui a répondu en premier ?</p>${cibles(l.map((i) => ['qw', i, g.c[i], nom(i)]))}${g.un ? btn('qw', -1, 'Personne', 'bk-bois') : ''}` : ''}${g.un ? '' : barre(B.T_QUESTION)}${score}<p class="bk-note">La corde est en pause. Tout le monde répond en même temps : le plus rapide marque le point.</p>`;
      },
      over: (g) => { const v = C.P.map((_, i) => i).filter((i) => vit(g, i)), m = C.P.map((_, i) => i).filter((i) => !v.includes(i)); return `<h2 class="bk-titre">${esc(C.snap.ov ? C.snap.ov.t : '')}</h2><div class="bk-podium">${v.map((i) => `<div><img src="${img(g.c[i])}" alt=""><b>${nom(i)}</b></div>`).join('')}</div><div class="bk-ecrases">${m.map((i) => `<div>${GROS}<img src="${img(g.c[i])}" alt=""><b>${nom(i)}</b></div>`).join('')}</div>${secret(g)}<p class="bk-note">${g.r} manche${g.r > 1 ? 's' : ''} jouée${g.r > 1 ? 's' : ''}.</p>`; },
      pause: () => `<h2>Pause</h2><p>La corde est figée.</p>${ici.length ? btn('pa', 0, 'Reprendre') : ''}`,
    };
    function fenetre(g) {
      const p = g.pa ? 'pause' : g.ph, k = p === 'jeu' ? '' : JSON.stringify([p, g.r, g.ms, g.pf, g.vo, g.ch && [g.ch.i, g.ch.s], C.snap.out, p === 'over' && C.snap.ov && C.snap.ov.t]);
      if (k === cle) return; const avant = cle; cle = k; voile.hidden = !k; voile.className = `bk-voile ${p === 'over' ? 'bk-over' : p === 'chal' ? 'bk-chal-v' : ''}`; if (!k) { if (document.activeElement === cq || (kb && document.activeElement !== champ)) champ.focus(); chal.hidden = true; return; }
      const c = p === 'chal' ? g.ch : null, seul = c && c.s !== 'f' && ici.length === 1 && vit(g, moi); txt.innerHTML = FEN[p](g); q('.bk-non').textContent = '';
      if (chal.hidden === !!seul) chal.hidden = !seul; if (seul && c.s === 'q') { cq.value = ''; if (document.activeElement !== cq) cq.focus(); } else if (!seul && document.activeElement === cq) champ.focus();
      if (!avant) voile.scrollTop = 0; if (!C.touch && g.un) { const b = txt.querySelector('[data-a=go]'); if (b && !champ.value) b.focus(); }
    }

    return {
      resize() { sig = ''; },
      close() { C.ui.closest('#arcade').classList.remove('bk-clavier'); fini = true; },
      draw(c, w, h, g0, dt, s) {
        if (fini) return; const g = Object.assign({}, g0, { tu: s.tu }); C.v = g; format();
        const k = JSON.stringify([Object.assign({}, g, { tm: 0 }), s.out, s.ov]);
        if (k !== sig) { sig = k; atelier(g); reponse(g); fenetre(g); av = { r: g.r, n: g.n, ph: g.ph }; }
        for (const e of txt.querySelectorAll('[data-cd]')) { const t = `${Math.max(1, Math.ceil(g.tm))} s`; if (e.textContent !== t) e.textContent = t; }
        for (const e of txt.querySelectorAll('[data-barre]')) e.style.width = `${U.clamp(g.tm / e.dataset.barre, 0, 1) * 100}%`;
        // Ce que tape celui qui tient la corde, au plus sept fois par seconde
        if (monTour(g)) { const t = performance.now(), v = `${g.n}|${champ.value}`; if (v !== tapeS && t - tapeA > 140) { tapeS = v; tapeA = t; C.send({ t: 'ty', s: champ.value, n: g.n }); } }
      },
    };
  };
})();
