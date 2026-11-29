import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { Cargando, Mensaje, Opciones } from "@/components/Controles";
import type { Paleta, Tono } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { fechaHoraArgentina, hoyArgentina } from "@/lib/fechas";

const CANTIDAD = 20;
const DIAS_RANGO = 30;

// Misma lista que ver-uso-apps/types.ts de sicap-next
const APPS: Record<string, { nombre: string; tono: Tono }> = {
  gestion: { nombre: "SICaP", tono: "azul" },
  campus: { nombre: "Campus", tono: "verde" },
  tramos: { nombre: "Tramos", tono: "naranja" },
  mmuv: { nombre: "MMUV", tono: "gris" },
  revision_cursos: { nombre: "Diseño de cursos", tono: "rojo" },
};

const nombreApp = (id: string) => APPS[id]?.nombre ?? id;

interface Ingreso {
  usuario_id: string;
  cuil: string;
  apellido_nombre: string | null;
  app_id: string;
  ultimo_ingreso: string;
}

export function UsoApps() {
  const { colores, styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [filas, setFilas] = useState<Ingreso[]>([]);
  const [filtro, setFiltro] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const ruta = `/api/zona-gestion/uso-apps/personas?desde=${hoyArgentina(-DIAS_RANGO)}&hasta=${hoyArgentina()}`;
      const datos = await pedir<Ingreso[]>(ruta, "Error al cargar los ingresos.");
      datos.sort((a, b) => fechaHoraArgentina(b.ultimo_ingreso).orden - fechaHoraArgentina(a.ultimo_ingreso).orden);
      setFilas(datos.slice(0, CANTIDAD));
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  }, [pedir]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // "Todas" mas una opcion por cada app presente en los ultimos ingresos
  const cuenta = new Map<string, number>();
  for (const f of filas) cuenta.set(f.app_id, (cuenta.get(f.app_id) ?? 0) + 1);
  const opciones = [
    { valor: "", titulo: `Todas ${filas.length}` },
    ...Array.from(cuenta)
      .sort((a, b) => b[1] - a[1])
      .map(([id, n]) => ({ valor: id, titulo: `${nombreApp(id)} ${n}` })),
  ];
  const visibles = filtro ? filas.filter((f) => f.app_id === filtro) : filas;

  return (
    <ScrollView
      contentContainerStyle={styles.contenido}
      refreshControl={<RefreshControl refreshing={false} onRefresh={cargar} colors={[colores.naranja]} />}
    >
      {cargando ? (
        <Cargando />
      ) : error ? (
        <Mensaje tipo="error" texto={error} />
      ) : filas.length === 0 ? (
        <Mensaje texto={`No hay ingresos en los últimos ${DIAS_RANGO} días.`} />
      ) : (
        <>
          <Opciones etiqueta={`Últimos ${CANTIDAD} ingresos`} valor={filtro} onCambio={setFiltro} opciones={opciones} />
          <View style={styles.lista}>
            {visibles.map((f, i) => {
              const [apellido, ...resto] = (f.apellido_nombre || f.cuil).split(",");
              const { fecha, hora } = fechaHoraArgentina(f.ultimo_ingreso);
              const tono = colores.tonos[APPS[f.app_id]?.tono ?? "gris"];
              return (
                <View key={`${f.usuario_id}-${f.app_id}`} style={[styles.fila, i > 0 && styles.separador]}>
                  <View style={[styles.app, { backgroundColor: tono.fondo }]}>
                    <Text style={[styles.appTexto, { color: tono.icono }]}>{nombreApp(f.app_id)}</Text>
                  </View>
                  <View style={styles.persona}>
                    <Text style={styles.principal} numberOfLines={1}>
                      {apellido.trim()}
                    </Text>
                    <Text style={styles.secundario} numberOfLines={1}>
                      {resto.join(",").trim()}
                    </Text>
                  </View>
                  <View style={styles.momento}>
                    <Text style={styles.principal}>{hora}</Text>
                    <Text style={styles.secundario}>{fecha}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    contenido: { padding: 16, gap: 12 },
    lista: { borderRadius: 16, backgroundColor: c.superficie, paddingHorizontal: 12 },
    fila: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
    separador: { borderTopWidth: 1, borderTopColor: c.borde },
    app: {
      width: 68,
      minHeight: 48,
      borderRadius: 10,
      paddingHorizontal: 4,
      alignItems: "center",
      justifyContent: "center",
    },
    appTexto: { fontSize: 12, fontWeight: "700", textAlign: "center" },
    persona: { flex: 1 },
    momento: { alignItems: "flex-end" },
    principal: { color: c.texto, fontSize: 15, fontWeight: "700" },
    secundario: { color: c.textoSuave, fontSize: 13 },
  });
