import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Icono } from "@/lib/menu";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

// Todos los iconos del menu van en un circulo naranja SICaP, en los dos temas
function Circulo({ icono, grande = false }: { icono: Icono; grande?: boolean }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={[styles.circulo, grande && styles.circuloGrande]}>
      <MaterialCommunityIcons name={icono} size={grande ? 36 : 30} color={colores.oscuroSobreNaranja} />
    </View>
  );
}

function Contador({ cantidad }: { cantidad: number }) {
  const { styles } = useEstilos(crearEstilos);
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
  cantidad?: number;
  onPress: () => void;
}

// Boton de la grilla del inicio (de a dos por fila)
export function BotonGrilla({ titulo, icono, cantidad = 0, onPress }: Props) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.celda}>
      <Pressable
        onPress={onPress}
        android_ripple={{ color: colores.onda }}
        accessibilityRole="button"
        style={styles.boton}
      >
        <View>
          <Circulo icono={icono} grande />
          {cantidad > 0 && (
            <View style={styles.contadorEsquina}>
              <Contador cantidad={cantidad} />
            </View>
          )}
        </View>
        {/* El espacio de ancho cero deja cortar el renglon despues de la barra */}
        <Text style={styles.botonTitulo}>{titulo.replace("/", "/\u200B")}</Text>
      </Pressable>
    </View>
  );
}

// Fila de una accion, estilo lista de Android
export function FilaAccion({ titulo, icono, cantidad = 0, onPress }: Props) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <Pressable onPress={onPress} android_ripple={{ color: colores.onda }} style={styles.fila}>
      <Circulo icono={icono} />
      <View style={styles.filaTextos}>
        <Text style={styles.titulo}>{titulo}</Text>
      </View>
      <Contador cantidad={cantidad} />
      <MaterialCommunityIcons name="chevron-right" size={24} color={colores.textoSuave} />
    </Pressable>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  circulo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.naranja,
    backgroundImage: c.degradadoNaranja,
    boxShadow: `${c.relieveNaranja}, ${c.sombraNaranja}`,
  },
  circuloGrande: { width: 76, height: 76, borderRadius: 38 },
  contador: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.aviso,
  },
  contadorTexto: { color: c.sobreAviso, fontSize: 13, fontWeight: "700" },
  // El borde del color del fondo separa el contador del circulo
  contadorEsquina: {
    position: "absolute",
    top: -6,
    right: -10,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: c.fondo,
  },
  celda: { width: "50%", borderRadius: 18, overflow: "hidden" },
  boton: { flex: 1, alignItems: "center", gap: 8, paddingVertical: 10, paddingHorizontal: 4 },
  botonTitulo: { color: c.texto, fontSize: 15, fontWeight: "700", textAlign: "center" },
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
