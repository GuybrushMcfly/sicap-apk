import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { BotonIcono, CampoFecha, CampoTexto, Cargando, Desplegable, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import type { Comision } from "@/lib/comisiones";
import { formatFecha } from "@/lib/fechas";
import type { Icono } from "@/lib/menu";
import { consulta, limpiarTexto } from "@/lib/texto";
import { FormEdicionComision } from "@/pantallas/FormEdicionComision";
import type { Paleta, Tono } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

const LIMITE = 40;
// Con mas resultados que esto el servidor no devuelve la lista: hay que filtrar mejor
const MAXIMO = 700;

// La respuesta es la lista, o solo el aviso cuando se supera el maximo
type Respuesta = Comision[] | { meta?: { message?: string } };

const FILTROS_VACIOS = {
  actividad: "",
  comision: "",
  organismo: "",
  estado: "",
  difusion: "",
  cierre: "",
};

function estilo(estado: string | null): { tono: Tono; icono: Icono } {
  if (estado === "Abierta") return { tono: "verde", icono: "check-circle-outline" };
  if (estado === "Pendiente") return { tono: "naranja", icono: "clock-outline" };
  if (estado === "Cerrada") return { tono: "gris", icono: "lock-outline" };
  if (estado === "Anulada") return { tono: "rojo", icono: "close-circle-outline" };
  return { tono: "azul", icono: "clock-outline" };
}

function textoCopiar(c: Comision) {
  return [
    `Actividad: ${c.nombre_actividad}`,
    `Comisión: ${c.id_comision_difusion || "—"}`,
    `Estado: ${c.estado_inscripcion || "—"}`,
    `Difusión: ${formatFecha(c.fecha_difusion) || "—"}`,
    `Cierre de inscripción: ${formatFecha(c.fecha_cierre) || "—"}`,
    `Desde: ${formatFecha(c.fecha_desde) || "—"}`,
    `Hasta: ${formatFecha(c.fecha_hasta) || "—"}`,
    `Modalidad: ${c.modalidad_cursada || "—"}`,
    `Docentes: ${c.docentes || "—"}`,
  ].join("\n");
}

export function EditarComisiones() {
  const { colores, styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(true);
  const [estados, setEstados] = useState<string[]>([]);
  const [modalidades, setModalidades] = useState<string[]>([]);
  const [filas, setFilas] = useState<Comision[]>([]);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [editando, setEditando] = useState<Comision | null>(null);
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Catalogos de estados y modalidades
  useEffect(() => {
    const mensaje = "Error al cargar los catálogos";
    Promise.all([
      pedir<{ estado_inscripcion: string }[]>("/api/comisiones/crear?accion=estados_inscripcion", mensaje),
      pedir<{ modalidad: string }[]>("/api/comisiones/crear?accion=modalidades", mensaje),
    ])
      .then(([e, m]) => {
        setEstados(e.map((x) => x.estado_inscripcion));
        setModalidades(m.map((x) => x.modalidad));
      })
      .catch((e) => setError(mensajeDe(e)));
  }, [pedir]);

  const buscar = useCallback(
    async (f: typeof FILTROS_VACIOS) => {
      setCargando(true);
      setError(null);
      setAviso(null);
      setAbierta(null);
      setFilas([]);
      try {
        const ruta = `/api/comisiones/buscar${consulta({
          nombre_actividad: limpiarTexto(f.actividad),
          id_difusion: limpiarTexto(f.comision),
          organismo: f.organismo,
          estado_inscripcion: f.estado,
          fecha_difusion: f.difusion,
          fecha_cierre: f.cierre,
          // El servidor devuelve una fila de mas para saber si hay mas resultados
          limite: String(LIMITE),
          maximo: String(MAXIMO),
        })}`;
        const datos = await pedir<Respuesta>(ruta, "Error al buscar comisiones");
        if (Array.isArray(datos)) {
          setFilas(datos);
        } else if (datos.meta?.message) {
          setAviso(datos.meta.message);
          // Los filtros quedan a la vista para poder ajustarlos
          setFiltrosAbiertos(true);
        }
        setBuscado(true);
      } catch (e) {
        setError(mensajeDe(e));
      } finally {
        setCargando(false);
      }
    },
    [pedir]
  );

  const cambiar = (clave: keyof typeof FILTROS_VACIOS) => (valor: string) =>
    setFiltros((previos) => ({ ...previos, [clave]: valor }));

  const ejecutar = () => {
    setFiltrosAbiertos(false);
    buscar(filtros);
  };

  const hayFiltros = Object.values(filtros).some((v) => limpiarTexto(v) !== "");
  const resumen =
    filas.length > LIMITE
      ? `Mostrando las primeras ${LIMITE} comisiones. Hay más: afiná la búsqueda para encontrar otras.`
      : `${filas.length} comision${filas.length !== 1 ? "es" : ""}`;

  return (
    <>
      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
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
            <Desplegable
              etiqueta="Organismo"
              valor={filtros.organismo}
              onCambio={cambiar("organismo")}
              opciones={[
                { valor: "", titulo: "Todos" },
                { valor: "INDEC", titulo: "INDEC" },
                { valor: "INAP", titulo: "INAP" },
              ]}
            />
            <Desplegable
              etiqueta="Estado de inscripción"
              valor={filtros.estado}
              onCambio={cambiar("estado")}
              opciones={[{ valor: "", titulo: "Todos" }, ...estados.map((e) => ({ valor: e, titulo: e }))]}
            />
            <CampoFecha etiqueta="Fecha de difusión" valor={filtros.difusion} onCambio={cambiar("difusion")} borrable />
            <CampoFecha etiqueta="Fecha de cierre" valor={filtros.cierre} onCambio={cambiar("cierre")} borrable />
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

        {cargando && <Cargando />}
        {error && <Mensaje tipo="error" texto={error} />}
        {aviso && <Mensaje tipo="alerta" texto={aviso} />}
        {buscado && !cargando && !error && !aviso && (
          <Mensaje texto={filas.length === 0 ? "No se encontraron comisiones con esos filtros." : resumen} />
        )}

        {filas.slice(0, LIMITE).map((c) => {
          const expandida = abierta === c.id;
          return (
            <Tarjeta
              key={c.id}
              {...estilo(c.estado_inscripcion)}
              titulo={c.nombre_actividad}
              subtitulo={c.id_comision_difusion}
              estado={c.estado_inscripcion}
              expandida={expandida}
              onPress={() => setAbierta(expandida ? null : c.id)}
              textoCopiar={textoCopiar(c)}
              datos={[
                { etiqueta: "Difusión", valor: formatFecha(c.fecha_difusion) || "—" },
                { etiqueta: "Cierre", valor: formatFecha(c.fecha_cierre) || "—" },
              ]}
              detalle={[
                { etiqueta: "Desde", valor: formatFecha(c.fecha_desde) || "—" },
                { etiqueta: "Hasta", valor: formatFecha(c.fecha_hasta) || "—" },
                { etiqueta: "Modalidad", valor: c.modalidad_cursada || "—" },
                { etiqueta: "Destacada", valor: c.oferta_destacada ? "Sí" : "No" },
                { etiqueta: "Inscriptos", valor: c.cantidad_inscriptos ?? "—" },
                { etiqueta: "Vacantes", valor: c.cantidad_vacantes ?? "—" },
                { etiqueta: "Docentes", valor: c.docentes || "—", ancho: true },
              ]}
            >
              {expandida && <BotonIcono icono="pencil-outline" titulo="Editar" onPress={() => setEditando(c)} />}
            </Tarjeta>
          );
        })}
      </ScrollView>

      {editando && (
        <FormEdicionComision
          comision={editando}
          estados={estados}
          modalidades={modalidades}
          onCerrar={() => setEditando(null)}
          onGuardada={() => {
            setEditando(null);
            // Se vuelve a leer para mostrar lo que quedo en la base
            buscar(filtros);
          }}
        />
      )}
    </>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  contenido: { padding: 16, gap: 12, paddingBottom: 40 },
  panel: { gap: 14, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
  botones: { flexDirection: "row", gap: 10 },
});
