import { AbstractControl, FormControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

/** Largo mínimo de contraseña. La API no valida la contraseña, así que la regla vive aquí. */
export const LARGO_MINIMO_CONTRASENA = 8;

/** Límites de las columnas de USUARIO en la base de datos. */
export const LIMITES_USUARIO = {
  nombre: 100,
  email: 150,
  telefonoPrefijo: 10,
  telefonoNumero: 20
} as const;

/**
 * Validación de correo que ignora espacios al inicio o al final:
 * el autocompletado de los teléfonos suele agregar un espacio final.
 */
export const correoValido: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = String(control.value ?? '').trim();
  return Validators.email(new FormControl(valor));
};

/** Contraseña con al menos 8 caracteres, una letra y un número. */
export const contrasenaSegura: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = String(control.value ?? '');
  if (!valor) return null; // de vacío se encarga Validators.required

  const errores: ValidationErrors = {};
  if (valor.length < LARGO_MINIMO_CONTRASENA) errores['largoMinimo'] = true;
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(valor)) errores['sinLetra'] = true;
  if (!/\d/.test(valor)) errores['sinNumero'] = true;

  return Object.keys(errores).length ? errores : null;
};

/** Código de 6 dígitos que envía la API por correo. */
export const codigoVerificacion: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = String(control.value ?? '').trim();
  if (!valor) return null;
  return /^\d{6}$/.test(valor) ? null : { codigoInvalido: true };
};

/**
 * Validador de grupo: los dos campos deben ser iguales.
 * El error `noCoinciden` queda en el grupo.
 */
export function camposIguales(campo: string, confirmacion: string): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const a = grupo.get(campo)?.value;
    const b = grupo.get(confirmacion)?.value;
    if (!a || !b) return null;
    return a === b ? null : { noCoinciden: true };
  };
}

/** Mensaje legible para los errores de contrasenaSegura. */
export function mensajeContrasena(errores: ValidationErrors | null | undefined): string | null {
  if (!errores) return null;
  if (errores['required']) return 'Ingresa una contraseña.';
  if (errores['largoMinimo']) return `Debe tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres.`;
  if (errores['sinLetra']) return 'Debe incluir al menos una letra.';
  if (errores['sinNumero']) return 'Debe incluir al menos un número.';
  return null;
}
