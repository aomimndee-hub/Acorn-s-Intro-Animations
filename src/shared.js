export const ID = "com.acorn.intro-animations";
export const CHANNEL = `${ID}/play`;
export const MODAL_ID = `${ID}/cutscene`;
export const BASE = import.meta.env.BASE_URL;

const SETTINGS_KEY = `${ID}/settings`;
const DEFAULTS = {
  subtitle: "",
  reveal: true,
  volume: 0.8,
  animation: "crystal",
  caption: "CURTAIN CALL",
  accent: "#e60012",
  title: "ANCHOR",
  spicaTitle: "Spica",
  sortTitle: "Sortilege",
  forsakenRole: "infected",
  forsakenDisplay: "character",
};

/** Animations the GM can choose from. Add new ones here. */
export const ANIMATIONS = [
  {
    id: "crystal",
    label: "Break Through",
    description: "Cinematic reveal of one token, synced to music (about 30 s).",
    page: "intro.html",
  },
  {
    id: "assault",
    label: "All Out Attack",
    description: "Under maintenance: being reworked, so it can't be played for now.",
    page: "finisher.html",
    // Switched off until the rework: hidden from play, no context menu, ignored if broadcast.
    maintenance: true,
  },
  {
    id: "anchor",
    label: "Anchor",
    description: "Blue and white lyric cutscene: one token falls through sea, rain, film and sky (about 46 s).",
    page: "anchor.html",
  },
  {
    id: "compass",
    label: "Compass",
    description: "3D chrome lyrics, a vortex valley and a pocket compass; the token is bound by a golden rope and breaks free (about 47 s).",
    page: "compass.html",
  },
  {
    id: "spica",
    label: "Spica",
    description: "Silver starlight: words in an ornate halo, a rising star and the title on the drop, then the token is born from its constellation (about 49 s).",
    page: "spica.html",
  },
  {
    id: "sortilege",
    label: "Sortilege",
    description: "An opening title in three chapters (sepia, violet, lilac) ending on ~SORTILEGE~ the spellkeeper. No token needed (about 19 s).",
    page: "sortilege.html",
    noToken: true,
  },
  {
    id: "star",
    label: "Star that doesn't Exist",
    description: "Feathers, crystal shards and a pastel moon in deep space; the token floats in starlight toward a star that was never there (about 43 s).",
    page: "star.html",
  },
  {
    id: "separate",
    label: "SEPARATE",
    description: "Pink and blue: the token rises from the fog, clouds, it and a blue figure pull apart, a burning star and a chrome title (about 27 s).",
    page: "separate.html",
  },
  {
    id: "eye",
    label: "????",
    description: "An eye in the dark and lines of redacted text; with a token selected, the last line becomes its name over its faint shadow (about 23 s).",
    page: "eye.html",
    noToken: true,
    optionalToken: true,
  },
  {
    id: "lasthope",
    label: "The Last Hope",
    description: "A crystal, the people's wish, a magic circle, a sword in the dark sky and a temple; a selected token and its name appear in the dark at the end (32 s).",
    page: "lasthope.html",
    noToken: true,
    optionalToken: true,
  },
  {
    id: "forsaken",
    label: "Rochas313",
    description: "3D Roblox cutscene to the FORSAKEN cover: the tree Nosoi spreads in red. The player is the infected one or the one it calls (about 88 s).",
    page: "forsaken.html",
  },
];

// "slash" was the previous name of the two-token finisher.
export const animationById = (id) =>
  ANIMATIONS.find((a) => a.id === (id === "slash" ? "assault" : id)) || ANIMATIONS[0];

export function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(patch) {
  const next = { ...loadSettings(), ...patch };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: settings just won't persist */
  }
  return next;
}

/** Name shown on the token label, falling back to the item name. */
export function tokenName(item) {
  const label = item?.text?.plainText?.trim();
  return label || item?.name || "Unknown";
}

/** Build the payload every client needs to play the cutscene. */
export function payloadFor(item, overrides = {}) {
  const settings = loadSettings();
  return {
    itemId: item.id,
    imageUrl: item.image?.url || "",
    name: overrides.name ?? tokenName(item),
    subtitle: overrides.subtitle ?? settings.subtitle,
    reveal: overrides.reveal ?? settings.reveal,
    revealBy: overrides.revealBy || "",
    nonce: Math.random().toString(36).slice(2),
  };
}

const tokenInfo = (item) => ({
  url: item.image?.url || "",
  mime: item.image?.mime || "",
  name: tokenName(item),
});

/** Payload for All Out Attack: 1-4 team tokens, one of them the lead, and 1 target. */
export function assaultPayload(team, leadIndex, target, overrides = {}) {
  const settings = loadSettings();
  return {
    animation: "assault",
    team: team.slice(0, 4).map(tokenInfo),
    leadIndex,
    target: tokenInfo(target),
    caption: overrides.caption ?? settings.caption,
    accent: overrides.accent ?? settings.accent,
    nonce: Math.random().toString(36).slice(2),
  };
}

/** Payload for Star that doesn't Exist: one token and its name. */
export function starPayload(item, overrides = {}) {
  const settings = loadSettings();
  return {
    animation: "star",
    itemId: item.id,
    imageUrl: item.image?.url || "",
    mime: item.image?.mime || "",
    name: overrides.name ?? tokenName(item),
    reveal: overrides.reveal ?? settings.reveal,
    revealBy: overrides.revealBy || "",
    nonce: Math.random().toString(36).slice(2),
  };
}

/** Payload for Spica: one token, its name and the title card text. */
export function spicaPayload(item, overrides = {}) {
  const settings = loadSettings();
  return {
    animation: "spica",
    itemId: item.id,
    imageUrl: item.image?.url || "",
    mime: item.image?.mime || "",
    name: overrides.name ?? tokenName(item),
    title: overrides.title ?? settings.spicaTitle,
    reveal: overrides.reveal ?? settings.reveal,
    revealBy: overrides.revealBy || "",
    nonce: Math.random().toString(36).slice(2),
  };
}

/** Payload for Compass: one token and its name. */
export function compassPayload(item, overrides = {}) {
  const settings = loadSettings();
  return {
    animation: "compass",
    itemId: item.id,
    imageUrl: item.image?.url || "",
    mime: item.image?.mime || "",
    name: overrides.name ?? tokenName(item),
    reveal: overrides.reveal ?? settings.reveal,
    revealBy: overrides.revealBy || "",
    nonce: Math.random().toString(36).slice(2),
  };
}

/** Payload for Anchor: one token, its name, and the title card text. */
export function anchorPayload(item, overrides = {}) {
  const settings = loadSettings();
  return {
    animation: "anchor",
    itemId: item.id,
    imageUrl: item.image?.url || "",
    mime: item.image?.mime || "",
    name: overrides.name ?? tokenName(item),
    title: overrides.title ?? settings.title,
    reveal: overrides.reveal ?? settings.reveal,
    revealBy: overrides.revealBy || "",
    nonce: Math.random().toString(36).slice(2),
  };
}

/** Payload for Rochas313 (internal id "forsaken"): one token, its name, its role in the story and how it is shown. */
export function forsakenPayload(item, overrides = {}) {
  const settings = loadSettings();
  return {
    animation: "forsaken",
    itemId: item.id,
    imageUrl: item.image?.url || "",
    mime: item.image?.mime || "",
    name: overrides.name ?? tokenName(item),
    role: overrides.role ?? settings.forsakenRole,
    display: overrides.display ?? settings.forsakenDisplay,
    reveal: overrides.reveal ?? settings.reveal,
    revealBy: overrides.revealBy || "",
    nonce: Math.random().toString(36).slice(2),
  };
}

/** Payload for SEPARATE: the pink figure's token, and optionally a second for the blue figure. */
export function separatePayload(item, overrides = {}, second = null) {
  const settings = loadSettings();
  return {
    animation: "separate",
    itemId: item.id,
    imageUrl: item.image?.url || "",
    mime: item.image?.mime || "",
    imageUrl2: second?.image?.url || "",
    mime2: second?.image?.mime || "",
    name2: second ? tokenName(second) : "",
    reveal: overrides.reveal ?? settings.reveal,
    revealBy: overrides.revealBy || "",
    nonce: Math.random().toString(36).slice(2),
  };
}
