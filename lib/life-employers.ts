import { occupationById } from "./life-career-catalog";
import { hash } from "./life-social";

type Employer = { name: string; logo: number; recruiterRow: number; omitColumn?: number };

const employers: Record<string, Employer> = {
  food: { name: "Les Fours de Minuit", logo: 0, recruiterRow: 0 },
  build: { name: "Brique & Pignon", logo: 1, recruiterRow: 1 },
  care: { name: "Maison de santé Aube Claire", logo: 2, recruiterRow: 2 },
  tech: { name: "Octet Luciole", logo: 3, recruiterRow: 3 },
  retail: { name: "Le Marché des Petites Comètes", logo: 4, recruiterRow: 0, omitColumn: 2 },
  transport: { name: "Relais Boréal", logo: 5, recruiterRow: 1 },
  industry: { name: "Forges de l’Orbite", logo: 6, recruiterRow: 1 },
  nature: { name: "Les Serres de Brume", logo: 7, recruiterRow: 1 },
  culture: { name: "Studio Rideau Mauve", logo: 8, recruiterRow: 3 },
  office: { name: "Cabinet Plume Carrée", logo: 9, recruiterRow: 4, omitColumn: 3 },
  tourism: { name: "Hôtels du Dernier Train", logo: 10, recruiterRow: 0 },
  craft: { name: "L’Atelier des Trois Bobines", logo: 11, recruiterRow: 3 },
  sport: { name: "Club Plein Virage", logo: 12, recruiterRow: 0, omitColumn: 2 },
  science: { name: "Laboratoire Prisme Bleu", logo: 13, recruiterRow: 2, omitColumn: 0 },
  cars: { name: "Garage Roue Libre", logo: 14, recruiterRow: 1 },
  education: { name: "Campus Les Hautes Pages", logo: 15, recruiterRow: 4, omitColumn: 3 },
  public: { name: "Service public de Grand-Rivage", logo: 16, recruiterRow: 4 },
};

export function employerFor(occupation: string): Employer | undefined {
  const role = occupationById.get(occupation);
  if (!role) return;
  const sector = occupation === "webmaster" ? "tech" : occupation === "infographiste" ? "culture" : occupation.split("-")[0];
  return employers[sector];
}

export function recruiterFor(occupation: string, seed: number, replyWeek: number) {
  const employer = employerFor(occupation);
  if (!employer) return;
  const columns = [0, 1, 2, 3, 4].filter(column => column !== employer.omitColumn);
  const draw = hash(seed ^ Math.imul(replyWeek + 1, 56731) ^ Math.imul(employer.logo + 1, 16217));
  return { employer, portrait: employer.recruiterRow * 5 + columns[draw % columns.length] };
}
