import type { ComponentProps } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";

export type Icono = ComponentProps<typeof MaterialCommunityIcons>["name"];

export interface Accion {
  id: string;
  // Modulo y accion tal como estan en la base: de eso depende que se muestre
  modulo: string;
  accion: string;
  titulo: string;
  descripcion: string;
  icono: Icono;
  // Nombre de la alerta de alertas_gestion() que da el contador
  alerta?: string;
}

export interface Modulo {
  id: string;
  titulo: string;
  descripcion: string;
  icono: Icono;
  // Se muestra como carpeta aunque tenga una sola accion
  siempre?: boolean;
  // Para la ruta de la carpeta cuando el id no sirve (lleva "/")
  slug?: string;
}

// Mismos titulos y orden que la version movil web (lib/accesosMovil.ts de sicap-next)
export const MODULOS: Modulo[] = [
  {
    id: "Inscripciones",
    titulo: "Inscripciones",
    descripcion: "Nuevas inscripciones y búsqueda",
    icono: "file-account-outline",
  },
  {
    id: "Comisiones",
    titulo: "Comisiones",
    descripcion: "Editar y cerrar comisiones",
    icono: "calendar-month-outline",
  },
  {
    id: "Tramos",
    titulo: "Tramos",
    descripcion: "Postulaciones a tramo",
    icono: "chart-bar",
    siempre: true,
  },
  {
    id: "Personal",
    titulo: "Personal",
    descripcion: "Datos de agentes",
    icono: "account-multiple-outline",
    siempre: true,
  },
  {
    id: "Liquidacion HC",
    titulo: "Liquidación HC",
    descripcion: "Liquidaciones de horas cátedra",
    icono: "wallet-outline",
    siempre: true,
  },
  {
    id: "Estadísticas/Informes",
    slug: "estadisticas",
    titulo: "Estadísticas/Informes",
    descripcion: "Métricas de capacitación",
    icono: "chart-bar",
    siempre: true,
  },
  {
    id: "Zona Gestión",
    titulo: "Zona Gestión",
    descripcion: "Alertas y uso del sistema",
    icono: "briefcase-outline",
    siempre: true,
  },
  {
    id: "Configuración",
    titulo: "Configuración",
    descripcion: "Claves y roles de usuarios",
    icono: "cog-outline",
  },
];

// El orden de esta lista es el orden del menu

export const ACCIONES: Accion[] = [
  {
    id: "inscripciones-nuevas",
    modulo: "Inscripciones",
    accion: "Ver nuevas",
    titulo: "Inscripciones nuevas",
    descripcion: "Inscripciones pendientes de control",
    icono: "account-plus-outline",
    alerta: "Inscripciones nuevas",
  },
  {
    id: "ver-inscripciones",
    modulo: "Inscripciones",
    accion: "Ver inscripciones",
    titulo: "Ver inscripciones",
    descripcion: "Buscar por actividad, comisión, fecha o agente",
    icono: "magnify",
  },
  {
    id: "editar-comisiones",
    modulo: "Comisiones",
    accion: "Editar comisiones",
    titulo: "Editar comisiones",
    descripcion: "Buscar una comisión y cambiar sus datos",
    icono: "pencil-outline",
  },
  {
    id: "cerrar-comisiones",
    modulo: "Comisiones",
    accion: "Cerrar comisiones",
    titulo: "Cerrar comisiones",
    descripcion: "Comisiones pendientes de cierre",
    icono: "lock-outline",
    alerta: "Comisiones para cerrar",
  },
  {
    id: "ver-postulaciones",
    modulo: "Tramos",
    accion: "Ver postulaciones",
    titulo: "Ver postulaciones",
    descripcion: "Postulaciones a tramo: resumen o tarjetas",
    icono: "clipboard-list-outline",
  },
  {
    id: "ver-creditos",
    modulo: "Créditos/Evaluaciones",
    accion: "Ver créditos",
    titulo: "Ver créditos",
    descripcion: "Situación de carrera y estado de créditos de un agente",
    icono: "hand-coin-outline",
  },
  {
    id: "ver-datos-agentes",
    modulo: "Personal",
    accion: "Ver datos agentes",
    titulo: "Ver datos agentes",
    descripcion: "Datos y actividad de un agente",
    icono: "account-multiple-outline",
  },
  {
    id: "ver-liquidaciones",
    modulo: "Liquidacion HC",
    accion: "Ver liquidaciones",
    titulo: "Ver liquidaciones",
    descripcion: "Montos de horas cátedra e informe PDF",
    icono: "wallet-outline",
  },
  {
    id: "historial",
    modulo: "Capacitaciones",
    accion: "Ver historial",
    titulo: "Mi historial de capacitación",
    descripcion: "Actividades de capacitación realizadas",
    icono: "history",
  },
  {
    id: "relevamiento",
    modulo: "Relevamiento Capacitación",
    accion: "Completar relevamiento",
    titulo: "Relevamiento de capacitación",
    descripcion: "Completar el relevamiento de necesidades de su área",
    icono: "clipboard-text-outline",
  },
  {
    id: "metricas-cursos",
    modulo: "Estadísticas/Informes",
    accion: "Ver métricas cursos",
    titulo: "Ver métricas cursos",
    descripcion: "Resumen de capacitaciones por año y organismo",
    icono: "chart-bar",
  },
  {
    id: "uso-apps",
    modulo: "Zona Gestión",
    accion: "Ver uso apps",
    titulo: "Uso de apps",
    descripcion: "Últimos ingresos y a qué app entraron",
    icono: "pulse",
  },
  {
    id: "blanquear-password",
    modulo: "Configuración",
    accion: "Blanquear password",
    titulo: "Blanquear password",
    descripcion: "Generar una clave temporal para un agente",
    icono: "key-variant",
  },
  {
    id: "asignar-roles",
    modulo: "Configuración",
    accion: "Gestionar permisos",
    titulo: "Asignar roles",
    descripcion: "Ver y cambiar los roles de un usuario",
    icono: "account-group-outline",
  },
];

export const rutaModulo = (m: Modulo) => m.slug ?? m.id;

export type Entrada =
  | { tipo: "modulo"; modulo: Modulo; acciones: Accion[] }
  | { tipo: "accion"; accion: Accion };

// Un modulo con dos o mas acciones (o marcado "siempre") va como carpeta; con una
// sola, la accion queda suelta en el inicio
export function entradasInicio(acciones: Accion[]): Entrada[] {
  const entradas: Entrada[] = [];
  const vistos = new Set<string>();

  for (const accion of acciones) {
    const modulo = MODULOS.find((m) => m.id === accion.modulo);
    const delModulo = acciones.filter((a) => a.modulo === accion.modulo);

    if (modulo && (delModulo.length >= 2 || modulo.siempre)) {
      if (vistos.has(modulo.id)) continue;
      vistos.add(modulo.id);
      entradas.push({ tipo: "modulo", modulo, acciones: delModulo });
    } else {
      entradas.push({ tipo: "accion", accion });
    }
  }

  return entradas;
}

export interface Permiso {
  modulo: string;
  accion: string;
}

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function accionesPermitidas(permisos: Permiso[]): Accion[] {
  const permitidas = new Set(permisos.map((p) => `${normalizar(p.modulo)}::${normalizar(p.accion)}`));
  return ACCIONES.filter((a) => permitidas.has(`${normalizar(a.modulo)}::${normalizar(a.accion)}`));
}
