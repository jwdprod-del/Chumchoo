const shelves = [
  ["Maison", 12, "Bougie odeur feu de bois|Plante increvable|Mug à moustache|Plaid polaire|Brosse à dents à minuteur|Horloge qui tourne à l’envers|Tasse à thé en grès|Veilleuse en forme de lune|Vase chiné|Paire de chaussons|Cadre photo|Tablier de cuisine"],
  ["Style", 16, "Écharpe à rayures|Bonnet brodé|Chaussettes à motifs de sardines|Bretelles vintage|Sac en toile|Mitaines|Casquette en velours|Pochette de voyage|Foulard étoilé|Ceinture tressée|Pin’s d’astronaute|Cravate à pois"],
  ["Livres", 10, "Les Archives de Mars|Le Dernier Tram de Saturne|Un café au bord du néant|Comment parler aux nuages|Le Journal du yéti|Cuisine de minuit|Le Mystère de la cave 13|Le Livre des îles flottantes|La Révolte des grille-pain|Atlas des mondes perdus|Le Club des fantômes polis|Le Bureau des lendemains"],
  ["Jeux et loisirs", 14, "Super Pigeons Turbo|Spatule Cross Racing|Le Donjon des coussins|Cartes des dragons distraits|Puzzle de 1 000 pièces|Le Quiz de l’oncle Marcel|Maquette de fusée|Mini-billard de table|Jeu de fléchettes aimantées|Duel au supermarché|Évasion au chalet|La Cité des vieux robots"],
  ["Gourmandises", 8, "Sablés maison|Pot de confiture|Boîte de chocolats|Pâte à tartiner artisanale|Mélange d’épices|Coffret de thés|Piment surprise|Panier de fruits|Nougat|Kit à cookies|Guimauves grillées|Bocal de bonbons"],
  ["Création", 13, "Carnet à dessin|Pinceaux et aquarelles|Kit de broderie|Argile autodurcissante|Crayons pastel|Kit de calligraphie|Carnet de voyage|Atelier céramique|Tampons à fabriquer|Feutres textiles|Kit origami|Mini-métier à tisser"],
  ["Sorties", 24, "Bon pour un bowling|Entrées au planétarium|Places de ciné|Découverte du golf|Spectacle d’impro|Initiation au billard|Séance de sauna|Atelier cuisine|Pass pour une expo|Goûter au salon de thé|Karaoké à deux|Balade en bateau"],
  ["Tech et musique", 19, "Mini-enceinte|Porte-câbles magnétique|Clé USB en forme de chat|Tapis de souris lunaire|Écouteurs filaires|Support de téléphone|Lampe USB|Vinyle poussière d’étoiles|CD Nuit sur Vénus|Adaptateur de voyage|Appareil photo jetable|Radio de poche"],
  ["Bazar insolite", 6, "Canard de bain à couronne|Passe-partout de théâtre|Trophée du meilleur retard|Peluche de yéti|Boîte à jurons|Porte-clés qui miaule|Chaussettes séparées|Boule à neige de parking|Magnet frigo géant|Ouvre-bouteille dinosaure|Gant de cuisine queue de sirène|Paquet cadeau vide pour la blague|Diplôme de bricoleur du dimanche|Licorne à gonfler|Mini-chausson pour plante"],
] as const;

export const gifts = shelves.flatMap(([section, base, names], group) => names.split("|").map((name, index) => ({
  id: group * 20 + index, section, name, cost: base + index * (section === "Sorties" ? 5 : 2),
  affinity: (["Jardinage", "Création", "Lecture", "Jeux", "Cuisine", "Création", "Voyage", "Musique", "Jeux"] as const)[group],
  quirky: section === "Bazar insolite",
})));

export const contactGiftChoices = gifts.filter(gift => gift.id % 20 < 2);
