import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { login } from "@/constants/colores";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

// Campo del login: etiqueta arriba y, si es clave, "Ver" / "Ocultar"
export function Campo({ etiqueta, esClave = false, ...props }: TextInputProps & { etiqueta: string; esClave?: boolean }) {
  const { colores, styles } = useEstilos(crearEstilos);
  const [visible, setVisible] = useState(false);
  const [conFoco, setConFoco] = useState(false);

  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={[styles.campo, conFoco && styles.campoConFoco]}>
        <TextInput
          {...props}
          accessibilityLabel={etiqueta}
          style={styles.entrada}
          placeholderTextColor={colores.entradaPista}
          secureTextEntry={esClave && !visible}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setConFoco(true)}
          onBlur={() => setConFoco(false)}
        />
        {esClave && (
          <Pressable onPress={() => setVisible((v) => !v)} hitSlop={12}>
            <Text style={styles.verTexto}>{visible ? "Ocultar" : "Ver"}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

interface PropsBoton {
  titulo: string;
  onPress: () => void;
  deshabilitado?: boolean;
  // Boton grande y redondeado del login
  pildora?: boolean;
}

export function Boton({ titulo, onPress, deshabilitado = false, pildora = false }: PropsBoton) {
  const { styles } = useEstilos(crearEstilos);
  return (
    <View style={[styles.marco, pildora && styles.marcoPildora]}>
      <Pressable
        onPress={onPress}
        disabled={deshabilitado}
        android_ripple={{ color: "rgba(255,255,255,0.25)" }}
        style={[
          styles.boton,
          pildora && styles.botonPildora,
          deshabilitado && (pildora ? styles.pildoraApagada : styles.botonDeshabilitado),
        ]}
      >
        <Text style={[styles.botonTexto, pildora && deshabilitado && styles.pildoraApagadaTexto]}>{titulo}</Text>
      </Pressable>
    </View>
  );
}

export function Aviso({ tipo, texto }: { tipo: "error" | "exito"; texto: string }) {
  const { styles } = useEstilos(crearEstilos);
  const esError = tipo === "error";
  return (
    <View style={[styles.aviso, esError ? styles.avisoError : styles.avisoExito]}>
      <Text style={esError ? styles.textoError : styles.textoExito}>{texto}</Text>
    </View>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  grupo: { gap: 8 },
  etiqueta: { color: login.textoMedio, fontSize: 13, fontWeight: "600" },
  campo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.entradaBorde,
    backgroundColor: c.entradaFondo,
    paddingHorizontal: 18,
  },
  campoConFoco: { borderColor: c.naranja },
  entrada: { flex: 1, color: c.entradaTexto, fontSize: 17 },
  verTexto: { color: c.entradaVer, fontSize: 14, fontWeight: "700" },
  marco: { borderRadius: 12, overflow: "hidden" },
  marcoPildora: { borderRadius: 29 },
  boton: { height: 50, alignItems: "center", justifyContent: "center", backgroundColor: c.naranja },
  botonPildora: { height: 58 },
  botonDeshabilitado: { opacity: 0.5 },
  pildoraApagada: { backgroundColor: login.botonApagado },
  pildoraApagadaTexto: { color: login.botonApagadoTexto },
  botonTexto: { color: c.sobreNaranja, fontSize: 16, fontWeight: "700" },
  aviso: { borderRadius: 12, borderWidth: 1, padding: 12 },
  avisoError: { borderColor: c.errorBorde, backgroundColor: c.errorFondo },
  avisoExito: { borderColor: c.exitoBorde, backgroundColor: c.exitoFondo },
  textoError: { color: c.errorTexto, fontSize: 14 },
  textoExito: { color: c.exitoTexto, fontSize: 14 },
});
