# EarthQuake Faker (Feinteur de Séisme)

Jeu navigateur de réflexion et de construction inspiré de Poly Bridge : le joueur (Félix Fixe Junior) construit des structures qui doivent résister à un séisme.
Specs initiales : `docs/IHM.md` (à lire avant toute tâche de conception). En cas d'écart (ex : panneau à gauche et police Pokémon dans les specs, étagère en bas et police système dans le jeu), ce fichier fait foi.
Équipe : Ilann, Waed. Projet universitaire (UBO).

## Stack

- Backend : Java 17+, Spring Boot 3.x, H2 en mémoire (dossier `/backend`)
- Frontend : React + `<canvas>` (dossier `/frontend`)
- Images : le décor (ciel, immeubles, fumée) dans `frontend/public/images/decor/` et Félix dans `frontend/public/images/felix/` ; liens, nœuds et matériaux restent dessinés avec des formes colorées (voir Rendu). Sons : quelques-uns sont intégrés (musique de fond, séisme, choix de pièce, pose, recommencer) ; les autres ressources restent dans `docs/utilitaire/son/`.

## Règles du jeu (résumé)

- Chaque niveau impose un budget maximum et une hauteur minimale à atteindre.
- Zone de construction : largeur fixe 5 m (X de 0 à 5), hauteur 10 à 15 m selon le niveau (Y de 0 au sol).
- Les nœuds sont fixes et prédéfinis (pas de placement libre). Certains sont des ancrages au sol (`estAncrageSol`).
- Le joueur relie des nœuds avec des liens (barres) choisis dans un panneau de matériaux (bois, béton, acier, amortisseur) en glisser-déposer : la pièce tenue, de taille fixe, s'aimante sur deux nœuds voisins (la position du pointeur départage les diagonales d'un carré). La poser sur une paire déjà reliée change le matériau ; un clic sur un lien l'enlève. Le panneau ne montre que les matériaux autorisés.
- Le séisme est simulé quand budget et hauteur sont respectés. Un lien dont le stress dépasse sa résistance casse et le niveau est perdu.
- Les niveaux et leurs nœuds sont chargés depuis `backend/src/main/resources/niveaux.json` au démarrage et persistés dans H2.
- Chaque niveau doit avoir au moins une solution gagnante (voir Tests).
- 8 niveaux : le tutoriel (id et numéro 0) et les niveaux 1 à 7. Le tutoriel et le niveau 1 sont ouverts dès le départ, chaque autre niveau s'ouvre quand le précédent est réussi (`progression.js`). Progression et scores restent en mémoire ; le tutoriel n'a pas de score.
- Équilibrage (validé par Ilann) : aux niveaux 1 à 3 une structure sur toute la largeur en bois tient dans le budget (420, 650, 850) ; au niveau 4 (budget 820, amortisseur à 30 le mètre) trois amortisseurs rentrent. Deux tests de `SolutionsReferenceTests` le vérifient.
- Les nœuds sont sur une grille de 2,5 m (X ∈ {0 ; 2,5 ; 5}, pas vertical 2,5 m). Un lien ne relie que des nœuds voisins : longueur ≤ pas × √2 ≈ 3,54 m (`STR-005`), sans passer sur un autre nœud (`STR-006`).
- Chaque matériau a une longueur maximale par lien (`longueurMax` dans `materiaux.json` : bois et acier 3,54 m, béton et amortisseur 2,5 m, donc pas de diagonale en béton) : `MAT-003`.
- Une structure instable (un carré sans diagonale se déforme) s'effondre ; seule la partie instable tombe, le reste garde ses vrais taux de stress. La hauteur compte avec les seuls liens intacts reliés au sol.

## API

- `GET /api/niveaux` : liste des niveaux pour la carte (`id`, `numero`, `nom`, `themeDecor`, `budgetMax`, `hauteurMinRequise`).
- `GET /api/niveaux/{id}` : paramètres du niveau (`budgetMax`, `hauteurMinRequise`, `themeDecor`, `largeurZone`, `hauteurZone`, `longueurMaxLien`, `materiauxAutorises`) et nœuds (`id`, `posX`, `posY`, `estAncrageSol`). Sans `magnitudeSeisme` : elle sert au moteur.
- `GET /api/materiaux` : matériaux (`id`, `nom`, `couleurHex`, `coutUnitaire`, `masseLineique`, `longueurMax`), du moins cher au plus cher. Les résistances ne sont pas exposées.
- `POST /api/niveaux/{id}/simuler` : reçoit `{ "liens": [{ "noeudDepartId", "noeudArriveeId", "materiauId" }] }`, renvoie `{ estValide, scoreSoliditeGlobal, messageBilan, detailsLiens: [{ noeudDepartId, noeudArriveeId, tauxStress, estCasse, tempsRupture }] }`. `tempsRupture` (secondes, `null` si le lien tient) sert à l'animation. Une structure qui casse est un résultat normal (200, `estValide: false`) ; une structure qui viole une règle de construction est une erreur (400 ou 422).
- Un `id` de niveau non numérique donne `NIV-003`.
- CORS autorisé pour `localhost:5173` et `localhost:3000` (GET, POST, OPTIONS sur `/api/**`). Console H2 activée sur `/h2-console`.

## Gestion des erreurs

- Toutes les exceptions passent par un `@RestControllerAdvice` global et renvoient ce JSON : `{ timestamp, codeErreur, contexte, message }`.
- Format du code : `[CONTEXTE]-[CAUSE]`, avec les contextes `NIV`, `STR`, `BUD`, `MAT`, `SIM`, `SYS` (erreurs techniques) et une cause à 3 chiffres ou un mot-clé explicite (ex : `BUD-001`).
- Codes de construction : `STR-001` à `STR-006`, `BUD-001`, `MAT-001` à `MAT-003`, `SIM-001`. Le statut HTTP de chaque code est défini dans `CodeErreur` ; la liste complète est dans `CODES_ERREURS.md`.
- Un test vérifie que chaque `CodeErreur` figure dans `CODES_ERREURS.md`. Skill du projet : `.claude/skills/ajouter-code-erreur`.
- Tout nouveau code d'erreur doit être ajouté dans `CODES_ERREURS.md` (signification + cause fréquente) dans le même commit. Le modèle de départ est dans `docs/IHM.md`, section 4.

## Rendu frontend

- Décor : `Decor.jsx` empile trois images (`sol-ciel`, `fumee`, `fond-batiment`) derrière le canvas, qui est transparent avec un voile blanc sur la zone de construction. Le haut de l'herbe est aligné sur le Y = 0 du niveau (`positionDecor`). Le même décor sert à l'écran titre et à la carte (`EcranAvecDecor`). Fumée et tremblement du décor en CSS, coupés par `prefers-reduced-motion`. Image absente : dégradé de couleur de repli.
- Écran titre affiché une fois par chargement (état en mémoire, pas de `localStorage`).
- Lien : rectangle de longueur = distance entre les deux nœuds, pivoté selon l'angle, couleur du matériau (`couleurHex`) avec une texture par matériau dessinée dans le canvas (`dessinMateriaux.js`, partagée avec l'étagère), sans image.
- Nœud : plaque métallique ronde avec une tête de boulon. Ancrage au sol : platine carrée à quatre boulons, posée sur la dalle de fondation. Zone de construction : dalle de béton sous le sol et échafaudage en pointillés (pas de rectangle).
- Pendant le séisme : teinte du lien interpolée de vert à rouge selon `tauxStress` (par-dessus la texture), l'écran et le décor tremblent, de la poussière monte du sol et à chaque rupture, et un grondement est joué (`sons.js`, fichiers dans `frontend/public/sons/`, copiés de `docs/utilitaire/son/`).
- Félix Fixe Junior (`dessinFelix.js`) se tient à droite de la structure, 3 états : inquiet (construction et séisme), content (victoire), découragé (échec). Une image par état (`images/felix/{inquiet,content,decourage}.png`, fond transparent, même cadrage, pieds au centre du bord bas, 600 px de haut) ; taille à l'écran réglable dans `reglages.json` (`felix`) ; image absente : dessin en formes de secours. Originaux sur fond vert dans `docs/utilitaire/images/felix/`. Les messages d'aide, d'avertissement et d'erreur sont dans une bulle (`BulleFelix.jsx`) au-dessus de lui. Le joueur ne voit que le message d'une erreur : code et statut HTTP vont dans la console du navigateur (`api.js`). Règle graduée à gauche de l'échafaudage, drapeau à la hauteur cible.
- Durée du séisme et fenêtre des ruptures : `frontend/src/reglages.json` (6 s, ruptures entre 2 et 5 s). `instantRupture` y replace les `tempsRupture` du backend (0 à 10 s) en gardant leur ordre ; un test vérifie que les valeurs restent cohérentes.
- Musique (`Musique.jsx`, `musique.js`, réglages `musique` de `reglages.json`) : en boucle sur tous les écrans, plus basse après l'écran titre (fondu), elle se coupe dans la fenêtre « Réglages » (`Reglages.jsx`, bouton en haut au centre, choix gardé en mémoire seulement). La même fenêtre affiche ou masque la règle graduée (avec le drapeau) et les pointillés gris de l'échafaudage, affichés au départ ; les pointillés orange du carré à corriger restent toujours. Si le navigateur refuse la lecture automatique, elle démarre au premier clic ou à la première touche.
- Cadrage : l'échelle dépend de `hauteurUtile` (nœud le plus haut ou hauteur cible, plus 1,2 m), pas de `hauteurZone`.
- Police de l'UI : une seule police (système, `--police` dans `index.css`) pour toute l'interface, 16 px minimum, y compris dans le canvas. La police Pokémon de `frontend/public/fonts/pokemon/` (fournie par Ilann) n'est plus utilisée : ne pas la supprimer sans demander.
- Mise en page : le canvas occupe toute la fenêtre (décor derrière, HUD en boîtes de dialogue `.boite` par-dessus, étagère de matériaux en bas) ; `calculerVue` donne l'échelle (jusqu'à 80 px/m) et l'origine en pixels selon l'espace disponible.
- Aide au glisser : anneau vert sur les nœuds où la pièce tenue peut se poser (`noeudsCompatibles`). Annulation par bouton et Ctrl+Z.
- Rupture : le lien cassé se coupe en deux, les moitiés tombent puis disparaissent en fondu. À l'échec, le point de rupture du premier lien cassé est entouré d'un cercle rouge qui pulse. Les messages ne citent jamais les numéros des nœuds : ils renvoient à ce qui est montré sur le canvas. Un carré sans diagonale est tracé en pointillés orange avec la diagonale à poser, y compris après « Réessayer », jusqu'à ce qu'elle soit posée. Résultat : boîte de dialogue de 2 lignes (ce qui s'est passé + un conseil), solidité en 1 à 3 étoiles (seuils 40 et 70) à la victoire, boutons Réessayer / Niveau suivant.
- Les coordonnées métriques du backend sont converties en pixels côté front uniquement.
- Tutoriel (niveau 0) : étapes et fonction pure `avancer` dans `tutoriel.js`, déclenchées par les événements de `EcranNiveau`. `Tutoriel.jsx` s'affiche dans la bulle de Félix (`role=status`, boutons Suivant / Passer) et l'élément visé (`data-tuto`) est mis en valeur. Proposé au premier affichage de la carte ; bouton « Revoir le tutoriel » sur la carte et au niveau 0.
- Conseils d'échec et textes du résultat : `bilan.js`.
- `construction.js` reprend des règles du backend (longueurs, coût, hauteur) pour le retour immédiat ; le backend revalide tout et fait foi.

## Décisions de conception (validées par Ilann)

1. Moteur sismique : calcul statique côté Spring (`MoteurSismique`), pas de physique côté front. Charges par nœud (poids + poussée latérale proportionnelle à la masse), treillis à nœuds articulés résolu par la méthode des rigidités, séisme dans les deux sens (on garde le pire). Un lien casse quand son effort dépasse sa résistance. Pas de redistribution après rupture. Valeurs de jeu réglables : `FACTEUR_SISMIQUE` (`CalculateurCharges`), résistances et masses (`materiaux.json`), amortisseur (`CalculateurStress`).
2. `ResultatSimulation` : `estValide`, `scoreSoliditeGlobal`, `messageBilan` et `detailsLiens` (liste de `ResultatLien` : ids, `tauxStress`, `estCasse`, `tempsRupture`). Score = 100 moins la moyenne des taux de stress (chacun plafonné à 1) ; un niveau perdu vaut toujours 0.
3. `Lien` est un record d'entrée immuable ; l'état de simulation vit dans `ResultatLien`.
4. Matériaux pilotés par les données (`materiaux.json`), pas de hiérarchie de classes ; ids texte (`BOIS`, `BETON`, `ACIER`, `AMORTISSEUR`). Seul l'amortisseur a un comportement dédié (il retire 30 % de la poussée latérale sur les nœuds qu'il touche, 90 % au plus).
5. Hauteur (`STR-004`), ancrage (`SIM-001`) et bilan contrôlent la connexité : seuls comptent les nœuds reliés au sol par un chemin de liens (intacts, pour le bilan).

Toute nouvelle décision de ce type : proposer un choix, attendre la validation d'Ilann.

## Conventions de code

- Java : packages par fonctionnalité (`niveau`, `structure`, `materiau`, `simulation`, `erreur`). Noms de classes et méthodes en français comme dans l'UML (`Niveau`, `Noeud`, `Lien`, `MoteurSismique`).
- Pas de logique métier dans les contrôleurs : contrôleur, service, moteur.
- React : composants fonctionnels et hooks. Pas de `localStorage` pour l'état du jeu, pas de nouvelle dépendance sans demander. La logique va dans des fonctions pures testées avec Vitest ; canvas et composants restent minces.
- Code et commentaires : noms en français pour le domaine métier, anglais accepté pour le technique. Commentaires courts, seulement quand le pourquoi n'est pas évident.

## Tests

- Chaque règle du moteur sismique a un test JUnit (structure vide, ancrage manquant, budget dépassé, lien trop long, lien sur un nœud, longueur max du matériau, rupture, succès).
- Chaque niveau de `niveaux.json` a une solution de référence (`backend/src/test/resources/solutions-reference.json`) qui doit gagner sous le budget dans un test automatique (`SolutionsReferenceTests`). Seul le tutoriel est dispensé de l'exigence d'une solution « assez serrée ».
- Lancer les tests avant chaque commit.

## Workflow

- État au 30/11/2026 : les 5 jalons initiaux (backend et niveaux, moteur sismique, construction, simulation, carte), le tutoriel, Docker et la refonte visuelle (décor, HUD, étagère, Félix, sons) sont terminés. La prochaine étape n'est pas encore définie.
- Pour toute évolution : proposer un plan d'abord, attendre l'accord d'Ilann, puis coder.
- Un commit par étape cohérente, message en français à l'impératif (ex : `Ajouter le chargement de niveaux.json`).
- Rester dans le périmètre de la tâche demandée. Signaler les problèmes repérés ailleurs sans les corriger.
- Ilann est étudiant en informatique et veut comprendre le code : expliquer brièvement les choix non évidents.

## Commandes

- Backend : `cd backend && ./mvnw spring-boot:run` / `./mvnw test` (relancer le serveur après une mise à jour : un ancien processus sur le port 8080 ne connaît pas les nouvelles routes)
- Frontend : `cd frontend && npm install && npm run dev` (Node 18+ ; tests `npm test`, lint `npm run lint`)
- Console H2 : `http://localhost:8080/h2-console`
- Docker : `docker compose up --build`, jeu sur `http://localhost:3000`, API sur `http://localhost:8080`
