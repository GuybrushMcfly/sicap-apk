import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BotonIcono } from "@/components/Controles";
import { Boton } from "@/components/Formulario";
import { useDatos } from "@/contexts/Datos";
import { useSesion } from "@/contexts/Sesion";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";
import { cuilConHuella, olvidarRechazo, puedeUsarHuella, quitarHuella } from "@/lib/huella";

export default function Perfil() {
  const { colores, styles } = useEstilos(crearEstilos);
  const { usuario } = useDatos();
  const { cerrar } = useSesion();
  // null = todavia no se leyo
  const [conHuella, setConHuella] = useState<boolean | null>(null);

  useEffect(() => {
    if (!puedeUsarHuella()) return;
    cuilConHuella()
      .then((cuil) => setConHuella(cuil !== null))
      .catch(() => {});
  }, []);

  const desactivar = () =>
    Alert.alert("¿Desactivar el ingreso con huella?", "Vas a ingresar con tu CUIL y contraseña.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Desactivar",
        style: "destructive",
        onPress: () => {
          quitarHuella()
            .then(() => setConHuella(false))
            .catch(() => Alert.alert("No se pudo desactivar la huella"));
        },
      },
    ]);

  // Para activarla hace falta la contraseña, que la app no guarda sin permiso
  const activar = () =>
    Alert.alert("Activar el ingreso con huella", "Salí e ingresá con tu contraseña: la app te va a ofrecer activarlo.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Salir",
        onPress: () => {
          olvidarRechazo()
            .catch(() => {})
            .finally(cerrar);
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.pantalla} edges={["top"]}>
      <View style={styles.tarjeta}>
        <View style={styles.avatar}>
          <MaterialCommunityIcons name="account" size={48} color={colores.naranjaFuerte} />
        </View>
        <Text style={styles.nombre}>{usuario?.apellidoNombre}</Text>
        {usuario?.dependencia ? <Text style={styles.dependencia}>{usuario.dependencia}</Text> : null}
      </View>
      {conHuella !== null && (
        <View style={styles.fila}>
          <BotonIcono
            secundario
            icono="fingerprint"
            titulo={conHuella ? "Desactivar ingreso con huella" : "Activar ingreso con huella"}
            onPress={conHuella ? desactivar : activar}
          />
        </View>
      )}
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
  fila: { flexDirection: "row" },
});
