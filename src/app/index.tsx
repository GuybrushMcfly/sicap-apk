import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Aviso, Boton, Campo } from "@/components/Formulario";
import { useSesion } from "@/contexts/Sesion";
import { api, leerJson } from "@/lib/api";
import { validarCuil } from "@/lib/cuil";
import { cuilConHuella, leerHuella, ofrecerHuella, puedeUsarHuella, quitarHuella } from "@/lib/huella";
import type { Credenciales } from "@/lib/huella";
import { login } from "@/constants/colores";
import { useColores } from "@/hooks/useTema";

interface RespuestaLogin {
  error: string;
  intentosRestantes: number;
  requirePasswordChange: boolean;
}

const REQUISITOS = [
  { texto: "Al menos 8 caracteres", cumple: (c: string) => c.length >= 8 },
  { texto: "Una letra mayúscula", cumple: (c: string) => /[A-Z]/.test(c) },
  { texto: "Una letra minúscula", cumple: (c: string) => /[a-z]/.test(c) },
  { texto: "Un número", cumple: (c: string) => /\d/.test(c) },
];

export default function Login() {
  const colores = useColores();
  const { iniciar, expirada } = useSesion();
  const [cuil, setCuil] = useState("");
  const [clave, setClave] = useState("");
  const [modoCambio, setModoCambio] = useState(false);
  const [claveNueva, setClaveNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  // CUIL con el ingreso por huella activado en este telefono
  const [cuilHuella, setCuilHuella] = useState<string | null>(null);

  useEffect(() => {
    if (puedeUsarHuella()) cuilConHuella().then(setCuilHuella).catch(() => {});
  }, []);

  const olvidarHuella = async () => {
    await quitarHuella().catch(() => {});
    setCuilHuella(null);
  };

  const camposCompletos = cuil.length > 0 && clave.length > 0;
  const claveValida = REQUISITOS.every((r) => r.cumple(claveNueva));
  const coinciden = claveNueva.length > 0 && claveNueva === confirmacion;

  const enviarLogin = async (credenciales: Credenciales, conHuella: boolean) => {
    setCargando(true);
    try {
      const res = await api("/api/login", { cuil: credenciales.cuil, password: credenciales.clave });
      const datos = await leerJson<RespuestaLogin>(res);

      if (!res.ok) {
        if (conHuella && res.status === 401) {
          // Un solo intento: reintentar con la clave vieja suma para el bloqueo
          await olvidarHuella();
          setError("La contraseña guardada ya no sirve. Ingresá con tu contraseña para volver a activar la huella.");
        } else if (res.status === 403) {
          setError("Acceso no autorizado.");
        } else if (res.status === 429) {
          setError(datos.error || "Demasiados intentos. Intentá más tarde.");
        } else if (res.status === 401) {
          setError(
            typeof datos.intentosRestantes === "number"
              ? `Credenciales inválidas. Intentos restantes: ${datos.intentosRestantes}`
              : "Credenciales inválidas."
          );
        } else {
          setError("Error de conexión");
        }
        return;
      }

      if (datos.requirePasswordChange) {
        // La contraseña va a cambiar: la guardada deja de servir
        if (cuilHuella === credenciales.cuil) await olvidarHuella();
        setClaveNueva("");
        setConfirmacion("");
        setModoCambio(true);
        return;
      }

      if (!conHuella) await ofrecerHuella(credenciales);
      setClave("");
      iniciar();
    } catch {
      setError("Error de conexión");
    } finally {
      setCargando(false);
    }
  };

  const ingresar = async () => {
    if (!camposCompletos || cargando) return;
    setError(null);
    setExito(null);

    if (!validarCuil(cuil)) {
      setError("El CUIL/CUIT debe tener 11 dígitos válidos.");
      return;
    }

    await enviarLogin({ cuil, clave }, false);
  };

  const entrarConHuella = async () => {
    if (cargando) return;
    setError(null);
    setExito(null);

    let guardada: Credenciales | null;
    try {
      guardada = await leerHuella();
    } catch {
      setError("No se pudo validar la huella. Podés ingresar con tu contraseña.");
      return;
    }

    if (!guardada) {
      await olvidarHuella();
      setError("Cambiaron las huellas del teléfono. Ingresá con tu contraseña para volver a activarla.");
      return;
    }

    await enviarLogin(guardada, true);
  };

  const cambiarClave = async () => {
    if (!claveValida || !coinciden || cargando) return;
    setError(null);
    setCargando(true);
    try {
      const res = await api("/api/cambiar-password", { nuevaPassword: claveNueva });
      const datos = await leerJson<RespuestaLogin>(res);

      if (!res.ok) {
        setError(datos.error || "No se pudo cambiar la contraseña.");
        return;
      }

      setModoCambio(false);
      setClave("");
      setClaveNueva("");
      setConfirmacion("");
      setExito("Contraseña cambiada correctamente. Ingresá con tu nueva contraseña.");
    } catch {
      setError("Error de conexión");
    } finally {
      setCargando(false);
    }
  };

  return (
    <SafeAreaView style={styles.fondo}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.pantalla} behavior="padding">
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <View style={styles.marca}>
            <Image source={require("@/assets/images/logo-login.png")} style={styles.logo} />
            <View style={styles.marcaTextos}>
              <Text style={styles.nombre}>sicap</Text>
              <View style={styles.area}>
                <Text style={styles.areaTexto}>dcycp</Text>
                <View style={styles.linea} />
              </View>
            </View>
          </View>

          {/* Un renglon por linea, que se achica si la pantalla es angosta */}
          <View>
            <Text style={styles.titulo} numberOfLines={1} adjustsFontSizeToFit>
              Sistema Integral de
            </Text>
            <Text style={styles.titulo} numberOfLines={1} adjustsFontSizeToFit>
              <Text style={styles.ambar}>Capacitación</Text> y <Text style={styles.rosa}>Carrera</Text>
            </Text>
            <Text style={styles.titulo} numberOfLines={1} adjustsFontSizeToFit>
              del Personal
            </Text>
          </View>

          <View style={styles.formulario}>
            {!modoCambio ? (
              <>
                <Campo
                  etiqueta="CUIL/CUIT"
                  placeholder="20123456783"
                  keyboardType="number-pad"
                  autoComplete="username"
                  value={cuil}
                  // Solo digitos: si se pega con guiones se limpian y se recorta a 11
                  onChangeText={(t) => setCuil(t.replace(/\D/g, "").slice(0, 11))}
                />
                <Campo
                  esClave
                  etiqueta="Contraseña"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  returnKeyType="go"
                  value={clave}
                  onChangeText={setClave}
                  onSubmitEditing={ingresar}
                />
                <Boton
                  pildora
                  titulo={cargando ? "Ingresando..." : "Ingresar"}
                  onPress={ingresar}
                  deshabilitado={cargando || !camposCompletos}
                />
                {cuilHuella && (
                  <View style={styles.huellaMarco}>
                    <Pressable
                      onPress={entrarConHuella}
                      disabled={cargando}
                      android_ripple={{ color: "rgba(255,255,255,0.15)" }}
                      style={styles.huella}
                    >
                      <MaterialCommunityIcons name="fingerprint" size={26} color={login.ambar} />
                      <Text style={styles.huellaTexto}>Entrar con huella</Text>
                    </Pressable>
                  </View>
                )}
              </>
            ) : (
              <>
                <Text style={styles.texto}>Debés cambiar tu contraseña antes de continuar.</Text>
                <Campo esClave etiqueta="Nueva contraseña" value={claveNueva} onChangeText={setClaveNueva} />
                <Campo
                  esClave
                  etiqueta="Confirmar contraseña"
                  value={confirmacion}
                  onChangeText={setConfirmacion}
                  onSubmitEditing={cambiarClave}
                />
                <View style={styles.requisitos}>
                  <Text style={styles.texto}>Requisitos de la nueva contraseña</Text>
                  {REQUISITOS.map((r) => (
                    <Text key={r.texto} style={r.cumple(claveNueva) ? styles.cumple : styles.pendiente}>
                      {r.texto}
                    </Text>
                  ))}
                </View>
                {!coinciden && confirmacion.length > 0 && (
                  <Aviso tipo="error" texto="Las contraseñas no coinciden." />
                )}
                <Boton
                  pildora
                  titulo={cargando ? "Guardando..." : "Guardar nueva contraseña"}
                  onPress={cambiarClave}
                  deshabilitado={cargando || !claveValida || !coinciden}
                />
              </>
            )}

            {cargando && <ActivityIndicator color={colores.naranja} />}
            {expirada && !error && !exito && (
              <Aviso tipo="error" texto="Tu sesión expiró por seguridad. Por favor volvé a ingresar." />
            )}
            {error && <Aviso tipo="error" texto={error} />}
            {exito && <Aviso tipo="exito" texto={exito} />}
          </View>

          <Text style={styles.pie}>DIRECCIÓN DE CAPACITACIÓN Y CARRERA{"\n"}DEL PERSONAL</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // El resplandor de arriba va sobre el fondo de toda la pantalla
  fondo: { flex: 1, backgroundColor: login.fondo, backgroundImage: login.resplandor },
  pantalla: { flex: 1 },
  contenido: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 48, paddingBottom: 24, gap: 32 },
  marca: { flexDirection: "row", alignItems: "center", gap: 14 },
  logo: { width: 72, height: 72 },
  marcaTextos: { gap: 2 },
  nombre: { color: login.texto, fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  area: { flexDirection: "row", alignItems: "center", gap: 8 },
  areaTexto: { color: login.textoSuave, fontSize: 13, fontWeight: "500" },
  linea: { width: 70, height: 2, backgroundImage: "linear-gradient(90deg, #FF7A21, #F0367A)" },
  titulo: { color: login.texto, fontSize: 30, fontWeight: "800", lineHeight: 37, letterSpacing: -0.5 },
  ambar: { color: login.ambar },
  rosa: { color: login.rosa },
  formulario: { gap: 18 },
  texto: { color: login.textoMedio, fontSize: 14 },
  huellaMarco: { borderRadius: 29, borderWidth: 1, borderColor: login.borde, overflow: "hidden" },
  huella: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  huellaTexto: { color: login.texto, fontSize: 16, fontWeight: "700" },
  requisitos: { gap: 4, borderRadius: 12, borderWidth: 1, borderColor: login.borde, padding: 14 },
  cumple: { color: login.cumple, fontSize: 14 },
  pendiente: { color: login.textoSuave, fontSize: 14 },
  pie: {
    marginTop: "auto",
    color: login.textoTenue,
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 17,
    textAlign: "center",
    letterSpacing: 2,
  },
});
