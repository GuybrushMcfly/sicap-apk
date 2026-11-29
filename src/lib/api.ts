// Cliente de las API de sicap-next. La sesion viaja en cookies, que Android
// guarda y reenvia solo.
const BASE = process.env.EXPO_PUBLIC_API_URL;

const ESPERA_MS = 30_000;

export async function api(ruta: string, cuerpo?: unknown, metodo: "GET" | "POST" = "POST") {
  if (!BASE) throw new Error("Falta EXPO_PUBLIC_API_URL en .env.local");

  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), ESPERA_MS);

  try {
    return await fetch(`${BASE}${ruta}`, {
      method: metodo,
      credentials: "include",
      signal: control.signal,
      headers: {
        "Content-Type": "application/json",
        // Para que el registro de ingresos lo identifique como celular
        "User-Agent": "SICaP-App/1.0 (Android; Mobile)",
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } finally {
    clearTimeout(reloj);
  }
}

// Respuesta como objeto; si el servidor no devolvio JSON, objeto vacio.
export async function leerJson<T>(res: Response): Promise<Partial<T>> {
  try {
    return (await res.json()) as Partial<T>;
  } catch {
    return {};
  }
}
