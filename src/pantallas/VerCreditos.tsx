import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { BuscadorPersona } from "@/components/BuscadorPersona";
import { BotonIcono, Cargando, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import { coloresDatos } from "@/constants/colores";
import type { Paleta, Tono } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { formatFecha } from "@/lib/fechas";
import type { Icono } from "@/lib/menu";

interface Credito {
  cuil: string;
  apellido: string | null;
  nombre: string | null;
  apellido_nombre: string;
  dependencia_simple_nombre?: string | null;
  nivel: string | null;
  grado: string | null;
  tramo: string | null;
  agrupamiento: string | null;
  corrimientos_pendientes: number | null;
  calificaciones_disponibles: number | null;
  ultima_calificacion: string | null;
  ultimo_anio_evaluacion: number | null;
  evaluaciones_corrimiento: string | null;
  creditos_requeridos_por_anio: number | null;
  creditos_requeridos: number | null;
  creditos_disponibles: number | null;
  excedentes_50: number | null;
  excedentes_100: number | null;
  sobrantes: number | null;
  deuda: number | null;
  total_adeudado: number | null;
  estado_actual: string | null;
  observaciones: string | null;
  fecha_actualizacion: string | null;
}

interface Promocion {
  tramo_desde: string | null;
  tramo_hasta: string | null;
  anio_efectivo: number | null;
}

function val(v: string | number | null | undefined) {
  return v === null || v === undefined || v === "" ? "No aplica" : String(v);
}

// "ADEUDA (Le faltan créditos)" -> titulo "ADEUDA" y detalle
function parsearEstado(estado: string | null) {
  if (!estado) return null;
  const m = estado.match(/^([^(]+)\(([^)]+)\)/);
  if (!m) return { titulo: estado, detalle: "", cumplido: false };
  const titulo = m[1].trim();
  return { titulo, detalle: m[2].trim(), cumplido: titulo.startsWith("CUMPLIDO") };
}

// "2022 (BUENO), 2023 (DESTACADO)"; null si el texto no tiene ese formato
function parsearEvaluaciones(texto: string | null) {
  if (!texto) return [];
  const items = Array.from(texto.matchAll(/(\d{4})\s*\(([^)]+)\)/g)).map((m) => ({
    anio: m[1],
    calif: m[2].trim(),
  }));
  return items.length > 0 ? items : null;
}

function tonoCalificacion(calificacion: string): Tono {
  const c = calificacion.toUpperCase();
  if (c.includes("DESTACADO")) return "verde";
  if (c.includes("BUENO")) return "azul";
  if (c.includes("REGULAR")) return "naranja";
  if (c.includes("DEFICIENTE")) return "rojo";
  return "gris";
}

export function VerCreditos() {
  const { colores, styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [resultados, setResultados] = useState<Credito[] | null>(null);
  const [agente, setAgente] = useState<Credito | null>(null);
  const [promocion, setPromocion] = useState<Promocion | null>(null);
  const [masDetalle, setMasDetalle] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Descarta un aviso de promocion que llegue despues de cambiar de agente
  const cuilActual = useRef("");

  const reiniciar = () => {
    cuilActual.current = "";
    setResultados(null);
    setAgente(null);
    setPromocion(null);
    setMasDetalle(false);
    setError(null);
  };

  const elegir = (a: Credito) => {
    cuilActual.current = a.cuil;
    setAgente(a);
    setPromocion(null);
    // El aviso de cambio de tramo es complementario: si falla no se muestra
    pedir<Promocion | null>(`/api/creditos/promocion-tramo?cuil=${encodeURIComponent(a.cuil)}`, "")
      .then((p) => {
        if (cuilActual.current === a.cuil) setPromocion(p);
      })
      .catch(() => {});
  };

  const buscar = async (termino: string) => {
    reiniciar();
    setCargando(true);
    try {
      const datos = await pedir<Credito[]>(
        `/api/creditos/buscar?termino=${encodeURIComponent(termino)}`,
        "Error al buscar agentes"
      );
      setResultados(datos);
      if (datos.length === 1) elegir(datos[0]);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  };

  const total = agente?.total_adeudado ?? 0;
  const estado = parsearEstado(agente?.estado_actual ?? null);
  const cumplido = estado ? estado.cumplido : total >= 0;
  const signo = total > 0 ? "+" : total < 0 ? "−" : "";
  const evaluaciones = parsearEvaluaciones(agente?.evaluaciones_corrimiento ?? null);

  const seccion = (titulo: string, filas: ReactNode) => (
    <View style={styles.seccion}>
      <Text style={styles.seccionTitulo}>{titulo.toUpperCase()}</Text>
      <View style={styles.bloque}>{filas}</View>
    </View>
  );

  const filaCredito = (icono: Icono, etiqueta: string, valor: string, color: string) => (
    <View style={styles.fila}>
      <View style={[styles.cuadro, { backgroundColor: color }]}>
        <MaterialCommunityIcons name={icono} size={22} color={colores.sobreNaranja} />
      </View>
      <Text style={styles.filaTexto}>{etiqueta}</Text>
      <Text style={styles.numero}>{valor}</Text>
    </View>
  );

  const filaNumero = (etiqueta: string, valor: string, color: string) => (
    <View style={styles.fila}>
      <Text style={styles.filaTexto}>{etiqueta}</Text>
      <View style={[styles.circulo, { backgroundColor: color }]}>
        <Text style={styles.circuloTexto}>{valor}</Text>
      </View>
    </View>
  );

  const etiquetaCalificacion = (calificacion: string) => {
    const tono = colores.tonos[tonoCalificacion(calificacion)];
    return (
      <View style={[styles.calificacion, { backgroundColor: tono.fondo }]}>
        <Text style={[styles.calificacionTexto, { color: tono.icono }]}>{calificacion.toUpperCase()}</Text>
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      {!agente && <BuscadorPersona onBuscar={buscar} cargando={cargando} />}
      {cargando && <Cargando />}
      {error && <Mensaje tipo="error" texto={error} />}
      {!agente && resultados?.length === 0 && (
        <Mensaje texto="No se encontraron agentes con ese criterio de búsqueda." />
      )}

      {!agente && resultados && resultados.length > 1 && (
        <>
          <Mensaje texto={`${resultados.length} coincidencias. Tocá al agente correcto:`} />
          {resultados.map((a) => (
            <Tarjeta
              key={a.cuil}
              tono="azul"
              icono="account-outline"
              titulo={a.apellido_nombre}
              subtitulo={[a.cuil, a.dependencia_simple_nombre].filter(Boolean).join(" · ")}
              onPress={() => elegir(a)}
            />
          ))}
        </>
      )}

      {agente && (
        <>
          <Tarjeta
            tono="azul"
            icono="account-outline"
            titulo={`${agente.apellido ?? ""}, ${agente.nombre ?? ""}`}
            subtitulo={`CUIL ${agente.cuil}`}
            datos={[
              { etiqueta: "Nivel / Grado", valor: `${agente.nivel ?? ""}${agente.grado ?? ""}` || "No aplica" },
              { etiqueta: "Tramo", valor: val(agente.tramo) },
              { etiqueta: "Agrupamiento", valor: val(agente.agrupamiento), ancho: true },
            ]}
          />

          {promocion && (
            <Mensaje
              tipo="alerta"
              texto={`AVISO DE CAMBIO DE TRAMO\nTuvo una promoción de tramo ${promocion.tramo_desde ?? "—"} a ${promocion.tramo_hasta ?? "—"}${promocion.anio_efectivo ? `, efectiva desde el año ${promocion.anio_efectivo}` : ""}. Revisar la cantidad de créditos requeridos para el corrimiento.`}
            />
          )}

          {/* Dato principal: estado y total */}
          <View
            style={[styles.banda, { backgroundColor: cumplido ? coloresDatos.cumplido : coloresDatos.adeuda }]}
          >
            <MaterialCommunityIcons
              name={cumplido ? "check-circle-outline" : "alert-circle-outline"}
              size={44}
              color={colores.sobreNaranja}
            />
            <View style={styles.bandaTextos}>
              <Text style={styles.bandaTitulo}>
                {estado ? estado.titulo.charAt(0) + estado.titulo.slice(1).toLowerCase() : val(agente.estado_actual)}
              </Text>
              {estado?.detalle ? <Text style={styles.bandaDetalle}>{estado.detalle}</Text> : null}
            </View>
            <Text style={styles.bandaTotal}>
              {signo}
              {Math.abs(total)}
            </Text>
          </View>

          {seccion(
            "Créditos",
            <>
              {filaCredito("hand-coin-outline", "Disponibles", val(agente.creditos_disponibles), coloresDatos.disponibles)}
              {filaCredito("target", "Máximo para próximo grado", val(agente.creditos_requeridos), coloresDatos.requerimientos)}
              {filaCredito("calendar-month-outline", "Requeridos por año", val(agente.creditos_requeridos_por_anio), coloresDatos.excedentes)}
            </>
          )}

          {seccion(
            "Corrimientos",
            <>
              {filaNumero("Corrimientos pendientes", val(agente.corrimientos_pendientes), coloresDatos.pendientes)}
              {filaNumero("Calificaciones disponibles", val(agente.calificaciones_disponibles), coloresDatos.cumplido)}
              <View style={styles.fila}>
                <Text style={styles.filaTexto}>Última calificación</Text>
                {agente.ultima_calificacion ? (
                  <>
                    {agente.ultimo_anio_evaluacion ? (
                      <Text style={styles.valor}>{agente.ultimo_anio_evaluacion}</Text>
                    ) : null}
                    {etiquetaCalificacion(agente.ultima_calificacion)}
                  </>
                ) : (
                  <Text style={styles.valor}>No aplica</Text>
                )}
              </View>
            </>
          )}

          {seccion(
            "Evaluaciones para corrimiento",
            evaluaciones === null || evaluaciones.length === 0 ? (
              <View style={styles.fila}>
                <Text style={styles.filaTexto}>
                  {evaluaciones === null ? val(agente.evaluaciones_corrimiento) : "No aplica"}
                </Text>
              </View>
            ) : (
              evaluaciones.map((e, i) => (
                <View key={`${e.anio}-${i}`} style={styles.fila}>
                  <Text style={[styles.filaTexto, styles.negrita]}>{e.anio}</Text>
                  {etiquetaCalificacion(e.calif)}
                </View>
              ))
            )
          )}

          <Tarjeta
            tono="gris"
            titulo="Más detalle"
            subtitulo="Excedentes, deuda y observaciones"
            expandida={masDetalle}
            onPress={() => setMasDetalle((v) => !v)}
            detalle={[
              { etiqueta: "Excedentes 50%", valor: val(agente.excedentes_50) },
              { etiqueta: "Excedentes 100%", valor: val(agente.excedentes_100) },
              { etiqueta: "Sobrantes", valor: val(agente.sobrantes) },
              { etiqueta: "Deuda", valor: val(agente.deuda) },
              { etiqueta: "Observaciones", valor: val(agente.observaciones), ancho: true },
              {
                etiqueta: "Fecha de actualización",
                valor: formatFecha(agente.fecha_actualizacion) || "No aplica",
                ancho: true,
              },
            ]}
          />

          <BotonIcono icono="magnify" titulo="Buscar a otro agente" onPress={reiniciar} />
        </>
      )}
    </ScrollView>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    contenido: { padding: 16, gap: 14, paddingBottom: 40 },
    banda: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 18, padding: 18, elevation: 3 },
    bandaTextos: { flex: 1 },
    bandaTitulo: { color: c.sobreNaranja, fontSize: 20, fontWeight: "700" },
    bandaDetalle: { color: c.sobreNaranja, fontSize: 13, opacity: 0.9 },
    bandaTotal: { color: c.sobreNaranja, fontSize: 44, fontWeight: "800" },
    seccion: { gap: 6 },
    seccionTitulo: { color: c.textoSuave, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
    bloque: { borderRadius: 16, backgroundColor: c.superficie, paddingVertical: 4 },
    fila: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
    cuadro: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    filaTexto: { flex: 1, color: c.texto, fontSize: 15 },
    negrita: { fontWeight: "700" },
    numero: { color: c.texto, fontSize: 28, fontWeight: "800" },
    circulo: {
      minWidth: 36,
      height: 36,
      borderRadius: 18,
      paddingHorizontal: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    circuloTexto: { color: c.sobreNaranja, fontSize: 15, fontWeight: "700" },
    valor: { color: c.texto, fontSize: 15, fontWeight: "500" },
    calificacion: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 },
    calificacionTexto: { fontSize: 13, fontWeight: "700" },
  });
