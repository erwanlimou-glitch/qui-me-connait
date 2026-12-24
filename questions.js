/* Banque de questions.
   [question posée à la vedette, modèle d'affirmation, options]
   {n} = prénom de la vedette, {o} = morceau de phrase de l'option.
   Option : "Libellé|morceau de phrase", ou "Libellé|=phrase complète". */
const BANQUE = [
  // Goûts
  ["Tes vacances idéales ?", "{n} rêve avant tout de vacances {o}.", ["À la mer|à la mer", "À la montagne|à la montagne", "Dans une grande ville|dans une grande ville", "À la campagne|à la campagne"]],
  ["Au petit-déjeuner, tu prends…", "Au petit-déjeuner, {n} prend {o}.", ["Un café|un café", "Un thé|un thé", "Un chocolat chaud|un chocolat chaud", "Rien du tout|={n} saute le petit-déjeuner."]],
  ["À l'apéro, tu te jettes sur…", "À l'apéro, {n} se jette d'abord sur {o}.", ["Les chips|les chips", "La charcuterie|la charcuterie", "Le fromage|le fromage", "Les olives|les olives"]],
  ["Sucré ou salé ?", "Entre le sucré et le salé, {n} choisit {o}.", ["Sucré|le sucré", "Salé|le salé"]],
  ["La cuisson de ton steak ?", "{n} mange son steak {o}.", ["Bleu ou saignant|bleu ou saignant", "À point|à point", "Bien cuit|bien cuit", "Pas de viande pour moi|={n} ne mange pas de viande."]],
  ["Dans une raclette, le plus important ?", "Dans une raclette, {n} tient surtout {o}.", ["Le fromage|au fromage", "La charcuterie|à la charcuterie", "Les patates|aux patates", "L'ambiance|à l'ambiance"]],
  ["Le dessert auquel tu ne résistes pas ?", "{n} ne résiste jamais {o}.", ["Au chocolat|à un dessert au chocolat", "Une tarte aux fruits|à une tarte aux fruits", "Une glace|à une glace", "Une crêpe|à une crêpe"]],
  ["Au moment de trinquer, tu prends…", "Au moment de trinquer, {n} préfère {o}.", ["Du vin|un verre de vin", "Une bière|une bière", "Un cocktail|un cocktail", "Sans alcool|un verre sans alcool"]],
  ["Ton genre de film pour ce soir ?", "Pour une soirée film, {n} choisit {o}.", ["Une comédie|une comédie", "Un policier|un policier", "Un film d'horreur|un film d'horreur", "Un film romantique|un film romantique"]],
  ["En voiture, tu écoutes surtout…", "En voiture, {n} écoute surtout {o}.", ["De la variété française|de la variété française", "Du rock|du rock", "Du rap|du rap", "Les infos ou un podcast|les infos ou un podcast"]],
  ["Ta saison préférée ?", "{n} préfère {o} à toutes les autres saisons.", ["Le printemps|le printemps", "L'été|l'été", "L'automne|l'automne", "L'hiver|l'hiver"]],
  ["Chien ou chat ?", "{n} est plutôt {o}.", ["Chien|chien", "Chat|chat", "Les deux|={n} aime autant les chiens que les chats.", "Ni l'un ni l'autre|={n} ne veut ni chien ni chat."]],
  ["La bête qui te fait le plus peur ?", "La pire des bêtes pour {n} : {o}.", ["Les araignées|les araignées", "Les serpents|les serpents", "Les rats|les rats", "Aucune|={n} n'a peur d'aucune bête."]],
  ["Ton super-pouvoir ?", "Avec un super-pouvoir, {n} choisirait {o}.", ["Voler|de voler", "Devenir invisible|de devenir invisible", "Lire dans les pensées|de lire dans les pensées", "Remonter le temps|de remonter le temps"]],
  ["Bain ou douche ?", "{n} préfère {o}.", ["Un bain|un bon bain à une douche", "Une douche|une douche à un bain"]],
  ["Ton parfum de glace ?", "{n} prend toujours une glace {o}.", ["Vanille|à la vanille", "Chocolat|au chocolat", "Aux fruits|aux fruits", "Caramel|au caramel"]],
  ["En crêperie, tu attends surtout…", "En crêperie, {n} attend surtout {o}.", ["La galette salée|la galette salée", "La crêpe sucrée|la crêpe sucrée", "La bolée de cidre|la bolée de cidre"]],

  // Quotidien
  ["Le matin, tu es comment ?", "Le matin, {n} {o}.", ["En pleine forme|a la forme dès le réveil", "En silence jusqu'au café|ne parle à personne avant son café", "D'une humeur de chien|a une humeur de chien", "Toujours à la bourre|court parce que c'est déjà l'heure"]],
  ["Quand le réveil sonne…", "Quand le réveil sonne, {n} {o}.", ["Je me lève aussitôt|se lève aussitôt", "Je le repousse une fois|repousse l'alarme une seule fois", "Je le repousse cinq fois|repousse l'alarme au moins cinq fois", "J'ai déjà les yeux ouverts|a déjà les yeux ouverts"]],
  ["À un rendez-vous, tu arrives…", "{n} arrive {o} à ses rendez-vous.", ["En avance|en avance", "Pile à l'heure|pile à l'heure", "Avec 10 minutes de retard|avec dix minutes de retard", "Avec une demi-heure de retard|avec une demi-heure de retard"]],
  ["La corvée que tu détestes le plus ?", "De toutes les corvées, {n} déteste surtout {o}.", ["Le repassage|le repassage", "La vaisselle|la vaisselle", "Nettoyer les toilettes|le nettoyage des toilettes", "Les poubelles|les poubelles"]],
  ["Dans ton lit, tu dors…", "{n} dort {o}.", ["Sur le dos|sur le dos", "Sur le ventre|sur le ventre", "Sur le côté|sur le côté", "En étoile|en étoile, et prend toute la place"]],
  ["Ton téléphone, tu le regardes…", "{n} regarde son téléphone {o}.", ["Moins de 20 fois par jour|moins de vingt fois par jour", "Une cinquantaine de fois|une cinquantaine de fois par jour", "Plus de 100 fois|plus de cent fois par jour", "Je n'ose pas compter|=À propos de son téléphone, {n} n'ose même pas compter."]],
  ["Dans ta boîte mail, il y a…", "Dans sa boîte mail, {n} a {o}.", ["Zéro message non lu|zéro message non lu", "Quelques non lus|quelques messages non lus", "Des centaines de non lus|des centaines de messages non lus", "Des milliers de non lus|des milliers de messages non lus"]],
  ["Au volant, tu fais quoi ?", "Au volant, {n} {o}.", ["Je reste zen|garde toujours son calme", "Je râle|râle contre tout le monde", "Je chante|chante à tue-tête", "Je laisse conduire|préfère laisser conduire les autres"]],
  ["En cuisine, tu fais quoi ?", "En cuisine, {n} {o}.", ["Je suis la recette|suit la recette à la lettre", "J'improvise|improvise sans recette", "Je réchauffe|réchauffe surtout des plats tout prêts", "Je mets la table|préfère mettre la table"]],
  ["Ton vendredi soir parfait ?", "Un vendredi soir parfait pour {n} : {o}.", ["Canapé et série|canapé et série", "Un bon restaurant|un bon restaurant", "Une fête entre amis|une fête entre amis", "Au lit à 21 h|au lit à 21 h"]],
  ["Devant un meuble en kit…", "Devant un meuble en kit, {n} {o}.", ["Je lis toute la notice|lit toute la notice", "Je regarde juste les images|se contente des images", "Je fonce sans notice|fonce sans la notice", "J'appelle à l'aide|appelle quelqu'un à l'aide"]],
  ["Dans ton frigo, il y a toujours…", "Dans son frigo, {n} a toujours {o}.", ["Du fromage|du fromage", "Du beurre salé|du beurre salé", "Un pot de sauce entamé|un pot de sauce entamé", "Une bière au frais|une bière au frais"]],
  ["Sous la douche…", "Sous la douche, {n} {o}.", ["Je chante|chante", "Je refais le monde|refait le monde", "Je fais très vite|reste moins de cinq minutes", "Je vide le ballon d'eau chaude|vide le ballon d'eau chaude"]],

  // Caractère
  ["Ton plus gros défaut ?", "{n} se reconnaît surtout un défaut : {o}.", ["La mauvaise foi|la mauvaise foi", "L'impatience|l'impatience", "La gourmandise|la gourmandise", "Le désordre|le désordre"]],
  ["Ta plus grande qualité ?", "{n} se reconnaît surtout une qualité : {o}.", ["L'humour|l'humour", "La générosité|la générosité", "La patience|la patience", "L'écoute|l'écoute"]],
  ["Quand tu perds à un jeu…", "En cas de défaite à un jeu, {n} {o}.", ["Je m'en moque|s'en moque complètement", "Je boude|boude un peu", "Je veux une revanche|exige une revanche", "Je crie à la triche|crie à la triche"]],
  ["Dans une dispute…", "Dans une dispute, {n} {o}.", ["Je hausse le ton|hausse le ton", "Je boude en silence|boude en silence", "Je fais une blague|fait une blague pour détendre l'atmosphère", "Je m'excuse en premier|présente ses excuses en premier"]],
  ["Devant un film triste…", "Devant un film triste, {n} {o}.", ["Je pleure à chaque fois|pleure à chaque fois", "Je cache mes larmes|cache ses larmes", "Rien, pas une larme|ne verse pas une larme", "Je dors avant la fin|dort avant la fin"]],
  ["Avec l'argent, fourmi ou cigale ?", "Avec l'argent, {n} est plutôt {o}.", ["Fourmi, j'économise|fourmi que cigale", "Cigale, je dépense|cigale que fourmi"]],
  ["Avant une grande décision, tu écoutes…", "Avant une grande décision, {n} écoute surtout {o}.", ["Ma tête|sa tête", "Mon cœur|son cœur", "Mes proches|ses proches", "Pile ou face|le hasard, à pile ou face"]],
  ["Quand on te confie un secret…", "Quand on lui confie un secret, {n} {o}.", ["Je ne dis rien, jamais|ne dit jamais rien", "Je le répète à une personne|le répète à une seule personne", "Je finis par gaffer|finit par gaffer", "Je l'oublie aussitôt|l'oublie aussitôt"]],
  ["Dans une fête, on te trouve…", "Dans une fête, on trouve {n} {o}.", ["Sur la piste de danse|sur la piste de danse", "Près du buffet|près du buffet", "En pleine discussion en cuisine|en pleine discussion dans la cuisine", "Déjà à la maison|={n} quitte les fêtes avant tout le monde."]],
  ["Pour préparer un voyage…", "Pour un voyage, {n} {o}.", ["Je planifie chaque journée|planifie chaque journée", "Je réserve l'essentiel|réserve juste l'essentiel", "J'improvise sur place|improvise sur place", "Je suis le programme des autres|suit le programme des autres"]],

  // Et si…
  ["Tu gagnes au Loto. Ton premier achat ?", "Avec le gros lot du Loto, {n} s'offrirait d'abord {o}.", ["Une maison|une maison", "Un tour du monde|un tour du monde", "Une voiture de rêve|une voiture de rêve", "Rien, je place tout|={n} placerait tout son gain du Loto."]],
  ["Sur une île déserte, tu emportes…", "Sur une île déserte, {n} emporterait {o}.", ["Un couteau|un couteau", "Un bon livre|un bon livre", "Mon oreiller|son oreiller", "Une réserve de fromage|une réserve de fromage"]],
  ["Dans ton enfance, tu rêvais de…", "Dans son enfance, {n} rêvait {o}.", ["Soigner les animaux|de soigner les animaux", "Conduire un camion de pompiers|de conduire un camion de pompiers", "Devenir une star|de devenir une star", "Faire la classe|de faire la classe"]],
  ["À l'école, tu étais où ?", "À l'école, {n} {o}.", ["Au premier rang|travaillait au premier rang", "Au fond de la classe|s'amusait au fond de la classe", "Dans la lune|avait la tête dans la lune", "Devant le bureau du directeur|connaissait bien le bureau du directeur"]],
  ["Ta matière préférée à l'école ?", "À l'école, {n} préférait {o}.", ["Les maths|les maths", "Le français|le français", "Le sport|le sport", "La récré|la récré"]],
  ["Tu dois renoncer à une chose. Laquelle ?", "Pour renoncer à une chose, {n} choisirait {o}.", ["Mon téléphone|son téléphone", "Ma voiture|sa voiture", "Le chocolat|le chocolat", "L'apéro|l'apéro"]],
  ["À la retraite, tu te vois…", "À la retraite, {n} se voit {o}.", ["Vivre au soleil|vivre au soleil", "Cultiver mon jardin|cultiver son jardin", "Voyager sans arrêt|voyager sans arrêt", "Comme aujourd'hui|vivre exactement comme aujourd'hui"]],
  ["Tu aimerais dîner avec…", "{n} aimerait dîner avec {o}.", ["Une star de la chanson|une star de la chanson", "Un grand chef|un grand chef", "Un de mes ancêtres|un de ses ancêtres", "Une légende du sport|une légende du sport"]],

  // Noël
  ["Au réveillon, tu attends surtout…", "Au réveillon, {n} attend surtout {o}.", ["Le foie gras|le foie gras", "Les fruits de mer|les fruits de mer", "La bûche|la bûche", "Les cadeaux|les cadeaux"]],
  ["Tes cadeaux de Noël, tu les achètes…", "{n} achète ses cadeaux de Noël {o}.", ["Dès novembre|dès novembre", "Début décembre|début décembre", "La dernière semaine|la dernière semaine", "Le 24 décembre|le 24 décembre"]],
  ["Ta bûche préférée ?", "Côté bûche, {n} préfère {o}.", ["La bûche glacée|la bûche glacée", "La bûche à la crème au beurre|la bûche à la crème au beurre", "La bûche aux fruits|la bûche aux fruits", "Aucune|={n} laisse sa part de bûche aux autres."]],
  ["Pour emballer un cadeau…", "Pour emballer un cadeau, {n} {o}.", ["Je soigne chaque pli|soigne chaque pli", "Je mets du scotch partout|met du scotch partout", "Je le glisse dans un sac|le glisse dans un sac", "Je laisse faire le magasin|laisse faire le magasin"]],
  ["Tu as cru au père Noël jusqu'à…", "{n} a cru au père Noël {o}.", ["5 ans ou moins|jusqu'à cinq ans au plus", "6 ou 7 ans|jusqu'à six ou sept ans", "8 ou 9 ans|jusqu'à huit ou neuf ans", "10 ans ou plus|jusqu'à dix ans au moins"]],
  ["À la télé pour Noël, tu veux…", "À la télé pour Noël, {n} veut voir {o}.", ["Le père Noël est une ordure|« Le père Noël est une ordure »", "Maman, j'ai raté l'avion|« Maman, j'ai raté l'avion »", "Love Actually|« Love Actually »", "Un téléfilm bien kitsch|un téléfilm de Noël bien kitsch"]],
  ["Face à un cadeau raté…", "Face à un cadeau raté, {n} {o}.", ["Je souris et je dis merci|sourit et dit merci", "Ça se voit sur mon visage|ne sait pas cacher sa déception", "Je le revends|le revend aussitôt", "Je demande le ticket de caisse|demande le ticket de caisse"]],
  ["Après le repas de Noël…", "Après le repas de Noël, {n} {o}.", ["Je fais la sieste|fait la sieste", "Je file à la vaisselle|file à la vaisselle", "Je pars en balade|part en balade", "Je sors les jeux|sort les jeux de société"]],
];

/* Questions « Tu as déjà… ? » : [question, suite de « a déjà »] */
const DEJA = [
  ["Tu as déjà fait semblant d'adorer un cadeau ?", "fait semblant d'adorer un cadeau"],
  ["Tu as déjà revendu un cadeau de Noël ?", "revendu un cadeau de Noël"],
  ["Tu as déjà offert à quelqu'un un cadeau que tu avais reçu ?", "refilé à quelqu'un un cadeau reçu d'un autre"],
  ["Tu as déjà inventé une excuse pour éviter un repas de famille ?", "inventé une excuse pour éviter un repas de famille"],
  ["Tu as déjà fait la sieste au travail ?", "fait la sieste au travail"],
  ["Tu as déjà cassé un objet sans jamais l'avouer ?", "cassé un objet en gardant le silence"],
  ["Tu as déjà mangé en cachette pour ne pas partager ?", "mangé en cachette pour ne pas partager"],
  ["Tu as déjà fouillé la maison pour trouver tes cadeaux ?", "fouillé la maison pour trouver ses cadeaux"],
  ["Tu as déjà chanté au karaoké ?", "chanté au karaoké"],
  ["Tu as déjà sauté en parachute ?", "sauté en parachute"],
  ["Tu as déjà envoyé un message à la mauvaise personne ?", "envoyé un message à la mauvaise personne"],
  ["Tu as déjà pleuré devant un dessin animé ?", "pleuré devant un dessin animé"],
  ["Tu as déjà oublié l'anniversaire d'un proche ?", "oublié l'anniversaire d'un proche"],
  ["Tu as déjà porté les mêmes sous-vêtements deux jours de suite ?", "porté les mêmes sous-vêtements deux jours de suite"],
  ["Tu as déjà lu les messages de quelqu'un en cachette ?", "lu les messages de quelqu'un en cachette"],
  ["Tu as déjà eu une amende pour excès de vitesse ?", "eu une amende pour excès de vitesse"],
  ["Tu as déjà fait la fête jusqu'au lever du soleil ?", "fait la fête jusqu'au lever du soleil"],
  ["Tu as déjà laissé accuser quelqu'un à ta place ?", "laissé accuser quelqu'un à sa place"],
  ["Tu as déjà raté un train ou un avion ?", "raté un train ou un avion"],
  ["Tu as déjà mangé un aliment tombé par terre ?", "mangé un aliment tombé par terre"],
  ["Tu as déjà dit « j'arrive » sans avoir quitté la maison ?", "dit « j'arrive » sans avoir quitté la maison"],
  ["Tu as déjà changé la couleur de tes cheveux ?", "changé la couleur de ses cheveux"],
  ["Tu as déjà rencontré une célébrité ?", "rencontré une célébrité"],
  ["Tu as déjà pris un bain de minuit ?", "pris un bain de minuit"],
];
for (const [q, s] of DEJA) BANQUE.push([q, "", ["Oui|={n} a déjà " + s + ".", "Non|={n} n'a jamais " + s + "."]]);

/* Thèmes de la banque, dans l'ordre ci-dessus : [nom, première question du thème] */
const THEMES = [["Goûts", "Tes vacances idéales ?"], ["Quotidien", "Le matin, tu es comment ?"], ["Caractère", "Ton plus gros défaut ?"], ["Et si…", "Tu gagnes au Loto. Ton premier achat ?"], ["Noël", "Au réveillon, tu attends surtout…"], ["Tu as déjà…", DEJA[0][0]]]
  .map(([nom, q]) => ({ nom, de: BANQUE.findIndex(b => b[0] === q) }));
THEMES.forEach((t, i) => { t.a = i + 1 < THEMES.length ? THEMES[i + 1].de : BANQUE.length; });

/* Idées de questions libres : la vedette écrit sa vraie réponse et des fausses. */
const LIBRES = [
  "Quel cadeau penses-tu recevoir ce soir ?",
  "Quel cadeau rêves-tu de recevoir ?",
  "Quel cadeau ne veux-tu surtout pas recevoir ?",
  "Quel est le pire cadeau que tu as reçu ?",
  "Quel est le plus beau cadeau que tu as reçu ?",
  "Quel plat attends-tu le plus ce soir ?",
  "Qui ira se coucher en premier ce soir ?",
  "Qui fera la blague la plus nulle ce soir ?",
  "Quelle résolution ne tiendras-tu pas l'an prochain ?",
  "Quel était ton surnom dans l'enfance ?",
  "Quelle est ta plus grosse bêtise d'enfance ?",
  "Qui était ton idole à 15 ans ?",
  "Quel a été ton premier petit boulot ?",
  "Quel métier aurais-tu aimé faire ?",
  "Quelle est ta plus grande honte ?",
  "Quelle est ta plus grande peur ?",
  "Quelle chanson écoutes-tu en cachette ?",
  "Quel est ton plat préféré ?",
  "Quel aliment refuses-tu de manger ?",
  "Quel pays rêves-tu de visiter ?",
  "Quel est ton talent caché ?",
  "Quelle habitude des autres t'énerve le plus ?",
  "Quel est le dernier mensonge que tu as dit ?",
  "Que ferais-tu demain avec 10 000 € ?",
];
