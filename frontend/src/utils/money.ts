/** Redondeo a centavos para evitar errores de punto flotante (p. ej. 10.10 + 19.90 = 30.000000000000004). */
export const redondear = (valor: number): number => Math.round((valor + Number.EPSILON) * 100) / 100;
