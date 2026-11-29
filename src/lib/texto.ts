// Quita espacios de los extremos y colapsa los repetidos del medio
export function limpiarTexto(valor: string): string {
  return valor.replace(/\s+/g, " ").trim();
}

// Arma "?a=1&b=2" salteando los valores vacios
export function consulta(parametros: Record<string, string>): string {
  const partes = Object.entries(parametros)
    .filter(([, valor]) => valor !== "")
    .map(([clave, valor]) => `${clave}=${encodeURIComponent(valor)}`);
  return partes.length > 0 ? `?${partes.join("&")}` : "";
}
