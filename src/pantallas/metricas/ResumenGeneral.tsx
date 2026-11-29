import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BotonIcono, Cargando, Desplegable, DesplegableMultiple, Mensaje } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import {
  ANIOS_METRICAS,
  MAX_ANIOS,
  METRICAS,
  ORGANISMOS,
  consultaAnios,
  filaAnterior,
  porOrganismo,
  porcentajeVariacion,
  sentido,
  textoResumen,
} from "@/lib/metricas";
import type { FilaResumen } from "@/lib/metricas";

function Pastilla({ actual, anterior }: { actual: number; anterior: number }) {
  const { styles } = useEstilos(crearEstilos);
  const porcentaje = porcentajeVariacion(actual, anterior);
  if (!porcentaje) return null;
  const cambio = sentido(actual, anterior);

  return (
    <Text
      style={[styles.pastilla, cambio === "sube" && styles.pastillaSube, cambio === "baja" && styles.pastillaBaja]}
    >
      {porcentaje}
    </Text>
  );
}

interface PropsTarjeta {
  organismo: string;
  anios: FilaResumen[];
  filas: FilaResumen[];
  aniosComparados: string[];
}

function TarjetaOrganismo({ organismo, anios, filas, aniosComparados }: PropsTarjeta) {
  const { styles } = useEstilos(crearEstilos);
  // Todas las tarjetas llevan las mismas columnas (los años buscados), tengan datos o no
  const columnas = aniosComparados.map(Number).sort((a, b) => a - b);
  const datos = columnas.map((anio) => anios.find((r) => r.anio === anio));
  const compara = columnas.length > 1;

  // La variacion va en su propia columna para que los numeros queden alineados
  const nuevo = datos[datos.length - 1];
  const anterior = nuevo ? filaAnterior(nuevo, filas, aniosComparados) : undefined;

  return (
    <View style={styles.tarjeta}>
      <View style={styles.titulo}>
        <View style={styles.punto} />
        <Text style={styles.organismo}>{organismo}</Text>
      </View>

      <View style={styles.fila}>
        <View style={styles.nombre} />
        {columnas.map((anio) => (
          <Text key={anio} style={[styles.anio, styles.columna]}>
            {anio}
          </Text>
        ))}
        {compara && <Text style={[styles.anio, styles.variacion]}>VAR.</Text>}
      </View>

      {METRICAS.map((m) => (
        <View key={m.campo} style={[styles.fila, styles.separada]}>
          <Text style={[styles.nombre, styles.nombreTexto]} numberOfLines={1}>
            {m.titulo}
          </Text>
          {columnas.map((anio, i) => (
            // El año mas nuevo se destaca
            <Text
              key={anio}
              style={[styles.columna, styles.valor, i === columnas.length - 1 && styles.valorNuevo]}
            >
              {datos[i]?.[m.campo] ?? "-"}
            </Text>
          ))}
          {compara && (
            <View style={[styles.variacion, styles.variacionCelda]}>
              {m.compara && nuevo && anterior && (
                <Pastilla actual={nuevo[m.campo]} anterior={anterior[m.campo]} />
              )}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

export function ResumenGeneral() {
  const { styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [anios, setAnios] = useState<string[]>([]);
  const [organismo, setOrganismo] = useState("");
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(true);
  // Años de la ultima busqueda (el filtro puede cambiar sin volver a buscar)
  const [aniosBuscados, setAniosBuscados] = useState<string[]>([]);
  const [filas, setFilas] = useState<FilaResumen[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const buscar = async () => {
    setFiltrosAbiertos(false);
    setCargando(true);
    setError(null);
    setFilas(null);
    setAniosBuscados(anios);
    try {
      const ruta = `/api/estadisticas/metricas-capacitaciones/resumen${consultaAnios(anios, { organismo })}`;
      setFilas(await pedir<FilaResumen[]>(ruta, "Error al cargar el resumen"));
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  };

  const copiar = async () => {
    await Clipboard.setStringAsync(textoResumen(filas ?? [], aniosBuscados));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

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
          <Desplegable
            etiqueta="Organismo"
            valor={organismo}
            onCambio={setOrganismo}
            opciones={[{ valor: "", titulo: "Todos" }, ...ORGANISMOS.map((o) => ({ valor: o, titulo: o }))]}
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
                setOrganismo("");
              }}
              deshabilitado={cargando}
            />
          </View>
        </View>
      )}

      {cargando && <Cargando />}
      {error && <Mensaje tipo="error" texto={error} />}
      {filas?.length === 0 && <Mensaje texto="No hay datos para esos filtros." />}

      {filas && filas.length > 0 && (
        <>
          {porOrganismo(filas).map(([nombre, delOrganismo]) => (
            <TarjetaOrganismo
              key={nombre}
              organismo={nombre}
              anios={delOrganismo}
              filas={filas}
              aniosComparados={aniosBuscados}
            />
          ))}
          <View style={styles.botones}>
            <BotonIcono
              icono={copiado ? "check" : "content-copy"}
              titulo={copiado ? "Copiado" : "Copiar"}
              onPress={copiar}
            />
          </View>
        </>
      )}
    </>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    panel: { gap: 14, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
    botones: { flexDirection: "row", gap: 10 },
    tarjeta: { borderRadius: 18, borderWidth: 1, borderColor: c.borde, padding: 16, backgroundColor: c.superficie },
    titulo: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
    punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.tonos.azul.icono },
    organismo: { color: c.texto, fontSize: 17, fontWeight: "700" },
    fila: { flexDirection: "row", alignItems: "center" },
    separada: { borderTopWidth: 1, borderTopColor: c.borde, minHeight: 42 },
    nombre: { flex: 1 },
    nombreTexto: { color: c.textoSuave, fontSize: 13 },
    columna: { width: 52, textAlign: "right" },
    anio: { color: c.textoSuave, fontSize: 11, fontWeight: "700", paddingBottom: 6 },
    valor: { color: c.textoSuave, fontSize: 14, fontWeight: "600" },
    valorNuevo: { color: c.texto, fontWeight: "800" },
    variacion: { width: 74, textAlign: "right" },
    variacionCelda: { alignItems: "flex-end" },
    pastilla: {
      overflow: "hidden",
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 2,
      fontSize: 11,
      fontWeight: "700",
      color: c.textoSuave,
      backgroundColor: c.campo,
    },
    pastillaSube: { color: c.exitoTexto, backgroundColor: c.exitoFondo },
    pastillaBaja: { color: c.errorTexto, backgroundColor: c.errorFondo },
  });
