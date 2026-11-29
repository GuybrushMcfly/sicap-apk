import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AppState, StyleSheet, View } from "react-native";

import { api } from "@/lib/api";

// Mismos tiempos que la web
const INACTIVIDAD_MS = 20 * 60 * 1000;
const KEEPALIVE_MS = 2 * 60 * 1000;
const REVISION_MS = 30 * 1000;

interface ValorSesion {
  activa: boolean;
  expirada: boolean;
  iniciar: () => void;
  cerrar: () => void;
  expirar: () => void;
}

const Contexto = createContext<ValorSesion | null>(null);

// La app siempre arranca pidiendo usuario y clave (como la de un banco):
// la sesion no se restaura al volver a abrirla.
export function SesionProvider({ children }: { children: ReactNode }) {
  const [activa, setActiva] = useState(false);
  const [expirada, setExpirada] = useState(false);
  const ultimaActividad = useRef(0);
  const ultimoKeepalive = useRef(0);

  const terminar = useCallback((porExpiracion: boolean) => {
    setActiva(false);
    setExpirada(porExpiracion);
    // Si no hay red, la sesion del servidor vence sola por inactividad
    api("/api/logout").catch(() => {});
  }, []);

  const iniciar = useCallback(() => {
    ultimaActividad.current = Date.now();
    ultimoKeepalive.current = Date.now();
    setExpirada(false);
    setActiva(true);
  }, []);

  const cerrar = useCallback(() => terminar(false), [terminar]);
  const expirar = useCallback(() => terminar(true), [terminar]);

  useEffect(() => {
    if (!activa) return;

    const revisar = async () => {
      const ahora = Date.now();
      if (ahora - ultimaActividad.current >= INACTIVIDAD_MS) {
        terminar(true);
        return;
      }
      if (ahora - ultimoKeepalive.current >= KEEPALIVE_MS) {
        ultimoKeepalive.current = ahora;
        try {
          const res = await api("/api/keepalive");
          if (res.status === 401) terminar(true);
        } catch {
          // Sin red: se reintenta en la proxima revision
        }
      }
    };

    const reloj = setInterval(revisar, REVISION_MS);
    // Los relojes se pausan en segundo plano: se revisa al volver a la app
    const suscripcion = AppState.addEventListener("change", (estado) => {
      if (estado === "active") revisar();
    });

    return () => {
      clearInterval(reloj);
      suscripcion.remove();
    };
  }, [activa, terminar]);

  return (
    <Contexto.Provider value={{ activa, expirada, iniciar, cerrar, expirar }}>
      <View
        style={styles.raiz}
        // Registra cada toque sin quitarselo a los controles
        onStartShouldSetResponderCapture={() => {
          ultimaActividad.current = Date.now();
          return false;
        }}
      >
        {children}
      </View>
    </Contexto.Provider>
  );
}

export function useSesion() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useSesion se usa dentro de SesionProvider");
  return valor;
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
});
