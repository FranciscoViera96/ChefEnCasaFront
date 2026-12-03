import { FormControl, FormGroup } from '@angular/forms';
import { camposIguales, codigoVerificacion, contrasenaSegura, correoValido, mensajeContrasena } from './validadores';

describe('validadores', () => {
  describe('correoValido', () => {
    const validar = (valor: string) => correoValido(new FormControl(valor));

    it('acepta correos con espacios alrededor (autocompletado del teléfono)', () => {
      expect(validar('ana@test.cl')).toBeNull();
      expect(validar(' ana@test.cl ')).toBeNull();
    });

    it('rechaza correos mal formados', () => {
      expect(validar('ana@')).toEqual({ email: true });
      expect(validar('ana test@x.cl')).toEqual({ email: true });
    });
  });

  describe('contrasenaSegura', () => {
    const validar = (valor: string) => contrasenaSegura(new FormControl(valor));

    it('acepta 8+ caracteres con letras y números', () => {
      expect(validar('secreto12')).toBeNull();
      expect(validar('ñandú2026')).toBeNull();
    });

    it('ignora el valor vacío (lo cubre required)', () => {
      expect(validar('')).toBeNull();
    });

    it('detecta cada regla incumplida', () => {
      expect(validar('abc1')).toEqual({ largoMinimo: true });
      expect(validar('12345678')).toEqual({ sinLetra: true });
      expect(validar('abcdefgh')).toEqual({ sinNumero: true });
    });
  });

  describe('codigoVerificacion', () => {
    const validar = (valor: string) => codigoVerificacion(new FormControl(valor));

    it('exige exactamente 6 dígitos', () => {
      expect(validar('123456')).toBeNull();
      expect(validar(' 123456 ')).toBeNull();
      expect(validar('12345')).toEqual({ codigoInvalido: true });
      expect(validar('12345a')).toEqual({ codigoInvalido: true });
    });
  });

  describe('camposIguales', () => {
    const grupo = (a: string, b: string) =>
      new FormGroup({ clave: new FormControl(a), confirmar: new FormControl(b) }, { validators: camposIguales('clave', 'confirmar') });

    it('marca el grupo cuando no coinciden', () => {
      expect(grupo('abc', 'abd').hasError('noCoinciden')).toBe(true);
      expect(grupo('abc', 'abc').valid).toBe(true);
    });

    it('no marca error mientras falte un campo', () => {
      expect(grupo('abc', '').hasError('noCoinciden')).toBe(false);
    });
  });

  it('mensajeContrasena traduce los errores', () => {
    expect(mensajeContrasena(null)).toBeNull();
    expect(mensajeContrasena({ required: true })).toBe('Ingresa una contraseña.');
    expect(mensajeContrasena({ largoMinimo: true, sinNumero: true })).toContain('8 caracteres');
    expect(mensajeContrasena({ sinNumero: true })).toContain('número');
  });
});
