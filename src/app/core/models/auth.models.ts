// Contratos de UsuarioController (chefencasa-back).

/** POST /usuario/login (LoginRequestDTO) */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Respuesta de POST /usuario/login (LoginResponseDTO) */
export interface LoginResponse {
  token: string;
  usuarioId: string;
  nombre: string;
  email: string;
  puntos: number;
}

/** Datos de la sesión guardados en el dispositivo. */
export type UsuarioSesion = LoginResponse;

/** POST /usuario/create (UsuarioCreateDTO) */
export interface RegistroRequest {
  nombre: string;
  email: string;
  password: string;
  telefonoPrefijo?: string | null;
  telefonoNumero?: string | null;
  policiesAccepted: boolean;
}

/** POST /usuario/verificar */
export interface VerificarCuentaRequest {
  email: string;
  token: string;
}

/** POST /usuario/reset-password */
export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
}

/** Respuesta genérica de la API: `{ message }`. */
export interface MensajeResponse {
  message: string;
}
