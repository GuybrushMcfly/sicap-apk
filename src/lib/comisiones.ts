import { hoyArgentina } from "@/lib/fechas";
import { limpiarTexto } from "@/lib/texto";

// Tipos y reglas de edicion tomados de sicap-next (lib/comisiones/edicion.ts).
// La base vuelve a validar todo al guardar.

export interface Comision {
  id: string;
  nombre_actividad: string;
  organismo: string | null;
  id_comision_difusion: string | null;
  id_comision_sai: string | null;
  fecha_desde: string | null;
  fecha_hasta: string | null;
  fecha_difusion: string | null;
  fecha_cierre: string | null;
  estado_inscripcion: string | null;
  modalidad_cursada: string | null;
  link_externo: string | null;
  area_tematica: string | null;
  docentes: string | null;
  dias_cursadas: string | null;
  oferta_destacada: boolean | null;
  cantidad_inscriptos: number | null;
  cantidad_vacantes: number | null;
}

export interface FormComision {
  id_difusion: string;
  id_sai: string;
  fecha_desde: string;
  fecha_hasta: string;
  fecha_cierre: string;
  fecha_difusion: string;
  modalidad: string;
  area_tematica: string;
  dias_cursadas: string;
  docentes: string;
  link_externo: string;
  estado_inscripcion: string;
  oferta_destacada: boolean;
}

const soloFecha = (valor: string | null) => valor?.split("T")[0] ?? "";

export function armarForm(c: Comision): FormComision {
  return {
    id_difusion: c.id_comision_difusion ?? "",
    id_sai: c.id_comision_sai ?? "",
    fecha_desde: soloFecha(c.fecha_desde),
    fecha_hasta: soloFecha(c.fecha_hasta),
    fecha_cierre: soloFecha(c.fecha_cierre),
    fecha_difusion: soloFecha(c.fecha_difusion),
    modalidad: c.modalidad_cursada ?? "",
    area_tematica: c.area_tematica ?? "",
    dias_cursadas: c.dias_cursadas ?? "",
    docentes: c.docentes ?? "",
    link_externo: c.link_externo ?? "//",
    estado_inscripcion: c.estado_inscripcion ?? "Pendiente",
    oferta_destacada: c.oferta_destacada === true,
  };
}

// Solo las reglas de los campos que se editan en el celular: los codigos, el
// area, los dias y el link se reenvian tal como estan.
export function validarForm(f: FormComision): string[] {
  const errores: string[] = [];

  if (!f.fecha_desde) errores.push("Fecha desde es obligatoria");
  if (!f.fecha_hasta) errores.push("Fecha hasta es obligatoria");
  if (!f.fecha_cierre) errores.push("Fecha de cierre es obligatoria");
  if (!f.fecha_difusion) errores.push("Fecha de difusión es obligatoria");
  if (!f.modalidad) errores.push("Modalidad es obligatoria");
  if (!f.docentes.trim()) errores.push("Docentes es obligatorio");

  if (f.fecha_desde && f.fecha_hasta && f.fecha_desde > f.fecha_hasta) {
    errores.push("La fecha de inicio no puede ser posterior a la de finalizacion");
  }
  if (f.fecha_difusion && f.fecha_desde && f.fecha_difusion >= f.fecha_desde) {
    errores.push("La fecha de difusión debe ser anterior al inicio de la actividad");
  }
  if (f.fecha_cierre && f.fecha_desde && f.fecha_cierre > f.fecha_desde) {
    errores.push("La fecha de cierre debe ser igual o anterior al inicio de la actividad");
  }
  if (f.fecha_cierre && f.fecha_difusion && f.fecha_cierre < f.fecha_difusion) {
    errores.push("La fecha de cierre no puede ser anterior a la fecha de difusión");
  }
  if (
    ["Abierta", "Pendiente"].includes(f.estado_inscripcion) &&
    f.fecha_hasta &&
    f.fecha_hasta < hoyArgentina()
  ) {
    errores.push("No se puede marcar como Abierta o Pendiente una comisión que ya finalizó");
  }

  return errores;
}

export function armarPayload(id: string, f: FormComision) {
  const idDifusion = limpiarTexto(f.id_difusion).toUpperCase();

  return {
    id,
    id_comision_difusion: idDifusion,
    id_comision_sai: f.id_sai.trim() ? limpiarTexto(f.id_sai).toUpperCase() : idDifusion,
    fecha_desde: f.fecha_desde,
    fecha_hasta: f.fecha_hasta,
    fecha_cierre: f.fecha_cierre,
    fecha_difusion: f.fecha_difusion,
    modalidad_cursada: f.modalidad,
    area_tematica: f.area_tematica || null,
    dias_cursadas: limpiarTexto(f.dias_cursadas).toLowerCase(),
    docentes: limpiarTexto(f.docentes).toUpperCase(),
    link_externo: limpiarTexto(f.link_externo) || "//",
    estado_inscripcion: f.estado_inscripcion || "Pendiente",
    oferta_destacada: f.oferta_destacada,
  };
}
