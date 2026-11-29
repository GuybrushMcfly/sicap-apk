import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

// Tarjeta de seccion con marca de completa
export function Seccion({ titulo, completa, children }: { titulo: string; completa?: boolean; children: ReactNode }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.seccion}>
      <View style={styles.cabecera}>
        {completa !== undefined && (
          <MaterialCommunityIcons
            name={completa ? "check-circle" : "circle-outline"}
            size={26}
            color={completa ? colores.tonos.verde.icono : colores.textoTenue}
          />
        )}
        <Text style={styles.titulo}>{titulo}</Text>
      </View>
      {children}
    </View>
  );
}

interface PropsRespuestas {
  opciones: { valor: string; titulo: string }[];
  valor?: string;
  onCambio: (valor: string) => void;
  deshabilitado?: boolean;
}

// Respuesta unica, como filas grandes
export function Respuestas({ opciones, valor, onCambio, deshabilitado = false }: PropsRespuestas) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.respuestas}>
      {opciones.map((o) => {
        const elegida = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => onCambio(o.valor)}
            disabled={deshabilitado}
            android_ripple={{ color: colores.onda }}
            accessibilityRole="radio"
            accessibilityState={{ checked: elegida }}
            style={[styles.respuesta, elegida && styles.respuestaElegida]}
          >
            <MaterialCommunityIcons
              name={elegida ? "radiobox-marked" : "radiobox-blank"}
              size={22}
              color={elegida ? colores.naranja : colores.textoTenue}
            />
            <Text style={styles.respuestaTexto}>{o.titulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    seccion: { gap: 12, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
    cabecera: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.borde,
    },
    titulo: { flex: 1, color: c.texto, fontSize: 18, fontWeight: "700" },
    respuestas: { gap: 8 },
    respuesta: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 48,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: c.borde,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    respuestaElegida: { borderColor: c.naranja, backgroundColor: c.naranjaSuave },
    respuestaTexto: { flex: 1, color: c.texto, fontSize: 15 },
  });
