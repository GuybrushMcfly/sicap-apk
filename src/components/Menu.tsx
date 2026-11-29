import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Icono } from "@/lib/menu";
import type { Paleta, Tono } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

function Circulo({ icono, tono }: { icono: Icono; tono: Tono }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={[styles.circulo, { backgroundColor: colores.tonos[tono].fondo }]}>
      <MaterialCommunityIcons name={icono} size={28} color={colores.tonos[tono].icono} />
    </View>
  );
}

function Contador({ cantidad }: { cantidad: number }) {
  const { colores, styles } = useEstilos(crearEstilos);
  if (cantidad <= 0) return null;
  return (
    <View style={styles.contador}>
      <Text style={styles.contadorTexto}>{cantidad}</Text>
    </View>
  );
}

interface Props {
  titulo: string;
  icono: Icono;
  tono: Tono;
  cantidad?: number;
  onPress: () => void;
}

// Tarjeta de modulo (inicio, de a dos por fila)
export function TarjetaModulo({ titulo, icono, tono, cantidad = 0, onPress }: Props) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.tarjetaMarco}>
      <Pressable onPress={onPress} android_ripple={{ color: colores.onda }} style={styles.tarjeta}>
        <View style={styles.tarjetaCabecera}>
          <Circulo icono={icono} tono={tono} />
          <Contador cantidad={cantidad} />
        </View>
        <Text style={styles.titulo}>{titulo}</Text>
      </Pressable>
    </View>
  );
}

// Fila de una accion, estilo lista de Android
export function FilaAccion({ titulo, icono, tono, cantidad = 0, onPress }: Props) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <Pressable onPress={onPress} android_ripple={{ color: colores.onda }} style={styles.fila}>
      <Circulo icono={icono} tono={tono} />
      <View style={styles.filaTextos}>
        <Text style={styles.titulo}>{titulo}</Text>
      </View>
      <Contador cantidad={cantidad} />
      <MaterialCommunityIcons name="chevron-right" size={24} color={colores.textoSuave} />
    </Pressable>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  circulo: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  contador: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.naranja,
  },
  contadorTexto: { color: c.sobreNaranja, fontSize: 13, fontWeight: "700" },
  tarjetaMarco: {
    flexBasis: "45%",
    flexGrow: 1,
    borderRadius: 20,
    overflow: "hidden",
    elevation: 1,
    backgroundColor: c.superficie,
  },
  tarjeta: { flex: 1, padding: 16, gap: 6, minHeight: 128 },
  tarjetaCabecera: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  titulo: { color: c.texto, fontSize: 16, fontWeight: "700" },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  filaTextos: { flex: 1, gap: 2 },
});
