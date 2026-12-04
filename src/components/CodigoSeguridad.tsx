import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { BotonIcono } from "@/components/Controles";
import type { Paleta } from "@/constants/colores";
import { useEstilos } from "@/hooks/useTema";

// Pide el código de 6 números de la app autenticadora (Google o Microsoft
// Authenticator) antes de guardar algo delicado. Mismo circuito que la web:
// el código viaja en el pedido de guardar y lo verifica el servidor de SICaP.
// El celular no se registra desde la app (npm run registrar-celular en sicap-next).

interface Props {
  visible: boolean;
  onCancelar: () => void;
  // Recibe el código y guarda. Devuelve un mensaje para mostrar (código
  // incorrecto, etc.) o null si terminó; quien llama cierra la ventana.
  onConfirmar: (codigo: string) => Promise<string | null>;
}

export function CodigoSeguridad({ visible, onCancelar, onConfirmar }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelar}>
      {/* Se monta solo visible: cada apertura empieza de cero */}
      {visible && <Contenido onCancelar={onCancelar} onConfirmar={onConfirmar} />}
    </Modal>
  );
}

function Contenido({ onCancelar, onConfirmar }: Omit<Props, "visible">) {
  const { colores, styles } = useEstilos(crearEstilos);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const confirmar = async () => {
    if (codigo.length !== 6 || enviando) return;
    setEnviando(true);
    setError(null);
    const mensaje = await onConfirmar(codigo);
    setEnviando(false);
    if (mensaje) {
      setError(mensaje);
      setCodigo("");
    }
  };

  return (
    <Pressable style={styles.velo} onPress={enviando ? undefined : onCancelar}>
      <Pressable style={styles.hoja}>
        <View style={styles.titulo}>
          <MaterialCommunityIcons name="shield-check-outline" size={24} color={colores.naranja} />
          <Text style={styles.tituloTexto}>Código de seguridad</Text>
        </View>
        <Text style={styles.ayuda}>
          Abrí la app autenticadora del celular y escribí (o pegá) el código de 6 números de SICaP.
        </Text>

        <TextInput
          value={codigo}
          onChangeText={(t) => setCodigo(t.replace(/\D/g, "").slice(0, 6))}
          onSubmitEditing={() => void confirmar()}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          placeholder="······"
          placeholderTextColor="#94a3b8"
          // Colores fijos: tiene que leerse igual en tema claro y oscuro
          style={styles.entrada}
          accessibilityLabel="Código de 6 números"
        />
        <Text style={styles.contador}>{codigo.length}/6 · el código cambia cada 30 segundos</Text>

        {error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.botones}>
          <BotonIcono secundario icono="close" titulo="Cancelar" onPress={onCancelar} deshabilitado={enviando} />
          <BotonIcono
            icono="key-outline"
            titulo={enviando ? "Verificando..." : "Confirmar"}
            onPress={() => void confirmar()}
            deshabilitado={enviando || codigo.length !== 6}
          />
        </View>
      </Pressable>
    </Pressable>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    velo: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "rgba(0,0,0,0.5)" },
    hoja: { borderRadius: 20, padding: 20, gap: 12, backgroundColor: c.superficie },
    titulo: { flexDirection: "row", alignItems: "center", gap: 10 },
    tituloTexto: { color: c.texto, fontSize: 18, fontWeight: "700" },
    ayuda: { color: c.textoSuave, fontSize: 14, lineHeight: 20 },
    entrada: {
      alignSelf: "center",
      width: 230,
      height: 64,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: c.naranja,
      backgroundColor: "#ffffff",
      color: "#0f172a",
      fontSize: 32,
      fontWeight: "700",
      letterSpacing: 10,
      textAlign: "center",
    },
    contador: { color: c.textoSuave, fontSize: 12, textAlign: "center" },
    error: { color: c.errorTexto, backgroundColor: c.errorFondo, borderRadius: 10, padding: 12, fontSize: 14 },
    botones: { flexDirection: "row", gap: 10 },
  });
