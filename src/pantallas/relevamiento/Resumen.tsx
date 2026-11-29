import { StyleSheet, Text, View } from "react-native";

import type { Paleta, Tono } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";
import { CICLOS_RELEVAMIENTO } from "@/lib/relevamiento/catalogo";
import {
  claveCurso,
  cursosElegidosPorCiclo,
  cursosPorPrioridad,
  totalCursosElegidos,
  totalPersonasEstimadas,
} from "@/lib/relevamiento/reglas";
import { OPCIONES_CAPACITACION_INTERNA, PRIORIDADES } from "@/lib/relevamiento/types";
import type { FormRelevamiento, PropuestaForm } from "@/lib/relevamiento/types";
import { Seccion } from "@/pantallas/relevamiento/Piezas";

const TONO_PRIORIDAD: Record<string, Tono> = { alta: "rojo", media: "naranja", baja: "gris" };

// Totales de la seleccion, en vivo mientras se completa y en el resumen final
export function Totales({ form }: { form: FormRelevamiento }) {
  const { styles } = useEstilos(crearEstilos);
  const porPrioridad = cursosPorPrioridad(form);
  const ciclos = CICLOS_RELEVAMIENTO.filter((c) => cursosElegidosPorCiclo(form, c.id) > 0).length;

  return (
    <View style={styles.totales}>
      <View style={styles.principal}>
        <Text style={styles.principalEtiqueta}>CURSOS SELECCIONADOS</Text>
        <Text style={styles.principalNumero}>{totalCursosElegidos(form)}</Text>
        <Text style={styles.principalEtiqueta}>
          en {ciclos} {ciclos === 1 ? "ciclo" : "ciclos"}
        </Text>
      </View>
      <View style={styles.caja}>
        <Text style={styles.cajaEtiqueta}>PARTICIPANTES ESTIMADOS</Text>
        <Text style={styles.cajaNumero}>{totalPersonasEstimadas(form)}</Text>
      </View>
      <View style={styles.cajaAncha}>
        <Text style={styles.cajaEtiqueta}>CURSOS POR PRIORIDAD</Text>
        <Text style={styles.texto}>
          {porPrioridad.alta} alta · {porPrioridad.media} media · {porPrioridad.baja} baja
        </Text>
      </View>
    </View>
  );
}

// Respuesta guardada, de solo lectura
export function Resumen({ form }: { form: FormRelevamiento }) {
  const { colores, styles } = useEstilos(crearEstilos);

  const ciclos = CICLOS_RELEVAMIENTO.flatMap((ciclo) => {
    const cursos = ciclo.cursos.flatMap((curso) => {
      const sel = form.cursos[claveCurso(ciclo.id, curso.id)];
      return sel ? [{ curso, sel }] : [];
    });
    return cursos.length > 0 ? [{ ciclo, cursos }] : [];
  });

  const nuevas = form.propuestas.filter((p) => p.tipo === "nueva_ruta");
  const grupos: { titulo: string; propuestas: PropuestaForm[] }[] = [
    ...CICLOS_RELEVAMIENTO.map((ciclo) => ({
      titulo: `Ruta ${ciclo.nombre}`,
      propuestas: form.propuestas.filter((p) => p.tipo === "ruta_existente" && p.ciclo === ciclo.id),
    })),
    { titulo: "Nueva ruta de aprendizaje", propuestas: nuevas },
  ].filter((g) => g.propuestas.length > 0);

  const conDocente = form.propuestas.filter((p) => p.hay_docente === true).length;
  const interna = OPCIONES_CAPACITACION_INTERNA.find((o) => o.value === form.capacitacion_interna);

  return (
    <>
      <Seccion titulo="1. Cursos seleccionados">
        {ciclos.length === 0 ? (
          <Text style={styles.texto}>Sin cursos seleccionados por el momento.</Text>
        ) : (
          <>
            <Totales form={form} />
            {ciclos.map(({ ciclo, cursos }) => (
              <View key={ciclo.id} style={styles.grupo}>
                <Text style={styles.grupoTitulo}>{ciclo.nombre}</Text>
                {cursos.map(({ curso, sel }) => {
                  const tono = colores.tonos[TONO_PRIORIDAD[sel.prioridad] ?? "gris"];
                  return (
                    <View key={curso.id} style={styles.item}>
                      <Text style={styles.texto}>{curso.nombre}</Text>
                      <View style={styles.itemPie}>
                        <Text style={styles.secundario}>Participantes: {Number(sel.cantidad)}</Text>
                        <View style={[styles.chip, { backgroundColor: tono.fondo }]}>
                          <Text style={[styles.chipTexto, { color: tono.icono }]}>
                            {PRIORIDADES.find((p) => p.value === sel.prioridad)?.label ?? sel.prioridad}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </>
        )}
      </Seccion>

      <Seccion titulo="2. Propuestas de contenidos">
        {form.hayContenidos && form.propuestas.length > 0 ? (
          <>
            <Text style={styles.secundario}>
              Propuestas: {form.propuestas.length} · Podrían dictarlo: {conDocente} de {form.propuestas.length}
              {"\n"}Curso para una ruta existente: {form.propuestas.length - nuevas.length} · Nueva ruta de
              aprendizaje: {nuevas.length}
            </Text>
            {grupos.map((g) => (
              <View key={g.titulo} style={styles.grupo}>
                <Text style={styles.grupoTitulo}>{g.titulo}</Text>
                {g.propuestas.map((p, i) => (
                  <View key={i} style={styles.item}>
                    <Text style={styles.texto}>{p.tema}</Text>
                    <Text style={styles.secundario}>Podrían dictarlo: {p.hay_docente ? "Sí" : "No"}</Text>
                  </View>
                ))}
              </View>
            ))}
          </>
        ) : (
          <Text style={styles.texto}>Sin propuestas de contenidos por el momento.</Text>
        )}
      </Seccion>

      <Seccion titulo="3. Capacitaciones internas del área">
        <Text style={styles.texto}>{interna?.resumen ?? "Sin respuesta"}</Text>
      </Seccion>
    </>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    totales: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    principal: { flexBasis: "45%", flexGrow: 1, borderRadius: 12, padding: 12, backgroundColor: c.naranja },
    principalEtiqueta: { color: c.sobreNaranja, fontSize: 11, fontWeight: "700" },
    principalNumero: { color: c.sobreNaranja, fontSize: 32, fontWeight: "800" },
    caja: { flexBasis: "45%", flexGrow: 1, borderRadius: 12, padding: 12, backgroundColor: c.naranjaSuave },
    cajaAncha: { flexBasis: "100%", gap: 4, borderRadius: 12, padding: 12, backgroundColor: c.campo },
    cajaEtiqueta: { color: c.textoSuave, fontSize: 11, fontWeight: "700" },
    cajaNumero: { color: c.naranjaFuerte, fontSize: 32, fontWeight: "800" },
    grupo: { gap: 8 },
    grupoTitulo: { color: c.naranjaFuerte, fontSize: 14, fontWeight: "700" },
    item: { gap: 6, borderRadius: 12, borderWidth: 1, borderColor: c.borde, padding: 12 },
    itemPie: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    texto: { color: c.texto, fontSize: 15, lineHeight: 20 },
    secundario: { color: c.textoSuave, fontSize: 13, lineHeight: 19 },
    chip: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
    chipTexto: { fontSize: 12, fontWeight: "700" },
  });
