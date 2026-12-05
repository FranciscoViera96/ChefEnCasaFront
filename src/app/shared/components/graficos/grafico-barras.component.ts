import { Component, computed, input, signal } from '@angular/core';
import { escalaAgradable, formatearNumero, proyectar, trazoBarra } from './escala';

export interface PuntoBarra {
  /** Texto corto del eje X ("lun", "5", "dic"). */
  etiqueta: string;
  /** Encabezado del tooltip ("sábado 5 de diciembre"). */
  titulo: string;
  /** null = sin registros (no se dibuja barra). */
  valor: number | null;
  /** Línea extra del tooltip, opcional. */
  detalle?: string;
}

export interface LineaReferencia {
  valor: number;
  etiqueta: string;
  /** Las líneas fuertes se dibujan más oscuras (p. ej. la meta). */
  fuerte?: boolean;
}

const ANCHO = 340;
const ALTO = 190;
const M = { arriba: 14, derecha: 6, abajo: 22, izquierda: 38 };
const ANCHO_MAX_BARRA = 24;
const SEPARACION = 2;

/**
 * Columnas de una sola serie, en SVG, con líneas de referencia rotuladas.
 * Al tocar o pasar sobre una columna muestra su valor; una tabla oculta repite los datos para lectores de pantalla.
 */
@Component({
  selector: 'app-grafico-barras',
  templateUrl: './grafico-barras.component.html',
  host: { class: 'block' }
})
export class GraficoBarrasComponent {
  readonly puntos = input.required<PuntoBarra[]>();
  readonly referencias = input<LineaReferencia[]>([]);
  readonly unidad = input('');
  /** Nombre accesible del gráfico. */
  readonly descripcion = input('Gráfico de columnas');

  readonly seleccionado = signal<number | null>(null);

  protected readonly ancho = ANCHO;
  protected readonly alto = ALTO;
  protected readonly m = M;
  protected readonly base = ALTO - M.abajo;
  protected readonly formatear = formatearNumero;

  readonly escala = computed(() => {
    const valores = this.puntos().map((p) => p.valor ?? 0);
    const maximo = Math.max(0, ...valores, ...this.referencias().map((r) => r.valor));
    return escalaAgradable(0, maximo * 1.05, 4, true);
  });

  private y(valor: number): number {
    const e = this.escala();
    return proyectar(valor, e.min, e.max, this.base, M.arriba);
  }

  readonly barras = computed(() => {
    const puntos = this.puntos();
    const ancho = ANCHO - M.izquierda - M.derecha;
    const banda = ancho / Math.max(1, puntos.length);
    const grosor = Math.max(1, Math.min(ANCHO_MAX_BARRA, banda - SEPARACION));
    const paso = Math.max(1, Math.ceil(puntos.length / 7)); // a lo más ~7 etiquetas en el eje X
    return puntos.map((p, i) => {
      const x0 = M.izquierda + i * banda;
      const centro = x0 + banda / 2;
      const valor = p.valor ?? 0;
      return {
        punto: p,
        indice: i,
        banda: { x: x0, ancho: banda },
        centro,
        trazo: p.valor !== null && valor > 0 ? trazoBarra(centro - grosor / 2, this.y(valor), grosor, this.base) : '',
        mostrarEtiqueta: i % paso === 0 || i === puntos.length - 1
      };
    });
  });

  readonly ticks = computed(() => this.escala().ticks.map((v) => ({ valor: v, y: this.y(v) })));

  /** Líneas de referencia; si dos quedan muy juntas, la etiqueta de la de abajo va bajo su línea. */
  readonly lineas = computed(() => {
    const ordenadas = [...this.referencias()].sort((a, b) => b.valor - a.valor).map((r) => ({ ...r, y: this.y(r.valor) }));
    return ordenadas.map((r, i) => {
      const anterior = ordenadas[i - 1];
      const debajo = anterior !== undefined && r.y - anterior.y < 12;
      return { ...r, yTexto: debajo ? r.y + 10 : r.y - 3 };
    });
  });

  readonly tooltip = computed(() => {
    const i = this.seleccionado();
    if (i === null) return null;
    const barra = this.barras()[i];
    if (!barra) return null;
    const izquierda = Math.min(85, Math.max(15, (barra.centro / ANCHO) * 100));
    return { ...barra.punto, izquierda };
  });

  seleccionar(indice: number | null): void {
    this.seleccionado.set(indice);
  }
}
