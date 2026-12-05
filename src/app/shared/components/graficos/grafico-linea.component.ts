import { Component, computed, input, signal } from '@angular/core';
import { escalaAgradable, formatearNumero, proyectar } from './escala';

export interface PuntoLinea {
  /** Posición en X (p. ej. la fecha en milisegundos). */
  x: number;
  valor: number;
  /** Encabezado del tooltip. */
  titulo: string;
}

export interface MarcaEje {
  x: number;
  texto: string;
}

const ANCHO = 340;
const ALTO = 170;
const M = { arriba: 12, derecha: 10, abajo: 22, izquierda: 38 };

/**
 * Línea de una sola serie (2 px, marcadores de 8 px con anillo) sobre un eje X continuo.
 * Al tocar muestra el punto más cercano con una guía vertical; una tabla oculta repite los datos.
 */
@Component({
  selector: 'app-grafico-linea',
  templateUrl: './grafico-linea.component.html',
  host: { class: 'block' }
})
export class GraficoLineaComponent {
  readonly puntos = input.required<PuntoLinea[]>();
  /** Dominio del eje X: [desde, hasta]. */
  readonly dominioX = input.required<[number, number]>();
  readonly marcasX = input<MarcaEje[]>([]);
  readonly unidad = input('');
  readonly decimales = input(1);
  readonly descripcion = input('Gráfico de línea');

  readonly seleccionado = signal<number | null>(null);

  protected readonly ancho = ANCHO;
  protected readonly alto = ALTO;
  protected readonly m = M;
  protected readonly base = ALTO - M.abajo;

  protected formatear(valor: number): string {
    return formatearNumero(valor, this.decimales());
  }

  readonly escala = computed(() => {
    const valores = this.puntos().map((p) => p.valor);
    if (valores.length === 0) return escalaAgradable(0, 1, 4, false);
    return escalaAgradable(Math.min(...valores), Math.max(...valores), 4, false);
  });

  private px(x: number): number {
    const [d0, d1] = this.dominioX();
    return proyectar(x, d0, d1, M.izquierda, ANCHO - M.derecha);
  }

  private py(valor: number): number {
    const e = this.escala();
    return proyectar(valor, e.min, e.max, this.base, M.arriba);
  }

  readonly marcadores = computed(() =>
    [...this.puntos()].sort((a, b) => a.x - b.x).map((p) => ({ punto: p, cx: this.px(p.x), cy: this.py(p.valor) }))
  );

  readonly trazo = computed(() => this.marcadores().map((m, i) => `${i === 0 ? 'M' : 'L'}${m.cx.toFixed(2)},${m.cy.toFixed(2)}`).join(''));

  /** Zona de toque de cada punto: hasta la mitad del camino a sus vecinos. */
  readonly zonas = computed(() => {
    const ms = this.marcadores();
    return ms.map((m, i) => {
      const izquierda = i === 0 ? M.izquierda : (ms[i - 1].cx + m.cx) / 2;
      const derecha = i === ms.length - 1 ? ANCHO - M.derecha : (m.cx + ms[i + 1].cx) / 2;
      return { indice: i, x: izquierda, ancho: Math.max(1, derecha - izquierda) };
    });
  });

  readonly ticks = computed(() => this.escala().ticks.map((v) => ({ valor: v, y: this.py(v) })));
  readonly marcasEje = computed(() => this.marcasX().map((t) => ({ ...t, px: this.px(t.x) })));

  readonly tooltip = computed(() => {
    const i = this.seleccionado();
    const m = i === null ? undefined : this.marcadores()[i];
    if (!m) return null;
    return { ...m, izquierda: Math.min(85, Math.max(15, (m.cx / ANCHO) * 100)) };
  });

  seleccionar(indice: number | null): void {
    this.seleccionado.set(indice);
  }
}
