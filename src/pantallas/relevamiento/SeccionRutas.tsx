import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

import { BotonIcono, CampoTexto, Opciones } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";
import type { Icono } from "@/lib/menu";
import { CICLOS_RELEVAMIENTO, URL_BASE_RUTAS } from "@/lib/relevamiento/catalogo";
import { claveCurso, cursosElegidosPorCiclo, totalCursosElegidos } from "@/lib/relevamiento/reglas";
import { PRIORIDADES } from "@/lib/relevamiento/types";
import type { FormRelevamiento, SeleccionCursoForm } from "@/lib/relevamiento/types";
import { Seccion } from "@/pantallas/relevamiento/Piezas";

// Mismos iconos que la web; "R" se muestra como letra
const ICONOS: Record<string, Icono> = {
  Code: "code-tags",
  Database: "database",
  ShieldCheck: "shield-check-outline",
  Users: "account-group-outline",
  BrainCircuit: "brain",
  Triangle: "triangle-outline",
  Terminal: "console",
  Bot: "robot-outline",
};

interface Props {
  form: FormRelevamiento;
  setForm: Dispatch<SetStateAction<FormRelevamiento>>;
}

export function SeccionRutas({ form, setForm }: Props) {
  const { colores, styles } = useEstilos(crearEstilos);
  // Solo se guarda lo abierto o cerrado a mano; el resto depende de si tiene cursos elegidos
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const abierto = (id: string) => manual[id] ?? cursosElegidosPorCiclo(form, id) > 0;

  const marcar = (clave: string) =>
    setForm((previo) => {
      const cursos = { ...previo.cursos };
      if (cursos[clave]) delete cursos[clave];
      else cursos[clave] = { cantidad: "", prioridad: "" };
      return { ...previo, cursos };
    });

  const cambiar = (clave: string, cambios: Partial<SeleccionCursoForm>) =>
    setForm((previo) => {
      const actual = previo.cursos[clave];
      if (!actual) return previo;
      return { ...previo, cursos: { ...previo.cursos, [clave]: { ...actual, ...cambios } } };
    });

  return (
    <Seccion titulo="1. Oferta formativa y necesidades del área" completa={totalCursosElegidos(form) > 0}>
      <Text style={styles.parrafo}>
        La Dirección de Capacitación y Carrera del Personal estructuró la oferta formativa del INDEC en rutas de
        aprendizaje, que reúnen cursos vinculados con diferentes áreas de conocimiento y necesidades de
        capacitación. En cada ruta encontrará los cursos que la integran y sus respectivos programas.
      </Text>
      <View style={styles.destacado}>
        <Text style={styles.destacadoTexto}>
          Antes de seleccionar, puede consultar las rutas, los cursos que las integran y sus programas.
        </Text>
        <BotonIcono
          icono="open-in-new"
          titulo="Ver rutas y programas"
          onPress={() => Linking.openURL(URL_BASE_RUTAS)}
        />
      </View>
      <Text style={styles.parrafo}>
        Seleccione los cursos que considera útiles para el personal de su área durante el próximo año e indique,
        para cada uno, la cantidad estimada de personas que podrían realizarlos y su nivel de prioridad. Puede no
        seleccionar ninguno.
      </Text>

      {CICLOS_RELEVAMIENTO.map((ciclo) => {
        const estaAbierto = abierto(ciclo.id);
        const elegidos = cursosElegidosPorCiclo(form, ciclo.id);
        return (
          <View key={ciclo.id} style={[styles.ciclo, elegidos > 0 && styles.cicloElegido]}>
            <Pressable
              onPress={() => setManual((previo) => ({ ...previo, [ciclo.id]: !estaAbierto }))}
              android_ripple={{ color: colores.onda }}
              style={styles.cicloCabecera}
            >
              <View style={styles.icono}>
                {ciclo.icono === "R" ? (
                  <Text style={styles.letra}>R</Text>
                ) : (
                  <MaterialCommunityIcons
                    name={ICONOS[ciclo.icono] ?? "book-open-variant"}
                    size={20}
                    color={colores.naranjaFuerte}
                  />
                )}
              </View>
              <View style={styles.cicloTextos}>
                <Text style={styles.cicloNombre}>{ciclo.nombre}</Text>
                <Text style={styles.ayuda}>
                  {elegidos} de {ciclo.cursos.length} elegidos
                </Text>
              </View>
              <MaterialCommunityIcons
                name={estaAbierto ? "chevron-down" : "chevron-right"}
                size={24}
                color={colores.naranjaFuerte}
              />
            </Pressable>

            <Pressable onPress={() => Linking.openURL(`${URL_BASE_RUTAS}${ciclo.ruta}`)} style={styles.enlace}>
              <Text style={styles.enlaceTexto}>Ver ruta y programas</Text>
              <MaterialCommunityIcons name="open-in-new" size={16} color={colores.naranjaFuerte} />
            </Pressable>

            {estaAbierto &&
              ciclo.cursos.map((curso) => {
                const clave = claveCurso(ciclo.id, curso.id);
                const sel = form.cursos[clave];
                return (
                  <View key={curso.id} style={[styles.curso, sel && styles.cursoElegido]}>
                    <Pressable
                      onPress={() => marcar(clave)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: !!sel }}
                      style={styles.cursoCabecera}
                    >
                      <MaterialCommunityIcons
                        name={sel ? "checkbox-marked" : "checkbox-blank-outline"}
                        size={26}
                        color={sel ? colores.naranja : colores.textoTenue}
                      />
                      <Text style={styles.cursoNombre}>{curso.nombre}</Text>
                    </Pressable>
                    {sel && (
                      <>
                        <CampoTexto
                          etiqueta="Personas estimadas"
                          keyboardType="number-pad"
                          maxLength={2}
                          value={sel.cantidad}
                          onChangeText={(v) => cambiar(clave, { cantidad: v.replace(/\D/g, "").slice(0, 2) })}
                        />
                        <Opciones
                          etiqueta="Prioridad"
                          valor={sel.prioridad}
                          opciones={PRIORIDADES.map((p) => ({ valor: p.value, titulo: p.label }))}
                          // Tocar de nuevo la elegida la desmarca
                          onCambio={(v) =>
                            cambiar(clave, {
                              prioridad: sel.prioridad === v ? "" : (v as SeleccionCursoForm["prioridad"]),
                            })
                          }
                        />
                      </>
                    )}
                  </View>
                );
              })}
          </View>
        );
      })}
    </Seccion>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    parrafo: { color: c.textoMedio, fontSize: 15, lineHeight: 22 },
    destacado: { gap: 12, borderRadius: 12, padding: 14, backgroundColor: c.naranjaSuave },
    destacadoTexto: { color: c.texto, fontSize: 14, lineHeight: 20 },
    ciclo: { borderRadius: 14, borderWidth: 2, borderColor: c.borde, overflow: "hidden" },
    cicloElegido: { borderColor: c.naranja },
    cicloCabecera: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
    icono: {
      width: 34,
      height: 34,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.naranjaSuave,
    },
    letra: { color: c.naranjaFuerte, fontSize: 16, fontWeight: "700" },
    cicloTextos: { flex: 1 },
    cicloNombre: { color: c.texto, fontSize: 15, fontWeight: "700" },
    ayuda: { color: c.textoSuave, fontSize: 13 },
    enlace: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: c.borde,
      backgroundColor: c.campo,
    },
    enlaceTexto: { color: c.naranjaFuerte, fontSize: 13, fontWeight: "600" },
    curso: { gap: 12, margin: 8, borderRadius: 12, borderWidth: 2, borderColor: c.borde, padding: 12 },
    cursoElegido: { borderColor: c.naranja },
    cursoCabecera: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
    cursoNombre: { flex: 1, color: c.texto, fontSize: 15, lineHeight: 20 },
  });
