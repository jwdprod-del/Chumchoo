export const nameLimit = 32;

const vulgarWords = new Set([
  "abruti", "abrutie", "batard", "batarde", "bite", "bordel", "branleur", "branleuse",
  "con", "connard", "connarde", "connasse", "conne", "couille", "couillon", "debil", "debile",
  "encule", "enculee", "enfoire", "enfoiree", "fdp", "merde", "nique",
  "ordure", "petasse", "pouffiasse", "putain", "putasse", "pute", "salope", "salopard",
  "salaud", "suceur", "tapette", "ta gueule", "nique ta mere", "fils de pute",
  "arsehole", "asshole", "bastard", "bitch", "bullshit", "cunt", "dickhead",
  "fuck", "fucker", "motherfucker", "shit", "slut", "whore",
]);
const vulgarPhrases = new Set([...vulgarWords].filter(word => word.includes(" ")).map(word => word.replaceAll(" ", "")));

export function containsProfanity(text: string) {
  const parts = text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").match(/[a-z0-9@$]+(?:![a-z0-9@$]+)*/g) ?? [];
  const normalized = parts.map(part => part.replace(/[013457@$!]/g, character => ({
    "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i",
  })[character] ?? character).replace(/(.)\1{2,}/g, "$1"));
  const disguised = normalized.join("").replace(/(.)\1{2,}/g, "$1");
  if (normalized.some(word => vulgarWords.has(word) || word.endsWith("s") && vulgarWords.has(word.slice(0, -1)))
    || vulgarWords.has(disguised) || vulgarPhrases.has(disguised)) return true;
  return [...vulgarWords].some(word => {
    const words = word.split(" ");
    return words.length > 1 && normalized.some((_, index) =>
      words.every((token, offset) => normalized[index + offset] === token));
  }) || normalized.some((_, index) => {
    const separated = normalized.slice(index, index + 16).join(" ").match(/^(?:[a-z] ){2,}[a-z](?= |$)/u)?.[0];
    return separated ? vulgarWords.has(separated.replaceAll(" ", "")) : false;
  });
}

export function checkLifeName(input: string): { name: string; error?: never } | { error: string; name?: never } {
  const name = input.normalize("NFC").trim().replace(/\s+/gu, " ");
  if (!name) return { error: "Écris un nom avant d’enregistrer." };
  if (Array.from(name).length > nameLimit) return { error: `Le nom doit faire ${nameLimit} caractères maximum.` };
  if (containsProfanity(name)) {
    return { error: "Ce nom contient une grossièreté. Essaie un autre nom." };
  }
  if (!/^\p{L}[\p{L}\p{M}\p{N}]*(?:[ .’'\-]\p{L}[\p{L}\p{M}\p{N}]*)*$/u.test(name)) {
    return { error: "Commence par une lettre. Tu peux aussi utiliser des chiffres, des espaces, des points, des apostrophes et des tirets." };
  }
  return { name };
}


// Character names are fictional first names. Other in-game names keep their own rules.
const blockedFirstNameVariants = new Set([
  "bitedur", "grossemoule", "grossepute", "niketamere", "niketamer", "niksa", "nikta",
  "putin", "putain", "connar", "konar", "konard", "salope", "saloppe", "salop", "salau",
  "seks", "sexe", "sex", "sexy", "porn", "porno", "pornographie", "penis", "vagin", "cyprine",
  "branlette", "teub", "teube", "tubite", "couy", "kouille", "kouilles", "bitebite",
  "fuk", "fuker", "phuck", "fakyou", "fuckyou", "sukmydik", "dick", "ballsack",
  "superconnard", "supercon", "superpute", "superbite", "ptitepute",
]);
const disguisedFirstNameTerms = /(?:connard|connasse|encul[eé]|filsdepute|mortaux|motherfuck|pornograph|suckmydick|nique(?:ta|sa)m[eè]re)/u;

export function checkPlayerFirstName(input: string): { name: string; error?: never } | { error: string; name?: never } {
  const name = input.normalize("NFC").trim();
  const length = Array.from(name).length;
  if (length < 2 || length > 24) return { error: "Choisis un prénom de 2 à 24 lettres." };
  if (!/^(?:\p{L}\p{M}*)+$/u.test(name)) return { error: "Utilise uniquement des lettres. Les accents sont acceptés." };
  const clean = name.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
  const compressed = clean.replace(/(.)\1+/gu, "$1");
  if (containsProfanity(name) || containsProfanity(compressed) || blockedFirstNameVariants.has(clean)
    || blockedFirstNameVariants.has(compressed) || disguisedFirstNameTerms.test(clean) || disguisedFirstNameTerms.test(compressed)) {
    return { error: "Ce prénom ressemble à un mot interdit. Essaie un autre prénom." };
  }
  return { name };
}
