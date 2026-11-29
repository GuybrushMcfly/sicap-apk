import { Stack } from "expo-router";

import { DatosProvider } from "@/contexts/Datos";
import { useColores } from "@/hooks/useTema";

export default function AppLayout() {
  const colores = useColores();

  return (
    <DatosProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colores.superficie },
          headerTintColor: colores.texto,
          contentStyle: { backgroundColor: colores.fondo },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modulo/[modulo]" />
        <Stack.Screen name="accion/[id]" />
      </Stack>
    </DatosProvider>
  );
}
