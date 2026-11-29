import { router, Stack, useLocalSearchParams } from "expo-router";
import { Fragment } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { FilaAccion } from "@/components/Menu";
import { useDatos } from "@/contexts/Datos";
import { MODULOS, rutaModulo } from "@/lib/menu";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

export default function PantallaModulo() {
  const { colores, styles } = useEstilos(crearEstilos);
  const { modulo } = useLocalSearchParams<{ modulo: string }>();
  const { acciones, totales } = useDatos();

  const info = MODULOS.find((m) => rutaModulo(m) === modulo);
  const delModulo = acciones.filter((a) => a.modulo === info?.id);

  return (
    <>
      <Stack.Screen options={{ title: info?.titulo ?? "" }} />
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.lista}>
          {delModulo.map((a, i) => (
            <Fragment key={a.id}>
              {i > 0 && <View style={styles.separador} />}
              <FilaAccion
                titulo={a.titulo}
                icono={a.icono}
                tono={a.tono}
                cantidad={a.alerta ? totales[a.alerta] : 0}
                onPress={() => router.push({ pathname: "/accion/[id]", params: { id: a.id } })}
              />
            </Fragment>
          ))}
        </View>
      </ScrollView>
    </>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  contenido: { padding: 16 },
  lista: { borderRadius: 20, overflow: "hidden", backgroundColor: c.superficie },
  separador: { height: 1, marginLeft: 84, backgroundColor: c.borde },
});
