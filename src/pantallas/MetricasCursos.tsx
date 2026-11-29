import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";
import { ComisionesIndec } from "@/pantallas/metricas/ComisionesIndec";
import { ResumenGeneral } from "@/pantallas/metricas/ResumenGeneral";

const TABS = [
  { id: "resumen", titulo: "Resumen General" },
  { id: "comisiones", titulo: "Comisiones INDEC" },
] as const;

export function MetricasCursos() {
  const { colores, styles } = useEstilos(crearEstilos);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("resumen");

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      {/* Dos botones grandes, el activo relleno */}
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const activa = t.id === tab;
          return (
            <View key={t.id} style={[styles.tab, activa && styles.tabActiva]}>
              <Pressable
                onPress={() => setTab(t.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activa }}
                android_ripple={{ color: colores.onda }}
                style={styles.tabBoton}
              >
                <Text style={[styles.tabTexto, activa && styles.tabTextoActivo]} numberOfLines={1} adjustsFontSizeToFit>
                  {t.titulo}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {tab === "resumen" ? <ResumenGeneral /> : <ComisionesIndec />}
    </ScrollView>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    contenido: { padding: 16, gap: 12, paddingBottom: 40 },
    tabs: {
      flexDirection: "row",
      gap: 4,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.borde,
      padding: 4,
      backgroundColor: c.superficie,
    },
    tab: { flex: 1, borderRadius: 13, overflow: "hidden" },
    tabActiva: { backgroundColor: c.naranja },
    tabBoton: { height: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
    tabTexto: { color: c.textoMedio, fontSize: 15, fontWeight: "700" },
    tabTextoActivo: { color: c.sobreNaranja },
  });
