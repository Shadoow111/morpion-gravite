/* Jeu en ligne pair-à-pair via PeerJS : l'hôte fait tourner la partie, les invités envoient leurs actions. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const PREFIX = /^(localhost|127\.)/.test(location.hostname) ? 'multijeux-essai-' : 'multijeux-v2-'; // essais en local : jamais mêlés aux vrais joueurs ni au vrai classement

  // Code de partie tiré au hasard cryptographique (Math.random est prévisible).
  function code() {
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const max = 256 - (256 % A.length); // rejet des valeurs qui biaiseraient le tirage
    let s = '';
    while (s.length < 5) {
      const buf = new Uint8Array(8);
      crypto.getRandomValues(buf);
      for (const v of buf) if (v < max && s.length < 5) s += A[v % A.length];
    }
    return s;
  }

  /* ---- Serveurs ICE : STUN publics + relais TURN éventuels (voir js/turn-config.js) ---- */
  const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  let iceReady = null;
  function iceServers() {
    if (iceReady) return iceReady;
    const T = GM.TURN || {};
    const fixed = Array.isArray(T.SERVERS) ? T.SERVERS.filter((x) => x && x.urls) : [];
    iceReady = !T.METERED_URL ? Promise.resolve(fixed)
      : Promise.race([
        fetch(T.METERED_URL).then((r) => (r.ok ? r.json() : [])).then((l) => (Array.isArray(l) ? l : [])),
        new Promise((ok) => setTimeout(() => ok([]), 4000)), // service lent : on joue sans relais
      ]).catch(() => []).then((l) => fixed.concat(l));
    iceReady = iceReady.then((turn) => { Net.hasRelay = turn.length > 0; return STUN.concat(turn); });
    return iceReady;
  }
  const peerOpts = (servers) => ({ config: { iceServers: servers }, debug: 0 });

  const peers = new Set();
  const track = (p) => { peers.add(p); p.on('close', () => peers.delete(p)); return p; };

  const Net = {
    hasRelay: false,
    available() { return typeof window.Peer === 'function'; },
    prepare() { return iceServers(); },

    /** h.code : code imposé (partie publique) ; s'il est déjà pris, h.onTaken est appelé. */
    host(h, tries, servers) {
      if (!servers) {
        // On attend la liste des relais (au plus 4 s) ; l'objet renvoyé est rempli dès qu'elle arrive.
        const api = { code: null, peer: null, conns: new Set(), closed: false, send() {}, broadcast() {}, close() { api.closed = true; if (api.inner) api.inner.close(); } };
        iceServers().then((sv) => { if (!api.closed) api.inner = Net.host(h, tries, sv); });
        return api;
      }
      tries = tries || 0;
      const c = h.code || code();
      const peer = track(new window.Peer(PREFIX + c, peerOpts(servers)));
      const conns = new Set();
      const api = {
        code: c, peer, conns,
        send(conn, msg) { try { if (conn.open) conn.send(msg); } catch (e) { /* ignore */ } },
        broadcast(msg, except) { for (const k of conns) if (k !== except) api.send(k, msg); },
        close() { try { peer.destroy(); } catch (e) { /* ignore */ } },
      };
      let opened = false;
      peer.on('open', () => { if (opened) return; opened = true; if (h.onOpen) h.onOpen(api); });
      // Coupure du serveur de mise en relation : on s'y réinscrit pour que d'autres puissent encore entrer
      peer.on('disconnected', () => { if (opened && !peer.destroyed) setTimeout(() => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) { /* nouvel essai au prochain signal */ } }, 3000); });
      const beat = setInterval(() => { if (peer.destroyed) clearInterval(beat); else api.broadcast({ t: 'ping' }); }, 3000);
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id' && h.code) { peer.destroy(); if (h.onTaken) h.onTaken(); return; }
        if (e.type === 'unavailable-id' && tries < 5) { peer.destroy(); Net.host(h, tries + 1, servers); return; }
        h.onError && h.onError(e);
      });
      peer.on('connection', (conn) => {
        conn.on('open', () => { conns.add(conn); });
        conn.on('data', (msg) => h.onData && h.onData(conn, msg));
        const gone = () => { if (conns.delete(conn)) h.onLeave && h.onLeave(conn); };
        conn.on('close', gone);
        conn.on('error', gone);
      });
      return api;
    },

    join(roomCode, hello, h) {
      const api = {
        peer: null, conn: null, signaled: false, closed: false,
        send(msg) { try { if (api.conn && api.conn.open) api.conn.send(msg); } catch (e) { /* ignore */ } },
        /** Départ voulu : on prévient l'hôte, pour qu'il n'attende pas un retour. */
        close(muet) { if (api.closed) return; api.closed = true; const fin = () => { try { if (api.peer) api.peer.destroy(); } catch (e) { /* ignore */ } }; if (muet || !api.conn || !api.conn.open) return fin(); try { api.conn.send({ t: 'bye' }); } catch (e) { /* ignore */ } setTimeout(fin, 250); },
      };
      iceServers().then((servers) => {
      if (api.closed) return;
      const peer = (api.peer = track(new window.Peer(peerOpts(servers))));
      peer.on('open', () => {
        api.signaled = true; // le serveur de mise en relation répond : seul le lien direct peut encore bloquer
        const conn = peer.connect(PREFIX + roomCode.trim().toUpperCase(), { reliable: true });
        api.conn = conn;
        // L'hôte donne signe de vie toutes les 3 s : silence prolongé = il est parti, même sans message de fermeture
        let heard = 0, over = false;
        const lost = () => { if (over || api.closed) return; over = true; clearInterval(watch); if (h.onClose) h.onClose(); };
        const watch = setInterval(() => { if (api.closed) clearInterval(watch); else if (heard && Date.now() - heard > 12000) lost(); }, 1000);
        conn.on('open', () => { heard = Date.now(); conn.send(Object.assign({ t: 'hello' }, hello)); h.onOpen && h.onOpen(api); });
        conn.on('data', (m) => { heard = Date.now(); if (api.closed || (m && m.t === 'ping')) return; h.onData && h.onData(m); });
        conn.on('close', lost);
        conn.on('error', lost);
      });
      peer.on('error', (e) => h.onError && h.onError(e));
      });
      return api;
    },
  };

  /* ================= Annuaire : combien de joueurs sur chaque jeu ? =================
   * Aucun serveur : le premier visiteur prend un identifiant connu de tous et additionne ce que les autres
   * lui annoncent (jeu, en attente ou en partie). S'il s'en va, un autre visiteur prend la relève. */
  const Dir = { counts: {}, me: { g: null, w: 0 }, up: null, onChange: null };
  const DIR = PREFIX + 'annuaire';
  const okState = (m) => !!m && (m.g === null || !!GM.GAME_BY_ID[m.g]);
  function setCounts(c) {
    const o = {};
    for (const id in GM.GAME_BY_ID) { const v = c && c[id]; if (Array.isArray(v)) o[id] = [0, 1].map((k) => Math.max(0, Math.min(9999, v[k] | 0))); }
    Dir.counts = o; if (Dir.onChange) Dir.onChange(o);
  }
  function serve(servers) {
    const peer = track(new window.Peer(DIR, peerOpts(servers))), all = new Map(); let sent = '', iv = 0;
    const sum = () => { const c = {}; for (const s of [Dir.me, ...all.values()]) if (s && s.g) { c[s.g] = c[s.g] || [0, 0]; c[s.g][s.w ? 0 : 1]++; } return c; };
    GM.Records.envoyer = (r) => { for (const k of all.keys()) try { if (k.open) k.send({ r }); } catch (e) { /* visiteur parti */ } }; // meilleurs tours : recopiés chez tous les présents
    const push = () => { const c = sum(), t = JSON.stringify(c); if (t === sent) return; sent = t; setCounts(c); for (const k of all.keys()) try { if (k.open) k.send({ c }); } catch (e) { /* visiteur parti */ } };
    peer.on('open', () => { Dir.up = () => {}; iv = setInterval(push, 1000); });
    peer.on('connection', (k) => {
      k.on('open', () => { if (all.size > 250) return k.close(); all.set(k, null); k.send({ c: sum(), r: GM.Records.extrait() }); });
      k.on('data', (m) => { if (all.has(k) && m && m.r) { const ch = GM.Records.fondre(m.r); if (ch.length) GM.Records.envoyer(GM.Records.extrait(ch)); return; } if (all.has(k) && okState(m)) all.set(k, { g: m.g, w: m.w ? 1 : 0 }); });
      const bye = () => all.delete(k); k.on('close', bye); k.on('error', bye);
    });
    peer.on('error', (e) => { if (e.type === 'unavailable-id') { peer.destroy(); follow(servers); } });
    // Coupé du serveur de mise en relation : on lui redemande l'identifiant
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) { clearInterval(iv); } }, 3000); });
  }
  function follow(servers) {
    const peer = track(new window.Peer(peerOpts(servers))); let dead = false;
    const again = (d) => { if (dead) return; dead = true; Dir.up = null; peer.destroy(); setTimeout(() => serve(servers), d); };
    // Annuaire muet : son hébergeur vient de disparaître, on tente aussitôt de prendre la place
    const late = setTimeout(() => again(300), 6000);
    peer.on('open', () => {
      const k = peer.connect(DIR, { reliable: true });
      k.on('open', () => { clearTimeout(late); Dir.up = () => { try { k.send(Dir.me); } catch (e) { /* reconnexion en cours */ } }; Dir.up(); GM.Records.envoyer = (r) => { try { if (k.open) k.send({ r }); } catch (e) { /* reconnexion en cours */ } }; GM.Records.envoyer(GM.Records.extrait()); });
      k.on('data', (m) => { if (m && m.c) setCounts(m.c); if (m && m.r) GM.Records.fondre(m.r); });
      k.on('close', () => again(500 + Math.random() * 3000)); k.on('error', () => again(4000));
    });
    peer.on('error', (e) => { again(e.type === 'peer-unavailable' ? 300 + Math.random() * 900 : 3000 + Math.random() * 4000); });
  }
  Dir.start = () => { if (Net.available()) iceServers().then(serve); };
  /** Annonce mon état : jeu (ou null), et si j'attends encore des joueurs. */
  Dir.report = (g, w) => { if (Dir.me.g === g && Dir.me.w === (w ? 1 : 0)) return; Dir.me = { g, w: w ? 1 : 0 }; if (Dir.up) Dir.up(); };
  GM.Dir = Dir;
  // Onglet fermé : prévenir les autres tout de suite
  addEventListener('pagehide', (e) => { if (!e.persisted) for (const p of peers) try { p.destroy(); } catch (x) { /* déjà fermé */ } });
  GM.Net = Net;
})();
