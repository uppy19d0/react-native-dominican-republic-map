import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { DominicanRepublicMap, type DominicanRepublicMapProps } from "../src";
import { surface } from "./mocks/react-native";

const render = (props: DominicanRepublicMapProps = {}) =>
  renderToStaticMarkup(<DominicanRepublicMap {...props} />);
const activate = (id: string) =>
  (surface.props as any).onAccessibilityAction({ nativeEvent: { actionName: id } });

describe("DominicanRepublicMap", () => {
  beforeEach(() => {
    surface.props = undefined;
  });

  it("draws every province, and labels only on request", () => {
    assert.equal(render().match(/data-testid="DO-\d\d"/g)?.length, 32);
    assert.ok(!render().includes("<text"));
    assert.equal(render({ showLabels: true }).match(/<text/g)?.length, 32);
  });

  it("paints selection, data and custom styles", () => {
    const html = render({
      selectedProvinces: ["DO-25"],
      data: { "DO-01": { fill: "#123456" } },
      colors: { selectedFill: "#abcdef" },
      getProvinceStyle: (p) => (p.id === "DO-02" ? { fill: "#010203" } : undefined),
    });
    for (const color of ["#123456", "#abcdef", "#010203"]) assert.ok(html.includes(color));
  });

  it("lets screen readers select enabled provinces", () => {
    const selections: string[][] = [];
    const pressed: string[] = [];
    render({
      disabledProvinces: ["DO-02"],
      data: { "DO-25": { value: 40, label: "40 proyectos" } },
      onSelectionChange: (ids) => selections.push(ids),
      onProvincePress: ({ province }) => pressed.push(province.name),
    });
    const actions = (surface.props as any).accessibilityActions as { name: string; label: string }[];
    assert.equal(actions.length, 31);
    assert.equal(actions.find((a) => a.name === "DO-25")?.label, "Santiago: 40 proyectos");
    activate("DO-25");
    activate("DO-02");
    activate("constructor");
    assert.deepEqual(selections, [["DO-25"]]);
    assert.deepEqual(pressed, ["Santiago"]);
  });

  it("makes markers tappable for the callout, or opts out", () => {
    const markers = [{ id: "sdq", x: 450, y: 340, icon: "hospital" as const }];
    // callout is on by default, so the marker is tappable
    assert.ok(render({ markers }).includes("marker-sdq"));
    assert.ok(render({ markers, onMarkerPress: () => {} }).includes("marker-sdq"));
    // no callout and no handler: no touch target
    assert.ok(!render({ markers, showCallout: false }).includes("marker-sdq"));
  });

  it("renders the legend and the search box when enabled", () => {
    const withData = { data: { "DO-25": { value: 40 }, "DO-01": { value: 90 } } };
    assert.ok(render({ ...withData, showLegend: true, legendTitle: "Proyectos" }).includes("Proyectos"));
    // legend needs numeric data to have a domain
    assert.ok(!render({ showLegend: true, legendTitle: "Proyectos" }).includes("Proyectos"));
    assert.ok(render({ showSearch: true, searchPlaceholder: "Buscar" }).includes("Buscar"));
  });

  it("drills into a province and lists its municipalities", () => {
    const html = render({ drillDown: true, focusedProvince: "DO-25" });
    assert.ok(html.includes("Santiago de los Caballeros"));
    assert.ok(html.includes("San José de las Matas"));
    assert.ok(html.includes("Provincias"));
    // the country map is not rendered while a province is focused
    assert.ok(!/data-testid="DO-18"/.test(html));
  });

  it("shows the country map when no province is focused", () => {
    const html = render({ drillDown: true, focusedProvince: null });
    assert.equal(html.match(/data-testid="DO-\d\d"/g)?.length, 32);
  });

  it("hides the zoom controls when zoom is off", () => {
    assert.ok(render().includes("Acercar"));
    assert.ok(!render({ enableZoom: false }).includes("Acercar"));
  });
});
