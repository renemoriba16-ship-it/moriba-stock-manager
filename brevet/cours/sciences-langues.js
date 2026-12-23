MATIERES.push({ id: 'physique', nom: 'Physique-Chimie', long: 'Physique-Chimie', coul: '#ea6a14', chap: [
{ id: 'atomes-ions-ph', t: 'Atomes, ions et pH', min: 30, fig: 'ph', but: 'Décrire un atome et un ion, identifier un ion par un test, et classer une solution grâce à son pH.',
 c: [
 ['L’atome', `<p>Un atome est formé d’un <b>noyau</b> (protons, chargés +, et neutrons, neutres) et d’<b>électrons</b>, chargés −, qui se déplacent autour. Il a autant d’électrons que de protons : il est <b>électriquement neutre</b>. Le <b>numéro atomique Z</b> est le nombre de protons.</p><p>Le noyau est environ 100 000 fois plus petit que l’atome, mais il contient presque toute sa masse.</p>`],
 ['L’ion', `<p>Un ion est un atome (ou un groupe d’atomes) qui a <b>gagné ou perdu des électrons</b>.</p><ul><li>Perte d’électrons : ion positif, ou <b>cation</b>. Na⁺ a perdu 1 électron, Cu²⁺ en a perdu 2.</li><li>Gain d’électrons : ion négatif, ou <b>anion</b>. Cl⁻ a gagné 1 électron.</li></ul>`],
 ['Reconnaître les ions', `<p>Avec de la soude (hydroxyde de sodium), certains ions forment un précipité coloré :</p><ul><li>Cu²⁺ : <b>bleu</b></li><li>Fe²⁺ : <b>vert</b></li><li>Fe³⁺ : <b>rouille</b></li><li>Zn²⁺ : <b>blanc</b></li></ul><p>L’ion chlorure Cl⁻ donne un précipité blanc avec le <b>nitrate d’argent</b>, qui noircit à la lumière.</p>`],
 ['Le pH', `<p>Le pH va de 0 à 14. <b>Acide</b> : pH &lt; 7, les ions H⁺ sont majoritaires. <b>Neutre</b> : pH = 7. <b>Basique</b> : pH &gt; 7, les ions HO⁻ sont majoritaires. Quand on dilue une solution acide, son pH <b>augmente</b> vers 7.</p><p>Quand un acide attaque un métal comme le fer ou le zinc, il se forme du <b>dihydrogène</b> H₂, qui « détone » près d’une flamme.</p>`]],
 ex: [`L’atome d’aluminium a pour numéro atomique Z = 13. Combien d’électrons possède l’ion Al³⁺ ?`, [`L’atome a 13 protons, donc 13 électrons.`, `3+ signifie qu’il a perdu 3 électrons.`, `13 − 3 = <b>10 électrons</b>. Le noyau, lui, garde ses 13 protons.`]],
 piege: `Un ion positif a <b>perdu</b> des électrons : il ne gagne jamais de protons. Le noyau ne change pas lors d’une transformation chimique.`,
 cartes: [['Que représente Z ?', 'Le nombre de protons du noyau.'], ['Cation ou anion ?', 'Cation : positif (électrons perdus). Anion : négatif (électrons gagnés).'], ['Précipité rouille avec la soude', 'Ion fer III, Fe³⁺.'], ['pH d’une solution acide', 'Inférieur à 7.'], ['Test du dihydrogène', 'Il détone en présence d’une flamme.']],
 quiz: [
 ['Un atome de carbone (Z = 6) possède…', ['6 protons et 6 électrons', '6 protons et 12 électrons', '12 protons', '3 protons et 3 électrons'], 'L’atome est neutre : autant de protons que d’électrons.'],
 ['L’ion Cl⁻ est un atome de chlore qui a…', ['gagné un électron', 'perdu un électron', 'gagné un proton', 'perdu un neutron'], 'Une charge négative en plus.'],
 ['Une solution de pH 3 est…', ['acide', 'basique', 'neutre', 'salée'], 'pH inférieur à 7.'],
 ['Un précipité bleu avec la soude révèle…', ['Cu²⁺', 'Fe²⁺', 'Fe³⁺', 'Cl⁻'], 'C’est l’ion cuivre II.'],
 ['On ajoute de l’eau à une solution de pH 2. Son pH…', ['augmente en se rapprochant de 7', 'diminue', 'devient 14', 'devient basique'], 'Diluer rend moins acide, mais jamais basique.']] },
{ id: 'energie-mouvement', t: 'Mouvement et énergies', min: 30, fig: 'ec', but: 'Calculer une vitesse et une énergie cinétique, et expliquer les conversions d’énergie d’un objet en mouvement.',
 c: [
 ['Décrire un mouvement', `<p>Un mouvement dépend du <b>référentiel</b>, l’objet par rapport auquel on l’étudie. On le décrit par sa <b>trajectoire</b> (rectiligne, circulaire, curviligne) et sa <b>vitesse</b> (uniforme si constante, accéléré, ralenti).</p><p class="f">v = ${F('d', 't')}</p><p>Pour passer des km/h aux m/s, on divise par 3,6.</p>`],
 ['L’énergie cinétique', `<p>C’est l’énergie que possède un objet parce qu’il bouge :</p><p class="f">Ec = ${F(1, 2)} × m × v²</p><p>Ec en joules (J), m en kg, <b>v en m/s</b>. Si la vitesse double, l’énergie est multipliée par <b>quatre</b> : voilà pourquoi la vitesse est si dangereuse sur la route.</p>`],
 ['Les conversions', `<p>L’<b>énergie potentielle de pesanteur</b> dépend de l’altitude. Quand un objet tombe, elle se convertit en énergie cinétique. Leur somme est l’<b>énergie mécanique</b> ; elle se conserve si les frottements sont négligeables. Sinon, une partie devient de l’énergie thermique.</p>`],
 ['Poids et masse', `<p class="f">P = m × g</p><p>P en newtons (N), m en kg, g ≈ 9,8 N/kg sur Terre. La <b>masse</b> ne change pas d’un astre à l’autre ; le <b>poids</b>, si.</p>`]],
 ex: [`Calcule l’énergie cinétique d’une voiture de 1 000 kg qui roule à 72 km/h.`, [`Conversion : 72 ÷ 3,6 = 20 m/s`, `Ec = ½ × 1 000 × 20²`, `Ec = 500 × 400 = <b>200 000 J</b>, soit 200 kJ`]],
 piege: `Convertis toujours la vitesse en m/s <b>avant</b> de la mettre au carré.`,
 cartes: [['Formule de l’énergie cinétique', 'Ec = ½ × m × v²'], ['De km/h à m/s', 'On divise par 3,6.'], ['Relation entre poids et masse', 'P = m × g'], ['La vitesse triple : que devient Ec ?', 'Elle est multipliée par 9.']],
 quiz: [
 ['90 km/h correspondent à…', ['25 m/s', '324 m/s', '9 m/s', '36 m/s'], '90 ÷ 3,6 = 25.'],
 ['Un vélo et son cycliste (80 kg) roulent à 5 m/s. Ec = ?', ['1 000 J', '200 J', '2 000 J', '400 J'], '½ × 80 × 25 = 1 000 J.'],
 ['Si la vitesse double, l’énergie cinétique est…', ['multipliée par 4', 'multipliée par 2', 'divisée par 2', 'inchangée'], 'La vitesse est au carré dans la formule.'],
 ['Un ballon tombe. Son énergie potentielle…', ['diminue', 'augmente', 'reste constante', 'devient négative'], 'Son altitude baisse, elle se convertit en énergie cinétique.'],
 ['Sur la Lune, un astronaute a…', ['la même masse et un poids plus faible', 'une masse plus faible', 'le même poids', 'une masse nulle'], 'g vaut environ 1,6 N/kg sur la Lune.']] },
{ id: 'electricite', t: 'Puissance et énergie électriques', min: 25, but: 'Utiliser P = U × I, E = P × t et la loi d’Ohm dans des situations du quotidien.',
 c: [
 ['Tension, intensité, résistance', `<ul><li><b>Tension U</b>, en volts (V), mesurée par un voltmètre branché en <b>dérivation</b>.</li><li><b>Intensité I</b>, en ampères (A), mesurée par un ampèremètre branché en <b>série</b>.</li><li><b>Loi d’Ohm</b> pour une résistance : <b>U = R × I</b>, avec R en ohms (Ω).</li></ul>`],
 ['La puissance', `<p class="f">P = U × I</p><p>P est en watts (W). La puissance nominale est celle qu’un appareil reçoit en fonctionnement normal ; elle est écrite sur son étiquette.</p>`],
 ['L’énergie', `<p class="f">E = P × t</p><p>Avec P en W et t en secondes, E est en <b>joules</b>. Avec P en kW et t en heures, E est en <b>kilowattheures</b> (kWh), l’unité des factures. 1 kWh = 3 600 000 J.</p>`],
 ['La sécurité', `<p>Trop d’appareils sur une multiprise : l’intensité dépasse la limite, les fils chauffent et un incendie peut éclater. Le <b>fusible</b> ou le <b>disjoncteur</b> coupe alors le circuit.</p>`]],
 ex: [`Un four de 2 000 W fonctionne 1 h 30. Calcule l’énergie en kWh, puis le coût à 0,25 € le kWh.`, [`2 000 W = 2 kW et 1 h 30 = 1,5 h`, `E = 2 × 1,5 = <b>3 kWh</b>`, `Coût : 3 × 0,25 = <b>0,75 €</b>`]],
 piege: `1 h 30 n’est pas 1,30 h : 30 minutes font une demi-heure, donc 1,5 h.`,
 cartes: [['Formule de la puissance électrique', 'P = U × I'], ['Formule de l’énergie électrique', 'E = P × t'], ['Loi d’Ohm', 'U = R × I'], ['Où brancher l’ampèremètre ?', 'En série.']],
 quiz: [
 ['Une lampe sous 230 V est traversée par 0,1 A. P = ?', ['23 W', '2 300 W', '230 W', '0,23 W'], '230 × 0,1 = 23 W.'],
 ['Un radiateur de 1 500 W chauffe 4 h. E = ?', ['6 kWh', '6 000 kWh', '375 kWh', '1,5 kWh'], '1,5 kW × 4 h = 6 kWh.'],
 ['Une résistance de 50 Ω est parcourue par 0,2 A. U = ?', ['10 V', '250 V', '100 V', '0,004 V'], '50 × 0,2 = 10 V.'],
 ['Un voltmètre se branche…', ['en dérivation', 'en série', 'à la place du générateur', 'sur une seule borne'], 'On le place aux bornes de l’appareil.'],
 ['Quel est le rôle du disjoncteur ?', ['Couper le courant si l’intensité est trop forte', 'Augmenter la tension', 'Mesurer l’énergie', 'Produire du courant'], 'Il protège l’installation.']] },
{ id: 'reactions', t: 'Transformations chimiques et conservation de la masse' }, { id: 'univers', t: 'L’Univers et la gravitation' }, { id: 'forces', t: 'Interactions et forces' }, { id: 'signaux', t: 'Signaux sonores et lumineux' }, { id: 'sources-energie', t: 'Sources et transferts d’énergie' }
]});
MATIERES.push({ id: 'svt', nom: 'SVT', long: 'Sciences de la vie et de la Terre', coul: '#d9437f', chap: [
{ id: 'genetique', t: 'Chromosomes, gènes et hérédité', min: 30, but: 'Expliquer où se trouve l’information génétique, comment elle se transmet et pourquoi chacun est unique.',
 c: [
 ['Caractères et environnement', `<p>Les <b>caractères héréditaires</b> se transmettent de parents à enfants (groupe sanguin, couleur des yeux). D’autres viennent de l’environnement (bronzage, cicatrice), et beaucoup dépendent des deux. L’ensemble des caractères visibles ou mesurables est le <b>phénotype</b>.</p>`],
 ['Du chromosome au gène', `<p>L’information est dans le <b>noyau</b> des cellules, portée par les <b>chromosomes</b>. L’être humain en a <b>46</b>, soit 23 paires ; la 23e est XX chez la femme et XY chez l’homme. Un chromosome est fait d’<b>ADN</b>. Un <b>gène</b> est une portion d’ADN qui intervient dans un caractère ; ses différentes versions sont les <b>allèles</b>.</p>`],
 ['Dominant ou récessif', `<p>On possède deux allèles de chaque gène, un par chromosome de la paire. Un allèle <b>dominant</b> s’exprime même en un seul exemplaire ; un allèle <b>récessif</b> ne s’exprime que s’il est présent deux fois. Pour le groupe sanguin, A et B dominent O : une personne A//O est du groupe A.</p>`],
 ['Mitose, méiose, fécondation', `<ul><li><b>Mitose</b> : une cellule donne deux cellules identiques, à 46 chromosomes.</li><li><b>Méiose</b> : elle produit des <b>gamètes</b> (spermatozoïdes, ovules) à 23 chromosomes, un de chaque paire, réparti au hasard.</li><li><b>Fécondation</b> : 23 + 23 = 46. Le hasard des deux étapes rend chaque individu unique.</li></ul>`]],
 ex: [`Deux parents du groupe A ont un enfant du groupe O. Est-ce possible ?`, [`O est récessif : l’enfant possède O//O.`, `Il a donc reçu un allèle O de chaque parent.`, `Les parents, du groupe A, sont tous les deux A//O. <b>Oui, c’est possible</b>, avec une chance sur quatre à chaque naissance.`]],
 piege: `Les gènes sont les mêmes chez tous les humains ; ce sont les <b>allèles</b> qui diffèrent.`,
 cartes: [['Nombre de chromosomes d’une cellule humaine', '46, soit 23 paires (23 dans un gamète).'], ['Gène', 'Portion d’ADN qui intervient dans un caractère héréditaire.'], ['Allèle', 'Version d’un gène.'], ['Mitose ou méiose ?', 'Mitose : 2 cellules identiques. Méiose : gamètes à 23 chromosomes.']],
 quiz: [
 ['Combien de chromosomes contient un spermatozoïde humain ?', ['23', '46', '92', '2'], 'La méiose divise le nombre par deux.'],
 ['Les versions différentes d’un même gène sont…', ['des allèles', 'des chromosomes', 'des gamètes', 'des noyaux'], 'Par exemple les allèles A, B et O.'],
 ['Une personne B//O est du groupe…', ['B', 'O', 'AB', 'A'], 'B est dominant sur O.'],
 ['Quelle paire possède un homme ?', ['XY', 'XX', 'YY', 'XO'], 'La femme possède XX.'],
 ['Un caractère dû à l’environnement :', ['une cicatrice', 'le groupe sanguin', 'la couleur naturelle des yeux', 'l’albinisme'], 'Elle ne se transmet pas aux enfants.']] },
{ id: 'immunite', t: 'Micro-organismes et système immunitaire', min: 25, but: 'Décrire les réactions du corps face à une infection et expliquer la vaccination.',
 c: [
 ['Contamination et infection', `<p>Bactéries, virus et champignons microscopiques sont partout ; certains sont <b>pathogènes</b>. La <b>contamination</b> est leur entrée dans le corps, malgré la peau et les muqueuses. L’<b>infection</b> est leur multiplication.</p><p>Hygiène, lavage des mains, <b>antiseptiques</b> et préservatif limitent la contamination.</p>`],
 ['La réponse rapide : la phagocytose', `<p>Dès l’entrée des microbes, des globules blancs, les <b>phagocytes</b>, les absorbent et les digèrent. La zone devient rouge, chaude, gonflée et douloureuse : c’est la réaction inflammatoire. Cette réponse est la même pour tous les microbes.</p>`],
 ['La réponse lente : les lymphocytes', `<ul><li>Les <b>lymphocytes B</b> produisent des <b>anticorps</b>, qui se fixent sur un <b>antigène</b> précis et neutralisent le microbe.</li><li>Les <b>lymphocytes T</b> détruisent les cellules infectées par un virus.</li></ul><p>Cette réponse est <b>spécifique</b> et prend plusieurs jours.</p>`],
 ['Mémoire et vaccination', `<p>Après une première rencontre, des <b>cellules mémoire</b> restent : la réponse suivante est plus rapide et plus forte. Le <b>vaccin</b> utilise ce principe en présentant un antigène rendu inoffensif. Il protège la personne et freine la circulation de la maladie.</p><p>Les <b>antibiotiques</b> agissent sur les bactéries, jamais sur les virus.</p>`]],
 ex: [`Un graphique montre peu d’anticorps après une 1re injection, et beaucoup, plus vite, après la 2e. Explique.`, [`Je constate : la 2e réponse est plus rapide et plus importante.`, `Je sais : la 1re injection a créé des cellules mémoire.`, `Je conclus : elles réagissent vite à la 2e injection. C’est l’intérêt du <b>rappel</b>.`]],
 piege: `Ne confonds pas <b>antigène</b> (l’élément étranger reconnu), <b>anticorps</b> (la molécule de défense) et <b>antibiotique</b> (le médicament).`,
 cartes: [['Phagocytose', 'Absorption et digestion des microbes par certains globules blancs ; réponse rapide.'], ['Rôle des lymphocytes B', 'Produire des anticorps.'], ['Rôle des lymphocytes T', 'Détruire les cellules infectées par un virus.'], ['Un antibiotique agit-il sur un virus ?', 'Non, seulement sur les bactéries.']],
 quiz: [
 ['L’entrée de microbes dans l’organisme s’appelle…', ['la contamination', 'l’infection', 'la vaccination', 'la phagocytose'], 'L’infection est leur multiplication.'],
 ['Quelle cellule produit les anticorps ?', ['Le lymphocyte B', 'Le lymphocyte T', 'Le globule rouge', 'Le phagocyte'], 'Les T détruisent les cellules infectées.'],
 ['Contre la grippe, un antibiotique est…', ['inutile, car c’est un virus', 'le meilleur traitement', 'un vaccin', 'un anticorps'], 'Les antibiotiques n’agissent que sur les bactéries.'],
 ['Le vaccin permet de former…', ['des cellules mémoire', 'des globules rouges', 'des bactéries utiles', 'des antibiotiques'], 'Le corps réagira vite lors d’une vraie rencontre.'],
 ['Un anticorps est…', ['spécifique d’un antigène', 'efficace contre tous les microbes', 'un microbe affaibli', 'un médicament'], 'Il reconnaît un antigène précis, comme une clé et sa serrure.']] },
{ id: 'evolution', t: 'L’évolution des êtres vivants' }, { id: 'planete', t: 'Tectonique, séismes et volcans' }, { id: 'climat', t: 'Climat, météo et activités humaines' }, { id: 'nerveux', t: 'Système nerveux et comportements' }, { id: 'nutrition', t: 'Digestion et nutrition des organismes' }, { id: 'reproduction', t: 'Reproduction et sexualité responsable' }
]});
MATIERES.push({ id: 'techno', nom: 'Techno', long: 'Technologie', coul: '#4f6272', chap: [
{ id: 'chaines', t: 'Chaîne d’information et chaîne d’énergie', min: 25, but: 'Analyser le fonctionnement d’un objet automatique : ce qu’il capte, ce qu’il décide, ce qu’il fait.', fig: 'chaine',
 c: [
 ['L’objet technique répond à un besoin', `<p>On décrit d’abord le besoin, puis les <b>fonctions</b> (ce que l’objet doit faire) et les <b>contraintes</b> (coût, sécurité, environnement…). Elles sont réunies dans le <b>cahier des charges</b>. Une <b>solution technique</b> est le composant choisi pour réaliser une fonction.</p>`],
 ['La chaîne d’information', `<ul><li><b>Acquérir</b> : un <b>capteur</b> mesure (température, présence, lumière).</li><li><b>Traiter</b> : une carte programmable ou un microcontrôleur décide selon son programme.</li><li><b>Communiquer</b> : un ordre ou un message est envoyé (fil, Wi-Fi, Bluetooth, écran).</li></ul>`],
 ['La chaîne d’énergie', `<ul><li><b>Alimenter</b> : pile, batterie, secteur, panneau solaire.</li><li><b>Distribuer</b> : relais, transistor, qui laisse passer l’énergie sur ordre.</li><li><b>Convertir</b> : un <b>actionneur</b> (moteur, lampe, résistance) change l’énergie de forme.</li><li><b>Transmettre</b> : engrenages, courroie, roue.</li></ul>`],
 ['Le programme fait le lien', `<p>Exemple pour un portail : « <b>si</b> le capteur détecte un obstacle, <b>alors</b> arrêter le moteur, <b>sinon</b> continuer la fermeture ».</p>`]],
 ex: [`Un éclairage de couloir s’allume quand on passe. Range : lampe, détecteur de mouvement, carte programmable, relais, secteur.`, [`Acquérir : détecteur de mouvement.`, `Traiter : carte programmable.`, `Alimenter : secteur. Distribuer : relais.`, `Convertir : lampe (énergie électrique en énergie lumineuse).`]],
 piege: `Le capteur <b>mesure</b>, l’actionneur <b>agit</b>. Un moteur n’est jamais un capteur.`,
 cartes: [['Les 3 blocs de la chaîne d’information', 'Acquérir, traiter, communiquer.'], ['Les 4 blocs de la chaîne d’énergie', 'Alimenter, distribuer, convertir, transmettre.'], ['Capteur', 'Composant qui transforme une grandeur physique en information.'], ['Actionneur', 'Composant qui convertit l’énergie pour agir (moteur, lampe…).']],
 quiz: [
 ['Quel composant acquiert une information ?', ['Un capteur de température', 'Un moteur', 'Une batterie', 'Un engrenage'], 'Un capteur mesure une grandeur.'],
 ['Un moteur électrique convertit l’énergie électrique en énergie…', ['mécanique', 'chimique', 'lumineuse', 'nucléaire'], 'Il produit un mouvement, avec un peu de chaleur perdue.'],
 ['Quel bloc prend la décision ?', ['Traiter', 'Alimenter', 'Transmettre', 'Convertir'], 'C’est le rôle de la carte programmable.'],
 ['Une contrainte du cahier des charges :', ['coûter moins de 50 €', 'un capteur infrarouge', 'une vis de 4 mm', 'un moteur'], 'Les autres sont des solutions techniques.'],
 ['Dans un vélo électrique, la batterie sert à…', ['alimenter', 'traiter', 'acquérir', 'transmettre'], 'Elle fournit l’énergie.']] },
{ id: 'reseaux', t: 'Réseaux informatiques et objets connectés' }, { id: 'programmation', t: 'Programmer un système réel' }, { id: 'conception', t: 'Conception, prototype et cycle de vie' }
]});
MATIERES.push({ id: 'anglais', nom: 'Anglais', long: 'Anglais', coul: '#0b8f9c', chap: [
{ id: 'past-perfect', t: 'Preterite or present perfect?', min: 25, but: 'Choisir le bon temps pour parler du passé en anglais.',
 c: [
 ['Le prétérit simple', `<p>Action <b>terminée</b>, à un moment précis du passé. On trouve souvent <i>yesterday, last week, in 2019, two days ago</i>.</p><ul><li><b>+</b> She <b>visited</b> London last year. (irrégulier : She <b>went</b>…)</li><li><b>−</b> She <b>didn’t visit</b> London.</li><li><b>?</b> <b>Did</b> she <b>visit</b> London?</li></ul>`],
 ['Le present perfect', `<p class="f">have / has + participe passé</p><p>Il relie le passé au <b>présent</b> :</p><ul><li><b>une expérience</b>, sans dire quand : I <b>have</b> never <b>eaten</b> sushi.</li><li><b>un résultat visible</b> : She <b>has broken</b> her leg.</li><li><b>une situation qui continue</b> : We <b>have lived</b> here <b>for</b> ten years.</li></ul>`],
 ['For ou since ?', `<p><b>For</b> + une durée : for three years. <b>Since</b> + un point de départ : since 2020, since Monday.</p>`],
 ['Verbes irréguliers utiles', `<p>be, was/were, been · go, went, gone · see, saw, seen · do, did, done · take, took, taken · write, wrote, written · eat, ate, eaten · break, broke, broken · buy, bought, bought · make, made, made</p>`]],
 ex: [`Complete: “I ___ (know) Awa since 2018. We ___ (meet) at school.”`, [`« Since 2018 » : la situation dure encore. <b>I have known</b> Awa since 2018.`, `La rencontre est un moment précis et terminé. <b>We met</b> at school.`]],
 piege: `Avec une date passée, jamais de present perfect : on dit « I saw him yesterday », et non « I have seen him yesterday ».`,
 cartes: [['Formation du present perfect', 'have / has + participe passé'], ['For ou since : « ___ 2015 »', 'since (point de départ)'], ['go : prétérit et participe passé', 'went, gone'], ['Traduis : « Je n’ai jamais vu la neige. »', 'I have never seen snow.']],
 quiz: [
 ['I ___ my homework yesterday.', ['did', 'have done', 'do', 'done'], '« Yesterday » impose le prétérit.'],
 ['She has lived in Lyon ___ five years.', ['for', 'since', 'ago', 'during'], '« Five years » est une durée.'],
 ['___ you ever ___ to Canada?', ['Have / been', 'Did / been', 'Have / went', 'Are / been'], 'On parle d’une expérience, sans date.'],
 ['They didn’t ___ the film.', ['see', 'saw', 'seen', 'sees'], 'Après « didn’t », on met la base verbale.'],
 ['Look! Someone ___ the window.', ['has broken', 'broke ago', 'have broken', 'has broke'], 'Le résultat est visible maintenant ; « someone » est au singulier.']] },
{ id: 'futur', t: 'Talking about the future' }, { id: 'modaux', t: 'Modal verbs: can, must, should, might' }, { id: 'passif', t: 'The passive voice' }, { id: 'conditionnel', t: 'If… : conditionals' }, { id: 'relatives', t: 'Relative clauses: who, which, that' }, { id: 'culture', t: 'Culture: the English-speaking world' }
]});
