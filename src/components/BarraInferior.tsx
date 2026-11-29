import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Icono } from "@/lib/menu";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

const PESTANAS: Record<string, { titulo: string; icono: Icono }> = {
  inicio: { titulo: "Inicio", icono: "home-outline" },
  perfil: { titulo: "Perfil", icono: "account-outline" },
};

// Barra inferior unificada: las pestañas van juntas en una pildora y la elegida, en naranja
export function BarraInferior({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colores, styles } = useEstilos(crearEstilos);

  return (
    <View style={[styles.marco, { paddingBottom: insets.bottom + 12 }]}>
      <View style={styles.pildora}>
        {state.routes.map((ruta, i) => {
          const pestana = PESTANAS[ruta.name];
          if (!pestana) return null;
          const elegida = i === state.index;
          const color = elegida ? colores.oscuroSobreNaranja : colores.textoSuave;

          const tocar = () => {
            const evento = emitter.emit({ type: "tabPress", target: ruta.key, canPreventDefault: true });
            if (!elegida && !evento.defaultPrevented) navigateToTab(ruta.key);
          };

          return (
            <View key={ruta.key} style={[styles.pestanaMarco, elegida && styles.marcoElegido]}>
              <Pressable
                onPress={tocar}
                android_ripple={{ color: colores.onda }}
                accessibilityRole="tab"
                accessibilityState={{ selected: elegida }}
                style={[styles.pestana, elegida && styles.pestanaElegida]}
              >
                <MaterialCommunityIcons name={pestana.icono} size={22} color={color} />
                <Text style={[styles.titulo, { color }]}>{pestana.titulo}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  marco: { alignItems: "center", paddingTop: 8, backgroundColor: c.fondo },
  pildora: {
    flexDirection: "row",
    gap: 4,
    padding: 6,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: c.borde,
    backgroundColor: c.superficie,
    elevation: 3,
  },
  pestanaMarco: { borderRadius: 24, overflow: "hidden" },
  pestana: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 22,
  },
  marcoElegido: { boxShadow: c.sombraNaranja },
  // La sombra exterior va en el marco porque este la recortaria
  pestanaElegida: {
    borderRadius: 24,
    backgroundColor: c.naranja,
    backgroundImage: c.degradadoNaranja,
    boxShadow: c.relieveNaranja,
  },
  titulo: { fontSize: 14, fontWeight: "700" },
});
