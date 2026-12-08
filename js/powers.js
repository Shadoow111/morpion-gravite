(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  // target : null (immédiat) | 'token' | 'tokens2' | 'player'
  GM.POWERS = [
    { id: 'swap', icon: '🔄', name: 'Échange', target: 'tokens2',
      desc: "Choisis deux pions de joueurs différents : ils échangent leur couleur." },
    { id: 'bomb', icon: '💣', name: 'Bombe', target: null,
      desc: "Ton prochain lâcher est une bombe. Elle tombe comme un pion puis écarte tout ce qui l'entoure." },
    { id: 'delete', icon: '🧹', name: 'Suppression', target: 'token',
      desc: 'Retire du plateau le pion de ton choix.' },
    { id: 'shield', icon: '🛡️', name: 'Invulnérable', target: null,
      desc: "Pendant 2 tours, les pouvoirs des autres ne t'atteignent pas et les bombes te repoussent beaucoup moins." },
    { id: 'double', icon: '✌️', name: 'Double coup', target: null,
      desc: "Tu joues 2 pions d'affilée ce tour-ci." },
    { id: 'skip', icon: '⏭️', name: 'Passe ton tour', target: 'player',
      desc: 'Le joueur choisi saute son prochain tour.' },
    { id: 'helium', icon: '🎈', name: 'Hélium', target: 'token',
      desc: "Le pion choisi s'envole et pousse ce qui le gêne, si le poids au-dessus le permet, jusqu'à quitter le plateau par le haut." },
    { id: 'bounce', icon: '🏀', name: 'Rebond', target: null,
      desc: 'Le prochain pion de chaque adversaire rebondit.' },
    { id: 'sticky', icon: '🍯', name: 'Collant', target: null,
      desc: "Ton prochain pion se fige dès qu'il touche un autre pion ou le fond, et reste collant toute la partie : tout pion qui le touche y reste collé." },
    { id: 'preview', icon: '👻', name: 'Pion fantôme', target: null,
      desc: 'Ce tour-ci, clic droit (ou touche S) pour simuler ton lâcher et voir où le pion atterrira, bonus et malus compris.' },
    { id: 'grow', icon: '🍔', name: 'Gros pion', target: null,
      desc: 'Ton prochain pion est 1,5 fois plus grand.' },
    { id: 'shrink', icon: '🤏', name: 'Rétrécir', target: 'player',
      desc: 'Le prochain pion du joueur choisi est deux fois plus petit.' },
    { id: 'zoomout', icon: '🔭', name: 'Dézoom', target: null,
      desc: 'Pendant un tour, les autres voient le plateau dézoomé au maximum.' },
    { id: 'nausea', icon: '🤢', name: 'Nausée', target: null,
      desc: 'Pendant un tour, le plateau ondule et se déforme chez les autres.' },
    { id: 'dark', icon: '🌑', name: 'Ténèbres', target: null,
      desc: "Pendant un tour, les autres ne voient plus que la lueur autour des pions." },
    { id: 'colorblind', icon: '🎨', name: 'Daltonien', target: 'player',
      desc: 'Pendant un tour, le joueur choisi voit tous les pions avec une couleur et un logo au hasard. Les positions ne changent pas.' },
  ];
  GM.POWER = {};
  for (const p of GM.POWERS) GM.POWER[p.id] = p;

  GM.COLORS = ['#FF4D6D', '#2EC4FF', '#FFC53D', '#2BD98A', '#A970FF', '#FF7A1A', '#F5F7FF', '#FF6FD8'];
  GM.SYMBOLS = ['x', 'o', 'tri', 'sq', 'dia', 'star', 'plus', 'heart'];

  // Conseils selon le nombre de joueurs (1 = contre un bot)
  GM.RECO = {
    1: { cols: 8, rows: 6, win: 5 }, 2: { cols: 8, rows: 6, win: 5 }, 3: { cols: 10, rows: 7, win: 5 },
    4: { cols: 12, rows: 8, win: 5 }, 5: { cols: 13, rows: 9, win: 4 }, 6: { cols: 15, rows: 10, win: 4 },
    7: { cols: 17, rows: 11, win: 4 }, 8: { cols: 18, rows: 12, win: 4 },
  };
})();
