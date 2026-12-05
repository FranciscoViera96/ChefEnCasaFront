import { TestBed } from '@angular/core/testing';
import { GraficoBarrasComponent } from './grafico-barras.component';
import { GraficoLineaComponent } from './grafico-linea.component';

describe('GraficoBarrasComponent', () => {
  const crear = () => {
    const fixture = TestBed.createComponent(GraficoBarrasComponent);
    fixture.componentRef.setInput('puntos', [
      { etiqueta: 'lun', titulo: 'Lunes', valor: 1200 },
      { etiqueta: 'mar', titulo: 'Martes', valor: null },
      { etiqueta: 'mié', titulo: 'Miércoles', valor: 2500, detalle: 'nota' }
    ]);
    fixture.componentRef.setInput('referencias', [
      { valor: 1800, etiqueta: 'Meta', fuerte: true },
      { valor: 1850, etiqueta: 'Máximo' }
    ]);
    fixture.componentRef.setInput('unidad', 'kcal');
    fixture.detectChanges();
    return fixture;
  };

  it('dibuja una columna por valor y deja hueco sin registros', () => {
    const fixture = crear();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('path').length).toBe(2);
    expect(el.querySelectorAll('[data-test="franja"]').length).toBe(3);
    expect(fixture.componentInstance.escala().max).toBe(3000);
    expect(el.querySelector('table')?.textContent).toContain('Sin registros');
  });

  it('separa las etiquetas de referencias muy cercanas', () => {
    const [maximo, meta] = crear().componentInstance.lineas();
    expect(maximo.etiqueta).toBe('Máximo');
    expect(meta.yTexto).toBeGreaterThan(meta.y); // la de abajo va bajo su línea
  });

  it('muestra el tooltip de la columna tocada', () => {
    const fixture = crear();
    (fixture.nativeElement.querySelectorAll('[data-test="franja"]')[2] as SVGElement).dispatchEvent(new Event('click'));
    fixture.detectChanges();
    const texto = fixture.nativeElement.querySelector('[data-test="tooltip"]').textContent;
    expect(texto).toContain('Miércoles');
    expect(texto).toContain('2.500 kcal');
    expect(texto).toContain('nota');
  });
});

describe('GraficoLineaComponent', () => {
  it('ordena los puntos por fecha y muestra el más cercano al tocar', () => {
    const fixture = TestBed.createComponent(GraficoLineaComponent);
    fixture.componentRef.setInput('puntos', [
      { x: 300, valor: 69, titulo: 'C' },
      { x: 100, valor: 70.4, titulo: 'A' }
    ]);
    fixture.componentRef.setInput('dominioX', [0, 400]);
    fixture.componentRef.setInput('unidad', 'kg');
    fixture.detectChanges();

    const c = fixture.componentInstance;
    expect(c.marcadores().map((m) => m.punto.titulo)).toEqual(['A', 'C']);
    expect(c.trazo().startsWith('M')).toBe(true);

    (fixture.nativeElement.querySelectorAll('[data-test="zona"]')[1] as SVGElement).dispatchEvent(new Event('click'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="tooltip"]').textContent).toContain('69 kg');
  });
});
