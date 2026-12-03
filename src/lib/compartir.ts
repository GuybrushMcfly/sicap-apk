import { File, Paths } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import * as Sharing from "expo-sharing";

// Permiso de lectura para la app que abre el archivo (FLAG_GRANT_READ_URI_PERMISSION)
const PERMISO_LECTURA = 1;

// Guarda un archivo que devolvio el servidor en la cache de la app y lo abre
// con el visor del telefono (el de PDF de Drive, por ejemplo), que ya tiene
// su boton para compartir. Si no hay ninguna app que lo abra, va directo al
// menu de compartir de Android (WhatsApp, Drive, Archivos, etc.).
export async function abrirArchivo(res: Response, nombre: string, tipo: string) {
  const contenido = await res.arrayBuffer();
  const archivo = new File(Paths.cache, nombre);
  archivo.create({ overwrite: true });
  await archivo.write(new Uint8Array(contenido));

  try {
    await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
      data: archivo.contentUri,
      type: tipo,
      flags: PERMISO_LECTURA,
    });
  } catch {
    await Sharing.shareAsync(archivo.uri, { mimeType: tipo });
  }
}
