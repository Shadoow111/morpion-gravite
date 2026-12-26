/* Interface : accueil, salon (hôte / invités / spectateurs), partie, ciblage des pouvoirs, easter egg. */
(function () {
  'use strict';
  const GM = window.GM;
  const byId = (id) => document.getElementById(id);
  // Le morpion garde son salon spécialisé (#lobbyMorpion) dont les champs portent d'autres identifiants :
  // pendant une session morpion, $('count') désigne donc #countM, $('lobbyTitle') #lobbyMorpionTitle, etc.
  const MORPION_IDS = { lobby: 'lobbyMorpion', lobbyTitle: 'lobbyMorpionTitle', lobbySub: 'lobbyMorpionSub', lobbyLink: 'lobbyMorpionLink', linkInput: 'lobbyMorpionLinkInput', copyLink: 'lobbyMorpionCopyLink' };
  const MORPION_ID = 'gravity-tictactoe';
  const gameIdOf = () => (sess && sess.gameId) || '';
  const isMorpion = () => gameIdOf() === MORPION_ID;
  // Une partie publique de morpion s'affiche dans le salon commun : ses réglages ne sont pas modifiables.
  const morpUI = () => isMorpion() && !sess.pub;
  const lobbyId = () => (morpUI() ? 'lobbyMorpion' : 'lobby');
  const $ = (id) => (morpUI() && (byId(MORPION_IDS[id] || id + 'M'))) || byId(id);
  const SYM = ['✕', '◯', '▲', '■', '◆', '★', '✚', '♥'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Pseudo : sans caractères de contrôle, invisibles (largeur nulle) ni de direction (pour qu'on ne puisse pas imiter un autre joueur).
  const cleanName = (s, d) => (String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) || d);
  const MAX_MEMBERS = 24;      // participants max. dans une partie (joueurs + spectateurs)
  const MAX_PASS_TRIES = 5;    // essais de mot de passe par connexion
  const cleanColor = (c, d) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : d);

  /* ================= Profil local ================= */
  const { ME, saveMe } = GM.Hub;
  const cleanSkin = (x) => (GM.SKINS.includes(x) ? x : '');

  /* ================= Réglages (hôte) ================= */
  const DEFAULTS = {
    count: 2, cols: 8, rows: 6, winCount: 5, winMode: 'group', powersOn: true, powers: GM.POWERS.map((p) => p.id),
    boxChance: 0.3, maxBoxes: 2, maxInv: 3, gravity: 28, friction: 0.3, botLevel: 'normal',
  };
  function loadSettings() {
    const s = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      const saved = JSON.parse(localStorage.getItem('mg-settings') || 'null');
      if (saved) for (const k of Object.keys(s)) if (saved[k] != null) s[k] = saved[k];
    } catch (e) { /* ignore */ }
    s.powers = s.powers.filter((id) => GM.POWER[id]);
    s.boxChance = Math.max(0, Math.min(1, +s.boxChance || 0));
    if (!GM.Bot.LEVELS[s.botLevel]) s.botLevel = 'normal';
    return s;
  }

  /* ================= Session ================= */
  // sess.kind : 'host' | 'client'
  let sess = null;
  let renderer = null;
  let hudSig = '';
  let lastMsg = 0;
  let lastViewer = 0;

  let enAttente = null, morpRj = null, morpRec = null;
  const revoit = () => GM.Arcade.rejeu || !!morpRj;
  function finRejeu() { const id = enAttente; enAttente = null; if (!id || !sess) return; show(id); if (id === 'lobby') renderLobby(); }
  function finMorp(muet) { const j = morpRj; morpRj = null; if (j) j.ferme(true); if (!muet) { hudSig = ''; finRejeu(); } }

  function show(id) {
    // quelqu'un revoit la partie : l'écran suivant attend qu'il ait fini
    enAttente = null;
    if (sess && sess.essai && (id === 'lobby' || id === 'hub')) return backToMenu(); // carte essayée depuis l'éditeur : on y revient
    if (sess && revoit() && (id === 'lobby' || id === 'hub')) { enAttente = id; return; }
    if (id === 'lobby') id = lobbyId();
    if (morpRj) finMorp(true);
    if (id !== 'arcade') GM.Arcade.close();
    for (const s of ['hub', 'lobby', 'lobbyMorpion', 'game', 'arcade', 'editeur']) byId(s).hidden = s !== id;
    if (id !== 'game') byId(id).scrollTop = 0;
    document.body.classList.toggle('ingame', id === 'game' || id === 'arcade');
    document.body.classList.toggle('inarcade', id === 'arcade');
    if (id === 'hub') renderParty();
    report();
    $('chat').hidden = !sess || !(sess.kind === 'host' || sess.room);
    if (id === 'game') { renderer.resize(); renderer.resetView(); } else if (renderer) renderer.clearBoardFx();
  }
  function setMsg(t) { $('setupMsg').textContent = t || ''; }

  /** Annonce à l'annuaire à quel jeu je joue. */
  function report() {
    const inGame = !byId('game').hidden || !byId('arcade').hidden;
    GM.Dir.report(sess && sess.gameId && (sess.pub || inGame) ? sess.gameId : null, !inGame);
  }

  function endSession() {
    if (sess && sess.net) sess.net.close();
    if (sess && sess.kind === 'host') sessionStorage.removeItem(CLE_HOTE);
    sess = null; voile(); if (morpRj) finMorp(true); morpRec = null;
    $('over').hidden = true;
    GM.Arcade.close();
    closeModal();
    resetChat();
  }
  function backToMenu(msg) {
    const essai = sess && sess.essai;
    endSession();
    if (essai) return GM.Editeur.ouvrir();
    show('hub');
    $('passBox').hidden = true;
    history.replaceState(null, '', location.pathname);
    setMsg(typeof msg === 'string' ? msg : '');
  }

  /* ================= Accueil ================= */
  function initLanding() {
    GM.Hub.initHub();
    byId('meName').value = ME.name; byId('meColor').value = ME.color; byId('meSkin').textContent = ME.skin || '🙂';
    byId('meName').onchange = () => { readName(); sendProfile(); };
    byId('meColor').onchange = () => { ME.color = byId('meColor').value; saveMe(); sendProfile(); };
    byId('meSkin').onclick = () => skinPicker(() => { byId('meSkin').textContent = ME.skin || '🙂'; sendProfile(); });
    byId('meProfil').onclick = () => { readName(); GM.Profil.ouvrir(ME, changerProfil); };
    addEventListener('hashchange', ouvrirLien);
    byId('createBtn').onclick = () => openSession();
    byId('editBtn').onclick = () => { readName(); GM.Editeur.ouvrir(); };
    show('hub');
    $('joinForm').onsubmit = (e) => { e.preventDefault(); joinRoom($('joinCode').value); };
    $('passBtn').onclick = sendPassword;
    $('joinPass').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); sendPassword(); } };
    const q = new URLSearchParams(location.search).get('join');
    ouvrirLien();
    if (reprendreHote(q && q.toUpperCase())) return;
    if (q) { $('joinCode').value = q.toUpperCase(); joinRoom(q); }
  }

  /** Pseudo, couleur ou avatar changés depuis la fenêtre du profil. */
  function changerProfil(quoi, v) {
    if (quoi === 'favoris') return GM.Hub.ranger();
    if (quoi === 'avatar') return skinPicker(() => { changerProfil('skin', ME.skin); GM.Profil.ouvrir(ME, changerProfil); });
    if (quoi === 'nom') ME.name = cleanName(v, ME.name); else if (quoi === 'couleur') ME.color = cleanColor(v, ME.color); else ME.skin = cleanSkin(v);
    saveMe(); byId('meName').value = ME.name; byId('meColor').value = ME.color; byId('meSkin').textContent = ME.skin || '🙂'; sendProfile();
  }
  /** Adresse qui contient quelque chose : profil, carte de l'éditeur, liste de mots. */
  async function ouvrirLien() {
    const l = await GM.Lien.lire(location.hash); if (!/^#(carte|mots|profil)=/.test(location.hash)) return; history.replaceState(null, '', location.pathname + location.search);
    if (!l || (l.type === 'profil' ? !GM.Profil.recevoir(l.texte, ME, changerProfil) : !GM.Editeur.recevoir(l.type, l.texte))) setMsg('Ce lien est abîmé : redemande-le à la personne qui te l’a envoyé.');
  }
  /** Compte la partie dans le profil (une seule fois). */
  function noterFin() {
    if (!sess || sess.essai || !sess.gameId || sess.compte === sess.gameNo && !isMorpion()) return; const i = myPlayerIdx(); if (i < 0) return;
    if (isMorpion()) { const v = sess.view; if (!v || v.phase !== 'over' || sess.compte === v || v.players.length < 2) return; sess.compte = v; return GM.Profil.noter(sess.gameId, !v.draw && v.winner === i, `${sess.code}${v.turnCount}${v.players.map((p) => p.name)}`); }
    const S = GM.Arcade.state, s = S && (S.local ? S.local() : S.last); if (!s || !s.ov || S.players.length < 2) return; sess.compte = sess.gameNo;
    GM.Profil.noter(sess.gameId, GM.Tournoi.gagne(S.def, S.cfg, S.players, s.sc, s.ov, i), `${sess.code}${sess.gameId}${sess.gameNo}${s.sc}`);
  }

  /* ================= Hôte ================= */
  /** Ouvre une partie dont cet écran est l'hôte. o : { pub, code, game } */
  const hoteNeuf = (o) => ({
    kind: 'host', phase: 'lobby', net: null, offline: false, code: null, password: '', pub: !!o.pub,
    settings: {}, opt: { vote: false, salon: false },
    members: [{ id: 'host', cid: ME.cid, tab: TAB, name: ME.name, color: ME.color, skin: ME.skin, voeux: mesVoeux(), isHost: true, manualSpec: false }],
    seats: [], conns: new Map(), pending: new Set(), bans: new Set(), nextId: 1, seatMap: {}, absents: [],
    game: null, view: null, chat: [], mutedKeys: new Set(), solo: new Set(), cdAt: 0, gameId: null,
  });
  function openSession(o) {
    o = o || {};
    readName();
    endSession();
    setMsg('');
    sess = hoteNeuf(o);
    if (o.game) chooseGame(o.game); else show('hub');
    if (o.seul || !GM.Net.available()) { sess.offline = true; refresh(); return; }
    const mySess = sess;
    GM.Net.host({
      code: o.code,
      onTaken() { if (sess === mySess && mySess.net) return perdreHote(); if (sess === mySess) setTimeout(() => { if (sess === mySess) if (o.stuck) tryPublic(o.game, o.n + 1, true); else tryPublic(o.game, o.n, true, true); }, 400); }, // code réservé mais injoignable deux fois de suite : salle fantôme, on passe à la suivante
      onOpen(api) {
        if (sess !== mySess) return api.close();
        sess.net = api;
        sess.code = api.code;
        refresh();
      },
      onError(e) {
        if (sess !== mySess) return;
        if (!sess.net) { sess.offline = true; refresh(); }
        else if (e.type !== 'peer-unavailable') console.warn('Réseau :', e.type);
      },
      onData(conn, m) { if (sess === mySess) hostOnData(conn, m); },
      onLeave(conn) { if (sess === mySess) hostOnLeave(conn); },
    });
  }
  function readName() { if (byId('meName').value) ME.name = cleanName(byId('meName').value, ME.name); saveMe(); }
  function refresh() { if (!sess) return; finBoutons(); if (byId('tourBox') && sess.kind === 'host' && sess.planN !== tourN()) openTour(); if (!byId('hub').hidden) renderParty(); else if (sess.phase === 'lobby') renderLobby(); }

  /** Clic sur une vignette : l'hôte d'une partie privée choisit le jeu, sinon on part en partie rapide. */
  function pick(game) {
    if (sess && sess.kind === 'client' && sess.room && sess.room.votes) return sess.net.send({ t: 'vote', g: game.id });
    if (sess && voteOuvert()) return voter('host', game.id);
    if (sess && sess.kind === 'client') { if (sess.room) setMsg('Seul l’hôte de la partie choisit le jeu.'); return; }
    if (sess) return chooseGame(game);
    if (!GM.Net.available()) return openSession({ game });
    tryPublic(game, 0);
  }

  /** Vignette « Aléatoire » : un jeu au hasard parmi « ids » (catégorie affichée), jamais deux fois de suite le même, et avec assez de places pour le groupe. */
  let dernierHasard = null;
  function pickRandom(ids) {
    const n = sess && sess.kind === 'host' ? sess.members.filter((m) => !m.manualSpec).length : 1;
    const places = GM.GAMES.filter((g) => g.max >= n), choix = places.filter((g) => !ids || ids.includes(g.id)), l = choix.length ? choix : places.length ? places : GM.GAMES;
    const neuf = l.filter((g) => g.id !== dernierHasard && !(sess && g.id === sess.gameId)), game = GM.U.pick(neuf.length ? neuf : l);
    if (!sess || sess.kind === 'host') dernierHasard = game.id;
    pick(game);
  }

  /* ---------- Vote du prochain jeu (réglage de l'hôte) : on clique sur une vignette, la plus demandée est choisie ---------- */
  const voteOuvert = () => sess.kind === 'host' && sess.opt.vote && !sess.gameId && sess.members.length > 1;
  const votants = () => sess.members.filter((m) => sess.vote && sess.vote[m.id]);
  function voter(id, g) {
    const j = GM.GAME_BY_ID[g]; if (!voteOuvert() || !j || (j.cle && !GM.cache(sess.password).includes(j)) || !member(id)) return; const v = sess.vote = sess.vote || {}; if (v[id] === g) delete v[id]; else v[id] = g;
    sess.voteFin = votants().length === sess.members.length ? Date.now() + 3000 : 0; broadcastRoom();
  }
  function cloreVote() {
    const n = {}; for (const m of votants()) n[sess.vote[m.id]] = (n[sess.vote[m.id]] || 0) + 1; const l = Object.keys(n), max = Math.max(...Object.values(n)), t = l.filter((k) => n[k] === max); if (!l.length) return; const g = GM.GAME_BY_ID[GM.U.pick(t)];
    sess.vote = null; sess.voteFin = 0; const txt = `Vote : « ${g.nom} », ${max} voix${t.length > 1 ? ' (tirage au sort entre ex æquo)' : ''}`; chooseGame(g); toast(txt); if (sess.net) sess.net.broadcast({ t: 'annonce', x: txt });
  }
  const texteVote = (r) => { const n = Object.keys(r.votes).length, t = r.members.length; return `Votez pour le prochain jeu en touchant une vignette : ${n} vote${n > 1 ? 's' : ''} sur ${t}.${n === t ? ' Tout le monde a voté !' : ''}`; };
  /** Mode salon : cet écran montre la partie à tous, les téléphones servent de manettes ; l'hôte ne joue donc pas ici. */
  function modeSalon(on) { sess.opt.salon = on; const h = member('host'); if (sess.gameId && on) moveMember('host', 'spec'); h.manualSpec = on; if (sess.gameId) autofill(); broadcastRoom(); }
  const lienPartie = (code) => location.origin + location.pathname + '?join=' + code;
  function montrerQR(code) { const u = lienPartie(code); openModal(`<div class="qr-g"><h3>Partie ${esc(code)}</h3>${GM.QR.svg(u)}<p class="hint">Vise ce code avec l’appareil photo d’un téléphone pour rejoindre la partie.</p><div class="actions"><button type="button" class="ghost" id="qrCopie">Copier le lien</button><button type="button" class="big" id="qrOk">Fermer</button></div></div>`); byId('qrOk').onclick = closeModal; byId('qrCopie').onclick = (e) => copyText(u, e.target); }

  /** Derniers réglages de l'hôte pour ce jeu (ceux d'origine en partie publique). */
  function reglages(game) {
    let saved = {};
    if (!sess.pub) try { saved = JSON.parse(localStorage.getItem('mg-set-' + game.id) || '{}') || {}; } catch (e) { /* réglages illisibles : valeurs par défaut */ }
    const st = GM.gameDefaults(game, saved.mode);
    // réglages enregistrés avant « Au hasard » : la carte n'avait pas été choisie exprès
    for (const p of game.params) if (saved[p.k] !== undefined && (saved.hz || !p.carte)) st[p.k] = GM.cleanParam(p, saved[p.k]);
    return st;
  }
  function chooseGame(game) {
    if (!sess || sess.kind !== 'host') return;
    sess.tour = null; sess.vote = null; sess.voteFin = 0;
    sess.gameId = game.id;
    sess.solo = new Set(); sess.cdAt = 0;
    sess.seats = [];
    if (game.special === 'morpion') {
      sess.settings = sess.pub ? JSON.parse(JSON.stringify(DEFAULTS)) : loadSettings();
      if (sess.pub) resizeSeats(game.max);
      else { sess.settings.count = Math.min(8, Math.max(sess.settings.count, sess.members.filter((m) => !m.manualSpec).length)); resizeSeats(sess.settings.count); initSettingsForm(); }
    } else {
      sess.settings = reglages(game);
      const mode = GM.modeOf(game, sess.settings);
      resizeSeats(sess.pub ? game.max : mode.n || Math.min(game.max, Math.max(game.reco, sess.members.filter((m) => !m.manualSpec).length)));
      if (!sess.pub) buildSettingsForm();
    }
    autofill();
    broadcastRoom();
    show('lobby');
    renderLobby();
  }
  /** Retour à la grille avec tout le monde, pour choisir un autre jeu. */
  function changeGame() {
    if (!sess || sess.kind !== 'host' || sess.pub) return;
    sess.tour = null;
    if (sess.phase === 'game') { sess.phase = 'lobby'; sess.game = null; sess.view = null; sess.seatMap = {}; }
    sess.gameId = null;
    sess.seats = [];
    show('hub');
    broadcastRoom();
  }

  /* ---------- Parties publiques ----------
   * Chaque jeu a des salles aux codes connus (PUB-JEU-0, 1, 2…). On tente d'entrer ; si la salle n'existe
   * pas, on l'ouvre ; si elle est pleine ou déjà en jeu, on essaie la suivante. */
  const MAX_PUB = 8;
  function tryPublic(game, n, again, stuck) {
    if (!again) readName();
    endSession();
    show('hub');
    if (n >= MAX_PUB) return setMsg('Toutes les parties publiques de ce jeu sont pleines : crée une partie privée.');
    setMsg(`Recherche d’une partie de ${game.nom}…`);
    const code = `PUB-${game.id.toUpperCase()}-${n}`;
    sess = { kind: 'client', pub: true, code, room: null, myId: null, myIdx: -1, view: null, net: null, phase: 'connecting', chat: [], gameId: game.id, next: () => tryPublic(game, n + 1, true) };
    const mySess = sess;
    sess.net = GM.Net.join(code, bonjour(), {
      onData(m) { if (sess === mySess && m) clientOnData(m); },
      onClose() {
        if (sess === mySess && mySess.room && !mySess.perdu) coupe(mySess);
      },
      onError(e) {
        if (sess !== mySess || mySess.room) return;
        if (e && e.type === 'peer-unavailable') openSession({ pub: true, code, game, n, stuck });
        else openSession({ game });
      },
    });
    setTimeout(() => { if (sess === mySess && !mySess.room) mySess.next(); }, 12000);
  }
  /** Joueurs nécessaires pour que le compte à rebours démarre. */
  const needed = (g, st) => GM.modeOf(g, st).n || g.reco;
  function publicTick() {
    if (sess && sess.kind === 'client' && sess.perdu) voileInvite();
    if (sess && sess.kind === 'host' && !sess.fige) { patienter(); sauver(); if (sess.tour) tourTick(); if (sess.voteFin && Date.now() > sess.voteFin && voteOuvert()) cloreVote(); }
    if (!sess || sess.kind !== 'host' || !sess.pub || !sess.gameId) return;
    if (sess.fige) return;
    const now = Date.now();
    if (sess.phase === 'game') {
      const over = isMorpion() ? sess.view && sess.view.phase === 'over' : sess.game && sess.game.g.over;
      if (over) { sess.endAt = sess.endAt || now + 12000; if (now > sess.endAt) { sess.endAt = 0; hostBackToLobby(); } }
      return;
    }
    const g = GM.GAME_BY_ID[sess.gameId], n = sess.members.length, need = needed(g, sess.settings), full = n >= (GM.modeOf(g, sess.settings).n || g.max);
    let want = sess.cdAt;
    if (n < need) want = 0;
    else if (!sess.cdAt) want = now + (full ? 5000 : 15000);
    else if (full) want = Math.min(sess.cdAt, now + 5000);
    if (want !== sess.cdAt) { sess.cdAt = want; broadcastRoom(); }
    if (n && sess.members.every((m) => sess.solo.has(m.id))) return startGame();
    if (sess.cdAt && now >= sess.cdAt) startGame();
  }
  /** Partie publique : chacun a pu choisir son camp dans le salon ; les autres et les bots se répartissent autour. */
  function repartirCamps(g) {
    sess.campMsg = '';
    if (g.special) return;
    for (const p of g.params) if (p.eq && GM.modeOf(g, sess.settings).teams instanceof Array) sess.settings[p.k] = p.def;
    const T = curTeams(), fixe = GM.modeOf(g, sess.settings).n;
    if (!T) return;
    const ms = sess.members.slice(0, fixe || g.max), r = GM.camps(T, ms.map((m) => m.camp), fixe || needed(g, sess.settings), fixe || g.max);
    sess.seats = r.eq.map((team, i) => (ms[i] ? { kind: 'member', id: ms[i].id, team } : { kind: 'open', team }));
    T.forEach((x, t) => { if (x.capK) sess.settings[x.capK] = r.eq.filter((e) => e === t).length; });
    if (r.perdus.length) sess.campMsg = `Camp trop demandé, tirage au sort : ${r.perdus.map((i) => `${ms[i].name} joue « ${T[r.eq[i]].n} »`).join(', ')}`;
  }
  function choisirCamp(id, t) { const m = member(id), T = curTeams(); if (!m || !T || !sess.pub || sess.phase !== 'lobby' || !(t === -1 || (Number.isInteger(t) && T[t]))) return; m.camp = t; broadcastRoom(); }
  function wantBots(id) { if (sess.pub && sess.phase === 'lobby') { sess.solo.add(id); broadcastRoom(); } }

  const member = (id) => sess.members.find((m) => m.id === id);
  const seatOfMember = (id) => sess.seats.findIndex((s) => s.kind === 'member' && s.id === id);
  const spectators = () => sess.members.filter((m) => seatOfMember(m.id) < 0);
  // Deux participants ne portent jamais le même pseudo ni la même couleur (sinon on ne sait plus qui est qui)
  function uniqueName(name, selfId) {
    const taken = (n) => sess.members.some((x) => x.id !== selfId && x.name.toLowerCase() === n.toLowerCase());
    if (!taken(name)) return name;
    for (let k = 2; ; k++) { const n = name.slice(0, 13) + ' ' + k; if (!taken(n)) return n; }
  }
  function uniqueColor(color, selfId) {
    const taken = (c) => sess.members.some((x) => x.id !== selfId && x.color.toLowerCase() === c.toLowerCase());
    if (!taken(color)) return color;
    return GM.COLORS.find((c) => !taken(c)) || color;
  }
  // Muet dans le chat : retenu par identifiant d'appareil, pour que quitter et revenir ne suffise pas
  const muteKey = (m) => m.cid || m.id;
  const isMuted = (m) => !!m && !m.isHost && sess.mutedKeys.has(muteKey(m));
  function toggleMute(id) {
    const m = member(id);
    if (!m || m.isHost) return;
    const on = !isMuted(m);
    if (on) sess.mutedKeys.add(muteKey(m)); else sess.mutedKeys.delete(muteKey(m));
    if (m.conn) sess.net.send(m.conn, { t: 'muted', on });
    toast(on ? `${m.name} ne peut plus écrire dans le chat` : `${m.name} peut de nouveau écrire dans le chat`);
    broadcastRoom();
  }
  const muteBtn = (m, cls) => `<button type="button" class="mini ${cls || ''}" data-act="mute" data-mid="${m.id}" title="${isMuted(m) ? 'Lui rendre la parole dans le chat' : 'L’empêcher d’écrire dans le chat'}">${isMuted(m) ? '🔊 Rétablir' : '🔇 Muet'}</button>`;

  function resizeSeats(count) {
    const n = count === 1 && isMorpion() ? 2 : count;
    while (sess.seats.length < n) sess.seats.push({ kind: 'open' });
    while (sess.seats.length > n) sess.seats.pop();
    if (count === 1 && isMorpion()) {
      const s = sess.seats[1];
      if (s.kind !== 'bot') sess.seats[1] = { kind: 'bot' };
    }
  }

  /** res : place gardée quelques secondes pour quelqu'un qui recharge sa page. */
  function autofill(depart) {
    for (let i = 0; i < sess.seats.length; i++) {
      if (sess.seats[i].kind !== 'open' || (!depart && sess.seats[i].res > Date.now())) continue;
      const m = spectators().find((x) => !x.manualSpec);
      if (!m) break;
      sess.seats[i] = Object.assign({}, sess.seats[i], { kind: 'member', id: m.id });
    }
    fixTeams();
  }

  /* ---------- Équipes ---------- */
  const curTeams = () => { const g = GM.GAME_BY_ID[gameIdOf()]; return g && !g.special ? GM.teamsOf(g, sess.settings) : null; };
  /** Donne une équipe valable à chaque place, sans toucher aux choix de l'hôte quand ils tiennent. */
  /** neuf : le nombre d'équipes vient de changer, on garnit les nouvelles. */
  function fixTeams(neuf) {
    const T = curTeams(), S = sess.seats;
    if (!T) { S.forEach((s) => { delete s.team; }); return; }
    const n = T.map(() => 0), lim = T.map((x) => (x.cap ? Math.max(1, Math.min(x.cap, S.length - 1)) : 0)); // il reste toujours quelqu'un en face
    for (const s of S) { if (s.team === undefined || !T[s.team] || (lim[s.team] && n[s.team] >= lim[s.team])) s.team = -1; else n[s.team]++; }
    // ordre tiré au sort : ce n'est pas toujours le premier arrivé qui prend le rôle à part (chercheur, souris…)
    GM.U.shuffle(S.slice()).forEach((s) => {
      if (s.team >= 0) return;
      let t = T.findIndex((x, k) => n[k] < lim[k]);
      if (t < 0) t = T.map((x, k) => k).filter((k) => !T[k].cap).sort((a, b) => n[a] - n[b])[0];
      s.team = t; n[t]++;
    });
    // Équipe ajoutée et encore vide : on y envoie un joueur de la plus grosse équipe, l'hôte ajuste ensuite
    if (neuf) T.forEach((x, k) => { if (x.cap || n[k]) return; const g = n.indexOf(Math.max(...n)), l = S.filter((q) => q.team === g), s = l.filter((q) => q.kind !== 'member').pop() || l[l.length - 1]; if (n[g] > 1 && !T[g].cap && s) { s.team = k; n[g]--; n[k]++; } });
    // Équipe agrandie par son réglage : on la complète, les bots d'abord
    if (neuf) T.forEach((x, k) => { while (x.capK && n[k] < lim[k]) { const l = S.filter((q) => !T[q.team].cap), s = l.filter((q) => q.kind !== 'member').pop() || l[l.length - 1]; if (l.length < 2) break; n[s.team]--; s.team = k; n[k]++; } });
    // Une équipe à places limitées (la souris) n'est jamais vide
    T.forEach((x, k) => { if (x.cap && !n[k]) { const s = S.find((q) => q.kind === 'member') || S[0]; if (s) s.team = k; } });
  }
  function setTeam(i, t) {
    const T = curTeams(), S = sess.seats, from = S[i] && S[i].team;
    if (!T || !T[t] || from === undefined || from === t) return;
    const nb = (k) => S.filter((s) => s.team === k).length, libre = T[t].capK && nb(from) > 1; // nombre réglable : on agrandit l'équipe
    if (T[t].cap && !libre && nb(t) >= T[t].cap) S.find((s) => s.team === t).team = from; // équipe pleine : on échange
    S[i].team = t;
    const regle = [t, from].map((k) => T[k].capK && [T[k].capK, Math.max(1, nb(k))]).find(Boolean);
    if (regle) sess.settings[regle[0]] = regle[1];
    fixTeams();
    if (regle) { saveSettings(); buildSettingsForm(); }
    broadcastRoom();
  }

  function seatPlayer(s, i) {
    if (s.kind === 'member') { const m = member(s.id); return { name: m.name, color: m.color, skin: m.skin || '' }; }
    if (s.kind === 'local') return { name: s.name || `Joueur ${i + 1}`, color: s.color || GM.COLORS[i % 8] };
    return { name: s.name || `Bot ${i + 1}`, color: s.color || freeColor(i), skin: '' };
  }
  /** Couleur d'un bot : aucune couleur déjà portée par un joueur, tant qu'il en reste. */
  function freeColor(i) {
    const used = sess.members.map((m) => m.color.toLowerCase()), l = GM.COLORS.filter((c) => !used.includes(c.toLowerCase()));
    const bots = sess.seats.slice(0, i).filter((s) => s.kind === 'bot' || s.kind === 'open').length;
    return (l.length ? l : GM.COLORS)[bots % (l.length || 8)];
  }

  /* ---------- Personnages (jeux « persos ») : un différent par joueur, l'hôte tranche ----------
   * persos : nom de la série, propre au jeu. x.perso : celui porté dans le jeu en cours ; x.voeux : le préféré de chaque série. */
  const SERIES = Object.assign({ belek: GM.Belek, riposte: GM.Tenues }, GM.Skins.series), CLE_PERSO = { belek: 'mg-perso', riposte: 'mg-tenue' }; for (const k in GM.Skins.series) CLE_PERSO[k] = 'mg-sk-' + k;
  const partage = (S, id) => !!S.multi && S.multi(id); // « sans chapeau », « uni » : plusieurs joueurs peuvent l'avoir
  const serie = (g) => (g && g.persos ? SERIES[g.persos] : null), serieDe = (id) => Object.keys(SERIES).find((k) => SERIES[k].valide(id));
  const voeuxDe = (v) => { const o = {}; for (const k in SERIES) o[k] = SERIES[k].valide(v && typeof v === 'object' ? v[k] : k === 'belek' ? v : null); return o; };
  const mesVoeux = () => { const o = {}; for (const k in SERIES) o[k] = localStorage.getItem(CLE_PERSO[k]); return voeuxDe(o); };
  const sansMembre = () => sess.seats.filter((s) => s.kind !== 'member');
  /** Donne un personnage libre à qui n'en a pas ; les bots cèdent le leur. */
  function habiller(depart) {
    const g = GM.GAME_BY_ID[sess.gameId], S = serie(g); if (!S || (sess.phase !== 'lobby' && !depart)) return;
    const tous = [...sess.members, ...sansMembre().sort((a, b) => (a.kind === 'local' ? 0 : 1) - (b.kind === 'local' ? 0 : 1))], pris = new Set(), libre = (id) => S.valide(id) && (partage(S, id) || !pris.has(id));
    if (S.bots) for (const s of sess.seats) if (s.kind === 'bot' || s.kind === 'open') s.perso = S.bots; // fantômes : les bots gardent le classique, à leur couleur
    for (const x of tous) { const v = (x.voeux || {})[g.persos]; x.perso = libre(x.perso) ? x.perso : libre(v) ? v : null; if (x.perso) pris.add(x.perso); }
    for (const x of tous) if (!x.perso) { const l = S.PERSOS.map((p) => p.id), n = l.filter((p) => !pris.has(p) && !partage(S, p)); x.perso = GM.U.pick(n.length ? n : l); pris.add(x.perso); }
  }
  /** x : membre ou place de l'écran de l'hôte. */
  function prendrePersonnage(x, id) { const g = GM.GAME_BY_ID[sess.gameId], S = serie(g); if (!x || !S || !S.valide(id) || !partage(S, id) && [...sess.members, ...sess.seats.filter((s) => s.kind === 'local')].some((y) => y !== x && y.perso === id)) return; x.perso = id; (x.voeux = x.voeux || {})[g.persos] = id; broadcastRoom(); }
  /** Couleur d'un joueur dans la partie à venir : celle de son équipe, sinon la sienne. */
  const teinteDe = (room, s) => { const T = curTeams2(room), t = sess.pub ? -1 : s.team; return T && T[t] ? T[t].c : s.color; };
  /** Skin imposé à cette place par le jeu (la souris de Pac-Man), si l'équipe est déjà connue. */
  const impose = (g, s, room) => { const m = g && GM.Impose && GM.Impose[g.id]; return m && s && !sess.pub && curTeams2(room) && (s.team || 0) === m.team ? m : null; };
  /** Dans le salon : mon personnage, et ceux des places jouées sur l'écran de l'hôte. */
  function salonPersos(g, room, me, edit) {
    const box = byId('persoBox'), m = room.members.find((x) => x.id === me), S = serie(g); box.hidden = !S || !m || !S.valide(m.perso); if (box.hidden) return;
    const pris = () => { const r = currentRoom(), o = {}; for (const x of r.members) if (!partage(S, x.perso)) o[x.perso] = x.name; for (const s of r.seats) if (s.kind === 'local' && !partage(S, s.perso)) o[s.perso] = s.name; return o; };
    const place = room.seats.find((s) => s.kind === 'member' && s.id === me), col = teinteDe(room, place || m), fixe = impose(g, place, room);
    if (fixe) box.innerHTML = `<img src="${fixe.img()}" alt=""><div><b>${esc(fixe.nom)}</b><span>${esc(fixe.mot)}</span></div>`; else box.innerHTML = `<img src="${S.img(m.perso, col)}" alt=""><div><b>${esc(S.nomPerso(m.perso))}</b><button type="button" id="persoBtn">${S.mots.bouton}</button>${S.regles ? '<button type="button" class="link" id="persoRegles">Règles du jeu</button>' : ''}</div>`;
    if (S.regles && !fixe) byId('persoRegles').onclick = S.regles;
    if (!fixe) byId('persoBtn').onclick = () => GM.Belek.choisir(S, S.mots.titre, () => ({ pris: pris(), col: teinteDe(currentRoom(), currentRoom().seats.find((s) => s.kind === 'member' && s.id === myMemberId()) || currentRoom().members.find((x) => x.id === myMemberId()) || {}), moi: (currentRoom().members.find((x) => x.id === myMemberId()) || {}).perso }), (id) => { localStorage.setItem(CLE_PERSO[g.persos], id); if (sess.kind === 'host') prendrePersonnage(member('host'), id); else sess.net.send({ t: 'perso', v: id }); });
    if (edit) byId('seatList').querySelectorAll('[data-pl]').forEach((b) => (b.onclick = () => { const s = sess.seats[+b.dataset.pl]; GM.Belek.choisir(S, `${S.mots.de} ${s.name}`, () => ({ pris: pris(), col: teinteDe(currentRoom(), Object.assign({}, s, seatPlayer(s, sess.seats.indexOf(s)))), moi: s.perso }), (id) => prendrePersonnage(s, id)); }));
    GM.Belek.rafraichir();
  }

  function roomPublic() {
    return {
      code: sess.code, hasPassword: !!sess.password, phase: sess.phase, settings: GM.masque(GM.GAME_BY_ID[sess.gameId], sess.settings), offline: sess.offline,
      pub: sess.pub, cd: sess.cdAt ? Math.max(0, sess.cdAt - Date.now()) : 0, solo: [...sess.solo],
      members: sess.members.map((m) => ({ id: m.id, name: m.name, color: m.color, skin: m.skin || '', perso: m.perso, isHost: !!m.isHost, muted: isMuted(m), camp: m.camp >= 0 ? m.camp : -1 })),
      seats: sess.seats.map((s, i) => Object.assign({ kind: s.kind, id: s.id, team: s.team, lv: s.lv, perso: s.perso }, seatPlayer(s, i))),
      seatMap: sess.seatMap, gameId: sess.gameId, claim: !!sess.claim, opt: sess.opt, votes: voteOuvert() ? Object.fromEntries(votants().map((m) => [m.id, sess.vote[m.id]])) : null, rev: [...sess.rev || []], tour: tourPublic(),
    };
  }

  function broadcastRoom() {
    habiller();
    if (sess.net) {
      const room = roomPublic();
      for (const [conn, id] of sess.conns) sess.net.send(conn, { t: 'room', room, you: id });
    }
    refresh();
    hudSig = '';
  }

  function hostOnData(conn, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      if (sess.conns.has(conn)) return;
      const cid = String(m.cid || '').slice(0, 64);
      if (cid && sess.bans.has(cid)) { sess.net.send(conn, { t: 'kicked', ban: true }); setTimeout(() => conn.close(), 300); return; }
      const tab = String(m.tab || '').slice(0, 64), h = { cid, tab }, moi = tab && sess.members.find((x) => x.conn && x.tab === tab);
      if (moi) { const vieux = moi.conn; sess.conns.delete(vieux); setTimeout(() => vieux.close(), 100); moi.conn = conn; sess.conns.set(conn, moi.id); return accueillir(conn, moi.id); } // ancienne connexion morte sans l'avoir dit
      const abs = (tab && sess.absents.find((a) => a.m.tab === tab)) || (cid && sess.absents.find((a) => a.m.cid === cid && !sess.members.some((x) => x.id === a.m.id)));
      if (abs) { sess.pending.delete(conn); revenir(conn, abs, h); return accueillir(conn, abs.m.id); }
      if (sess.pub && (sess.phase === 'game' || sess.members.length >= sess.seats.length)) { sess.net.send(conn, { t: 'busy' }); setTimeout(() => conn.close(), 300); return; }
      if (sess.members.length >= MAX_MEMBERS) { sess.net.send(conn, { t: 'full' }); setTimeout(() => conn.close(), 300); return; }
      if (sess.password) {
        const given = typeof m.password === 'string' ? m.password : '';
        const now = Date.now();
        sess.passFails = (sess.passFails || []).filter((t) => now - t < 60000);
        // Verrou global : au-delà de 15 échecs en une minute, plus aucun essai n'est examiné pendant ce temps.
        if (sess.passFails.length >= 15) { sess.net.send(conn, { t: 'toomany' }); setTimeout(() => conn.close(), 300); return; }
        if (given !== sess.password) {
          if (given) {
            sess.passFails.push(now);
            conn.passTries = (conn.passTries || 0) + 1;
            if (conn.passTries >= MAX_PASS_TRIES) { sess.pending.delete(conn); sess.net.send(conn, { t: 'toomany' }); setTimeout(() => conn.close(), 300); return; }
          }
          sess.pending.add(conn);
          sess.net.send(conn, { t: 'needpass', wrong: !!given });
          return;
        }
      }
      sess.pending.delete(conn);
      const id = 'm' + sess.nextId++;
      const nm = uniqueName(cleanName(m.name, 'Invité'), null);
      sess.members.push({ id, cid, tab, conn, name: nm, color: uniqueColor(cleanColor(m.color, GM.COLORS[sess.members.length % 8]), null), skin: cleanSkin(m.skin), voeux: voeuxDe(m.perso), manualSpec: false });
      sess.conns.set(conn, id);
      if (sess.phase === 'lobby') autofill();
      accueillir(conn, id);
      if (sess.phase === 'game') sess.game.say(`${member(id).name} regarde la partie`);
      return;
    }
    const id = sess.conns.get(conn);
    if (!id) return;
    if (m.t === 'bye') conn.bye = true;
    else if (m.t === 'recu') transmis(id);
    else if (sess.fige) return; // la partie est en train de changer de mains
    else if (m.t === 'vote') voter(id, m.g);
    else if (m.t === 'claim') { if (sess.claim) transmettre(id); }
    else if (m.t === 'profile' && sess.phase === 'lobby') {
      const mm = member(id);
      mm.name = uniqueName(cleanName(m.name, mm.name), id);
      mm.color = uniqueColor(cleanColor(m.color, mm.color), id);
      mm.skin = cleanSkin(m.skin);
      broadcastRoom();
    } else if (m.t === 'perso' && sess.phase === 'lobby') prendrePersonnage(member(id), m.v);
    else if (m.t === 'solo') wantBots(id);
    else if (m.t === 'rev') voteRev(id);
    else if (m.t === 'react') { const mm = member(id), now = Date.now(); if (!isMuted(mm) && now - (mm.rt || 0) > 300) { mm.rt = now; postReact(mm.name, mm.color, m.e); } }
    else if (m.t === 'camp') choisirCamp(id, m.v);
    else if (m.t === 'adm') adminApply(m, sess.seatMap[id]);
    else if (m.t === 'act' && sess.game && m.a) {
      const idx = sess.seatMap[id];
      if (idx == null) return;
      if (m.a.type === 'cheat') hostCheat(m.a, idx, conn);
      else sess.game.handle(m.a, idx);
    } else if (m.t === 'chat') {
      const mm = member(id);
      if (isMuted(mm)) { sess.net.send(conn, { t: 'muted', on: true }); return; }
      const non = chutPartie(id); if (non) { sess.net.send(conn, { t: 'annonce', x: non }); return; }
      postChat(mm.name, mm.color, m.text, false);
    }
  }

  function hostOnLeave(conn) {
    if (sess.fige) return; // ma page se ferme, ou la partie change de mains : ce n'est pas lui qui part
    sess.pending.delete(conn);
    const id = sess.conns.get(conn);
    sess.conns.delete(conn);
    if (!id) return;
    absenter(id, conn.bye);
  }

  /** drop : le joueur quitte aussi la partie en cours (exclusion). Sinon (déconnexion) un bot reprend sa place, sauf si le jeu élimine les absents (« depart »). */
  function removeMember(id, why, drop) {
    const m = member(id);
    if (!m) return;
    sess.members = sess.members.filter((x) => x.id !== id);
    const si = seatOfMember(id);
    if (si >= 0) sess.seats[si] = { kind: 'open', team: sess.seats[si].team };
    sess.solo.delete(id);
    if (sess.phase === 'lobby') autofill();
    if (sess.game && sess.seatMap[id] != null) {
      const idx = sess.seatMap[id];
      delete sess.seatMap[id];
      if (drop || (GM.GAME_BY_ID[sess.gameId] || {}).depart) sess.game.removePlayer(idx, why);
      else {
        const p = sess.game.players[idx];
        if (sess.game.toBot) sess.game.toBot(idx); else p.type = 'bot';
        sess.game.say(`${m.name} ${why}, un bot prend sa place`);
        sess.game.botAt = performance.now() + 800;
      }
    } else if (sess.game) sess.game.say(`${m.name} ${why}`);
    broadcastRoom();
  }

  function kick(id, ban) {
    const m = member(id);
    if (!m || m.isHost) return;
    if (ban && m.cid) sess.bans.add(m.cid);
    if (m.conn) {
      sess.net.send(m.conn, { t: 'kicked', ban });
      const c = m.conn;
      sess.conns.delete(c);
      setTimeout(() => c.close(), 300);
    }
    removeMember(id, ban ? 'a été banni' : 'a été exclu', true);
    toast(`${m.name} ${ban ? 'est banni' : 'est exclu'}`);
  }

  /** Exclusion en pleine partie d'un joueur, qu'il soit en ligne, sur l'écran de l'hôte ou un bot. */
  function kickPlayer(i, ban) {
    const g = sess && sess.game;
    if (!g || !g.players[i] || g.players[i].out) return;
    const mid = Object.keys(sess.seatMap).find((k) => sess.seatMap[k] === i);
    if (mid === 'host') return;
    if (mid) return kick(mid, ban);
    const name = g.players[i].name;
    g.removePlayer(i, 'a été exclu de la partie');
    toast(`${name} est exclu`);
  }

  /** Déplace un membre vers une place (index) ou vers les spectateurs ('spec'). */
  function moveMember(id, target) {
    const m = member(id);
    if (!m) return;
    const from = seatOfMember(id);
    if (target === 'spec') {
      if (from >= 0) sess.seats[from] = { kind: 'open', team: sess.seats[from].team };
      m.manualSpec = true;
    } else {
      const to = target;
      if (to === from || !sess.seats[to]) return;
      const occupant = sess.seats[to];
      sess.seats[to] = { kind: 'member', id, team: occupant.team };
      m.manualSpec = false;
      if (from >= 0) sess.seats[from] = Object.assign({}, occupant.kind === 'member' ? occupant : { kind: 'open' }, { team: sess.seats[from].team });
      else if (occupant.kind === 'member') member(occupant.id).manualSpec = true;
    }
    broadcastRoom();
  }

  function firstFreeSeat() {
    let i = sess.seats.findIndex((s) => s.kind === 'open');
    if (i < 0) i = sess.seats.findIndex((s) => s.kind === 'bot' || s.kind === 'local');
    return i;
  }

  function startGame() {
    if (!sess || sess.kind !== 'host') return;
    if (!sess.gameId) return;
    sess.rev = new Set(); if (!sess.pub && !sess.tour) autofill(true);
    if (sess.pub) {
      // Seuls les présents jouent ; des bots complètent si on a renoncé à attendre
      const g = GM.GAME_BY_ID[sess.gameId], n = Math.max(sess.members.length, needed(g, sess.settings));
      resizeSeats(GM.modeOf(g, sess.settings).n || Math.min(n, g.max));
      autofill();
      repartirCamps(g);
      if (isMorpion()) { const r = GM.RECO[sess.seats.length]; Object.assign(sess.settings, { count: sess.seats.length, cols: r.cols, rows: r.rows, winCount: r.win }); }
      sess.solo = new Set(); sess.cdAt = 0; sess.endAt = 0;
    }
    if (!isMorpion()) { return startGenericGame(); }
    const st = sess.settings;
    const num = (v, lo, hi, d) => { v = parseInt(v, 10); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
    sess.seatMap = {};
    // Ordre de passage tiré au sort à chaque partie (et non l'ordre d'arrivée), puis fixe pendant la partie.
    const order = sess.seats.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const players = order.map((si, k) => {
      const s = sess.seats[si], p = seatPlayer(s, si);
      if (s.kind === 'member') {
        sess.seatMap[s.id] = k;
        return { name: p.name, color: p.color, sym: si, type: s.id === 'host' ? 'human' : 'online' };
      }
      if (s.kind === 'local') return { name: p.name, color: p.color, sym: si, type: 'human' };
      return { name: s.kind === 'open' ? `Bot ${si + 1}` : p.name, color: p.color, sym: si, type: 'bot', lv: s.lv };
    });
    const cfg = {
      cols: num(st.cols, 4, 60, 8), rows: num(st.rows, 3, 40, 6), winCount: num(st.winCount, 2, 20, 5), winMode: st.winMode,
      powersOn: st.powersOn, powers: st.powers.slice(), boxChance: Math.max(0, Math.min(1, +st.boxChance || 0)), maxBoxes: num(st.maxBoxes, 1, 8, 2),
      maxInv: num(st.maxInv, 1, 9, 3), gravity: st.gravity, friction: st.friction, botLevel: st.botLevel, players,
    };
    sess.phase = 'game'; sess.gameNo = (sess.gameNo || 0) + 1;
    sess.game = new GM.Game(cfg);
    sess.view = sess.game.snapshot();
    broadcastRoom();
    if (sess.net) sess.net.broadcast({ t: 'start', s: sess.view });
    enterGame();
  }

  /** Lance un jeu du catalogue avec le moteur commun (js/arcade.js). */
  function startGenericGame() {
    const st = sess.settings, g = GM.GAME_BY_ID[sess.gameId], def = GM.ENG[sess.gameId];
    if (!g || !def) { $('lobbyMsg').textContent = 'Jeu introuvable, recharge la page.'; return; }
    fixTeams(); habiller(true);
    const cfg = GM.gameConfig(g, st);
    if (cfg.teams && sess.seats.length > 1 && new Set(sess.seats.map((s) => s.team)).size < 2) { $('lobbyMsg').textContent = 'Il faut au moins un joueur dans deux équipes différentes.'; return; }
    const non = GM.Perso.refus(g, st, sess.seats.length); if (non) { $('lobbyMsg').textContent = non; return; }
    sess.seatMap = {};
    const order = GM.U.shuffle(sess.seats.map((_, i) => i));
    const players = order.map((si, k) => {
      const s = sess.seats[si], p = seatPlayer(s, si), o = { name: p.name, color: p.color, skin: p.skin, sym: si % 8, si, team: s.team || 0, perso: s.kind === 'member' ? member(s.id).perso : s.perso, type: s.kind === 'local' ? 'human' : 'bot', lv: s.kind === 'bot' ? s.lv : undefined };
      const SC = serie(g), cs = SC && SC.couleur && SC.couleur(o.perso); if (cs) o.color = cs; // Parmi nous, Serpentins, balles de golf unies
      if (s.kind === 'member') { sess.seatMap[s.id] = k; o.type = s.id === 'host' ? 'human' : 'online'; }
      return o;
    });
    if (sess.seatMap.host == null) { const k = players.findIndex((p) => p.type === 'human'); if (k >= 0) sess.seatMap.host = k; } // l'hôte ne joue pas, mais prête son écran
    sess.phase = 'game';
    sess.view = null;
    sess.game = new GM.ArcadeHost(def, cfg, players);
    sess.gameNo = (sess.gameNo || 0) + 1;
    broadcastRoom();
    if (sess.tour) sess.game.say(`Tournoi, épreuve ${sess.tour.k + 1} sur ${sess.tour.l.length} : ${g.nom}`);
    if (sess.campMsg) { sess.game.say(sess.campMsg); sess.campMsg = ''; }
    if (sess.net) sess.net.broadcast(arcadeStart());
    enterArcade(cfg, sess.game.publicPlayers());
  }
  const arcadeStart = () => ({ t: 'astart', n: sess.gameNo, g: sess.gameId, cfg: GM.masque(GM.GAME_BY_ID[sess.gameId], sess.game.cfg, true), pl: sess.game.publicPlayers() });
  /** soft : même partie, décor refait (panneau admin) ; on garde fenêtres et triches. */
  function enterArcade(cfg, players, soft) {
    if (!soft) { closeModal(); sess.cheat = {}; }
    const host = sess.kind === 'host', my = sess, me = myPlayerIdx();
    if (!soft) show('arcade');
    GM.Arcade.open({
      def: GM.ENG[sess.gameId], cfg, players, me, salon: !host && !!sess.room && !!(sess.room.opt || {}).salon,
      send: (a) => { if (sess !== my) return; if (host) { if (my.game) my.game.handle(a, me); } else my.net.send({ t: 'act', a }); },
      local: host ? () => my.game && my.game.snapshot(me) : null,
    });
    finBoutons();
    byId('aRoom').hidden = !host || sess.pub;
    byId('aAdmin').hidden = !adminOn;
  }

  /* ---------- Fin de partie : revanche, tournoi ---------- */
  /** Joueurs présents dans la partie qui vient de finir (les spectateurs ne votent pas). */
  const revJoueurs = (room) => Object.keys(room.seatMap || {}).filter((id) => room.members.some((m) => m.id === id));
  function voteRev(id) {
    if (!sess || sess.phase !== 'game' || sess.tour || sess.seatMap[id] == null || sess.rev.has(id)) return;
    if (!(isMorpion() ? sess.view && sess.view.phase === 'over' : sess.game && sess.game.g.over)) return;
    sess.rev.add(id); const l = revJoueurs(roomPublic());
    if (sess.pub && sess.endAt) sess.endAt = Math.max(sess.endAt, Date.now() + 10000);
    if (l.every((x) => sess.rev.has(x))) { if (sess.pub) for (const p of GM.GAME_BY_ID[sess.gameId].params || []) if (p.k === 'nbCherche') sess.settings[p.k] = p.def; startGame(); } else { broadcastRoom(); postFin(`${member(id).name} veut une revanche`, id); }
  }
  /** Petite annonce chez tous ceux qui sont sur l'écran de fin. */
  function postFin(t) { if (sess.net) sess.net.broadcast({ t: 'annonce', x: t }); GM.Arcade.toast(t); }
  /** Revanche : l'hôte d'une partie privée relance tout de suite, les autres la proposent. */
  function revanche() {
    if (!sess) return; const host = sess.kind === 'host';
    if (sess.tour && host) return sess.tour.fini ? openTour() : sess.tour.fait ? tourSuivant() : undefined;
    if (host && !sess.pub) return startGame();
    if (host) voteRev('host'); else sess.net.send({ t: 'rev' });
  }
  /** Boutons des deux écrans de fin (jeux du catalogue et Morpion). */
  function finBoutons() {
    if (!sess) return; const room = currentRoom(), host = sess.kind === 'host', T = room && room.tour, me = myMemberId(); if (!room) return;
    const l = revJoueurs(room), rev = (room.rev || []).filter((x) => l.includes(x)), moi = rev.includes(me), joue = l.includes(me), seul = host && !sess.pub, n = rev.length && l.length > 1 ? ` (${rev.length}/${l.length})` : '';
    const txt = T ? (T.fini ? 'Nouveau tournoi' : `Épreuve suivante : ${T.next || ''}`) : seul ? 'Revanche' + n : moi ? `Revanche demandée${n}` : rev.length ? `Accepter la revanche${n}` : 'Revanche';
    for (const id of ['aAgain', 'againBtn']) { const b = $(id); b.textContent = txt; b.hidden = T ? !host || !T.fait : !seul && !joue; b.disabled = !T && !seul && moi; }
    byId('aLobby').hidden = !seul || !!T; $('toLobbyBtn').hidden = !seul; $('toLobbyBtn').textContent = T ? 'Arrêter le tournoi' : 'Retour au salon'; byId('aChange').hidden = !seul; byId('aChange').textContent = T && !T.fini ? 'Arrêter le tournoi' : T ? 'Retour aux jeux' : host && sess.opt.vote && sess.members.length > 1 ? 'Voter pour la suite' : 'Changer de jeu';
    const w = T ? (host || T.fini ? '' : 'L’hôte lance l’épreuve suivante…') : sess.pub ? (rev.length ? 'La revanche part quand tout le monde l’accepte.' : 'Retour au salon dans quelques secondes…') : host ? '' : 'En attente de l’hôte…';
    for (const id of ['aWait', 'overWait']) { $(id).textContent = w; $(id).hidden = !w; }
    for (const id of ['aTour', 'overTour']) byId(id).innerHTML = T && T.fait ? `<h3>${T.fini ? 'Classement final du tournoi' : `Classement après ${T.k + 1} épreuve${T.k ? 's' : ''} sur ${T.n}`}</h3><ol>${T.rows.map((x, i) => `<li style="--c:${x.color}"><em>${T.fini && i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</em><i>${esc(x.skin)}</i><span>${esc(x.name)}</span><small>+${x.gain}</small><b>${x.pts}</b></li>`).join('')}</ol>` : '';
  }

  const tourN = () => sess.members.filter((m) => !m.manualSpec).length;
  /** Fenêtre de l'hôte : cinq épreuves dans l'ordre, parmi les jeux possibles à ce nombre de joueurs. */
  function openTour() {
    if (!sess || sess.kind !== 'host' || sess.pub) return;
    const Q = sess.plan = sess.plan || { bots: tourN() < 2 ? 1 : 0, l: [] }, NB = GM.Tournoi.NB, h = tourN(), n = Math.min(24, h + Q.bots), L = GM.Tournoi.jeux(n);
    const avant = Q.l.length; Q.l = Q.l.filter((e) => L.some((g) => g.id === e.id)); for (const e of Q.l) { const g = GM.GAME_BY_ID[e.id]; if (!g.special) { const M = GM.Tournoi.modes(g, n); if (!M.some((m) => m.v === e.mode)) e.mode = (M.find((m) => m.v === reglages(g).mode) || M[0]).v; } }
    const ajoute = (g) => { if (Q.l.length < NB) { const M = g.special ? [] : GM.Tournoi.modes(g, n), s = g.special ? '' : reglages(g).mode; Q.l.push({ id: g.id, mode: M.length ? (M.find((m) => m.v === s) || M[0]).v : '' }); } };
    const top = $('modal').hidden ? 0 : (byId('tourListe') || {}).scrollTop || 0;
    openModal(`<div id="tourBox"><h3>Tournoi</h3><p class="hint">Choisis ${NB} épreuves dans l’ordre, le même jeu peut revenir. Chaque place rapporte des points : 10, 7, 5, 3, 2, 1.</p>
      <p class="tour-n"><b>${h}</b> joueur${h > 1 ? 's' : ''} et <button type="button" class="mini" data-b="-1" ${Q.bots ? '' : 'disabled'} aria-label="Un bot de moins">−</button> <b>${Q.bots}</b> bot${Q.bots > 1 ? 's' : ''} <button type="button" class="mini" data-b="1" aria-label="Un bot de plus">+</button> <span>${L.length} jeux possibles à ${n}</span></p>
      <ol class="tour-l">${Array.from({ length: NB }, (_, i) => { const e = Q.l[i]; if (!e) return `<li class="vide">${i === Q.l.length ? 'Choisis un jeu ci-dessous' : ''}</li>`; const g = GM.GAME_BY_ID[e.id], M = g.special ? [] : GM.Tournoi.modes(g, n); return `<li><b>${esc(g.nom)}</b>${M.length > 1 ? `<select data-i="${i}" aria-label="Mode">${M.map((m) => `<option value="${m.v}"${m.v === e.mode ? ' selected' : ''}>${esc(m.l)}</option>`).join('')}</select>` : ''}<button type="button" class="mini" data-h="${i}" ${i ? '' : 'disabled'} title="Plus tôt">↑</button><button type="button" class="mini" data-x="${i}" title="Retirer">✕</button></li>`; }).join('')}</ol>
      ${Q.l.length < avant ? '<p class="hint">Les jeux impossibles à ce nombre de joueurs ont été retirés.</p>' : ''}
      <div id="tourListe" class="tour-g">${L.map((g) => `<button type="button" data-g="${g.id}" style="--bg:${g.bg}" ${Q.l.length >= NB ? 'disabled' : ''}>${GM.Hub.art(g)}<span>${esc(g.nom)}</span></button>`).join('')}</div>
      <div class="actions"><button type="button" class="ghost" id="tourNon">Annuler</button><button type="button" class="ghost" id="tourHasard" ${Q.l.length >= NB ? 'disabled' : ''}>Compléter au hasard</button><button type="button" class="big" id="tourGo" ${Q.l.length < NB ? 'disabled' : ''}>Lancer le tournoi</button></div></div>`);
    const box = byId('tourBox'); byId('tourListe').scrollTop = top; sess.planN = h;
    box.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.b) Q.bots = Math.max(0, Math.min(23, Q.bots + +d.b)); else if (d.g) ajoute(GM.GAME_BY_ID[d.g]); else if (d.x) Q.l.splice(+d.x, 1); else if (d.h) { const i = +d.h;[Q.l[i - 1], Q.l[i]] = [Q.l[i], Q.l[i - 1]]; }
      else if (b.id === 'tourHasard') while (Q.l.length < NB) { const neuf = L.filter((g) => !Q.l.some((x) => x.id === g.id)); ajoute(GM.U.pick(neuf.length ? neuf : L)); } else if (b.id === 'tourNon') return closeModal(); else if (b.id === 'tourGo') { closeModal(); sess.tour = { l: Q.l.map((x) => Object.assign({}, x)), k: -1, bots: Q.bots, pts: {}, fait: true }; return tourSuivant(); } else return;
      openTour();
    };
    box.onchange = (e) => { if (e.target.dataset.i) Q.l[+e.target.dataset.i].mode = e.target.value; };
  }
  /** Épreuve suivante : les présents jouent, des bots complètent si le jeu en demande plus. */
  function tourSuivant() {
    const T = sess.tour; if (!T || !T.fait || T.k + 1 >= T.l.length) return; T.k++; T.fait = false; T.gain = {};
    const e = T.l[T.k], g = GM.GAME_BY_ID[e.id]; sess.phase = 'lobby'; sess.game = null; sess.view = null; sess.seatMap = {}; sess.gameId = g.id;
    if (g.special) sess.settings = loadSettings(); else { sess.settings = reglages(g); sess.settings.mode = e.mode; }
    const m = g.special ? {} : GM.modeOf(g, sess.settings), max = m.n || g.max, J = sess.members.filter((x) => !x.manualSpec).slice(0, max), n = Math.min(max, Math.max(m.n || (g.special ? 2 : g.min), J.length + T.bots));
    sess.seats = J.map((x) => ({ kind: 'member', id: x.id })); for (let k = 1; sess.seats.length < n; k++) sess.seats.push({ kind: 'bot', name: `Bot ${k}` });
    if (g.special) { const R = GM.RECO[n]; Object.assign(sess.settings, { count: n, cols: R.cols, rows: R.rows, winCount: R.win }); initSettingsForm(); }
    fixTeams(true); startGame();
  }
  /** Fin d'une épreuve : on compte les points une seule fois. */
  function tourTick() {
    const T = sess.tour; if (T.fait || sess.phase !== 'game') return; const cle = (s, i) => (s.kind === 'member' ? s.id : sess.absents.some((a) => a.seat === i && a.no === sess.gameNo && a.idx != null) ? sess.absents.find((a) => a.seat === i && a.no === sess.gameNo && a.idx != null).m.id : s.kind === 'bot' ? s.name : 'x' + i); let P, pts;
    if (isMorpion()) { const v = sess.view; if (!v || v.phase !== 'over') return; P = v.players.map((p) => ({ name: p.name, color: p.color, skin: '', si: p.sym })); pts = P.map((_, i) => (v.draw ? 7 : i === v.winner ? 10 : 5)); }
    else { const G = sess.game && sess.game.g; if (!G || !G.over) return; P = sess.game.players; pts = GM.Tournoi.points(sess.game.def, sess.game.cfg, P, G.sc, G.over); }
    T.fait = true; T.fini = T.k + 1 >= T.l.length; for (const k in T.pts) T.pts[k].gain = 0;
    P.forEach((p, i) => { const k = cle(sess.seats[p.si] || { kind: 'x' }, p.si), o = T.pts[k] || (T.pts[k] = { pts: 0 }); Object.assign(o, { name: p.name, color: p.color, skin: p.skin || '', gain: pts[i] }); o.pts += pts[i]; });
    broadcastRoom();
  }
  function tourPublic() {
    const T = sess.tour; if (!T) return null;
    return { k: T.k, n: T.l.length, fait: T.fait, fini: !!T.fini, next: T.l[T.k + 1] ? GM.GAME_BY_ID[T.l[T.k + 1].id].nom : '', rows: Object.values(T.pts).map((o) => ({ name: o.name, color: o.color, skin: o.skin, pts: o.pts, gain: o.gain || 0 })).sort((a, b) => b.pts - a.pts).slice(0, 24) };
  }

  function hostBackToLobby() {
    if (!sess || sess.kind !== 'host') return;
    sess.tour = null;
    sess.phase = 'lobby';
    sess.game = null;
    sess.view = null;
    sess.seatMap = {};
    if (sess.pub) { const g = GM.GAME_BY_ID[sess.gameId]; resizeSeats(g.max); for (const p of g.params) if (p.k === 'nbCherche') sess.settings[p.k] = p.def; }
    autofill();
    broadcastRoom();
    show('lobby');
    renderLobby();
  }

  /* ---------- Formulaire de réglages (hôte) ---------- */
  /** Une carte personnalisée se rouvre à chaque visite : ni elle ni son choix ne sont gardés dans les réglages. */
  function sansPerso() { const s = Object.assign({}, sess.settings); delete s.perso; for (const p of GM.GAME_BY_ID[sess.gameId].params) if (p.perso && s[p.k] === 'perso') delete s[p.k]; return s; }
  function saveSettings() { if (!sess.pub) localStorage.setItem(isMorpion() ? 'mg-settings' : 'mg-set-' + sess.gameId, JSON.stringify(isMorpion() ? sess.settings : Object.assign(sansPerso(), { hz: 1 }))); }

  function initSettingsForm() {
    const st = sess.settings;
    const sel = $('count');
    sel.innerHTML = '';
    for (let i = 1; i <= 8; i++) {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = i === 1 ? '1 contre un bot' : `${i} joueurs`;
      sel.append(o);
    }
    sel.value = st.count;
    sel.onchange = () => {
      st.count = +sel.value;
      const r = GM.RECO[st.count];
      st.cols = r.cols; st.rows = r.rows; st.winCount = r.win;
      resizeSeats(st.count);
      autofill();
      fillSettings();
      saveSettings();
      broadcastRoom();
    };
    $('boxChance').oninput = (e) => { st.boxChance = +e.target.value / 10; boxChanceLabel(); };
    $('boxChance').onchange = () => { saveSettings(); broadcastRoom(); };
    for (const k of ['cols', 'rows', 'winCount', 'maxBoxes', 'maxInv']) {
      $(k).onchange = (e) => { st[k] = parseInt(e.target.value, 10) || st[k]; fillSettings(); saveSettings(); broadcastRoom(); };
    }
    $('winMode').onchange = (e) => { st.winMode = e.target.value; saveSettings(); broadcastRoom(); };
    $('botLevel').onchange = (e) => { st.botLevel = e.target.value; saveSettings(); broadcastRoom(); };
    $('powersOn').onchange = (e) => { st.powersOn = e.target.checked; renderToggles(); saveSettings(); broadcastRoom(); };
    $('roomPass').value = '';
    $('roomPass').onchange = (e) => { motDePasse(e.target.value); broadcastRoom(); };
    fillSettings();
  }

  function fillSettings() {
    const st = sess.settings;
    for (const k of ['cols', 'rows', 'winCount', 'maxBoxes', 'maxInv']) $(k).value = st[k];
    $('boxChance').value = Math.round(st.boxChance * 10);
    boxChanceLabel();
    $('winMode').value = st.winMode;
    $('botLevel').value = st.botLevel;
    $('powersOn').checked = st.powersOn;
    $('count').value = st.count;
    const r = GM.RECO[st.count];
    const who = st.count === 1 ? '1 joueur contre un bot' : `${st.count} joueurs`;
    const same = r.cols === st.cols && r.rows === st.rows && r.win === st.winCount;
    $('reco').innerHTML = `Conseillé pour ${who} : plateau ${r.cols} × ${r.rows}, ${r.win} pions pour gagner.` +
      (same ? '' : ' <button type="button" class="link" id="applyReco">Appliquer</button>');
    const b = $('applyReco');
    if (b) b.onclick = () => { st.cols = r.cols; st.rows = r.rows; st.winCount = r.win; fillSettings(); saveSettings(); broadcastRoom(); };
    renderToggles();
  }

  /* ---------- Réglages des jeux du catalogue ---------- */
  const nbPlaces = () => (!sess ? 8 : sess.kind === 'host' ? sess.seats.length : sess.room ? sess.room.seats.length : 8);
  const visible = (g, st) => g.params.filter((p) => GM.paramOn(p, GM.modeOf(g, st).v) && (!p.si || GM.LG.de(st).compo(st, nbPlaces())[p.si]) && (p.t === 'f' ? GM.Perso.actif(g, st) : !p.sansPerso || !GM.Perso.actif(g, st))).map((p) => (p.lune && st.mode === 'lune' ? Object.assign({}, p, p.lune) : p));
  const shown_ = (p, v) => (p.t === 'c' ? GM.LG.de({ mode: p.only }).resume({ [p.k]: v }, nbPlaces()) : p.t === 'b' ? (v ? 'oui' : 'non') : p.t === 's' ? (p.opts.find((o) => o.v === v) || {}).l || v : p.t === 'x' ? String(GM.compte(p, v) || 'aucune entrée') : p.t === 'f' ? (v && v.nom) || v || 'aucune' : p.inf && v >= p.max ? 'Infinie' : `${Math.round(v * 100) / 100}${p.unit}`);
  const tip = (t) => (t ? `<span class="itip" tabindex="0" aria-label="${esc(t)}">i<span>${esc(t)}</span></span>` : '');
  function paramsHtml(g, st, admin) {
    return visible(g, st).map((p) => {
      const v = st[p.k];
      if (p.t === 'c') return admin ? '' : `<div class="prm"><b>${esc(p.l)}</b> ${tip(p.help)}${GM.LG.de(st).rangee(st, nbPlaces())}<p class="hint">${esc(GM.LG.de(st).bilan(st, nbPlaces()).t)}</p><button type="button" class="big" data-cartes>Choisir les cartes</button></div>`;
      if (p.t === 'f') return admin ? '' : `<div class="prm carte-f"><b class="${v ? '' : 'vide'}">${v ? esc(v.nom) : 'Aucune carte ouverte'}</b><button type="button" data-f="${p.jeu}">${v ? 'Changer de fichier' : 'Ouvrir un fichier'}</button><button type="button" data-coller="carte">Coller un lien</button></div>`;
      if (p.t === 'r') return `<div class="prm"><label>${esc(p.l)} ${tip(p.help)}<output>${esc(shown_(p, v))}</output><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}" data-p="${p.k}"></label></div>`;
      if (p.t === 's') return `<div class="prm sel"><label>${esc(p.l)} ${tip(p.help)}<select data-p="${p.k}">${p.opts.filter((o) => !admin || o.v !== 'perso' || v === 'perso').map((o) => `<option value="${o.v}" ${o.v === v ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select></label></div>`;
      if (p.t === 'x') return typeof v === 'number' ? '' : `<div class="prm"><label>${esc(p.l)} ${tip(p.help)}<output>${esc(shown_(p, v))}</output><textarea data-p="${p.k}" rows="4" maxlength="${p.max}" placeholder="${esc(p.ex)}" spellcheck="false">${esc(v || '')}</textarea></label>${GM.Mots.JEUX[g.id] && !admin ? '<div class="carte-f"><button type="button" data-liste>Ajouter une liste</button><button type="button" data-coller="mots">Coller un lien</button></div>' : ''}</div>`;
      return `<div class="prm"><label class="check"><input type="checkbox" data-p="${p.k}" ${v ? 'checked' : ''}> ${esc(p.l)} ${tip(p.help)}</label></div>`;
    }).join('');
  }
  function bindParams(box, g, set) {
    box.querySelectorAll('[data-p]').forEach((el) => {
      const p = g.params.find((x) => x.k === el.dataset.p), val = () => GM.cleanParam(p, p.t === 'b' ? el.checked : el.value);
      if (p.t === 'r' || p.t === 'x') el.oninput = () => { el.closest('label').querySelector('output').textContent = shown_(p, val()); };
      el.onchange = () => set(p.k, val());
    });
  }
  function buildSettingsForm() {
    const g = GM.GAME_BY_ID[sess.gameId], st = sess.settings, mode = GM.modeOf(g, st), sel = byId('count'), box = byId('settingsForm');
    sel.innerHTML = '';
    for (let i = mode.n || g.min; i <= (mode.n || g.max); i++) sel.append(new Option(`${i} place${i > 1 ? 's' : ''}`, i));
    sel.value = sess.seats.length;
    sel.disabled = !!mode.n;
    sel.onchange = () => { resizeSeats(+sel.value); autofill(); if (g.params.some((p) => p.t === 'c')) buildSettingsForm(); broadcastRoom(); };
    box.innerHTML = (g.modes.length > 1 ? `<div class="modes gmodes">${g.modes.map((m) => `<button type="button" class="mode ${m === mode ? 'on' : ''}" data-m="${m.v}">${esc(m.l)}</button>`).join('')}</div>` : `<p class="hint">Mode : ${esc(mode.l)}</p>`) +
      paramsHtml(g, st) + `<div class="prm sel"><label>Mot de passe de la partie<input id="roomPass" maxlength="32" placeholder="Aucun" autocomplete="off" value="${esc(sess.password)}"></label></div><button type="button" class="link" id="gReset">Remettre les réglages par défaut</button>`;
    box.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { st.mode = b.dataset.m; afterMode(); }));
    box.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => ouvrirPerso(g)));
    box.querySelectorAll('[data-coller]').forEach((b) => (b.onclick = () => collerLien(b.dataset.coller, g)));
    box.querySelectorAll('[data-liste]').forEach((b) => (b.onclick = () => GM.Mots.choisir((r) => ajouterMots(g, r))));
    box.querySelectorAll('[data-cartes]').forEach((b) => (b.onclick = () => GM.LG.de(st).ouvrir({ st, n: nbPlaces(), set: () => { saveSettings(); buildSettingsForm(); broadcastRoom(); } })));
    bindParams(box, g, (k, v) => {
      if (v === 'perso' && g.params.find((p) => p.k === k).perso) { const c = GM.Perso.memoire[g.id]; st[k] = v; if (c) return prendrePerso(g, c); buildSettingsForm(); broadcastRoom(); return ouvrirPerso(g); }
      const avant = GM.Perso.actif(g, st); st[k] = v; if (avant !== GM.Perso.actif(g, st) || (k === 'voleur' && g.id === 'loupgarou')) setTimeout(buildSettingsForm);
      if (g.params.find((p) => p.k === k).eq) fixTeams(true); saveSettings(); broadcastRoom(); });
    byId('roomPass').onchange = (e) => { motDePasse(e.target.value); broadcastRoom(); };
    byId('gReset').onclick = () => { sess.settings = GM.gameDefaults(g, st.mode); afterMode(); };
  }
  /** Fichier de carte choisi par l'hôte. */
  function ouvrirPerso(g) {
    const my = sess; GM.Editeur.choisirFichier(g.id, (c) => { if (sess !== my || sess.gameId !== g.id || sess.phase !== 'lobby') return; const ko = GM.Perso.ko(c); if (ko.length) return toast(`Carte incomplète : ${ko[0].t.toLowerCase()}. Termine-la dans l’éditeur.`); prendrePerso(g, c); });
  }
  /** Liste de l'éditeur de mots : mêlée à celle des réglages et aux mots du jeu. */
  function ajouterMots(g, r) {
    if (!sess || sess.kind !== 'host' || sess.gameId !== g.id || sess.phase !== 'lobby') return; if (r.sans && r.sans.includes(g.id)) return toast(`${r.nom ? `« ${r.nom} »` : 'Cette liste'} est désactivée pour ${g.nom}. Tu peux la réactiver dans l’éditeur de mots.`);
    const st = sess.settings, vide = !GM.compte(g.params.find((p) => p.k === 'mots'), st.mots), [t, n, non] = GM.Mots.meler(st.mots, r.l, g.id); st.mots = t; if (vide) st.melange = 'mix'; if (g.id === 'pendu' && st.mode === 'maitre') st.mode = 'ffa';
    saveSettings(); buildSettingsForm(); broadcastRoom(); toast(`${n} mot${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}${r.nom ? ` de « ${r.nom} »` : ''}${non ? `, ${non} écarté${non > 1 ? 's' : ''} (${GM.Mots.JEUX[g.id].non})` : ''}`);
  }
  /** Lien de partage collé dans le salon (seul moyen dans l'appli Android, qui n'ouvre pas de fichier). */
  function collerLien(type, g) {
    openModal(`<h3>Coller un lien de partage</h3><p class="hint">Celui du bouton « ${type === 'mots' ? 'Partager par lien » de l’éditeur de mots' : 'Partager » de l’éditeur de carte'}.</p><input id="colU" autocomplete="off" spellcheck="false" placeholder="https://…" aria-label="Lien"><p class="msg" id="colM" role="status"></p><div class="actions"><button type="button" class="ghost" id="colNon">Annuler</button><button type="button" class="big" id="colOui">Ajouter</button></div>`);
    const dit = (t) => { if (byId('colM')) byId('colM').textContent = t; }, va = async () => { const l = await GM.Lien.lire(byId('colU').value); if (!l || l.type !== type) return dit('Ce lien ne contient pas ce qu’il faut.'); if (type === 'mots') { const r = GM.Mots.lire(l.texte); if (!r.l.length) return dit('Cette liste est vide.'); closeModal(); return ajouterMots(g, r); } const r = GM.Perso.lire(l.texte, g.id); if (r.erreur) return dit(r.erreur); if (GM.Perso.ko(r.carte).length) return dit('Cette carte n’est pas terminée.'); closeModal(); prendrePerso(g, r.carte); };
    byId('colNon').onclick = closeModal; byId('colOui').onclick = va; byId('colU').onkeydown = (e) => { if (e.key === 'Enter') va(); }; byId('colU').focus();
  }
  /** « Jouer avec » une carte ou une liste reçue par lien : dans ma partie si j'en héberge une, sinon dans une nouvelle. */
  function jouerAvec(type, jeu, x) {
    if (sess && sess.kind === 'client') return toast('Seul l’hôte choisit le jeu : garde ce lien pour ta prochaine partie.'); if (sess && (sess.phase === 'game' || sess.pub)) return toast('Termine d’abord la partie en cours.');
    const g = GM.GAME_BY_ID[jeu]; if (sess) chooseGame(g); else openSession({ game: g }); if (type === 'mots') ajouterMots(g, x); else prendrePerso(g, x);
  }
  /** Met la carte en service : le mode, les équipes et les places s'y adaptent. */
  function prendrePerso(g, c) {
    const st = sess.settings, o = c.opt, change = !GM.Perso.convient(c, GM.modeOf(g, st).v); GM.Perso.memoire[g.id] = c; if (change) { st.mode = o.mode; sess.seats.forEach((s) => { delete s.team; }); }
    st.perso = c; for (const p of g.params) if (p.perso && GM.paramOn(p, st.mode)) st[p.k] = 'perso';
    if (GM.Perso.equipes(o)) st.nTeams = Math.min(st.nTeams || 2, o.eq); else if (o.places && sess.seats.length > o.places) { const l = sess.seats.filter((s) => s.kind === 'member'); if (l.length <= o.places) { sess.seats = l.concat(sess.seats.filter((s) => s.kind !== 'member')).slice(0, o.places); toast(`Carte prévue pour ${o.places} joueurs : des places en trop ont été retirées.`); } }
    if (change) toast(`Mode changé pour cette carte : ${GM.modeOf(g, st).l}`); fixTeams(true); autofill(); saveSettings(); buildSettingsForm(); broadcastRoom();
  }
  /** Essai d'une carte depuis l'éditeur : seul avec des robots, sans réseau. */
  function essayer(c) {
    const g = GM.GAME_BY_ID[c.jeu], o = c.opt; openSession({ game: g, seul: true }); sess.settings = GM.gameDefaults(g, o.mode); sess.settings.perso = c; const st = sess.settings; for (const p of g.params) if (p.perso) st[p.k] = 'perso';
    let n = g.id === 'golf' ? 1 : 4; if (GM.Perso.equipes(o)) { st.nTeams = o.eq; n = o.eq > 2 ? o.eq : 4; } else if (o.places) n = Math.min(n, o.places); sess.seats = []; resizeSeats(n); autofill(); sess.essai = true; startGame();
  }
  function afterMode() {
    const g = GM.GAME_BY_ID[sess.gameId], m = GM.modeOf(g, sess.settings);
    if (m.n) resizeSeats(m.n);
    sess.seats.forEach((s) => { delete s.team; });
    autofill(); saveSettings(); buildSettingsForm(); broadcastRoom();
  }
  function renderGenericSettingsView(st) {
    const g = GM.GAME_BY_ID[gameIdOf()];
    if (!g) return;
    byId('settingsView').innerHTML = `<p><b>Mode</b> ${esc(GM.modeOf(g, st).l)}</p>` + visible(g, st).map((p) => (p.t === 'c' ? `<p><b>${esc(p.l)}</b></p>${GM.LG.de(st).rangee(st, nbPlaces())}` : `<p><b>${esc(p.l)}</b> ${esc(shown_(p, GM.cleanParam(p, st[p.k])))}</p>`)).join('') +
      `<p class="hint">${sess.pub ? 'Partie publique : réglages par défaut.' : 'Seul l’hôte peut modifier les réglages.'}</p>`;
  }

  /* ---------- Panneau admin (↑ ↑ ↓ ↓ ← → ← →) ---------- */
  function adminSend(m) { if (sess.kind === 'host') adminApply(m, myPlayerIdx()); else sess.net.send(Object.assign({ t: 'adm' }, m)); }
  /** Côté hôte : réglage borné, ou triche prévue par le jeu, et rien d'autre. */
  function adminApply(m, idx) {
    const g = GM.GAME_BY_ID[sess.gameId];
    if (!g || g.special) return;
    const p = g.params.find((x) => x.k === m.k);
    if (p && (p.t === 'f' || p.t === 'c' || (m.v === 'perso' && !sess.settings.perso))) return; // une carte personnalisée s'ouvre dans le salon
    if (p) {
      const v = sess.settings[p.k] = GM.cleanParam(p, m.v);
      if (p.eq) fixTeams(true);
      if (sess.game && !p.eq) {
        const cfg = sess.game.cfg;
        if (sess.game.live(p.k, v)) { if (sess.net) sess.net.broadcast(arcadeStart()); enterArcade(cfg, sess.game.publicPlayers(), true); }
        else if (sess.net) sess.net.broadcast({ t: 'acfg', cfg: GM.masque(g, cfg, true) });
        GM.Arcade.setCfg(cfg);
      }
      if (!sess.pub && sess.phase === 'lobby') buildSettingsForm();
      broadcastRoom();
    } else if (m.end) { if (sess.game && !sess.game.g.over) { sess.game.say('Fin de partie forcée'); sess.game.forceEnd(); } }
    else if (sess.game && idx != null && sess.game.players[idx] && ((sess.game.def || {}).cheats || []).some((c) => c[0] === m.c)) sess.game.players[idx].cheat[m.c] = !!m.on;
  }
  function adminPanel() {
    const g = GM.GAME_BY_ID[gameIdOf()];
    if (!g) return;
    if (g.special) { if (!byId('game').hidden) openCheat(); else toast('Lance la partie : le bouton 🛠 ouvrira le panneau.'); return; }
    const st = Object.assign(GM.gameDefaults(g), sess.kind === 'host' ? sess.settings : sess.room && sess.room.settings), cheats = byId('arcade').hidden ? [] : GM.ENG[g.id].cheats || [];
    openModal(`<h3>Panneau admin</h3>${cheats.map(([k, l]) => `<label class="check"><input type="checkbox" data-c="${k}" ${sess.cheat && sess.cheat[k] ? 'checked' : ''}> ${esc(l)}</label>`).join('')}${byId('arcade').hidden ? '' : '<button type="button" class="ghost" id="admEnd">Forcer la fin de la partie</button>'}<p class="hint">Les réglages s’appliquent en direct. Changer la taille du plateau garde la partie en cours. Seul le nombre d’équipes attend la partie suivante.</p><div class="admp">${paramsHtml(g, st, true)}</div><div class="actions"><button type="button" class="big" id="admOk">Fermer</button></div>`);
    bindParams(byId('modalCard'), g, (k, v) => adminSend({ k, v }));
    byId('modalCard').querySelectorAll('[data-c]').forEach((el) => (el.onchange = () => { (sess.cheat = sess.cheat || {})[el.dataset.c] = el.checked; adminSend({ c: el.dataset.c, on: el.checked }); }));
    byId('admOk').onclick = closeModal;
    if (byId('admEnd')) byId('admEnd').onclick = () => { closeModal(); adminSend({ end: 1 }); };
  }
  const CODE = 'UUDDLRLR';
  let typed = '', adminOn = false; // débloqué une fois : valable pour tous les jeux jusqu'à la fermeture de la page
  /** Une flèche de plus (clavier ou croix tactile) ; null remet à zéro. */
  function codeKey(k) {
    typed = k ? (typed + k).slice(-8) : '';
    if (typed !== CODE || !sess || !sess.gameId) return;
    typed = '';
    if (!adminOn) { adminOn = true; hudSig = ''; byId('aAdmin').hidden = false; }
    if (byId('arcade').hidden && byId('game').hidden) return adminPanel();
    toast('Mode admin : bouton 🛠 pour les triches et les réglages');
  }
  /** Déjà dans l'appli Android : inutile d'y proposer son téléchargement. */
  if (/MultiJeuxApp/.test(navigator.userAgent)) byId('hubApp').hidden = true;
  function initAdmin() {
    addEventListener('keydown', (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName) || e.repeat) return;
      const k = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }[e.key];
      codeKey(k);
    });
  }

  function chanceText(c) {
    if (c <= 0) return 'jamais';
    if (c >= 1) return 'à chaque tour';
    return `${Math.round(c * 100)} % de chances par tour`;
  }
  function boxChanceLabel() { $('boxChanceOut').textContent = chanceText(sess.settings.boxChance); }

  function renderToggles() {
    const st = sess.settings, box = $('powerToggles');
    box.innerHTML = '';
    box.classList.toggle('off', !st.powersOn);
    for (const p of GM.POWERS) {
      const l = document.createElement('label');
      l.className = 'toggle';
      l.title = p.desc;
      l.innerHTML = `<input type="checkbox" ${st.powers.includes(p.id) ? 'checked' : ''} ${st.powersOn ? '' : 'disabled'}><span>${p.icon} ${p.name}</span>`;
      l.querySelector('input').onchange = (e) => {
        st.powers = e.target.checked ? st.powers.concat(p.id) : st.powers.filter((x) => x !== p.id);
        saveSettings();
        broadcastRoom();
      };
      box.append(l);
    }
  }

  /* ---------- Affichage du salon (hôte et invités) ---------- */
  function currentRoom() { return sess.kind === 'host' ? roomPublic() : sess.room; }
  function myMemberId() { return sess.kind === 'host' ? 'host' : sess.myId; }

  function renderLobby() {
    if (!sess) return;
    const room = currentRoom();
    if (!room) return;
    const isHost = sess.kind === 'host';
    const me = myMemberId();
    const hostM = room.members.find((m) => m.isHost);

    const game = GM.GAME_BY_ID[gameIdOf()], generic = !morpUI();
    if (generic && game) {
      byId('lobby').style.setProperty('--gbg', game.bg);
      byId('lobbyGame').innerHTML = `<div class="lg-art">${GM.Hub.art(game)}</div><div><b>${esc(game.nom)}</b><p>${esc(game.desc)}</p>${game.id === 'karts' ? `<button type="button" class="ghost podium" id="lobbyPodium" title="Meilleurs tours" aria-label="Meilleurs tours">${GM.Records.PODIUM}</button>` : ''}</div>`;
      if (byId('lobbyPodium')) byId('lobbyPodium').onclick = () => { const st = sess.kind === 'host' ? sess.settings : room.settings; GM.Records.ouvrir(st.map, st.items); };
      byId('lobbyKeys').innerHTML = game.special ? esc(game.controls) : GM.aide(GM.fiche(GM.ENG[game.id], sess.kind === 'host' ? sess.settings : room.settings));
    }
    byId('lobbyChange').hidden = byId('lobbyChangeM').hidden = !isHost || !!sess.pub;
    byId('lobbySolo').hidden = !sess.pub || (room.solo || []).includes(me);
    if (sess.pub && !isHost) sess.cdAt = room.cd ? sess.cdAt || Date.now() + room.cd : 0;
    $('lobbyTitle').textContent = sess.pub ? 'Partie publique' : room.code ? `Partie ${room.code}` : isHost && !room.offline ? 'Création de la partie…' : 'Partie sur cet écran';
    const sub = [];
    if (!isHost && hostM) sub.push(`Hôte : ${hostM.name}`);
    if (room.hasPassword) sub.push('Protégée par mot de passe');
    if (room.offline) sub.push('Hors ligne : seuls cet écran et les bots peuvent jouer');
    if (sess.pub) sub.push('Ouverte à tous, réglages par défaut');
    $('lobbySub').textContent = sub.join(' · ');
    if (isHost && room.code && !sess.pub) {
      $('linkInput').textContent = lienPartie(room.code);
      $('lobbyLink').hidden = false;
    } else $('lobbyLink').hidden = true;

    const edit = isHost && !sess.pub;
    $('count').hidden = !edit;
    if (edit && generic) $('count').value = room.seats.length;
    $('settingsForm').hidden = !edit;
    $('settingsView').hidden = edit;
    $('lobbyStart').hidden = !edit;
    if (!edit) renderSettingsView(room.settings);

    // Places
    const ol = $('seatList');
    ol.innerHTML = '';
    const T = curTeams2(room);
    const list = room.seats.map((s, i) => [s, i]).filter(([s]) => !sess.pub || s.kind === 'member');
    // Partie publique : on range les joueurs par camp voulu, « Au hasard » en dernier
    const auChoix = !!(T && sess.pub), voeu = (id) => { const m = room.members.find((x) => x.id === id), c = m ? m.camp : -1; return Number.isInteger(c) && T[c] ? c : -1; };
    byId('campBox').hidden = !auChoix;
    if (auChoix) {
      for (const [s] of list) { const c = voeu(s.id); s.team = c < 0 ? T.length : c; }
      T.push({ n: 'Au hasard', c: '#C7CDEE', hasard: true });
      const mien = voeu(me);
      byId('campBox').innerHTML = `<b>Choisis ton camp</b><div class="modes gmodes">${T.map((x, t) => { const v = x.hasard ? -1 : t; return `<button type="button" class="mode ${v === mien ? 'on' : ''}" aria-pressed="${v === mien}" data-camp="${v}">${esc(x.n)}</button>`; }).join('')}</div>`;
      byId('campBox').querySelectorAll('[data-camp]').forEach((b) => (b.onclick = () => { const v = +b.dataset.camp; if (sess.kind === 'host') choisirCamp('host', v); else sess.net.send({ t: 'camp', v }); }));
    }
    if (T) list.sort((a, b) => a[0].team - b[0].team);
    let lastT = -1;
    list.forEach(([s, i]) => {
      if (T) while (lastT < s.team) teamHead(ol, T, ++lastT, room, edit);
      const li = document.createElement('li');
      li.className = 'seat ' + s.kind;
      li.style.setProperty('--c', s.color);
      li.dataset.seat = i;
      let body = '';
      if (s.kind === 'member') {
        const m = room.members.find((x) => x.id === s.id) || {};
        body = `<span class="nm${m.isHost ? ' host' : ''}">${esc(m.name)}</span>${m.isHost ? '<span class="badge">hôte</span>' : ''}${m.muted ? '<span class="badge" title="Muet dans le chat">🔇</span>' : ''}${s.id === me ? '<span class="badge you">toi</span>' : ''}`;
        if (edit) body += memberTools(s.id, m.isHost, true);
      } else if (isHost && s.kind === 'local') {
        body = `<input class="seat-name" maxlength="16" value="${esc(s.name)}" aria-label="Nom de la place ${i + 1}">` +
          `<input type="color" class="seat-color" value="${s.color}" aria-label="Couleur de la place ${i + 1}">` + seatKindSelect(i, s);
      } else {
        const label = s.kind === 'open' ? 'Place libre (bot)' : s.kind === 'bot' ? `🤖 ${esc(s.name)}${s.lv && !edit ? ` <span class="badge">${{ easy: 'facile', normal: 'moyen', hard: 'difficile' }[s.lv] || ''}</span>` : ''}` : `${esc(s.name)} <span class="badge">écran de l’hôte</span>`;
        body = `<span class="nm">${label}</span>` + (edit ? seatKindSelect(i, s) : '');
      }
      const SP = generic ? serie(game) : null, pers = SP ? (s.kind === 'member' ? (room.members.find((x) => x.id === s.id) || {}).perso : s.perso) : null, fixe = pers && impose(game, s, room);
      li.innerHTML = `${fixe ? `<span class="sym pers"><img src="${fixe.img()}" alt="${esc(fixe.nom)}"></span>` : pers ? (edit && s.kind === 'local' ? `<button type="button" class="sym pers" data-pl="${i}" aria-label="Changer son personnage"><img src="${SP.img(pers, teinteDe(room, s))}" alt=""></button>` : `<span class="sym pers"><img src="${SP.img(pers, teinteDe(room, s))}" alt="${esc(SP.nomPerso(pers))}"></span>`) : `<span class="sym" aria-hidden="true">${generic ? (s.kind === 'member' ? esc(s.skin || '🙂') : '🤖') : SYM[i]}</span>`}${body}` + (T && edit ? `<select class="seat-team" data-seat="${i}" aria-label="Équipe">${T.map((t, k) => `<option value="${k}" ${k === s.team ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}</select>` : '');
      if (edit && (s.kind === 'member' || T)) { li.draggable = true; li.dataset.member = s.kind === 'member' ? s.id : '#' + i; }
      ol.append(li);
    });
    if (T) while (lastT < T.length - 1) teamHead(ol, T, ++lastT, room, edit);

    // Spectateurs
    const ul = $('specList');
    ul.innerHTML = '';
    const seated = new Set(room.seats.filter((s) => s.kind === 'member').map((s) => s.id));
    const specs = room.members.filter((m) => !seated.has(m.id));
    for (const m of specs) {
      const li = document.createElement('li');
      li.className = 'spec';
      li.style.setProperty('--c', m.color);
      li.innerHTML = `<span class="dot" aria-hidden="true">${esc(m.skin || '')}</span><span class="nm${m.isHost ? ' host' : ''}">${esc(m.name)}</span>${m.isHost ? '<span class="badge">hôte</span>' : ''}${m.muted ? '<span class="badge" title="Muet dans le chat">🔇</span>' : ''}${m.id === me ? '<span class="badge you">toi</span>' : ''}` +
        (edit ? memberTools(m.id, m.isHost, false) : '');
      if (edit) { li.draggable = true; li.dataset.member = m.id; }
      ul.append(li);
    }
    if (!specs.length) ul.innerHTML = '<li class="spec empty">Personne pour l’instant</li>';
    $('specHint').textContent = edit ? 'Glisse un nom vers une place ou vers les spectateurs pour changer d’équipe.' : 'Les spectateurs regardent la partie sans jouer.';

    // Moi
    const mine = room.members.find((m) => m.id === me);
    if (mine && document.activeElement !== $('lobbyName')) { $('lobbyName').value = mine.name; $('lobbyColor').value = mine.color; }
    if (mine) $('lobbySkin').textContent = mine.skin || '🙂';

    // Message
    let msg = '';
    if (sess.pub) {
      const need = needed(game, room.settings), n = room.members.length;
      msg = sess.cdAt ? 'Départ dans <b id="cdOut"></b>' : `${n} joueur${n > 1 ? 's' : ''} sur ${need} nécessaires : la partie démarrera toute seule.`;
      if ((room.solo || []).length && !sess.cdAt) msg += ` ${room.solo.length}/${n} veulent jouer avec des bots.`;
    } else if (isHost) {
      const open = room.seats.filter((s) => s.kind === 'open').length;
      msg = open ? `${open} place(s) libre(s) : elles seront jouées par des bots si tu lances maintenant.` : 'Toutes les places sont prises.';
    } else {
      const mySeat = room.seats.findIndex((s) => s.kind === 'member' && s.id === me);
      msg = mySeat >= 0 ? 'Tu as une place. L’hôte va lancer la partie.' : 'Tu es spectateur. L’hôte peut te donner une place.';
    }
    if (msg.includes('<b id')) { $('lobbyMsg').innerHTML = msg; showCd(); } else $('lobbyMsg').textContent = msg;
    bindLobbyControls(); salonPersos(generic ? game : null, room, me, edit);
  }
  /** Équipes telles que les voit cet écran (recalculées, jamais reprises telles quelles du réseau). */
  function curTeams2(room) {
    const g = GM.GAME_BY_ID[gameIdOf()];
    if (!g || g.special) return null;
    const T = GM.teamsOf(g, GM.gameConfig(g, room.settings || {}));
    if (T) for (const s of room.seats) s.team = Math.max(0, Math.min(T.length - 1, s.team | 0));
    return T;
  }
  function teamHead(ol, T, t, room, edit) {
    const li = document.createElement('li');
    li.className = 'team';
    li.style.setProperty('--c', T[t].c);
    li.dataset.team = t;
    const n = room.seats.filter((s) => s.team === t && (!sess.pub || s.kind === 'member')).length;
    li.innerHTML = `<b>${esc(T[t].n)}</b> <small>${n}${T[t].cap && !T[t].capK ? '/' + T[t].cap : ''}${edit && !n ? ' · glisse un joueur ici' : ''}</small>`;
    ol.append(li);
  }
  function showCd() { const o = byId('cdOut'); if (o && sess && sess.cdAt) o.textContent = `${Math.max(0, Math.ceil((sess.cdAt - Date.now()) / 1000))} s`; }

  /** Mot de passe choisi par l'hôte ; certains débloquent un jeu caché (GM.CACHES). */
  function motDePasse(v) {
    const avant = GM.cache(sess.password), l = GM.cache(sess.password = v.trim()), salon = byId('hub').hidden; if (!salon) GM.Hub.cache(l);
    if (l.length && !avant.length) toast(`${l.length > 1 ? 'Jeux cachés débloqués' : 'Jeu caché débloqué'} : ${l.map((g) => `« ${g.nom} »`).join(' et ')}${salon ? ', à retrouver dans « Changer de jeu »' : ''}`);
  }

  /* ---------- Partie privée affichée sur l'accueil ---------- */
  function renderParty() {
    const box = byId('party'), on = !!sess && !sess.pub && (sess.kind === 'host' || !!sess.room);
    byId('entry').hidden = on;
    GM.Hub.cache(on && sess.kind === 'host' ? GM.cache(sess.password) : []);
    box.hidden = !on;
    byId('hub').classList.toggle('inparty', on);
    byId('hubTag').textContent = !on ? 'Clique sur un jeu pour rejoindre une partie publique, ou crée la tienne pour jouer entre amis.'
      : sess.kind === 'host' ? 'Choisis un jeu pour ta partie : tu pourras le régler avant de lancer.' : 'L’hôte choisit le jeu, tu le suivras automatiquement.';
    if (!on) return GM.Hub.votes(null);
    const room = currentRoom(), host = sess.kind === 'host', me = myMemberId();
    box.innerHTML = `<div class="p-head"><h2>${room.code ? `Partie <span>${esc(room.code)}</span>` : room.offline ? 'Partie hors ligne' : 'Création…'}</h2>
      ${room.code ? '<button type="button" id="pCopy" class="dark">Copier le lien</button><button type="button" id="pQR" class="dark">QR code</button>' : ''}${host ? '<button type="button" id="pTour" class="dark">🏆 Tournoi</button>' : ''}${host ? `<label class="p-pass">Mot de passe <input id="pPass" maxlength="32" placeholder="Aucun" autocomplete="off" value="${esc(sess.password)}"></label>` : ''}<button type="button" id="pQuit" class="ghost">Quitter la partie</button></div>
      ${host ? `<div class="p-opts"><label class="check"><input type="checkbox" id="pVote" ${sess.opt.vote ? 'checked' : ''}> <span><b>Vote du prochain jeu</b><small>Tout le groupe choisit, pas seulement toi</small></span></label><label class="check"><input type="checkbox" id="pSalon" ${sess.opt.salon ? 'checked' : ''}> <span><b>Mode salon</b><small>La partie sur cet écran, chacun joue avec son téléphone</small></span></label>${room.votes && Object.keys(room.votes).length ? '<button type="button" id="pClore" class="big">Clore le vote</button>' : ''}</div>` : ''}
      ${host && sess.opt.salon && room.code ? `<div class="p-salon">${GM.QR.svg(lienPartie(room.code))}<p><b>Scanne pour jouer</b><span>ou va sur ${esc((location.host + location.pathname).replace(/\/$/, ''))} et entre le code <em>${esc(room.code)}</em></span></p></div>` : ''}
      <ul class="p-list">${room.members.map((m) => `<li style="--c:${cleanColor(m.color, '#888888')}"><span class="dot">${esc(m.skin || '')}</span><span class="nm${m.isHost ? ' host' : ''}">${esc(m.name)}</span>${m.isHost ? '<span class="badge">hôte</span>' : ''}${m.id === me ? '<span class="badge you">toi</span>' : ''}${host ? `<button type="button" class="mini" data-act="spec" data-id="${m.id}">${member(m.id).manualSpec ? '→ Joueur' : '→ Spectateur'}</button>` + (m.isHost ? '' : muteBtn(member(m.id)) + `<button type="button" class="mini warn" data-act="kick" data-id="${m.id}">Exclure</button><button type="button" class="mini danger" data-act="ban" data-id="${m.id}">Bannir</button>`) : ''}</li>`).join('')}</ul>`;
    byId('pQuit').onclick = quitter; if (room.votes) { byId('hubTag').textContent = texteVote(room); const V = {}; for (const id in room.votes) { const m = room.members.find((x) => x.id === id); if (m) (V[room.votes[id]] = V[room.votes[id]] || []).push(m); } GM.Hub.votes(V); } else GM.Hub.votes(null);
    if (byId('pQR')) byId('pQR').onclick = () => montrerQR(room.code);
    if (host) { byId('pVote').onchange = (e) => { sess.opt.vote = e.target.checked; sess.vote = null; sess.voteFin = 0; broadcastRoom(); }; byId('pSalon').onchange = (e) => modeSalon(e.target.checked); if (byId('pClore')) byId('pClore').onclick = cloreVote; }
    if (byId('pTour')) byId('pTour').onclick = openTour;
    if (byId('pCopy')) byId('pCopy').onclick = () => copyText(lienPartie(room.code), byId('pCopy'));
    if (byId('pPass')) byId('pPass').onchange = (e) => { motDePasse(e.target.value); };
    box.querySelectorAll('.mini').forEach((b) => (b.onclick = () => {
      const id = b.dataset.id, a = b.dataset.act;
      if (a === 'mute') toggleMute(b.dataset.mid); else if (a === 'spec') { member(id).manualSpec = !member(id).manualSpec; renderParty(); } else kick(id, a === 'ban');
    }));
  }
  function copyText(url, btn) {
    const old = btn.textContent, done = () => { btn.textContent = 'Lien copié'; setTimeout(() => { btn.textContent = old; }, 1800); };
    // Secours sans presse-papiers moderne : champ temporaire puis copie classique.
    const fallback = () => { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); if (document.execCommand('copy')) done(); t.remove(); };
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(done, fallback);
  }
  /** Choix de l'avatar et de la couleur. */
  function skinPicker(apply) {
    openModal(`<h3>Ton avatar</h3><div class="skins">${GM.SKINS.map((k) => `<button type="button" data-k="${k}" class="${k === ME.skin ? 'on' : ''}">${k || '🙂'}</button>`).join('')}</div>`);
    byId('modalCard').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { ME.skin = b.dataset.k; saveMe(); closeModal(); apply(); }));
  }
  function sendProfile() {
    if (!sess) return;
    if (sess.kind === 'host') { const m = member('host'); m.name = uniqueName(ME.name, 'host'); m.color = ME.color; m.skin = ME.skin; broadcastRoom(); }
    else sess.net.send({ t: 'profile', name: ME.name, color: ME.color, skin: ME.skin });
  }

  /** Un bot suit le niveau général de la partie, ou garde le sien. */
  const BOTLV = [['bot', 'Bot'], ['bot-easy', 'Bot facile'], ['bot-normal', 'Bot moyen'], ['bot-hard', 'Bot difficile']];
  function seatKindSelect(i, s) {
    const kind = s.kind === 'bot' && s.lv ? 'bot-' + s.lv : s.kind;
    const opts = [['open', 'Place libre']].concat(BOTLV).concat(isMorpion() || (GM.GAME_BY_ID[gameIdOf()] || {}).local ? [['local', 'Sur mon écran']] : []);
    return `<select class="seat-kind" data-seat="${i}" aria-label="Type de la place ${i + 1}">${opts.map(([v, l]) => `<option value="${v}" ${kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  }
  function memberTools(id, isHost, seated) {
    const move = seated
      ? `<button type="button" class="mini" data-act="spec" data-id="${id}" title="Passer en spectateur">→ Spectateur</button>`
      : `<button type="button" class="mini" data-act="play" data-id="${id}" title="Donner une place">→ Joueur</button>`;
    const mod = isHost ? '' : muteBtn(member(id)) + `<button type="button" class="mini warn" data-act="kick" data-id="${id}">Exclure</button><button type="button" class="mini danger" data-act="ban" data-id="${id}">Bannir</button>`;
    return `<span class="tools-inline">${move}${mod}</span>`;
  }

  function renderSettingsView(st) {
    if (!st) return;
    if (!isMorpion()) { renderGenericSettingsView(st); return; }
    const pw = st.powersOn ? (st.powers.length ? st.powers.map((id) => `<span title="${esc(GM.POWER[id].desc)}">${GM.POWER[id].icon} ${GM.POWER[id].name}</span>`).join('') : 'aucun') : 'désactivés';
    $('settingsView').innerHTML = `
      <p><b>Plateau</b> ${st.cols} × ${st.rows}</p>
      <p><b>Pour gagner</b> ${st.winCount} pions ${st.winMode === 'line' ? 'alignés' : 'qui se touchent'}</p>
      <p><b>Bots</b> niveau ${GM.Bot.level(st.botLevel).label.toLowerCase()}</p>
      <p><b>Boîtes</b> ${st.powersOn ? `apparition au hasard (${chanceText(st.boxChance)}), ${st.maxBoxes} max., réserve de ${st.maxInv}` : 'aucune'}</p>
      <div class="pw-list"><b>Pouvoirs</b> ${pw}</div>
      <p class="hint">Seul l’hôte peut modifier les réglages.</p>`;
  }

  function bindLobbyControls() {
    const isHost = sess.kind === 'host';
    $('lobbyName').onchange = $('lobbyColor').onchange = () => {
      ME.name = cleanName($('lobbyName').value, ME.name);
      ME.color = $('lobbyColor').value;
      saveMe();
      sendProfile();
    };
    $('lobbySkin').onclick = () => skinPicker(sendProfile);
    if (!isHost || sess.pub) return;
    $('lobby').querySelectorAll('.seat-team').forEach((sel) => (sel.onchange = () => setTeam(+sel.dataset.seat, +sel.value)));
    $('lobby').querySelectorAll('.seat-kind').forEach((sel) => (sel.onchange = () => {
      const i = +sel.dataset.seat, [k, lv] = sel.value.split('-');
      sess.seats[i] = Object.assign(k === 'local' ? { kind: 'local', name: `Joueur ${i + 1}`, color: GM.COLORS[i % 8] } : { kind: k }, lv ? { lv } : {}, { team: sess.seats[i].team });
      if (k === 'open') autofill();
      broadcastRoom();
    }));
    $('lobby').querySelectorAll('.seat-name').forEach((inp) => (inp.onchange = () => {
      const i = +inp.closest('li').dataset.seat;
      sess.seats[i].name = cleanName(inp.value, `Joueur ${i + 1}`);
      broadcastRoom();
    }));
    $('lobby').querySelectorAll('.seat-color').forEach((inp) => (inp.onchange = () => {
      const i = +inp.closest('li').dataset.seat;
      sess.seats[i].color = inp.value;
      broadcastRoom();
    }));
    $('lobby').querySelectorAll('.mini').forEach((b) => (b.onclick = () => {
      const id = b.dataset.id;
      if (b.dataset.act === 'spec') moveMember(id, 'spec');
      else if (b.dataset.act === 'play') {
        const i = firstFreeSeat();
        if (i < 0) toast('Aucune place libre : ajoute un joueur ou passe quelqu’un en spectateur.');
        else moveMember(id, i);
      } else if (b.dataset.act === 'mute') toggleMute(b.dataset.mid);
      else if (b.dataset.act === 'kick') kick(id, false);
      else if (b.dataset.act === 'ban') kick(id, true);
    }));
    // Glisser-déposer entre places et spectateurs
    $('lobby').querySelectorAll('[draggable=true]').forEach((el) => {
      el.ondragstart = (e) => { e.dataTransfer.setData('text/plain', el.dataset.member); el.classList.add('dragging'); };
      el.ondragend = () => el.classList.remove('dragging');
    });
    const zone = (el, target) => {
      el.ondragover = (e) => { e.preventDefault(); el.classList.add('over'); };
      el.ondragleave = () => el.classList.remove('over');
      el.ondrop = (e) => { e.preventDefault(); el.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); if (id) dropOn(id, target()); };
    };
    $('seatList').querySelectorAll('.seat').forEach((li) => zone(li, () => +li.dataset.seat));
    $('seatList').querySelectorAll('.team').forEach((li) => zone(li, () => 'T' + li.dataset.team));
    zone($('specList'), () => 'spec');
  }

  /** Dépose un membre (ou un bot, « #place ») sur une place, une équipe (« T0 ») ou les spectateurs. */
  function dropOn(id, target) {
    const T = curTeams(), team = T ? (typeof target === 'number' ? sess.seats[target].team : /^T\d$/.test(target) ? +target.slice(1) : null) : null;
    if (id[0] === '#') { if (team !== null) setTeam(+id.slice(1), team); return; }
    if (!T || target === 'spec') { if (typeof target === 'number' || target === 'spec') moveMember(id, target); return; }
    let i = seatOfMember(id);
    if (i < 0) { i = sess.seats.findIndex((s) => s.kind !== 'member' && s.team === team); if (i < 0) i = firstFreeSeat(); if (i < 0) return toast('Aucune place libre.'); moveMember(id, i); }
    setTeam(i, team);
  }

  /* ================= L'hôte change, la partie continue =================
   * paquet() contient toute la partie. L'hôte qui s'en va le confie à un joueur ; celui-ci rouvre la salle sous le même
   * code et les autres s'y reconnectent tout seuls. En cas de coupure brutale, le premier qui appuie sur « Claim » reprend
   * la dernière copie : elle est chiffrée chez un invité et sa clé est chez un autre, pour que personne ne lise les rôles secrets. */
  const TAB = sessionStorage.getItem('mg-tab') || Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('mg-tab', TAB);
  const bonjour = (x) => Object.assign({ name: ME.name, color: ME.color, skin: ME.skin, perso: mesVoeux(), cid: ME.cid, tab: TAB }, x);
  const CLE_HOTE = 'mg-hote', PATIENCE = 8000, PATIENCE_DEPART = 20000; // avant qu'un bot joue à la place d'un absent
  const nu = (m) => ({ id: m.id, cid: m.cid, tab: m.tab, name: m.name, color: m.color, skin: m.skin, voeux: m.voeux, perso: m.perso, camp: m.camp, manualSpec: !!m.manualSpec });

  function paquet() {
    const s = sess;
    return {
      code: s.code, password: s.password, pub: s.pub, phase: s.phase, gameId: s.gameId, gameNo: s.gameNo || 0, settings: s.settings, opt: s.opt, nextId: s.nextId, seats: s.seats, seatMap: s.seatMap, offline: s.offline,
      members: s.members.map(nu), absents: s.absents.map((a) => ({ m: nu(a.m), seat: a.seat, idx: a.idx, no: a.no })), rev: [...s.rev || []], chat: s.chat, muets: [...s.mutedKeys], bans: [...s.bans], tour: s.tour, plan: s.plan, vote: s.vote,
      jeu: s.phase === 'game' && s.game ? GM.Etat.figer(s.game) : null,
    };
  }
  const membreSur = (m, d) => ({ id: String(m.id).slice(0, 12), cid: String(m.cid || '').slice(0, 64), tab: String(m.tab || '').slice(0, 64), name: cleanName(m.name, d || 'Invité'), color: cleanColor(m.color, '#888888'), skin: cleanSkin(m.skin), voeux: voeuxDe(m.voeux), perso: serieDe(m.perso) ? m.perso : undefined, camp: m.camp, manualSpec: !!m.manualSpec });

  /** Reprend la partie contenue dans p. moi : l'identifiant que j'y avais ('host' si c'est ma propre page rechargée). */
  function installer(p, moi, api) {
    const memeEcran = moi === 'host', vieux = 'm' + (p.nextId = (p.nextId | 0) + 1), id = (x) => (memeEcran ? x : x === moi ? 'host' : x === 'host' ? vieux : x), pris = sess && sess.chat;
    if (sess && sess.net) sess.net.close(true); sess = null; endSession(); setMsg(''); voile();
    const tous = p.members.map((m) => membreSur(m)), je = tous.find((m) => m.id === moi) || membreSur({ id: moi, name: ME.name, color: ME.color, skin: ME.skin }), non = Date.now();
    sess = hoteNeuf({ pub: !!p.pub }); const s = sess;
    s.net = api || null; s.code = api ? api.code : null; s.offline = !api; s.password = String(p.password || ''); s.nextId = p.nextId + 1; s.gameNo = p.gameNo | 0; s.opt = { vote: !!(p.opt || {}).vote, salon: memeEcran && !!(p.opt || {}).salon };
    Object.assign(s.members[0], { name: je.name, color: je.color, skin: je.skin, perso: je.perso, camp: je.camp, manualSpec: je.manualSpec && (memeEcran || !(p.opt || {}).salon) });
    s.mutedKeys = new Set(p.muets || []); s.bans = new Set(p.bans || []); s.rev = new Set((p.rev || []).map(id)); s.plan = p.plan || undefined;
    s.gameId = GM.GAME_BY_ID[p.gameId] ? p.gameId : null; const g = GM.GAME_BY_ID[s.gameId]; s.settings = p.settings && typeof p.settings === 'object' ? p.settings : {};
    s.seats = !g ? [] : p.seats.slice(0, 40).map((q) => (q.kind === 'member' ? (id(q.id) === 'host' ? { kind: 'member', id: 'host', team: q.team } : { kind: 'open', team: q.team, res: q.id === 'host' ? 0 : Date.now() + 15000 }) : { kind: q.kind === 'local' && !memeEcran ? 'open' : q.kind, name: q.name ? cleanName(q.name, 'Bot') : undefined, color: q.color ? cleanColor(q.color, '#888888') : undefined, lv: q.lv, team: q.team, perso: serieDe(q.perso) ? q.perso : undefined }));
    if (p.tour && Array.isArray(p.tour.l)) { const T = s.tour = p.tour, q = {}; for (const k in T.pts) q[id(k)] = Object.assign(T.pts[k], { name: cleanName(T.pts[k].name, '?'), color: cleanColor(T.pts[k].color, '#888888'), skin: cleanSkin(T.pts[k].skin) }); T.pts = q; }
    if (p.vote) { s.vote = {}; for (const k in p.vote) if (GM.GAME_BY_ID[p.vote[k]]) s.vote[id(k)] = p.vote[k]; }
    // la partie elle-même
    let jeu = null; if (p.jeu && g) try { jeu = GM.Etat.rouvrir(s.gameId, p.jeu); } catch (e) { console.warn('Partie impossible à rouvrir', e); }
    s.phase = jeu ? 'game' : 'lobby'; s.game = jeu;
    const carte = p.seatMap || {}; for (const k in carte) if (jeu && id(k) === 'host') s.seatMap.host = carte[k];
    s.absents = tous.filter((m) => m.id !== moi).map((m) => ({ m: Object.assign(m, { id: id(m.id) }), seat: p.seats.findIndex((q) => q.kind === 'member' && id(q.id) === id(m.id)), idx: jeu ? carte[memeEcran || m.id !== vieux ? m.id : 'host'] : undefined, no: s.gameNo, limite: jeu ? (m.id === vieux ? 1 : non + 15000) : 0 })).concat((p.absents || []).map((a) => ({ m: membreSur(a.m), seat: a.seat | 0, idx: a.idx, no: a.no, limite: 0 }))).slice(0, 60);
    if (jeu) {
      const attendus = new Set(s.absents.filter((a) => a.limite).map((a) => a.idx));
      jeu.players.forEach((q, i) => { q.name = cleanName(q.name, '?'); q.color = cleanColor(q.color, '#888888'); if (q.skin !== undefined) q.skin = cleanSkin(q.skin); if (memeEcran && q.type === 'human') return; if (s.seatMap.host === i) q.type = 'human'; else if (attendus.has(i)) q.type = 'online'; else q.type = 'bot'; });
      if (jeu.def) { jeu.cd = Math.max(jeu.cd, jeu.g.over ? 0 : 3); jeu.plv++; }
    }
    if (g && !s.pub) { if (isMorpion()) initSettingsForm(); else buildSettingsForm(); }
    if (!g) show('hub'); else if (!jeu) { fixTeams(); autofill(); show('lobby'); renderLobby(); } else if (isMorpion()) { s.view = jeu.snapshot(); enterGame(); } else enterArcade(jeu.cfg, jeu.publicPlayers());
    for (const m of (pris && pris.length ? pris.slice() : p.chat || []).slice(-60)) addChat({ name: cleanName(m.name, '?'), color: cleanColor(m.color, '#ffffff'), text: m.text }, true);
    if (s.code) history.replaceState(null, '', location.pathname);
    broadcastRoom(); if (!memeEcran) { toast('Tu es maintenant l’hôte de la partie'); GM.sfx('win'); }
    return s;
  }

  /* ---------- Côté hôte : absents, copies de secours, départ ---------- */
  /** Un joueur s'est déconnecté : sa place l'attend, un bot ne joue pour lui qu'au bout de quelques secondes. */
  function absenter(id, voulu) {
    const m = member(id); if (!m) return; const idx = sess.game ? sess.seatMap[id] : undefined, fini = sess.game && (sess.game.def ? sess.game.g.over : sess.view && sess.view.phase === 'over');
    const a = { m: nu(m), seat: seatOfMember(id), idx, no: sess.gameNo, limite: 0 }; sess.absents = sess.absents.filter((x) => x.m.id !== id).slice(-40).concat(a);
    if (!sess.game && !voulu && !sess.pub && a.seat >= 0) { sess.members = sess.members.filter((x) => x.id !== id); sess.seats[a.seat] = { kind: 'open', team: sess.seats[a.seat].team, res: Date.now() + PATIENCE }; return broadcastRoom(); }
    if (idx == null || voulu || fini) return removeMember(id, 'est parti');
    a.limite = Date.now() + ((GM.GAME_BY_ID[sess.gameId] || {}).depart ? PATIENCE_DEPART : PATIENCE);
    sess.members = sess.members.filter((x) => x.id !== id); if (a.seat >= 0) sess.seats[a.seat] = { kind: 'open', team: sess.seats[a.seat].team };
    delete sess.seatMap[id]; if (sess.game.toBot) sess.game.players[idx].k = 0; sess.game.say(`${m.name} a perdu la connexion`); broadcastRoom();
  }
  function patienter() {
    if (sess.phase === 'lobby' && sess.seats.some((q) => q.res && q.res < Date.now())) { for (const q of sess.seats) if (q.res < Date.now()) delete q.res; autofill(); broadcastRoom(); }
    for (const a of sess.absents) { if (!a.limite || Date.now() < a.limite) continue; a.limite = 0; const g = sess.game; if (!g || a.no !== sess.gameNo || !g.players[a.idx] || g.players[a.idx].out) continue;
      if ((GM.GAME_BY_ID[sess.gameId] || {}).depart) { g.removePlayer(a.idx, 'est parti'); continue; }
      if (g.toBot) g.toBot(a.idx); else g.players[a.idx].type = 'bot'; g.say(`${a.m.name} est parti, un bot prend sa place`); g.botAt = performance.now() + 800; }
  }
  /** Quelqu'un revient (même onglet, ou même appareil) : il retrouve son nom, sa place, son équipe et ses points. */
  function revenir(conn, a, h) {
    sess.absents = sess.absents.filter((x) => x !== a); const m = a.m, id = m.id; m.conn = conn; m.tab = h.tab; m.cid = h.cid; m.name = uniqueName(m.name, id); m.color = uniqueColor(m.color, id); sess.members.push(m); sess.conns.set(conn, id);
    const g = sess.phase === 'game' && sess.game, joue = g && a.no === sess.gameNo && a.idx != null && g.players[a.idx] && !g.players[a.idx].out && !Object.values(sess.seatMap).includes(a.idx), q = sess.seats[a.seat];
    if (q && q.kind === 'open' && (joue || !g) && !m.manualSpec) sess.seats[a.seat] = { kind: 'member', id, team: q.team };
    if (joue) { sess.seatMap[id] = a.idx; if (g.revient) g.revient(a.idx); else { g.players[a.idx].type = 'online'; g.dirty = true; } g.say(`${m.name} est de retour`); }
    else if (!g) autofill(); else g.say(`${m.name} regarde la partie`);
  }
  /** Tout ce qu'il faut à quelqu'un qui arrive ou revient. */
  function accueillir(conn, id) {
    broadcastRoom();
    if (sess.chat.length) sess.net.send(conn, { t: 'chatlog', list: sess.chat });
    if (isMuted(member(id))) sess.net.send(conn, { t: 'muted', on: true });
    if (sess.phase === 'game' && !isMorpion()) sess.net.send(conn, arcadeStart()); else if (sess.phase === 'game' && sess.view) sess.net.send(conn, { t: 'snap', s: sess.view });
  }

  const crypte = window.crypto && crypto.subtle, flux = async (F, x) => new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new F('deflate-raw'))).arrayBuffer());
  let occupe = false, copieAt = 0;
  /** Toutes les cinq secondes : copie pour ma propre page (rechargement) et copie de secours chez les invités. */
  async function sauver() {
    if (!sess || sess.kind !== 'host' || sess.essai || sess.fige || occupe || Date.now() - copieAt < 5000) return; copieAt = Date.now();
    const s = sess, txt = JSON.stringify(paquet()); garderHote(txt);
    const l = s.net ? [...s.conns.keys()].filter((c) => c.open) : [], qui = l.slice(0, 2).map((c) => s.conns.get(c)).join(); if (!l.length || !crypte || (s.copie === txt.length + qui && !s.game)) return;
    occupe = true;
    try {
      const n = Date.now(), k = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), clair = window.CompressionStream ? await flux(CompressionStream, txt) : new TextEncoder().encode(txt);
      const b = new Uint8Array(await crypte.encrypt({ name: 'AES-GCM', iv }, await crypte.importKey('raw', k, 'AES-GCM', false, ['encrypt']), clair));
      if (sess === s) { s.net.send(l[0], { t: 'part', n, b, iv, z: !!window.CompressionStream }); s.net.send(l[1] || l[0], { t: 'part', n, k }); s.copie = txt.length + qui; }
    } catch (e) { /* pas de copie cette fois */ } occupe = false;
  }
  const garderHote = (txt) => { try { sessionStorage.setItem(CLE_HOTE, JSON.stringify({ at: Date.now(), p: txt })); } catch (e) { /* mémoire pleine : tant pis pour le rechargement */ } };
  addEventListener('pagehide', () => { if (sess && sess.kind === 'host' && !sess.essai && !sess.fige) { garderHote(JSON.stringify(paquet())); sess.fige = true; } }, true);
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

  /** « Quitter » : l'hôte choisit d'abord qui prend la suite. */
  function quitter() {
    if (!sess || sess.kind !== 'host' || sess.essai || !sess.conns.size || sess.relais) return backToMenu();
    if (sess.pub) return transmettre([...sess.conns.values()][0]);
    const l = sess.members.filter((m) => m.conn);
    openModal(`<div id="partir"><h3>Tu héberges cette partie</h3><p class="hint">Elle peut continuer sans toi. Choisis qui en devient l’hôte :</p>
      <div class="suite">${l.map((m) => `<button type="button" data-id="${m.id}" style="--c:${m.color}"><i>${esc(m.skin || '🙂')}</i><span>${esc(m.name)}</span></button>`).join('')}</div>
      <button type="button" class="big" id="parClaim">Laisser le premier volontaire (bouton « Claim »)</button>
      <div class="actions"><button type="button" class="ghost" id="parFin">Arrêter la partie pour tout le monde</button><button type="button" class="ghost" id="parNon">Annuler, je reste</button></div></div>`);
    byId('partir').querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => transmettre(b.dataset.id)));
    byId('parNon').onclick = closeModal; byId('parFin').onclick = () => backToMenu(); byId('parClaim').onclick = () => { attendreClaim(); sess.claim = true; broadcastRoom(); };
  }
  function attendreClaim() {
    openModal('<div id="partir"><h3>Qui prend la suite ?</h3><p class="hint">Le bouton « Claim » est affiché chez tout le monde : le premier qui appuie devient l’hôte, et tu quittes la partie à ce moment-là.</p><div class="actions"><button type="button" class="ghost" id="parFin">Partir tout de suite</button><button type="button" class="big" id="parNon">Annuler, je reste</button></div></div>');
    byId('parNon').onclick = closeModal; byId('parFin').onclick = () => backToMenu();
  }
  function transmettre(id) {
    const s = sess, m = member(id); if (!m || !m.conn || s.relais) return; s.fige = true; s.claim = false;
    s.relais = { id, t: setTimeout(() => { if (sess !== s) return; s.fige = false; s.relais = null; closeModal(); for (const c of [...s.conns.keys()]) if (!c.open) hostOnLeave(c); broadcastRoom(); toast(`${m.name} ne répond pas : choisis quelqu’un d’autre`); if (!s.pub) quitter(); }, 6000) };
    openModal(`<h3>Un instant…</h3><p class="hint">${esc(m.name)} reçoit la partie.</p>`); s.net.send(m.conn, { t: 'relais', p: JSON.stringify(paquet()) });
  }
  /** Le nouvel hôte a tout reçu : les autres sont prévenus, puis je libère le code de la salle. */
  function transmis(id) {
    const s = sess; if (!s.relais || s.relais.id !== id || s.relais.ok) return; s.relais.ok = true; clearTimeout(s.relais.t); const n = member(id).name;
    for (const [c, k] of s.conns) if (k !== id) s.net.send(c, { t: 'passe', n }); setTimeout(() => { if (sess === s) backToMenu(s.pub ? '' : `${n} est le nouvel hôte de la partie ${s.code}. Tu peux y revenir avec son code.`); }, 350);
  }

  /* ---------- Côté invité : reconnexion et « Claim » ---------- */
  /** Bandeau par-dessus l'écran en cours. sans argument : le retire. */
  function voile(txt, boutons) {
    const b = byId('relais'), cle = txt ? txt + (boutons || []).map((x) => x[0]) : ''; if (b.dataset.cle === cle) return; b.dataset.cle = cle; b.hidden = !txt; b.innerHTML = '';
    if (!txt) return; const p = document.createElement('p'); p.textContent = txt; b.append(p); for (const [t, f, c] of boutons || []) { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.className = c || ''; x.onclick = f; b.append(x); }
  }
  function voileInvite() {
    const s = sess; if (!s || s.kind !== 'client') return voile(); const P = s.perdu;
    if (!P) return s.room && s.room.claim ? voile('L’hôte s’en va. Le premier qui appuie prend la partie en main.', [['Claim', () => s.net.send({ t: 'claim' }), 'big']]) : voile();
    const sortir = ['Quitter', () => backToMenu(), 'ghost'];
    if (P.hote) return voile(P.moi === 'host' ? 'On rouvre ta partie…' : 'Tu deviens l’hôte, la partie reprend…', [sortir]);
    if (P.passe) return voile(`${P.passe} devient l’hôte, la partie reprend…`, [sortir]);
    voile('Connexion avec l’hôte perdue. On te reconnecte…', Date.now() - P.debut > 7000 && s.room && !s.pub ? [['Claim : devenir l’hôte', () => { P.hote = true; P.n = 0; voileInvite(); if (P.suite && P.essai) P.suite(0); else retenter(s); }, 'big'], sortir] : [sortir]);
  }
  function perdre(s, o) {
    if (sess !== s || s.perdu) return; if (s.net) s.net.close(true); s.net = { send() {}, close() {} }; s.perdu = Object.assign({ debut: Date.now(), n: 0 }, o);
    if (s.pub && !s.perdu.hote && !s.perdu.passe) { const l = s.room.members.filter((m) => !m.isHost), k = Math.max(0, l.findIndex((m) => m.id === s.myId)); setTimeout(() => { if (sess === s && s.perdu) s.perdu.hote = true; }, 2500 + k * 2500); } // partie publique : quelqu'un reprend sans qu'on le lui demande
    voileInvite(); retenter(s);
  }
  /** Un essai à la fois : ouvrir la salle si je dois l'héberger, sinon (ou si le code est déjà pris) la rejoindre. */
  function retenter(s) {
    if (sess !== s || !s.perdu) return; const P = s.perdu, duree = Date.now() - P.debut; clearTimeout(P.t);
    if (duree > (s.pub ? 30000 : 180000)) return s.pub ? tryPublic(GM.GAME_BY_ID[s.gameId], 0) : backToMenu('La connexion avec l’hôte est coupée.');
    voileInvite(); P.n++; const my = (P.essai = {}), suite = (ms) => { if (sess !== s || s.perdu !== P || P.essai !== my) return; P.essai = null; clearTimeout(my.t); if (my.net) my.net.close(true); P.t = setTimeout(() => retenter(s), ms); }; P.suite = suite;
    if (P.hote && (P.n % 2 || P.paq && duree < 12000)) {
      let ouvert = false; const file = []; my.t = setTimeout(() => { if (!ouvert) suite(300); }, 9000);
      my.net = GM.Net.host({
        code: s.code, onTaken() { if (!ouvert) suite(700); else if (sess && sess.net === my.api) perdreHote(); },
        onOpen(api) { if (sess !== s || s.perdu !== P || P.essai !== my) return api.close(); ouvert = true; my.api = api; clearTimeout(my.t); prendre(s, P, api, file).catch((e) => { console.warn(e); if (sess === s) backToMenu('Impossible de reprendre la partie.'); }); },
        onError(e) { if (!ouvert) suite(1500); else console.warn('Réseau :', e.type); },
        onData(c, m) { if (my.pret) { if (sess === my.pret) hostOnData(c, m); } else file.push([c, m]); }, onLeave(c) { if (my.pret && sess === my.pret) hostOnLeave(c); },
      });
      P.fini = (h) => { my.pret = h; for (const [c, m] of file) hostOnData(c, m); };
      return;
    }
    my.t = setTimeout(() => suite(500), 7000);
    my.net = GM.Net.join(s.code, bonjour({ part: s.parts }), {
      onData(m) { if (sess !== s) return; if (s.perdu === P) { if (P.essai !== my) return; clearTimeout(my.t); s.net = my.net; s.perdu = null; s.relancee = true; voile(); } if (s.net === my.net && m) clientOnData(m); },
      onClose() { if (sess !== s) return; if (s.perdu === P) suite(1200); else if (s.net === my.net) coupe(s); }, onError(e) { if (s.perdu === P) suite(e && e.type === 'peer-unavailable' ? 1000 : 2500); },
    });
  }
  /** La salle est à moi : je rassemble la partie (reçue, ou copie chiffrée et clé dispersées), puis je l'ouvre. */
  async function prendre(s, P, api, file) {
    let p = P.paq && JSON.parse(P.paq); const parts = [s.parts];
    if (!p) { const attendus = (s.room ? s.room.members.length : 2) - 2, fin = Date.now() + 6000; for (;;) { const tous = file.filter(([, m]) => m && m.t === 'hello').length >= attendus && Date.now() > fin - 4000; p = await dechiffrer(parts.concat(file.map(([, m]) => m && m.part))); if (p || Date.now() > fin || tous) break; await new Promise((ok) => setTimeout(ok, 250)); if (sess !== s) return api.close(); } }
    if (sess !== s) return api.close();
    const h = installer(p || duSalon(s), P.moi || s.myId, api); P.fini(h); if (!p) toast('La partie en cours n’a pas pu être récupérée : on repart du salon');
  }
  async function dechiffrer(l) {
    if (!crypte) return null; const B = [], K = []; for (const x of l) if (x) { if (x.b) B.push(x.b); for (const k of x.k || []) K.push(k); } B.sort((a, b) => b.n - a.n);
    for (const b of B) for (const k of K) if (k.n === b.n) try { const u = (x) => new Uint8Array(x), d = await crypte.decrypt({ name: 'AES-GCM', iv: u(b.iv) }, await crypte.importKey('raw', u(k.k), 'AES-GCM', false, ['decrypt']), u(b.b)); return JSON.parse(new TextDecoder().decode(b.z ? await flux(DecompressionStream, d) : d)); } catch (e) { console.warn('Copie de secours illisible', e, b, k); }
    return null;
  }
  /** Sans copie : on repart du salon tel que je le voyais. */
  function duSalon(s) {
    const r = s.room, g = GM.GAME_BY_ID[r.gameId], st = Object.assign({}, r.settings); if (g) for (const p of g.params) { if (p.t === 'x') st[p.k] = ''; if (p.t === 'f') st[p.k] = null; if (p.perso && st[p.k] === 'perso') st[p.k] = p.def; }
    return { pub: s.pub, phase: 'lobby', gameId: r.gameId, settings: st, seats: r.seats.map((x) => ({ kind: x.kind, id: x.id, team: x.team, lv: x.lv })), seatMap: {}, members: r.members.filter((m) => m.id === s.myId), nextId: 100, chat: s.chat, opt: r.opt };
  }
  function coupe(s) { if (sess !== s) return; if (s.kicked) return backToMenu(s.kicked); if (s.room) perdre(s, s.paq ? { hote: true, paq: s.paq } : s.passe ? { passe: s.passe } : null); else backToMenu('La connexion avec l’hôte est coupée.'); }
  /** Ma connexion est revenue mais quelqu'un a repris la salle entre-temps : j'y retourne comme invité. */
  function perdreHote() { const s = sess, code = s.code, pub = s.pub, gameId = s.gameId; endSession(); sess = invite(code, { pub, gameId }); perdre(sess, {}); }
  const invite = (code, o) => Object.assign({ kind: 'client', code, gameId: null, room: null, myId: null, myIdx: -1, view: null, net: null, phase: 'connecting', chat: [] }, o);
  /** Page rechargée par l'hôte : sa partie est encore dans l'onglet. */
  function reprendreHote(code) {
    let o; try { o = JSON.parse(sessionStorage.getItem(CLE_HOTE) || 'null'); } catch (e) { /* illisible */ } if (!o || Date.now() - o.at > 600000) return false;
    const p = JSON.parse(o.p); if (code && code !== p.code) return false; if (!p.code || !GM.Net.available()) { if (!p.gameId) return false; installer(p, 'host', null); return true; }
    sess = invite(p.code, { pub: p.pub, gameId: p.gameId }); perdre(sess, { hote: true, moi: 'host', paq: o.p }); return true;
  }

  /* ================= Invité ================= */
  function joinRoom(code) {
    code = String(code || '').trim().toUpperCase();
    if (!code) return setMsg('Entre le code de la partie.');
    if (!/^[A-HJKMNP-Z2-9]{5}$/.test(code)) return setMsg('Ce code n’existe pas : il fait 5 caractères (lettres et chiffres, sans O, I, L, 0 ni 1).');
    // Un essai toutes les 2 secondes depuis cet écran (freine les essais de codes à la chaîne).
    const now = Date.now();
    if (now - (joinRoom.last || 0) < 2000) return setMsg('Patiente un instant avant de réessayer.');
    joinRoom.last = now;
    readName();
    if (!GM.Net.available()) return setMsg('Le module en ligne n’a pas pu se charger. Vérifie ta connexion internet puis recharge la page.');
    endSession();
    setMsg('Connexion à la partie ' + code + '…');
    $('passBox').hidden = true;
    sess = invite(code);
    const mySess = sess;
    let opened = false;
    sess.net = GM.Net.join(code, bonjour(), {
      onOpen() { opened = true; },
      onData(m) { if (sess === mySess && m) clientOnData(m); },
      onClose() { if (sess === mySess && !mySess.perdu) coupe(mySess); },
      onError(e) {
        if (sess !== mySess || mySess.room) return; // une fois la liaison établie, le serveur de mise en relation ne compte plus
        backToMenu(e && e.type === 'peer-unavailable' ? 'Aucune partie ouverte avec le code ' + code + '.' : 'Connexion impossible (' + ((e && e.type) || 'erreur') + ').');
      },
    });
    setTimeout(() => {
      if (sess !== mySess || mySess.room || opened) return;
      const n = mySess.net;
      // Le serveur de mise en relation a répondu mais la liaison avec l'hôte ne s'ouvre pas : réseau filtrant.
      backToMenu(n && n.signaled
        ? 'La partie existe, mais ton réseau bloque la connexion avec l’hôte (fréquent sur eduroam et les réseaux d’école). Essaie en partage de connexion 4G.'
        : 'Pas de réponse : vérifie le code et ta connexion internet.');
    }, 20000);
  }

  function sendPassword() {
    if (!sess || sess.kind !== 'client') return;
    sess.net.send(bonjour({ t: 'hello', password: $('joinPass').value }));
    setMsg('Vérification…');
  }

  /** Ce qui vient de l'hôte n'est pas fiable : les couleurs finissent dans des attributs style, on n'accepte que #rrggbb. */
  function safeColors(o) {
    if (!o || typeof o !== 'object') return o;
    for (const k of ['players', 'members', 'seats']) {
      if (Array.isArray(o[k])) for (const p of o[k]) if (p && typeof p === 'object') p.color = cleanColor(p.color, '#888888');
    }
    return o;
  }

  const cleanPlayers = (l) => l.slice(0, 40).map((p) => ({ name: cleanName(p && p.name, '?'), color: cleanColor(p && p.color, '#888888'), skin: cleanSkin(p && p.skin), team: Math.max(0, Math.min(9, (p && p.team) | 0)), type: p && p.type === 'bot' ? 'bot' : 'online', out: !!(p && p.out), perso: p && serieDe(p.perso) ? p.perso : undefined }));

  function clientOnData(m) {
    if (!m || typeof m !== 'object') return;
    if (m.room) safeColors(m.room);
    if (m.s) safeColors(m.s);
    if (m.t === 'relais' && typeof m.p === 'string') { sess.net.send({ t: 'recu' }); const s = sess; s.paq = m.p; setTimeout(() => coupe(s), 600); return; }
    if (m.t === 'passe') { sess.passe = cleanName(m.n, 'Un joueur'); return; }
    if (m.t === 'part') { const P = sess.parts = sess.parts || { k: [] }; const u = (x) => new Uint8Array(x).slice(); if (m.b) P.b = { n: m.n, b: u(m.b), iv: u(m.iv), z: m.z }; if (m.k) P.k = P.k.concat({ n: m.n, k: u(m.k) }).slice(-3); return; }
    if (m.t === 'busy') { if (sess.next) sess.next(); return; }
    if (m.t === 'full') { backToMenu('Cette partie est pleine.'); return; }
    if (m.t === 'toomany') { backToMenu('Trop d’essais de mot de passe. Réessaie dans une minute.'); return; }
    if (m.t === 'needpass') {
      show('hub');
      $('passBox').hidden = false;
      $('joinPass').focus();
      setMsg(m.wrong ? 'Mot de passe incorrect.' : 'Cette partie est protégée par un mot de passe.');
    } else if (m.t === 'kicked') {
      sess.kicked = m.ban ? 'L’hôte t’a banni de cette partie.' : 'L’hôte t’a exclu de la partie.';
      backToMenu(sess.kicked);
    } else if (m.t === 'room') {
      const first = !sess.room;
      if (!m.room || !Array.isArray(m.room.members) || !Array.isArray(m.room.seats)) return;
      for (const l of [m.room.members, m.room.seats]) for (const p of l) if (p) p.skin = cleanSkin(p.skin);
      if (!sess.pub && sess.room && sess.room.gameId !== m.room.gameId) sess.cdAt = 0;
      m.room.rev = Array.isArray(m.room.rev) ? m.room.rev.map(String) : [];
      const T = m.room.tour; m.room.tour = T && typeof T === 'object' && Array.isArray(T.rows) ? { k: T.k | 0, n: T.n | 0, fait: !!T.fait, fini: !!T.fini, next: String(T.next || '').slice(0, 40), rows: T.rows.slice(0, 24).map((x) => ({ name: cleanName(x && x.name, '?'), color: cleanColor(x && x.color, '#888888'), skin: cleanSkin(x && x.skin), pts: x.pts | 0, gain: x.gain | 0 })) } : null;
      const V = m.room.votes; m.room.votes = V && typeof V === 'object' ? Object.fromEntries(Object.entries(V).filter(([, g]) => GM.GAME_BY_ID[g])) : null;
      sess.room = m.room;
      sess.myId = m.you; sess.passe = null; voileInvite();
      sess.myIdx = m.room.seatMap && m.room.seatMap[m.you] != null ? m.room.seatMap[m.you] : -1;
      sess.gameId = GM.GAME_BY_ID[m.room.gameId] ? m.room.gameId : null;
      hudSig = '';
      if (first) setMsg('');
      if (first && !sess.pub) { history.replaceState(null, '', location.pathname + '?join=' + sess.code); }
      finBoutons();
      if (m.room.phase === 'lobby') {
        sess.view = null;
        if (!sess.gameId) { show('hub'); return; }
        if ($('lobby').hidden) show('lobby');
        renderLobby();
      } else if (isMorpion() && sess.view && $('game').hidden) enterGame();
    } else if (m.t === 'start') {
      sess.view = m.s;
      enterGame();
    } else if (m.t === 'astart') {
      const g = GM.GAME_BY_ID[m.g];
      if (!g || !GM.ENG[m.g] || !Array.isArray(m.pl)) return;
      sess.gameId = m.g; sess.view = null;
      const soft = !byId('arcade').hidden && sess.gameNo === m.n;
      sess.gameNo = m.n;
      enterArcade(GM.gameConfig(g, m.cfg || {}), cleanPlayers(m.pl), soft);
    } else if (m.t === 'acfg') {
      const g = GM.GAME_BY_ID[sess.gameId];
      if (g && m.cfg) GM.Arcade.setCfg(GM.gameConfig(g, m.cfg));
    } else if (m.t === 'as') GM.Arcade.push(m.s);
    else if (m.t === 'pl' && Array.isArray(m.l)) GM.Arcade.players(cleanPlayers(m.l));
    else if (m.t === 'snap') {
      const wasNone = !sess.view;
      noteSnap(m.s);
      sess.view = m.s;
      if (sess.room && sess.room.phase === 'game' && (wasNone || $('game').hidden)) enterGame();
    } else if (m.t === 'prank') doPrank(m.kind, m.from);
    else if (m.t === 'chat' && m.m) addChat(m.m);
    else if (m.t === 'react') showReact(cleanName(m.n, '?'), cleanColor(m.c, '#ffffff'), m.e);
    else if (m.t === 'annonce') { GM.Arcade.toast(String(m.x || '').slice(0, 80)); if (!$('game').hidden) toast(String(m.x || '').slice(0, 80)); }
    else if (m.t === 'muted') { sess.muted = !!m.on; chatInputState(); if (m.on) toast('L’hôte t’a rendu muet dans le chat'); }
    else if (m.t === 'chatlog' && Array.isArray(m.list)) { sess.chat = []; $('chatLog').innerHTML = ''; for (const x of m.list) addChat(x, true); }
  }

  function enterGame() {
    if (morpRj) finMorp(true); morpRec = new GM.Rec();
    hudSig = '';
    shown = null;
    lerp = null;
    lastMsg = sess.view && sess.view.msgs ? Math.max(0, ...sess.view.msgs.map((m) => m.seq || 0)) : 0;
    renderer.lastFx = sess.view && sess.view.fx && sess.view.fx.length ? sess.view.fx[sess.view.fx.length - 1].seq : 0;
    renderer.particles = [];
    preview = null;
    targeting = null;
    $('over').hidden = true;
    closeModal();
    show('game');
    const v = sess.view;
    lastViewer = -1;
    if (v) {
      if (sess.kind === 'host') {
        lastViewer = sess.seatMap.host != null ? sess.seatMap.host : v.players.findIndex((p) => p.type === 'human');
      } else lastViewer = sess.myIdx;
    }
  }

  /* ================= Qui contrôle quoi ================= */
  function myTurn(v) {
    if (!v || !sess) return false;
    const me = myPlayerIdx();
    const puppeting = v.puppet === v.turn && v.puppetBy != null && v.puppetBy === me;
    if (sess.kind === 'client') return sess.myIdx >= 0 && (v.turn === sess.myIdx || puppeting);
    return v.players[v.turn].type === 'human' || puppeting;
  }
  /** Ma place dans la partie (-1 si spectateur ou si l'hôte ne joue pas). */
  function myPlayerIdx() {
    if (!sess) return -1;
    if (sess.kind === 'client') return sess.myIdx;
    return sess.seatMap && sess.seatMap.host != null ? sess.seatMap.host : -1;
  }
  /** Le panneau de triche s'ouvre avec le même code que dans les autres jeux, quel que soit le pseudo. */
  function amAdmin(v) {
    const i = myPlayerIdx();
    return !!(v && v.players[i] && !v.players[i].out && adminOn);
  }
  function controlIdx(v) {
    if (sess.kind === 'client') return myTurn(v) ? v.turn : sess.myIdx;
    if (myTurn(v)) return v.turn;
    return lastViewer;
  }
  function viewerIdx(v) {
    if (sess.kind === 'client') return sess.myIdx;
    if (myTurn(v) && v.puppet !== v.turn) lastViewer = v.turn;
    return lastViewer;
  }
  function isSpectator() { return sess && sess.kind === 'client' && sess.myIdx < 0; }

  function act(a) {
    if (!sess) return;
    if (sess.kind === 'client') { if (sess.myIdx >= 0) sess.net.send({ t: 'act', a }); return; }
    const g = sess.game;
    if (!g) return;
    const me = myPlayerIdx();
    if (a.type === 'cheat') { hostCheat(a, me, null); return; }
    if (g.puppet === g.turn && g.puppetBy === me) { g.handle(a, me); return; }
    if (g.players[g.turn].type !== 'human') return;
    g.handle(a, g.turn);
  }

  /** Action de triche reçue par l'hôte (de lui-même ou d'un invité). */
  function hostCheat(a, from, conn) {
    const g = sess.game;
    if (!g || !g.players[from] || g.players[from].out) return;
    if (a.prank === 'rickroll' || a.prank === 'screamer') {
      const name = g.players[from].name;
      // Un invité admin fait aussi la farce à l'hôte ; sans personne en ligne, l'hôte la voit lui-même.
      if (conn || !sess.net || !sess.conns.size) doPrank(a.prank, conn ? name : '');
      if (sess.net) sess.net.broadcast({ t: 'prank', kind: a.prank, from: name }, conn || undefined);
      return;
    }
    g.handle(a, from);
  }
  function doPrank(kind, from) {
    if (kind === 'rickroll') GM.rickroll(from);
    else if (kind === 'screamer') GM.screamer();
  }

  function openRoomPanel() {
    if (!sess || sess.kind !== 'host') return;
    const g = sess.game;
    const byIdx = {};
    for (const id in sess.seatMap) byIdx[sess.seatMap[id]] = member(id);
    const btns = (attrs, online) => `<button type="button" class="mini warn" data-act="kick" ${attrs}>Exclure</button>` +
      (online ? `<button type="button" class="mini danger" data-act="ban" ${attrs}>Bannir</button>` : '');
    const rows = [];
    if (g) g.players.forEach((p, i) => {
      if (p.out) return;
      const m = byIdx[i];
      const kind = m ? (m.isHost ? 'hôte' : 'en ligne') : p.type === 'bot' ? 'bot' : 'écran de l’hôte';
      const tools = m && m.isHost ? '' : (m ? muteBtn(m) : '') + btns(`data-i="${i}"`, !!m);
      rows.push(`<li style="--c:${p.color}"><span class="sym" style="--c:${p.color}">${SYM[p.sym]}</span><span class="nm${m && m.isHost ? ' host' : ''}">${esc(p.name)}</span><span class="tag">${kind}</span>${tools}</li>`);
    });
    for (const m of sess.members) {
      if (sess.seatMap[m.id] != null) continue;
      const tools = m.isHost ? '' : muteBtn(m) + btns(`data-id="${m.id}"`, true);
      rows.push(`<li style="--c:${m.color}"><span class="dot"></span><span class="nm${m.isHost ? ' host' : ''}">${esc(m.name)}</span><span class="tag">spectateur</span>${tools}</li>`);
    }
    openModal(`<h3>Participants</h3><ul class="specs room-list">${rows.join('')}</ul>
      <p class="hint">Un joueur exclu quitte la partie en cours, qui continue sans lui.</p>
      <div class="actions">${sess.code && !sess.pub ? '<button type="button" class="ghost" id="mQR">QR code</button>' : ''}<button type="button" class="ghost" id="mLobby">Arrêter et revenir au salon</button><button type="button" class="ghost" id="mClose">Fermer</button></div>`);
    $('mClose').onclick = closeModal; if (byId('mQR')) byId('mQR').onclick = () => montrerQR(sess.code);
    $('mLobby').onclick = () => { closeModal(); hostBackToLobby(); };
    $('modalCard').querySelectorAll('.mini').forEach((b) => (b.onclick = () => {
      const ban = b.dataset.act === 'ban';
      if (b.dataset.act === 'mute') toggleMute(b.dataset.mid);
      else if (b.dataset.i != null) kickPlayer(+b.dataset.i, ban); else kick(b.dataset.id, ban);
      openRoomPanel();
    }));
  }

  /* ================= Chat ================= */
  let chatUnread = 0;
  function resetChat() {
    chatUnread = 0;
    $('chatLog').innerHTML = '';
    $('chatBadge').hidden = true; $('chatNotif').innerHTML = ''; $('chatToggle').classList.remove('ping'); titre();
    $('chatPanel').hidden = true;
    $('chat').hidden = true;
    $('chatInput').disabled = false;
    $('chatForm').querySelector('button').disabled = false;
    $('chatInput').placeholder = 'Écris un message…';
  }
  function addChat(m, quiet) {
    if (!sess || !m) return;
    const text = String(m.text || '').slice(0, 200);
    if (!text) return;
    sess.chat.push({ name: m.name, color: m.color, text });
    if (sess.chat.length > 60) sess.chat.shift();
    const log = $('chatLog');
    const p = document.createElement('p');
    p.innerHTML = `<b style="--c:${cleanColor(m.color, '#ffffff')}">${esc(m.name)}</b> ${esc(text)}`;
    log.append(p);
    while (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    if (quiet) return;
    if ($('chatPanel').hidden) {
      chatUnread++;
      $('chatBadge').textContent = chatUnread > 9 ? '9+' : chatUnread;
      $('chatBadge').hidden = false;
      chatNotif(m.name, cleanColor(m.color, '#ffffff'), text);
    }
    titre();
  }
  /** Message reçu chat fermé : carte à côté du bouton, qui tremble jusqu'à l'ouverture, avec un petit son. */
  function chatNotif(name, color, text) {
    const box = $('chatNotif'), d = document.createElement('button'); d.type = 'button'; d.style.setProperty('--c', color); d.innerHTML = `<b>${esc(name)}</b><span>${esc(text.length > 140 ? text.slice(0, 140) + '…' : text)}</span>`;
    d.onclick = () => { if ($('chatPanel').hidden) $('chatToggle').onclick(); }; box.append(d); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => d.classList.add('out'), 7000); setTimeout(() => d.remove(), 7400); const t = $('chatToggle'); t.classList.remove('ping'); void t.offsetWidth; t.classList.add('ping'); GM.sfx('message');
  }
  /** Onglet en arrière-plan : le nombre de messages non lus passe dans le titre. */
  const TITRE = document.title; let horsVue = 0;
  function titre() { if (document.hidden && sess) { horsVue++; document.title = `(${horsVue}) Nouveau message · ${TITRE}`; } else { horsVue = 0; document.title = TITRE; } }

  /* ---------- Réactions rapides ---------- */
  const REACTS = [['👍', 'Bien joué'], ['😂', 'Mort de rire'], ['😮', 'Oh !'], ['😭', 'Snif'], ['😡', 'Grr'], ['🔥', 'En feu'], ['🎉', 'Bravo'], ['💀', 'Je suis mort'], ['🐌', 'Allez !'], ['❤️', 'Merci']];
  function postReact(name, color, e) { if (!Number.isInteger(e) || !REACTS[e]) return; showReact(name, color, e); if (sess.net) sess.net.broadcast({ t: 'react', n: name, c: color, e }); }
  function showReact(name, color, e) {
    if (!REACTS[e]) return; const d = document.createElement('div'), box = byId('reacts'); d.className = 'react'; d.style.setProperty('--c', color); d.style.left = `${8 + Math.random() * 74}%`; d.innerHTML = `<b>${REACTS[e][0]}</b><span>${esc(name)}</span>`;
    box.append(d); while (box.children.length > 14) box.firstChild.remove(); setTimeout(() => d.remove(), 3200); GM.sfx('pop');
  }
  /** Côté hôte : ajoute et diffuse un message. */
  /** Raison pour laquelle la partie coupe la parole à ce membre (nuit du Loup-garou, joueurs éliminés), ou ''. */
  function chutPartie(id) { const g = sess.game && sess.game.g, i = sess.seatMap ? sess.seatMap[id] : null; return g && g.muet && i != null ? g.muet(i) : ''; }
  function postChat(name, color, text) {
    text = String(text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200);
    if (!text) return;
    const m = { name, color, text };
    addChat(m);
    if (sess.net) sess.net.broadcast({ t: 'chat', m });
  }
  function chatInputState() {
    const muted = !!(sess && sess.muted);
    $('chatInput').disabled = muted;
    $('chatForm').querySelector('button').disabled = muted;
    $('chatInput').placeholder = muted ? 'L’hôte t’a rendu muet' : 'Écris un message…';
  }
  function initChat() {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { horsVue = 0; document.title = TITRE; } });
    $('chatReacts').innerHTML = REACTS.map(([x, t], i) => `<button type="button" data-e="${i}" title="${t}" aria-label="Réaction : ${t}">${x}</button>`).join('');
    let dernier = 0; $('chatReacts').onclick = (ev) => { const b = ev.target.closest('button'); if (!b || !sess || sess.muted || Date.now() - dernier < 350) return; dernier = Date.now(); const e = +b.dataset.e; if (sess.kind === 'host') postReact(ME.name, ME.color, e); else if (sess.net) sess.net.send({ t: 'react', e }); };
    $('chatToggle').onclick = () => {
      const open = $('chatPanel').hidden;
      $('chatPanel').hidden = !open;
      if (open) { chatUnread = 0; $('chatNotif').innerHTML = ''; $('chatToggle').classList.remove('ping'); $('chatBadge').hidden = true; $('chatInput').focus(); $('chatLog').scrollTop = $('chatLog').scrollHeight; }
    };
    $('chatForm').onsubmit = (e) => {
      e.preventDefault();
      const text = $('chatInput').value.trim();
      if (!text || !sess) return;
      const non = sess.kind === 'host' ? chutPartie('host') : ''; if (non) { GM.Arcade.toast(non); return; }
      $('chatInput').value = '';
      if (sess.kind === 'host') postChat(ME.name, ME.color, text);
      else sess.net.send({ t: 'chat', text });
    };
  }

  /** Menu d'un joueur (hôte, en cliquant sur sa pastille). */
  function openPlayerMenu(i) {
    const g = sess && sess.game;
    if (!g || sess.kind !== 'host' || !g.players[i] || g.players[i].out) return;
    const p = g.players[i];
    const mid = Object.keys(sess.seatMap).find((k) => sess.seatMap[k] === i);
    if (mid === 'host') return;
    openModal(`<h3><span class="sym" style="--c:${p.color}">${SYM[p.sym]}</span> ${esc(p.name)}</h3>
      <p>L’exclure de la partie ? Ses pions restent sur le plateau et son tour sera sauté.</p>
      <div class="actions">
        <button type="button" class="ghost" id="mCancel">Annuler</button>
        ${mid ? muteBtn(member(mid), 'big-mini') : ''}
        ${mid ? '<button type="button" class="mini danger big-mini" id="mBan">Bannir</button>' : ''}
        <button type="button" class="mini warn big-mini" id="mKick">Exclure</button>
      </div>`);
    $('mCancel').onclick = closeModal;
    $('mKick').onclick = () => { closeModal(); kickPlayer(i, false); };
    if (mid) $('mBan').onclick = () => { closeModal(); kickPlayer(i, true); };
    const mb = $('modalCard').querySelector('[data-act=mute]');
    if (mb) mb.onclick = () => { toggleMute(mid); openPlayerMenu(i); };
  }

  /* ================= Partie : entrées ================= */
  let aimX = null;
  let hoverId = null;
  let targeting = null;
  let preview = null;
  let lastAimSend = 0;
  let drag = null;
  let touchAim = null;

  function canvasPos(e) {
    const r = $('board').getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function initInputs() {
    const cv = $('board');
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      const p = canvasPos(e);
      drag = { x: p.x, y: p.y, btn: e.button, moved: false, panX: renderer.pan.x, panY: renderer.pan.y };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      const v = sess && sess.view;
      if (!v) return;
      const p = canvasPos(e);
      if (drag && (drag.btn === 2 || drag.btn === 1)) {
        const dx = p.x - drag.x, dy = p.y - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
        if (drag.moved && !renderer.forced) { renderer.pan.x = drag.panX + dx; renderer.pan.y = drag.panY + dy; }
        return;
      }
      const w = renderer.toWorld(v, p.x, p.y);
      if (e.pointerType !== 'touch') aimX = snapAim(w.x);
      if (targeting) { const b = renderer.hitToken(v, w.x, w.y); hoverId = b ? b.id : null; }
      if (myTurn(v) && v.phase === 'aim' && !targeting && e.pointerType !== 'touch') {
        const t = performance.now();
        if (t - lastAimSend > 90) { lastAimSend = t; act({ type: 'aim', x: aimX }); }
      }
    });
    cv.addEventListener('pointerup', (e) => {
      const v = sess && sess.view;
      const d = drag;
      drag = null;
      if (!v || !d) return;
      const p = canvasPos(e);
      if (d.btn === 2) { if (!d.moved) runPreview(); return; }
      if (d.btn !== 0) return;
      if (Math.abs(p.x - d.x) + Math.abs(p.y - d.y) > 12) return;
      const w = renderer.toWorld(v, p.x, p.y);
      if (targeting) { pickTarget(v, w); return; }
      if (!myTurn(v) || v.phase !== 'aim') return;
      if (e.pointerType === 'touch') {
        // Au doigt : un premier toucher vise, un second au même endroit lâche.
        if (touchAim == null || Math.abs(touchAim - w.x) > 0.6) { touchAim = w.x; aimX = w.x; act({ type: 'aim', x: aimX }); return; }
        aimX = touchAim;
        touchAim = null;
      } else aimX = snapAim(w.x);
      preview = null;
      act({ type: 'drop', x: aimX });
    });
    cv.addEventListener('pointerleave', () => { if (!targeting) hoverId = null; });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const v = sess && sess.view;
      if (!v) return;
      const p = canvasPos(e);
      renderer.zoomAt(v, Math.exp(-e.deltaY * 0.0015), p.x, p.y);
    }, { passive: false });

    const zoomBtn = (f) => () => { const v = sess && sess.view; if (v) renderer.zoomAt(v, f, renderer.W / 2, renderer.H / 2); };
    $('zoomIn').onclick = zoomBtn(1.25);
    $('zoomOut').onclick = zoomBtn(0.8);
    $('zoomReset').onclick = () => renderer.resetView();
    $('simBtn').onclick = () => { if (aimX == null && sess && sess.view) aimX = sess.view.cols / 2; runPreview(); };
    $('muteBtn').onclick = () => {
      GM.muted = !GM.muted;
      localStorage.setItem('mg-muted', GM.muted ? '1' : '0');
      $('muteBtn').textContent = GM.muted ? '🔇' : '🔊';
    };
    $('muteBtn').textContent = GM.muted ? '🔇' : '🔊';
    const leave = () => quitter();
    $('quitBtn').onclick = leave;
    $('menuBtn2').onclick = leave;
    $('againBtn').onclick = revanche;
    $('overReplay').onclick = () => { if (!morpRec || morpRj) return; morpRj = new GM.Rejeu(morpRec, true, () => finMorp()); $('over').hidden = true; };
    $('toLobbyBtn').onclick = () => (sess && sess.tour ? changeGame() : hostBackToLobby());
    $('roomBtn').onclick = openRoomPanel;
    $('cheatBtn').onclick = () => { if (sess && amAdmin(sess.view)) openCheat(); };
    $('forceBtn').onclick = () => { if (sess && sess.kind === 'host' && sess.game) sess.game.forceEnd(); };
    byId('lobbyBack').onclick = byId('lobbyBackM').onclick = leave;
    byId('lobbyStart').onclick = byId('lobbyStartM').onclick = startGame;
    byId('lobbyChange').onclick = byId('lobbyChangeM').onclick = byId('aChange').onclick = changeGame;
    byId('lobbySolo').onclick = () => { if (!sess) return; if (sess.kind === 'host') wantBots('host'); else sess.net.send({ t: 'solo' }); };
    byId('aAgain').onclick = revanche;
    byId('aLobby').onclick = hostBackToLobby;
    byId('aRoom').onclick = openRoomPanel;
    byId('aAdmin').onclick = adminPanel;
    byId('aQuit').onclick = byId('aQuit2').onclick = leave;
    byId('aMute').onclick = () => { GM.muted = !GM.muted; localStorage.setItem('mg-muted', GM.muted ? '1' : '0'); byId('aMute').textContent = $('muteBtn').textContent = GM.muted ? '🔇' : '🔊'; };
    byId('aMute').textContent = GM.muted ? '🔇' : '🔊';
    byId('qrLink').onclick = byId('qrLinkM').onclick = () => { if (sess && sess.code) montrerQR(sess.code); };
    byId('copyLink').onclick = byId('lobbyMorpionCopyLink').onclick = () => copyText($('linkInput').textContent, $('copyLink'));

    // Clavier : Échap, simulation
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else cancelTargeting(); }
      const inField = /INPUT|SELECT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName);
      if ($('game').hidden) return;
      if (!inField && (e.key === 's' || e.key === 'S')) runPreview();
    });
    window.addEventListener('resize', () => renderer.resize());
  }

  function snapAim(x) {
    return preview && Math.abs(x - preview.aim) < 0.18 ? preview.aim : x;
  }

  function runPreview() {
    const v = sess && sess.view;
    if (!v || !v.preview || !myTurn(v) || v.phase !== 'aim' || aimX == null) {
      if (v && !v.preview && myTurn(v)) toast('Il te faut le pouvoir 👻 Pion fantôme pour simuler.');
      return;
    }
    let w;
    if (sess.game) w = sess.game.world.clone();
    else {
      w = GM.World.fromSnap(v.bodies, v.cols, v.rows, { gravity: v.config.gravity, friction: v.config.friction });
      w.shieldFactor = (o) => (o >= 0 && v.players[o] && v.players[o].shield > 0 ? 0.3 : 1);
    }
    const props = GM.Game.prototype.dropProps.call({ players: v.players, config: v.config }, v.turn, aimX);
    const tok = w.add(props);
    const path = [];
    GM.simulate(w, (ww, k) => { if (k % 3 === 0 && ww.bodies.indexOf(tok) >= 0) path.push([tok.x, tok.y]); });
    preview = { x: tok.x, y: tok.y, r: tok.r, r0: props.r, path, gone: w.bodies.indexOf(tok) < 0, aim: props.x, turn: v.turn, tc: v.turnCount };
    aimX = props.x;
  }

  /* ---------- Ciblage ---------- */
  const BANNER = {
    delete: 'Clique sur le pion à supprimer.',
    helium: 'Clique sur le pion à gonfler à l’hélium.',
    swap: 'Clique sur deux pions de joueurs différents.',
  };
  function startPower(id) {
    const v = sess.view, pw = GM.POWER[id];
    if (!myTurn(v) || v.phase !== 'aim') return;
    if (!pw.target) { act({ type: 'power', id }); return; }
    if (pw.target === 'player') return choosePlayer(id);
    targeting = { id, need: pw.target === 'tokens2' ? 2 : 1, picked: [], owners: [] };
    hoverId = null;
    updateBanner();
  }
  function updateBanner() {
    const b = $('banner');
    if (!targeting) { b.hidden = true; return; }
    b.hidden = false;
    b.innerHTML = `<span>${GM.POWER[targeting.id].icon} ${BANNER[targeting.id]}${targeting.need > 1 ? ` (${targeting.picked.length}/2)` : ''}</span> <button type="button">Annuler</button>`;
    b.querySelector('button').onclick = cancelTargeting;
  }
  function cancelTargeting() { targeting = null; hoverId = null; updateBanner(); }
  function pickTarget(v, w) {
    const b = renderer.hitToken(v, w.x, w.y);
    if (!b) return;
    const me = v.turn;
    if (b.owner !== me && v.players[b.owner].shield > 0) { toast(`${v.players[b.owner].name} est invulnérable`); return; }
    if (targeting.picked.includes(b.id)) return;
    if (targeting.need === 2 && targeting.owners.length && targeting.owners[0] === b.owner) { toast('Choisis un pion d’un autre joueur'); return; }
    targeting.picked.push(b.id);
    targeting.owners.push(b.owner);
    if (targeting.picked.length >= targeting.need) {
      act({ type: 'power', id: targeting.id, target: targeting.need === 1 ? targeting.picked[0] : targeting.picked });
      cancelTargeting();
    } else updateBanner();
  }

  /* ---------- Fenêtres ---------- */
  function openModal(html) {
    $('modalCard').innerHTML = html;
    $('modal').hidden = false;
    $('modal').onclick = (e) => { if (e.target === $('modal')) closeModal(); };
  }
  function closeModal() { $('modal').hidden = true; $('modalCard').innerHTML = ''; if (sess && sess.kind === 'host' && sess.claim && !sess.relais) { sess.claim = false; broadcastRoom(); } }

  function choosePlayer(id) {
    const v = sess.view, pw = GM.POWER[id];
    const opts = v.players.map((p, i) => {
      if (i === v.turn || p.out) return '';
      const prot = p.shield > 0;
      return `<button type="button" class="pick" data-i="${i}" style="--c:${p.color}" ${prot ? 'disabled' : ''}>
        <span class="sym">${SYM[p.sym]}</span>${esc(p.name)}${prot ? ' 🛡️' : ''}</button>`;
    }).join('');
    openModal(`<h3>${pw.icon} ${pw.name}</h3><p>${pw.desc}</p><div class="picks">${opts}</div>
      <div class="actions"><button type="button" class="ghost" id="mCancel">Annuler</button></div>`);
    $('mCancel').onclick = closeModal;
    $('modalCard').querySelectorAll('.pick').forEach((b) => (b.onclick = () => { act({ type: 'power', id, target: +b.dataset.i }); closeModal(); }));
  }

  function openCheat() {
    const v = sess && sess.view;
    if (!v) return;
    const c = v.config;
    const me = myPlayerIdx();
    const mine = me;
    const who = v.players[me] ? v.players[me].name : '';
    openModal(`
      <h3>Panneau de triche</h3>
      <p class="hint">Choisis un pouvoir pour ${esc(who)}. Rouvre le panneau pour en prendre un autre.</p>
      <div class="cheat-give">${GM.POWERS.map((p) => `<button type="button" data-id="${p.id}" title="${esc(p.desc)}">${p.icon}<span>${p.name}</span></button>`).join('')}</div>
      <h4>Jouer à la place de</h4>
      <div class="picks" id="cPuppet">
        <button type="button" class="pick ${v.puppet == null ? 'given' : ''}" data-i="" style="--c:#C7CDEE">Personne</button>
        ${v.players.map((p, i) => (p.out || i === mine ? '' : `<button type="button" class="pick ${v.puppet === i ? 'given' : ''}" data-i="${i}" style="--c:${p.color}"><span class="sym">${SYM[p.sym]}</span>${esc(p.name)}</button>`)).join('')}
      </div>
      <p class="hint">Pendant son tour, c’est toi qui lâches son pion et utilises ses pouvoirs.</p>
      ${sess.kind === 'host' && sess.members.some((m) => !m.isHost) ? `<h4>Muets dans le chat</h4><div class="picks" id="cMute">${sess.members.filter((m) => !m.isHost).map((m) => `<button type="button" class="pick ${isMuted(m) ? 'given' : ''}" data-mid="${m.id}" style="--c:${m.color}">${isMuted(m) ? '🔇' : '💬'} ${esc(m.name)}</button>`).join('')}</div>` : ''}
      <h4>Réglages en direct</h4>
      <div class="cheat-set">
        <label>Largeur <input type="number" id="cCols" min="4" max="60" value="${c.cols}"></label>
        <label>Hauteur <input type="number" id="cRows" min="3" max="40" value="${c.rows}"></label>
        <label>Pions pour gagner <input type="number" id="cWin" min="2" max="20" value="${c.winCount}"></label>
        <label>Règle <select id="cMode"><option value="group" ${c.winMode === 'group' ? 'selected' : ''}>qui se touchent</option><option value="line" ${c.winMode === 'line' ? 'selected' : ''}>alignés</option></select></label>
        <label>Gravité <input type="range" id="cGrav" min="6" max="60" value="${c.gravity}"></label>
        <label>Adhérence <input type="range" id="cFric" min="0" max="100" value="${Math.round(c.friction * 100)}"></label>
        <label>Boîtes : jamais <input type="range" id="cChance" min="0" max="10" value="${Math.round((c.boxChance || 0) * 10)}"> chaque tour</label>
        <label>Boîtes max. <input type="number" id="cMaxB" min="1" max="8" value="${c.maxBoxes}"></label>
        <label>Réserve max. <input type="number" id="cInv" min="1" max="9" value="${c.maxInv}"></label>
        <label class="check"><input type="checkbox" id="cOn" ${c.powersOn ? 'checked' : ''}> Boîtes à pouvoir</label>
      </div>
      <div class="toggles small" id="cPowers">${GM.POWERS.map((p) => `<label class="toggle" title="${esc(p.desc)}"><input type="checkbox" value="${p.id}" ${c.powers.includes(p.id) ? 'checked' : ''}><span>${p.icon} ${p.name}</span></label>`).join('')}</div>
      <div class="actions cheat-actions">
        <button type="button" id="cEnd">Forcer la fin de la partie</button>
        <button type="button" id="cForce">Forcer la fin du tour</button>
        <button type="button" id="cBox">Faire apparaître une boîte</button>
        <button type="button" id="cRick" class="prank">Rickrolled</button>
        <button type="button" id="cScream" class="prank">Screamer</button>
        <button type="button" class="ghost" id="cClose">Fermer</button>
      </div>`);
    const card = $('modalCard');
    card.querySelectorAll('.cheat-give button').forEach((b) => (b.onclick = () => {
      act({ type: 'cheat', give: b.dataset.id });
      card.querySelectorAll('.cheat-give button').forEach((x) => (x.disabled = true));
      b.classList.add('given');
      toast(`${GM.POWER[b.dataset.id].icon} ${GM.POWER[b.dataset.id].name} ajouté`);
    }));
    const set = (o) => act({ type: 'cheat', set: o });
    $('cCols').onchange = (e) => set({ cols: +e.target.value });
    $('cRows').onchange = (e) => set({ rows: +e.target.value });
    $('cEnd').onclick = () => { closeModal(); act({ type: 'cheat', end: true }); };
    $('cWin').onchange = (e) => set({ winCount: +e.target.value });
    $('cMode').onchange = (e) => set({ winMode: e.target.value });
    $('cGrav').oninput = (e) => set({ gravity: +e.target.value });
    $('cFric').oninput = (e) => set({ friction: +e.target.value / 100 });
    $('cChance').onchange = (e) => set({ boxChance: +e.target.value / 10 });
    card.querySelectorAll('#cPuppet .pick').forEach((b) => (b.onclick = () => {
      const i = b.dataset.i === '' ? null : +b.dataset.i;
      act({ type: 'cheat', puppet: i });
      card.querySelectorAll('#cPuppet .pick').forEach((x) => x.classList.toggle('given', x === b));
      toast(i == null ? 'Tu ne joues plus à la place de personne' : `Tu joues à la place de ${v.players[i].name}`);
    }));
    $('cMaxB').onchange = (e) => set({ maxBoxes: +e.target.value });
    $('cInv').onchange = (e) => set({ maxInv: +e.target.value });
    $('cOn').onchange = (e) => set({ powersOn: e.target.checked });
    $('cPowers').onchange = () => set({ powers: [...$('cPowers').querySelectorAll('input:checked')].map((i) => i.value) });
    $('cBox').onclick = () => act({ type: 'cheat', box: true });
    $('cRick').onclick = () => { closeModal(); act({ type: 'cheat', prank: 'rickroll' }); toast('Rickroll envoyé aux autres'); };
    $('cScream').onclick = () => { closeModal(); act({ type: 'cheat', prank: 'screamer' }); toast('Screamer envoyé aux autres'); };
    $('cForce').onclick = () => act({ type: 'cheat', force: true });
    if (sess.kind === 'host') card.querySelectorAll('#cMute .pick').forEach((b) => (b.onclick = () => {
      toggleMute(b.dataset.mid);
      const m = member(b.dataset.mid);
      b.classList.toggle('given', isMuted(m));
      b.innerHTML = `${isMuted(m) ? '🔇' : '💬'} ${esc(m.name)}`;
    }));
    $('cClose').onclick = closeModal;
  }

  /* ---------- Toasts ---------- */
  function toast(text) {
    if (!byId('arcade').hidden) return GM.Arcade.toast(text);
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    const box = byId(byId('game').hidden ? 'toastsSalon' : 'toasts'); // l'autre est caché avec l'écran du morpion
    box.append(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
    while (box.children.length > 4) box.firstChild.remove();
  }

  /* ================= HUD ================= */
  function hud(v) {
    for (const m of v.msgs) if (m.seq > lastMsg) { lastMsg = m.seq; toast(m.text); }
    const mine = myTurn(v);
    const ci = controlIdx(v);
    const viewer = viewerIdx(v);
    const sig = JSON.stringify([v.turn, v.phase, v.dropsLeft, v.players, v.effects, v.preview, v.winner, v.draw, ci, viewer, v.puppet, v.puppetBy,
      v.config.winCount, v.config.winMode, v.config.powers, v.config.powersOn, sess.kind, sess.myIdx]);
    if (preview && (preview.turn !== v.turn || preview.tc !== v.turnCount || v.phase !== 'aim')) preview = null;
    if (targeting && (!mine || v.phase !== 'aim')) cancelTargeting();
    if (sig === hudSig) return;
    hudSig = sig;

    // Joueurs
    $('chips').innerHTML = v.players.map((p, i) => {
      const st = [];
      if (p.type === 'bot') st.push('🤖');
      if (p.shield > 0) st.push('🛡️');
      if (p.skip) st.push('⏭️');
      for (const k of ['grow', 'shrink', 'bounce', 'sticky', 'bomb']) if (p.pending[k]) st.push(GM.POWER[k].icon);
      const inv = p.inv.map((id) => `<span title="${esc(GM.POWER[id].name)}">${GM.POWER[id].icon}</span>`).join('');
      const you = (sess.kind === 'client' ? i === sess.myIdx : sess.seatMap.host === i) ? ' <em>(toi)</em>' : '';
      const hostIdx = sess.kind === 'host' ? sess.seatMap.host : sess.room && sess.room.seatMap ? sess.room.seatMap.host : null;
      const isH = hostIdx === i;
      const manage = sess.kind === 'host' && !isH && !p.out && v.phase !== 'over';
      if (p.out) st.unshift('exclu');
      return `<div class="chip ${i === v.turn ? 'now' : ''} ${p.out ? 'out' : ''} ${manage ? 'manage' : ''}" style="--c:${p.color}" data-i="${i}" ${manage ? 'role="button" tabindex="0" title="Exclure ce joueur"' : ''}>
        <span class="sym">${SYM[p.sym != null ? p.sym : i]}</span><span class="nm"><span class="${isH ? 'host' : ''}">${esc(p.name)}</span>${you}</span>
        <span class="st">${st.join('')}</span><span class="inv">${inv}</span></div>`;
    }).join('');
    $('chips').querySelectorAll('.chip.manage').forEach((el) => {
      el.onclick = () => openPlayerMenu(+el.dataset.i);
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPlayerMenu(+el.dataset.i); } };
    });
    const room = currentRoom();
    const nSpec = room && room.phase === 'game' ? room.members.filter((m) => room.seatMap[m.id] == null).length : 0;
    $('goal').textContent = `${v.config.winCount} pions ${v.config.winMode === 'line' ? 'alignés' : 'qui se touchent'} pour gagner` + (nSpec ? ` · ${nSpec} spectateur${nSpec > 1 ? 's' : ''}` : '');
    $('roomBtn').hidden = sess.kind !== 'host';
    $('forceBtn').hidden = sess.kind !== 'host' || v.phase === 'over';
    $('cheatBtn').hidden = !amAdmin(v) || v.phase === 'over';
    $('forceBtn').title = v.phase === 'resolve' ? 'Figer les pions et passer au joueur suivant' : 'Passer le tour de ce joueur';

    // Texte du tour
    const cur = v.players[v.turn];
    let txt = '';
    if (v.phase === 'over') txt = v.draw ? 'Match nul' : `${esc(v.players[v.winner].name)} a gagné`;
    else if (v.phase === 'resolve') txt = '<span class="spin" aria-hidden="true"></span>Les pions bougent…';
    else if (mine && v.puppet === v.turn && v.turn !== myPlayerIdx()) txt = `<b style="--c:${cur.color}">Tu joues à la place de ${esc(cur.name)}</b>` + (v.dropsLeft > 1 ? ` · encore ${v.dropsLeft} pions` : '') + '<small>Clique dans la cuve pour lâcher son pion</small>';
    else if (mine) txt = `<b style="--c:${cur.color}">À toi, ${esc(cur.name)}</b>` + (v.dropsLeft > 1 ? ` · encore ${v.dropsLeft} pions` : '') + '<small>Clique dans la cuve pour lâcher ton pion</small>';
    else if (cur.type === 'bot') txt = `${esc(cur.name)} réfléchit…`;
    else txt = `Au tour de <b style="--c:${cur.color}">${esc(cur.name)}</b>`;
    if (isSpectator()) txt += '<small>Tu regardes la partie en spectateur</small>';
    const eff = renderer.activeEffects(v, viewer);
    if (eff.length) {
      const names = renderer.activeEffectList(v, viewer).map((e) => e.kind === 'colorblind'
        ? `🎨 ${esc(v.players[e.caster].name)} t’a rendu daltonien pour ce tour`
        : `${GM.POWER[e.kind].icon} ${GM.POWER[e.kind].name} de ${esc(v.players[e.caster].name)}`);
      txt += `<small class="eff">${names.join(', ')}</small>`;
    }
    $('turnText').innerHTML = txt;

    // Inventaire
    const me = v.players[ci];
    const usable = mine && v.phase === 'aim' && ci === v.turn;
    if (!me) $('inventory').innerHTML = '';
    else if (!me.inv.length) $('inventory').innerHTML = v.config.powersOn ? '<span class="empty">Fais tomber un pion sur une boîte <b>?</b> pour gagner un pouvoir</span>' : '';
    else {
      $('inventory').innerHTML = me.inv.map((id, k) => `<button type="button" class="inv-btn" data-id="${id}" data-k="${k}" ${usable ? '' : 'disabled'} title="${esc(GM.POWER[id].desc)}">
        <span>${GM.POWER[id].icon}</span>${GM.POWER[id].name}</button>`).join('');
      $('inventory').querySelectorAll('.inv-btn').forEach((b) => (b.onclick = () => startPower(b.dataset.id)));
    }
    $('simBtn').hidden = !(v.preview && mine && v.phase === 'aim');

    // Liste des pouvoirs à droite
    const list = v.config.powersOn ? v.config.powers : [];
    $('powerbar').innerHTML = list.map((id) => {
      const p = GM.POWER[id];
      return `<div class="pw" tabindex="0"><span>${p.icon}</span><div class="tip" role="tooltip"><b>${p.name}</b>${p.desc}</div></div>`;
    }).join('');
    $('powerbar').hidden = !list.length;

    // Fin de partie
    if (v.phase === 'over') {
      $('over').hidden = false;
      $('overTitle').innerHTML = v.draw ? 'Match nul' : `<span class="sym" style="--c:${v.players[v.winner].color}">${SYM[v.players[v.winner].sym]}</span> ${esc(v.players[v.winner].name)} gagne`;
      if (morpRec) morpRec.note(v, v.turnCount, true); $('overReplay').hidden = !morpRec || !morpRec.bon; finBoutons(); noterFin();
    } else $('over').hidden = true;
  }

  /* ================= Boucle ================= */
  let last = performance.now();
  let lastSend = 0;
  let lastLogic = performance.now();
  /** Fait avancer un jeu du catalogue et envoie à chaque invité ce que lui seul a le droit de voir. */
  function arcadeTick(g, dt, ts) {
    g.update(dt);
    if (!sess.net) return;
    if (sess.plv !== g.plv) { sess.plv = g.plv; const l = g.publicPlayers(); GM.Arcade.players(l); sess.net.broadcast({ t: 'pl', l }); }
    if (ts - lastSend < 1000 / (g.def.hz || 25)) return;
    lastSend = ts;
    let common = null;
    for (const [conn, id] of sess.conns) {
      const dc = conn.dataChannel;
      if (dc && dc.bufferedAmount > 150000) continue; // réseau saturé : on saute une image plutôt que d'accumuler du retard
      const i = sess.seatMap[id] == null ? -1 : sess.seatMap[id];
      sess.net.send(conn, { t: 'as', s: g.def.perPlayer ? g.snapshot(i) : (common = common || g.snapshot(-1)) });
    }
  }

  function logic(ts) {
    const dt = Math.min(0.1, Math.max(0, (ts - lastLogic) / 1000));
    lastLogic = ts;
    if (sess && sess.game && !sess.fige) {
      const g = sess.game;
      if (g instanceof GM.ArcadeHost) { arcadeTick(g, dt, ts); return; }
      g.update(dt);
      if (g.dirty) {
        sess.view = g.snapshot();
        if (sess.kind === 'host') {
          if (ts - lastSend > 30) { sess.net && sess.net.broadcast({ t: 'snap', s: sess.view }); g.dirty = false; lastSend = ts; }
        } else g.dirty = false;
      }
    }
  }
  /*
   * Lissage chez les invités : l'hôte envoie l'état ~30 fois par seconde. Entre deux envois,
   * on fait glisser chaque pion de la position affichée vers la nouvelle, au lieu de le téléporter.
   */
  let shown = null; // positions affichées à l'image précédente : id -> [x, y]
  let lerp = null;
  let lastSnapAt = 0;
  function noteSnap() {
    const t = performance.now();
    const gap = lastSnapAt ? Math.max(16, Math.min(120, t - lastSnapAt)) : 33;
    lastSnapAt = t;
    lerp = shown ? { from: shown, at: t, gap } : null;
  }
  function displayView(v) {
    if (sess.kind !== 'client') return v;
    const k = lerp ? Math.min(1, (performance.now() - lerp.at) / lerp.gap) : 1;
    let bodies = v.bodies;
    if (k < 1) {
      bodies = v.bodies.map((a) => {
        const f = lerp.from.get(a[0]);
        if (!f || Math.abs(f[0] - a[1]) + Math.abs(f[1] - a[2]) > 3) return a;
        const c = a.slice();
        c[1] = f[0] + (a[1] - f[0]) * k;
        c[2] = f[1] + (a[2] - f[1]) * k;
        return c;
      });
    }
    shown = new Map(bodies.map((a) => [a[0], [a[1], a[2]]]));
    return bodies === v.bodies ? v : Object.assign({}, v, { bodies });
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    logic(performance.now());
    if (sess && sess.view && !$('game').hidden) {
      if (morpRj) { const [A, L, k] = morpRj.avance(dt), m = new Map(L.bodies.map((b) => [b[0], b])); renderer.lastFx = 1e9; renderer.draw(Object.assign({}, A, { bodies: A.bodies.map((b) => { const o = m.get(b[0]); if (!o || Math.abs(o[1] - b[1]) + Math.abs(o[2] - b[2]) > 3) return b; const c = b.slice(); c[1] += (o[1] - b[1]) * k; c[2] += (o[2] - b[2]) * k; return c; }) }), { viewer: -1, aimX: null, canAim: false, targeting: false, selected: null, hoverId: null, preview: null }, dt); requestAnimationFrame(loop); return; }
      const v = sess.view;
      hud(v); if (v.phase !== 'over' && morpRec) morpRec.note(v, v.turnCount);
      renderer.draw(displayView(v), {
        viewer: viewerIdx(v), aimX, canAim: myTurn(v), targeting: !!targeting,
        selected: targeting ? targeting.picked : null, hoverId, preview,
      }, dt);
    }
    if (!byId('arcade').hidden) try { GM.Arcade.frame(dt); } catch (e) { if (!loop.err) { loop.err = true; console.error('Affichage du jeu :', e); } }
    requestAnimationFrame(loop);
  }

  // Onglet en arrière-plan : le navigateur suspend l'animation, on garde la partie vivante avec un minuteur en Worker.
  function startBackgroundClock() {
    // Fichier séparé (et non un blob:) pour rester compatible avec la CSP « worker-src 'self' ».
    const fallback = () => setInterval(() => { if (document.hidden) logic(performance.now()); }, 33);
    try {
      const wk = new Worker('js/tick.js');
      wk.onmessage = () => { if (document.hidden) logic(performance.now()); };
      wk.onerror = () => { wk.terminate(); fallback(); };
    } catch (e) {
      fallback();
    }
  }

  // Points d'entrée utilisés par le hub (hub.js)
  GM.App = { show, toast, essayer, pick, pickRandom, openModal, closeModal, code: (k) => codeKey('UDLR'.includes(k) ? k : null), finRejeu, finPartie: () => { finBoutons(); noterFin(); }, copier: copyText, jouerAvec };

  window.addEventListener('DOMContentLoaded', () => {
    startBackgroundClock();
    renderer = new GM.Renderer($('board'));
    initLanding();
    initInputs();
    initChat();
    initAdmin();
    GM.Arcade.init();
    GM.Records.charger();
    GM.Dir.start();
    setInterval(() => { publicTick(); showCd(); }, 250);
    requestAnimationFrame(loop);
  });
})();
