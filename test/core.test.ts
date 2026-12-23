import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_COLORS,
  blendColors,
  getDataDomain,
  interpolateColor,
  resolveProvinceFill,
  toggleSelection,
} from "../src/rendering/colors";
import { MAP_HEIGHT, MAP_MIN_X, MAP_WIDTH, PROVINCES } from "../src/data/provinces";
import {
  findProvinceByName,
  getProvince,
  getProvincesByRegion,
  isProvinceId,
} from "../src/geography/provinces";
import {
  clampZoom,
  INITIAL_ZOOM,
  MAP_CENTER,
  easeOutCubic,
  lerpZoom,
  toViewBox,
  transformZoom,
} from "../src/rendering/zoom";

describe("provinces", () => {
  it("has 32 unique provinces with geometry", () => {
    assert.equal(new Set(PROVINCES.map((p) => p.id)).size, 32);
    assert.ok(PROVINCES.every((p) => p.path.length > 10));
  });

  it("finds by id, name, abbreviation, capital and region", () => {
    assert.equal(getProvince("DO-25")?.name, "Santiago");
    assert.equal(findProvinceByName(" san jose  de ocoa ")?.id, "DO-31");
    assert.equal(findProvinceByName("DN")?.id, "DO-01");
    assert.equal(findProvinceByName("Santo Domingo")?.id, "DO-32");
    assert.equal(findProvinceByName("nowhere"), undefined);
    assert.ok(getProvincesByRegion("ozama").length >= 2);
  });

  it("does not resolve inherited object properties", () => {
    assert.equal(isProvinceId("constructor"), false);
    assert.equal(getProvince("__proto__"), undefined);
  });
});

describe("colors", () => {
  it("builds the domain from finite numbers", () => {
    const data = {
      "DO-01": { value: 10 },
      "DO-02": { value: 40 },
      "DO-03": { value: Number.NaN },
      "DO-04": { value: "n/a" },
    };
    assert.deepEqual(getDataDomain(data), { min: 10, max: 40 });
    assert.deepEqual(getDataDomain(data, 0), { min: 0, max: 40 });
    assert.equal(getDataDomain({}, 0), null);
    assert.equal(getDataDomain(undefined), null);
  });

  it("interpolates hex and falls back to steps for named colors", () => {
    const domain = { min: 0, max: 10 };
    assert.equal(interpolateColor(5, domain, ["#000", "#ffffff"]), "#808080");
    assert.equal(interpolateColor(99, domain, ["#000000", "#ffffff"]), "#ffffff");
    assert.equal(interpolateColor(2, domain, ["red", "blue"]), "red");
    assert.equal(interpolateColor(8, domain, ["red", "blue"]), "blue");
  });

  it("blends hex colors and snaps named ones", () => {
    assert.equal(blendColors("#000000", "#ffffff", 0.5), "#808080");
    assert.equal(blendColors("red", "blue", 0.9), "blue");
  });

  it("applies disabled > selected > pressed > fill > value > default", () => {
    const fill = (state: object, data?: object) =>
      resolveProvinceFill({
        data,
        domain: { min: 0, max: 10 },
        colorScale: ["#000000", "#ffffff"],
        colors: DEFAULT_COLORS,
        pressed: false,
        selected: false,
        disabled: false,
        ...state,
      });
    const all = { pressed: true, selected: true, disabled: true };
    assert.equal(fill(all), DEFAULT_COLORS.disabledFill);
    assert.equal(fill({ ...all, disabled: false }), DEFAULT_COLORS.selectedFill);
    assert.equal(fill({ pressed: true }), DEFAULT_COLORS.pressedFill);
    assert.equal(fill({}, { fill: "#123456", value: 10 }), "#123456");
    assert.equal(fill({}, { value: 10 }), "#ffffff");
    assert.equal(fill({}, { value: Number.NaN }), DEFAULT_COLORS.defaultFill);
  });

  it("toggles each selection mode", () => {
    assert.deepEqual(toggleSelection(["DO-01"], "DO-02", "none"), ["DO-01"]);
    assert.deepEqual(toggleSelection(["DO-01"], "DO-02", "single"), ["DO-02"]);
    assert.deepEqual(toggleSelection(["DO-01"], "DO-01", "single"), []);
    assert.deepEqual(toggleSelection(["DO-01"], "DO-02", "multiple"), ["DO-01", "DO-02"]);
  });
});

describe("zoom", () => {
  it("keeps the focal point still", () => {
    const point = { x: 200, y: 150 };
    const zoom = transformZoom(INITIAL_ZOOM, 2, point, point, 8);
    assert.equal(zoom.scale, 2);
    assert.equal(point.x * zoom.scale + zoom.x, point.x);
    assert.equal(point.y * zoom.scale + zoom.y, point.y);
  });

  it("respects scale limits and never leaves the map out of view", () => {
    assert.equal(transformZoom(INITIAL_ZOOM, 100, MAP_CENTER, MAP_CENTER, 8).scale, 8);
    assert.deepEqual(transformZoom(INITIAL_ZOOM, 0.1, MAP_CENTER, MAP_CENTER, 8), INITIAL_ZOOM);
    const far = clampZoom({ scale: 2, x: 1e6, y: -1e6 }, 8);
    assert.equal(MAP_MIN_X * 2 + far.x, MAP_MIN_X);
  });

  it("eases and lerps toward the target", () => {
    assert.equal(easeOutCubic(0), 0);
    assert.equal(easeOutCubic(1), 1);
    assert.deepEqual(lerpZoom(INITIAL_ZOOM, { scale: 3, x: -10, y: -20 }, 0.5), {
      scale: 2,
      x: -5,
      y: -10,
    });
  });

  it("converts pixels with letterboxing", () => {
    const wide = { width: MAP_WIDTH * 2, height: MAP_HEIGHT };
    const center = toViewBox({ x: wide.width / 2, y: wide.height / 2 }, wide);
    assert.ok(Math.abs(center.x - MAP_CENTER.x) < 1e-9);
    assert.deepEqual(toViewBox({ x: 1, y: 1 }, { width: 0, height: 0 }), MAP_CENTER);
  });
});
