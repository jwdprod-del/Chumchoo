# Chumchoo

Chumchoo aide les ados et les jeunes adultes à préparer leur autonomie avec des simulations de vie.

## Version test

Node.js 20.9 ou ultérieur. Depuis la branche `main` :

```sh
npm ci
npm run dev
```

Ouvrir http://localhost:3000. Pour vérifier la version de production localement, exécuter `npm run build` puis `npm start`.

## Fonctionnement

Les profils, budgets, tâches et résultats restent dans le navigateur. Le budget du prototype HTML est repris via la même clé de stockage. Le coach de test utilise des conseils intégrés. Les écrans d’inscription, de connexion, de récupération, de commande et de gestion de l’abonnement décrivent les parcours à connecter ultérieurement. Ils ne demandent ni mot de passe ni carte bancaire. La communauté propose un défi sans échange entre utilisateurs.

La version test n’ajoute aucun traceur facultatif. Le cookie de préférence enregistre le choix d’accepter ou de refuser et la politique documente séparément le stockage des simulations.

## Mode jeu

La page `/jeu-de-vie` crée un personnage et mélange ses événements. Chaque partie commence à 18 ans et se joue par semaines dès le premier choix. À la reprise, une ancienne sauvegarde d’enfance passe directement à 18 ans en gardant son personnage et sa réserve. Quatre semaines forment un mois de jeu. Le bilan applique les revenus acquis, les dépenses, les charges et les éventuels frais de découvert. « Réviser mes dépenses » permet de comparer et de modifier les forfaits et les charges ajustables sans avancer la partie. Les montants, la durée de l’aide chômage et les autres règles sont fictifs. À partir de 18 ans, les relations d’amitié et de couple évoluent selon les interactions. Le budget partagé commence à la mise en ménage et se calcule au prorata des semaines de vie commune. L’affinité des couples combine les aspects astrologiques traditionnels et les hobbies communs. Le foyer peut accueillir jusqu’à cinq enfants. Les dépenses de transport, de crédit, de famille et de soins apparaissent dans le bilan. La retraite commence à 65 ans dans la simulation. Une partie peut se terminer par la fin de vie, un accident ou une perte du logement après au moins trois bilans négatifs consécutifs et un solde de −5 000 € ou moins. La partie est conservée dans ce navigateur et reste indépendante du simulateur de budget personnel. Les villes proviennent de [GeoNames](https://www.geonames.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), via le catalogue [all-the-cities](https://github.com/zeke/all-the-cities). Le jeu tire un pays ou territoire, puis une ville dans le catalogue. Le tirage couvre les pays pour lesquels le jeu dispose d’un vivier de prénoms. Le serveur envoie uniquement la ville, le pays et une sélection de prénoms de ce pays. Un catalogue de secours permet de commencer hors ligne.

Names data from [Onomaverse](https://onomaverse.com/datasets), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Le fichier du jeu adapte la version v2026.10 du jeu de données « Global Given-Name Frequency » en conservant les prénoms les plus fréquents et un échantillon de prénoms moins fréquents par pays. Des listes de prénoms traditionnels sont ajoutées à la main.

L’avance rapide traverse les semaines tranquilles sans achat facultatif et s’arrête aux décisions importantes. Les nouvelles parties enregistrent leur départ pour rejouer avec le même personnage et comparer les parcours à 25 ans si ce repère a été atteint.

## Paramètres de la version publique

Voir `.env.example`. La valeur de `NEXT_PUBLIC_SITE_URL` fixe l’origine des URL canoniques. La production Vercel utilise `https://www.chumchoo.fr` par défaut. Les aperçus Vercel et les builds locaux sans URL publique restent hors index. `CHUMCHOO_CONTACT_EMAIL` affiche l’adresse confirmée de Chumchoo.

Avant l’ouverture des comptes et des ventes, connecter Supabase et le paiement, confirmer l’offre Premium et compléter les mentions légales, la politique de confidentialité et les CGV avec les coordonnées réelles, les traitements et les modalités de vente. Aucun déploiement n’est nécessaire pour tester le dépôt.
