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
