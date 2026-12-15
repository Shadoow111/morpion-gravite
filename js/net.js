/* Jeu en ligne pair-à-pair via PeerJS : l'hôte fait tourner la partie, les invités envoient leurs actions. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const PREFIX = 'morpion-gravite-v1-';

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

  const Net = {
    hasRelay: false,
    available() { return typeof window.Peer === 'function'; },
    prepare() { return iceServers(); },

    host(h, tries, servers) {
      if (!servers) {
        // On attend la liste des relais (au plus 4 s) ; l'objet renvoyé est rempli dès qu'elle arrive.
        const api = { code: null, peer: null, conns: new Set(), closed: false, send() {}, broadcast() {}, close() { api.closed = true; if (api.inner) api.inner.close(); } };
        iceServers().then((sv) => { if (!api.closed) api.inner = Net.host(h, tries, sv); });
        return api;
      }
      tries = tries || 0;
      const c = code();
      const peer = new window.Peer(PREFIX + c, peerOpts(servers));
      const conns = new Set();
      const api = {
        code: c, peer, conns,
        send(conn, msg) { try { if (conn.open) conn.send(msg); } catch (e) { /* ignore */ } },
        broadcast(msg, except) { for (const k of conns) if (k !== except) api.send(k, msg); },
        close() { try { peer.destroy(); } catch (e) { /* ignore */ } },
      };
      peer.on('open', () => h.onOpen && h.onOpen(api));
      peer.on('error', (e) => {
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
        close() { api.closed = true; try { if (api.peer) api.peer.destroy(); } catch (e) { /* ignore */ } },
      };
      iceServers().then((servers) => {
      if (api.closed) return;
      const peer = (api.peer = new window.Peer(peerOpts(servers)));
      peer.on('open', () => {
        api.signaled = true; // le serveur de mise en relation répond : seul le lien direct peut encore bloquer
        const conn = peer.connect(PREFIX + roomCode.trim().toUpperCase(), { reliable: true });
        api.conn = conn;
        conn.on('open', () => { conn.send(Object.assign({ t: 'hello' }, hello)); h.onOpen && h.onOpen(api); });
        conn.on('data', (m) => h.onData && h.onData(m));
        conn.on('close', () => h.onClose && h.onClose());
        conn.on('error', () => h.onClose && h.onClose());
      });
      peer.on('error', (e) => h.onError && h.onError(e));
      });
      return api;
    },
  };

  GM.Net = Net;
})();
