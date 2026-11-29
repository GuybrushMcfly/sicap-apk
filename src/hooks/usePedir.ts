import { useCallback } from "react";

import { useSesion } from "@/contexts/Sesion";
import { api } from "@/lib/api";

// Llamada a la API que devuelve los datos o lanza un error con el mensaje a
// mostrar. Con la sesion vencida vuelve al login.
export function usePedir() {
  const { expirar } = useSesion();

  return useCallback(
    async <T>(ruta: string, mensajeError: string, cuerpo?: unknown): Promise<T> => {
      let res: Response;
      try {
        res = await api(ruta, cuerpo, cuerpo === undefined ? "GET" : "POST");
      } catch {
        throw new Error("Error de conexión");
      }

      if (res.status === 401) {
        expirar();
        throw new Error(mensajeError);
      }

      const datos: unknown = await res.json().catch(() => null);
      if (!res.ok || datos === null) {
        const delServidor = (datos as { error?: unknown } | null)?.error;
        throw new Error(typeof delServidor === "string" ? delServidor : mensajeError);
      }
      return datos as T;
    },
    [expirar]
  );
}

export function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : "Error de conexión";
}
