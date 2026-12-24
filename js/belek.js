/* « Belek à la corde » : un faux jeu. Il faut recopier un code de partie avant que la corde ne brûle ; quoi qu'on fasse, c'est un échec. Le code n'ouvre rien. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const LETTRES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', DUREE = 4000; // mêmes caractères qu'un vrai code de partie ; temps en millisecondes
  // Une corde torsadée, avec son nœud et ses bouts effilochés
  const brin = (d) => `<path d="${d}" stroke="#5b3514" stroke-width="19"/><path d="${d}" stroke="#d9a55c" stroke-width="14"/><path d="${d}" stroke="#a06a2c" stroke-width="14" stroke-dasharray="2.5 6"/><path d="${d}" stroke="#f3d08f" stroke-width="3" stroke-dasharray="5 3.5" stroke-dashoffset="3"/>`;
  const effile = (x, s) => `<g stroke="#d9a55c" stroke-width="2.5"><path d="M${x} 52l${s * 13}-8M${x} 54l${s * 15}-2M${x} 57l${s * 14} 4M${x} 59l${s * 11} 9"/></g>`;
  GM.Belek = {
    nom: 'Belek à la corde', bg: '#2f5d62',
    art: `<path d="M0 0h160v90H0z" fill="#2f5d62"/><g fill="none" stroke-linecap="butt" stroke-linejoin="round">${effile(18, -1)}${effile(142, 1)}${brin('M18 56C48 56 60 58 80 42S116 14 92 13S62 26 80 42S112 56 142 56')}</g>`,
    ouvrir() {
      GM.App.openModal(`<div id="belek"><h3>Belek à la corde</h3><p class="hint">Recopie le code avant que la corde ne brûle.</p><output id="belekCode">•••••</output><div id="belekCorde" aria-hidden="true"><i></i></div><form autocomplete="off"><input id="belekQ" maxlength="5" spellcheck="false" autocapitalize="characters" autocomplete="off" enterkeyhint="go" placeholder="Entrez un code de partie" aria-label="Entrez un code de partie" disabled></form><p id="belekFin" role="alert"></p><div class="actions"><button type="button" class="big" id="belekGo">Commencer</button><button type="button" class="ghost" id="belekOk">Fermer</button></div></div>`);
      const $ = (id) => document.getElementById(id), q = $('belekQ'), corde = $('belekCorde').firstChild, go = $('belekGo'), boite = $('belek'); let fin = 0;
      const echec = () => { clearTimeout(fin); fin = 0; if (!boite.isConnected || $('modal').hidden) return; corde.style.width = `${corde.getBoundingClientRect().width}px`; corde.classList.remove('brule'); q.disabled = true; $('belekFin').textContent = 'ÉCHEC'; go.textContent = 'Réessayer'; go.hidden = false; GM.sfx('bad'); };
      go.onclick = () => {
        $('belekCode').textContent = Array.from({ length: 5 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join(''); $('belekFin').textContent = ''; go.hidden = true; q.value = ''; q.disabled = false; q.focus(); // dans le clic : le clavier du téléphone s'ouvre
        corde.style.width = ''; corde.style.animationDuration = `${DUREE}ms`; corde.classList.remove('brule'); void corde.offsetWidth; corde.classList.add('brule'); clearTimeout(fin); fin = setTimeout(echec, DUREE);
      };
      q.oninput = () => { q.value = q.value.toUpperCase(); if (fin && q.value.length === 5) echec(); };
      boite.querySelector('form').onsubmit = (e) => { e.preventDefault(); if (fin && q.value) echec(); };
      $('belekOk').onclick = () => { clearTimeout(fin); fin = 0; GM.App.closeModal(); };
    },
  };
})();
