import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { login } from "@/constants/colores";

// ============================================================
// Verificacion "no soy un robot" (Cloudflare Turnstile) para el login.
// Carga oculta la pagina /verificacion-app de sicap-next, que tiene el widget
// (Cloudflare solo lo deja mostrar desde el dominio de SICaP) y devuelve el codigo
// que /api/login exige. Casi siempre verifica sin mostrar nada; si Cloudflare
// pide un clic, la vista aparece como cartel sobre la pantalla.
// Los codigos son de un solo uso: despues de cada intento de login, reiniciar().
// ============================================================

const URL_VERIFICACION = `${process.env.EXPO_PUBLIC_API_URL}/verificacion-app`;

export interface VerificacionHumanaRef {
  reiniciar: () => void;
}

interface Props {
  onToken: (token: string | null) => void;
  /** No se pudo verificar (sin conexion, pagina caida, etc.). */
  onError: () => void;
}

const VerificacionHumana = forwardRef<VerificacionHumanaRef, Props>(function VerificacionHumana({ onToken, onError }, ref) {
  // <object>: los tipos de react-native-webview 14 dejan las props en never con React 19 si no se indica
  const vista = useRef<WebView<object>>(null);
  const [visible, setVisible] = useState(false);
  const [conError, setConError] = useState(false);

  useImperativeHandle(ref, () => ({
    reiniciar: () => {
      onToken(null);
      // Si fallo la carga, se vuelve a cargar la pagina; si no, se pide un codigo nuevo
      if (conError) {
        setConError(false);
        vista.current?.reload();
      } else {
        vista.current?.injectJavaScript("window.reiniciarTurnstile && window.reiniciarTurnstile(); true;");
      }
    },
  }));

  const alMensaje = (e: WebViewMessageEvent) => {
    let mensaje: { tipo?: string; token?: string };
    try {
      mensaje = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (mensaje.tipo === "token" && mensaje.token) {
      setVisible(false);
      setConError(false);
      onToken(mensaje.token);
    } else if (mensaje.tipo === "interaccion") {
      setVisible(true);
    } else if (mensaje.tipo === "expirado") {
      onToken(null);
    } else if (mensaje.tipo === "error") {
      setVisible(false);
      setConError(true);
      onToken(null);
      onError();
    }
  };

  const alFallarCarga = () => {
    setVisible(false);
    setConError(true);
    onToken(null);
    onError();
  };

  return (
    <View style={visible ? styles.capa : styles.oculta} pointerEvents={visible ? "auto" : "none"}>
      <View style={visible ? styles.cartel : styles.cartelOculto}>
        {visible && <Text style={styles.titulo}>Verificación de seguridad</Text>}
        <WebView<object>
          ref={vista}
          source={{ uri: URL_VERIFICACION }}
          onMessage={alMensaje}
          onError={alFallarCarga}
          onHttpError={alFallarCarga}
          style={styles.web}
          containerStyle={styles.web}
        />
      </View>
    </View>
  );
});

export default VerificacionHumana;

const styles = StyleSheet.create({
  // Oculta: fuera de la pantalla pero con tamaño, para que el widget pueda funcionar
  oculta: { position: "absolute", left: -1000, top: 0, width: 320, height: 140, opacity: 0 },
  cartelOculto: { flex: 1 },
  // Visible: cartel centrado sobre un fondo oscuro
  capa: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  cartel: {
    width: "100%",
    maxWidth: 360,
    height: 200,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: login.borde,
    backgroundColor: login.fondo,
    padding: 16,
    gap: 8,
  },
  titulo: { color: login.texto, fontSize: 16, fontWeight: "700", textAlign: "center" },
  web: { flex: 1, backgroundColor: "transparent" },
});
