/** Utilidades de escala para los gráficos SVG (puras, sin dependencias). */

export interface Escala {
  min: number;
  max: number;
  ticks: number[];
}

/** Paso "agradable" (1, 2, 2,5 o 5 por potencia de 10) para cubrir `rango` en unas `cantidad` divisiones. */
export function pasoAgradable(rango: number, cantidad: number): number {
  if (rango <= 0 || cantidad <= 0) return 1;
  const bruto = rango / cantidad;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const normalizado = bruto / potencia;
  const factor = normalizado <= 1 ? 1 : normalizado <= 2 ? 2 : normalizado <= 2.5 ? 2.5 : normalizado <= 5 ? 5 : 10;
  return factor * potencia;
}

/**
 * Escala con ticks redondos que contiene [min, max].
 * Si `desdeCero`, empieza en 0 (barras: siempre crecen desde una línea base en cero).
 */
export function escalaAgradable(min: number, max: number, cantidad = 4, desdeCero = true): Escala {
  let bajo = desdeCero ? 0 : min;
  let alto = max;
  if (!(alto > bajo)) {
    // Sin variación: se abre un rango alrededor del valor.
    alto = bajo + (desdeCero ? Math.max(1, Math.abs(alto)) : 1);
    if (!desdeCero) bajo -= 1;
  }
  const paso = pasoAgradable(alto - bajo, cantidad);
  const inicio = Math.floor(bajo / paso) * paso;
  const fin = Math.ceil(alto / paso) * paso;
  const ticks: number[] = [];
  for (let v = inicio; v <= fin + paso / 2; v += paso) ticks.push(Math.round(v * 1000) / 1000);
  return { min: inicio, max: fin, ticks };
}

/** Proyecta `valor` del dominio [d0, d1] al rango [r0, r1]. */
export function proyectar(valor: number, d0: number, d1: number, r0: number, r1: number): number {
  if (d1 === d0) return (r0 + r1) / 2;
  return r0 + ((valor - d0) / (d1 - d0)) * (r1 - r0);
}

/**
 * Trazo de una barra vertical con la punta superior redondeada (radio `r`) y la base recta.
 * Coordenadas SVG: `y` es la parte de arriba, `base` la línea base.
 */
export function trazoBarra(x: number, y: number, ancho: number, base: number, r = 4): string {
  const alto = base - y;
  if (alto <= 0 || ancho <= 0) return '';
  const radio = Math.min(r, ancho / 2, alto);
  const f = (n: number) => Math.round(n * 100) / 100;
  return (
    `M${f(x)},${f(base)}` +
    `V${f(y + radio)}` +
    `Q${f(x)},${f(y)} ${f(x + radio)},${f(y)}` +
    `H${f(x + ancho - radio)}` +
    `Q${f(x + ancho)},${f(y)} ${f(x + ancho)},${f(y + radio)}` +
    `V${f(base)}Z`
  );
}

/** Formato de número para ejes y tooltips (es-CL: 1.800; 68,5). */
export function formatearNumero(valor: number, decimales = 0): string {
  return valor.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: decimales });
}
