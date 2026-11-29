import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

import { login } from "@/constants/colores";
import { SesionProvider, useSesion } from "@/contexts/Sesion";
import { useColores } from "@/hooks/useTema";

function Pantallas() {
  const { activa } = useSesion();
  const colores = useColores();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.fondo } }}>
      <Stack.Protected guard={!activa}>
        <Stack.Screen name="index" options={{ contentStyle: { backgroundColor: login.fondo } }} />
      </Stack.Protected>
      <Stack.Protected guard={activa}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const esOscuro = useColorScheme() === "dark";
  const colores = useColores();
  const base = esOscuro ? DarkTheme : DefaultTheme;
  // Tema de la navegacion: evita destellos claros al cambiar de pantalla
  const tema = {
    ...base,
    colors: {
      ...base.colors,
      primary: colores.naranja,
      background: colores.fondo,
      card: colores.superficie,
      text: colores.texto,
      border: colores.borde,
    },
  };

  return (
    <ThemeProvider value={tema}>
      <SesionProvider>
        <StatusBar style="auto" />
        <Pantallas />
      </SesionProvider>
    </ThemeProvider>
  );
}
