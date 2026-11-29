import { Tabs } from "expo-router/js-tabs";

import { BarraInferior } from "@/components/BarraInferior";
import { useColores } from "@/hooks/useTema";

export default function TabsLayout() {
  const colores = useColores();

  return (
    <Tabs
      tabBar={(props) => <BarraInferior {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colores.fondo } }}
    >
      <Tabs.Screen name="inicio" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
