// Paletas de SICaP. La app usa la que corresponda al tema del telefono.

// Naranja SICaP con la luz arriba a la izquierda
const DEGRADADO_NARANJA = "radial-gradient(circle at 35% 25%, #FFAA6B 0%, #FF7A21 50%, #DB5A0A 100%)";
// Filo de luz arriba y sombra interna abajo (Android 10 o superior)
const RELIEVE_NARANJA =
  "inset 0px 2px 2px rgba(255,255,255,0.45), inset 0px -4px 6px rgba(124,45,0,0.45)";

export type Tono = "naranja" | "verde" | "azul" | "rojo" | "gris";

export interface Paleta {
  fondo: string;
  superficie: string;
  campo: string;
  borde: string;
  boton: string;
  naranja: string;
  sobreNaranja: string;
  naranjaSuave: string;
  naranjaFuerte: string;
  // Globo de avisos
  aviso: string;
  sobreAviso: string;
  // Dibujo de los iconos del menu, sobre naranja
  oscuroSobreNaranja: string;
  // Relieve de esos mismos elementos
  degradadoNaranja: string;
  relieveNaranja: string;
  sombraNaranja: string;
  texto: string;
  textoMedio: string;
  textoSuave: string;
  textoTenue: string;
  onda: string;
  // Toque en la barra inferior y sombra que la separa del contenido
  ondaNaranja: string;
  sombraBarra: string;
  errorFondo: string;
  errorBorde: string;
  errorTexto: string;
  exitoFondo: string;
  exitoBorde: string;
  exitoTexto: string;
  alertaFondo: string;
  alertaTexto: string;
  // Campos del login: lo unico del login que cambia con el tema
  entradaFondo: string;
  entradaBorde: string;
  entradaTexto: string;
  entradaPista: string;
  entradaVer: string;
  tonos: Record<Tono, { fondo: string; icono: string }>;
}

export const claro: Paleta = {
  fondo: "#F1F3F6",
  superficie: "#FFFFFF",
  campo: "#F1F3F6",
  borde: "#E2E8F0",
  boton: "#E2E8F0",
  naranja: "#FF7A21",
  sobreNaranja: "#FFFFFF",
  naranjaSuave: "#FFEDD5",
  naranjaFuerte: "#C2410C",
  aviso: "#DC2626",
  sobreAviso: "#FFFFFF",
  oscuroSobreNaranja: "#0F172B",
  degradadoNaranja: DEGRADADO_NARANJA,
  relieveNaranja: RELIEVE_NARANJA,
  // En claro la sombra va mas suave
  sombraNaranja: "0px 5px 8px rgba(15,23,42,0.25)",
  texto: "#1E293B",
  textoMedio: "#334155",
  textoSuave: "#475569",
  textoTenue: "#64748B",
  onda: "rgba(15,23,42,0.10)",
  ondaNaranja: "rgba(255,122,33,0.30)",
  sombraBarra: "0px -6px 20px rgba(15,23,42,0.12)",
  errorFondo: "#FEE2E2",
  errorBorde: "#FCA5A5",
  errorTexto: "#991B1B",
  exitoFondo: "#DCFCE7",
  exitoBorde: "#86EFAC",
  exitoTexto: "#166534",
  alertaFondo: "#FEF3C7",
  alertaTexto: "#78350F",
  entradaFondo: "#FFFFFF",
  entradaBorde: "#FFFFFF",
  entradaTexto: "#1E293B",
  entradaPista: "#64748B",
  entradaVer: "#C2410C",
  tonos: {
    naranja: { fondo: "#FFEDD5", icono: "#EA580C" },
    verde: { fondo: "#DCFCE7", icono: "#15803D" },
    azul: { fondo: "#DBEAFE", icono: "#136AC1" },
    rojo: { fondo: "#FEE2E2", icono: "#DC2626" },
    gris: { fondo: "#F1F5F9", icono: "#475569" },
  },
};

export const oscuro: Paleta = {
  fondo: "#0F172B",
  superficie: "#162036",
  campo: "#0F172B",
  borde: "#2A3750",
  boton: "#1E293B",
  naranja: "#FF7A21",
  sobreNaranja: "#FFFFFF",
  naranjaSuave: "#4A2A12",
  naranjaFuerte: "#FDBA74",
  aviso: "#DC2626",
  sobreAviso: "#FFFFFF",
  oscuroSobreNaranja: "#0F172B",
  degradadoNaranja: DEGRADADO_NARANJA,
  relieveNaranja: RELIEVE_NARANJA,
  sombraNaranja: "0px 6px 10px rgba(0,0,0,0.45)",
  texto: "#F1F5F9",
  textoMedio: "#CBD5E1",
  textoSuave: "#9AA6BD",
  textoTenue: "#7D889E",
  onda: "rgba(255,255,255,0.12)",
  ondaNaranja: "rgba(255,122,33,0.30)",
  sombraBarra: "0px -8px 24px rgba(0,0,0,0.40)",
  errorFondo: "#3B1620",
  errorBorde: "#B91C1C",
  errorTexto: "#FCA5A5",
  exitoFondo: "#10321F",
  exitoBorde: "#15803D",
  exitoTexto: "#86EFAC",
  alertaFondo: "#3D2E0A",
  alertaTexto: "#FCD34D",
  entradaFondo: "#162036",
  entradaBorde: "#2A3750",
  entradaTexto: "#F1F5F9",
  entradaPista: "#7D889E",
  entradaVer: "#FFA630",
  tonos: {
    naranja: { fondo: "#4A2A12", icono: "#FDBA74" },
    verde: { fondo: "#10321F", icono: "#4ADE80" },
    azul: { fondo: "#15324F", icono: "#7CC0FF" },
    rojo: { fondo: "#3B1620", icono: "#F87171" },
    gris: { fondo: "#243049", icono: "#CBD5E1" },
  },
};

// Colores de datos (los de Ver creditos y Tramos en la web), siempre con texto blanco
export const coloresDatos = {
  requerimientos: "#1E6091",
  excedentes: "#168AAD",
  cumplido: "#34A0A4",
  disponibles: "#52B69A",
  adeuda: "#A32D2D",
  pendientes: "#F97316",
  neutro: "#64748B",
};

// Login: fondo oscuro tambien en modo claro
export const login = {
  fondo: oscuro.fondo,
  texto: oscuro.texto,
  textoMedio: oscuro.textoMedio,
  textoSuave: oscuro.textoSuave,
  textoTenue: oscuro.textoTenue,
  borde: oscuro.borde,
  cumple: oscuro.exitoTexto,
  resplandor: "radial-gradient(ellipse at 50% 0%, rgba(214,92,80,0.38) 0%, rgba(214,92,80,0) 60%)",
  ambar: "#FFA630",
  rosa: "#F0517A",
  botonApagado: "#3A2A30",
  botonApagadoTexto: "#9A8A90",
};
