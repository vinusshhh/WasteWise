const FALLBACK_DATA_URL = "./data/waste-guide.json";

let wasteCache = null;

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "any",
  "away",
  "can",
  "dispose",
  "do",
  "for",
  "get",
  "how",
  "i",
  "is",
  "it",
  "item",
  "kind",
  "me",
  "my",
  "need",
  "of",
  "old",
  "put",
  "should",
  "some",
  "take",
  "tell",
  "the",
  "these",
  "this",
  "throw",
  "to",
  "type",
  "used",
  "waste",
  "what",
  "where",
  "with"
]);

const TYPO_MAP = {
  alumunium: "aluminum",
  bateries: "batteries",
  batterys: "batteries",
  botle: "bottle",
  bottel: "bottle",
  cardbord: "cardboard",
  cloths: "clothes",
  eletronic: "electronic",
  eletronics: "electronics",
  flourescent: "fluorescent",
  garbaje: "garbage",
  glas: "glass",
  medcine: "medicine",
  napkines: "napkins",
  plastc: "plastic",
  recyle: "recycle",
  styrofoom: "styrofoam",
  thermacol: "thermocol",
  tubelight: "tube light"
};

const MATERIAL_HINTS = {
  aluminum: ["can", "foil", "tray"],
  cardboard: ["box", "carton", "packaging"],
  electronics: ["charger", "cable", "earphones", "keyboard", "mouse", "phone"],
  food: ["scraps", "leftover", "peel", "organic"],
  glass: ["bottle", "jar"],
  medicine: ["pill", "tablet", "capsule", "syrup"],
  paper: ["newspaper", "magazine", "receipt", "office"],
  plastic: ["bottle", "container", "wrapper", "packaging"],
  sanitary: ["diaper", "nappy", "pad", "sanitary"],
  textile: ["clothes", "shirt", "jeans", "fabric"],
  battery: ["aa", "aaa", "lithium", "cell", "power bank"]
};

const normalize = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const singularize = (token) => {
  if (token.endsWith("ies") && token.length > 4) {
    return `${token.slice(0, -3)}y`;
  }

  if (token.endsWith("s") && !token.endsWith("ss") && token.length > 3) {
    return token.slice(0, -1);
  }

  return token;
};

const cleanToken = (token) => singularize(TYPO_MAP[token] || token);

const tokenize = (value = "") =>
  normalize(value)
    .split(" ")
    .map(cleanToken)
    .filter((token) => token && !STOP_WORDS.has(token));

const expandQuery = (query) => {
  const tokens = tokenize(query);
  const expanded = new Set(tokens);

  for (const token of tokens) {
    if (MATERIAL_HINTS[token]) {
      MATERIAL_HINTS[token].forEach((hint) => expanded.add(hint));
    }

    for (const [material, hints] of Object.entries(MATERIAL_HINTS)) {
      if (hints.includes(token)) {
        expanded.add(material);
      }
    }
  }

  return [...expanded];
};

const scoreCandidate = (query, item) => {
  const queryTokens = expandQuery(query);
  const normalizedQuery = queryTokens.join(" ");
  if (!normalizedQuery) {
    return -1;
  }

  const candidateTerms = [item.name, ...(item.aliases || [])].map((term) => tokenize(term));
  let best = -1;

  for (const term of candidateTerms) {
    const termText = term.join(" ");

    if (termText === normalizedQuery) {
      best = Math.max(best, 100);
      continue;
    }

    if (termText.includes(normalizedQuery) || normalizedQuery.includes(termText)) {
      best = Math.max(best, 85);
      continue;
    }

    const shared = queryTokens.filter((token) => term.includes(token)).length;
    if (shared > 0) {
      const coverage = shared / Math.max(queryTokens.length, 1);
      best = Math.max(best, Math.min(92, 42 + shared * 14 + coverage * 18));
    }

    const queryHasPhrase = queryTokens.some((token) => termText.includes(token));
    if (queryHasPhrase) {
      best = Math.max(best, 56);
    }
  }

  return best;
};

const rankItems = (items, query) => {
  const ranked = items
    .map((item) => ({
      item,
      score: scoreCandidate(query, item)
    }))
    .filter((entry) => entry.score >= 0)
    .sort((left, right) => right.score - left.score);

  const [bestMatch] = ranked;

  return {
    match: bestMatch?.score >= 55 ? bestMatch.item : null,
    suggestions: ranked.slice(1, 4).map((entry) => entry.item),
    allItems: items
  };
};

const fetchJson = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Unable to load waste disposal guidance.");
  }

  return response.json();
};

export async function getWasteGuide() {
  if (wasteCache) {
    return wasteCache;
  }

  try {
    wasteCache = await fetchJson("/api/waste-guide");
  } catch (error) {
    wasteCache = await fetchJson(FALLBACK_DATA_URL);
  }

  return wasteCache;
}

export async function lookupWasteItem(query) {
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    if (!response.ok) {
      throw new Error("Search endpoint unavailable.");
    }

    return response.json();
  } catch (error) {
    const items = await getWasteGuide();
    return rankItems(items, query);
  }
}
