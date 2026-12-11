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

  const Net = {
    available() { return typeof window.Peer === 'function'; },

    host(h, tries) {
      tries = tries || 0;
      const c = code();
      const peer = new window.Peer(PREFIX + c);
      const conns = new Set();
      const api = {
        code: c, peer, conns,
        send(conn, msg) { try { if (conn.open) conn.send(msg); } catch (e) { /* ignore */ } },
        broadcast(msg, except) { for (const k of conns) if (k !== except) api.send(k, msg); },
        close() { try { peer.destroy(); } catch (e) { /* ignore */ } },
      };
      peer.on('open', () => h.onOpen && h.onOpen(api));
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id' && tries < 5) { peer.destroy(); Net.host(h, tries + 1); return; }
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
      const peer = new window.Peer();
      const api = {
        peer, conn: null,
        send(msg) { try { if (api.conn && api.conn.open) api.conn.send(msg); } catch (e) { /* ignore */ } },
        close() { try { peer.destroy(); } catch (e) { /* ignore */ } },
      };
      peer.on('open', () => {
        const conn = peer.connect(PREFIX + roomCode.trim().toUpperCase(), { reliable: true });
        api.conn = conn;
        conn.on('open', () => { conn.send(Object.assign({ t: 'hello' }, hello)); h.onOpen && h.onOpen(api); });
        conn.on('data', (m) => h.onData && h.onData(m));
        conn.on('close', () => h.onClose && h.onClose());
        conn.on('error', () => h.onClose && h.onClose());
      });
      peer.on('error', (e) => h.onError && h.onError(e));
      return api;
    },
  };

  GM.Net = Net;
})();
