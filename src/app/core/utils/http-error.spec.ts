import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from './http-error';

describe('mensajeDeError', () => {
  const conCuerpo = (error: unknown, status = 400) => new HttpErrorResponse({ error, status });

  it('lee message, mensaje y error del cuerpo', () => {
    expect(mensajeDeError(conCuerpo({ message: 'A' }))).toBe('A');
    expect(mensajeDeError(conCuerpo({ mensaje: 'B' }))).toBe('B');
    expect(mensajeDeError(conCuerpo({ error: 'C' }))).toBe('C');
  });

  it('acepta un cuerpo de texto', () => {
    expect(mensajeDeError(conCuerpo('Texto plano'))).toBe('Texto plano');
  });

  it('informa falta de conexión con status 0', () => {
    expect(mensajeDeError(conCuerpo(null, 0))).toContain('No pudimos conectar');
  });

  it('usa el mensaje por defecto si no hay texto útil', () => {
    expect(mensajeDeError(conCuerpo({}), 'Por defecto')).toBe('Por defecto');
    expect(mensajeDeError(new Error('x'), 'Por defecto')).toBe('Por defecto');
  });
});
