import { MUNICIPALITIES, type Municipality } from "../data/municipalities";
import {
  MUNICIPALITY_BOUNDARIES,
  MUNICIPALITY_BOUNDARY_ATTRIBUTION,
  type MunicipalityBoundary,
} from "../data/municipality-boundaries";
import type { ProvinceId } from "../data/provinces";

export type { Municipality } from "../data/municipalities";
export type { MunicipalityBoundary } from "../data/municipality-boundaries";

const byProvince = new Map<string, Municipality[]>();
for (const municipality of MUNICIPALITIES) {
  const list = byProvince.get(municipality.provinceId);
  if (list) list.push(municipality);
  else byProvince.set(municipality.provinceId, [municipality]);
}

const boundariesByProvince = new Map<string, MunicipalityBoundary[]>();
for (const boundary of MUNICIPALITY_BOUNDARIES) {
  const list = boundariesByProvince.get(boundary.provinceId);
  if (list) list.push(boundary);
  else boundariesByProvince.set(boundary.provinceId, [boundary]);
}

const byId = new Map(MUNICIPALITIES.map((m) => [m.id, m]));

export function isMunicipalityId(value: unknown): boolean {
  return typeof value === "string" && byId.has(value);
}

export function getMunicipality(id: string): Municipality | undefined {
  return byId.get(id);
}

/** All municipalities of a province (`DO-25`), cabecera first. */
export function getProvinceMunicipalities(provinceId: ProvinceId): readonly Municipality[] {
  return byProvince.get(provinceId) ?? [];
}

export function getProvinceMainMunicipality(provinceId: ProvinceId): Municipality | undefined {
  return getProvinceMunicipalities(provinceId).find((m) => m.isMain);
}

/** Municipal boundary polygons of a province (Peravia uses its HDX supplement). */
export function getProvinceBoundaries(provinceId: ProvinceId): readonly MunicipalityBoundary[] {
  return boundariesByProvince.get(provinceId) ?? [];
}

/** Municipalities of a province that have no boundary polygon (list only). */
export function getMissingMunicipalities(provinceId: ProvinceId): readonly Municipality[] {
  const drawn = new Set(getProvinceBoundaries(provinceId).map((b) => b.id));
  return getProvinceMunicipalities(provinceId).filter((m) => !drawn.has(m.id));
}

export function getBoundaryAttribution(provinceId: ProvinceId): string {
  return provinceId === "DO-17"
    ? MUNICIPALITY_BOUNDARY_ATTRIBUTION["DO-17"]
    : MUNICIPALITY_BOUNDARY_ATTRIBUTION.default;
}

/** A viewBox that fits the given boundaries, with a little padding. */
export function getMunicipalityViewBox(
  boundaries: readonly MunicipalityBoundary[],
): string {
  if (!boundaries.length) return "0 0 1 1";
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const b of boundaries) {
    minX = Math.min(minX, b.bounds[0]);
    minY = Math.min(minY, b.bounds[1]);
    maxX = Math.max(maxX, b.bounds[2]);
    maxY = Math.max(maxY, b.bounds[3]);
  }
  const pad = Math.max(maxX - minX, maxY - minY) * 0.06;
  return `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`;
}
