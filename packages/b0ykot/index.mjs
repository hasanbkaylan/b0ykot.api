export const DEFAULT_BASE_URL = "https://hasanbkaylan.github.io/b0ykot.api";

const TR_MAP = {
  "ç": "c", "Ç": "c",
  "ğ": "g", "Ğ": "g",
  "ı": "i", "İ": "i", "I": "i",
  "ö": "o", "Ö": "o",
  "ş": "s", "Ş": "s",
  "ü": "u", "Ü": "u",
  "é": "e", "É": "e"
};

export function normalize(text) {
  if (typeof text !== "string") return "";
  return text
    .replace(/[çÇğĞıİIöÖşŞüÜéÉ]/g, (ch) => TR_MAP[ch] || ch)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function findBrand(text, lookup) {
  if (typeof text !== "string" || !lookup || typeof lookup !== "object") return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  const fullKey = normalize(trimmed);
  if (fullKey && Object.prototype.hasOwnProperty.call(lookup, fullKey)) {
    return lookup[fullKey];
  }

  const words = trimmed.split(/[\s\-/,().]+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    for (let len = words.length - i; len >= 1; len--) {
      const phraseKey = normalize(words.slice(i, i + len).join(" "));
      if (phraseKey && Object.prototype.hasOwnProperty.call(lookup, phraseKey)) {
        return lookup[phraseKey];
      }
    }
  }
  return null;
}

function getDefaultStorage() {
  try {
    if (typeof globalThis !== "undefined" && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {}
  return null;
}

export function createClient(options = {}) {
  const baseUrl = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const ttlMs = typeof options.ttlMs === "number" ? options.ttlMs : 60_000;
  const storageKeyPrefix = options.storageKeyPrefix || "b0ykot_sdk";
  const storage = options.storage === undefined ? getDefaultStorage() : options.storage;
  const fetchImpl = options.fetch || ((...args) => globalThis.fetch(...args));

  let cachedMeta = null;
  let cachedHash = null;
  let cachedLookup = null;
  let cachedBrands = null;
  let lastCheckedAt = 0;
  let inFlightSync = null;

  function readStorage(key) {
    if (!storage) return null;
    try {
      return storage.getItem(`${storageKeyPrefix}_${key}`);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    if (!storage) return;
    try {
      storage.setItem(`${storageKeyPrefix}_${key}`, value);
    } catch {}
  }

  function loadFromStorage() {
    if (cachedLookup) return true;
    const rawLookup = readStorage("lookup");
    const rawHash = readStorage("hash");
    const rawMeta = readStorage("meta");
    if (!rawLookup || !rawHash) return false;
    try {
      cachedLookup = JSON.parse(rawLookup);
      cachedHash = rawHash;
      cachedMeta = rawMeta ? JSON.parse(rawMeta) : null;
      return true;
    } catch {
      return false;
    }
  }

  async function fetchJson(url, fetchOptions = {}) {
    const res = await fetchImpl(url, fetchOptions);
    if (!res.ok) {
      throw new Error(`b0ykot HTTP ${res.status}: ${url}`);
    }
    return res.json();
  }

  async function sync(force = false) {
    const now = Date.now();
    if (!force && cachedLookup && ttlMs > 0 && now - lastCheckedAt < ttlMs) {
      return { updated: false, offline: false, meta: cachedMeta, lookup: cachedLookup };
    }

    if (inFlightSync) return inFlightSync;

    inFlightSync = (async () => {
      try {
        const meta = await fetchJson(`${baseUrl}/v1/meta.json?t=${Date.now()}`, {
          cache: "no-store"
        });

        if (meta.schema_version !== 1) {
          throw new Error(`Desteklenmeyen schema_version: ${meta.schema_version}`);
        }

        loadFromStorage();

        if (!force && cachedLookup && cachedHash === meta.hash) {
          cachedMeta = meta;
          lastCheckedAt = Date.now();
          writeStorage("meta", JSON.stringify(meta));
          return { updated: false, offline: false, meta, lookup: cachedLookup };
        }

        const lookup = await fetchJson(
          `${baseUrl}/v1/lookup.json?v=${encodeURIComponent(meta.hash)}`
        );

        cachedMeta = meta;
        cachedHash = meta.hash;
        cachedLookup = lookup;
        cachedBrands = null;
        lastCheckedAt = Date.now();

        writeStorage("hash", meta.hash);
        writeStorage("meta", JSON.stringify(meta));
        writeStorage("lookup", JSON.stringify(lookup));

        return { updated: true, offline: false, meta, lookup };
      } catch (err) {
        if (loadFromStorage() || cachedLookup) {
          return { updated: false, offline: true, meta: cachedMeta, lookup: cachedLookup };
        }
        throw err;
      } finally {
        inFlightSync = null;
      }
    })();

    return inFlightSync;
  }

  async function check(text) {
    const { lookup } = await sync();
    const match = findBrand(text, lookup);
    if (!match) {
      return {
        matched: false,
        name: null,
        status: null,
        isBoykot: false,
        isBoykotDegil: false,
        key: null,
        category: "",
        parent: "",
        sub_brands: [],
        reason: "",
        source: "",
        sources: [],
        logo: ""
      };
    }
    const sources = Array.isArray(match.sources) && match.sources.length
      ? match.sources
      : (match.source ? [match.source] : []);

    return {
      matched: true,
      name: match.name,
      status: match.status,
      isBoykot: match.status === "boykot",
      isBoykotDegil: match.status === "boykot_degil",
      key: normalize(match.name),
      category: match.category || "",
      parent: match.parent || "",
      sub_brands: Array.isArray(match.sub_brands) ? match.sub_brands : [],
      reason: match.reason || "",
      source: sources[0] || "",
      sources,
      logo: match.logo || ""
    };
  }

  async function isBoykot(text) {
    const res = await check(text);
    return res.isBoykot;
  }

  async function getMeta(force = false) {
    if (!force && cachedMeta && ttlMs > 0 && Date.now() - lastCheckedAt < ttlMs) {
      return cachedMeta;
    }
    const meta = await fetchJson(`${baseUrl}/v1/meta.json?t=${Date.now()}`, {
      cache: "no-store"
    });
    cachedMeta = meta;
    lastCheckedAt = Date.now();
    return meta;
  }

  async function getLookup(force = false) {
    const { lookup } = await sync(force);
    return lookup;
  }

  async function getBrands(force = false) {
    if (!force && cachedBrands) return cachedBrands;
    const meta = await getMeta(force);
    const brands = await fetchJson(`${baseUrl}/v1/brands.json?v=${encodeURIComponent(meta.hash)}`);
    cachedBrands = brands;
    return brands;
  }

  async function getHistory() {
    return fetchJson(`${baseUrl}/v1/history.json?t=${Date.now()}`, {
      cache: "no-store"
    });
  }

  return {
    normalize,
    findBrand: (text) => (cachedLookup ? findBrand(text, cachedLookup) : null),
    sync,
    check,
    isBoykot,
    getMeta,
    getLookup,
    getBrands,
    getHistory
  };
}

const defaultClient = createClient();

export const sync = (force = false) => defaultClient.sync(force);
export const check = (text) => defaultClient.check(text);
export const isBoykot = (text) => defaultClient.isBoykot(text);
export const getMeta = (force = false) => defaultClient.getMeta(force);
export const getLookup = (force = false) => defaultClient.getLookup(force);
export const getBrands = (force = false) => defaultClient.getBrands(force);
export const getHistory = () => defaultClient.getHistory();
