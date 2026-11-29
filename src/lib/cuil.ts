// Misma validacion que sicap-next (lib/cuil.ts): 11 digitos, prefijo valido y
// digito verificador. El servidor vuelve a validar.
const PREFIJOS_VALIDOS = ["20", "23", "24", "25", "26", "27", "30", "33", "34"];
const SERIE_VERIFICADOR = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

export function validarCuil(cuil: string): boolean {
  const limpio = cuil.trim();
  if (!/^\d{11}$/.test(limpio)) return false;
  if (!PREFIJOS_VALIDOS.includes(limpio.slice(0, 2))) return false;

  const suma = SERIE_VERIFICADOR.reduce((acc, factor, i) => acc + factor * Number(limpio[i]), 0);
  const resto = suma % 11;
  const verificador = resto === 0 ? 0 : resto === 1 ? 9 : 11 - resto;

  return verificador === Number(limpio[10]);
}
