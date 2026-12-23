import { useRef, useState } from "react";
import { Pressable, SafeAreaView, Text, View } from "react-native";
import {
  DominicanRepublicMap,
  MAP_THEME_DARK,
  MAP_THEME_LIGHT,
  type MapController,
  type ProvinceData,
  type ProvinceId,
} from "react-native-dominican-republic-map";

const data: ProvinceData = {
  "DO-01": { value: 95, label: "95" },
  "DO-32": { value: 88 },
  "DO-25": { value: 70 },
  "DO-11": { value: 80 },
  "DO-23": { value: 45 },
  "DO-05": { value: 55 },
  "DO-18": { value: 38 },
  "DO-02": { value: 50 },
  "DO-09": { value: 62 },
  "DO-21": { value: 66 },
};

export default function App() {
  const [selected, setSelected] = useState<ProvinceId[]>([]);
  const [dark, setDark] = useState(false);
  const controller = useRef<MapController>(null);
  const theme = dark ? MAP_THEME_DARK : MAP_THEME_LIGHT;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: dark ? "#070b14" : "#edf1f7" }}>
      <View style={{ padding: 16 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <View>
            <Text style={{ fontSize: 20, fontWeight: "700", color: theme.onSurface }}>
              República Dominicana
            </Text>
            <Text style={{ fontSize: 12, color: theme.onSurfaceMuted }}>
              Proyectos por provincia · 2026
            </Text>
          </View>
          <View
            style={{
              paddingVertical: 5,
              paddingHorizontal: 10,
              borderRadius: 999,
              backgroundColor: theme.accent + "1f",
            }}
          >
            <Text style={{ color: theme.accent, fontSize: 11, fontWeight: "600" }}>
              32 prov.
            </Text>
          </View>
        </View>

        <DominicanRepublicMap
          controller={controller}
          theme={theme}
          data={data}
          showLabels
          showLegend
          legendTitle="Proyectos"
          showSearch
          selectionMode="single"
          selectedProvinces={selected}
          onSelectionChange={setSelected}
          markers={[
            { id: "sdq", x: 470, y: 345, icon: "building", label: "Santo Domingo" },
            { id: "hosp", x: 238, y: 136, icon: "hospital", label: "Hospital" },
          ]}
        />

        <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
          <Pressable
            onPress={() => setDark((d) => !d)}
            style={{
              flex: 1,
              paddingVertical: 11,
              borderRadius: 12,
              alignItems: "center",
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Text style={{ color: theme.onSurface, fontSize: 13 }}>
              {dark ? "Tema claro" : "Tema oscuro"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => controller.current?.openProvince("DO-25")}
            style={{
              flex: 1,
              paddingVertical: 11,
              borderRadius: 12,
              alignItems: "center",
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Text style={{ color: theme.onSurface, fontSize: 13 }}>
              Municipios de Santiago
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
