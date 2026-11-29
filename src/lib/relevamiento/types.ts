// ============================================================
// Tipos compartidos del relevamiento de necesidades de capacitación
// ============================================================

export type Prioridad = "alta" | "media" | "baja";
export type TipoPropuesta = "ruta_existente" | "nueva_ruta";
export type CapacitacionInterna =
  | "conversar"
  | "gestiona_internamente"
  | "interesa_desarrollar"
  | "no";

export const PRIORIDADES: { value: Prioridad; label: string }[] = [
  { value: "alta",  label: "Alta" },
  { value: "media", label: "Media" },
  { value: "baja",  label: "Baja" },
];

export const OPCIONES_CAPACITACION_INTERNA: { value: CapacitacionInterna; label: string; resumen: string }[] = [
  { value: "conversar",             label: "Sí, y nos gustaría conversar sobre cómo podemos acompañarlas.", resumen: "Realiza y desea conversar" },
  { value: "gestiona_internamente", label: "Sí, pero por ahora las gestionamos internamente.", resumen: "Realiza y las gestiona internamente" },
  { value: "interesa_desarrollar",  label: "No, pero nos interesaría desarrollar alguna.", resumen: "No realiza, pero le interesa" },
  { value: "no",                    label: "No.", resumen: "No realiza" },
];

// --- Respuesta guardada (lo que devuelve el GET) ---

export interface RutaGuardada {
  ciclo:          string;
  cursos_ids:     number[];
  cursos_nombres: string[];
  cantidades:     number[];
  prioridades:    Prioridad[];
}

export interface PropuestaGuardada {
  tipo:        TipoPropuesta;
  ciclo:       string | null;
  tema:        string;
  hay_docente: boolean;
}

export interface RespuestaGuardada {
  capacitacion_interna: CapacitacionInterna;
  modificado_en:        string | null;
  rutas:                RutaGuardada[];
  propuestas:           PropuestaGuardada[];
}

export interface EstadoRelevamiento {
  anio:      number | null;   // null = todavía no hay una edición configurada
  abierto:   boolean;
  respuesta: RespuestaGuardada | null;
}

// --- Payload de guardado (lo que recibe la RPC) ---

export interface PayloadCursoElegido {
  id:        number;
  nombre:    string;
  cantidad:  number;
  prioridad: Prioridad;
}

export interface PayloadRuta {
  ciclo:  string;
  cursos: PayloadCursoElegido[];
}

export interface PayloadPropuesta {
  tipo:        TipoPropuesta;
  ciclo:       string | null;
  tema:        string;
  hay_docente: boolean;
}

export interface PayloadRelevamiento {
  anio:                 number;
  capacitacion_interna: CapacitacionInterna;
  rutas:                PayloadRuta[];
  propuestas:           PayloadPropuesta[];
}

// --- Estado del formulario (todo editable como texto) ---

export interface SeleccionCursoForm {
  cantidad:  string;
  prioridad: Prioridad | "";
}

export interface PropuestaForm {
  tipo:        TipoPropuesta;
  ciclo:       string;
  tema:        string;
  hay_docente: boolean | null;
}

export interface FormRelevamiento {
  // clave "<ciclo>:<cursoId>" -> selección; si no existe la clave, el curso no está elegido
  cursos:               Record<string, SeleccionCursoForm>;
  hayContenidos:        boolean | null;
  propuestas:           PropuestaForm[];
  capacitacion_interna: CapacitacionInterna | "";
}
