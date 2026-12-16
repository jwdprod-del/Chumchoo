export const faqGroups = [
  {
    id: "acces", title: "Jouer gratuitement et retrouver sa partie", entries: [
      { question: "Chumchoo est-il gratuit à vie ?", answer: "Oui. Le jeu de vie, la gestion complète du personnage, les mini-jeux et le simulateur de budget restent gratuits à vie. Aucun abonnement ni niveau Premium.", link: ["Découvrir l’accès gratuit", "/gratuit"] },
      { question: "Peut-on jouer sans créer de compte ni installer d’application ?", answer: "Oui. Ouvre « Jouer une autre vie » dans ton navigateur sur ordinateur, téléphone ou tablette, puis tire un personnage au sort. Tu peux commencer directement.", link: ["Jouer une autre vie", "/jeu-de-vie"] },
      { question: "Où est enregistrée ma partie de Chumchoo ?", answer: "La partie en cours est enregistrée dans ton navigateur. Si tu as un compte, ouvre Profil dans le jeu pour enregistrer la partie dans l’un des dix emplacements et la reprendre sur un autre appareil.", link: ["Voir les réglages de confidentialité", "/confidentialite"] },
      { question: "Chumchoo est-il un jeu comme BitLife ?", answer: "Si tu aimes les simulateurs de vie à choix comme BitLife, Chumchoo te propose une expérience indépendante en français. Tu incarnes un personnage dès 18 ans, joues semaine après semaine et gères en détail son budget, son logement, ses métiers et ses relations.", link: ["Découvrir le jeu et ses différences", "/jeux-comme-bitlife"] },
    ],
  },
  {
    id: "budget", title: "Budget, premier logement et dépenses", entries: [
      { question: "Comment calculer mon reste à vivre ?", answer: "Saisis tes revenus mensuels et tes dépenses, dont le loyer, les courses et le transport. Le simulateur retire aussi l’épargne prévue pour te montrer ce qu’il reste à dépenser.", link: ["Calculer mon budget", "/budget"] },
      { question: "Comment préparer le budget de mon premier appartement ?", answer: "Sépare les frais d’entrée, comme le dépôt, le déménagement et les meubles, des dépenses régulières, comme le loyer, l’énergie, l’assurance et Internet. Tu peux essayer plusieurs montants dans le simulateur.", link: ["Lire le guide du premier appartement", "/guides/premier-appartement"] },
      { question: "Quelle différence entre mon budget et celui du personnage ?", answer: "Le simulateur de budget utilise les montants que tu saisis pour ton propre projet. Le jeu de vie utilise l’argent fictif d’un personnage, avec son salaire, ses factures, ses crédits et ses imprévus.", link: ["Ouvrir le simulateur", "/budget"] },
      { question: "Comment se passe le bilan mensuel dans le jeu ?", answer: "Toutes les quatre semaines simulées, le bilan présente les revenus, les charges et les achats du mois. Dans « Budget », tu peux aussi voir les dépenses déjà engagées, celles à venir et réviser certains postes.", link: ["Jouer et ouvrir le budget du personnage", "/jeu-de-vie"] },
      { question: "Comment éviter de payer deux fois les courses du personnage ?", answer: "Si tu valides tes 30 menus, leur coût et le panier de base sont débités ensemble. Le forfait de courses habituel est retiré du bilan de ce mois. Les encas et achats imprévus restent des dépenses à part.", link: ["Ouvrir le jeu de vie", "/jeu-de-vie"] },
    ],
  },
  {
    id: "mini-jeux", title: "Mini-jeux, scénarios et aventures", entries: [
      { question: "Quels mini-jeux peut-on faire dans Chumchoo ?", answer: "Tu peux jouer trois scénarios courts à choix sur le premier studio, la colocation et le budget d’un animal. Le site propose aussi un quiz sur les dépenses du premier logement.", link: ["Jouer aux scénarios courts", "/scenarios"] },
      { question: "Comment fonctionne le quiz du premier budget ?", answer: "Réponds à trois questions sur le dépôt de garantie, la réserve pour les imprévus et le solde de fin de mois. Chaque réponse est expliquée et ton meilleur score est gardé sur ce navigateur.", link: ["Faire le quiz du premier budget", "/quiz"] },
      { question: "Comment lancer une aventure dans le jeu de vie ?", answer: "Après l’emménagement, ouvre « Outils », puis « Espace aventures ». Choisis une quête, prépare tes provisions et cherche les indices et les objets qui ouvrent des passages.", link: ["Accéder au jeu de vie", "/jeu-de-vie"] },
      { question: "Peut-on garder son personnage après une aventure ?", answer: "Si ton personnage survit, tu peux choisir « Continuer ma vie » pour reprendre la partie et son budget. Tu peux aussi tirer un autre personnage et repartir à zéro.", link: ["Découvrir les aventures", "/jeux-comme-bitlife#aventures"] },
    ],
  },
] as const;
