export const relationshipGroups = [
  ["Entourage", [["friend", "Ami ou amie"], ["roommate", "Colocataire"]]],
  ["Famille", [["father", "Père"], ["mother", "Mère"], ["child", "Enfant"], ["daughter", "Enfant — fille"], ["son", "Enfant — garçon"], ["brother", "Frère"], ["sister", "Sœur"],
    ["cousin", "Cousin"], ["female_cousin", "Cousine"], ["uncle", "Tonton"], ["aunt", "Tata"], ["nephew", "Neveu"], ["niece", "Nièce"]]],
  ["Couple", [["partner", "Partenaire"], ["marriage", "Mariage"], ["husband", "Mari"], ["wife", "Épouse"], ["pacs", "PACS"], ["cohabitant", "Concubinage"]]],
] as const;

export type LinkKind = (typeof relationshipGroups)[number][1][number][0];
export type Relationship = LinkKind | "parent" | "sibling" | "cousin_neutral" | "nibling" | "aunt_uncle";
export type PlayerLink = { first_player: string; second_player: string; kind: LinkKind; invited_by: string | null };
export type SharedPlayerProfile = {
  player: string; name: string; age: number; city: string; country: string; sharing: boolean; activity: string[];
  display_name: string | null; avatar: number | null;
};
export type LinkedPlayer = { id: string; kind: Relationship; profile?: SharedPlayerProfile };

const labels = new Map<Relationship, string>([
  ...relationshipGroups.flatMap(([, options]) => [...options]),
  ["parent", "Parent"], ["sibling", "Frère ou sœur"], ["cousin_neutral", "Cousin ou cousine"], ["nibling", "Neveu ou nièce"], ["aunt_uncle", "Oncle ou tante"],
]);
const reciprocals: Partial<Record<LinkKind, Relationship>> = {
  father: "child", mother: "child", child: "parent", daughter: "parent", son: "parent", brother: "sibling", sister: "sibling",
  cousin: "cousin_neutral", female_cousin: "cousin_neutral", uncle: "nibling", aunt: "nibling",
  nephew: "aunt_uncle", niece: "aunt_uncle", husband: "marriage", wife: "marriage",
};

export const relationshipLabel = (kind: Relationship) => labels.get(kind) ?? "Proche";
export const playerProfileName = (profile: SharedPlayerProfile) => profile.display_name || profile.name;
export const linkedPlayerAnchor = (id: string) => "joueur-lie-" + id;

export function linkedPlayers(player: string, links: PlayerLink[], profiles: SharedPlayerProfile[]): LinkedPlayer[] {
  return links.flatMap(link => {
    if (link.first_player !== player && link.second_player !== player) return [];
    const id = link.first_player === player ? link.second_player : link.first_player;
    const kind = !link.invited_by || link.invited_by === player ? link.kind : reciprocals[link.kind] ?? link.kind;
    return [{ id, kind, profile: profiles.find(profile => profile.player === id && profile.sharing) }];
  });
}

export function assignLinkedRelatives<T extends { role: string }>(relatives: readonly T[], links: readonly LinkedPlayer[]) {
  const available = links.filter(link => link.profile);
  const items = relatives.map(relative => {
    const index = available.findIndex(link => link.kind === relative.role);
    return { relative, linked: index < 0 ? undefined : available.splice(index, 1)[0] };
  });
  return { items, remaining: available };
}
