import * as SecureStore from "expo-secure-store";
import { Alert } from "react-native";

// Ingreso con huella: el CUIL y la contraseña quedan cifrados en el telefono y
// Android solo los entrega despues de validar la huella. El servidor no cambia:
// con eso se hace el login de siempre.

const CREDENCIALES = "sicap.huella.credenciales";
// De quien es la huella activada y quien la rechazo (se leen sin pedir huella)
const DUENIO = "sicap.huella.cuil";
const RECHAZADA = "sicap.huella.rechazada";

// La entrada protegida necesita su propio llavero
const LLAVERO = "sicap.huella";

export interface Credenciales {
  cuil: string;
  clave: string;
}

// Hay lector y al menos una huella (o rostro seguro) registrada
export const puedeUsarHuella = () => SecureStore.canUseBiometricAuthentication();

export const cuilConHuella = () => SecureStore.getItemAsync(DUENIO);

export async function quitarHuella() {
  await SecureStore.deleteItemAsync(CREDENCIALES, { keychainService: LLAVERO });
  await SecureStore.deleteItemAsync(DUENIO);
}

async function guardarHuella(credenciales: Credenciales) {
  // Se borra lo anterior para que se genere una clave nueva
  await quitarHuella();
  await SecureStore.setItemAsync(CREDENCIALES, JSON.stringify(credenciales), {
    keychainService: LLAVERO,
    requireAuthentication: true,
    authenticationPrompt: "Activar el ingreso con huella",
  });
  await SecureStore.setItemAsync(DUENIO, credenciales.cuil);
}

// Pide la huella. null = Android invalido la clave (se agrego o cambio una
// huella). Falla si se cancela o no se reconoce.
export async function leerHuella(): Promise<Credenciales | null> {
  const guardado = await SecureStore.getItemAsync(CREDENCIALES, {
    keychainService: LLAVERO,
    requireAuthentication: true,
    authenticationPrompt: "Ingresá con tu huella",
  });
  return guardado ? (JSON.parse(guardado) as Credenciales) : null;
}

export const olvidarRechazo = () => SecureStore.deleteItemAsync(RECHAZADA);

// Despues de entrar con la contraseña se ofrece activarla. Quien dice que no,
// no vuelve a ser consultado (puede activarla desde Perfil).
export async function ofrecerHuella(credenciales: Credenciales) {
  try {
    if (!puedeUsarHuella()) return;
    if ((await cuilConHuella()) === credenciales.cuil) return;
    if ((await SecureStore.getItemAsync(RECHAZADA)) === credenciales.cuil) return;

    const acepta = await new Promise<boolean>((resolver) =>
      Alert.alert(
        "Entrar con huella",
        "¿Querés usar tu huella para entrar la próxima vez?",
        [
          { text: "No, gracias", onPress: () => resolver(false) },
          { text: "Activar", onPress: () => resolver(true) },
        ],
        { cancelable: false }
      )
    );

    if (acepta) await guardarHuella(credenciales);
    else await SecureStore.setItemAsync(RECHAZADA, credenciales.cuil);
  } catch {
    // No frena el ingreso
    Alert.alert("No se activó la huella", "Podés activarla la próxima vez que ingreses con tu contraseña.");
  }
}
