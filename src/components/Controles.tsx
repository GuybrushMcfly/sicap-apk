import { MaterialCommunityIcons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";

import { dateAFecha, fechaADate, formatFecha } from "@/lib/fechas";
import type { Icono } from "@/lib/menu";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

// Controles de las pantallas internas

export function CampoTexto({ etiqueta, ...props }: TextInputProps & { etiqueta: string }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta.toUpperCase()}</Text>
      <TextInput {...props} style={styles.entrada} placeholderTextColor={colores.textoSuave} />
    </View>
  );
}

interface PropsFecha {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  // Permite dejarla vacia (en los filtros)
  borrable?: boolean;
  deshabilitado?: boolean;
}

export function CampoFecha({ etiqueta, valor, onCambio, borrable = false, deshabilitado = false }: PropsFecha) {
  const { colores, styles } = useEstilos(crearEstilos);
  const abrir = () =>
    DateTimePickerAndroid.open({
      value: fechaADate(valor),
      mode: "date",
      onValueChange: (_evento, fecha) => onCambio(dateAFecha(fecha)),
    });

  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta.toUpperCase()}</Text>
      <Pressable onPress={abrir} disabled={deshabilitado} style={[styles.entrada, styles.fecha]}>
        <Text style={valor ? styles.fechaValor : styles.fechaVacia}>
          {valor ? formatFecha(valor) : "dd/mm/aaaa"}
        </Text>
        {borrable && valor ? (
          <Pressable onPress={() => onCambio("")} hitSlop={10} accessibilityLabel="Borrar fecha">
            <MaterialCommunityIcons name="close" size={22} color={colores.textoSuave} />
          </Pressable>
        ) : (
          <MaterialCommunityIcons name="calendar" size={22} color={colores.textoSuave} />
        )}
      </Pressable>
    </View>
  );
}

interface PropsOpciones {
  etiqueta: string;
  valor: string;
  // La opcion con valor "" se usa para "Todos"
  opciones: { valor: string; titulo: string }[];
  onCambio: (valor: string) => void;
  deshabilitado?: boolean;
}

export function Opciones({ etiqueta, valor, opciones, onCambio, deshabilitado = false }: PropsOpciones) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta.toUpperCase()}</Text>
      <View style={styles.chips}>
        {opciones.map((o) => {
          const activa = o.valor === valor;
          return (
            <Pressable
              key={o.valor || "todos"}
              onPress={() => onCambio(o.valor)}
              disabled={deshabilitado}
              style={[styles.chip, activa && styles.chipActivo]}
            >
              <Text style={[styles.chipTexto, activa && styles.chipTextoActivo]}>{o.titulo}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Lista desplegable: el campo muestra lo elegido y al tocarlo abre las opciones
export function Desplegable({ etiqueta, valor, opciones, onCambio, deshabilitado = false }: PropsOpciones) {
  const { colores, styles } = useEstilos(crearEstilos);
  const [abierto, setAbierto] = useState(false);
  const elegida = opciones.find((o) => o.valor === valor);

  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta.toUpperCase()}</Text>
      <Pressable
        onPress={() => setAbierto(true)}
        disabled={deshabilitado}
        accessibilityLabel={etiqueta}
        style={[styles.entrada, styles.fecha]}
      >
        <Text style={[styles.fechaValor, styles.desplegableValor]} numberOfLines={1}>
          {elegida?.titulo ?? ""}
        </Text>
        <MaterialCommunityIcons name="menu-down" size={24} color={colores.textoSuave} />
      </Pressable>

      {/* El boton atras de Android tambien cierra la lista */}
      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable style={styles.velo} onPress={() => setAbierto(false)}>
          <Pressable style={styles.hoja}>
            <Text style={styles.hojaTitulo}>{etiqueta}</Text>
            <ScrollView>
              {opciones.map((o) => {
                const activa = o.valor === valor;
                return (
                  <Pressable
                    key={o.valor || "todos"}
                    onPress={() => {
                      onCambio(o.valor);
                      setAbierto(false);
                    }}
                    android_ripple={{ color: colores.onda }}
                    style={styles.hojaOpcion}
                  >
                    <MaterialCommunityIcons
                      name={activa ? "radiobox-marked" : "radiobox-blank"}
                      size={22}
                      color={activa ? colores.naranja : colores.textoSuave}
                    />
                    <Text style={styles.hojaTexto}>{o.titulo}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

interface PropsMultiple {
  etiqueta: string;
  // Lo que muestra el campo sin nada elegido
  vacio: string;
  valores: string[];
  opciones: { valor: string; titulo: string }[];
  maximo: number;
  avisoMaximo: string;
  onCambio: (valores: string[]) => void;
}

// Desplegable de varias opciones con tope: al llegar al maximo el resto se apaga
export function DesplegableMultiple({
  etiqueta,
  vacio,
  valores,
  opciones,
  maximo,
  avisoMaximo,
  onCambio,
}: PropsMultiple) {
  const { colores, styles } = useEstilos(crearEstilos);
  const [abierto, setAbierto] = useState(false);
  const elegidas = opciones.filter((o) => valores.includes(o.valor));
  const alTope = valores.length >= maximo;

  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta.toUpperCase()}</Text>
      <Pressable
        onPress={() => setAbierto(true)}
        accessibilityLabel={etiqueta}
        style={[styles.entrada, styles.fecha]}
      >
        <Text
          style={[elegidas.length > 0 ? styles.fechaValor : styles.fechaVacia, styles.desplegableValor]}
          numberOfLines={1}
        >
          {elegidas.length > 0 ? elegidas.map((o) => o.titulo).join(", ") : vacio}
        </Text>
        <MaterialCommunityIcons name="menu-down" size={24} color={colores.textoSuave} />
      </Pressable>

      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable style={styles.velo} onPress={() => setAbierto(false)}>
          <Pressable style={styles.hoja}>
            <Text style={styles.hojaTitulo}>{etiqueta}</Text>
            {alTope && <Text style={styles.hojaAviso}>{avisoMaximo}</Text>}
            <ScrollView>
              {opciones.map((o) => {
                const activa = valores.includes(o.valor);
                const apagada = alTope && !activa;
                return (
                  <Pressable
                    key={o.valor}
                    onPress={() =>
                      onCambio(activa ? valores.filter((v) => v !== o.valor) : [...valores, o.valor])
                    }
                    disabled={apagada}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: activa, disabled: apagada }}
                    android_ripple={{ color: colores.onda }}
                    style={[styles.hojaOpcion, apagada && styles.apagado]}
                  >
                    <MaterialCommunityIcons
                      name={activa ? "checkbox-marked" : "checkbox-blank-outline"}
                      size={22}
                      color={activa ? colores.naranja : colores.textoSuave}
                    />
                    <Text style={styles.hojaTexto}>{o.titulo}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.hojaPie}>
              <BotonIcono icono="check" titulo="Listo" onPress={() => setAbierto(false)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

interface PropsBoton {
  titulo: string;
  icono: Icono;
  onPress: () => void;
  secundario?: boolean;
  deshabilitado?: boolean;
}

export function BotonIcono({ titulo, icono, onPress, secundario = false, deshabilitado = false }: PropsBoton) {
  const { colores, styles } = useEstilos(crearEstilos);
  const color = secundario ? colores.texto : colores.sobreNaranja;
  return (
    <View style={[styles.botonMarco, secundario && styles.botonSecundario, deshabilitado && styles.apagado]}>
      <Pressable
        onPress={onPress}
        disabled={deshabilitado}
        android_ripple={{ color: colores.onda }}
        style={styles.boton}
      >
        <MaterialCommunityIcons name={icono} size={20} color={color} />
        <Text style={[styles.botonTexto, { color }]}>{titulo}</Text>
      </Pressable>
    </View>
  );
}

export function Cargando() {
  const { colores, styles } = useEstilos(crearEstilos);
  return <ActivityIndicator size="large" color={colores.naranja} style={styles.cargando} />;
}

export function Mensaje({ texto, tipo = "info" }: { texto: string; tipo?: "info" | "error" | "alerta" }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={[styles.mensaje, tipo === "error" && styles.mensajeError, tipo === "alerta" && styles.mensajeAlerta]}>
      <Text style={[styles.mensajeTexto, tipo === "error" && styles.mensajeTextoError]}>{texto}</Text>
    </View>
  );
}

const crearEstilos = (c: Paleta) => StyleSheet.create({
  grupo: { gap: 6 },
  etiqueta: { color: c.textoSuave, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
  entrada: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.borde,
    backgroundColor: c.fondo,
    paddingHorizontal: 14,
    color: c.texto,
    fontSize: 16,
  },
  fecha: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  fechaValor: { color: c.texto, fontSize: 16 },
  fechaVacia: { color: c.textoSuave, fontSize: 16 },
  desplegableValor: { flex: 1 },
  velo: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "rgba(0,0,0,0.5)" },
  hoja: { maxHeight: "80%", borderRadius: 20, paddingVertical: 12, backgroundColor: c.superficie },
  hojaTitulo: { color: c.texto, fontSize: 18, fontWeight: "700", paddingHorizontal: 20, paddingVertical: 8 },
  hojaOpcion: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  hojaTexto: { flex: 1, color: c.texto, fontSize: 16 },
  hojaAviso: { color: c.textoSuave, fontSize: 13, paddingHorizontal: 20 },
  hojaPie: { flexDirection: "row", paddingHorizontal: 20, paddingTop: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.borde,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: c.superficie,
  },
  chipActivo: { borderColor: c.naranja, backgroundColor: c.naranja },
  chipTexto: { color: c.textoSuave, fontSize: 14, fontWeight: "600" },
  chipTextoActivo: { color: c.sobreNaranja },
  botonMarco: { flexGrow: 1, borderRadius: 25, overflow: "hidden", backgroundColor: c.naranja },
  botonSecundario: {
    borderWidth: 1,
    borderColor: c.borde,
    backgroundColor: c.superficie,
  },
  apagado: { opacity: 0.5 },
  boton: { height: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 16 },
  botonTexto: { fontSize: 15, fontWeight: "700" },
  cargando: { marginVertical: 24 },
  mensaje: { borderRadius: 12, padding: 16, backgroundColor: c.superficie },
  mensajeError: { backgroundColor: c.errorFondo },
  mensajeAlerta: { backgroundColor: c.alertaFondo },
  mensajeTexto: { color: c.textoSuave, fontSize: 14, lineHeight: 20 },
  mensajeTextoError: { color: c.errorTexto },
});
