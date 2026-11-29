import { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BotonIcono, Cargando, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import { useDatos } from "@/contexts/Datos";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { formatFecha } from "@/lib/fechas";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

interface Pendiente {
  id: string;
  id_comision_difusion: string;
  fecha_desde: string | null;
  fecha_hasta: string | null;
  fecha_cierre: string | null;
  nombre_actividad: string;
  cantidad_inscriptos: number;
}

export function CerrarComisiones() {
  const { colores, styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const { recargar } = useDatos();
  const [filas, setFilas] = useState<Pendiente[]>([]);
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(true);
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    setSeleccion(new Set());
    try {
      const datos = await pedir<Pendiente[]>(
        "/api/comisiones/cerrar",
        "Error al cargar comisiones pendientes de cierre"
      );
      setFilas(Array.isArray(datos) ? datos : []);
    } catch (e) {
      setFilas([]);
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  }, [pedir]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const alternar = (id: string) =>
    setSeleccion((previa) => {
      const siguiente = new Set(previa);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });

  // Con comisiones tildadas se cierran esas; sin ninguna, todas las pendientes
  const ids = filas.filter((f) => seleccion.size === 0 || seleccion.has(f.id)).map((f) => f.id);
  const cantidad = ids.length;
  const plural = cantidad !== 1;

  const cerrar = async () => {
    setCerrando(true);
    try {
      await pedir("/api/comisiones/cerrar", "Ocurrió un error al cerrar las comisiones. Intentá de nuevo.", ids);
      Alert.alert("Comisiones cerradas", `Se cerraron ${cantidad} comision${plural ? "es" : ""} correctamente.`);
    } catch (e) {
      Alert.alert("Error", mensajeDe(e));
    } finally {
      setCerrando(false);
      // Se relee siempre: ante un error pueden haberse cerrado algunas
      await cargar();
      recargar();
    }
  };

  const confirmar = () =>
    Alert.alert(
      "¿Cerrar comisiones?",
      `Se van a cerrar ${cantidad} comision${plural ? "es" : ""}. ¿Querés continuar?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Cerrar", onPress: cerrar },
      ]
    );

  return (
    <View style={styles.pantalla}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={<RefreshControl refreshing={false} onRefresh={cargar} colors={[colores.naranja]} />}
      >
        {cargando && <Cargando />}
        {error && <Mensaje tipo="error" texto={error} />}
        {!cargando && !error && (
          <Mensaje
            texto={
              filas.length === 0
                ? "No hay comisiones pendientes de cierre."
                : seleccion.size > 0
                  ? `${seleccion.size} de ${filas.length} seleccionada${seleccion.size !== 1 ? "s" : ""}`
                  : `${filas.length} pendiente${filas.length !== 1 ? "s" : ""} de cierre. Tocá las que quieras cerrar.`
            }
          />
        )}
        {!cargando &&
          filas.map((c) => (
            <Tarjeta
              key={c.id}
              tono="naranja"
              seleccionada={seleccion.has(c.id)}
              onPress={() => alternar(c.id)}
              titulo={c.nombre_actividad}
              subtitulo={c.id_comision_difusion}
              datos={[
                { etiqueta: "Cierre de inscripción", valor: formatFecha(c.fecha_cierre) || "—" },
                { etiqueta: "Inscriptos", valor: c.cantidad_inscriptos },
                { etiqueta: "Desde", valor: formatFecha(c.fecha_desde) || "—" },
                { etiqueta: "Hasta", valor: formatFecha(c.fecha_hasta) || "—" },
              ]}
            />
          ))}
      </ScrollView>

      {!cargando && filas.length > 0 && (
        <SafeAreaView edges={["bottom"]} style={styles.barra}>
          <BotonIcono
            icono="lock-outline"
            titulo={seleccion.size > 0 ? `Cerrar seleccionadas (${cantidad})` : `Cerrar todas (${cantidad})`}
            onPress={confirmar}
            deshabilitado={cerrando}
          />
        </SafeAreaView>
      )}
    </View>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: 16, gap: 12 },
  barra: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: c.borde,
    backgroundColor: c.superficie,
  },
});
