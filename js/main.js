/* Interface : menu, salon en ligne, partie, ciblage des pouvoirs, easter egg. */
(function () {
  'use strict';
  const GM = window.GM;
  const $ = (id) => document.getElementById(id);
  const SYM = ['✕', '◯', '▲', '■', '◆', '★', '✚', '♥'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cleanName = (s, d) => (String(s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16) || d);
  const cleanColor = (c, d) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : d);

  /* ================= Réglages ================= */
  const S = {
    mode: 'local', count: 2, players: [], cols: 8, rows: 6, winCount: 5, winMode: 'group',
    powersOn: true, powers: GM.POWERS.map((p) => p.id), boxEvery: 3, maxBoxes: 2, maxInv: 3, gravity: 28, friction: 0.3,
  };
  try {
    const saved = JSON.parse(localStorage.getItem('mg-setup') || 'null');
    if (saved) for (const k of Object.keys(S)) if (saved[k] != null && k !== 'mode') S[k] = saved[k];
  } catch (e) { /* ignore */ }
  const save = () => localStorage.setItem('mg-setup', JSON.stringify(S));

  function defaultPlayer(i, type) {
    return { name: type === 'bot' ? `Bot ${i + 1}` : `Joueur ${i + 1}`, color: GM.COLORS[i % 8], type };
  }
  function defaultType(i) {
    if (S.mode === 'host') return i === 0 ? 'human' : 'online';
    return 'human';
  }
  function ensurePlayers() {
    const n = S.count === 1 ? 2 : S.count;
    while (S.players.length < n) S.players.push(defaultPlayer(S.players.length, defaultType(S.players.length)));
    S.players.length = n;
    for (let i = 0; i < n; i++) {
      const p = S.players[i];
      if (S.mode === 'local' && p.type === 'online') p.type = 'human';
    }
    if (S.count === 1) {
      S.players[0].type = 'human';
      if (S.players[1].type !== 'bot') { S.players[1].type = 'bot'; S.players[1].name = 'Bot'; }
    }
  }

  function renderCount() {
    const sel = $('count');
    sel.innerHTML = '';
    for (let i = 1; i <= 8; i++) {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = i === 1 ? '1 contre un bot' : `${i} joueurs`;
      sel.append(o);
    }
    sel.value = S.count;
  }

  function renderSlots() {
    ensurePlayers();
    const box = $('slots');
    box.innerHTML = '';
    S.players.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'slot';
      row.style.setProperty('--c', p.color);
      const types = S.mode === 'host'
        ? [['human', 'Sur cet écran'], ['online', 'En ligne'], ['bot', 'Bot']]
        : [['human', 'Humain'], ['bot', 'Bot']];
      const online = p.type === 'online';
      row.innerHTML = `
        <span class="sym" aria-hidden="true">${SYM[i]}</span>
        <input type="color" value="${p.color}" aria-label="Couleur du joueur ${i + 1}">
        <input type="text" maxlength="16" value="${online ? '' : esc(p.name)}" placeholder="${online ? 'Choisi par l’invité' : 'Pseudo'}" ${online ? 'disabled' : ''} aria-label="Pseudo du joueur ${i + 1}">
        <select aria-label="Type du joueur ${i + 1}" ${S.count === 1 ? 'disabled' : ''}>
          ${types.map(([v, l]) => `<option value="${v}" ${p.type === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>`;
      const [col, name, type] = row.querySelectorAll('input[type=color], input[type=text], select');
      col.oninput = () => { p.color = col.value; row.style.setProperty('--c', p.color); save(); };
      name.oninput = () => { p.name = name.value; save(); };
      type.onchange = () => {
        const was = p.type;
        p.type = type.value;
        if (p.type === 'bot' && was !== 'bot') p.name = `Bot ${i + 1}`;
        if (p.type !== 'bot' && was === 'bot') p.name = `Joueur ${i + 1}`;
        save();
        renderSlots();
      };
      box.append(row);
    });
  }

  function renderReco() {
    const r = GM.RECO[S.count];
    const who = S.count === 1 ? '1 joueur contre un bot' : `${S.count} joueurs`;
    const same = r.cols === S.cols && r.rows === S.rows && r.win === S.winCount;
    $('reco').innerHTML = `Conseillé pour ${who} : plateau ${r.cols} × ${r.rows}, ${r.win} pions pour gagner.` +
      (same ? '' : ' <button type="button" class="link" id="applyReco">Appliquer</button>');
    const b = $('applyReco');
    if (b) b.onclick = () => { applyReco(); };
    $('heroN').textContent = S.winCount;
  }
  function applyReco() {
    const r = GM.RECO[S.count];
    S.cols = r.cols; S.rows = r.rows; S.winCount = r.win;
    fillInputs();
    save();
  }

  function fillInputs() {
    for (const k of ['cols', 'rows', 'winCount', 'boxEvery', 'maxBoxes', 'maxInv']) $(k).value = S[k];
    $('winMode').value = S.winMode;
    $('powersOn').checked = S.powersOn;
    renderReco();
    renderToggles();
  }

  function renderToggles() {
    const box = $('powerToggles');
    box.innerHTML = '';
    box.classList.toggle('off', !S.powersOn);
    for (const p of GM.POWERS) {
      const l = document.createElement('label');
      l.className = 'toggle';
      l.title = p.desc;
      l.innerHTML = `<input type="checkbox" ${S.powers.includes(p.id) ? 'checked' : ''} ${S.powersOn ? '' : 'disabled'}><span>${p.icon} ${p.name}</span>`;
      l.querySelector('input').onchange = (e) => {
        S.powers = e.target.checked ? S.powers.concat(p.id) : S.powers.filter((x) => x !== p.id);
        save();
      };
      box.append(l);
    }
  }

  function setMode(m) {
    S.mode = m;
    document.querySelectorAll('.mode').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
    $('setupMain').hidden = m === 'join';
    $('joinMain').hidden = m !== 'join';
    $('startBtn').textContent = m === 'host' ? 'Ouvrir le salon' : 'Lancer la partie';
    if (m === 'host') S.players.forEach((p, i) => { if (i > 0 && p.type === 'human') p.type = 'online'; });
    setMsg('');
    renderSlots();
  }
  function setMsg(t) { $('setupMsg').textContent = t; }

  function buildConfig() {
    const num = (v, lo, hi, d) => { v = parseInt(v, 10); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
    return {
      cols: num(S.cols, 4, 60, 8), rows: num(S.rows, 3, 40, 6), winCount: num(S.winCount, 2, 20, 5), winMode: S.winMode,
      powersOn: S.powersOn, powers: S.powers.slice(), boxEvery: num(S.boxEvery, 1, 20, 3), maxBoxes: num(S.maxBoxes, 1, 8, 2),
      maxInv: num(S.maxInv, 1, 9, 3), gravity: S.gravity, friction: S.friction,
      players: S.players.map((p, i) => ({ name: cleanName(p.name, p.type === 'bot' ? `Bot ${i + 1}` : `Joueur ${i + 1}`), color: p.color, type: p.type })),
    };
  }

  function initMenu() {
    renderCount();
    fillInputs();
    renderSlots();
    $('count').onchange = (e) => { S.count = +e.target.value; applyReco(); renderSlots(); save(); };
    for (const k of ['cols', 'rows', 'winCount', 'boxEvery', 'maxBoxes', 'maxInv']) {
      $(k).oninput = (e) => { S[k] = parseInt(e.target.value, 10) || S[k]; renderReco(); save(); };
    }
    $('winMode').onchange = (e) => { S.winMode = e.target.value; save(); };
    $('powersOn').onchange = (e) => { S.powersOn = e.target.checked; renderToggles(); save(); };
    document.querySelectorAll('.mode').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
    $('startBtn').onclick = () => {
      const cfg = buildConfig();
      if (S.mode === 'host') return openHostLobby(cfg);
      if (!cfg.players.some((p) => p.type === 'human')) return startLocal(cfg); // bots entre eux : autorisé
      startLocal(cfg);
    };
    $('joinName').value = localStorage.getItem('mg-name') || '';
    $('joinColor').value = localStorage.getItem('mg-color') || '#2EC4FF';
    $('joinBtn').onclick = joinGame;
    const q = new URLSearchParams(location.search).get('join');
    if (q) { setMode('join'); $('joinCode').value = q.toUpperCase(); }
    GM.startDemo($('demo'));
  }

  /* ================= Écrans ================= */
  function show(id) {
    for (const s of ['menu', 'lobby', 'game']) $(s).hidden = s !== id;
    if (id === 'game') { renderer.resize(); renderer.resetView(); }
  }

  /* ================= Session ================= */
  let sess = null;
  let renderer = null;
  let hudSig = '';
  let lastMsg = 0;
  let lastViewer = 0;

  function endSession() {
    if (sess && sess.net) sess.net.close();
    sess = null;
    $('over').hidden = true;
    closeModal();
  }
  function backToMenu() {
    endSession();
    show('menu');
    history.replaceState(null, '', location.pathname);
  }

  function startLocal(cfg) {
    endSession();
    sess = { kind: 'local', game: new GM.Game(cfg), view: null };
    sess.view = sess.game.snapshot();
    enterGame();
  }

  function enterGame() {
    hudSig = '';
    lastMsg = sess.view ? Math.max(0, ...sess.view.msgs.map((m) => m.seq)) : 0;
    renderer.lastFx = sess.view && sess.view.fx.length ? sess.view.fx[sess.view.fx.length - 1].seq - 1 : 0;
    renderer.particles = [];
    preview = null;
    targeting = null;
    $('over').hidden = true;
    show('game');
    const h = sess.view && sess.view.players.find((p) => p.type === 'human');
    lastViewer = sess.view ? Math.max(0, sess.view.players.indexOf(h)) : 0;
  }

  /* ---------- Hôte ---------- */
  function lobbySlotsPublic() {
    return sess.config.players.map((p) => ({ name: p.name, color: p.color, type: p.type, filled: p.type !== 'online' || !!p.filled }));
  }
  function renderLobby(slots, you) {
    const ul = $('lobbySlots');
    ul.innerHTML = '';
    slots.forEach((p, i) => {
      const li = document.createElement('li');
      li.style.setProperty('--c', p.color);
      let tag = p.type === 'bot' ? 'Bot' : p.type === 'human' ? 'Écran de l’hôte' : p.filled ? 'En ligne' : 'Place libre';
      if (i === you) tag = 'Toi';
      li.className = p.filled ? '' : 'empty';
      li.innerHTML = `<span class="sym">${SYM[i]}</span><span class="nm">${p.filled ? esc(p.name) : 'En attente d’un joueur…'}</span><span class="tag">${tag}</span>`;
      ul.append(li);
    });
  }
  function hostSendLobby() {
    const slots = lobbySlotsPublic();
    renderLobby(slots, -1);
    for (const [conn, idx] of sess.conns) sess.net.send(conn, { t: 'lobby', slots, you: idx });
    const free = slots.filter((s) => !s.filled).length;
    $('lobbyMsg').textContent = free ? `${free} place(s) en ligne libre(s). Les places vides deviendront des bots si tu lances maintenant.` : 'Tout le monde est là.';
  }

  function openHostLobby(cfg) {
    if (!GM.Net.available()) return setMsg('Le module en ligne n’a pas pu se charger. Vérifie ta connexion internet puis recharge la page.');
    if (!cfg.players.some((p) => p.type === 'online')) return setMsg('Mets au moins un joueur « En ligne » pour inviter quelqu’un.');
    endSession();
    sess = { kind: 'host', lobby: true, config: cfg, conns: new Map(), net: null, game: null, view: null };
    $('lobbyTitle').textContent = 'Salon en ligne';
    $('lobbyLink').hidden = true;
    $('lobbyStart').hidden = false;
    $('lobbyMsg').textContent = 'Ouverture du salon…';
    renderLobby(lobbySlotsPublic(), -1);
    show('lobby');
    const mySess = sess;
    GM.Net.host({
      onOpen(api) {
        if (sess !== mySess) return api.close();
        sess.net = api;
        const url = location.origin + location.pathname + '?join=' + api.code;
        $('linkInput').value = url;
        $('lobbyLink').hidden = false;
        $('lobbyTitle').textContent = 'Salon ' + api.code;
        hostSendLobby();
      },
      onError(e) {
        if (sess !== mySess) return;
        $('lobbyMsg').textContent = 'Connexion impossible au service en ligne (' + (e.type || 'erreur') + '). Réessaie dans un instant.';
      },
      onData(conn, m) { if (sess === mySess) hostOnData(conn, m); },
      onLeave(conn) { if (sess === mySess) hostOnLeave(conn); },
    });
  }

  function hostOnData(conn, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      if (!sess.lobby) { sess.net.send(conn, { t: 'full' }); return; }
      const idx = sess.config.players.findIndex((p) => p.type === 'online' && !p.filled);
      if (idx < 0) { sess.net.send(conn, { t: 'full' }); setTimeout(() => conn.close(), 300); return; }
      const p = sess.config.players[idx];
      p.filled = true;
      p.name = cleanName(m.name, `Joueur ${idx + 1}`);
      p.color = cleanColor(m.color, p.color);
      sess.conns.set(conn, idx);
      hostSendLobby();
      return;
    }
    const idx = sess.conns.get(conn);
    if (idx == null) return;
    if (m.t === 'act' && sess.game && m.a) sess.game.handle(m.a, idx);
    else if (m.t === 'prank') {
      const from = sess.game ? sess.game.players[idx].name : '';
      sess.net.broadcast({ t: 'prank', kind: m.kind, from }, conn);
      doPrank(m.kind, from);
    }
  }

  function hostOnLeave(conn) {
    const idx = sess.conns.get(conn);
    sess.conns.delete(conn);
    if (idx == null) return;
    if (sess.lobby) {
      const p = sess.config.players[idx];
      p.filled = false;
      p.name = `Joueur ${idx + 1}`;
      hostSendLobby();
    } else if (sess.game) {
      const p = sess.game.players[idx];
      p.type = 'bot';
      sess.config.players[idx].type = 'bot';
      sess.game.say(`${p.name} s’est déconnecté, un bot prend sa place`);
      sess.game.botAt = performance.now() + 800;
    }
  }

  function hostStart() {
    if (!sess || sess.kind !== 'host') return;
    for (const p of sess.config.players) {
      if (p.type === 'online' && !p.filled) { p.type = 'bot'; p.name = 'Bot'; }
    }
    sess.lobby = false;
    const cfg = JSON.parse(JSON.stringify(sess.config));
    cfg.players.forEach((p) => delete p.filled);
    sess.game = new GM.Game(cfg);
    sess.view = sess.game.snapshot();
    for (const [conn, idx] of sess.conns) sess.net.send(conn, { t: 'start', you: idx, s: sess.view });
    enterGame();
  }

  /* ---------- Invité ---------- */
  function joinGame() {
    const code = $('joinCode').value.trim().toUpperCase();
    const name = cleanName($('joinName').value, 'Invité');
    const color = $('joinColor').value;
    if (!code) return setMsg('Entre le code de la partie.');
    if (!GM.Net.available()) return setMsg('Le module en ligne n’a pas pu se charger. Vérifie ta connexion internet puis recharge la page.');
    localStorage.setItem('mg-name', name);
    localStorage.setItem('mg-color', color);
    endSession();
    setMsg('Connexion…');
    sess = { kind: 'client', myIdx: -1, view: null, net: null };
    const mySess = sess;
    let opened = false;
    sess.net = GM.Net.join(code, { name, color }, {
      onOpen() {
        if (sess !== mySess) return;
        opened = true;
        $('lobbyTitle').textContent = 'Salon ' + code;
        $('lobbyLink').hidden = true;
        $('lobbyStart').hidden = true;
        $('lobbyMsg').textContent = 'Connecté. L’hôte lancera la partie.';
        show('lobby');
      },
      onData(m) {
        if (sess !== mySess || !m) return;
        if (m.t === 'lobby') { sess.myIdx = m.you; renderLobby(m.slots, m.you); }
        else if (m.t === 'full') { setMsg('Cette partie est complète ou déjà commencée.'); backToMenu(); setMsg('Cette partie est complète ou déjà commencée.'); }
        else if (m.t === 'start') { sess.myIdx = m.you; sess.view = m.s; enterGame(); }
        else if (m.t === 'snap') { sess.view = m.s; }
        else if (m.t === 'prank') doPrank(m.kind, m.from);
      },
      onClose() {
        if (sess !== mySess) return;
        backToMenu();
        setMsg('La connexion avec l’hôte est coupée.');
      },
      onError(e) {
        if (sess !== mySess) return;
        backToMenu();
        setMsg(e && e.type === 'peer-unavailable' ? 'Aucune partie ouverte avec ce code.' : 'Connexion impossible (' + ((e && e.type) || 'erreur') + ').');
      },
    });
    setTimeout(() => { if (sess === mySess && !opened) { backToMenu(); setMsg('Pas de réponse de l’hôte. Vérifie le code.'); } }, 15000);
  }

  /* ================= Qui contrôle quoi ================= */
  function myTurn(v) {
    if (!v || !sess) return false;
    if (sess.kind === 'client') return v.turn === sess.myIdx;
    return v.players[v.turn].type === 'human';
  }
  function controlIdx(v) {
    if (sess.kind === 'client') return sess.myIdx;
    if (myTurn(v)) return v.turn;
    return lastViewer;
  }
  function viewerIdx(v) {
    if (sess.kind === 'client') return sess.myIdx;
    if (myTurn(v)) lastViewer = v.turn;
    return lastViewer;
  }

  function act(a) {
    if (!sess) return;
    if (sess.kind === 'client') { sess.net.send({ t: 'act', a }); return; }
    const g = sess.game;
    if (!g) return;
    const from = a.type === 'cheat' ? controlIdx(sess.view) : g.turn;
    if (a.type !== 'cheat' && g.players[g.turn].type !== 'human') return;
    g.handle(a, from);
  }

  function prank(kind) {
    closeModal();
    if (sess.kind === 'local') return doPrank(kind, '');
    if (sess.kind === 'host') {
      const me = sess.game ? sess.game.players[controlIdx(sess.view)].name : '';
      sess.net.broadcast({ t: 'prank', kind, from: me });
      toast(kind === 'rickroll' ? 'Rickroll envoyé aux autres joueurs' : 'Screamer envoyé aux autres joueurs');
      return;
    }
    sess.net.send({ t: 'prank', kind });
    toast(kind === 'rickroll' ? 'Rickroll envoyé aux autres joueurs' : 'Screamer envoyé aux autres joueurs');
  }
  function doPrank(kind, from) {
    if (kind === 'rickroll') GM.rickroll(from);
    else if (kind === 'screamer') GM.screamer();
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
    $('quitBtn').onclick = backToMenu;
    $('menuBtn2').onclick = backToMenu;
    $('againBtn').onclick = () => {
      if (!sess) return;
      if (sess.kind === 'local') startLocal(sess.game.config);
      else if (sess.kind === 'host') { sess.lobby = true; hostStart(); }
    };
    $('lobbyBack').onclick = backToMenu;
    $('lobbyStart').onclick = hostStart;
    $('copyLink').onclick = () => {
      const i = $('linkInput');
      i.select();
      (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(
        () => ($('copyLink').textContent = 'Lien copié'),
        () => document.execCommand('copy')
      );
    };

    // Clavier : Échap, simulation, easter egg
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];
    let kpos = 0;
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else cancelTargeting(); }
      const inField = /INPUT|SELECT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName);
      if ($('game').hidden) return;
      if (e.key.startsWith('Arrow')) {
        if (!inField) e.preventDefault();
        if (e.key === KONAMI[kpos]) {
          kpos++;
          if (kpos === KONAMI.length) { kpos = 0; openCheat(); }
        } else kpos = e.key === KONAMI[0] ? 1 : 0;
      } else if (!inField && (e.key === 's' || e.key === 'S')) runPreview();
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
  function closeModal() { $('modal').hidden = true; $('modalCard').innerHTML = ''; }

  function choosePlayer(id) {
    const v = sess.view, pw = GM.POWER[id];
    const opts = v.players.map((p, i) => {
      if (i === v.turn) return '';
      const prot = p.shield > 0;
      return `<button type="button" class="pick" data-i="${i}" style="--c:${p.color}" ${prot ? 'disabled' : ''}>
        <span class="sym">${SYM[i]}</span>${esc(p.name)}${prot ? ' 🛡️' : ''}</button>`;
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
    const me = controlIdx(v);
    const who = v.players[me] ? v.players[me].name : '';
    openModal(`
      <h3>Tiroir secret</h3>
      <p class="hint">Choisis un pouvoir pour ${esc(who)}. Refais le code pour en prendre un autre.</p>
      <div class="cheat-give">${GM.POWERS.map((p) => `<button type="button" data-id="${p.id}" title="${esc(p.desc)}">${p.icon}<span>${p.name}</span></button>`).join('')}</div>
      <h4>Réglages en direct</h4>
      <div class="cheat-set">
        <label>Pions pour gagner <input type="number" id="cWin" min="2" max="20" value="${c.winCount}"></label>
        <label>Règle <select id="cMode"><option value="group" ${c.winMode === 'group' ? 'selected' : ''}>qui se touchent</option><option value="line" ${c.winMode === 'line' ? 'selected' : ''}>alignés</option></select></label>
        <label>Gravité <input type="range" id="cGrav" min="6" max="60" value="${c.gravity}"></label>
        <label>Adhérence <input type="range" id="cFric" min="0" max="100" value="${Math.round(c.friction * 100)}"></label>
        <label>Boîte tous les <input type="number" id="cEvery" min="1" max="20" value="${c.boxEvery}"> tours</label>
        <label>Boîtes max. <input type="number" id="cMaxB" min="1" max="8" value="${c.maxBoxes}"></label>
        <label>Réserve max. <input type="number" id="cInv" min="1" max="9" value="${c.maxInv}"></label>
        <label class="check"><input type="checkbox" id="cOn" ${c.powersOn ? 'checked' : ''}> Boîtes à pouvoir</label>
      </div>
      <div class="toggles small" id="cPowers">${GM.POWERS.map((p) => `<label class="toggle" title="${esc(p.desc)}"><input type="checkbox" value="${p.id}" ${c.powers.includes(p.id) ? 'checked' : ''}><span>${p.icon} ${p.name}</span></label>`).join('')}</div>
      <div class="actions cheat-actions">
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
    $('cEvery').onchange = (e) => set({ boxEvery: +e.target.value });
    $('cMaxB').onchange = (e) => set({ maxBoxes: +e.target.value });
    $('cInv').onchange = (e) => set({ maxInv: +e.target.value });
    $('cOn').onchange = (e) => set({ powersOn: e.target.checked });
    $('cPowers').onchange = () => set({ powers: [...$('cPowers').querySelectorAll('input:checked')].map((i) => i.value) });
    $('cBox').onclick = () => act({ type: 'cheat', box: true });
    $('cRick').onclick = () => prank('rickroll');
    $('cScream').onclick = () => prank('screamer');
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
    const sig = JSON.stringify([v.turn, v.phase, v.dropsLeft, v.players, v.effects, v.preview, v.winner, v.draw, ci, viewer,
      v.config.winCount, v.config.winMode, v.config.powers, v.config.powersOn, sess.kind]);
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
      const you = sess.kind === 'client' && i === sess.myIdx ? ' <em>(toi)</em>' : '';
      return `<div class="chip ${i === v.turn ? 'now' : ''}" style="--c:${p.color}">
        <span class="sym">${SYM[i]}</span><span class="nm">${esc(p.name)}${you}</span>
        <span class="st">${st.join('')}</span><span class="inv">${inv}</span></div>`;
    }).join('');
    $('goal').textContent = `${v.config.winCount} pions ${v.config.winMode === 'line' ? 'alignés' : 'qui se touchent'} pour gagner`;

    // Texte du tour
    const cur = v.players[v.turn];
    let txt = '';
    if (v.phase === 'over') txt = v.draw ? 'Match nul' : `${esc(v.players[v.winner].name)} a gagné`;
    else if (v.phase === 'resolve') txt = 'Les pions bougent…';
    else if (mine) txt = `<b style="--c:${cur.color}">À toi, ${esc(cur.name)}</b>` + (v.dropsLeft > 1 ? ` · encore ${v.dropsLeft} pions` : '') + '<small>Clique dans la cuve pour lâcher ton pion</small>';
    else if (cur.type === 'bot') txt = `${esc(cur.name)} réfléchit…`;
    else txt = `Au tour de <b style="--c:${cur.color}">${esc(cur.name)}</b>`;
    const eff = renderer.activeEffects(v, viewer);
    if (eff.length) {
      const names = v.effects.filter((e) => eff.includes(e.kind)).map((e) => `${GM.POWER[e.kind].icon} ${GM.POWER[e.kind].name} de ${esc(v.players[e.caster].name)}`);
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
      $('overTitle').innerHTML = v.draw ? 'Match nul' : `<span class="sym" style="--c:${v.players[v.winner].color}">${SYM[v.winner]}</span> ${esc(v.players[v.winner].name)} gagne`;
      $('againBtn').hidden = sess.kind === 'client';
      $('againBtn').textContent = 'Rejouer';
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
      g.update(dt);
      if (g.dirty) {
        sess.view = g.snapshot();
        if (sess.kind === 'host') {
          if (ts - lastSend > 45) { sess.net && sess.net.broadcast({ t: 'snap', s: sess.view }); g.dirty = false; lastSend = ts; }
        } else g.dirty = false;
      }
    }
  }
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    logic(performance.now());
    if (sess && sess.view && !$('game').hidden) {
      const v = sess.view;
      hud(v);
      renderer.draw(v, {
        viewer: viewerIdx(v), aimX, canAim: myTurn(v), targeting: !!targeting,
        selected: targeting ? targeting.picked : null, hoverId, preview,
      }, dt);
    }
    requestAnimationFrame(loop);
  }

  // Onglet en arrière-plan : le navigateur suspend l'animation, on garde la partie vivante avec un minuteur en Worker.
  function startBackgroundClock() {
    try {
      const src = 'setInterval(function(){postMessage(0)},33)';
      const wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      wk.onmessage = () => { if (document.hidden) logic(performance.now()); };
    } catch (e) {
      setInterval(() => { if (document.hidden) logic(performance.now()); }, 33);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    startBackgroundClock();
    renderer = new GM.Renderer($('board'));
    initMenu();
    initInputs();
    requestAnimationFrame(loop);
  });
})();
