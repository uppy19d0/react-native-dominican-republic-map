import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MUNICIPALITIES } from "../src/data/municipalities";
import {
  getBoundaryAttribution,
  getMissingMunicipalities,
  getMunicipality,
  getMunicipalityViewBox,
  getProvinceBoundaries,
  getProvinceMainMunicipality,
  getProvinceMunicipalities,
  isMunicipalityId,
} from "../src/geography/municipalities";

describe("municipalities", () => {
  it("has 158 municipalities with province-scoped ids", () => {
    assert.equal(MUNICIPALITIES.length, 158);
    assert.ok(MUNICIPALITIES.every((m) => /^DO-\d{2}-\d{2}$/.test(m.id)));
    assert.equal(new Set(MUNICIPALITIES.map((m) => m.id)).size, 158);
  });

  it("lists a province's municipalities with the cabecera first", () => {
    const santiago = getProvinceMunicipalities("DO-25");
    assert.equal(santiago.length, 10);
    assert.equal(getProvinceMainMunicipality("DO-25")?.name, "Santiago de los Caballeros");
    assert.equal(santiago[0]?.isMain, true);
  });

  it("looks up and validates municipality ids safely", () => {
    assert.equal(getMunicipality("DO-25-01")?.name, "Santiago de los Caballeros");
    assert.equal(isMunicipalityId("DO-25-01"), true);
    assert.equal(isMunicipalityId("constructor"), false);
    assert.equal(getMunicipality("__proto__"), undefined);
  });

  it("serves boundary polygons, with Peravia from its supplement", () => {
    assert.equal(getProvinceBoundaries("DO-25").length, 9);
    assert.deepEqual(
      getProvinceBoundaries("DO-17").map((b) => b.name).sort(),
      ["Baní", "Matanzas", "Nizao"],
    );
  });

  it("reports municipalities that have no polygon", () => {
    const missing = getMissingMunicipalities("DO-25").map((m) => m.name);
    assert.ok(missing.includes("Baitoa"));
    assert.ok(!getMissingMunicipalities("DO-17").length);
  });

  it("fits a viewBox around boundaries", () => {
    const box = getMunicipalityViewBox(getProvinceBoundaries("DO-25"));
    assert.equal(box.trim().split(/\s+/).length, 4);
    assert.equal(getMunicipalityViewBox([]), "0 0 1 1");
  });

  it("attributes Peravia separately", () => {
    assert.match(getBoundaryAttribution("DO-17"), /HDX/);
    assert.match(getBoundaryAttribution("DO-25"), /geoBoundaries/);
  });
});
