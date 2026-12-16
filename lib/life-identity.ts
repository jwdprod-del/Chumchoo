import { localNames, traditionalNames } from "./life-names";

export type NameStyle = "feminine" | "masculine" | "mixed";
export type Gender = "woman" | "man" | "transWoman" | "transMan" | "nonbinary";

export const genderLabels: Record<Gender, string> = {
  woman: "Femme", man: "Homme", transWoman: "Femme trans", transMan: "Homme trans", nonbinary: "Personne non binaire",
};

export function heroPronoun(gender: Gender) {
  if (gender === "nonbinary") return "iel";
  return gender === "man" || gender === "transMan" ? "il" : "elle";
}

export const nameStyles: Record<Gender, NameStyle> = {
  woman: "feminine", man: "masculine", transWoman: "feminine", transMan: "masculine", nonbinary: "mixed",
};

const regionalStyles: Record<string, [feminine: string, mixed?: string]> = {
  AR: ["Lucía Valentina Martina Catalina Sofía Olivia Alma Milagros Amalia Clotilde Dolores Eulalia Encarnación Mercedes Nélida"],
  AU: ["Charlotte Matilda Ruby Isla Chloe Amelia Grace Harriet Agnes Edith Ethel Florence Ivy Mabel Violet"],
  CA: ["Alice Florence Rosalie Juliette Clara Maya Charlotte Alphonsine Aurore Berthe Cécile Eugénie Flavie Rose-Alma", "Avery"],
  CN: ["Xiaohong Hongmei Yuhua Xiuying Meiling Yulan Xiaofang Lan Ting Jiaxin Yinuo Yutong Yuxin Jiaqi Jinlan Lanying Meiying Shuying Xiuzhen", "Jianhua Heping Minghua Jing Yuxuan Zihan Zixuan Yichen Zimo Siyu Xinran Qing Ning Bo Jun Tao Wei Baozhen Guozhen Yuzhen"],
  DE: ["Agnes Berta Erna Frieda Gertrud Hedwig Ilse"],
  ES: ["Amparo Asunción Consuelo Dolores Pilar Rosario Vicenta"],
  FI: ["Aino Kerttu Helmi Eeva Maarit Sofia Aada Venla Aili Aune Hilma Ilmi Inkeri Lempi Saima"],
  FR: ["Apolline Romy Adèle Lina Romane Inès Nina Zoé Berthe Clotilde Eugénie Fernande Germaine Hortense Joséphine Léontine Marcelle Suzanne Yvonne", "Camille Lou Sacha"],
  GB: ["Agnes Beatrice Dorothy Edith Ethel Florence Margaret"],
  IE: ["Aoife Bríd Deirdre Eithne Gráinne Máire Niamh"],
  IN: ["Annapurna Aparna Bhagwati Kamala Lakshmi Meenakshi Parvati Savitribai"],
  IT: ["Adele Agata Amalia Assunta Carmela Concetta Grazia"],
  JP: ["Sakura Hana Himari Yui Akari Mei Riko Koharu Chiyoko Fumiko Haruko Kiyoko Sachiko Shizuko Yoshiko", "Akira Hinata Ren Aoi Rin"],
  KH: ["Bopha Chenda Kunthea Maly Nary Sreypov", "Sophea Sopheap Dara Chantha Phalla Pisey Rachana Rathana Sokha Sokun Vanna Vicheka"],
  KR: ["Seo-yun Ha-eun Seo-yeon Min-ji Ye-eun Da-eun Seo-hyeon Su-a Gyeong-ja Sun-ja In-suk Mi-suk Hye-jin Ji-yeong Eun-ji Jeong-ja Yeong-ja Chun-ja Bok-sun Yeong-suk Jeong-suk", "Ji-u Ji-min Su-bin Yu-jin Ji-ho Jeong-hui Yeong-hui"],
  MA: ["Yasmine Imane Asmae Meryem Fatima Khadija Malika Zineb Aïcha Amina Fatima-Zahra Halima Rahma Zohra", "Nour"],
  NO: ["Åse Astrid Bergljot Borghild Gudrun Ingeborg Sigrid"],
  PE: ["Camila Mariana Valeria Luciana Antonella Adriana Marisol Maribel Adela Amalia Candelaria Carmen Domitila Graciela Rosa", "Inti"],
  PL: ["Agnieszka Bronisława Helena Jadwiga Kazimiera Wanda Zofia"],
  PT: ["Inês Matilde Leonor Beatriz Mariana Joana Catarina Teresa Adelaide Amélia Conceição Deolinda Emília Graça Lurdes"],
  SN: ["Aïssatou Awa Bineta Coumba Daba Dieynaba Fatou Fatoumata Khoudia Mariama Ndeye Sokhna Yacine Aminata", "Mame"],
  TN: ["Amira Asma Dorra Emna Farah Inès Leïla Mariem Sarra Yosra Aïcha Aziza Habiba Khadija Saïda Zohra", "Nour"],
  TR: ["Emine Fatma Hatice Makbule Meryem Nuriye Şerife"],
  TW: ["Hsin-yi Wan-ting Pei-shan Mei-ling Shu-fen Chun-mei Chun-hua Li-hua Su-chen", "Chia-wei Yu-hsuan Yi-chen Tzu-han Po-yu Yu-ting Chia-ying Ting-yu Yu-chieh Tzu-yu Yu-wen Jia-yi Tzu-ching"],
  US: ["Alice Cora Dorothy Eleanor Ida Lillian Mabel"],
};

// Common spellings from the larger regional pool also cover older saves.
const commonNames: Record<NameStyle, string> = {
  feminine: "Marie Nathalie Sylvie Isabelle Sandrine Sophie Céline Catherine Christine Valérie Chantal Véronique Laurence Monique Martine Caroline Julie Mélanie Audrey Delphine Émilie Aurélie Laure Laura Manon Clara Margaux Léa Emma Marie-Claire Sylviane Nicole Hélène Pauline Stéphanie Alexandra Laetitia Élodie Virginie Fabienne Patricia Francine Karine Élisabeth Denise Josette Mireille Pascale Annie Anne Marie-Anne Édith Brigitte Béatrice Mirella Fanny Estelle Amélie Sandie Jennifer Jessica Jasmine Yasmine Linda Carmen Maria Ana Isabel Rosa Elena Gabriela Paula Marta Julia Daniela Teresa Fernanda Helena Paola Valentina Victoria Carolina Adriana Beatriz Alejandra Andrea-Clara Cristina Marina Emilia Keiko Yoko Kumiko Naoko Noriko Yumi Tomoko Ayumi Satomi",
  masculine: "Nicolas David Julien Philippe Christophe Thomas Sébastien Pierre Stéphane Laurent Michel Mohamed Éric Kevin Alexandre Alain Patrick Guillaume Olivier Romain Vincent Bernard Sylvain Pascal Gérard Jacques Jean Jean-Pierre Jean-Marc Jean-Paul François Frédéric Gilles Christian Daniel Antoine Mathias Mathis Matthieu Mathieu Cédric Arnaud Benoît Baptiste Maxime Hugo Clément Raphaël Loïc Quentin Fabien Lucas Yann Yannick Adrien Damien Jérôme Thierry Lionel Ludovic Rémi Renaud Denis Marc Bruno Luc Xavier Serge Roberto Carlos Eduardo Pedro Miguel José Juan Antonio Jorge Luis Pablo Ricardo Alejandro Javier Sergio Manuel Andrés Alberto Paulo Rodrigo Felipe André Marcelo Fernando Francesco Marco Giovanni Luca Alessandro Daisuke Hiroshi Takashi Kenji Tatsuya Kenta Masahiro Takuya Shota",
  mixed: "Dominique Claude Frédérique Sidney Sydney Taylor Casey Riley Robin Sam Alex Charlie Kim Andrea Ariel Morgan Jordan",
};

export const fallbackNames: Record<NameStyle, readonly string[]> = {
  feminine: ["Lina", "Inès", "Maya", "Sarah", "Nora", "Éva", "Aïcha", "Sofia", "Jade", "Anaïs", "Leïla", "Nina", "Louise"],
  masculine: ["Adam", "Gabriel", "Nassim", "Samuel", "Éliott", "Rayan", "Alexis", "Noé", "Louis", "Jules", "Yanis", "Léo", "Amir", "David"],
  mixed: ["Lou", "Charlie", "Alex", "Ariel", "Morgan", "Camille", "Sacha", "Robin", "Andrea", "Noa", "Sam", "Alix"],
};

export function normalizeName(name: string) {
  return name.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

const stylesByCountry = new Map<string, Map<string, NameStyle>>();
const globalStyles = new Map<string, NameStyle>();

function indexName(index: Map<string, NameStyle>, name: string, style: NameStyle) {
  const key = normalizeName(name);
  const known = index.get(key);
  index.set(key, known && known !== style ? "mixed" : style);
}

for (const [country, [feminine, mixed = ""]] of Object.entries(regionalStyles)) {
  const names = new Map<string, NameStyle>();
  const feminineKeys = new Set(feminine.split(" ").map(normalizeName));
  const mixedKeys = new Set(mixed.split(" ").map(normalizeName));
  for (const name of [...(localNames[country] ?? []), ...(traditionalNames[country] ?? [])]) {
    const key = normalizeName(name);
    const style = mixedKeys.has(key) ? "mixed" : feminineKeys.has(key) ? "feminine" : "masculine";
    indexName(names, name, style);
    indexName(globalStyles, name, style);
  }
  stylesByCountry.set(country, names);
}
for (const [style, names] of Object.entries(commonNames)) {
  for (const name of names.split(" ")) indexName(globalStyles, name, style as NameStyle);
}
for (const [style, names] of Object.entries(fallbackNames)) {
  for (const name of names) indexName(globalStyles, name, style as NameStyle);
}

export function nameStyle(name: string, country?: string): NameStyle | undefined {
  const key = normalizeName(name);
  return (country && stylesByCountry.get(country)?.get(key)) || globalStyles.get(key);
}

export function namesForStyle(style: NameStyle, country?: string, preferred: readonly string[] = [], excluded: readonly string[] = []) {
  const used = new Set(excluded.map(normalizeName));
  const available = (name: string) => !used.has(normalizeName(name));
  const matches = (name: string) => {
    const named = nameStyle(name, country);
    return available(name) && (named === style || style !== "mixed" && named === "mixed");
  };
  const local = [...new Set([...preferred, ...(country ? localNames[country] ?? [] : []), ...(country ? traditionalNames[country] ?? [] : [])])].filter(matches);
  if (local.length) return local;

  const fallback = [...fallbackNames[style], ...commonNames[style].split(" ")].filter(available);
  if (fallback.length) return fallback;

  const allStyles = Object.values(commonNames).flatMap(names => names.split(" ")).filter(available);
  if (allStyles.length) return allStyles;

  const prefix = fallbackNames[style][0];
  const suffix = commonNames[style].split(" ");
  let index = 0;
  let candidate: string;
  do {
    candidate = prefix + "-" + suffix[index % suffix.length] + (index < suffix.length ? "" : "-" + (1 + Math.floor(index / suffix.length)));
    index++;
  } while (!available(candidate));
  return [candidate];
}

export function genderForName(name: string, suggested: Gender, country?: string): Gender {
  const style = nameStyle(name, country);
  if (!style || style === "mixed" || style === nameStyles[suggested]) return suggested;
  return style === "feminine" ? "woman" : "man";
}
