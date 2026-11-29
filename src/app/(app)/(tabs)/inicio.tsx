import { router } from "expo-router";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Boton } from "@/components/Formulario";
import { Mensaje } from "@/components/Controles";
import { TarjetaModulo } from "@/components/Menu";
import { useDatos } from "@/contexts/Datos";
import type { Accion } from "@/lib/menu";
import { entradasInicio, rutaModulo } from "@/lib/menu";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

export default function Inicio() {
  const { colores, styles } = useEstilos(crearEstilos);
  const { acciones, totales, cargando, error, recargar } = useDatos();

  // Carpetas y accesos sueltos segun lo que la persona tiene habilitado
  const entradas = entradasInicio(acciones);
  const contar = (lista: Accion[]) =>
    lista.reduce((suma, a) => suma + (a.alerta ? (totales[a.alerta] ?? 0) : 0), 0);

  return (
    <SafeAreaView style={styles.pantalla} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl refreshing={cargando} onRefresh={recargar} colors={[colores.naranja]} />
        }
      >
        {error ? (
          <>
            <Mensaje tipo="error" texto="Error de conexión" />
            <Boton titulo="Reintentar" onPress={recargar} />
          </>
        ) : !cargando && entradas.length === 0 ? (
          <Mensaje texto="No tenés accesos habilitados en la versión móvil. Desde una computadora vas a ver el menú completo." />
        ) : (
          <View style={styles.grilla}>
            {entradas.map((e) =>
              e.tipo === "modulo" ? (
                <TarjetaModulo
                  key={e.modulo.id}
                  titulo={e.modulo.titulo}
                  icono={e.modulo.icono}
                  tono={e.modulo.tono}
                  cantidad={contar(e.acciones)}
                  onPress={() =>
                    router.push({ pathname: "/modulo/[modulo]", params: { modulo: rutaModulo(e.modulo) } })
                  }
                />
              ) : (
                <TarjetaModulo
                  key={e.accion.id}
                  titulo={e.accion.titulo}
                  icono={e.accion.icono}
                  tono={e.accion.tono}
                  cantidad={contar([e.accion])}
                  onPress={() => router.push({ pathname: "/accion/[id]", params: { id: e.accion.id } })}
                />
              )
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: c.fondo },
  contenido: { padding: 16, paddingTop: 24, gap: 16 },
  grilla: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
});
