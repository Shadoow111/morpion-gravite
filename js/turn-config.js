/*
 * Serveurs de relais (TURN) pour jouer derrière un réseau filtrant (eduroam, réseaux d'école ou d'entreprise).
 *
 * Sans relais, deux navigateurs doivent se joindre en direct : ça marche sur une box classique,
 * mais eduroam et beaucoup de réseaux d'établissement bloquent ces connexions directes.
 * Un serveur TURN joint par le port 443 (comme un site web normal) passe presque partout.
 *
 * Deux façons de le configurer (une seule suffit) :
 *  1. METERED_URL : l'adresse « TURN credentials API » fournie par metered.ca (offre gratuite),
 *     de la forme https://<ton-app>.metered.live/api/v1/turn/credentials?apiKey=<clé>
 *  2. SERVERS : une liste fixe, par ex. celle donnée par ExpressTURN ou un autre fournisseur :
 *     [{ urls: 'turns:relay.exemple.com:443?transport=tcp', username: '…', credential: '…' }]
 *
 * Si rien n'est rempli, le jeu marche comme avant (connexion directe uniquement).
 */
window.GM = window.GM || {};
window.GM.TURN = {
  METERED_URL: '',
  SERVERS: [],
};
