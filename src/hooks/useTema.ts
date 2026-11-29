import { useMemo } from "react";
import { useColorScheme } from "react-native";

import { claro, oscuro } from "@/constants/colores";
import type { Paleta } from "@/constants/colores";

// Colores segun el tema del telefono; se actualizan solos si cambia
export function useColores(): Paleta {
  return useColorScheme() === "dark" ? oscuro : claro;
}

export function useEstilos<T>(crear: (c: Paleta) => T) {
  const colores = useColores();
  const styles = useMemo(() => crear(colores), [crear, colores]);
  return { colores, styles };
}
