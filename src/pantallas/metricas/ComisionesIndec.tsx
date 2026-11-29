import { useState } from "react";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BotonIcono, CampoTexto, Cargando, DesplegableMultiple, Mensaje } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import {
  ANIOS_METRICAS,
  MAX_ANIOS,
  consultaAnios,
  porcentajeVariacion,
  sentido,
  totalesComisiones,
} from "@/lib/metricas";
import type { ComisionIndec } from "@/lib/metricas";
import { limpiarTexto } from "@/lib/texto";

// Comisiones que se ven antes de tocar "Ver todas"
const VISIBLES_INICIALES = 5;

const BARRA = "linear-gradient(90deg, #FF7A21, #F0367A)";

interface PropsTarjeta {
  etiqueta: string;
  // Segundo renglon de las tarjetas de variacion
  periodo?: string;
  punto?: string;
  children: ReactNode;
}

function TarjetaTotal({ etiqueta, periodo, punto, children }: PropsTarjeta) {
  const { styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.total}>
      <View style={styles.totalCabecera}>
        {punto && <View style={[styles.punto, { backgroundColor: punto }]} />}
        <Text style={styles.totalEtiqueta}>
          {(periodo ? `${etiqueta}\n${periodo}` : etiqueta).toUpperCase()}
        </Text>
      </View>
      {children}
    </View>
  );
}

function Totales({ filas, aniosBuscados }: { filas: ComisionIndec[]; aniosBuscados: string[] }) {
  const { colores, styles } = useEstilos(crearEstilos);
  const { actividades, comisiones, inscriptos, capacitados, variaciones } = totalesComisiones(filas, aniosBuscados);
  const colorDe = { sube: colores.tonos.verde.icono, baja: colores.tonos.rojo.icono, igual: colores.textoSuave };

  return (
    <View style={styles.grilla}>
      <TarjetaTotal etiqueta="Actividades" punto={colores.naranja}>
        <Text style={styles.numero}>{actividades}</Text>
      </TarjetaTotal>
      <TarjetaTotal etiqueta="Comisiones" punto="#8B5CF6">
        <Text style={styles.numero}>{comisiones}</Text>
      </TarjetaTotal>
      <TarjetaTotal etiqueta="Inscriptos" punto={colores.tonos.azul.icono}>
        <Text style={styles.numero}>{inscriptos}</Text>
      </TarjetaTotal>
      <TarjetaTotal etiqueta="Capacitados" punto={colores.tonos.verde.icono}>
        <Text style={styles.numero}>{capacitados}</Text>
      </TarjetaTotal>
      {variaciones.map((v) => {
        const porcentaje = porcentajeVariacion(v.actual, v.anterior);
        return (
          <TarjetaTotal key={v.nombre} etiqueta={v.nombre} periodo={v.periodo}>
            <Text style={[styles.numero, { color: porcentaje ? colorDe[sentido(v.actual, v.anterior)] : colores.textoSuave }]}>
              {porcentaje ?? "-"}
            </Text>
            <Text style={styles.detalle}>
              {v.anterior} → {v.actual}
            </Text>
          </TarjetaTotal>
        );
      })}
    </View>
  );
}

// Barra con los capacitados sobre los inscriptos
function Comision({ comision }: { comision: ComisionIndec }) {
  const { styles } = useEstilos(crearEstilos);
  const { cantidad_inscriptos: inscriptos, cantidad_aprobados: capacitados } = comision;
  // Sin inscriptos no hay porcentaje
  const porcentaje = inscriptos > 0 ? Math.round((capacitados / inscriptos) * 100) : null;

  return (
    <View style={styles.comision}>
      <Text style={styles.actividad}>{comision.nombre_actividad ?? "-"}</Text>
      <Text style={styles.detalle}>
        {comision.id_comision_difusion ?? "-"} · {comision.anio ?? "-"}
      </Text>
      <View style={styles.pista}>
        <View style={[styles.relleno, { width: `${Math.min(porcentaje ?? 0, 100)}%` }]} />
      </View>
      <View style={styles.pie}>
        <Text style={styles.pieTexto}>
          Inscriptos <Text style={styles.pieNumero}>{inscriptos}</Text> · Capacitados{" "}
          <Text style={styles.pieNumero}>{capacitados}</Text>
        </Text>
        <Text style={styles.porcentaje}>{porcentaje === null ? "-" : `${porcentaje}%`}</Text>
      </View>
    </View>
  );
}

export function ComisionesIndec() {
  const { styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [anios, setAnios] = useState<string[]>([]);
  const [nombre, setNombre] = useState("");
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(true);
  // Años de la ultima busqueda (el filtro puede cambiar sin volver a buscar)
  const [aniosBuscados, setAniosBuscados] = useState<string[]>([]);
  const [filas, setFilas] = useState<ComisionIndec[] | null>(null);
  const [verTodas, setVerTodas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buscar = async () => {
    if (anios.length === 0 || cargando) return;
    setFiltrosAbiertos(false);
    setCargando(true);
    setError(null);
    setFilas(null);
    setVerTodas(false);
    setAniosBuscados(anios);
    try {
      const ruta = `/api/estadisticas/metricas-capacitaciones/comisiones-indec${consultaAnios(anios, {
        nombre: limpiarTexto(nombre),
      })}`;
      setFilas(await pedir<ComisionIndec[]>(ruta, "Error al cargar las comisiones"));
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  };

  const visibles = verTodas ? (filas ?? []) : (filas ?? []).slice(0, VISIBLES_INICIALES);

  return (
    <>
      <BotonIcono
        secundario
        icono="tune-variant"
        titulo={filtrosAbiertos ? "Ocultar filtros" : "Filtros aplicados"}
        onPress={() => setFiltrosAbiertos((v) => !v)}
      />
      {filtrosAbiertos && (
        <View style={styles.panel}>
          <DesplegableMultiple
            etiqueta={`Año (hasta ${MAX_ANIOS})`}
            vacio="Elegí un año..."
            valores={anios}
            maximo={MAX_ANIOS}
            avisoMaximo={`Máximo ${MAX_ANIOS} años`}
            opciones={ANIOS_METRICAS.map((a) => ({ valor: a, titulo: a }))}
            onCambio={setAnios}
          />
          <CampoTexto
            etiqueta="Nombre actividad"
            value={nombre}
            onChangeText={setNombre}
            returnKeyType="search"
            onSubmitEditing={buscar}
          />
          <View style={styles.botones}>
            <BotonIcono
              icono="magnify"
              titulo="Buscar"
              onPress={buscar}
              deshabilitado={cargando || anios.length === 0}
            />
            <BotonIcono
              secundario
              icono="close"
              titulo="Limpiar"
              onPress={() => {
                setAnios([]);
                setNombre("");
              }}
              deshabilitado={cargando}
            />
          </View>
        </View>
      )}

      {cargando && <Cargando />}
      {error && <Mensaje tipo="error" texto={error} />}
      {filas?.length === 0 && <Mensaje texto="No hay comisiones para esos filtros." />}

      {filas && filas.length > 0 && (
        <>
          <Totales filas={filas} aniosBuscados={aniosBuscados} />

          <View style={styles.encabezado}>
            <Text style={styles.cantidad}>
              {filas.length} {filas.length === 1 ? "COMISIÓN" : "COMISIONES"}
            </Text>
            {!verTodas && filas.length > VISIBLES_INICIALES && (
              <Pressable onPress={() => setVerTodas(true)} hitSlop={10}>
                <Text style={styles.verTodas}>Ver todas</Text>
              </Pressable>
            )}
          </View>

          {visibles.map((f) => (
            <Comision key={f.id} comision={f} />
          ))}
        </>
      )}
    </>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    panel: { gap: 14, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
    botones: { flexDirection: "row", gap: 10 },
    grilla: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
    // Dos por fila
    total: {
      flexBasis: "47%",
      flexGrow: 1,
      gap: 6,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.borde,
      padding: 16,
      backgroundColor: c.superficie,
    },
    totalCabecera: { flexDirection: "row", gap: 6 },
    punto: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
    totalEtiqueta: { color: c.textoSuave, fontSize: 12, fontWeight: "700", lineHeight: 17, letterSpacing: 0.4 },
    numero: { color: c.texto, fontSize: 30, fontWeight: "800" },
    detalle: { color: c.textoSuave, fontSize: 12 },
    encabezado: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
    cantidad: { color: c.textoMedio, fontSize: 16, fontWeight: "700", letterSpacing: 0.5 },
    verTodas: { color: c.naranja, fontSize: 16, fontWeight: "700" },
    comision: {
      gap: 8,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.borde,
      padding: 16,
      backgroundColor: c.superficie,
    },
    actividad: { color: c.texto, fontSize: 14, fontWeight: "700", lineHeight: 20 },
    pista: { height: 6, borderRadius: 3, overflow: "hidden", marginTop: 4, backgroundColor: c.borde },
    relleno: { height: 6, borderRadius: 3, backgroundImage: BARRA },
    pie: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    pieTexto: { flex: 1, color: c.textoSuave, fontSize: 12 },
    pieNumero: { color: c.texto, fontWeight: "800" },
    porcentaje: { color: c.naranja, fontSize: 13, fontWeight: "800" },
  });
