import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BotonIcono, CampoFecha, CampoTexto, Desplegable, Mensaje } from "@/components/Controles";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { armarForm, armarPayload, validarForm } from "@/lib/comisiones";
import type { Comision, FormComision } from "@/lib/comisiones";
import { formatFecha, hoyArgentina } from "@/lib/fechas";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

interface RangoCronograma {
  primera_clase: string | null;
  ultima_clase: string | null;
}

interface Props {
  comision: Comision;
  estados: string[];
  modalidades: string[];
  onCerrar: () => void;
  onGuardada: () => void;
}

// Si el valor actual no esta en el catalogo se agrega, para no perderlo al guardar
function opcionesCon(catalogo: string[], actual: string) {
  const nombres = actual && !catalogo.includes(actual) ? [actual, ...catalogo] : catalogo;
  return nombres.map((n) => ({ valor: n, titulo: n }));
}

export function FormEdicionComision({ comision, estados, modalidades, onCerrar, onGuardada }: Props) {
  const { colores, styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [inicial] = useState(() => armarForm(comision));
  const [form, setForm] = useState<FormComision>(inicial);
  const [errores, setErrores] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [rango, setRango] = useState<RangoCronograma | null>(null);

  // Primera y ultima clase del cronograma: no se actualiza al guardar la comision
  useEffect(() => {
    let vigente = true;
    pedir<RangoCronograma>(`/api/comisiones/cronograma-rango?comision_id=${comision.id}`, "")
      .then((datos) => {
        if (vigente) setRango(datos);
      })
      .catch(() => {
        // sin rango no se puede avisar; el guardado sigue igual
      });
    return () => {
      vigente = false;
    };
  }, [comision.id, pedir]);

  function cambiar<K extends keyof FormComision>(clave: K, valor: FormComision[K]) {
    setForm((previo) => {
      const siguiente = { ...previo, [clave]: valor };
      // La base fuerza "no destacada" cuando el estado no es Abierta
      if (siguiente.estado_inscripcion !== "Abierta") siguiente.oferta_destacada = false;
      return siguiente;
    });
  }

  const hayCambios = JSON.stringify(form) !== JSON.stringify(inicial);

  const desalineado =
    !!rango?.primera_clase &&
    !!rango.ultima_clase &&
    !!form.fecha_desde &&
    !!form.fecha_hasta &&
    (rango.primera_clase !== form.fecha_desde || rango.ultima_clase !== form.fecha_hasta);

  // Aviso que no bloquea: abierta o pendiente con el cierre o el inicio vencidos
  const hoy = hoyArgentina();
  const fechasVencidas =
    ["Abierta", "Pendiente"].includes(form.estado_inscripcion) &&
    ((!!form.fecha_cierre && form.fecha_cierre < hoy) || (!!form.fecha_desde && form.fecha_desde < hoy));

  const salir = () => {
    if (!hayCambios) {
      onCerrar();
      return;
    }
    Alert.alert("¿Salir sin guardar?", "Hay cambios sin guardar. Si sale, se pierden.", [
      { text: "Seguir editando", style: "cancel" },
      { text: "Salir", style: "destructive", onPress: onCerrar },
    ]);
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      await pedir(
        "/api/comisiones/editar-completa",
        "Error al guardar la comisión",
        armarPayload(comision.id, form)
      );
      Alert.alert("Comisión actualizada", "Los cambios se guardaron correctamente.");
      onGuardada();
    } catch (e) {
      setErrores([mensajeDe(e)]);
    } finally {
      setGuardando(false);
    }
  };

  const intentarGuardar = () => {
    const faltantes = validarForm(form);
    setErrores(faltantes);
    if (faltantes.length > 0) return;

    if (desalineado) {
      Alert.alert(
        "Las fechas no coinciden con el cronograma",
        `El cronograma de esta comisión va del ${formatFecha(rango?.primera_clase)} al ${formatFecha(rango?.ultima_clase)} y no se actualiza al guardar. Si las nuevas fechas son correctas, corregí las clases en Gestionar cronograma. ¿Guardar igual?`,
        [
          { text: "Volver", style: "cancel" },
          { text: "Guardar igual", onPress: guardar },
        ]
      );
      return;
    }
    guardar();
  };

  return (
    // El boton atras de Android pasa por salir(), que avisa si hay cambios
    <Modal visible animationType="slide" onRequestClose={salir}>
      <SafeAreaView style={styles.pantalla}>
        <KeyboardAvoidingView style={styles.pantalla} behavior="padding">
          <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
            <View>
              <Text style={styles.titulo}>Editar comisión</Text>
              <Text style={styles.subtitulo}>
                {comision.id_comision_difusion} · {comision.nombre_actividad}
              </Text>
            </View>

            {errores.length > 0 && <Mensaje tipo="error" texto={`Revisá lo siguiente:\n${errores.join("\n")}`} />}
            {fechasVencidas && (
              <Mensaje
                tipo="alerta"
                texto="Revisar fechas: la comisión está Abierta o Pendiente, pero la fecha de cierre o de inicio ya pasó."
              />
            )}
            {desalineado && (
              <Mensaje
                tipo="alerta"
                texto={`Las fechas no coinciden con el cronograma. El cronograma va del ${formatFecha(rango?.primera_clase)} al ${formatFecha(rango?.ultima_clase)} y no se actualiza al guardar. Después corregí las clases en Gestionar cronograma.`}
              />
            )}

            <View style={styles.panel}>
              <Desplegable
                etiqueta="Estado de inscripción"
                valor={form.estado_inscripcion}
                opciones={opcionesCon(estados, form.estado_inscripcion)}
                onCambio={(v) => cambiar("estado_inscripcion", v)}
                deshabilitado={guardando}
              />
              <View style={styles.interruptor}>
                <View style={styles.interruptorTextos}>
                  <Text style={styles.interruptorTitulo}>Oferta destacada</Text>
                  <Text style={styles.subtitulo}>
                    {form.estado_inscripcion === "Abierta"
                      ? "Se muestra destacada en la oferta."
                      : "Solo disponible con la inscripción Abierta."}
                  </Text>
                </View>
                <Switch
                  value={form.oferta_destacada}
                  onValueChange={(v) => cambiar("oferta_destacada", v)}
                  disabled={guardando || form.estado_inscripcion !== "Abierta"}
                  trackColor={{ true: colores.naranja }}
                />
              </View>
              <CampoFecha
                etiqueta="Fecha de difusión"
                valor={form.fecha_difusion}
                onCambio={(v) => cambiar("fecha_difusion", v)}
                deshabilitado={guardando}
              />
              <CampoFecha
                etiqueta="Cierre de inscripción"
                valor={form.fecha_cierre}
                onCambio={(v) => cambiar("fecha_cierre", v)}
                deshabilitado={guardando}
              />
              <CampoFecha
                etiqueta="Inicio de la cursada"
                valor={form.fecha_desde}
                onCambio={(v) => cambiar("fecha_desde", v)}
                deshabilitado={guardando}
              />
              <CampoFecha
                etiqueta="Fin de la cursada"
                valor={form.fecha_hasta}
                onCambio={(v) => cambiar("fecha_hasta", v)}
                deshabilitado={guardando}
              />
              <Desplegable
                etiqueta="Modalidad"
                valor={form.modalidad}
                opciones={opcionesCon(modalidades, form.modalidad)}
                onCambio={(v) => cambiar("modalidad", v)}
                deshabilitado={guardando}
              />
              <CampoTexto
                etiqueta="Docentes"
                autoCapitalize="characters"
                value={form.docentes}
                onChangeText={(v) => cambiar("docentes", v)}
                editable={!guardando}
              />
            </View>

            <Text style={styles.subtitulo}>
              Los códigos, el área temática, los días de cursada y el link externo se editan desde la computadora.
            </Text>
          </ScrollView>

          <View style={styles.barra}>
            {hayCambios && <Text style={styles.pendiente}>Hay cambios sin guardar</Text>}
            <View style={styles.botones}>
              <BotonIcono secundario icono="close" titulo="Cancelar" onPress={salir} deshabilitado={guardando} />
              <BotonIcono
                icono="content-save-outline"
                titulo={guardando ? "Guardando..." : "Guardar"}
                onPress={intentarGuardar}
                deshabilitado={guardando || !hayCambios}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: c.fondo },
  contenido: { padding: 16, gap: 12 },
  titulo: { color: c.texto, fontSize: 22, fontWeight: "700" },
  subtitulo: { color: c.textoSuave, fontSize: 13, lineHeight: 18 },
  panel: { gap: 16, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
  interruptor: { flexDirection: "row", alignItems: "center", gap: 12 },
  interruptorTextos: { flex: 1 },
  interruptorTitulo: { color: c.texto, fontSize: 15, fontWeight: "700" },
  barra: {
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: c.borde,
    backgroundColor: c.superficie,
  },
  pendiente: { color: c.naranjaFuerte, fontSize: 12, fontWeight: "600", textAlign: "center" },
  botones: { flexDirection: "row", gap: 10 },
});
