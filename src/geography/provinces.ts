import { PROVINCES, type Province, type ProvinceId } from "../data/provinces";

const BY_ID = new Map<string, Province>(PROVINCES.map((p) => [p.id, p]));

export const PROVINCE_IDS: readonly ProvinceId[] = PROVINCES.map((p) => p.id);

export const REGIONS: readonly string[] = [
  ...new Set(PROVINCES.map((p) => p.region)),
].sort();

export function isProvinceId(value: unknown): value is ProvinceId {
  return typeof value === "string" && BY_ID.has(value);
}

export function getProvince(id: string): Province | undefined {
  return BY_ID.get(id);
}

/** Lowercase, without accents or repeated spaces. */
export function normalizeProvinceSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function getProvincesByRegion(region: string): Province[] {
  const target = normalizeProvinceSearch(region);
  return PROVINCES.filter((p) => normalizeProvinceSearch(p.region) === target);
}

/**
 * Find by name, abbreviation or capital. Names win: "Santo Domingo" is a
 * province and also the capital of the Distrito Nacional.
 */
export function findProvinceByName(name: string): Province | undefined {
  const target = normalizeProvinceSearch(name);
  return (
    PROVINCES.find((p) => normalizeProvinceSearch(p.name) === target) ??
    PROVINCES.find(
      (p) =>
        normalizeProvinceSearch(p.abbr) === target ||
        normalizeProvinceSearch(p.capital) === target,
    )
  );
}
