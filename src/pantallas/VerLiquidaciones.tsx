import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BotonIcono, CampoTexto, Cargando, Desplegable, Mensaje } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { useSesion } from "@/contexts/Sesion";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { api, leerJson } from "@/lib/api";
import { abrirArchivo } from "@/lib/compartir";
import { hoyArgentina } from "@/lib/fechas";
import { calcularKpis, pesos, prepararFilas } from "@/lib/liquidaciones";
import type { FilaLiquidacion } from "@/lib/liquidaciones";
import { consulta, limpiarTexto } from "@/lib/texto";

// Ver liquidaciones, como la version movil web: solo consulta. Docente y 3
// filtros de lista, los numeros y "Descargar informe" (el mismo PDF de la
// web, armado por el servidor), que se abre en el visor del telefono.

// El circuito de Liquidación HC arranca en 2025
const ANIO_ACTUAL = Number(hoyArgentina().slice(0, 4));
const OPCIONES_ANIO = [
  { valor: "", titulo: "Todos" },
  ...Array.from({ length: ANIO_ACTUAL - 2024 }, (_, i) => {
    const anio = String(ANIO_ACTUAL - i);
    return { valor: anio, titulo: anio };
  }),
];

const FILTROS_VACIOS = { docente: "", anioDictado: "", anioAprobacion: "", estado: "" };
type Filtros = typeof FILTROS_VACIOS;

function parametros(f: Filtros) {
  return {
    docente: limpiarTexto(f.docente),
    anio_dictado: f.anioDictado,
    anio_aprobacion: f.anioAprobacion,
  };
}

// "dd-mm-aaaa", como el nombre del informe en la web
function fechaArchivo() {
  return hoyArgentina().split("-").reverse().join("-");
}

export function VerLiquidaciones() {
  const { styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const { expirar } = useSesion();
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  // Filtros de la ultima busqueda: el informe sale con esos
  const [buscados, setBuscados] = useState(FILTROS_VACIOS);
  const [filas, setFilas] = useState<FilaLiquidacion[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cambiar = (clave: keyof Filtros) => (valor: string) =>
    setFiltros((previos) => ({ ...previos, [clave]: valor }));

  const buscar = useCallback(
    async (f: Filtros) => {
      setCargando(true);
      setError(null);
      setFilas(null);
      try {
        const datos = await pedir<FilaLiquidacion[]>(
          `/api/liquidacion-hc/ver-liquidaciones${consulta(parametros(f))}`,
          "Error al buscar liquidaciones"
        );
        setFilas(prepararFilas(Array.isArray(datos) ? datos : [], f.estado));
        setBuscados(f);
      } catch (e) {
        setError(mensajeDe(e));
      } finally {
        setCargando(false);
      }
    },
    [pedir]
  );

  // Al entrar se muestran todas (el volumen es chico)
  useEffect(() => {
    buscar(FILTROS_VACIOS);
  }, [buscar]);

  const descargarInforme = async () => {
    setGenerando(true);
    setError(null);
    try {
      let res: Response;
      try {
        res = await api(
          `/api/app/ver-liquidaciones/informe${consulta({ ...parametros(buscados), estado: buscados.estado })}`,
          undefined,
          "GET"
        );
      } catch {
        throw new Error("Error de conexión");
      }
      if (res.status === 401) {
        expirar();
        return;
      }
      if (!res.ok) {
        const datos = await leerJson<{ error: string }>(res);
        throw new Error(datos.error ?? "Error al generar el informe");
      }
      await abrirArchivo(res, `Informe liquidaciones HC - ${fechaArchivo()}.pdf`, "application/pdf");
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setGenerando(false);
    }
  };

  const kpis = calcularKpis(filas ?? []);
  const hayFilas = !cargando && (filas?.length ?? 0) > 0;

  return (
    <View style={styles.pantalla}>
      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        <View style={styles.panel}>
          <CampoTexto
            etiqueta="Docente"
            placeholder="Apellido o nombre"
            value={filtros.docente}
            onChangeText={cambiar("docente")}
            returnKeyType="search"
            onSubmitEditing={() => buscar(filtros)}
          />
          <View style={styles.fila}>
            <View style={styles.columna}>
              <Desplegable
                etiqueta="Año dictado"
                valor={filtros.anioDictado}
                onCambio={cambiar("anioDictado")}
                opciones={OPCIONES_ANIO}
              />
            </View>
            <View style={styles.columna}>
              <Desplegable
                etiqueta="Año aprobación"
                valor={filtros.anioAprobacion}
                onCambio={cambiar("anioAprobacion")}
                opciones={OPCIONES_ANIO}
              />
            </View>
          </View>
          <Desplegable
            etiqueta="Estado del expediente"
            valor={filtros.estado}
            onCambio={cambiar("estado")}
            opciones={[
              { valor: "", titulo: "Todos" },
              { valor: "Tramitando", titulo: "Tramitando" },
              { valor: "Aprobado", titulo: "Aprobado" },
            ]}
          />
          <BotonIcono icono="magnify" titulo="Buscar" onPress={() => buscar(filtros)} deshabilitado={cargando} />
        </View>

        {cargando && <Cargando />}
        {error && <Mensaje tipo="error" texto={error} />}
        {!cargando && filas?.length === 0 && <Mensaje texto="No hay liquidaciones con esos filtros." />}

        {hayFilas && (
          <>
            <View style={styles.kpi}>
              <Text style={styles.kpiTitulo}>MONTO TOTAL</Text>
              <Text style={[styles.kpiValor, styles.kpiDestacado]}>{pesos(kpis.total)}</Text>
            </View>
            <View style={styles.fila}>
              <View style={[styles.kpi, styles.columna]}>
                <Text style={styles.kpiTitulo}>APROBADOS</Text>
                <Text style={styles.kpiValor}>{pesos(kpis.aprobado)}</Text>
              </View>
              <View style={[styles.kpi, styles.columna]}>
                <Text style={styles.kpiTitulo}>EN TRÁMITE</Text>
                <Text style={styles.kpiValor}>{pesos(kpis.enTramite)}</Text>
              </View>
            </View>
            <View style={styles.fila}>
              <View style={[styles.kpi, styles.columna]}>
                <Text style={styles.kpiTitulo}>DOCENTES</Text>
                <Text style={styles.kpiValor}>{kpis.docentes}</Text>
              </View>
              <View style={[styles.kpi, styles.columna]}>
                <Text style={styles.kpiTitulo}>EXPEDIENTES</Text>
                <Text style={styles.kpiValor}>{kpis.expedientes}</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {hayFilas && (
        <SafeAreaView edges={["bottom"]} style={styles.barra}>
          <BotonIcono
            icono="download"
            titulo={generando ? "Generando..." : "Descargar informe"}
            onPress={descargarInforme}
            deshabilitado={generando}
          />
        </SafeAreaView>
      )}
    </View>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1 },
    contenido: { padding: 16, gap: 12 },
    panel: { gap: 14, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
    fila: { flexDirection: "row", gap: 12 },
    columna: { flex: 1 },
    kpi: { gap: 4, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
    kpiTitulo: { color: c.textoSuave, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
    kpiValor: { color: c.texto, fontSize: 20, fontWeight: "800" },
    kpiDestacado: { color: c.tonos.azul.icono, fontSize: 30 },
    barra: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 12,
      borderTopWidth: 1,
      borderTopColor: c.borde,
      backgroundColor: c.superficie,
    },
  });
