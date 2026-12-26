/* Tournoi : quels jeux proposer selon le nombre de joueurs, et combien de points donne chaque place. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), PTS = [10, 7, 5, 3, 2, 1], COOP = ['coop', 'infini'];
  GM.Tournoi = {
    NB: 5,
    /** Modes jouables à n, sans les modes sans fin ni ceux où tout le monde gagne ensemble. */
    modes: (g, n) => g.modes.filter((m) => !m.endless && !COOP.includes(m.v) && (m.n ? m.n === n : n >= g.min && n <= g.max)),
    jeux: (n) => GM.GAMES.filter((g) => (g.special ? n >= 2 && n <= g.max : GM.Tournoi.modes(g, n).length)),
    /** Points de chaque joueur. ov : fin de partie, sc : scores, P : joueurs. Les ex æquo ont les mêmes points. */
    points(def, cfg, P, sc, ov) {
      const s = def.low ? -1 : 1, T = cfg.teams && !cfg.teams.some((t) => t.cap || t.capK) ? cfg.teams : null, val = (i) => (T ? s * P.reduce((a, p, j) => a + (p.team === P[i].team ? sc[j] : 0), 0) : s * sc[i] - (P[i].out ? 1e9 : 0)); // éliminé : derrière ceux qui restent, puis au score
      const V = P.map((_, i) => val(i)); let rang = V.map((v) => new Set(T ? P.map((p, j) => (V[j] > v ? p.team : -1)).filter((t) => t >= 0) : V.map((x, j) => (x > v ? j : -1)).filter((j) => j >= 0)).size);
      // jeu sans score : le vainqueur est nommé dans l'annonce de fin
      if (new Set(V).size === 1 && ov) { const w = P.map((p, i) => i).filter((i) => ov.t.includes(P[i].name)).sort((a, b) => P[b].name.length - P[a].name.length)[0]; if (w !== undefined && !/égalité|nulle/i.test(ov.t)) rang = P.map((_, i) => (i === w ? 0 : 1)); }
      return rang.map((k, i) => PTS[Math.min(k, PTS.length - 1)]);
    },
    /** Le joueur i a-t-il gagné ? (compteur de victoires du profil) */
    gagne(def, cfg, P, sc, ov, i) {
      const N = (t) => ` ${GM.U.norm(t)} `, t = String(ov.t), fin = N(t.split(' : ').pop()), tout = N(t); if (/égalité|match nul/i.test(t)) return false;
      if (cfg.mode === 'infini') return false; // sans fin : un record, pas de victoire
      if (cfg.mode === 'coop') return /réussie|repoussée/.test(t) || +(/(\d+) étoile/.exec(t) || [])[1] > 0;
      if (cfg.teams) { const nom = (x) => cfg.teams.findIndex((T) => x.includes(` ${GM.U.norm(T.n)} `)), k = nom(fin) >= 0 ? nom(fin) : nom(tout); if (k >= 0) return P[i].team === k; }
      const p = GM.Tournoi.points(def, cfg, P, sc, ov), m = Math.max(...p); return p[i] === m && p.some((x) => x < m);
    },
  };
})();
