/* Interface : accueil, salon (hôte / invités / spectateurs), partie, ciblage des pouvoirs, easter egg. */
(function () {
  'use strict';
  const GM = window.GM;
  const byId = (id) => document.getElementById(id);
  // Le morpion garde son salon spécialisé (#lobbyMorpion) dont les champs portent d'autres identifiants :
  // pendant une session morpion, $('count') désigne donc #countM, $('lobbyTitle') #lobbyMorpionTitle, etc.
  const MORPION_IDS = { lobby: 'lobbyMorpion', lobbyTitle: 'lobbyMorpionTitle', lobbySub: 'lobbyMorpionSub', lobbyLink: 'lobbyMorpionLink', linkInput: 'lobbyMorpionLinkInput', copyLink: 'lobbyMorpionCopyLink' };
  const MORPION_ID = 'gravity-tictactoe';
  const gameIdOf = () => (sess && (sess.gameId || (sess.room && sess.room.gameId))) || MORPION_ID;
  const isMorpion = () => gameIdOf() === MORPION_ID;
  const lobbyId = () => (isMorpion() ? 'lobbyMorpion' : 'lobby');
  const $ = (id) => (isMorpion() && (byId(MORPION_IDS[id] || id + 'M'))) || byId(id);
  const SYM = ['✕', '◯', '▲', '■', '◆', '★', '✚', '♥'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Pseudo : sans caractères de contrôle, invisibles (largeur nulle) ni de direction (pour qu'on ne puisse pas imiter un autre joueur).
  const cleanName = (s, d) => (String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) || d);
  const MAX_MEMBERS = 24;      // participants max. dans une partie (joueurs + spectateurs)
  const MAX_PASS_TRIES = 5;    // essais de mot de passe par connexion
  const cleanColor = (c, d) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : d);

  /* ================= Profil local ================= */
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

  function show(id) {
    if (id === 'lobby') id = lobbyId();
    for (const s of ['hub', 'lobby', 'lobbyMorpion', 'game']) byId(s).hidden = s !== id;
    document.body.classList.toggle('ingame', id === 'game');
    $('chat').hidden = id === 'hub' || !sess;
    if (id === 'game') { renderer.resize(); renderer.resetView(); } else if (renderer) renderer.clearBoardFx();
  }
  function setMsg(t) { $('setupMsg').textContent = t || ''; }

  function endSession() {
    if (sess && sess.net) sess.net.close();
    sess = null;
    $('over').hidden = true;
    closeModal();
    resetChat();
  }
  function backToMenu(msg) {
    endSession();
    show('hub');
    $('passBox').hidden = true;
    history.replaceState(null, '', location.pathname);
    setMsg(typeof msg === 'string' ? msg : '');
  }

  /* ================= Accueil ================= */
  function initLanding() {
    GM.Hub.initHub();
    show('hub');
    $('joinForm').onsubmit = (e) => { e.preventDefault(); joinRoom($('joinCode').value); };
    $('passBtn').onclick = sendPassword;
    $('joinPass').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); sendPassword(); } };
    const q = new URLSearchParams(location.search).get('join');
    if (q) { $('joinCode').value = q.toUpperCase(); joinRoom(q); }
  }

  /* ================= Hôte ================= */
  // Création de partie pour le morpion (garde l'ancien salon spécialisé)
  function createRoom() {
    ME.name = cleanName($('meName').value, ME.name);
    saveMe();
    endSession();
    setMsg('');
    const settings = loadSettings();
    sess = {
      kind: 'host', phase: 'lobby', net: null, offline: false, code: null, password: '',
      settings,
      members: [{ id: 'host', name: ME.name, color: ME.color, isHost: true, manualSpec: false }],
      seats: [],
      conns: new Map(), // conn -> memberId
      pending: new Set(),
      bans: new Set(),
      nextId: 1,
      seatMap: {},
      game: null, view: null, chat: [],
      mutedKeys: new Set(),
      gameId: 'gravity-tictactoe',
      gameMode: 'ffa',
    };
    resizeSeats(settings.count);
    autofill();
    initSettingsForm();
    show('lobby');
    renderLobby();
    if (!GM.Net.available()) { sess.offline = true; renderLobby(); return; }
    const mySess = sess;
    GM.Net.host({
      onOpen(api) {
        if (sess !== mySess) return api.close();
        sess.net = api;
        sess.code = api.code;
        renderLobby();
      },
      onError(e) {
        if (sess !== mySess) return;
        if (!sess.net) { sess.offline = true; renderLobby(); }
        else toast('Souci de connexion (' + (e.type || 'erreur') + ')');
      },
      onData(conn, m) { if (sess === mySess) hostOnData(conn, m); },
      onLeave(conn) { if (sess === mySess) hostOnLeave(conn); },
    });
  }

  // Création de partie générique (pour tous les autres jeux)
  function createGenericRoom(game, mode, settings) {
    ME.name = cleanName($('meName').value, ME.name);
    saveMe();
    endSession();
    setMsg('');
    const st = JSON.parse(JSON.stringify(settings));
    sess = {
      kind: 'host', phase: 'lobby', net: null, offline: false, code: null, password: '',
      settings: st,
      members: [{ id: 'host', name: ME.name, color: ME.color, isHost: true, manualSpec: false }],
      seats: [],
      conns: new Map(),
      pending: new Set(),
      bans: new Set(),
      nextId: 1,
      seatMap: {},
      game: null, view: null, chat: [],
      mutedKeys: new Set(),
      gameId: game.id,
      gameMode: mode,
    };
    // Nombre de places par défaut selon le jeu
    const defaultCount = Math.min(game.reco, game.max);
    resizeSeats(defaultCount);
    autofill();
    initGenericSettingsForm(game, mode, st);
    show('lobby');
    renderLobby();
    if (!GM.Net.available()) { sess.offline = true; renderLobby(); return; }
    const mySess = sess;
    GM.Net.host({
      onOpen(api) {
        if (sess !== mySess) return api.close();
        sess.net = api;
        sess.code = api.code;
        renderLobby();
      },
      onError(e) {
        if (sess !== mySess) return;
        if (!sess.net) { sess.offline = true; renderLobby(); }
        else toast('Souci de connexion (' + (e.type || 'erreur') + ')');
      },
      onData(conn, m) { if (sess === mySess) hostOnData(conn, m); },
      onLeave(conn) { if (sess === mySess) hostOnLeave(conn); },
    });
  }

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
    const n = count === 1 ? 2 : count;
    while (sess.seats.length < n) sess.seats.push({ kind: 'open' });
    while (sess.seats.length > n) sess.seats.pop();
    if (count === 1) {
      const s = sess.seats[1];
      if (s.kind !== 'bot') sess.seats[1] = { kind: 'bot' };
    }
  }

  function autofill() {
    for (let i = 0; i < sess.seats.length; i++) {
      if (sess.seats[i].kind !== 'open') continue;
      const m = spectators().find((x) => !x.manualSpec);
      if (!m) return;
      sess.seats[i] = { kind: 'member', id: m.id };
    }
  }

  function seatPlayer(s, i) {
    if (s.kind === 'member') { const m = member(s.id); return { name: m.name, color: m.color }; }
    if (s.kind === 'local') return { name: s.name || `Joueur ${i + 1}`, color: s.color || GM.COLORS[i % 8] };
    return { name: s.name || `Bot ${i + 1}`, color: s.color || GM.COLORS[i % 8] };
  }

  function roomPublic() {
    return {
      code: sess.code, hasPassword: !!sess.password, phase: sess.phase, settings: sess.settings, offline: sess.offline,
      members: sess.members.map((m) => ({ id: m.id, name: m.name, color: m.color, isHost: !!m.isHost, muted: isMuted(m) })),
      seats: sess.seats.map((s, i) => Object.assign({ kind: s.kind, id: s.id }, seatPlayer(s, i))),
      seatMap: sess.seatMap, gameId: sess.gameId, gameMode: sess.gameMode,
    };
  }

  function broadcastRoom() {
    if (sess.net) {
      const room = roomPublic();
      for (const [conn, id] of sess.conns) sess.net.send(conn, { t: 'room', room, you: id });
    }
    if (sess.phase === 'lobby') renderLobby();
    hudSig = '';
  }

  function hostOnData(conn, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      if (sess.conns.has(conn)) return;
      const cid = String(m.cid || '').slice(0, 64);
      if (cid && sess.bans.has(cid)) { sess.net.send(conn, { t: 'kicked', ban: true }); setTimeout(() => conn.close(), 300); return; }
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
      sess.members.push({ id, cid, conn, name: nm, color: uniqueColor(cleanColor(m.color, GM.COLORS[sess.members.length % 8]), null), manualSpec: false });
      sess.conns.set(conn, id);
      if (sess.phase === 'lobby') autofill();
      broadcastRoom();
      if (sess.chat.length) sess.net.send(conn, { t: 'chatlog', list: sess.chat });
      if (isMuted(member(id))) sess.net.send(conn, { t: 'muted', on: true });
      if (sess.phase === 'game' && sess.view) sess.net.send(conn, { t: 'snap', s: sess.view });
      if (sess.phase === 'game') sess.game.say(`${member(id).name} regarde la partie`);
      return;
    }
    const id = sess.conns.get(conn);
    if (!id) return;
    if (m.t === 'profile' && sess.phase === 'lobby') {
      const mm = member(id);
      mm.name = uniqueName(cleanName(m.name, mm.name), id);
      mm.color = uniqueColor(cleanColor(m.color, mm.color), id);
      broadcastRoom();
    } else if (m.t === 'act' && sess.game && m.a) {
      const idx = sess.seatMap[id];
      if (idx == null) return;
      if (m.a.type === 'cheat') hostCheat(m.a, idx, conn);
      else sess.game.handle(m.a, idx);
    } else if (m.t === 'chat') {
      const mm = member(id);
      if (isMuted(mm)) { sess.net.send(conn, { t: 'muted', on: true }); return; }
      postChat(mm.name, mm.color, m.text, false);
    }
  }

  function hostOnLeave(conn) {
    sess.pending.delete(conn);
    const id = sess.conns.get(conn);
    sess.conns.delete(conn);
    if (!id) return;
    removeMember(id, 'est parti');
  }

  /** drop : le joueur quitte aussi la partie en cours (exclusion). Sinon (déconnexion) un bot reprend sa place. */
  function removeMember(id, why, drop) {
    const m = member(id);
    if (!m) return;
    sess.members = sess.members.filter((x) => x.id !== id);
    const si = seatOfMember(id);
    if (si >= 0) sess.seats[si] = { kind: 'open' };
    if (sess.phase === 'lobby') autofill();
    if (sess.game && sess.seatMap[id] != null) {
      const idx = sess.seatMap[id];
      delete sess.seatMap[id];
      if (drop) sess.game.removePlayer(idx, why);
      else {
        const p = sess.game.players[idx];
        p.type = 'bot';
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
      if (from >= 0) sess.seats[from] = { kind: 'open' };
      m.manualSpec = true;
    } else {
      const to = target;
      if (to === from || !sess.seats[to]) return;
      const occupant = sess.seats[to];
      sess.seats[to] = { kind: 'member', id };
      m.manualSpec = false;
      if (from >= 0) sess.seats[from] = occupant.kind === 'member' ? occupant : { kind: 'open' };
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
      return { name: s.kind === 'open' ? `Bot ${si + 1}` : p.name, color: p.color, sym: si, type: 'bot' };
    });
    const cfg = {
      cols: num(st.cols, 4, 60, 8), rows: num(st.rows, 3, 40, 6), winCount: num(st.winCount, 2, 20, 5), winMode: st.winMode,
      powersOn: st.powersOn, powers: st.powers.slice(), boxChance: Math.max(0, Math.min(1, +st.boxChance || 0)), maxBoxes: num(st.maxBoxes, 1, 8, 2),
      maxInv: num(st.maxInv, 1, 9, 3), gravity: st.gravity, friction: st.friction, botLevel: st.botLevel, players,
    };
    sess.phase = 'game';
    sess.game = new GM.Game(cfg);
    sess.view = sess.game.snapshot();
    broadcastRoom();
    if (sess.net) sess.net.broadcast({ t: 'start', s: sess.view });
    enterGame();
  }

  /** Lance un jeu générique (Tetris, Pac-Man, …) défini dans GM.GAMES. */
  function startGenericGame() {
    if (!sess || sess.kind !== 'host') return;
    const st = sess.settings;
    const g = GM.GAME_BY_ID[sess.gameId];
    if (!g) { $('lobbyMsg').textContent = 'Jeu inconnu : ' + sess.gameId; return; }
    const num = (v, lo, hi, d) => { v = parseInt(v, 10); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
    sess.seatMap = {};
    const order = sess.seats.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const players = order.map((si, k) => {
      const s = sess.seats[si], p = seatPlayer(s, si);
      if (s.kind === 'member') {
        sess.seatMap[s.id] = k;
        return { name: p.name, color: p.color, sym: si, type: s.id === 'host' ? 'human' : 'online' };
      }
      if (s.kind === 'local') return { name: p.name, color: p.color, sym: si, type: 'human' };
      return { name: s.kind === 'open' ? `Bot ${si + 1}` : p.name, color: p.color, sym: si, type: 'bot' };
    });

    sess.phase = 'game';
    if (sess.gameId === 'tetris-multi') {
      const cfg = {
        players,
        fallSpeed: st.fallSpeed || 1,
        cols: num(st.cols, 8, 14, 10),
        rows: num(st.rows, 14, 26, 20),
        antiTower: st.antiTower !== false,
        bonusOn: st.bonusOn !== false,
        bonusRate: Math.max(0, Math.min(1, +st.bonusRate || 0.3)),
        maxPieces: num(st.maxPieces, 10, 60, 25),
      };
      sess.game = new GM.Tetris(cfg);
    } else if (sess.gameId === 'pacman-battle') {
      const cfg = {
        players,
        pacSpeed: st.pacSpeed || 1.1,
        ghostSpeed: st.ghostSpeed || 0.95,
        powerDur: st.powerDur || 6,
        mapSize: st.mapSize || 'moyenne',
        duration: st.duration || 150,
      };
      sess.game = new GM.Pacman(cfg);
    } else {
      $('lobbyMsg').textContent = `Le moteur pour ${g.nom} est en cours de développement (seuls Tetris et Pac-Man sont jouables pour l’instant).`;
      sess.phase = 'lobby';
      return;
    }

    if (sess.game) {
      sess.view = sess.game.snapshot();
      broadcastRoom();
      if (sess.net) sess.net.broadcast({ t: 'start', s: sess.view, gameId: sess.gameId });
      enterGame();
    } else {
      $('lobbyMsg').textContent = `Le moteur pour ${g.nom} est en cours de développement (seuls Tetris et Pac-Man sont jouables pour l’instant).`;
      sess.phase = 'lobby';
    }
  }

  function hostBackToLobby() {
    if (!sess || sess.kind !== 'host') return;
    sess.phase = 'lobby';
    sess.game = null;
    sess.view = null;
    sess.seatMap = {};
    autofill();
    broadcastRoom();
    show('lobby');
    renderLobby();
  }

  /* ---------- Formulaire de réglages (hôte) ---------- */
  function saveSettings() { localStorage.setItem('mg-settings', JSON.stringify(sess.settings)); }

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
    $('roomPass').onchange = (e) => { sess.password = e.target.value.trim(); broadcastRoom(); };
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

  function genericSettingsHtml(st) {
    const g = GM.GAMES.find((x) => x.id === gameIdOf());
    if (!g) return '';
    const mode = (g.modes.find((m) => m.v === st.mode) || g.modes[0] || {}).l || '';
    const val = (p) => (p.t === 'b' ? (st[p.k] ? 'oui' : 'non') : p.t === 's' ? ((p.opts.find((o) => o.v === st[p.k]) || {}).l || st[p.k]) : `${st[p.k]}${p.unit ? ' ' + p.unit : ''}`);
    return `<p><b>Jeu</b> ${esc(g.nom)}</p>${mode ? `<p><b>Mode</b> ${esc(mode)}</p>` : ''}` +
      (g.params || []).map((p) => `<p><b>${esc(p.l)}</b> ${esc(val(p))}</p>`).join('');
  }
  function renderGenericSettingsView(st) {
    $('settingsView').innerHTML = genericSettingsHtml(st) + '<p class="hint">Seul l’hôte peut modifier les réglages.</p>';
  }
  function initGenericSettingsForm(game, mode, st) {
    const sel = $('count');
    sel.innerHTML = '';
    for (let i = game.min; i <= game.max; i++) {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = `${i} joueur${i > 1 ? 's' : ''}`;
      sel.append(o);
    }
    sel.value = sess.seats.length;
    sel.onchange = () => { resizeSeats(+sel.value); autofill(); broadcastRoom(); };

    const modeSel = document.createElement('select');
    modeSel.id = 'genModeSel';
    modeSel.style.cssText = 'padding:4px 8px;margin-bottom:8px;border-radius:6px;background:#1a1d2b;color:#fff;border:1px solid #444;';
    game.modes.forEach((m) => {
      const o = document.createElement('option');
      o.value = m.v;
      o.textContent = m.l;
      if (m.v === st.mode) o.selected = true;
      modeSel.append(o);
    });
    modeSel.onchange = (e) => { st.mode = e.target.value; saveSettings(); broadcastRoom(); };

    let html = '<div style="margin-bottom:8px;"><strong>Mode :</strong></div>';
    html += modeSel.outerHTML;
    (game.params || []).forEach((p) => {
      const cur = st[p.k];
      if (p.t === 'r') {
        html += `
          <div style="margin:6px 0;">
            <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#ddd;">
              <span>${esc(p.l)}</span>
              <span id="genVal-${p.k}" style="font-weight:bold;color:#2EC4FF">${cur}${p.unit || ''}</span>
            </label>
            <input type="range" min="${p.min}" max="${p.max}" step="${p.step || 1}" value="${cur}" data-param="${p.k}"
                   style="width:100%;accent-color:#2EC4FF;vertical-align:middle;">
          </div>`;
      } else if (p.t === 's') {
        const opts = p.opts.map((o) => `<option value="${o.v}" ${o.v === cur ? 'selected' : ''}>${esc(o.l)}</option>`).join('');
        html += `
          <div style="margin:6px 0;">
            <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#ddd;">
              <span>${esc(p.l)}</span>
              <select data-param="${p.k}" style="background:#1a1d2b;color:#fff;border:1px solid #444;border-radius:4px;padding:2px 6px;">
                ${opts}
              </select>
            </label>
          </div>`;
      } else if (p.t === 'b') {
        html += `
          <div style="margin:6px 0;">
            <label class="check" style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ddd;">
              <input type="checkbox" data-param="${p.k}" ${cur ? 'checked' : ''}>
              <span>${esc(p.l)}</span>
            </label>
          </div>`;
      }
    });
    html += '<p class="hint" style="font-size:12px;color:#888;margin-top:8px;">Réglages choisis à la création de la partie.</p>';
    $('settingsForm').innerHTML = html;

    // Handlers pour chaque paramètre
    $('settingsForm').querySelectorAll('input[type=range]').forEach((inp) => {
      inp.oninput = (e) => {
        const k = e.target.dataset.param;
        st[k] = parseFloat(e.target.value);
        document.getElementById(`genVal-${k}`).textContent = st[k] + (pUnit(k) || '');
        saveSettings();
        broadcastRoom();
      };
    });
    $('settingsForm').querySelectorAll('select[data-param]').forEach((inp) => {
      inp.onchange = (e) => { st[e.target.dataset.param] = e.target.value; saveSettings(); broadcastRoom(); };
    });
    $('settingsForm').querySelectorAll('input[type=checkbox]').forEach((inp) => {
      inp.onchange = (e) => { st[e.target.dataset.param] = e.target.checked; saveSettings(); broadcastRoom(); };
    });
  }

  function pUnit(k) {
    const g = GM.GAME_BY_ID[sess.gameId];
    if (!g) return '';
    const p = (g.params || []).find((x) => x.k === k);
    return p ? p.unit || '' : '';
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

    $('lobbyTitle').textContent = room.code ? `Partie ${room.code}` : isHost && !room.offline ? 'Création de la partie…' : 'Partie sur cet écran';
    const sub = [];
    if (!isHost && hostM) sub.push(`Hôte : ${hostM.name}`);
    if (room.hasPassword) sub.push('Protégée par mot de passe');
    if (room.offline) sub.push('Hors ligne : seuls cet écran et les bots peuvent jouer');
    $('lobbySub').textContent = sub.join(' · ');
    if (isHost && room.code) {
      $('linkInput').textContent = location.origin + location.pathname + '?join=' + room.code;
      $('lobbyLink').hidden = false;
    } else $('lobbyLink').hidden = true;

    $('count').hidden = !isHost;
    $('settingsForm').hidden = !isHost;
    $('settingsView').hidden = isHost;
    $('lobbyStart').hidden = !isHost;
    if (!isHost) renderSettingsView(room.settings);

    // Places
    const ol = $('seatList');
    ol.innerHTML = '';
    room.seats.forEach((s, i) => {
      const li = document.createElement('li');
      li.className = 'seat ' + s.kind;
      li.style.setProperty('--c', s.color);
      li.dataset.seat = i;
      let body = '';
      if (s.kind === 'member') {
        const m = room.members.find((x) => x.id === s.id) || {};
        body = `<span class="nm${m.isHost ? ' host' : ''}">${esc(m.name)}</span>${m.isHost ? '<span class="badge">hôte</span>' : ''}${m.muted ? '<span class="badge" title="Muet dans le chat">🔇</span>' : ''}${s.id === me ? '<span class="badge you">toi</span>' : ''}`;
        if (isHost) body += memberTools(s.id, m.isHost, true);
      } else if (isHost && s.kind === 'local') {
        body = `<input class="seat-name" maxlength="16" value="${esc(s.name)}" aria-label="Nom de la place ${i + 1}">` +
          `<input type="color" class="seat-color" value="${s.color}" aria-label="Couleur de la place ${i + 1}">` + seatKindSelect(i, s.kind);
      } else {
        const label = s.kind === 'open' ? 'Place libre' : s.kind === 'bot' ? `🤖 ${esc(s.name)}` : `${esc(s.name)} <span class="badge">écran de l’hôte</span>`;
        body = `<span class="nm">${label}</span>` + (isHost ? seatKindSelect(i, s.kind) : '');
      }
      li.innerHTML = `<span class="sym" aria-hidden="true">${SYM[i]}</span>${body}`;
      if (isHost && s.kind === 'member') { li.draggable = true; li.dataset.member = s.id; }
      ol.append(li);
    });

    // Spectateurs
    const ul = $('specList');
    ul.innerHTML = '';
    const seated = new Set(room.seats.filter((s) => s.kind === 'member').map((s) => s.id));
    const specs = room.members.filter((m) => !seated.has(m.id));
    for (const m of specs) {
      const li = document.createElement('li');
      li.className = 'spec';
      li.style.setProperty('--c', m.color);
      li.innerHTML = `<span class="dot" aria-hidden="true"></span><span class="nm${m.isHost ? ' host' : ''}">${esc(m.name)}</span>${m.isHost ? '<span class="badge">hôte</span>' : ''}${m.muted ? '<span class="badge" title="Muet dans le chat">🔇</span>' : ''}${m.id === me ? '<span class="badge you">toi</span>' : ''}` +
        (isHost ? memberTools(m.id, m.isHost, false) : '');
      if (isHost) { li.draggable = true; li.dataset.member = m.id; }
      ul.append(li);
    }
    if (!specs.length) ul.innerHTML = '<li class="spec empty">Personne pour l’instant</li>';
    $('specHint').textContent = isHost ? 'Glisse un nom vers une place ou vers les spectateurs pour changer d’équipe.' : 'Les spectateurs regardent la partie sans jouer.';

    // Moi
    const mine = room.members.find((m) => m.id === me);
    if (mine && document.activeElement !== $('lobbyName')) { $('lobbyName').value = mine.name; $('lobbyColor').value = mine.color; }

    // Message
    let msg = '';
    if (isHost) {
      const open = room.seats.filter((s) => s.kind === 'open').length;
      msg = open ? `${open} place(s) libre(s) : elles seront jouées par des bots si tu lances maintenant.` : 'Toutes les places sont prises.';
    } else {
      const mySeat = room.seats.findIndex((s) => s.kind === 'member' && s.id === me);
      msg = mySeat >= 0 ? `Tu joues avec ${SYM[mySeat]}. L’hôte va lancer la partie.` : 'Tu es spectateur. L’hôte peut te donner une place.';
    }
    $('lobbyMsg').textContent = msg;
    bindLobbyControls();
  }

  function seatKindSelect(i, kind) {
    const opts = [['open', 'Place libre'], ['bot', 'Bot'], ['local', 'Sur mon écran']];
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
      if (isHost) { const m = member('host'); m.name = ME.name; m.color = ME.color; broadcastRoom(); }
      else sess.net.send({ t: 'profile', name: ME.name, color: ME.color });
    };
    if (!isHost) return;
    $('lobby').querySelectorAll('.seat-kind').forEach((sel) => (sel.onchange = () => {
      const i = +sel.dataset.seat, k = sel.value;
      sess.seats[i] = k === 'local' ? { kind: 'local', name: `Joueur ${i + 1}`, color: GM.COLORS[i % 8] } : { kind: k };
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
      el.ondrop = (e) => { e.preventDefault(); el.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); if (id) moveMember(id, target()); };
    };
    $('seatList').querySelectorAll('.seat').forEach((li) => zone(li, () => +li.dataset.seat));
    zone($('specList'), () => 'spec');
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
    ME.name = cleanName($('meName').value, ME.name);
    saveMe();
    if (!GM.Net.available()) return setMsg('Le module en ligne n’a pas pu se charger. Vérifie ta connexion internet puis recharge la page.');
    endSession();
    setMsg('Connexion à la partie ' + code + '…');
    $('passBox').hidden = true;
    sess = { kind: 'client', code, room: null, myId: null, myIdx: -1, view: null, net: null, phase: 'connecting', chat: [] };
    const mySess = sess;
    let opened = false;
    sess.net = GM.Net.join(code, { name: ME.name, color: ME.color, cid: ME.cid }, {
      onOpen() { opened = true; },
      onData(m) { if (sess === mySess && m) clientOnData(m); },
      onClose() { if (sess === mySess) backToMenu(sess.kicked ? sess.kicked : 'La connexion avec l’hôte est coupée.'); },
      onError(e) {
        if (sess !== mySess) return;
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
    sess.net.send({ t: 'hello', name: ME.name, color: ME.color, cid: ME.cid, password: $('joinPass').value });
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

  function clientOnData(m) {
    if (!m || typeof m !== 'object') return;
    if (m.room) safeColors(m.room);
    if (m.s) safeColors(m.s);
    if (m.t === 'full') { backToMenu('Cette partie est pleine.'); return; }
    if (m.t === 'toomany') { backToMenu('Trop d’essais de mot de passe. Réessaie dans une minute.'); return; }
    if (m.t === 'needpass') {
      show('menu');
      $('passBox').hidden = false;
      $('joinPass').focus();
      setMsg(m.wrong ? 'Mot de passe incorrect.' : 'Cette partie est protégée par un mot de passe.');
    } else if (m.t === 'kicked') {
      sess.kicked = m.ban ? 'L’hôte t’a banni de cette partie.' : 'L’hôte t’a exclu de la partie.';
      backToMenu(sess.kicked);
    } else if (m.t === 'room') {
      const first = !sess.room;
      sess.room = m.room;
      sess.myId = m.you;
      sess.myIdx = m.room.seatMap && m.room.seatMap[m.you] != null ? m.room.seatMap[m.you] : -1;
      sess.gameId = m.room.gameId || sess.gameId;
      sess.gameMode = m.room.gameMode || sess.gameMode;
      hudSig = '';
      if (first) { setMsg(''); history.replaceState(null, '', location.pathname + '?join=' + sess.code); }
      if (m.room.phase === 'lobby') {
        sess.view = null;
        if ($('lobby').hidden) show('lobby');
        renderLobby();
      } else if (sess.view && $('game').hidden) enterGame();
    } else if (m.t === 'start') {
      sess.view = m.s;
      sess.gameId = m.gameId || sess.gameId;
      enterGame();
    } else if (m.t === 'snap') {
      const wasNone = !sess.view;
      noteSnap(m.s);
      sess.view = m.s;
      if (sess.room && sess.room.phase === 'game' && (wasNone || $('game').hidden)) enterGame();
    } else if (m.t === 'prank') doPrank(m.kind, m.from);
    else if (m.t === 'chat' && m.m) addChat(m.m);
    else if (m.t === 'muted') { sess.muted = !!m.on; chatInputState(); if (m.on) toast('L’hôte t’a rendu muet dans le chat'); }
    else if (m.t === 'chatlog' && Array.isArray(m.list)) { sess.chat = []; $('chatLog').innerHTML = ''; for (const x of m.list) addChat(x, true); }
  }

  function enterGame() {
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
        lastViewer = sess.seatMap.host != null ? sess.seatMap.host : v.players.findIndex((p) => p.type === 'human' || p.role === 'pacman');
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
  /** Le panneau de triche n'apparaît que pour un joueur au pseudo « admin ». */
  function amAdmin(v) {
    const i = myPlayerIdx();
    return !!(v && v.players[i] && !v.players[i].out && GM.isAdminName(v.players[i].name));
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

  /** Action de triche reçue par l'hôte (de lui-même ou d'un invité) : la partie vérifie le pseudo admin. */
  function hostCheat(a, from, conn) {
    const g = sess.game;
    if (!g || !g.isAdmin(from)) return;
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
      <p class="hint">Un joueur exclu quitte la partie : ses pions restent sur le plateau et son tour est sauté.</p>
      <div class="actions"><button type="button" class="ghost" id="mLobby">Arrêter et revenir au salon</button><button type="button" class="ghost" id="mClose">Fermer</button></div>`);
    $('mClose').onclick = closeModal;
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
    $('chatBadge').hidden = true;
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
      if (!$('game').hidden) toast(`💬 ${m.name} : ${text.slice(0, 60)}`);
    }
  }
  /** Côté hôte : ajoute et diffuse un message. */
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
    $('chatToggle').onclick = () => {
      const open = $('chatPanel').hidden;
      $('chatPanel').hidden = !open;
      if (open) { chatUnread = 0; $('chatBadge').hidden = true; $('chatInput').focus(); $('chatLog').scrollTop = $('chatLog').scrollHeight; }
    };
    $('chatForm').onsubmit = (e) => {
      e.preventDefault();
      const text = $('chatInput').value.trim();
      if (!text || !sess) return;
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
    const leave = () => backToMenu();
    $('quitBtn').onclick = leave;
    $('menuBtn2').onclick = leave;
    $('againBtn').onclick = startGame;
    $('toLobbyBtn').onclick = hostBackToLobby;
    $('roomBtn').onclick = openRoomPanel;
    $('cheatBtn').onclick = () => { if (sess && amAdmin(sess.view)) openCheat(); };
    $('forceBtn').onclick = () => { if (sess && sess.kind === 'host' && sess.game) sess.game.forceEnd(); };
    byId('lobbyBack').onclick = byId('lobbyBackM').onclick = leave;
    byId('lobbyStart').onclick = byId('lobbyStartM').onclick = startGame;
    byId('copyLink').onclick = byId('lobbyMorpionCopyLink').onclick = () => {
      const i = $('linkInput');
      const url = i.textContent;
      const done = () => ($('copyLink').textContent = 'Lien copié');
      // Secours sans presse-papiers moderne : on sélectionne le texte du lien puis on copie.
      const fallback = () => {
        const r = document.createRange(); r.selectNodeContents(i);
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        if (document.execCommand('copy')) done();
      };
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(done, fallback);
    };

    // Clavier : Échap, simulation
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else cancelTargeting(); }
      const inField = /INPUT|SELECT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName);
      if ($('game').hidden) return;
      if (!inField && (e.key === 's' || e.key === 'S')) runPreview();
      if (sess && sess.game && sess.game instanceof GM.Tetris) {
        const g = sess.game;
        const v = sess.view;
        const cur = v && v.players[v.turn];
        if (!cur || cur.type !== 'human' || v.phase !== 'aim') return;
        const mine = (sess.kind === 'client' ? sess.myIdx === v.turn : sess.seatMap.host === v.turn);
        if (!mine) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); act({ type: 'move', dx: -1 }); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); act({ type: 'move', dx: 1 }); }
        else if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); act({ type: 'rotate' }); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); act({ type: 'step' }); }
        else if (e.key === 'Enter') { e.preventDefault(); act({ type: 'drop' }); }
      }

      if (sess && sess.game && sess.game instanceof GM.Pacman) {
        const g = sess.game;
        const v = sess.view;
        const pac = v.players.find((p) => p.role === 'pacman');
        const isPac = pac && ((sess.kind === 'client' ? sess.myIdx === pac.idx : sess.seatMap && sess.seatMap.host != null && pac.idx === sess.seatMap.host));
        if (!pac || pac.type !== 'human' || !isPac || v.phase !== 'play') return;
        const dirFromKey = { ArrowLeft: { vx: -1, vy: 0 }, ArrowRight: { vx: 1, vy: 0 }, ArrowUp: { vx: 0, vy: -1 }, ArrowDown: { vx: 0, vy: 1 } };
        const dir = dirFromKey[e.key];
        if (dir) { e.preventDefault(); act({ type: 'dir', ...dir }); }
      }
    });
    window.addEventListener('resize', () => renderer.resize());
  }

  function snapAim(x) {
    return preview && Math.abs(x - preview.aim) < 0.18 ? preview.aim : x;
  }

  /* ---------- Rendu Tetris ---------- */
  function ctxGame() { return $('board').getContext('2d'); }

  function hudTetris(v) {
    if (!v || !v.players) return;
    // Chips (joueurs)
    $('chips').innerHTML = v.players.map((p, i) => {
      const st = [];
      if (p.type === 'bot') st.push('🤖');
      if (p.out) st.push('exclu');
      const you = (sess.kind === 'client' ? i === sess.myIdx : sess.seatMap.host === i) ? ' <em>(toi)</em>' : '';
      return `<div class="chip ${i === v.turn ? 'now' : ''} ${p.out ? 'out' : ''}" style="--c:${p.color}">
        <span class="sym">${SYM[p.sym != null ? p.sym : i]}</span><span class="nm">${esc(p.name)}${you}</span>
        <span class="st">${st.join('')}</span><span class="inv">${p.inv.map((id) => `<span title="${esc(GM.POWER[id] && GM.POWER[id].name || id)}">${GM.POWER[id] && GM.POWER[id].icon || '?'}</span>`).join('')}</span></div>`;
    }).join('');

    const nSpec = 0;
    $('goal').textContent = `Tetris · ${v.players.length} joueur${v.players.length > 1 ? 's' : ''}` + (nSpec ? ` · ${nSpec} spectateur${nSpec > 1 ? 's' : ''}` : '');
    $('roomBtn').hidden = sess.kind !== 'host';
    $('forceBtn').hidden = sess.kind !== 'host' || v.phase === 'over';
    $('cheatBtn').hidden = true;
    $('forceBtn').title = v.phase === 'over' ? 'Partie terminée' : 'Passer le tour de ce joueur';

    const cur = v.players[v.turn];
    let txt = '';
    if (v.phase === 'over') txt = v.winner != null ? `${esc(v.players[v.winner].name)} a gagné` : 'Match nul';
    else if (cur) txt = `<b style="--c:${cur.color}">À toi, ${esc(cur.name)}</b> · pièce suivante : ${v.next || '?'}`;
    $('turnText').innerHTML = txt;

    // Inventaire / pouvoirs du joueur en cours
    const me = v.players[v.turn];
    if (!me) $('inventory').innerHTML = '';
    else if (!me.inv.length) $('inventory').innerHTML = '<span class="empty">Aucun pouvoir</span>';
    else {
      $('inventory').innerHTML = me.inv.map((id, k) => `<button type="button" class="inv-btn" data-id="${id}" data-k="${k}" title="${esc(GM.POWER[id] && GM.POWER[id].desc || id)}">
        <span>${GM.POWER[id] && GM.POWER[id].icon || '?'}</span>${GM.POWER[id] && GM.POWER[id].name || id}</button>`).join('');
      $('inventory').querySelectorAll('.inv-btn').forEach((b) => (b.onclick = () => { act({ type: 'power', id: b.dataset.id }); }));
    }

    // Fin de partie
    if (v.phase === 'over') {
      $('over').hidden = false;
      $('overTitle').innerHTML = v.winner != null ? `<span class="sym" style="--c:${v.players[v.winner].color}">${SYM[v.players[v.winner].sym]}</span> ${esc(v.players[v.winner].name)} gagne` : 'Match nul';
      $('againBtn').hidden = sess.kind !== 'host';
      $('toLobbyBtn').hidden = sess.kind !== 'host';
      $('overWait').hidden = sess.kind === 'host';
    } else $('over').hidden = true;

    // Barre des pouvoirs (liste disponible)
    const list = v.powersOn ? v.powers : [];
    $('powerbar').innerHTML = list.map((id) => {
      const p = GM.POWER[id];
      return `<div class="pw" tabindex="0"><span>${p && p.icon}</span><div class="tip" role="tooltip"><b>${p && p.name}</b>${p && p.desc}</div></div>`;
    }).join('');
    $('powerbar').hidden = !list.length;
  }

  function hudPacman(v) {
    if (!v || !v.players) return;
    $('chips').innerHTML = v.players.map((p) => {
      const you = (sess.kind === 'client' ? p.idx === sess.myIdx : sess.seatMap && sess.seatMap.host != null && p.idx === sess.seatMap.host) ? ' <em>(toi)</em>' : '';
      const roleIcon = p.role === 'pacman' ? '🟡' : '👻';
      const st = p.out ? ' exclu' : '';
      return `<div class="chip ${p.role === 'pacman' ? 'now' : ''} ${st}" style="--c:${p.color}">
        <span class="sym">${SYM[p.idx % SYM.length]}</span><span class="nm">${esc(p.name)}${you}</span>
        <span class="st">${roleIcon}</span><span class="inv">${p.score} pts</span></div>`;
    }).join('');

    $('goal').textContent = `Pac-Man · ${v.timeLeft ? v.timeLeft : '0'}s restants · ${v.pelletsLeft} gommes`;
    $('roomBtn').hidden = sess.kind !== 'host';
    $('forceBtn').hidden = true;
    $('cheatBtn').hidden = true;

    let txt = '';
    if (v.phase === 'over') {
      const w = v.winner != null ? v.players[v.winner] : null;
      txt = w ? `${esc(w.name)} (${w.role === 'pacman' ? 'Pac-Man' : 'Fantôme'}) a gagné` : 'Match nul';
    } else {
      const pac = v.players.find((p) => p.role === 'pacman');
      txt = pac ? `<b style="--c:${pac.color}">${esc(pac.name)} (Pac-Man)</b> · ${v.pelletsLeft} gommes restantes` : '—';
    }
    $('turnText').innerHTML = txt;
    $('inventory').innerHTML = '';
    $('powerbar').innerHTML = '';

    if (v.phase === 'over') {
      $('over').hidden = false;
      const w = v.winner != null ? v.players[v.winner] : null;
      $('overTitle').innerHTML = w ? `<span class="sym" style="--c:${w.color}">${SYM[w.idx % SYM.length]}</span> ${esc(w.name)} gagne` : 'Match nul';
      $('againBtn').hidden = sess.kind !== 'host';
      $('toLobbyBtn').hidden = sess.kind !== 'host';
      $('overWait').hidden = sess.kind === 'host';
    } else $('over').hidden = true;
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
  function closeModal() { $('modal').hidden = true; $('modalCard').innerHTML = ''; }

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
      <p class="hint">Réservé au pseudo « admin ». Choisis un pouvoir pour ${esc(who)}. Rouvre le panneau pour en prendre un autre.</p>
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
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    $('toasts').append(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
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
      if (GM.isAdminName(p.name) && !p.out) st.push('<span title="Pseudo admin : a accès au panneau de triche">🛠</span>');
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
      $('againBtn').hidden = sess.kind !== 'host';
      $('toLobbyBtn').hidden = sess.kind !== 'host';
      $('overWait').hidden = sess.kind === 'host';
    } else $('over').hidden = true;
  }

  /* ================= Boucle ================= */
  let last = performance.now();
  let lastSend = 0;
  let lastLogic = performance.now();
  function logic(ts) {
    const dt = Math.min(0.1, Math.max(0, (ts - lastLogic) / 1000));
    lastLogic = ts;
    if (sess && sess.game) {
      const g = sess.game;
      const isTetris = g instanceof GM.Tetris;
      if (isTetris) { g.update(dt); }
      else { g.update(dt); }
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
      const v = sess.view;
      const isTetris = (sess.gameId === 'tetris-multi') || (sess.game && sess.game instanceof GM.Tetris);
      const isPacman = (sess.gameId === 'pacman-battle') || (sess.game && sess.game instanceof GM.Pacman);

      if (isTetris) {
        hudTetris(v);
        if (sess.game && sess.game instanceof GM.Tetris) {
          sess.game.draw(ctxGame(), renderer.W, renderer.H, { viewer: viewerIdx(v) }, v);
        } else {
          GM.Tetris.drawSnapshot(ctxGame(), renderer.W, renderer.H, v, { viewer: viewerIdx(v) });
        }
      } else if (isPacman) {
        hudPacman(v);
        if (sess.game && sess.game instanceof GM.Pacman) {
          sess.game.draw(ctxGame(), renderer.W, renderer.H, { viewer: viewerIdx(v) }, v);
        } else {
          GM.Pacman.drawSnapshot(ctxGame(), renderer.W, renderer.H, v, { viewer: viewerIdx(v) });
        }
      } else {
        hud(v);
        renderer.draw(displayView(v), {
          viewer: viewerIdx(v), aimX, canAim: myTurn(v), targeting: !!targeting,
          selected: targeting ? targeting.picked : null, hoverId, preview,
        }, dt);
      }
    }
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
  GM.App = { createRoom, createGenericRoom, closeModal };

  window.addEventListener('DOMContentLoaded', () => {
    startBackgroundClock();
    renderer = new GM.Renderer($('board'));
    initLanding();
    initInputs();
    initChat();
    requestAnimationFrame(loop);
  });
})();
