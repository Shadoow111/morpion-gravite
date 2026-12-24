/* « Belek à la corde » : un faux jeu. La tuile de l'accueil ouvre seulement une liste de blagues, dans le désordre. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), esc = (s) => GM.U.esc(s);
  // Affichées dans un ordre tiré au sort à chaque ouverture : chaque blague doit se comprendre seule
  const BLAGUES = [
    'Le coiffeur a demandé : « Je te fais quoi derrière ? » Réponse : « Fais au plus simple. » Le coiffeur a sorti une règle.',
    'Une nuque tellement droite que les maçons viennent vérifier leur niveau dessus.',
    'De face, c’est Florent. De dos, c’est un Playmobil.',
    'Ce n’est pas une coupe de cheveux, c’est une étagère.',
    'Le coiffeur n’a pas coupé, il a rogné. Comme une photo.',
    'Quand Florent tourne la tête, on entend une équerre pleurer.',
    'Il a demandé un dégradé. Il a eu un dégradant.',
    'Cette coupe a un début, et surtout une fin. Très nette. Trop nette.',
    'Même Minecraft trouve que ça manque d’arrondis.',
    'Les profs de maths montrent sa nuque pour expliquer la droite. Les profs d’histoire, pour expliquer la guillotine.',
    'Le coiffeur de Florent est très pieux : il coupe les yeux fermés.',
    '15 € la coupe. À ce prix-là, il y avait de très belles casquettes.',
    'Ses cheveux ont signé un accord de frontière avec son cou.',
    'Pourquoi Florent porte-t-il une capuche en plein mois d’août ? Par politesse.',
    'Entré chez le coiffeur, ressorti de chez le menuisier.',
    'Une coupe tirée au cordeau. Le cordeau a porté plainte.',
    'Le vent souffle, pas un cheveu ne bouge. Le vent s’excuse.',
    'Avis laissé sur le salon : « Coupe franche. »',
    'À l’arrière, c’est tellement carré que ça a quatre angles et un loyer.',
    'Quelle est la différence entre la nuque de Florent et l’horizon ? L’horizon est un peu courbé.',
    'Le coiffeur a tendu le miroir pour montrer l’arrière. Le miroir a demandé à rentrer chez lui.',
    'Belek quand il se retourne : ça coupe.',
    'Sa copine lui a dit : « C’est moi ou GTA VI. » Il a demandé si elle avait un mode en ligne.',
    'Florent a passé plus de temps à attendre GTA VI qu’à répondre aux messages de sa copine.',
    'L’anniversaire de couple ? Aucune idée. La date de sortie de GTA VI ? Au jour près, avec l’heure.',
    'Elle voulait un week-end en amoureux au soleil. Il l’a emmenée à Vice City. Enfin, il y est allé. Tout seul.',
    '« Tu ne me regardes plus. — Attends, je suis en mission. »',
    'Dans GTA VI, Florent conduit, il travaille et il sort de chez lui. Sa copine aimerait beaucoup rencontrer ce garçon.',
    'Elle est partie il y a trois jours. Il croit que c’est une cinématique.',
    'Cinq étoiles de recherche dans GTA VI. Dans la vraie vie, plus personne ne le recherche.',
    'Son personnage de GTA VI va chez le coiffeur toutes les semaines. Il aurait dû lui demander l’adresse.',
    'Même les passants de GTA VI changent de trottoir quand ils voient cette nuque.',
    'Comment s’appelle le maire de Brest ? Jean. J’emmerde Brest.',
    'Pourquoi ne faut-il jamais brusquer une solution sursaturée en sulfate de sodium ? Parce qu’elle précipite tout.',
    'Que dit une corde à une autre corde ? « Fais un nœud, on parle de la coupe de Florent. »',
    'Pourquoi la corde a-t-elle quitté le salon de coiffure ? Elle en avait assez qu’on la prenne pour modèle.',
    'Un coiffeur, une règle et un niveau à bulle entrent dans un bar. C’est Florent qui ressort avec cette coupe.',
    'Au départ, « Belek à la corde » était un vrai jeu, créé par Florent. Enfin, « jeu »… Enfin, « créé »…',
    'Le jeu « Belek à la corde » avait un seul niveau : réussir à le lancer. Personne ne l’a fini.',
    'Configuration requise pour « Belek à la corde » : 8 Go de RAM, Windows 10 et un miracle.',
    'Dans « Belek à la corde », il fallait faire attention à la corde. Il fallait surtout faire attention au code.',
    'Le jeu de Florent n’avait aucun bug. Pour avoir un bug, il faut d’abord que ça démarre.',
    '« Belek à la corde » tournait à 60 images par seconde. Soixante fois la même.',
    'Le seul truc qui marche droit chez lui, c’est la nuque. Le jeu, lui, n’a jamais marché.',
    'Bande-annonce de « Belek à la corde » : un écran noir, puis « Ne répond pas ». C’était aussi la version finale.',
    'GTA VI a mis treize ans à sortir. « Belek à la corde » attend toujours, mais lui, personne ne l’attend.',
    'Il a envoyé « Belek à la corde » à ses amis pour le tester. Il leur reste l’icône, et lui, il lui reste deux amis.',
    'Pourquoi le jeu s’appelait-il « Belek » ? C’était le message d’avertissement.',
    'Florent a corrigé une erreur dans « Belek à la corde ». Les quarante-six autres lui ont fait une haie d’honneur.',
    'La corde du jeu devait être animée. Finalement, c’était un trait. Bien droit, comme sa nuque.',
    'Record du monde de « Belek à la corde » : 0 point. Record partagé par tous les joueurs.',
    '« Ça marche sur mon PC », disait Florent. On a vérifié sur son PC.',
    'Note des joueurs pour « Belek à la corde » : cinq étoiles. Ce sont celles qu’on voit quand on se tape la tête contre l’écran.',
    'Le meilleur moment de « Belek à la corde », c’était la désinstallation. Très fluide, rien à redire.',
    'Le code de « Belek à la corde » et sa coupe ont un point commun : tout s’arrête d’un coup, sans prévenir.',
    'Ici, « Belek à la corde » n’est qu’une liste de blagues. C’est déjà la version la plus jouable à ce jour.',
  ];
  const melanger = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // Une corde torsadée, avec son nœud et ses bouts effilochés
  const brin = (d) => `<path d="${d}" stroke="#5b3514" stroke-width="19"/><path d="${d}" stroke="#d9a55c" stroke-width="14"/><path d="${d}" stroke="#a06a2c" stroke-width="14" stroke-dasharray="2.5 6"/><path d="${d}" stroke="#f3d08f" stroke-width="3" stroke-dasharray="5 3.5" stroke-dashoffset="3"/>`;
  const effile = (x, s) => `<g stroke="#d9a55c" stroke-width="2.5"><path d="M${x} 52l${s * 13}-8M${x} 54l${s * 15}-2M${x} 57l${s * 14} 4M${x} 59l${s * 11} 9"/></g>`;
  GM.Belek = {
    nom: 'Belek à la corde', bg: '#2f5d62', blagues: BLAGUES,
    art: `<path d="M0 0h160v90H0z" fill="#2f5d62"/><g fill="none" stroke-linecap="butt" stroke-linejoin="round">${effile(18, -1)}${effile(142, 1)}${brin('M18 56C48 56 60 58 80 42S116 14 92 13S62 26 80 42S112 56 142 56')}</g>`,
    ouvrir() {
      GM.App.openModal(`<div id="belek"><h3>Belek à la corde</h3><p class="hint">Le jeu n’a jamais marché. Il reste les blagues.</p><ul>${melanger(BLAGUES).map((b) => `<li>${esc(b.replace(/ (?=[:;?!»€])|(?<=«) /g, '\u00a0'))}</li>`).join('')}</ul><div class="actions"><button type="button" id="belekOk">J’ai assez ri</button></div></div>`);
      document.getElementById('modalCard').scrollTop = 0; document.getElementById('belekOk').onclick = () => GM.App.closeModal();
    },
  };
})();
