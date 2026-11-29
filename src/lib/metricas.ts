// Calculos de "Ver metricas cursos". Copia de la web (sicap-next,
// estadisticas/metricas-capacitaciones): si alla cambian, cambiarlos aca.

export const ANIOS_METRICAS = ["2026", "2025", "2024", "2023", "2022", "2021"];
export const ORGANISMOS = ["INAP", "INDEC", "EXTERNO"];

// En el celular se comparan 2 años como mucho
export const MAX_ANIOS = 2;

export interface FilaResumen {
  anio: number | null;
  organismo: string | null;
  actividades_ofrecidas: number;
  comisiones_ofrecidas: number;
  inscripciones: number;
  vacantes: number;
  capacitados_totales: number;
  capacitados_unicos: number;
}

export interface ComisionIndec {
  id: string;
  actividad_id: string;
  anio: number | null;
  nombre_actividad: string | null;
  id_comision_difusion: string | null;
  // Solo inscripciones en estado Controlada
  cantidad_inscriptos: number;
  cantidad_aprobados: number;
}

// "?anio=2026&anio=2025&..." salteando los valores vacios
export function consultaAnios(anios: string[], extra: Record<string, string> = {}): string {
  const partes = [
    ...anios.map((a) => `anio=${encodeURIComponent(a)}`),
    ...Object.entries(extra)
      .filter(([, valor]) => valor !== "")
      .map(([clave, valor]) => `${clave}=${encodeURIComponent(valor)}`),
  ];
  return partes.length > 0 ? `?${partes.join("&")}` : "";
}

export type Sentido = "sube" | "baja" | "igual";

export const sentido = (actual: number, anterior: number): Sentido =>
  actual > anterior ? "sube" : actual < anterior ? "baja" : "igual";

// Ej.: "+15%". Sin valor anterior no hay porcentaje posible
export function porcentajeVariacion(actual: number, anterior: number): string | null {
  if (anterior === 0) return null;
  const porcentaje = Math.round(((actual - anterior) / anterior) * 1000) / 10;
  return `${porcentaje > 0 ? "+" : ""}${String(porcentaje).replace(".", ",")}%`;
}

// La variacion va en el año mas nuevo, contra el anterior elegido
export function filaAnterior(fila: FilaResumen, filas: FilaResumen[], aniosComparados: string[]) {
  const [anterior, nuevo] = aniosComparados.map(Number).sort((a, b) => a - b).slice(-2);
  if (fila.anio !== nuevo) return undefined;
  return filas.find((f) => f.anio === anterior && f.organismo === fila.organismo);
}

// Version compacta: sin los porcentajes de vacantes ni de capacitados sobre vacantes
export const METRICAS = [
  { campo: "actividades_ofrecidas", titulo: "Actividades", compara: true },
  { campo: "comisiones_ofrecidas", titulo: "Comisiones", compara: true },
  { campo: "inscripciones", titulo: "Inscripciones", compara: true },
  { campo: "vacantes", titulo: "Vacantes", compara: true },
  { campo: "capacitados_totales", titulo: "Capacitados", compara: true },
  { campo: "capacitados_unicos", titulo: "Únicos", compara: false },
] as const;

// Las filas ya vienen ordenadas por organismo y año
export function porOrganismo(filas: FilaResumen[]): [string, FilaResumen[]][] {
  const grupos = new Map<string, FilaResumen[]>();
  for (const f of filas) {
    const clave = f.organismo ?? "Sin organismo";
    grupos.set(clave, [...(grupos.get(clave) ?? []), f]);
  }
  return Array.from(grupos.entries());
}

export function textoResumen(filas: FilaResumen[], aniosComparados: string[]): string {
  const bloques = porOrganismo(filas).map(([organismo, anios]) => {
    const lineas = METRICAS.map((m) => {
      const valores = anios.map((r) => {
        const previa = m.compara ? filaAnterior(r, filas, aniosComparados) : undefined;
        const variacion = previa ? porcentajeVariacion(r[m.campo], previa[m.campo]) : null;
        return variacion ? `${r[m.campo]} (${variacion})` : String(r[m.campo]);
      });
      return `${m.titulo}: ${valores.join(" / ")}`;
    });
    return [`${organismo} (${anios.map((r) => r.anio ?? "-").join(" / ")})`, ...lineas].join("\n");
  });
  return ["Estadísticas de Capacitaciones", ...bloques].join("\n\n");
}

export function totalesComisiones(filas: ComisionIndec[], aniosBuscados: string[]) {
  const sumar = (campo: "cantidad_inscriptos" | "cantidad_aprobados", anio?: number) =>
    filas.reduce((suma, f) => (anio === undefined || f.anio === anio ? suma + f[campo] : suma), 0);

  // Con 2 años elegidos se compara el mas nuevo contra el otro
  const [anterior, nuevo] = aniosBuscados.map(Number).sort((a, b) => a - b);
  const variaciones =
    aniosBuscados.length === 2
      ? (
          [
            ["Inscriptos", "cantidad_inscriptos"],
            ["Capacitados", "cantidad_aprobados"],
          ] as const
        ).map(([nombre, campo]) => ({
          nombre,
          periodo: `${nuevo} vs ${anterior}`,
          anterior: sumar(campo, anterior),
          actual: sumar(campo, nuevo),
        }))
      : [];

  // Totales de toda la busqueda, no solo de lo visible
  return {
    // Una actividad con varias comisiones (o en los 2 años) se cuenta una vez
    actividades: new Set(filas.map((f) => f.actividad_id)).size,
    comisiones: filas.length,
    inscriptos: sumar("cantidad_inscriptos"),
    capacitados: sumar("cantidad_aprobados"),
    variaciones,
  };
}
