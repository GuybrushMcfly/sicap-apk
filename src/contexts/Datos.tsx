import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { useSesion } from "@/contexts/Sesion";
import { api, leerJson } from "@/lib/api";
import { accionesPermitidas } from "@/lib/menu";
import type { Accion, Permiso } from "@/lib/menu";

interface RespuestaMenu {
  nombre: string;
  apellidoNombre: string;
  sexo: string;
  dependencia: string;
  accesos: Permiso[];
}

interface Usuario {
  nombre: string;
  apellidoNombre: string;
  dependencia: string;
}

interface ValorDatos {
  usuario: Usuario | null;
  acciones: Accion[];
  // Totales de alertas por nombre, para los contadores
  totales: Record<string, number>;
  cargando: boolean;
  error: boolean;
  recargar: () => Promise<void>;
}

const Contexto = createContext<ValorDatos | null>(null);

export function DatosProvider({ children }: { children: ReactNode }) {
  const { expirar } = useSesion();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [acciones, setAcciones] = useState<Accion[]>([]);
  const [totales, setTotales] = useState<Record<string, number>>({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(false);
    try {
      const res = await api("/api/app/menu", undefined, "GET");
      if (res.status === 401) {
        expirar();
        return;
      }
      if (!res.ok) throw new Error();
      const datos = await leerJson<RespuestaMenu>(res);
      setUsuario({
        nombre: datos.nombre ?? "",
        apellidoNombre: datos.apellidoNombre ?? "",
        dependencia: datos.dependencia ?? "",
      });
      setAcciones(accionesPermitidas(datos.accesos ?? []));
    } catch {
      setError(true);
      return;
    } finally {
      setCargando(false);
    }

    // Contadores: si fallan o no hay permiso, el menu queda sin numeros
    try {
      const res = await api("/api/alertas_push", undefined, "GET");
      if (!res.ok) return;
      const alertas: unknown = await res.json();
      if (!Array.isArray(alertas)) return;
      setTotales(
        Object.fromEntries(
          (alertas as { alerta: string; total: number }[]).map((a) => [a.alerta, Number(a.total)])
        )
      );
    } catch {
      // sin contadores
    }
  }, [expirar]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return (
    <Contexto.Provider value={{ usuario, acciones, totales, cargando, error, recargar }}>
      {children}
    </Contexto.Provider>
  );
}

export function useDatos() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useDatos se usa dentro de DatosProvider");
  return valor;
}
