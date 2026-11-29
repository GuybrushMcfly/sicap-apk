// Persona devuelta por las busquedas de Configuracion
export interface Persona {
  cuil: string;
  apellido_nombre: string;
  email: string | null;
  situacion_revista: string | null;
  tiene_usuario: boolean;
  usuario_id: string | null;
}

export function subtituloPersona(p: Persona) {
  return [p.cuil, p.situacion_revista].filter(Boolean).join(" · ");
}
