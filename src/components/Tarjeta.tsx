import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Icono } from "@/lib/menu";
import type { Paleta, Tono } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

export interface Dato {
  etiqueta: string;
  valor: string | number;
  ancho?: boolean;
}

function Grilla({ datos }: { datos: Dato[] }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.grilla}>
      {datos.map((d) => (
        <View key={d.etiqueta} style={d.ancho ? styles.datoAncho : styles.dato}>
          <Text style={styles.etiqueta}>{d.etiqueta.toUpperCase()}</Text>
          <Text style={styles.valor}>{d.valor}</Text>
        </View>
      ))}
    </View>
  );
}

interface Props {
  tono: Tono;
  titulo: string;
  subtitulo?: string | null;
  estado?: string | null;
  icono?: Icono;
  datos?: Dato[];
  // Datos que solo se ven al abrir la tarjeta (expandida undefined = no se abre)
  detalle?: Dato[];
  expandida?: boolean;
  // undefined = sin casilla de seleccion
  seleccionada?: boolean;
  textoCopiar?: string;
  onPress?: () => void;
  children?: ReactNode;
}

export function Tarjeta({
  tono,
  titulo,
  subtitulo,
  estado,
  icono,
  datos = [],
  detalle = [],
  expandida,
  seleccionada,
  textoCopiar,
  onPress,
  children,
}: Props) {
  const { colores, styles } = useEstilos(crearEstilos);
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    if (!textoCopiar) return;
    await Clipboard.setStringAsync(textoCopiar);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <View style={[styles.marco, seleccionada && styles.marcoSeleccionado]}>
      <View style={[styles.barra, { backgroundColor: colores.tonos[tono].icono }]} />
      <Pressable onPress={onPress} android_ripple={{ color: colores.onda }} style={styles.cuerpo}>
        <View style={styles.cabecera}>
          {seleccionada !== undefined && (
            <MaterialCommunityIcons
              name={seleccionada ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"}
              size={26}
              color={seleccionada ? colores.naranja : colores.textoSuave}
            />
          )}
          <View style={styles.titulos}>
            <Text style={styles.titulo}>{titulo}</Text>
            {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
            {estado ? (
              <View style={[styles.estado, { backgroundColor: colores.tonos[tono].fondo }]}>
                <Text style={[styles.estadoTexto, { color: colores.tonos[tono].icono }]}>{estado}</Text>
              </View>
            ) : null}
          </View>
          {icono && <MaterialCommunityIcons name={icono} size={24} color={colores.tonos[tono].icono} />}
          {expandida !== undefined && (
            <MaterialCommunityIcons
              name={expandida ? "chevron-up" : "chevron-down"}
              size={24}
              color={colores.textoSuave}
            />
          )}
        </View>

        {datos.length > 0 && <Grilla datos={datos} />}
        {expandida && detalle.length > 0 && <Grilla datos={detalle} />}
        {children}

        {textoCopiar && (
          <Pressable onPress={copiar} style={styles.copiar} hitSlop={8} accessibilityLabel="Copiar información">
            <MaterialCommunityIcons
              name={copiado ? "check" : "content-copy"}
              size={18}
              color={copiado ? colores.tonos.verde.icono : colores.textoSuave}
            />
          </Pressable>
        )}
      </Pressable>
    </View>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  marco: {
    flexDirection: "row",
    overflow: "hidden",
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
    elevation: 1,
    backgroundColor: c.superficie,
  },
  marcoSeleccionado: { borderColor: c.naranja },
  barra: { width: 6 },
  cuerpo: { flex: 1, padding: 14, gap: 12 },
  cabecera: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  titulos: { flex: 1, gap: 3 },
  titulo: { color: c.texto, fontSize: 16, fontWeight: "700" },
  subtitulo: { color: c.textoSuave, fontSize: 13 },
  estado: { alignSelf: "flex-start", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, marginTop: 4 },
  estadoTexto: { fontSize: 12, fontWeight: "700" },
  grilla: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 10,
    borderTopWidth: 1,
    borderTopColor: c.borde,
    paddingTop: 10,
  },
  dato: { width: "50%", paddingRight: 8 },
  datoAncho: { width: "100%" },
  etiqueta: { color: c.textoSuave, fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  valor: { color: c.texto, fontSize: 14, fontWeight: "500" },
  copiar: {
    alignSelf: "flex-end",
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.borde,
    alignItems: "center",
    justifyContent: "center",
  },
});
