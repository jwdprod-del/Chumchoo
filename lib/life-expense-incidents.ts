import { phoneIncident } from "./life-phones";
import { isMotor, quoteClaim, type InsuranceKind, type Risk } from "./life-insurance";
import { longState, retirementAge } from "./life-long";
import { weeksPerMonth, weeksPerYear } from "./life-calendar";
import { commuteDistance, currentCommute } from "./life-commute";
import { vacationInProgress } from "./life-holidays";
import { skillLevels } from "./life-training";
import { vehicleMarketValue } from "./life-vehicles";
import { decide, event, pay, type AdultContext, type WeeklyChoice } from "./life-weekly-choice";

type Bill = { id: string; title: string; story: string; label: string; min: number; spread: number; risk?: Risk; relocation?: boolean };
const householdBills: Bill[] = [
  { id: "dentist", title: "Le rendez-vous chez le dentiste", story: "Une dent cassée doit être soignée. Il reste une somme à ta charge après les remboursements simulés.", label: "Dentiste · reste à charge", min: 30, spread: 55 },
  { id: "glasses", title: "Tes lunettes ont rendu l’âme", story: "La monture a cassé et les verres sont à remplacer. Tu récupères tes nouvelles lunettes cette semaine.", label: "Optique · reste à charge", min: 20, spread: 55 },
  { id: "phone", title: "Ton téléphone ne s’allume plus", story: "Sans téléphone, difficile de gérer les démarches de la semaine. Le réparateur te propose un devis ferme.", label: "Téléphone · réparation", min: 25, spread: 50 },
  { id: "utility", title: "Une régularisation des charges", story: "Le décompte du logement tombe. La régularisation reste à payer après les avances mensuelles.", label: "Charges · régularisation", min: 20, spread: 60 },
  { id: "laundry", title: "Une panne qui vide la corbeille", story: "La machine à laver lâche au mauvais moment. Entre la réparation et la laverie, il faut dégager une somme cette semaine.", label: "Linge · réparation et laverie", min: 20, spread: 50 },
  { id: "heating", title: "Un dépannage dans le logement", story: "Le chauffage ne démarre plus. L’intervention et les frais annexes du dépannage restent à ta charge dans la simulation.", label: "Logement · dépannage", min: 30, spread: 55 },
  { id: "toilet", title: "Les toilettes sont bouchées", story: "Le plombier intervient et te remet la facture du débouchage.", label: "Plombier · toilettes bouchées", min: 35, spread: 50, risk: "toilet" },
  { id: "gas-meter", title: "Un problème sur le compteur de gaz", story: "Le prestataire fait contrôler le compteur. Une intervention sur l’installation du logement reste à ta charge dans le jeu.", label: "Intervention · compteur de gaz", min: 35, spread: 50, risk: "gas-meter" },
  { id: "gas-leak", title: "Une fuite de gaz dans le logement", story: "Les secours et un technicien prennent la situation en charge. La réparation de l’installation entraîne des frais.", label: "Travaux après une fuite de gaz", min: 350, spread: 1100, risk: "gas-leak" },
  { id: "water", title: "Le plafond prend l’eau", story: "Une fuite chez le voisin endommage ton plafond et une partie de tes affaires. Les réparations sont chiffrées.", label: "Dégât des eaux du voisin", min: 580, spread: 2100, risk: "water" },
  { id: "neighbor-damage", title: "Le voisin du dessous signale une fuite", story: "Une fuite dans ton logement a abîmé le plafond du voisin. Il demande la prise en charge des dégâts.", label: "Dommages chez le voisin", min: 385, spread: 1000, risk: "liability" },
  { id: "burglary", title: "Un cambriolage à la maison", story: "Tu retrouves ta porte forcée et plusieurs objets ont disparu. La remise en état et le remplacement des biens ont un coût.", label: "Cambriolage et porte endommagée", min: 460, spread: 2400, risk: "burglary" },
  { id: "fire", title: "Un incendie rend ton logement inhabitable", story: "Après le départ de feu, tu dois quitter le logement. Il faut reloger ton foyer et remplacer des affaires endommagées.", label: "Incendie · dégâts et relogement", min: 1150, spread: 1850, risk: "fire", relocation: true },
  { id: "storm", title: "Une tempête endommage ton logement", story: "Le vent et la pluie ont abîmé des fenêtres et tes affaires. Il faut mettre le logement à l’abri et réparer les dégâts.", label: "Dégâts après une tempête", min: 820, spread: 1400, risk: "storm" },
];
const vehicleClaims: Bill[] = [
  { id: "scrape", title: "Ton véhicule a été abîmé sur le parking", story: "Quelqu’un a endommagé ton véhicule sans laisser de coordonnées. Le garage te propose un devis.", label: "Réparation après un dommage en stationnement", min: 180, spread: 950, risk: "third-party" },
  { id: "theft", title: "Ton véhicule a été volé", story: "Le véhicule est retrouvé quelques jours plus tard. Il a besoin de réparations après le vol.", label: "Réparations après le vol du véhicule", min: 450, spread: 2400, risk: "theft" },
  { id: "hail", title: "La grêle a endommagé ton véhicule", story: "Après l’orage, le garage chiffre la remise en état.", label: "Réparations après la grêle", min: 260, spread: 1550, risk: "hail" },
  { id: "collision", title: "Un accrochage à la sortie du parking", story: "Tu es responsable de l’accrochage. Tu dois avancer le coût des réparations de ton propre véhicule.", label: "Dommages sur ton véhicule", min: 300, spread: 1750, risk: "collision" },
  { id: "other-damage", title: "Un rétroviseur abîmé lors d’une manœuvre", story: "Tu abîmes un autre véhicule en manœuvrant. Le propriétaire te transmet la facture.", label: "Dommages causés à un autre véhicule", min: 155, spread: 460, risk: "liability" },
];
const minorExpenseLimit = 85;
const majorIncidentInterval = weeksPerYear / 2;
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
  const cost = Math.min(minorExpenseLimit, Math.round(base * .3 * (1 + premium * .3) + (kind === "car" ? Math.min(15, distance) : 0)));
  const affordable = Math.ceil(cost * (mechanic >= 45 ? .62 : .8));
  return event("forced-vehicle-" + kind, title,
    (vehicle.label ?? currentCommute(life, state.long).label) + " a besoin d’un petit dépannage. Une réparation ciblée suffit pour reprendre ton trajet.",
    pay("Payer la réparation et reprendre mon trajet", cost, "Ton véhicule est remis en état. La facture apparaît dans le bilan.", { expense: "Réparation · " + title, essential: true, stress: 5 }),
    pay(mechanic >= 45 ? "Faire une partie de l’entretien et payer les pièces" : "Choisir l’atelier économique et m’organiser",
      affordable, "La réparation te coûte moins cher, avec du temps et des efforts en plus.", { expense: "Réparation économique · " + title, essential: true, exertion: 8, stress: 7 }));
}

function billEvent(context: AdultContext, bill: Bill, id: string, cost: number, kind: InsuranceKind) {
  const long = longState(context.state.long);
  const claim = bill.risk && quoteClaim(long, context.state.week, kind, bill.risk, cost, bill.label);
  const move: ReturnType<NonNullable<WeeklyChoice["resolve"]>> = bill.relocation && !long.home
    ? { rent: context.life.rent, long: { rental: "Logement de remplacement" } }
    : {};
  const story = bill.story + (bill.relocation
    ? long.home ? " Tu occupes un hébergement de secours pendant les travaux." : " Tu emménages dans un logement de remplacement au même loyer."
    : "");
  const payment = { expense: bill.label, essential: true, resolve: () => move };
  if (!claim?.amount) return event(id, bill.title, story + (claim ? " Aucun remboursement prévu avec ton contrat actuel : garantie exclue ou montant inférieur à la franchise." : ""),
    pay("Régler la note", cost, "Tu règles cette dépense imprévue. Elle figure dans ton budget.", { ...payment, stress: bill.risk ? 5 : 2 }));

  return event(id, bill.title, story + " " + claim.insurer + " peut rembourser " + claim.amount
    + " € après traitement du dossier. Ton reste à charge sera de " + (cost - claim.amount) + " €.",
    pay("Payer et déclarer le sinistre", cost, "La facture est payée. Le remboursement apparaîtra dans un prochain bilan.", {
      ...payment, stress: 4, resolve: () => ({ ...move, long: { ...move.long, insuranceClaims: [...(long.insuranceClaims ?? []), claim] } }),
    }),
    pay("Payer sans déclarer", cost, "Tu règles la facture sans demander de remboursement.", { ...payment, stress: 6 }));
}

export function expenseIncident(context: AdultContext) {
  const { state, draw } = context;
  const { week } = state;
  if (week < 2 || vacationInProgress(state.trip, week)) return;

  const canHaveHomeClaim = state.long?.care !== "residence";
  const canHaveMotorClaim = isMotor(state.long?.transport);
  if (week - (state.lastMajorIncident ?? -2) >= majorIncidentInterval && (canHaveHomeClaim || canHaveMotorClaim)) {
    const home = canHaveHomeClaim ? householdBills.filter(bill => bill.spread >= 1000) : [];
    const motor = canHaveMotorClaim ? vehicleClaims.filter(bill => bill.spread >= 1500) : [];
    const pool = [...home, ...motor];
    const previous = context.life.journal.find(entry => entry.week === state.lastMajorIncident)?.event;
    const different = pool.filter(bill => bill.title !== previous);
    const candidates = different.length ? different : pool;
    const bill = candidates[Math.floor(draw(73403) * candidates.length)];
    const kind = motor.includes(bill) ? "motor" : "home";
    const cost = Math.max(850, Math.round((bill.min + bill.spread * draw(73405)) / 5) * 5);
    return { ...billEvent(context, bill, "forced-" + kind + "-claim-" + bill.id, cost, kind), incident: "major" as const };
  }

  const previous = state.lastMinorIncident
    ?? (state.lastLifeIncident !== state.lastMajorIncident ? state.lastLifeIncident : undefined)
    ?? (state.lastHouseholdBillMonth === undefined ? -weeksPerMonth : (state.lastHouseholdBillMonth - 1) * weeksPerMonth);
  if (Math.floor(previous / weeksPerMonth) >= Math.floor(week / weeksPerMonth)) return;
  return { ...ordinaryIncident(context), incident: "ordinary" as const };
}

function ordinaryIncident(context: AdultContext) {
  const { state, life, draw } = context;
  const phone = phoneIncident(context, minorExpenseLimit);
  if (phone) return phone;
  const commute = currentCommute(life, state.long);
  const employed = state.work.status === "working" && life.age < retirementAge;
  if (!commute.reason && employed && publicModes.includes(commute.mode) && !state.recent.includes("forced-strike") && draw(73375) < .105) {
    const distance = commuteDistance(life, state.long);
    const fare = Math.min(minorExpenseLimit, Math.round(24 + distance * 2.5));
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
    pool.push({ id: "home-repair", title: "Des travaux à prévoir", story: "Ton logement acheté à rénover a besoin d’une petite réparation.",
      label: "Petite réparation du logement", min: 35, spread: 50 });
  }
  const bill = pool[Math.floor(draw(73379) * pool.length)] ?? householdBills[0];
  const cost = Math.round((bill.min + bill.spread * draw(73381)) / 5) * 5;
  return billEvent(context, bill, "forced-home-" + bill.id, cost, "home");
}
