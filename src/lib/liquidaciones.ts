// Ver liquidaciones (Liquidación HC). Copia de sicap-next: el filtro por
// estado de lib/liquidacion-hc/ver-liquidaciones-filas.ts y calcularKpis()
// de ver-liquidaciones/components/MetricasVerLiquidaciones.tsx. Si cambian
// alla, cambiarlos aca.

export type EstadoExpediente = "Tramitando" | "Aprobado";

// Fila de GET /api/liquidacion-hc/ver-liquidaciones: una por persona y
// expediente (solo expedientes Tramitando o Aprobado)
export interface FilaLiquidacion {
  docente: string;
  cuil: string | null;
  numero_expediente: string | null;
  estado_expediente: EstadoExpediente;
  horas: number;
  monto: number;
}

// La RPC ya devuelve solo Tramitando y Aprobado; el estado se filtra aca
export function prepararFilas(raw: FilaLiquidacion[], estado: string): FilaLiquidacion[] {
  return raw
    .filter((f) => !estado || f.estado_expediente === estado)
    .map((f) => ({ ...f, horas: Number(f.horas) || 0, monto: Number(f.monto) || 0 }));
}

export function calcularKpis(filas: FilaLiquidacion[]) {
  const docentes = new Set(filas.map((f) => f.cuil ?? f.docente)).size;
  const expedientes = new Set(filas.map((f) => f.numero_expediente ?? "")).size;
  const total = filas.reduce((acc, f) => acc + f.monto, 0);
  const aprobado = filas
    .filter((f) => f.estado_expediente === "Aprobado")
    .reduce((acc, f) => acc + f.monto, 0);
  return { docentes, expedientes, total, aprobado, enTramite: total - aprobado };
}

export function pesos(n: number): string {
  return n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 });
}
