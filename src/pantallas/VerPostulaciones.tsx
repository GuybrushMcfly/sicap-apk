import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { BotonIcono, CampoTexto, Cargando, Desplegable, Mensaje, Opciones } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import { coloresDatos } from "@/constants/colores";
import type { Paleta, Tono } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { formatFecha, hoyArgentina } from "@/lib/fechas";
import type { Icono } from "@/lib/menu";
import { consulta, limpiarTexto } from "@/lib/texto";

const LIMITE = 40;

type Categoria = "inicio" | "en_curso" | "cierre_positivo" | "cierre_negativo";

interface Estado {
  id: string;
  nombre: string;
  categoria: Categoria;
  orden: number;
  activo: boolean;
}

interface Postulacion {
  postulacion_id: string;
  apellido_nombre: string;
  cuil: string;
  email: string | null;
  estado_postulacion: string | null;
  causal_postulacion: string | null;
  tramo_actual: string | null;
  tramo_nuevo: string | null;
  semestre_postulacion: string | null;
  anio_postulacion: number | null;
  fecha_nuevo_tramo: string | null;
  fecha_postulacion: string | null;
  tipo_puesto: string | null;
  modalidad_postulacion: string | null;
  nombre_comite: string | null;
  numero_expediente: string | null;
  capacitacion: string | null;
  evaluacion_capacitacion: string | null;
  evaluacion_tecnica: string | null;
  acto_administrativo: string | null;
  acto_fecha: string | null;
}

const COLOR_CATEGORIA: Record<Categoria, string> = {
  inicio: coloresDatos.excedentes,
  en_curso: coloresDatos.requerimientos,
  cierre_positivo: coloresDatos.cumplido,
  cierre_negativo: coloresDatos.adeuda,
};

const ESTILO_CATEGORIA: Record<Categoria, { tono: Tono; icono: Icono }> = {
  inicio: { tono: "azul", icono: "clock-outline" },
  en_curso: { tono: "naranja", icono: "clock-outline" },
  cierre_positivo: { tono: "verde", icono: "check-circle-outline" },
  cierre_negativo: { tono: "rojo", icono: "close-circle-outline" },
};

const ANIOS = Array.from({ length: 7 }, (_, i) => String(Number(hoyArgentina().slice(0, 4)) - i));

const FILTROS_VACIOS = { agente: "", anio: "", semestre: "", estado: "", tipo: "" };

const capitalizar = (t: string) => t.charAt(0) + t.slice(1).toLowerCase();
const plural = (n: number) => `${n} postulacion${n !== 1 ? "es" : ""}`;
const esAprobada = (v: string | null) => (v ?? "").trim().toUpperCase().startsWith("APROBAD");
const semestreDe = (p: Postulacion) => `${p.semestre_postulacion ?? "—"} ${p.anio_postulacion ?? ""}`.trim();
const capacitacionDe = (p: Postulacion) =>
  `${p.capacitacion || "—"}${p.evaluacion_capacitacion ? ` (${p.evaluacion_capacitacion})` : ""}`;

function contar(filas: Postulacion[], clave: (p: Postulacion) => string) {
  const m = new Map<string, number>();
  for (const p of filas) m.set(clave(p), (m.get(clave(p)) ?? 0) + 1);
  return m;
}

function textoCopiar(p: Postulacion) {
  return [
    `Agente: ${p.apellido_nombre}`,
    `CUIL: ${p.cuil}`,
    `Estado: ${p.estado_postulacion || "—"}`,
    `Tramo: ${p.tramo_actual || "—"} a ${p.tramo_nuevo || "—"}`,
    `Semestre: ${semestreDe(p)}`,
    `Fecha de promoción: ${formatFecha(p.fecha_nuevo_tramo) || "—"}`,
    `Fecha de postulación: ${formatFecha(p.fecha_postulacion) || "—"}`,
    `Tipo de puesto: ${p.tipo_puesto || "—"}`,
    `Modalidad: ${p.modalidad_postulacion || "—"}`,
    `Comité: ${p.nombre_comite || "—"}`,
    `Expediente: ${p.numero_expediente || "—"}`,
    `Capacitación: ${capacitacionDe(p)}`,
    `Evaluación técnica: ${p.evaluacion_tecnica || "—"}`,
    `Acto administrativo: ${p.acto_administrativo || "—"}`,
  ].join("\n");
}

export function VerPostulaciones() {
  const { styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [estados, setEstados] = useState<Estado[]>([]);
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(true);
  const [filas, setFilas] = useState<Postulacion[] | null>(null);
  const [vista, setVista] = useState<"resumen" | "tarjetas">("resumen");
  const [estadoElegido, setEstadoElegido] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    pedir<{ estados: Estado[] }>("/api/tramos/catalogos", "Error al cargar los catálogos de tramos")
      .then((c) => setEstados((c.estados ?? []).filter((e) => e.activo).sort((a, b) => a.orden - b.orden)))
      .catch((e) => setError(mensajeDe(e)));
  }, [pedir]);

  const cambiar = (clave: keyof typeof FILTROS_VACIOS) => (valor: string) =>
    setFiltros((previos) => ({ ...previos, [clave]: valor }));

  const buscar = async () => {
    setFiltrosAbiertos(false);
    setCargando(true);
    setError(null);
    setFilas(null);
    setEstadoElegido(null);
    setAbierta(null);
    try {
      const ruta = `/api/tramos/postulaciones${consulta({
        agente: limpiarTexto(filtros.agente),
        anio: filtros.anio,
        semestre: filtros.semestre,
        tipo_puesto: filtros.tipo,
        estado_id: filtros.estado,
      })}`;
      const datos = await pedir<Postulacion[]>(ruta, "Error al buscar postulaciones");
      setFilas(datos);
      setVista("resumen");
      if (datos.length > 0) {
        // Al terminar la busqueda se pregunta como mostrar los resultados
        Alert.alert(
          "¿Cómo querés ver los resultados?",
          `Se encontraron ${plural(datos.length)}.`,
          [
            { text: "Tarjetas", onPress: () => setVista("tarjetas") },
            { text: "Resumen", onPress: () => setVista("resumen") },
          ],
          { cancelable: true }
        );
      }
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  };

  const hayFiltros = Object.values(filtros).some((v) => limpiarTexto(v) !== "");
  const todas = filas ?? [];
  const categorias = new Map(estados.map((e) => [e.nombre, e.categoria]));
  const orden = estados.map((e) => e.nombre);
  const porEstado = contar(todas, (p) => p.estado_postulacion ?? "Sin estado");
  const posicion = (n: string) => (orden.indexOf(n) === -1 ? 999 : orden.indexOf(n));
  const filtradas = estadoElegido
    ? todas.filter((p) => (p.estado_postulacion ?? "Sin estado") === estadoElegido)
    : todas;
  const porSemestre = contar(todas, semestreDe);

  const barra = (etiqueta: string, cantidad: number, maximo: number, color: string, onPress?: () => void) => (
    <Pressable key={etiqueta} onPress={onPress} disabled={!onPress} style={styles.barraFila}>
      <View style={styles.barraTextos}>
        <Text style={styles.barraEtiqueta}>{etiqueta}</Text>
        <Text style={styles.barraCantidad}>{cantidad}</Text>
      </View>
      <View style={styles.pista}>
        <View
          style={[
            styles.relleno,
            { width: `${Math.max((cantidad / Math.max(maximo, 1)) * 100, 4)}%`, backgroundColor: color },
          ]}
        />
      </View>
    </Pressable>
  );

  const seccion = (titulo: string, contenido: React.ReactNode) => (
    <View style={styles.seccion}>
      <Text style={styles.seccionTitulo}>{titulo.toUpperCase()}</Text>
      <View style={styles.bloque}>{contenido}</View>
    </View>
  );

  return (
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
            etiqueta="Agente"
            placeholder="Apellido y nombre"
            value={filtros.agente}
            onChangeText={cambiar("agente")}
            returnKeyType="search"
            onSubmitEditing={buscar}
          />
          <View style={styles.botones}>
            <View style={styles.columna}>
              <Desplegable
                etiqueta="Año"
                valor={filtros.anio}
                onCambio={cambiar("anio")}
                opciones={[{ valor: "", titulo: "Todos" }, ...ANIOS.map((a) => ({ valor: a, titulo: a }))]}
              />
            </View>
            <View style={styles.columna}>
              <Desplegable
                etiqueta="Semestre"
                valor={filtros.semestre}
                onCambio={cambiar("semestre")}
                opciones={[
                  { valor: "", titulo: "Todos" },
                  { valor: "SEMESTRE I", titulo: "Primero" },
                  { valor: "SEMESTRE II", titulo: "Segundo" },
                ]}
              />
            </View>
          </View>
          <Desplegable
            etiqueta="Estado"
            valor={filtros.estado}
            onCambio={cambiar("estado")}
            opciones={[{ valor: "", titulo: "Todos" }, ...estados.map((e) => ({ valor: e.id, titulo: e.nombre }))]}
          />
          <Desplegable
            etiqueta="Tipo de puesto"
            valor={filtros.tipo}
            onCambio={cambiar("tipo")}
            opciones={[
              { valor: "", titulo: "Todos" },
              { valor: "SUSTANTIVO", titulo: "Sustantivo" },
              { valor: "TRANSVERSAL", titulo: "Transversal" },
            ]}
          />
          <View style={styles.botones}>
            <BotonIcono icono="magnify" titulo="Buscar" onPress={buscar} deshabilitado={cargando} />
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
      {filas?.length === 0 && <Mensaje texto="No se encontraron postulaciones con esos filtros." />}

      {todas.length > 0 && (
        <Opciones
          etiqueta={plural(todas.length)}
          valor={vista}
          onCambio={(v) => setVista(v as "resumen" | "tarjetas")}
          opciones={[
            { valor: "resumen", titulo: "Resumen" },
            { valor: "tarjetas", titulo: "Tarjetas" },
          ]}
        />
      )}

      {todas.length > 0 && vista === "resumen" && (
        <>
          <View style={styles.total}>
            <Text style={styles.totalTitulo}>Postulaciones</Text>
            <Text style={styles.totalNumero}>{todas.length}</Text>
          </View>

          {seccion(
            "Por estado",
            Array.from(porEstado.keys())
              .sort((a, b) => posicion(a) - posicion(b))
              .map((nombre) => {
                const categoria = categorias.get(nombre);
                return barra(
                  nombre,
                  porEstado.get(nombre) ?? 0,
                  Math.max(...porEstado.values()),
                  categoria ? COLOR_CATEGORIA[categoria] : coloresDatos.neutro,
                  () => {
                    setEstadoElegido(nombre);
                    setVista("tarjetas");
                  }
                );
              })
          )}
          <Text style={styles.nota}>Tocá un estado para ver sus postulaciones.</Text>

          {seccion(
            "Por tipo de puesto",
            Array.from(contar(todas, (p) => p.tipo_puesto ?? "Sin dato")).map(([tipo, n]) =>
              barra(capitalizar(tipo), n, todas.length, coloresDatos.excedentes)
            )
          )}
          {seccion(
            "Por tramo postulado",
            Array.from(contar(todas, (p) => p.tramo_nuevo ?? "Sin dato")).map(([tramo, n]) =>
              barra(capitalizar(tramo), n, todas.length, coloresDatos.requerimientos)
            )
          )}
          {porSemestre.size > 1 &&
            seccion(
              "Por semestre",
              Array.from(porSemestre).map(([s, n]) => barra(s, n, todas.length, coloresDatos.disponibles))
            )}
          {seccion(
            "Aprobaciones",
            <>
              {barra(
                "Con capacitación aprobada",
                todas.filter((p) => esAprobada(p.evaluacion_capacitacion)).length,
                todas.length,
                coloresDatos.cumplido
              )}
              {barra(
                "Con evaluación técnica aprobada",
                todas.filter((p) => esAprobada(p.evaluacion_tecnica)).length,
                todas.length,
                coloresDatos.cumplido
              )}
            </>
          )}
          <Text style={styles.nota}>Sobre un total de {todas.length} postulaciones.</Text>
        </>
      )}

      {todas.length > 0 && vista === "tarjetas" && (
        <>
          {estadoElegido && (
            <BotonIcono
              secundario
              icono="close"
              titulo={`Estado: ${estadoElegido}`}
              onPress={() => setEstadoElegido(null)}
            />
          )}
          <Mensaje
            texto={
              filtradas.length > LIMITE
                ? `Mostrando las primeras ${LIMITE} de ${filtradas.length}. Afiná la búsqueda para ver otras.`
                : plural(filtradas.length)
            }
          />
          {filtradas.slice(0, LIMITE).map((p) => {
            const categoria = p.estado_postulacion ? categorias.get(p.estado_postulacion) : undefined;
            const estilo = categoria
              ? ESTILO_CATEGORIA[categoria]
              : { tono: "gris" as Tono, icono: "clock-outline" as Icono };
            const expandida = abierta === p.postulacion_id;
            return (
              <Tarjeta
                key={p.postulacion_id}
                {...estilo}
                titulo={p.apellido_nombre}
                subtitulo={p.tipo_puesto ? capitalizar(p.tipo_puesto) : null}
                estado={p.estado_postulacion}
                expandida={expandida}
                onPress={() => setAbierta(expandida ? null : p.postulacion_id)}
                textoCopiar={textoCopiar(p)}
                datos={[
                  { etiqueta: "Tramo", valor: `${p.tramo_actual ?? "—"} → ${p.tramo_nuevo ?? "—"}`, ancho: true },
                  { etiqueta: "Semestre", valor: semestreDe(p) },
                  { etiqueta: "Fecha de promoción", valor: formatFecha(p.fecha_nuevo_tramo) || "—" },
                  { etiqueta: "Modalidad", valor: p.modalidad_postulacion || "—" },
                  { etiqueta: "Fecha de postulación", valor: formatFecha(p.fecha_postulacion) || "—" },
                  {
                    etiqueta: "Acto administrativo",
                    valor: p.acto_administrativo
                      ? `${p.acto_administrativo}${p.acto_fecha ? ` (${formatFecha(p.acto_fecha)})` : ""}`
                      : "—",
                    ancho: true,
                  },
                ]}
                detalle={[
                  { etiqueta: "Expediente", valor: p.numero_expediente || "—", ancho: true },
                  { etiqueta: "Comité", valor: p.nombre_comite || "—", ancho: true },
                  { etiqueta: "Capacitación", valor: capacitacionDe(p), ancho: true },
                  { etiqueta: "Evaluación técnica", valor: p.evaluacion_tecnica || "—", ancho: true },
                  ...(p.causal_postulacion
                    ? [{ etiqueta: "Causal", valor: p.causal_postulacion, ancho: true }]
                    : []),
                  { etiqueta: "CUIL", valor: p.cuil },
                  { etiqueta: "Email", valor: p.email || "—", ancho: true },
                ]}
              />
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    contenido: { padding: 16, gap: 12, paddingBottom: 40 },
    panel: { gap: 14, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
    botones: { flexDirection: "row", gap: 10 },
    columna: { flex: 1 },
    total: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderRadius: 18,
      padding: 18,
      backgroundColor: coloresDatos.requerimientos,
    },
    totalTitulo: { color: c.sobreNaranja, fontSize: 20, fontWeight: "700" },
    totalNumero: { color: c.sobreNaranja, fontSize: 44, fontWeight: "800" },
    seccion: { gap: 6 },
    seccionTitulo: { color: c.textoSuave, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
    bloque: { borderRadius: 16, backgroundColor: c.superficie, paddingVertical: 4 },
    barraFila: { paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
    barraTextos: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
    barraEtiqueta: { flex: 1, color: c.texto, fontSize: 15 },
    barraCantidad: { color: c.texto, fontSize: 18, fontWeight: "800" },
    pista: { height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: c.borde },
    relleno: { height: 10, borderRadius: 5 },
    nota: { color: c.textoSuave, fontSize: 12 },
  });
