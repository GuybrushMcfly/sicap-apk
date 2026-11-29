import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSesion } from "@/contexts/Sesion";
import type { Icono } from "@/lib/menu";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

// Barra inferior a todo el ancho, como la web movil: ningun boton queda marcado.
// En el inicio muestra "Perfil" y en el resto de las pantallas, "Volver".
export function BarraInferior() {
  const { styles } = useEstilos(crearEstilos);
  const { bottom } = useSafeAreaInsets();
  const { cerrar } = useSesion();
  const enInicio = usePathname() === "/inicio";
  const [conTeclado, setConTeclado] = useState(false);

  // Con el teclado abierto se esconde para dejarle lugar al formulario
  useEffect(() => {
    const abrir = Keyboard.addListener("keyboardDidShow", () => setConTeclado(true));
    const cerrarTeclado = Keyboard.addListener("keyboardDidHide", () => setConTeclado(false));
    return () => {
      abrir.remove();
      cerrarTeclado.remove();
    };
  }, []);

  if (conTeclado) return null;

  return (
    <View style={[styles.barra, { paddingBottom: bottom + 8 }]}>
      <Boton
        titulo="Menú"
        icono="view-grid-outline"
        onPress={() => {
          if (!enInicio) router.dismissTo("/inicio");
        }}
      />
      {enInicio ? (
        <Boton titulo="Perfil" icono="account-outline" onPress={() => router.push("/perfil")} />
      ) : (
        <Boton titulo="Volver" icono="arrow-left" onPress={() => router.back()} />
      )}
      <Boton titulo="Salir" icono="logout" onPress={cerrar} />
    </View>
  );
}

function Boton({ titulo, icono, onPress }: { titulo: string; icono: Icono; onPress: () => void }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.marco}>
      <Pressable
        onPress={onPress}
        android_ripple={{ color: colores.ondaNaranja }}
        accessibilityRole="button"
        style={styles.boton}
      >
        <MaterialCommunityIcons name={icono} size={22} color={colores.texto} />
        <Text style={styles.titulo}>{titulo}</Text>
      </Pressable>
    </View>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  barra: {
    flexDirection: "row",
    gap: 8,
    paddingTop: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderColor: c.borde,
    backgroundColor: c.superficie,
    boxShadow: c.sombraBarra,
  },
  marco: { flex: 1, borderRadius: 18, overflow: "hidden" },
  boton: { minHeight: 58, alignItems: "center", justifyContent: "center", gap: 4 },
  titulo: { color: c.texto, fontSize: 12, fontWeight: "700" },
});
