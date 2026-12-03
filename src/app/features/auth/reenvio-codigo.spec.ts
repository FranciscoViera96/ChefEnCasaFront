import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CuentaRegresiva } from './reenvio-codigo';

describe('CuentaRegresiva', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('cuenta hacia atrás hasta 0', () => {
    const cuenta = new CuentaRegresiva(TestBed.inject(DestroyRef));
    expect(cuenta.segundos()).toBe(0);

    cuenta.iniciar(3);
    expect(cuenta.segundos()).toBe(3);

    vi.advanceTimersByTime(1000);
    expect(cuenta.segundos()).toBe(2);

    vi.advanceTimersByTime(5000);
    expect(cuenta.segundos()).toBe(0);
  });

  it('reiniciar vuelve a empezar desde el total', () => {
    const cuenta = new CuentaRegresiva(TestBed.inject(DestroyRef));
    cuenta.iniciar(10);
    vi.advanceTimersByTime(4000);
    cuenta.iniciar(10);
    expect(cuenta.segundos()).toBe(10);
  });
});
