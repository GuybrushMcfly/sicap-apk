import { NativeTabs } from "expo-router/native-tabs";

import { useColores } from "@/hooks/useTema";

// Barra de navegacion inferior propia de Android (Material)
export default function TabsLayout() {
  const colores = useColores();

  return (
    <NativeTabs
      backgroundColor={colores.superficie}
      indicatorColor={colores.naranjaSuave}
      rippleColor={colores.onda}
      iconColor={{ default: colores.textoSuave, selected: colores.naranjaFuerte }}
      labelStyle={{ default: { color: colores.textoSuave }, selected: { color: colores.naranjaFuerte } }}
    >
      <NativeTabs.Trigger name="inicio">
        <NativeTabs.Trigger.Icon md="home" sf="house.fill" />
        <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="perfil">
        <NativeTabs.Trigger.Icon md="person" sf="person.fill" />
        <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
