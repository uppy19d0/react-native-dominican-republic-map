#!/usr/bin/env node
// Regenerates the generated data from the sibling repositories:
//   library-dominican-republic-map  -> provinces + municipal boundary polygons
//   dominican-republic-geodata      -> the municipality list (names, ids, cabecera)
//
//   node scripts/sync-data.mjs <web-repo> <geodata-repo>           # write
//   node scripts/sync-data.mjs <web-repo> <geodata-repo> --check   # fail on drift
//
// Province ids (DO-01..DO-32) and municipality ids (DO-NN-MM) match across all
// three packages because they come from these same two sources.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const check = args.includes("--check");
const [webRepo, geoRepo] = args.filter((a) => !a.startsWith("--"));
if (!webRepo || !geoRepo) {
  console.error("Usage: node scripts/sync-data.mjs <web-repo> <geodata-repo> [--check]");
  process.exit(2);
}
const dir = fileURLToPath(new URL("../src/data/", import.meta.url));
const json = (p) => JSON.parse(readFileSync(p, "utf8"));

// Bounding box of an SVG path (a superset incl. control points; good for fit).
function pathBounds(d) {
  const toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  let i = 0, cx = 0, cy = 0, sx = 0, sy = 0, cmd = "";
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const ext = (x, y) => { if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y; };
  const n = () => parseFloat(toks[i++]);
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    if (C === "M" || C === "L" || C === "T") {
      let x = n(), y = n(); if (rel) { x += cx; y += cy; } cx = x; cy = y; ext(x, y);
      if (C === "M") { sx = cx; sy = cy; cmd = rel ? "l" : "L"; }
    } else if (C === "H") { let x = n(); if (rel) x += cx; cx = x; ext(cx, cy); }
    else if (C === "V") { let y = n(); if (rel) y += cy; cy = y; ext(cx, cy); }
    else if (C === "C") { let a = n(), b = n(), c = n(), d2 = n(), x = n(), y = n(); if (rel) { a += cx; b += cy; c += cx; d2 += cy; x += cx; y += cy; } ext(a, b); ext(c, d2); ext(x, y); cx = x; cy = y; }
    else if (C === "S" || C === "Q") { let a = n(), b = n(), x = n(), y = n(); if (rel) { a += cx; b += cy; x += cx; y += cy; } ext(a, b); ext(x, y); cx = x; cy = y; }
    else if (C === "A") { n(); n(); n(); n(); n(); let x = n(), y = n(); if (rel) { x += cx; y += cy; } ext(x, y); cx = x; cy = y; }
    else if (C === "Z") { cx = sx; cy = sy; }
    else i++;
  }
  return [minX, minY, maxX, maxY].map((v) => Math.round(v * 100) / 100);
}

// --- provinces ---------------------------------------------------------------
const provinces = json(resolve(webRepo, "src/data/provinces.json"));
const viewBox = provinces.viewBox.trim().split(/\s+/).map(Number);
const TEXT = ["id", "name", "code", "iso", "region", "capital", "abbr"];
const provinceRows = provinces.provinces.map((p) => {
  for (const f of TEXT) if (typeof p[f] !== "string" || !p[f]) throw new Error(`Invalid ${f}: ${p.id}`);
  if (!/^DO-\d{2}$/.test(p.id)) throw new Error(`Unexpected id: ${p.id}`);
  if (![p.labelX, p.labelY].every(Number.isFinite)) throw new Error(`Invalid label: ${p.id}`);
  if (!/^[MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]+$/.test(p.path)) throw new Error(`Unexpected path: ${p.id}`);
  const row = {};
  for (const f of [...TEXT, "labelX", "labelY"]) row[f] = p[f];
  row.bounds = pathBounds(p.path);
  row.path = p.path;
  return `  ${JSON.stringify(row)},`;
});
const provincesTs = `// GENERATED FILE - DO NOT EDIT. Source: library-dominican-republic-map.
// Regenerate with: npm run sync-data -- <web-repo> <geodata-repo>

export type ProvinceId =
${provinces.provinces.map((p) => `  | "${p.id}"`).join("\n")};

export interface Province {
  /** ISO 3166-2 code, for example DO-01. */
  id: ProvinceId;
  name: string;
  code: string;
  iso: string;
  region: string;
  capital: string;
  abbr: string;
  labelX: number;
  labelY: number;
  /** Bounding box in viewBox units: minX, minY, maxX, maxY. */
  bounds: [number, number, number, number];
  /** SVG path in viewBox units. */
  path: string;
}

export const MAP_NAME = ${JSON.stringify(provinces.name)};
export const MAP_NAME_ES = ${JSON.stringify(provinces.nameEs)};
export const MAP_VIEW_BOX = "${viewBox.join(" ")}";
export const MAP_MIN_X = ${viewBox[0]};
export const MAP_MIN_Y = ${viewBox[1]};
export const MAP_WIDTH = ${viewBox[2]};
export const MAP_HEIGHT = ${viewBox[3]};

export const PROVINCES: readonly Province[] = [
${provinceRows.join("\n")}
];
`;

// --- municipality list (from geodata) ---------------------------------------
const geoSrc = readFileSync(resolve(geoRepo, "src/municipalities.ts"), "utf8");
const start = geoSrc.indexOf("MUNICIPALITY_GROUPS = ");
const literal = geoSrc.slice(
  geoSrc.indexOf("[", start),
  geoSrc.indexOf("] as const", start) + 1,
);
// The literal is a plain array of strings / [name, aliases] tuples.
const groups = Function(`"use strict"; return (${literal});`)();
const municipalities = groups.flatMap(([provinceId, list]) =>
  list.map((entry, index) => {
    const name = Array.isArray(entry) ? entry[0] : entry;
    return {
      id: `${provinceId}-${String(index + 1).padStart(2, "0")}`,
      provinceId,
      name,
      isMain: index === 0,
    };
  }),
);
const municipalitiesTs = `// GENERATED FILE - DO NOT EDIT. Source: dominican-republic-geodata.
// Regenerate with: npm run sync-data -- <web-repo> <geodata-repo>

import type { ProvinceId } from "./provinces";

export interface Municipality {
  /** For example DO-25-01. The first municipality of a province is its cabecera. */
  id: string;
  provinceId: ProvinceId;
  name: string;
  isMain: boolean;
}

export const MUNICIPALITIES: readonly Municipality[] = [
${municipalities.map((m) => `  ${JSON.stringify(m)},`).join("\n")}
];
`;

// --- municipality boundary polygons (from the web repo) ----------------------
const boundaries = json(resolve(webRepo, "src/data/municipality-boundaries.json"));
const peravia = json(resolve(webRepo, "src/data/peravia-boundaries.json"));
// Peravia (DO-17) uses the attributed HDX supplement, like the web package.
const merged = [
  ...boundaries.municipalities.filter((m) => m.provinceId !== "DO-17"),
  ...peravia.municipalities,
].sort((a, b) => a.id.localeCompare(b.id));
for (const m of merged) {
  if (!/^DO-\d{2}-\d{2}$/.test(m.id)) throw new Error(`Unexpected boundary id: ${m.id}`);
  if (!/^[MLZ0-9eE.,\s+-]+$/.test(m.path)) throw new Error(`Unexpected boundary path: ${m.id}`);
  if (!Array.isArray(m.bounds) || m.bounds.length !== 4) throw new Error(`Bad bounds: ${m.id}`);
}
const boundaryRows = merged.map((m) =>
  `  ${JSON.stringify({ id: m.id, provinceId: m.provinceId, name: m.name, path: m.path, bounds: m.bounds })},`,
);
const boundariesTs = `// GENERATED FILE - DO NOT EDIT.
// Source: geoBoundaries DOM-ADM2 (2020, CC BY 4.0) and, for Peravia, HDX / OCHA
// COD-AB DOM v01 (CC BY-IGO). Display geometry, not current legal boundaries.
// Regenerate with: npm run sync-data -- <web-repo> <geodata-repo>

import type { ProvinceId } from "./provinces";

export interface MunicipalityBoundary {
  id: string;
  provinceId: ProvinceId;
  name: string;
  /** SVG path in its own projected units; fit with getMunicipalityViewBox. */
  path: string;
  bounds: readonly [number, number, number, number];
}

export const MUNICIPALITY_BOUNDARY_ATTRIBUTION = {
  default:
    "geoBoundaries / Caribbean GeoPortal · 2020 · CC BY 4.0. Geometría simplificada; no es un límite legal actualizado.",
  "DO-17":
    "HDX / OCHA COD-AB DOM v01 · CC BY-IGO. No es un límite legal actualizado.",
} as const;

export const MUNICIPALITY_BOUNDARIES: readonly MunicipalityBoundary[] = [
${boundaryRows.join("\n")}
];
`;

const outputs = [
  ["provinces.ts", provincesTs],
  ["municipalities.ts", municipalitiesTs],
  ["municipality-boundaries.ts", boundariesTs],
];

if (check) {
  let stale = false;
  for (const [name, content] of outputs) {
    if (readFileSync(resolve(dir, name), "utf8") !== content) {
      console.error(`${name} is out of date. Run: npm run sync-data`);
      stale = true;
    }
  }
  if (stale) process.exit(1);
  console.log(`Data is up to date (${municipalities.length} municipalities, ${merged.length} with polygons).`);
} else {
  for (const [name, content] of outputs) writeFileSync(resolve(dir, name), content);
  console.log(`Wrote ${provinces.provinces.length} provinces, ${municipalities.length} municipalities, ${merged.length} boundary polygons.`);
}
