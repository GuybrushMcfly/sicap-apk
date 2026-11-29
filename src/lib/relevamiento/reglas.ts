// ============================================================
// Reglas puras del relevamiento: armado del formulario, validación y payload.
// La RPC relevamiento_capacitacion_guardar revalida server-side.
// ============================================================

import { CICLOS_RELEVAMIENTO } from "./catalogo";
import type {
  FormRelevamiento,
  PayloadRelevamiento,
  Prioridad,
  RespuestaGuardada,
} from "./types";

export const claveCurso = (ciclo: string, cursoId: number) => `${ciclo}:${cursoId}`;

export const TEMA_MAX = 200;
export const PROPUESTAS_MAX = 5;
export const CANTIDAD_MIN = 1;
export const CANTIDAD_MAX = 99;

// Caracteres que no aportan texto y ensucian el análisis: controles (salvo tab/salto de línea, que
// se colapsan como espacio), espacio de ancho cero, marcas de dirección, separadores de línea y
// párrafo, BOM y guion blando. Suelen colarse al pegar desde Word, PDF o la web.
const INVISIBLES = /[\u0000-\u0008\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060-\u2064\uFEFF]/g;

// Texto libre: NFC (tildes en una sola forma), sin invisibles/control, espacios colapsados y trim.
// No fuerza mayúsculas: es texto libre, no un identificador administrativo.
export function limpiarTexto(valor: string): string {
  return valor
    .normalize("NFC")
    .replace(INVISIBLES, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Tema de una propuesta: texto limpio y en mayúsculas, así los temas se pueden agrupar y comparar
// al analizar (misma regla que los identificadores de comisiones). Se aplica al guardar.
export function normalizarTema(valor: string): string {
  return limpiarTexto(valor).toLocaleUpperCase("es");
}

export function formVacio(): FormRelevamiento {
  return { cursos: {}, hayContenidos: null, propuestas: [], capacitacion_interna: "" };
}

export function formDesdeRespuesta(r: RespuestaGuardada | null): FormRelevamiento {
  if (!r) return formVacio();

  const cursos: FormRelevamiento["cursos"] = {};
  for (const ruta of r.rutas) {
    ruta.cursos_ids.forEach((id, i) => {
      cursos[claveCurso(ruta.ciclo, id)] = {
        cantidad:  String(ruta.cantidades[i] ?? ""),
        prioridad: (ruta.prioridades[i] ?? "") as Prioridad | "",
      };
    });
  }

  return {
    cursos,
    hayContenidos: r.propuestas.length > 0,
    propuestas: r.propuestas.map((p) => ({
      tipo:        p.tipo,
      ciclo:       p.ciclo ?? "",
      tema:        p.tema,
      hay_docente: p.hay_docente,
    })),
    capacitacion_interna: r.capacitacion_interna,
  };
}

export function cursosElegidosPorCiclo(form: FormRelevamiento, ciclo: string): number {
  const prefijo = `${ciclo}:`;
  return Object.keys(form.cursos).filter((k) => k.startsWith(prefijo)).length;
}

// Selecciones que corresponden a cursos del catálogo vigente (las demás no se muestran ni se guardan)
function seleccionesVigentes(form: FormRelevamiento) {
  return CICLOS_RELEVAMIENTO.flatMap((ciclo) =>
    ciclo.cursos.flatMap((curso) => {
      const sel = form.cursos[claveCurso(ciclo.id, curso.id)];
      return sel ? [sel] : [];
    })
  );
}

export function totalCursosElegidos(form: FormRelevamiento): number {
  return seleccionesVigentes(form).length;
}

export function totalPersonasEstimadas(form: FormRelevamiento): number {
  return seleccionesVigentes(form).reduce((acc, c) => {
    const n = Number(c.cantidad);
    return acc + (Number.isInteger(n) && n > 0 ? n : 0);
  }, 0);
}

export function cursosPorPrioridad(form: FormRelevamiento): Record<Prioridad, number> {
  const cuenta: Record<Prioridad, number> = { alta: 0, media: 0, baja: 0 };
  for (const sel of seleccionesVigentes(form)) {
    if (sel.prioridad) cuenta[sel.prioridad] += 1;
  }
  return cuenta;
}

// Faltantes por sección (legibles). validarFormulario() los junta; el progreso del formulario
// usa cada uno por separado para marcar qué sección está completa.
export function erroresRutas(form: FormRelevamiento): string[] {
  const errores: string[] = [];

  for (const ciclo of CICLOS_RELEVAMIENTO) {
    for (const curso of ciclo.cursos) {
      const sel = form.cursos[claveCurso(ciclo.id, curso.id)];
      if (!sel) continue;
      const etiqueta = `${ciclo.nombre} › ${curso.nombre}`;
      const n = Number(sel.cantidad);
      if (sel.cantidad.trim() === "" || !Number.isInteger(n) || n < CANTIDAD_MIN || n > CANTIDAD_MAX) {
        errores.push(`${etiqueta}: indique la cantidad de personas (número entero entre ${CANTIDAD_MIN} y ${CANTIDAD_MAX})`);
      }
      if (!sel.prioridad) {
        errores.push(`${etiqueta}: indique la prioridad`);
      }
    }
  }

  return errores;
}

export function erroresPropuestas(form: FormRelevamiento): string[] {
  const errores: string[] = [];

  if (form.hayContenidos === null) {
    errores.push("Sección 2: indique si cuentan con contenidos para aportar (Sí o No)");
  } else if (form.hayContenidos) {
    if (form.propuestas.length === 0) {
      errores.push("Sección 2: agregue al menos una propuesta o elija No");
    } else if (form.propuestas.length > PROPUESTAS_MAX) {
      errores.push(`Sección 2: puede cargar hasta ${PROPUESTAS_MAX} propuestas`);
    }
    form.propuestas.forEach((p, i) => {
      const n = i + 1;
      if (p.tipo === "ruta_existente" && !p.ciclo) {
        errores.push(`Propuesta ${n}: elija la ruta`);
      }
      const tema = limpiarTexto(p.tema);
      if (!tema) {
        errores.push(`Propuesta ${n}: complete el tema o nombre tentativo`);
      } else if (tema.length > TEMA_MAX) {
        errores.push(`Propuesta ${n}: el tema no puede superar los ${TEMA_MAX} caracteres`);
      }
      if (p.hay_docente === null) {
        errores.push(`Propuesta ${n}: indique si hay personas que podrían dictarlo`);
      }
    });
  }

  return errores;
}

export function erroresInterna(form: FormRelevamiento): string[] {
  return form.capacitacion_interna ? [] : ["Sección 3: elija una opción"];
}

// Devuelve la lista de faltantes legibles (vacía = válido)
export function validarFormulario(form: FormRelevamiento): string[] {
  return [...erroresRutas(form), ...erroresPropuestas(form), ...erroresInterna(form)];
}

// Arma el payload. Asume que validarFormulario() ya devolvió [] (TypeScript no lo garantiza).
export function armarPayload(form: FormRelevamiento, anio: number): PayloadRelevamiento {
  const rutas = CICLOS_RELEVAMIENTO.flatMap((ciclo) => {
    const cursos = ciclo.cursos.flatMap((curso) => {
      const sel = form.cursos[claveCurso(ciclo.id, curso.id)];
      if (!sel || !sel.prioridad) return [];
      return [{
        id:        curso.id,
        nombre:    curso.nombre,
        cantidad:  Number(sel.cantidad),
        prioridad: sel.prioridad,
      }];
    });
    return cursos.length > 0 ? [{ ciclo: ciclo.id, cursos }] : [];
  });

  // "No" descarta las propuestas que hubiera cargadas
  const propuestas = form.hayContenidos
    ? form.propuestas.map((p) => ({
        tipo:        p.tipo,
        ciclo:       p.tipo === "ruta_existente" ? p.ciclo : null,
        tema:        normalizarTema(p.tema),
        hay_docente: p.hay_docente === true,
      }))
    : [];

  return {
    anio,
    capacitacion_interna: form.capacitacion_interna as PayloadRelevamiento["capacitacion_interna"],
    rutas,
    propuestas,
  };
}

// ============================================================
// Saneamiento server-side (route handler): nunca se confía en lo que manda el navegador.
// Los ciclos y cursos deben existir en el catálogo y el nombre del curso se toma del catálogo,
// así lo guardado queda consistente para analizar. Devuelve error genérico, sin detalle interno.
// ============================================================

const PRIORIDADES_VALIDAS: readonly string[] = ["alta", "media", "baja"];
const INTERNAS_VALIDAS: readonly string[] = ["conversar", "gestiona_internamente", "interesa_desarrollar", "no"];

type ResultadoSaneo = { payload: PayloadRelevamiento; error?: undefined } | { payload?: undefined; error: string };

const INVALIDO: ResultadoSaneo = { error: "Los datos enviados no son válidos" };

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function sanearPayload(body: unknown): ResultadoSaneo {
  if (!esObjeto(body)) return INVALIDO;

  const { anio, capacitacion_interna, rutas: rutasIn, propuestas: propuestasIn } = body;

  if (typeof anio !== "number" || !Number.isInteger(anio)) return INVALIDO;
  if (typeof capacitacion_interna !== "string" || !INTERNAS_VALIDAS.includes(capacitacion_interna)) return INVALIDO;
  if (!Array.isArray(rutasIn) || !Array.isArray(propuestasIn)) return INVALIDO;
  if (propuestasIn.length > PROPUESTAS_MAX) return INVALIDO;

  const rutas: PayloadRelevamiento["rutas"] = [];
  const ciclosVistos = new Set<string>();

  for (const r of rutasIn) {
    if (!esObjeto(r) || typeof r.ciclo !== "string" || !Array.isArray(r.cursos)) return INVALIDO;

    const ciclo = CICLOS_RELEVAMIENTO.find((c) => c.id === r.ciclo);
    if (!ciclo || ciclosVistos.has(ciclo.id)) return INVALIDO;
    ciclosVistos.add(ciclo.id);

    const cursos: PayloadRelevamiento["rutas"][number]["cursos"] = [];
    const cursosVistos = new Set<number>();

    for (const c of r.cursos) {
      if (!esObjeto(c)) return INVALIDO;
      const curso = ciclo.cursos.find((x) => x.id === c.id);
      if (!curso || cursosVistos.has(curso.id)) return INVALIDO;
      cursosVistos.add(curso.id);

      if (typeof c.cantidad !== "number" || !Number.isInteger(c.cantidad) || c.cantidad < CANTIDAD_MIN || c.cantidad > CANTIDAD_MAX) {
        return INVALIDO;
      }
      if (typeof c.prioridad !== "string" || !PRIORIDADES_VALIDAS.includes(c.prioridad)) return INVALIDO;

      cursos.push({
        id:        curso.id,
        nombre:    curso.nombre, // del catálogo, no del cliente
        cantidad:  c.cantidad,
        prioridad: c.prioridad as Prioridad,
      });
    }

    if (cursos.length > 0) rutas.push({ ciclo: ciclo.id, cursos });
  }

  const propuestas: PayloadRelevamiento["propuestas"] = [];

  for (const p of propuestasIn) {
    if (!esObjeto(p)) return INVALIDO;
    if (p.tipo !== "ruta_existente" && p.tipo !== "nueva_ruta") return INVALIDO;
    if (typeof p.tema !== "string" || typeof p.hay_docente !== "boolean") return INVALIDO;

    let ciclo: string | null = null;
    if (p.tipo === "ruta_existente") {
      const encontrado = CICLOS_RELEVAMIENTO.find((c) => c.id === p.ciclo);
      if (!encontrado) return INVALIDO;
      ciclo = encontrado.id;
    }

    const tema = normalizarTema(p.tema);
    if (!tema || tema.length > TEMA_MAX) return INVALIDO;

    propuestas.push({ tipo: p.tipo, ciclo, tema, hay_docente: p.hay_docente });
  }

  return {
    payload: {
      anio,
      capacitacion_interna: capacitacion_interna as PayloadRelevamiento["capacitacion_interna"],
      rutas,
      propuestas,
    },
  };
}
