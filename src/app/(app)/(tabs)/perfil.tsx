import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Boton } from "@/components/Formulario";
import { useDatos } from "@/contexts/Datos";
import { useSesion } from "@/contexts/Sesion";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

export default function Perfil() {
  const { colores, styles } = useEstilos(crearEstilos);
  const { usuario } = useDatos();
  const { cerrar } = useSesion();

  return (
    <SafeAreaView style={styles.pantalla} edges={["top"]}>
      <View style={styles.tarjeta}>
        <View style={styles.avatar}>
          <MaterialCommunityIcons name="account" size={48} color={colores.naranjaFuerte} />
        </View>
        <Text style={styles.nombre}>{usuario?.apellidoNombre}</Text>
        {usuario?.dependencia ? <Text style={styles.dependencia}>{usuario.dependencia}</Text> : null}
      </View>
      <Boton titulo="Salir" onPress={cerrar} />
    </SafeAreaView>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  pantalla: { flex: 1, padding: 16, gap: 16, backgroundColor: c.fondo },
  tarjeta: {
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    borderRadius: 20,
    padding: 24,
    backgroundColor: c.superficie,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.naranjaSuave,
  },
  nombre: { color: c.texto, fontSize: 19, fontWeight: "700", textAlign: "center" },
  dependencia: { color: c.textoSuave, fontSize: 14, textAlign: "center" },
});
