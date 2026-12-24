/* « Belek à la corde » : un faux jeu. La tuile de l'accueil ouvre seulement une liste de blagues sur une coupe ratée, droite à l'arrière. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), esc = (s) => GM.U.esc(s);
  const BLAGUES = [
    ['La coupe', [
      'Son coiffeur lui a demandé : « Je te fais quoi derrière ? » Il a répondu : « Fais au plus simple. » Le coiffeur a sorti une règle.',
      'Sa nuque est tellement droite que les maçons viennent vérifier leur niveau dessus.',
      'De face, c’est lui. De dos, c’est un Playmobil.',
      'Il n’a pas une coupe de cheveux, il a une étagère.',
      'Le coiffeur n’a pas coupé ses cheveux, il les a rognés comme une photo.',
      'Quand il tourne la tête, on entend une équerre pleurer.',
      'Il a demandé un dégradé. Il a eu un dégradant.',
      'Sa coupe a un début, et surtout une fin. Très nette. Trop nette.',
      'Même Minecraft trouve que ça manque d’arrondis.',
      'Les profs de maths l’utilisent pour expliquer la droite. Les profs d’histoire, pour expliquer la guillotine.',
      'Son coiffeur est très pieux : il coupe les yeux fermés.',
      'Il a payé 15 € la coupe. À ce prix-là, il aurait pu acheter une casquette.',
      'On dirait que ses cheveux ont signé un accord de frontière avec son cou.',
      'Pourquoi porte-t-il une capuche en plein mois d’août ? Par politesse.',
      'Il est entré chez le coiffeur, il est ressorti de chez le menuisier.',
      'Sa coupe est tirée au cordeau. Le cordeau a porté plainte.',
      'Le vent souffle, rien ne bouge. Le vent s’excuse.',
      'Il a laissé un avis sur le salon : « Coupe franche. »',
      'À l’arrière, c’est tellement carré que ça a quatre angles et un loyer.',
      'Quelle est la différence entre sa nuque et l’horizon ? L’horizon est un peu courbé.',
      'Le coiffeur lui a tendu le miroir pour montrer l’arrière. Le miroir a demandé à rentrer chez lui.',
      'Belek quand il se retourne : ça coupe.',
    ]],
    ['GTA VI, l’amour de sa vie', [
      'Sa copine lui a dit : « C’est moi ou GTA VI. » Il a demandé si elle avait un mode en ligne.',
      'Il a passé plus de temps à attendre GTA VI qu’à répondre à ses messages.',
      'Leur anniversaire de couple ? Il ne sait plus. La date de sortie de GTA VI ? Au jour près, avec l’heure.',
      'Elle voulait un week-end en amoureux au soleil. Il l’a emmenée à Vice City. Enfin, il y est allé. Tout seul.',
      'Elle lui a dit : « Tu ne me regardes plus. » Il a répondu : « Attends, je suis en mission. »',
      'Dans GTA VI, il conduit, il travaille et il sort de chez lui. Sa copine aimerait beaucoup rencontrer ce garçon.',
      'Elle est partie il y a trois jours. Il croit que c’est une cinématique.',
      'Il a cinq étoiles de recherche dans le jeu. Dans la vraie vie, plus personne ne le recherche.',
      'Son personnage va chez le coiffeur toutes les semaines. Lui, visiblement, non.',
      'Même les passants de GTA VI changent de trottoir quand ils voient sa nuque.',
    ]],
    ['Les classiques', [
      'Comment s’appelle le maire de Brest ? Jean. J’emmerde Brest.',
      'Sa coupe, c’est une solution sursaturée en sulfate de sodium : tant que personne n’y touche, ça tient. Au moindre contact, tout se fige en un seul bloc.',
      'Que dit une solution sursaturée en sulfate de sodium en voyant sa nuque ? « Et c’est moi qui précipite les choses ? »',
      'Que dit une corde à une autre corde ? « Fais un nœud, on parle de sa coupe. »',
      'Pourquoi la corde a-t-elle quitté le salon de coiffure ? Elle en avait assez qu’on la confonde avec le client.',
      'Un coiffeur, une règle et un niveau à bulle entrent dans un bar. Lui, il sort avec cette coupe.',
      'Il voulait jouer à Belek à la corde. Raté : le jeu, c’était lui.',
    ]],
  ];
  // Une corde torsadée, avec son nœud et ses bouts effilochés
  const brin = (d) => `<path d="${d}" stroke="#5b3514" stroke-width="19"/><path d="${d}" stroke="#d9a55c" stroke-width="14"/><path d="${d}" stroke="#a06a2c" stroke-width="14" stroke-dasharray="2.5 6"/><path d="${d}" stroke="#f3d08f" stroke-width="3" stroke-dasharray="5 3.5" stroke-dashoffset="3"/>`;
  const effile = (x, s) => `<g stroke="#d9a55c" stroke-width="2.5"><path d="M${x} 52l${s * 13}-8M${x} 54l${s * 15}-2M${x} 57l${s * 14} 4M${x} 59l${s * 11} 9"/></g>`;
  GM.Belek = {
    nom: 'Belek à la corde', bg: '#2f5d62', blagues: BLAGUES,
    art: `<path d="M0 0h160v90H0z" fill="#2f5d62"/><g fill="none" stroke-linecap="butt" stroke-linejoin="round">${effile(18, -1)}${effile(142, 1)}${brin('M18 56C48 56 60 58 80 42S116 14 92 13S62 26 80 42S112 56 142 56')}</g>`,
    ouvrir() {
      GM.App.openModal(`<div id="belek"><h3>Belek à la corde</h3><p class="hint">Il n’y a pas de jeu. Il n’y a qu’une coupe de cheveux, droite derrière, et ce qu’on en dit.</p>${BLAGUES.map(([t, l]) => `<h4>${esc(t)}</h4><ul>${l.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`).join('')}<div class="actions"><button type="button" id="belekOk">J’ai assez ri</button></div></div>`);
      document.getElementById('modalCard').scrollTop = 0; document.getElementById('belekOk').onclick = () => GM.App.closeModal();
    },
  };
})();
