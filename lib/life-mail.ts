import { replyIntent } from "./life-contact-letters";
import { decide, event, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";

type MailTopic = [channel: "Courrier" | "E-mail", subject: string, sender: string, kind: "credit" | "expense" | "personal" | "spam" | "safety", cases: string[]];
const topics: MailTopic[] = [
  ["Courrier", "Un petit héritage", "L’étude notariale", "credit", [
    "Un legs te revient après la vente de la collection de cartes postales d’une grand-tante.", "Un cousin t’a laissé le produit de la vente de sa vieille mobylette.", "Une somme dormait sur le livret d’une parente qui t’avait désigné dans son testament.", "Ton grand-oncle avait mis de côté de quoi t’offrir un premier voyage.", "La dernière vente des meubles de famille te laisse une petite part.", "Un testament partagé entre cousins te donne une part de la vente d’un verger.",
  ]],
  ["Courrier", "Une lettre de Mamie", "Ta grand-mère", "personal", [
    "Elle te demande de reconnaître deux enfants sur une photo de classe.", "Elle joint une recette dont elle a oublié de noter le temps de cuisson.", "Elle a retrouvé le surnom qu’elle te donnait quand tu étais bébé.", "Elle aimerait savoir si tu peux lui écrire une carte pour sa collection.", "Elle t’envoie la photo d’un rosier planté à ta naissance.", "Elle veut savoir si tu te rappelles du nom de son premier chat.",
  ]],
  ["Courrier", "Des nouvelles de la famille", "Ton oncle", "personal", [
    "Il hésite à jouer de l’accordéon au prochain repas de famille.", "Il cherche des volontaires pour identifier les gens sur ses vieilles vidéos.", "Il s’est mis à la poterie et veut savoir à quoi ressemble le bol qu’il t’a envoyé.", "Il vient de retrouver une médaille de course qu’il attribuait au mauvais cousin.", "Il demande quelle chanson passer pour son anniversaire.", "Il a récupéré une boîte de lettres et propose de les relire ensemble.",
  ]],
  ["Courrier", "Un avis fiscal à vérifier", "Le service des impôts du jeu", "personal", [
    "Ton adresse a été corrigée dans le dossier, mais le nom de rue reste incomplet.", "Une annexe de ton avis est arrivée deux fois avec des dates différentes.", "Le numéro du foyer sur l’enveloppe ne correspond pas à celui de la lettre.", "On te demande de confirmer que ton dernier changement d’adresse est bien enregistré.", "Un avis rectificatif annonce qu’un justificatif a été pris en compte.", "Un courrier précise que tu n’as aucune somme à verser à la suite d’une correction.",
  ]],
  ["Courrier", "Un remboursement par chèque", "Le service comptable", "credit", [
    "Une caution de matériel de camping t’est rendue.", "Ton fournisseur a corrigé une facture d’eau saisie deux fois.", "Tu récupères la consigne d’une caisse de boissons rapportée lors d’une fête.", "Une assurance annule une cotisation prélevée en double.", "L’agence de location a reconnu une erreur sur des frais de dossier.", "Le solde d’une carte de transport clôturée t’est restitué.",
  ]],
  ["Courrier", "Le quartier a besoin d’un coup de main", "Le comité de quartier", "expense", [
    "Il manque des sacs de terre pour planter les bacs de la place.", "La bibliothèque organise une collecte pour réparer sa boîte à livres.", "Le refuge cherche de quoi acheter des friandises pour les chiens âgés.", "Un atelier associatif doit remplacer ses pinceaux.", "Une fête de rue manque d’éclairage pour le bal.", "Une cantine solidaire propose de financer un panier de légumes.",
  ]],
  ["Courrier", "Une convocation originale", "La mairie", "personal", [
    "Un vote doit départager six noms pour le platane de la place.", "Les voisins se disputent la couleur du nouvel abri-bus.", "La commune cherche quelqu’un pour ouvrir sa capsule temporelle.", "Le conseil a reçu trois plans incompatibles pour le même banc public.", "La mairie t’invite à tester des panneaux dont les flèches prêtent à confusion.", "On veut recueillir des souvenirs sur les anciens noms de la rue.",
  ]],
  ["Courrier", "Une invitation imprimée", "Une connaissance", "expense", [
    "Le vernissage d’une série de photos ratées ouvre ce samedi.", "Un groupe monte une chasse aux trésors dans les rues commerçantes.", "Une chorale chante uniquement des refrains que tout le monde connaît.", "Un petit cinéma lance une nuit des films avec entracte et soupe chaude.", "Une ancienne salle d’arcade rouvre pour une soirée.", "Un atelier apprend à fabriquer des lampes avec du papier récupéré.",
  ]],
  ["Courrier", "Mauvaise boîte aux lettres", "Un destinataire introuvable", "personal", [
    "La salle des fêtes a expédié sa commande de neuf chaises à ton adresse.", "Une lettre annonce une adoption de poules à quelqu’un que tu ne connais pas.", "Une revue de mots croisés félicite le mauvais abonné pour un record.", "Un club de marche croit que ton immeuble est son point de rendez-vous.", "Une couturière t’écrit au sujet d’un costume déjà réglé par quelqu’un d’autre.", "Un architecte attend la validation d’un plan de niche pour chien.",
  ]],
  ["Courrier", "Une enveloppe avec un timbre ancien", "Une personne de la famille", "personal", [
    "Une cousine t’envoie le plan de la maison où vos parents ont grandi.", "On te demande de retrouver le titre d’un film vu lors d’un repas de famille.", "Un grand-oncle a conservé la toute première carte que tu lui avais écrite.", "Une tante cherche à rendre un peigne transmis dans la famille.", "Une cousine a complété trois branches d’un arbre généalogique.", "On te demande de dater une photo grâce à l’ancien vélo visible derrière.",
  ]],
  ["Courrier", "Une place à table", "Un collectif du voisinage", "expense", [
    "Un repas de rue fête la fin des travaux et demande une contribution par personne.", "Le collectif invite les voisins à une dégustation de plats cuisinés dans le quartier.", "Une soupe des voisins finance une sortie pour les enfants.", "Le nouveau restaurant ouvre un soir pour les gens de l’immeuble.", "Une boulangerie organise un cours suivi d’un petit déjeuner partagé.", "Un jardin collectif propose une soirée barbecue pour accueillir les nouveaux.",
  ]],
  ["Courrier", "Une part à récupérer", "Une association que tu connais", "credit", [
    "Il restait de l’argent dans le budget d’une sortie collective.", "Le prestataire de la fête a rendu une partie des arrhes.", "La caution d’une clef pour un ancien local t’est restituée.", "Le club a récupéré une assurance qu’il avait fait avancer aux participants.", "Le bénéfice d’une vente commune est partagé entre les personnes qui ont fourni des objets.", "Un deuxième paiement pour du matériel prêté est annulé.",
  ]],
  ["Courrier", "Le journal demande ton avis", "La rédaction du quartier", "personal", [
    "La rédaction hésite à publier une chronique sur les chats du quartier.", "Un article attribue un record de tricot à la mauvaise rue.", "On te demande quel commerce inviter à la prochaine chronique.", "Le journal veut écrire sur les premières locataires de ton immeuble.", "Une journaliste te demande où les enfants jouaient avant la création du parc.", "Le journal lance un appel aux lecteurs qui ont connu le kiosque avant sa rénovation.",
  ]],
  ["Courrier", "Un coup de pouce qui fait plaisir", "Une personne qui te connaît bien", "credit", [
    "Quelqu’un te renvoie un billet que tu avais prêté pour aider à un déménagement.", "Une ancienne connaissance te partage le prix d’un concours auquel tu l’avais aidée à participer.", "Un proche retrouve ta part d’une cagnotte de vacances.", "On t’envoie la différence après avoir revendu ensemble un vélo inutilisé.", "Une personne a vendu vos anciens jeux et pense à te rendre ta part.", "Un ancien groupe te restitue une avance pour un costume de scène.",
  ]],
  ["Courrier", "Une carte postale sans prévenir", "Une connaissance en voyage", "personal", [
    "La carte est envoyée de la ville où vous rêviez d’aller à seize ans.", "La personne a photographié une sculpture qui lui a fait penser à toi.", "On te demande de deviner où mène la passerelle sur la photo.", "La photo montre un lac et une note signale qu’il a neigé le lendemain.", "La personne s’est trompée de village et dit avoir trouvé mieux que prévu.", "La carte assure que tu aurais adoré le vieux cinéma où il a plu pendant la séance.",
  ]],
  ["Courrier", "L’annonce sur papier glacé", "Un prospectus anonyme", "spam", [
    "On te propose une carte de fidélité pour les escalators en panne.", "Une entreprise vante des cours de silence disponibles en version bruyante.", "Un bulletin annonce une livraison de brume sur rendez-vous.", "Un prospectus vend des cadres destinés aux photos que tu n’as pas prises.", "Le championnat des ombres cherche une personne pour remettre des médailles.", "Une école de bricolage propose un stage pour apprendre à remonter un meuble imaginaire.",
  ]],
  ["Courrier", "La vie de l’immeuble", "Une personne du bâtiment", "personal", [
    "Un voisin veut savoir à qui rendre un vélo remisé depuis le printemps.", "Une résidente propose de planter du basilic près des boîtes aux lettres.", "On te demande d’identifier la peluche qui attend à la loge.", "Le bâtiment a retrouvé une lampe utilisée pour son inauguration.", "Une voisine a mis un banc dans le hall et demande des idées pour le décorer.", "Le gardien veut remettre à la bonne personne un album déposé dans l’escalier.",
  ]],
  ["E-mail", "Abonnement au club des nuages", "Un expéditeur inconnu", "spam", [
    "On t’attribue un cumulonimbus en résidence secondaire.", "Un robot réclame un justificatif pour ton brevet de parapluie.", "Une mouette prétend administrer ton calendrier de pluie.", "Un message félicite ton ombre d’avoir obtenu une promotion.", "On t’inscrit au championnat mondial de sieste debout.", "Une newsletter exige de choisir un prénom pour le prochain brouillard.",
  ]],
  ["E-mail", "Un message douteux", "Une adresse inconnue", "spam", [
    "Une fausse billetterie annonce une place gratuite pour un concert annulé.", "Une prétendue banque te félicite pour un compte que tu n’as jamais ouvert.", "Un colis qui n’existe pas serait arrivé trois fois dans trois villes.", "Un concours te couronne alors que tu n’as jamais participé.", "Une facture de fax te parvient alors que tu n’as jamais eu de fax.", "Une prétendue application affirme que tes plantes ont acheté un forfait.",
  ]],
  ["E-mail", "Une régularisation en ta faveur", "Le service clientèle", "credit", [
    "Le train supprimé ouvre droit à une indemnité.", "L’organisateur d’un atelier annulé rembourse ta réservation.", "Un commerçant t’avait facturé la mauvaise référence.", "Une bibliothèque rembourse la pénalité d’un livre qu’elle avait déjà récupéré.", "Une assurance corrige son calcul de franchise.", "Un service de livraison te rembourse le supplément facturé par erreur.",
  ]],
  ["E-mail", "Un message entre collègues", "Une personne du boulot", "personal", [
    "Quelqu’un a retrouvé une photo de l’équipe avec le décor monté à l’envers.", "Un départ s’organise et on te demande un mot pour la carte commune.", "L’équipe cherche une idée de musique pour l’ouverture d’un événement.", "On t’envoie une vieille blague de bureau dont personne ne comprend la fin.", "Une collègue lance un échange de recettes pour les repas du midi.", "On te propose de noter les idées pour améliorer un espace de pause.",
  ]],
  ["E-mail", "Atelier près de chez toi", "La maison des associations", "expense", [
    "Une place s’est libérée dans un cours de réparation de vêtements.", "Un réparateur apprend à sauver les petits appareils du quotidien.", "Un atelier de cuisine propose de préparer des repas pour plusieurs jours.", "Une illustratrice propose une initiation au dessin des façades.", "Un horticulteur t’invite à fabriquer un pot pour un balcon.", "Un club prête des jumelles pour apprendre à observer les oiseaux.",
  ]],
  ["E-mail", "Petit mot inattendu", "Une vieille connaissance", "personal", [
    "Une ancienne voisine a photographié le square où vous jouiez.", "Quelqu’un te remercie d’un coup de main dont tu ne te souvenais plus.", "Un camarade a retrouvé une playlist que vous aviez préparée ensemble.", "Une personne que tu as aidée rend à son tour le même service à quelqu’un.", "Un ancien collègue te raconte ce qu’est devenu votre café préféré.", "Une connaissance te rend une photo qu’elle gardait depuis des années.",
  ]],
  ["E-mail", "Le prochain événement de la ville", "La lettre locale", "expense", [
    "Le marché fête l’arrivée des premières fraises avec un concours de tartes.", "Un planétarium ouvre exceptionnellement avant le lever du soleil.", "Des restaurateurs organisent une dégustation de soupes en plein air.", "Une compagnie propose une promenade théâtrale de nuit.", "Un musée prépare une visite des pièces habituellement fermées.", "Une friperie ouvre tôt pour vendre les stocks d’un ancien théâtre.",
  ]],
  ["E-mail", "Le reste de la caisse commune", "L’équipe organisatrice", "credit", [
    "La location d’une salle a coûté moins cher que prévu.", "La tombola a rendu la mise aux participants après une annulation.", "Un achat groupé de paniers de marché a bénéficié d’une remise.", "Les bénévoles rendent le surplus de l’apport demandé pour une brocante.", "Un festival a remboursé les tickets inutilisés des stands.", "Un prêt de matériel a annulé une dépense prévue pour une sortie.",
  ]],
  ["Courrier", "Une nouvelle lettre malgré ton refus", "{ex}", "safety", [
    "Une nouvelle enveloppe contient la même demande que tu avais déjà déclinée.", "Une lettre sans timbre a été déposée dans ta boîte après ta demande de ne plus être contacté.", "On te demande une réponse alors que tu avais déjà posé ta limite.", "Une enveloppe est arrivée chez ton voisin et porte ton prénom.", "Une carte reprend des propos insistants que tu avais déjà signalés.", "Un proche a reçu une lettre qui cherche à passer par lui pour te joindre.",
  ]],
  ["E-mail", "Des messages qui s’accumulent", "{ex}", "safety", [
    "Un nouvel e-mail arrive après ta demande de ne plus être contacté.", "Plusieurs réponses vides relancent un ancien fil de discussion.", "On te réclame encore une explication après ton refus de discuter.", "Un long message exige que tu répondes aujourd’hui même.", "Un nouveau message répète une invitation que tu as déjà déclinée.", "Une personne de ton entourage t’apprend avoir reçu un message te concernant.",
  ]],
];

export function mailEvent({ life, state, draw }: AdultContext): WeeklyEvent | undefined {
  if (state.week < 4 || state.recent.slice(0, 3).some(id => id.startsWith("mail-")) || draw(95201) >= .16) return;
  const ex = state.social?.history.find(entry => /rupture|séparation|divorce/i.test(entry.outcome));
  const available = topics.flatMap(([channel, subject, sender, kind, cases], topic) => {
    if (kind === "safety" && (!ex || state.blockedCorrespondent === ex.name)) return [];
    if (sender === "Ta grand-mère" && life.age >= 55) return [];
    if (sender === "Une personne du boulot" && (state.work.status === "looking" || life.age >= 65)) return [];
    return cases.map((story, variant) => ({
      channel, subject, sender: sender === "{ex}" ? ex?.name ?? sender : sender, kind, story, id: "mail-" + topic + "-" + variant,
    }));
  });
  const unread = available.filter(item => !state.correspondence?.some(entry => entry.id === item.id));
  const pool = unread.length ? unread : available;
  const mail = pool[Math.floor(draw(95203) * pool.length)];
  const amount = mail.kind === "credit" ? (mail.subject === "Un petit héritage" ? 350 : 30) + Math.floor(draw(95204) * 11) * 15 : 8 + Math.floor(draw(95205) * 14);
  const title = mail.channel + " · " + mail.subject;
  const archive = (choice: string) => ({ id: mail.id, title, note: mail.story + " " + choice, week: state.week });
  const reply = (label: string, note: string, well = 0, income = 0, cost?: number, ties = 0, block = false, karma = 0) =>
    decide(label, note, { well, cost, ties, karma, resolve: () => ({ income, correspondence: archive(note), blockedCorrespondent: block ? ex?.name : undefined }) });
  const options = {
    credit: [reply("Récupérer " + amount + " €", "Le versement figure au budget.", 3, amount), reply("Classer le message", "Tu classes le message sans demander le versement.")],
    expense: [reply("Participer", "Tu participes et ta contribution est inscrite dans le budget.", 4, 0, amount, 2, false, mail.subject === "Le quartier a besoin d’un coup de main" ? 6 : 0), reply("Passer mon tour", "Tu passes ton tour.")],
    personal: [decide("Écrire une réponse", "Tu peux choisir tes mots.", {
      letterPrompt: mail.sender, resolve: (_context, input) => {
        const intent = replyIntent(input);
        const ties = intent === "warm" ? 5 : intent === "distance" ? -4 : 2;
        const note = intent === "warm" ? "Ton message ravive ce lien."
          : intent === "distance" ? "Ta réponse pose une limite. Vous gardez vos distances."
          : "Tu prends le temps de répondre. Le contact reste ouvert.";
        return { ties, note, correspondence: { ...archive(note), reply: input } };
      },
    }), reply("Classer sans répondre", "Tu gardes le message dans tes archives.")],
    spam: [reply("Signaler comme indésirable", "Le message est marqué comme spam."), reply("Supprimer", "Tu supprimes le message.")],
    safety: [reply(mail.channel === "E-mail" ? "Garder une copie et bloquer" : "Garder une copie et signaler", mail.channel === "E-mail" ? "Tu conserves le message et bloques l’adresse." : "Tu conserves la lettre et signales les courriers répétés.", 2, 0, undefined, 0, true), reply("En parler à un proche", "Tu racontes ce qui se passe à une personne de confiance.", 3), reply("Ne pas répondre", "Tu gardes le silence.")],
  }[mail.kind];
  return {
    ...event(mail.id, title, mail.sender + " · " + mail.story, ...options),
    incomingMessage: mail.channel === "E-mail" ? { channel: "E-mail", sender: mail.sender, subject: mail.subject } as const : undefined,
  };
}
