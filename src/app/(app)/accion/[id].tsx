import { Stack, useLocalSearchParams } from "expo-router";
import type { ComponentType } from "react";
import { StyleSheet, View } from "react-native";

import { Mensaje } from "@/components/Controles";
import { useDatos } from "@/contexts/Datos";
import { AsignarRoles } from "@/pantallas/AsignarRoles";
import { BlanquearPassword } from "@/pantallas/BlanquearPassword";
import { CerrarComisiones } from "@/pantallas/CerrarComisiones";
import { EditarComisiones } from "@/pantallas/EditarComisiones";
import { Historial } from "@/pantallas/Historial";
import { Inscripciones } from "@/pantallas/Inscripciones";
import { MetricasCursos } from "@/pantallas/MetricasCursos";
import { Relevamiento } from "@/pantallas/Relevamiento";
import { UsoApps } from "@/pantallas/UsoApps";
import { VerCreditos } from "@/pantallas/VerCreditos";
import { VerDatosAgentes } from "@/pantallas/VerDatosAgentes";
import { VerLiquidaciones } from "@/pantallas/VerLiquidaciones";
import { VerPostulaciones } from "@/pantallas/VerPostulaciones";

// Pantalla de cada accion del menu (id de src/lib/menu.ts)
const PANTALLAS: Record<string, ComponentType> = {
  "inscripciones-nuevas": () => <Inscripciones soloNuevas />,
  "ver-inscripciones": () => <Inscripciones />,
  "editar-comisiones": EditarComisiones,
  "cerrar-comisiones": CerrarComisiones,
  "ver-postulaciones": VerPostulaciones,
  "ver-creditos": VerCreditos,
  "ver-datos-agentes": VerDatosAgentes,
  "ver-liquidaciones": VerLiquidaciones,
  historial: Historial,
  relevamiento: Relevamiento,
  "metricas-cursos": MetricasCursos,
  "uso-apps": UsoApps,
  "blanquear-password": BlanquearPassword,
  "asignar-roles": AsignarRoles,
};

export default function PantallaAccion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { acciones } = useDatos();
  // Solo se abre si la persona tiene la accion habilitada
  const accion = acciones.find((a) => a.id === id);
  const Pantalla = accion ? PANTALLAS[accion.id] : undefined;

  return (
    <>
      <Stack.Screen options={{ title: accion?.titulo ?? "" }} />
      {Pantalla ? (
        <Pantalla />
      ) : (
        <View style={styles.vacia}>
          <Mensaje texto="Pantalla en construcción" />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  vacia: { padding: 16 },
});
