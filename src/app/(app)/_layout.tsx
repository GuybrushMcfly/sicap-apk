import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";

import { BarraInferior } from "@/components/BarraInferior";
import { DatosProvider } from "@/contexts/Datos";
import { useColores } from "@/hooks/useTema";

export default function AppLayout() {
  const colores = useColores();

  return (
    <DatosProvider>
      <View style={[styles.raiz, { backgroundColor: colores.fondo }]}>
        <View style={styles.raiz}>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colores.superficie },
              headerTintColor: colores.texto,
              contentStyle: { backgroundColor: colores.fondo },
            }}
          >
            {/* La primera es la que se abre al ingresar */}
            <Stack.Screen name="inicio" options={{ headerShown: false }} />
            <Stack.Screen name="perfil" options={{ headerShown: false }} />
            <Stack.Screen name="modulo/[modulo]" />
            <Stack.Screen name="accion/[id]" />
          </Stack>
        </View>
        <BarraInferior />
      </View>
    </DatosProvider>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
});
