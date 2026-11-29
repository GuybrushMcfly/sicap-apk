import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { BotonIcono, CampoFecha, CampoTexto, Cargando, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { formatFecha } from "@/lib/fechas";
import type { Icono } from "@/lib/menu";
import { consulta, limpiarTexto } from "@/lib/texto";
import type { Paleta, Tono } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

const LIMITE = 40;
// Con mas resultados que esto no se muestra la lista: hay que filtrar mejor.
// Se le pide al servidor, que ademas evita traerlos de la base
const MAXIMO = 700;

interface Inscripcion {
  id: string;
  estado_inscripcion: string;
  fecha_inscripcion: string | null;
  apellido_nombre: string;
  cuil: string;
  organismo: string | null;
  id_comision_difusion: string | null;
  nombre_actividad: string;
  fecha_desde: string | null;
  fecha_hasta: string | null;
  vacante: boolean | null;
  evaluacion: string | null;
  creditos: number | null;
  email: string | null;
  dependencia_simple_nombre: string | null;
  situacion_revista: string | null;
}

interface Respuesta {
  data: Inscripcion[];
  meta?: { message?: string; warning?: string | null };
}

const FILTROS_VACIOS = { actividad: "", comision: "", fecha: "", agente: "" };

function estilo(estado: string): { tono: Tono; icono: Icono } {
  if (estado === "Nueva") return { tono: "naranja", icono: "clock-outline" };
  if (estado === "Controlada") return { tono: "verde", icono: "check-circle-outline" };
  if (estado === "Anulada" || estado === "Falta SAI") return { tono: "rojo", icono: "close-circle-outline" };
  return { tono: "gris", icono: "clock-outline" };
}

function textoVacante(vacante: boolean | null) {
  if (vacante === true) return "Con vacante";
  if (vacante === false) return "Sin vacante";
  return "—";
}

// Texto que se copia desde la tarjeta, una linea por dato
function textoCopiar(i: Inscripcion) {
  return [
    `Agente: ${i.apellido_nombre}`,
    `CUIL: ${i.cuil || "—"}`,
    `Actividad: ${i.nombre_actividad}`,
    `Comisión: ${i.id_comision_difusion || "—"}`,
    `Estado: ${i.estado_inscripcion}`,
    `Inscripción: ${formatFecha(i.fecha_inscripcion) || "—"}`,
    `Vacante: ${textoVacante(i.vacante)}`,
    `Organismo: ${i.organismo || "—"}`,
    `Desde: ${formatFecha(i.fecha_desde) || "—"}`,
    `Hasta: ${formatFecha(i.fecha_hasta) || "—"}`,
    `Créditos: ${i.creditos ?? "—"}`,
    `Evaluación: ${i.evaluacion || "—"}`,
  ].join("\n");
}

// Sirve para "Inscripciones nuevas" (lista directa) y "Ver inscripciones" (con filtros)
export function Inscripciones({ soloNuevas = false }: { soloNuevas?: boolean }) {
  const { colores, styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(!soloNuevas);
  const [filas, setFilas] = useState<Inscripcion[]>([]);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const buscar = useCallback(
    async (f: typeof FILTROS_VACIOS) => {
      setCargando(true);
      setError(null);
      setAviso(null);
      setAbierta(null);
      setFilas([]);
      try {
        const ruta = `/api/inscripciones/buscar${consulta({
          actividad: limpiarTexto(f.actividad),
          comision: limpiarTexto(f.comision),
          fecha_insc: f.fecha,
          agente: limpiarTexto(f.agente),
          estado_insc: soloNuevas ? "Nueva" : "",
          maximo: String(MAXIMO),
        })}`;
        const respuesta = await pedir<Respuesta>(ruta, "Error al buscar inscripciones");
        const datos = respuesta.data ?? [];
        // El largo se controla por si el servidor todavia no aplica el tope
        const excedido = datos.length > MAXIMO || !!respuesta.meta?.warning;
        setFilas(excedido ? [] : datos);
        setAviso(
          excedido ? `Se encontraron más de ${MAXIMO} inscripciones. Usá filtros más específicos.` : null
        );
        // Los filtros quedan a la vista para poder ajustarlos
        if (excedido && !soloNuevas) setFiltrosAbiertos(true);
        setBuscado(true);
      } catch (e) {
        setError(mensajeDe(e));
      } finally {
        setCargando(false);
      }
    },
    [pedir, soloNuevas]
  );

  useEffect(() => {
    if (soloNuevas) buscar(FILTROS_VACIOS);
  }, [soloNuevas, buscar]);

  const cambiar = (clave: keyof typeof FILTROS_VACIOS) => (valor: string) =>
    setFiltros((previos) => ({ ...previos, [clave]: valor }));

  const ejecutar = () => {
    setFiltrosAbiertos(false);
    buscar(filtros);
  };

  const hayFiltros = Object.values(filtros).some((v) => limpiarTexto(v) !== "");
  const resumen =
    filas.length > LIMITE
      ? `Mostrando ${LIMITE} de ${filas.length} resultados. Afiná la búsqueda para ver el resto.`
      : `${filas.length} resultado${filas.length !== 1 ? "s" : ""}`;

  return (
    <ScrollView
      contentContainerStyle={styles.contenido}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        soloNuevas ? (
          <RefreshControl refreshing={false} onRefresh={() => buscar(FILTROS_VACIOS)} colors={[colores.naranja]} />
        ) : undefined
      }
    >
      {!soloNuevas && (
        <>
          <BotonIcono
            secundario
            icono="tune-variant"
            titulo={filtrosAbiertos ? "Ocultar filtros" : hayFiltros ? "Filtros aplicados" : "Filtrar"}
            onPress={() => setFiltrosAbiertos((v) => !v)}
          />
          {filtrosAbiertos && (
            <View style={styles.panel}>
              <CampoTexto
                etiqueta="Actividad"
                placeholder="Nombre de la actividad"
                value={filtros.actividad}
                onChangeText={cambiar("actividad")}
                returnKeyType="search"
                onSubmitEditing={ejecutar}
              />
              <CampoTexto
                etiqueta="Comisión (código de difusión)"
                placeholder="Ej: TE-19-22001"
                autoCapitalize="characters"
                value={filtros.comision}
                onChangeText={cambiar("comision")}
                returnKeyType="search"
                onSubmitEditing={ejecutar}
              />
              <CampoFecha etiqueta="Fecha de inscripción" valor={filtros.fecha} onCambio={cambiar("fecha")} borrable />
              <CampoTexto
                etiqueta="Agente"
                placeholder="Apellido y nombre"
                value={filtros.agente}
                onChangeText={cambiar("agente")}
                returnKeyType="search"
                onSubmitEditing={ejecutar}
              />
              <View style={styles.botones}>
                <BotonIcono icono="magnify" titulo="Buscar" onPress={ejecutar} deshabilitado={cargando} />
                <BotonIcono
                  secundario
                  icono="close"
                  titulo="Limpiar"
                  onPress={() => setFiltros(FILTROS_VACIOS)}
                  deshabilitado={cargando}
                />
              </View>
            </View>
          )}
        </>
      )}

      {cargando && <Cargando />}
      {error && <Mensaje tipo="error" texto={error} />}
      {aviso && <Mensaje tipo="alerta" texto={aviso} />}
      {buscado && !cargando && !error && !aviso && (
        <Mensaje texto={filas.length === 0 ? "Sin resultados" : resumen} />
      )}

      {filas.slice(0, LIMITE).map((i) => {
        const expandida = abierta === i.id;
        return (
          <Tarjeta
            key={i.id}
            {...estilo(i.estado_inscripcion)}
            titulo={i.apellido_nombre}
            subtitulo={i.nombre_actividad}
            estado={i.estado_inscripcion}
            expandida={expandida}
            onPress={() => setAbierta(expandida ? null : i.id)}
            textoCopiar={textoCopiar(i)}
            datos={[
              { etiqueta: "Inscripción", valor: formatFecha(i.fecha_inscripcion) || "—" },
              { etiqueta: "Vacante", valor: textoVacante(i.vacante) },
            ]}
            detalle={[
              { etiqueta: "Comisión", valor: i.id_comision_difusion || "—" },
              { etiqueta: "Organismo", valor: i.organismo || "—" },
              { etiqueta: "Desde", valor: formatFecha(i.fecha_desde) || "—" },
              { etiqueta: "Hasta", valor: formatFecha(i.fecha_hasta) || "—" },
              { etiqueta: "Créditos", valor: i.creditos ?? "—" },
              { etiqueta: "Evaluación", valor: i.evaluacion || "—" },
              { etiqueta: "CUIL", valor: i.cuil || "—" },
              { etiqueta: "Situación de revista", valor: i.situacion_revista || "—" },
              { etiqueta: "Dependencia", valor: i.dependencia_simple_nombre || "—", ancho: true },
              { etiqueta: "Email", valor: i.email || "—", ancho: true },
            ]}
          />
        );
      })}
    </ScrollView>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  contenido: { padding: 16, gap: 12, paddingBottom: 40 },
  panel: { gap: 14, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
  botones: { flexDirection: "row", gap: 10 },
});
