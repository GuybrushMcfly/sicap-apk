// ============================================================
// Catálogo de rutas de aprendizaje para el relevamiento de necesidades
// Generado desde el repo rutas_aprendizaje (src/lib/data/ciclo-*/cursos.ts).
// Solo cursos activos; Python con sus 4 primeros cursos (decisión explícita).
// Si cambia el catálogo de rutas, regenerar este archivo. Las respuestas ya
// guardadas no se rompen porque conservan el nombre del curso.
// ============================================================

export interface CursoRelevamiento {
  id:     number;   // id relativo al ciclo, igual que en rutas
  nombre: string;
}

export interface CicloRelevamiento {
  id:     string;   // id del ciclo en rutas ('r', 'html-css', ...)
  nombre: string;
  ruta:   string;   // path del ciclo en la web de rutas (se concatena con URL_BASE_RUTAS)
  icono:  string;   // el de la home de rutas: nombre de ícono Lucide, o "R" (se muestra la letra)
  cursos: CursoRelevamiento[];
}

// Web pública de las rutas de aprendizaje; cada ciclo cuelga de acá con su campo `ruta`.
export const URL_BASE_RUTAS = "https://rutas.sicap.help";

const CICLOS: CicloRelevamiento[] = [
  {
    id: "r",
    nombre: "Ciclo R",
    ruta: "/ciclo-r",
    icono: "R",
    cursos: [
      { id: 1, nombre: "Introducción al lenguaje R" },
      { id: 2, nombre: "Generación y transformación de datos con R" },
      { id: 3, nombre: "Análisis de datos con tablas en R" },
      { id: 4, nombre: "Análisis de datos con gráficos en R" },
      { id: 5, nombre: "Gráficos interactivos con ECharts" },
      { id: 6, nombre: "Control de flujo y funciones" },
      { id: 7, nombre: "Generación de informes con RMarkdown" },
      { id: 8, nombre: "Limpieza de datos con R" },
      { id: 9, nombre: "Machine Learning con R" },
      { id: 10, nombre: "Aplicando herramientas de R en procesos de trabajo colaborativo" },
      { id: 14, nombre: "Desarrollo de tableros interactivos con R y Shiny" },
    ],
  },
  {
    id: "html-css",
    nombre: "Ciclo HTML y CSS",
    ruta: "/ciclo-html",
    icono: "Code",
    cursos: [
      { id: 1, nombre: "Introducción y desarrollo con HTML5 y CSS" },
      { id: 2, nombre: "Desarrollo web con HTML5 y CSS3 — Intermedio" },
      { id: 3, nombre: "Desarrollo web con HTML5 y CSS3 — Avanzado 1" },
      { id: 4, nombre: "Desarrollo web con HTML5 y CSS3 — Avanzado 2" },
    ],
  },
  {
    id: "sql",
    nombre: "Ciclo SQL",
    ruta: "/ciclo-sql",
    icono: "Database",
    cursos: [
      { id: 1, nombre: "Introducción a Bases de Datos" },
      { id: 2, nombre: "Selecciones Avanzadas en SQL Oracle" },
    ],
  },
  {
    id: "seguridad-higiene",
    nombre: "Ciclo Seguridad e Higiene",
    ruta: "/ciclo-seguridad-higiene",
    icono: "ShieldCheck",
    cursos: [
      { id: 1, nombre: "Hábitos Saludables, Prevención de Accidentes y RCP en Entornos Administrativos" },
      { id: 2, nombre: "Plan de Evacuación y Contingencias. Conceptos Básicos de Prevención contra Incendios" },
      { id: 3, nombre: "Prevención en Manejo Manual de Cargas" },
      { id: 4, nombre: "Uso de EPP y Prevención de Accidentes por Uso de Herramientas Manuales y Eléctricas" },
      { id: 5, nombre: "Conceptos Básicos y Técnicas de Seguridad" },
      { id: 6, nombre: "Prevención, Derechos y Obligaciones en Accidentes de Trabajo" },
    ],
  },
  {
    id: "encuestadores",
    nombre: "Ciclo Encuestadores",
    ruta: "/ciclo-encuestadores",
    icono: "Users",
    cursos: [
      { id: 1, nombre: "Introducción a Diferentes Relevamientos Estadísticos del INDEC" },
      { id: 2, nombre: "Excel Básico" },
      { id: 3, nombre: "Accidentes In Itinere" },
      { id: 4, nombre: "Comunicación Efectiva para la Organización del Trabajo en Campo" },
      { id: 5, nombre: "Nociones Básicas de Muestreo" },
      { id: 6, nombre: "Uso de la Intranet para la Autogestión Personal" },
      { id: 7, nombre: "Word: Herramientas y Funciones Básicas" },
      { id: 8, nombre: "Introducción a las Encuestas Digitales" },
    ],
  },
  {
    id: "ciencia-datos",
    nombre: "Programa en Ciencia de Datos",
    ruta: "/ciclo-ciencia-datos",
    icono: "BrainCircuit",
    cursos: [
      { id: 1, nombre: "Análisis de Datos I" },
      { id: 2, nombre: "Análisis de Datos II" },
      { id: 3, nombre: "Introducción al Aprendizaje Automático" },
      { id: 4, nombre: "Pensamiento Estadístico en la Ciencia de Datos" },
      { id: 5, nombre: "Presentación y Visualización de Datos" },
    ],
  },
  {
    id: "demografia",
    nombre: "Ciclo Demografía",
    ruta: "/ciclo-demografia",
    icono: "Triangle",
    cursos: [
      { id: 1, nombre: "Conceptos Básicos de Demografía" },
      { id: 2, nombre: "Estimaciones y Proyecciones de Población" },
    ],
  },
  {
    id: "python",
    nombre: "Ciclo Python",
    ruta: "/ciclo-python",
    icono: "Terminal",
    cursos: [
      { id: 1, nombre: "Introducción a la Programación para el Análisis de Datos" },
      { id: 2, nombre: "Análisis de Datos I" },
      { id: 3, nombre: "Análisis de Datos II" },
      { id: 4, nombre: "Visualización de Datos" },
    ],
  },
  {
    id: "ia",
    nombre: "Ciclo IA",
    ruta: "/ciclo-ia",
    icono: "Bot",
    cursos: [
      { id: 1, nombre: "IA y Trabajo en la APN. Práctica y Reflexión" },
    ],
  },
];

// Rutas en orden alfabético por nombre (decisión explícita). Los cursos de cada ruta conservan el
// orden de rutas, que sigue la secuencia pedagógica por nivel.
export const CICLOS_RELEVAMIENTO: CicloRelevamiento[] = [...CICLOS].sort((a, b) =>
  a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" })
);

export function getCiclo(id: string): CicloRelevamiento | undefined {
  return CICLOS_RELEVAMIENTO.find((c) => c.id === id);
}
