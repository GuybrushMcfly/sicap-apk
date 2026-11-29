import { useCallback, useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BotonIcono, Cargando, Mensaje } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { fechaHoraArgentina } from "@/lib/fechas";
import {
  armarPayload,
  erroresInterna,
  erroresPropuestas,
  erroresRutas,
  formDesdeRespuesta,
  formVacio,
  totalCursosElegidos,
  validarFormulario,
} from "@/lib/relevamiento/reglas";
import type { EstadoRelevamiento, FormRelevamiento, PayloadRelevamiento } from "@/lib/relevamiento/types";
import { Resumen, Totales } from "@/pantallas/relevamiento/Resumen";
import { SeccionInterna, SeccionPropuestas } from "@/pantallas/relevamiento/SeccionesFinales";
import { SeccionRutas } from "@/pantallas/relevamiento/SeccionRutas";

const API = "/api/relevamiento-capacitacion/completar";

function ultimoGuardado(valor: string) {
  const { fecha, hora } = fechaHoraArgentina(valor);
  return `${fecha} ${hora}`;
}

// Misma logica y mismos textos que la version web (de usted)
export function Relevamiento() {
  const pedir = usePedir();
  const { styles } = useEstilos(crearEstilos);
  const [estado, setEstado] = useState<EstadoRelevamiento | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Cambia despues de cada guardado para rearmar el formulario con lo guardado
  const [version, setVersion] = useState(0);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      setEstado(await pedir<EstadoRelevamiento>(API, "Error al cargar el relevamiento"));
      setVersion((v) => v + 1);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  }, [pedir]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const guardar = async (payload: PayloadRelevamiento) => {
    await pedir(API, "Error al guardar el relevamiento", payload);
    await cargar();
    Alert.alert("Respuestas guardadas", "Puede volver a editarlas mientras el relevamiento esté abierto.");
  };

  if (cargando) return <Cargando />;

  if (error || !estado || estado.anio === null) {
    return (
      <View style={styles.contenido}>
        {error ? (
          <>
            <Mensaje tipo="error" texto={error} />
            <BotonIcono icono="refresh" titulo="Reintentar" onPress={cargar} />
          </>
        ) : (
          <Mensaje texto="Relevamiento no disponible. Todavía no hay un relevamiento habilitado." />
        )}
      </View>
    );
  }

  return <Formulario key={version} estado={estado} anio={estado.anio} onGuardar={guardar} />;
}

interface PropsFormulario {
  estado: EstadoRelevamiento;
  anio: number;
  onGuardar: (payload: PayloadRelevamiento) => Promise<void>;
}

function Formulario({ estado, anio, onGuardar }: PropsFormulario) {
  const { styles } = useEstilos(crearEstilos);
  const [form, setForm] = useState<FormRelevamiento>(() => formDesdeRespuesta(estado.respuesta));
  const [errores, setErrores] = useState<string[]>([]);
  const [editando, setEditando] = useState(!estado.respuesta);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  // Cambia al borrar todo para cerrar las rutas abiertas
  const [limpiezas, setLimpiezas] = useState(0);

  const titulo = <Text style={styles.titulo}>Relevamiento de Necesidades de Capacitación {anio}</Text>;
  const modificadoEn = estado.respuesta?.modificado_en;

  // Respuesta ya enviada, o relevamiento cerrado
  if (!estado.abierto || (estado.respuesta && !editando)) {
    return (
      <View style={styles.pantalla}>
        <ScrollView contentContainerStyle={styles.contenido}>
          {titulo}
          {estado.abierto ? (
            <Mensaje
              texto={`Su respuesta fue enviada. ${modificadoEn ? `Último guardado: ${ultimoGuardado(modificadoEn)}. ` : ""}Puede modificarla las veces que desee mientras el relevamiento esté abierto.`}
            />
          ) : (
            <Mensaje
              tipo="alerta"
              texto="Relevamiento cerrado. El relevamiento ya fue cerrado. Estas son sus respuestas."
            />
          )}
          {estado.respuesta ? <Resumen form={form} /> : null}
        </ScrollView>
        {estado.abierto && (
          <SafeAreaView edges={["bottom"]} style={styles.barra}>
            <BotonIcono icono="pencil-outline" titulo="Modificar respuestas" onPress={() => setEditando(true)} />
          </SafeAreaView>
        )}
      </View>
    );
  }

  const guardar = async () => {
    const faltantes = validarFormulario(form);
    setErrores(faltantes);
    setErrorGuardar(null);
    if (faltantes.length > 0) {
      Alert.alert("Corrija los siguientes campos", faltantes.join("\n"));
      return;
    }
    setGuardando(true);
    try {
      await onGuardar(armarPayload(form, anio));
    } catch (e) {
      setErrorGuardar(mensajeDe(e));
      Alert.alert("No se pudo guardar", mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  };

  const borrarTodo = () =>
    Alert.alert(
      "¿Borrar todo lo completado?",
      "Se vaciarán todos los campos de esta pantalla. Lo que ya tenga guardado no cambia hasta que vuelva a guardar.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Borrar todo",
          style: "destructive",
          onPress: () => {
            setForm(formVacio());
            setErrores([]);
            setLimpiezas((n) => n + 1);
          },
        },
      ]
    );

  const cancelar = () => {
    setForm(formDesdeRespuesta(estado.respuesta));
    setErrores([]);
    setEditando(false);
  };

  // La seccion 1 puede quedar sin cursos: por eso tiene el estado "opcional"
  const avance = [
    {
      etiqueta: "1. Cursos",
      estado: erroresRutas(form).length > 0 ? "pendiente" : totalCursosElegidos(form) > 0 ? "completo" : "opcional",
    },
    { etiqueta: "2. Propuestas", estado: erroresPropuestas(form).length === 0 ? "completo" : "pendiente" },
    {
      etiqueta: "3. Capacitaciones internas",
      estado: erroresInterna(form).length === 0 ? "completo" : "pendiente",
    },
  ];
  const faltan = avance.filter((a) => a.estado === "pendiente").length;

  return (
    <KeyboardAvoidingView style={styles.pantalla} behavior="padding" keyboardVerticalOffset={80}>
      {/* Avance fijo arriba */}
      <View style={styles.avance}>
        <Text style={styles.avanceItems}>
          {avance
            .map((a) => `${a.estado === "completo" ? "✓" : "○"} ${a.etiqueta}${a.estado === "opcional" ? " (opcional)" : ""}`)
            .join("   ")}
        </Text>
        <Text style={faltan === 0 ? styles.completo : styles.pendiente}>
          {faltan === 0
            ? "Todo completo: ya puede guardar"
            : `Falta completar ${faltan} ${faltan === 1 ? "sección" : "secciones"}`}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {titulo}
        <Mensaje texto="Puede guardar y volver a completarlo. Mientras el relevamiento esté abierto puede modificar sus respuestas las veces que desee." />

        <SeccionRutas key={limpiezas} form={form} setForm={setForm} />
        <SeccionPropuestas form={form} setForm={setForm} />
        <SeccionInterna form={form} setForm={setForm} />

        <Text style={styles.subtitulo}>Resumen de su selección</Text>
        <Totales form={form} />

        {errores.length > 0 && (
          <Mensaje
            tipo="error"
            texto={`Corrija los siguientes campos\n${errores.map((e) => `• ${e}`).join("\n")}`}
          />
        )}
        {errorGuardar && <Mensaje tipo="error" texto={`No se pudo guardar. ${errorGuardar}`} />}
        {modificadoEn ? <Text style={styles.nota}>Último guardado: {ultimoGuardado(modificadoEn)}</Text> : null}
      </ScrollView>

      <SafeAreaView edges={["bottom"]} style={styles.barra}>
        <BotonIcono
          icono="content-save-outline"
          titulo={guardando ? "Guardando respuestas..." : "Guardar respuestas"}
          onPress={guardar}
          deshabilitado={guardando}
        />
        <View style={styles.botones}>
          <BotonIcono secundario icono="eraser" titulo="Borrar todo" onPress={borrarTodo} deshabilitado={guardando} />
          {estado.respuesta && (
            <BotonIcono secundario icono="close" titulo="Cancelar" onPress={cancelar} deshabilitado={guardando} />
          )}
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1 },
    contenido: { padding: 16, gap: 12, paddingBottom: 24 },
    titulo: { color: c.texto, fontSize: 20, fontWeight: "700" },
    subtitulo: { color: c.naranjaFuerte, fontSize: 14, fontWeight: "700" },
    avance: {
      gap: 4,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.borde,
      backgroundColor: c.superficie,
    },
    avanceItems: { color: c.textoMedio, fontSize: 13 },
    completo: { color: c.tonos.verde.icono, fontSize: 13, fontWeight: "700" },
    pendiente: { color: c.naranjaFuerte, fontSize: 13, fontWeight: "700" },
    nota: { color: c.textoSuave, fontSize: 12 },
    barra: {
      gap: 8,
      padding: 12,
      borderTopWidth: 1,
      borderTopColor: c.borde,
      backgroundColor: c.superficie,
    },
    botones: { flexDirection: "row", gap: 10 },
  });
