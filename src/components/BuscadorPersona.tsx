import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BotonIcono, CampoTexto } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";
import { limpiarTexto } from "@/lib/texto";

interface Props {
  onBuscar: (termino: string) => void;
  cargando?: boolean;
}

// Un solo campo (apellido y nombre o CUIL), minimo 3 caracteres
export function BuscadorPersona({ onBuscar, cargando = false }: Props) {
  const { styles } = useEstilos(crearEstilos);
  const [termino, setTermino] = useState("");
  const limpio = limpiarTexto(termino);

  const enviar = () => {
    if (limpio.length >= 3 && !cargando) onBuscar(limpio);
  };

  return (
    <View style={styles.panel}>
      <CampoTexto
        etiqueta="Apellido y nombre o CUIL"
        value={termino}
        onChangeText={setTermino}
        returnKeyType="search"
        autoCorrect={false}
        onSubmitEditing={enviar}
      />
      <Text style={styles.ayuda}>Escribí al menos 3 caracteres.</Text>
      <BotonIcono icono="magnify" titulo="Buscar" onPress={enviar} deshabilitado={cargando || limpio.length < 3} />
    </View>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    panel: { gap: 10, borderRadius: 16, padding: 16, backgroundColor: c.superficie },
    ayuda: { color: c.textoSuave, fontSize: 12 },
  });
