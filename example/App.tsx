import { useState } from "react";
import { SafeAreaView, Text } from "react-native";
import {
  DominicanRepublicMap,
  getProvince,
  type ProvinceData,
  type ProvinceId,
} from "react-native-dominican-republic-map";

const data: ProvinceData = {
  "DO-01": { value: 90, label: "90 proyectos" },
  "DO-25": { value: 60, label: "60 proyectos" },
  "DO-23": { value: 30, label: "30 proyectos" },
};

export default function App() {
  const [selected, setSelected] = useState<ProvinceId[]>([]);

  return (
    <SafeAreaView style={{ flex: 1, justifyContent: "center" }}>
      <DominicanRepublicMap
        showLabels
        data={data}
        selectionMode="multiple"
        selectedProvinces={selected}
        onSelectionChange={setSelected}
        markers={[{ id: "sdq", x: 450, y: 340, label: "Santo Domingo" }]}
      />
      <Text style={{ padding: 16, textAlign: "center" }}>
        {selected.map((id) => getProvince(id)?.name).join(", ") ||
          "Toca una provincia"}
      </Text>
    </SafeAreaView>
  );
}
