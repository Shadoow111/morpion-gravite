/* « Belek à la corde » : un faux jeu. La tuile de l'accueil ouvre seulement une liste de blagues sur une coupe ratée, droite à l'arrière. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), esc = (s) => GM.U.esc(s);
  const BLAGUES = [
    ['La coupe', [
      'Le coiffeur a demandé à Florent : « Je te fais quoi derrière ? » Il a répondu : « Fais au plus simple. » Le coiffeur a sorti une règle.',
      'La nuque de Florent est tellement droite que les maçons viennent vérifier leur niveau dessus.',
      'De face, c’est Florent. De dos, c’est un Playmobil.',
      'Florent n’a pas une coupe de cheveux, il a une étagère.',
      'Le coiffeur n’a pas coupé les cheveux de Florent, il les a rognés comme une photo.',
      'Quand Florent tourne la tête, on entend une équerre pleurer.',
      'Florent a demandé un dégradé. Il a eu un dégradant.',
      'La coupe de Florent a un début, et surtout une fin. Très nette. Trop nette.',
      'Même Minecraft trouve que Florent manque d’arrondis.',
      'Les profs de maths utilisent Florent pour expliquer la droite. Les profs d’histoire, pour expliquer la guillotine.',
      'Le coiffeur de Florent est très pieux : il coupe les yeux fermés.',
      'Florent a payé 15 € la coupe. À ce prix-là, il aurait pu acheter une casquette.',
      'Les cheveux de Florent ont signé un accord de frontière avec son cou.',
      'Pourquoi Florent porte-t-il une capuche en plein mois d’août ? Par politesse.',
      'Florent est entré chez le coiffeur, il est ressorti de chez le menuisier.',
      'La coupe de Florent est tirée au cordeau. Le cordeau a porté plainte.',
      'Le vent souffle, rien ne bouge sur Florent. Le vent s’excuse.',
      'Florent a laissé un avis sur le salon : « Coupe franche. »',
      'À l’arrière de Florent, c’est tellement carré que ça a quatre angles et un loyer.',
      'Quelle est la différence entre la nuque de Florent et l’horizon ? L’horizon est un peu courbé.',
      'Le coiffeur a tendu à Florent le miroir pour montrer l’arrière. Le miroir a demandé à rentrer chez lui.',
      'Belek quand Florent se retourne : ça coupe.',
    ]],
    ['Florent et GTA VI, une histoire d’amour', [
      'La copine de Florent lui a dit : « C’est moi ou GTA VI. » Il a demandé si elle avait un mode en ligne.',
      'Florent a passé plus de temps à attendre GTA VI qu’à répondre aux messages de sa copine.',
      'Leur anniversaire de couple ? Florent ne sait plus. La date de sortie de GTA VI ? Au jour près, avec l’heure.',
      'Elle voulait un week-end en amoureux au soleil. Florent l’a emmenée à Vice City. Enfin, il y est allé. Tout seul.',
      'Elle lui a dit : « Tu ne me regardes plus. » Florent a répondu : « Attends, je suis en mission. »',
      'Dans GTA VI, Florent conduit, il travaille et il sort de chez lui. Sa copine aimerait beaucoup rencontrer ce garçon.',
      'Elle est partie il y a trois jours. Florent croit que c’est une cinématique.',
      'Florent a cinq étoiles de recherche dans le jeu. Dans la vraie vie, plus personne ne le recherche.',
      'Son personnage va chez le coiffeur toutes les semaines. Florent, visiblement, aurait dû lui demander l’adresse.',
      'Même les passants de GTA VI changent de trottoir quand ils voient la nuque de Florent.',
    ]],
    ['Les classiques', [
      'Comment s’appelle le maire de Brest ? Jean. J’emmerde Brest.',
      'Pourquoi ne faut-il jamais brusquer une solution sursaturée en sulfate de sodium ? Parce qu’elle précipite tout.',
      'Que dit une corde à une autre corde ? « Fais un nœud, on parle de la coupe de Florent. »',
      'Pourquoi la corde a-t-elle quitté le salon de coiffure ? Elle en avait assez qu’on la confonde avec Florent.',
      'Un coiffeur, une règle et un niveau à bulle entrent dans un bar. C’est Florent qui ressort avec cette coupe.',
      'Florent voulait jouer à Belek à la corde. Raté : le jeu, c’était lui.',
    ]],
  ];
  // Une corde torsadée, avec son nœud et ses bouts effilochés
  const brin = (d) => `<path d="${d}" stroke="#5b3514" stroke-width="19"/><path d="${d}" stroke="#d9a55c" stroke-width="14"/><path d="${d}" stroke="#a06a2c" stroke-width="14" stroke-dasharray="2.5 6"/><path d="${d}" stroke="#f3d08f" stroke-width="3" stroke-dasharray="5 3.5" stroke-dashoffset="3"/>`;
  const effile = (x, s) => `<g stroke="#d9a55c" stroke-width="2.5"><path d="M${x} 52l${s * 13}-8M${x} 54l${s * 15}-2M${x} 57l${s * 14} 4M${x} 59l${s * 11} 9"/></g>`;
  GM.Belek = {
    nom: 'Belek à la corde', bg: '#2f5d62', blagues: BLAGUES,
    art: `<path d="M0 0h160v90H0z" fill="#2f5d62"/><g fill="none" stroke-linecap="butt" stroke-linejoin="round">${effile(18, -1)}${effile(142, 1)}${brin('M18 56C48 56 60 58 80 42S116 14 92 13S62 26 80 42S112 56 142 56')}</g>`,
    ouvrir() {
      GM.App.openModal(`<div id="belek"><h3>Belek à la corde</h3><p class="hint">Il n’y a pas de jeu. Il n’y a que Florent, sa coupe droite derrière, et ce qu’on en dit.</p>${BLAGUES.map(([t, l]) => `<h4>${esc(t)}</h4><ul>${l.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`).join('')}<div class="actions"><button type="button" id="belekOk">J’ai assez ri</button></div></div>`);
      document.getElementById('modalCard').scrollTop = 0; document.getElementById('belekOk').onclick = () => GM.App.closeModal();
    },
  };
})();
