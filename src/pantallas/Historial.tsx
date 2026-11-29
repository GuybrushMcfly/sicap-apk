import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet } from "react-native";

import { Cargando, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import type { Tono } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useColores } from "@/hooks/useTema";
import { formatFecha } from "@/lib/fechas";

interface Actividad {
  nombre_actividad: string;
  organismo: string | null;
  fecha_desde: string | null;
  fecha_hasta: string | null;
  anio: number | null;
  creditos: number | null;
  evaluacion: string | null;
  id_comision: string | null;
  tipo_actividad: string | null;
}

function tonoEvaluacion(evaluacion: string | null): Tono {
  const e = (evaluacion ?? "").toUpperCase();
  if (e.startsWith("APROBADO")) return "verde";
  if (e.startsWith("DESAPROBADO") || e.startsWith("AUSENTE")) return "rojo";
  if (e.startsWith("LIBRE")) return "naranja";
  if (e.startsWith("CURSANDO")) return "azul";
  return "gris";
}

export function Historial() {
  const colores = useColores();
  const pedir = usePedir();
  const [filas, setFilas] = useState<Actividad[]>([]);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    setAbierta(null);
    try {
      const datos = await pedir<Actividad[]>("/api/capacitaciones/historial", "Error al cargar historial");
      setFilas(Array.isArray(datos) ? datos : []);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  }, [pedir]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <FlatList
      data={cargando ? [] : filas}
      keyExtractor={(_, i) => String(i)}
      extraData={abierta}
      contentContainerStyle={styles.contenido}
      refreshControl={<RefreshControl refreshing={false} onRefresh={cargar} colors={[colores.naranja]} />}
      ListHeaderComponent={
        cargando ? (
          <Cargando />
        ) : error ? (
          <Mensaje tipo="error" texto={error} />
        ) : (
          <Mensaje texto={filas.length === 0 ? "Sin resultados" : "Listado de actividades realizadas"} />
        )
      }
      renderItem={({ item, index }) => {
        const expandida = abierta === index;
        return (
          <Tarjeta
            tono={tonoEvaluacion(item.evaluacion)}
            titulo={item.nombre_actividad}
            subtitulo={item.organismo}
            estado={item.evaluacion}
            expandida={expandida}
            onPress={() => setAbierta(expandida ? null : index)}
            datos={[
              { etiqueta: "Año", valor: item.anio ?? "—" },
              { etiqueta: "Créditos", valor: item.creditos || "-" },
            ]}
            detalle={[
              { etiqueta: "Desde", valor: formatFecha(item.fecha_desde) || "—" },
              { etiqueta: "Hasta", valor: formatFecha(item.fecha_hasta) || "—" },
              { etiqueta: "Comisión", valor: item.id_comision || "—" },
              { etiqueta: "Tipo", valor: item.tipo_actividad || "—" },
            ]}
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
});
