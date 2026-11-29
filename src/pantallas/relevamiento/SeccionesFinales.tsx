import type { Dispatch, SetStateAction } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BotonIcono, CampoTexto, Opciones } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";
import { CICLOS_RELEVAMIENTO } from "@/lib/relevamiento/catalogo";
import { PROPUESTAS_MAX, TEMA_MAX } from "@/lib/relevamiento/reglas";
import { OPCIONES_CAPACITACION_INTERNA } from "@/lib/relevamiento/types";
import type { CapacitacionInterna, FormRelevamiento, PropuestaForm, TipoPropuesta } from "@/lib/relevamiento/types";
import { Respuestas, Seccion } from "@/pantallas/relevamiento/Piezas";

const PROPUESTA_NUEVA: PropuestaForm = { tipo: "ruta_existente", ciclo: "", tema: "", hay_docente: null };

const SI_NO = [
  { valor: "si", titulo: "Sí" },
  { valor: "no", titulo: "No" },
];

const TIPOS = [
  { valor: "ruta_existente", titulo: "Curso para una ruta existente" },
  { valor: "nueva_ruta", titulo: "Nueva ruta de aprendizaje" },
];

const aSiNo = (v: boolean | null) => (v === null ? undefined : v ? "si" : "no");

interface Props {
  form: FormRelevamiento;
  setForm: Dispatch<SetStateAction<FormRelevamiento>>;
}

// Seccion 2: propuestas de contenidos
export function SeccionPropuestas({ form, setForm }: Props) {
  const { styles } = useEstilos(crearEstilos);

  const elegirHay = (hay: boolean) =>
    setForm((previo) => ({
      ...previo,
      hayContenidos: hay,
      // Con "Si" arranca una propuesta lista; "No" no borra lo cargado en pantalla
      propuestas: hay && previo.propuestas.length === 0 ? [{ ...PROPUESTA_NUEVA }] : previo.propuestas,
    }));

  const actualizar = (indice: number, cambios: Partial<PropuestaForm>) =>
    setForm((previo) => ({
      ...previo,
      propuestas: previo.propuestas.map((p, i) => (i === indice ? { ...p, ...cambios } : p)),
    }));

  return (
    <Seccion titulo="2. Propuestas de contenidos de las áreas" completa={form.hayContenidos !== null}>
      <Text style={styles.parrafo}>
        ¿En su área cuentan con conocimientos o contenidos que podrían incorporarse a la oferta de capacitación del
        INDEC?
      </Text>
      <Text style={styles.parrafo}>
        Puede tratarse de un curso o contenido que ya desarrollan en el área y que podría incorporarse a una ruta de
        aprendizaje existente, o de contenidos que, por su especificidad, podrían dar lugar a una nueva ruta de
        aprendizaje.
      </Text>
      <Respuestas opciones={SI_NO} valor={aSiNo(form.hayContenidos)} onCambio={(v) => elegirHay(v === "si")} />

      {form.hayContenidos === true && (
        <>
          {form.propuestas.map((p, i) => (
            <View key={i} style={styles.propuesta}>
              <Text style={styles.propuestaTitulo}>Propuesta {i + 1}</Text>

              <Text style={styles.etiqueta}>TIPO DE PROPUESTA</Text>
              <Respuestas
                opciones={TIPOS}
                valor={p.tipo}
                // La ruta solo aplica a un curso para una ruta existente
                onCambio={(v) =>
                  actualizar(i, { tipo: v as TipoPropuesta, ciclo: v === "nueva_ruta" ? "" : p.ciclo })
                }
              />

              {p.tipo === "ruta_existente" && (
                <Opciones
                  etiqueta="Ruta"
                  valor={p.ciclo}
                  opciones={CICLOS_RELEVAMIENTO.map((c) => ({ valor: c.id, titulo: c.nombre }))}
                  onCambio={(v) => actualizar(i, { ciclo: v })}
                />
              )}

              <CampoTexto
                etiqueta="Tema o nombre tentativo"
                maxLength={TEMA_MAX}
                value={p.tema}
                onChangeText={(v) => actualizar(i, { tema: v })}
              />

              <Text style={styles.etiqueta}>¿HAY PERSONAS EN SU ÁREA QUE PODRÍAN DICTARLO?</Text>
              <Respuestas
                opciones={SI_NO}
                valor={aSiNo(p.hay_docente)}
                onCambio={(v) => actualizar(i, { hay_docente: v === "si" })}
              />

              <BotonIcono
                secundario
                icono="trash-can-outline"
                titulo="Quitar"
                onPress={() =>
                  setForm((previo) => ({ ...previo, propuestas: previo.propuestas.filter((_, j) => j !== i) }))
                }
              />
            </View>
          ))}

          {form.propuestas.length < PROPUESTAS_MAX ? (
            <BotonIcono
              secundario
              icono="plus"
              titulo="Agregar otra propuesta"
              onPress={() =>
                setForm((previo) => ({ ...previo, propuestas: [...previo.propuestas, { ...PROPUESTA_NUEVA }] }))
              }
            />
          ) : (
            <Text style={styles.parrafo}>Alcanzó el máximo de {PROPUESTAS_MAX} propuestas.</Text>
          )}
        </>
      )}
    </Seccion>
  );
}

// Seccion 3: capacitaciones internas
export function SeccionInterna({ form, setForm }: Props) {
  const { styles } = useEstilos(crearEstilos);
  return (
    <Seccion titulo="3. Capacitaciones internas del área" completa={form.capacitacion_interna !== ""}>
      <Text style={styles.parrafo}>
        Los talleres, inducciones y actualizaciones sobre procesos internos que se realizan dentro de las áreas son
        una valiosa forma de compartir conocimientos y fortalecer las capacidades de los equipos.
      </Text>
      <Text style={styles.parrafo}>
        Desde la Dirección de Capacitación y Carrera del Personal podemos acompañar estas iniciativas para que puedan
        reconocerse formalmente mediante créditos SINEP y certificados, tanto para quienes participan como para
        quienes están a cargo de su dictado.
      </Text>
      <Text style={styles.pregunta}>¿Su área realiza actualmente este tipo de capacitaciones?</Text>
      <Respuestas
        opciones={OPCIONES_CAPACITACION_INTERNA.map((o) => ({ valor: o.value, titulo: o.label }))}
        valor={form.capacitacion_interna || undefined}
        onCambio={(v) =>
          setForm((previo) => ({ ...previo, capacitacion_interna: v as CapacitacionInterna }))
        }
      />
    </Seccion>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    parrafo: { color: c.textoMedio, fontSize: 15, lineHeight: 22 },
    pregunta: { color: c.texto, fontSize: 15, fontWeight: "700" },
    etiqueta: { color: c.textoSuave, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
    propuesta: { gap: 12, borderRadius: 12, borderWidth: 1, borderColor: c.borde, padding: 12 },
    propuestaTitulo: { color: c.texto, fontSize: 16, fontWeight: "700" },
  });
