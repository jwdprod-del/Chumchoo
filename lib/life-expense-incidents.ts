import { budgetSurprise } from "./life-budget-surprises";
import { phoneIncident } from "./life-phones";
import { hash } from "./life-social";
import { isMotor, quoteClaim, type InsuranceKind, type Risk } from "./life-insurance";
import { longState } from "./life-long";
import { weeksPerMonth, weeksPerYear } from "./life-calendar";
import { commuteDistance, currentCommute } from "./life-commute";
import { vacationInProgress } from "./life-holidays";
import { retirementAge } from "./life-long";
import { skillLevels } from "./life-training";
import { vehicleMarketValue } from "./life-vehicles";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

type Bill = { id: string; title: string; story: string; label: string; min: number; spread: number; risk?: Risk };
const householdBills: Bill[] = [
  { id: "dentist", title: "Le rendez-vous chez le dentiste", story: "Une dent cassée doit être soignée. Il reste une somme à ta charge après les remboursements simulés.", label: "Dentiste · reste à charge", min: 130, spread: 310 },
  { id: "glasses", title: "Tes lunettes ont rendu l’âme", story: "La monture a cassé et les verres sont à remplacer. Tu récupères tes nouvelles lunettes cette semaine.", label: "Optique · reste à charge", min: 85, spread: 165 },
  { id: "phone", title: "Ton téléphone ne s’allume plus", story: "Sans téléphone, difficile de gérer les démarches de la semaine. Le réparateur te propose un devis ferme.", label: "Téléphone · réparation", min: 89, spread: 135 },
  { id: "utility", title: "Une régularisation des charges", story: "Le décompte du logement tombe. La régularisation reste à payer après les avances mensuelles.", label: "Charges · régularisation", min: 115, spread: 260 },
  { id: "laundry", title: "Une panne qui vide la corbeille", story: "La machine à laver lâche au mauvais moment. Entre la réparation et la laverie, il faut dégager une somme cette semaine.", label: "Linge · réparation et laverie", min: 80, spread: 220 },
  { id: "heating", title: "Un dépannage dans le logement", story: "Le chauffage ne démarre plus. L’intervention et les frais annexes du dépannage restent à ta charge dans la simulation.", label: "Logement · dépannage", min: 125, spread: 280 },
  { id: "toilet", title: "Les toilettes sont bouchées", story: "Le plombier intervient et te remet la facture du débouchage.", label: "Plombier · toilettes bouchées", min: 115, spread: 290, risk: "toilet" },
  { id: "gas-meter", title: "Un problème sur le compteur de gaz", story: "Le prestataire fait contrôler le compteur. Une intervention sur l’installation du logement reste à ta charge dans le jeu.", label: "Intervention · compteur de gaz", min: 135, spread: 340, risk: "gas-meter" },
  { id: "gas-leak", title: "Une fuite de gaz dans le logement", story: "Les secours et un technicien prennent la situation en charge. La réparation de l’installation entraîne des frais.", label: "Travaux après une fuite de gaz", min: 350, spread: 1100, risk: "gas-leak" },
  { id: "water", title: "Le plafond prend l’eau", story: "Une fuite chez le voisin endommage ton plafond et une partie de tes affaires. Les réparations sont chiffrées.", label: "Dégât des eaux du voisin", min: 580, spread: 2100, risk: "water" },
  { id: "neighbor-damage", title: "Le voisin du dessous signale une fuite", story: "Une fuite dans ton logement a abîmé le plafond du voisin. Il demande la prise en charge des dégâts.", label: "Dommages chez le voisin", min: 385, spread: 1000, risk: "liability" },
  { id: "burglary", title: "Un cambriolage à la maison", story: "Tu retrouves ta porte forcée et plusieurs objets ont disparu. La remise en état et le remplacement des biens ont un coût.", label: "Cambriolage et porte endommagée", min: 460, spread: 2400, risk: "burglary" },
  { id: "fire", title: "Des dégâts de fumée dans le logement", story: "Après un départ de feu maîtrisé, une entreprise intervient pour remettre le logement en état.", label: "Nettoyage et dégâts après l’incendie", min: 400, spread: 1650, risk: "fire" },

];
const vehicleClaims: Bill[] = [
  { id: "scrape", title: "Ton véhicule a été abîmé sur le parking", story: "Quelqu’un a endommagé ton véhicule sans laisser de coordonnées. Le garage te propose un devis.", label: "Réparation après un dommage en stationnement", min: 180, spread: 950, risk: "third-party" },
  { id: "theft", title: "Ton véhicule a été volé", story: "Le véhicule est retrouvé quelques jours plus tard. Il a besoin de réparations après le vol.", label: "Réparations après le vol du véhicule", min: 450, spread: 2400, risk: "theft" },
  { id: "hail", title: "La grêle a endommagé ton véhicule", story: "Après l’orage, le garage chiffre la remise en état.", label: "Réparations après la grêle", min: 260, spread: 1550, risk: "hail" },
  { id: "collision", title: "Un accrochage à la sortie du parking", story: "Tu es responsable de l’accrochage. Tu dois avancer le coût des réparations de ton propre véhicule.", label: "Dommages sur ton véhicule", min: 300, spread: 1750, risk: "collision" },
  { id: "other-damage", title: "Un rétroviseur abîmé lors d’une manœuvre", story: "Tu abîmes un autre véhicule en manœuvrant. Le propriétaire te transmet la facture.", label: "Dommages causés à un autre véhicule", min: 155, spread: 460, risk: "liability" },
];
const ownModes = ["bike", "scooter", "moto", "car"] as const;
const publicModes = ["bus", "metro", "train"];

function vehicleIncident(context: AdultContext) {
  const { state, life, draw } = context;
  const vehicle = state.long?.transport;
  if (!vehicle || !ownModes.some(mode => mode === vehicle.kind)) return;
  const { kind } = vehicle;
  const age = Math.max(0, state.week - (vehicle.acquired ?? state.week)) / weeksPerYear;
  const price = vehicleMarketValue(vehicle);
  const premium = kind === "car" ? Math.min(1, Math.max(0, (price - 3100) / 55000)) : 0;
  const rate = (kind === "car" ? .19 - premium * .145 : kind === "bike" ? .12 : .15) + Math.min(.09, age * .009);
  if (state.recent.some(id => id.startsWith("forced-vehicle-")) || draw(73371) >= rate) return;
  const distance = commuteDistance(life, state.long);
  const mechanic = skillLevels(life, state).mecanique ?? 0;
  const variant = Math.min(2, Math.floor(draw(73373) * 3));
  const jobs = {
    bike: [["Pneu crevé", 30], ["Chaîne cassée", 52], ["Freins à refaire", 74]],
    scooter: [["Pneu du scooter crevé", 95], ["Batterie du scooter à changer", 135], ["Dépannage du scooter", 215]],
    moto: [["Pneu de la moto crevé", 145], ["Transmission de la moto à refaire", 245], ["Dépannage de la moto", 365]],
    car: [["Pneu endommagé", 165], ["Panne électrique", 325], ["Grosse réparation au garage", 540]],
  };
  if (kind !== "bike" && kind !== "scooter" && kind !== "moto" && kind !== "car") return;
  const [title, base] = jobs[kind][variant] as [string, number];
  const cost = Math.min(650, Math.round(base * (1 + premium * 2.4) + (kind === "car" ? Math.min(80, distance * 1.4) : 0)));
  const affordable = Math.ceil(cost * (mechanic >= 45 ? .62 : .8));
  return event("forced-vehicle-" + kind, title,
    (vehicle.label ?? currentCommute(life, state.long).label) + " doit passer à l’atelier. La panne entraîne une dépense cette semaine.",
    pay("Payer la réparation et reprendre mon trajet", cost, "Ton véhicule est remis en état. La facture apparaît dans le bilan.", { expense: "Réparation · " + title, essential: true, stress: 5 }),
    pay(mechanic >= 45 ? "Faire une partie de l’entretien et payer les pièces" : "Choisir l’atelier économique et m’organiser",
      affordable, "La réparation te coûte moins cher, avec du temps et des efforts en plus.", { expense: "Réparation économique · " + title, essential: true, exertion: 8, stress: 7 }));
}

function billEvent(context: AdultContext, bill: Bill, id: string, cost: number, kind: InsuranceKind) {
  const long = longState(context.state.long);
  const claim = bill.risk && quoteClaim(long, context.state.week, kind, bill.risk, cost, bill.label);
  if (!claim) return event(id, bill.title, bill.story,
    pay("Régler la note", cost, "Tu règles cette dépense imprévue. Elle figure dans ton budget.", { expense: bill.label, essential: true, stress: 5 }));
  if (!claim.amount) return event(id, bill.title, bill.story + " Aucun remboursement prévu avec ton contrat actuel : garantie exclue ou montant inférieur à la franchise.",
    pay("Régler la note", cost, "Tu règles la facture à tes frais.", { expense: bill.label, essential: true, stress: 7 }));
  return event(id, bill.title, bill.story + " " + claim.insurer + " peut rembourser " + claim.amount
    + " € après traitement du dossier. Ton reste à charge sera de " + (cost - claim.amount) + " €.",
    pay("Payer et déclarer le sinistre", cost, "La facture est payée. Le remboursement apparaîtra dans un prochain bilan.", {
      expense: bill.label, essential: true, stress: 4, resolve: () => ({ long: { insuranceClaims: [...(long.insuranceClaims ?? []), claim] } }),
    }),
    pay("Payer sans déclarer", cost, "Tu règles la facture sans demander de remboursement.", { expense: bill.label, essential: true, stress: 6 }));
}

export function expenseIncident(context: AdultContext) {
  const { state, life, month, draw } = context;
  const previous = state.lastLifeIncident ?? (state.lastHouseholdBillMonth === undefined ? undefined : (state.lastHouseholdBillMonth - 1) * weeksPerMonth + 2);
  if (state.week < 2 || state.week % weeksPerMonth < 2 || previous !== undefined && state.week - previous < weeksPerMonth) return;
  if (vacationInProgress(state.trip, state.week)) return;
  const lastMajor = state.lastMajorIncident ?? 0;
  const months = 4 + hash(life.seed ^ lastMajor ^ 73401) % 2;
  if (month - (Math.floor(lastMajor / weeksPerMonth) + 1) >= months) {
    const surprise = budgetSurprise(context, true);
    if (surprise) return { ...surprise, incident: "major" as const };
    const bigHome = householdBills.filter(bill => bill.spread >= 1000 && !state.recent.includes("forced-home-" + bill.id));
    const bigVehicle = isMotor(state.long?.transport) ? vehicleClaims.filter(bill => bill.spread >= 1500) : [];
    const pool = [...bigHome, ...bigVehicle];
    const bill = pool[Math.floor(draw(73403) * pool.length)] ?? householdBills.find(item => item.id === "water")!;
    const motor = bigVehicle.includes(bill);
    const cost = Math.max(700, Math.round((bill.min + bill.spread * draw(73405)) / 5) * 5);
    return { ...billEvent(context, bill, (motor ? "forced-motor-claim-" : "forced-home-") + bill.id, cost, motor ? "motor" : "home"), incident: "major" as const };
  }
  const ordinary = ordinaryIncident(context);
  return ordinary && { ...ordinary, incident: "ordinary" as const };
}

function ordinaryIncident(context: AdultContext) {
  const { state, life, draw } = context;
  const phone = phoneIncident(context);
  if (phone) return phone;
  const commute = currentCommute(life, state.long);
  const employed = state.work.status === "working" && life.age < retirementAge;
  if (!commute.reason && employed && publicModes.includes(commute.mode) && !state.recent.includes("forced-strike") && draw(73375) < .105) {
    const distance = commuteDistance(life, state.long);
    const fare = Math.min(520, Math.round(54 + distance * 7.5));
    const closeFriend = state.social?.friends.some(person => person.strength >= 65);
    return event("forced-strike", "Grève sur ton trajet",
      "Plus de " + commute.label.toLowerCase() + " sur ton trajet cette semaine. Le taxi remplace les trajets interrompus. Si tu restes chez toi, la semaine ne sera pas payée.",
      pay("Prendre le taxi pour assurer mes heures", fare, "Tu paies les trajets de remplacement et tu conserves ta paie.", { essential: true, expense: "Taxi · grève des transports", stress: 7 }),
      ...(closeFriend ? [pay("Partager les trajets avec un proche", Math.ceil(fare * .31),
        "Ton proche se libère. Tu participes au carburant et tu travailles cette semaine.", { essential: true, expense: "Covoiturage · grève", ties: 3 })] : []),
      decide("Rester chez moi et renoncer à la paie de la semaine", "Tu évites le taxi. Les heures de cette semaine ne seront pas payées.",
        { stress: 12, resolve: () => ({ missedPay: true }) }));
  }
  const repair = vehicleIncident(context);
  if (repair) return repair;
  const pool = householdBills.filter(bill => bill.spread < 1000 && (!bill.risk || state.long?.care !== "residence")
    && !state.recent.includes("forced-home-" + bill.id));
  const listing = state.long?.home?.listing;
  if (listing !== undefined && [12, 13, 16].includes(listing) && draw(6869) < .24) {
    pool.push({ id: "home-repair", title: "Des travaux à prévoir", story: "Ton logement acheté à rénover a besoin d’une réparation.",
      label: "Travaux du logement", min: 320, spread: 180 });
  }
  const bill = pool[Math.floor(draw(73379) * pool.length)] ?? householdBills[0];
  const cost = Math.round((bill.min + bill.spread * draw(73381)) / 5) * 5;
  return billEvent(context, bill, "forced-home-" + bill.id, cost, "home");
}
