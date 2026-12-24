# Qui me connaît ?

Jeu de soirée : une vedette répond à des questions sur sa vie, les autres démêlent le vrai du faux, chacun sur son téléphone.

Jouer : https://erwanlimou-glitch.github.io/qui-me-connait/

- `index.html` : la page et son style
- `jeu.js` : le jeu et la connexion entre téléphones
- `questions.js` : les questions et les idées de questions libres, à modifier ou compléter
- `mqtt.min.js`, `qrcode.js`, `*.woff2` : bibliothèques et polices libres

Le dépôt ne contient aucun prénom ni aucune réponse. Pendant une partie, les échanges sont chiffrés avec le code de la partie, passent par des relais publics gratuits (EMQX, shiftr.io et HiveMQ), qui ne les conservent pas. Chaque téléphone garde sa partie en mémoire dans son navigateur.
