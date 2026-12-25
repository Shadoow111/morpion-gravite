/* Contenu rangé dans l'adresse elle-même (carte, mots, profil) : rien n'est déposé sur un serveur. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), T = { carte: 1, mots: 1, profil: 1 };
  const flux = async (F, x) => new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new F('deflate-raw'))).arrayBuffer());
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const oct = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  GM.Lien = {
    /** Adresse complète. « z » : comprimé, « j » : tel quel (vieux navigateurs). */
    async faire(type, o) { const t = new TextEncoder().encode(typeof o === 'string' ? o : JSON.stringify(o)); return `${location.origin}${location.pathname}#${type}=${window.CompressionStream ? 'z' + b64(await flux(CompressionStream, t)) : 'j' + b64(t)}`; },
    /** Contenu d'une adresse (ou de ce qui suit le #) : { type, texte }, ou null. */
    async lire(url) {
      const m = /#(carte|mots|profil)=([zj])([\w-]+)/.exec(String(url || '')); if (!m || !T[m[1]] || m[3].length > 400000) return null;
      try { const u = oct(m[3]), d = m[2] === 'z' ? await flux(DecompressionStream, u) : u; return d.length > 2e6 ? null : { type: m[1], texte: new TextDecoder().decode(d) }; } catch (e) { return null; }
    },
  };
})();
