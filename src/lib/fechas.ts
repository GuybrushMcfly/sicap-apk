// Las fechas llegan como "AAAA-MM-DD" (a veces con hora). Se tratan como texto
// para no correr un dia por la zona horaria.
export function formatFecha(valor: string | null | undefined): string {
  if (!valor) return "";
  const [anio, mes, dia] = valor.split("T")[0].split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : valor;
}

const UTC_ARGENTINA_MS = 3 * 60 * 60 * 1000;

// Hoy en Argentina (UTC-3, sin horario de verano) como "AAAA-MM-DD", mas o menos dias
export function hoyArgentina(dias = 0): string {
  const momento = Date.now() - UTC_ARGENTINA_MS + dias * 24 * 60 * 60 * 1000;
  return new Date(momento).toISOString().slice(0, 10);
}

// Fecha y hora argentinas de un momento de la base. Sin zona indicada es UTC.
export function fechaHoraArgentina(valor: string) {
  // Se recortan los microsegundos, que no todos los motores leen
  const iso = valor.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
  const conZona = /(Z|[+-]\d{2}(:?\d{2})?)$/.test(iso) ? iso.replace(/([+-]\d{2})$/, "$1:00") : `${iso}Z`;
  const orden = Date.parse(conZona);
  if (Number.isNaN(orden)) return { fecha: formatFecha(valor), hora: "", orden: 0 };
  const local = new Date(orden - UTC_ARGENTINA_MS).toISOString();
  return { fecha: formatFecha(local), hora: local.slice(11, 16), orden };
}

export function fechaADate(valor: string): Date {
  const [anio, mes, dia] = (valor || hoyArgentina()).split("-").map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

export function dateAFecha(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}
