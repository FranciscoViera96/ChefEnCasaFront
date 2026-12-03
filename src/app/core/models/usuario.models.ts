// Contratos de UsuarioController: perfil y edición de datos.

/** GET /usuario/perfil/{usuarioId} (PerfilUsuarioDTO) */
export interface PerfilUsuario {
  usuarioId: string;
  nombre: string;
  email: string;
  puntos: number;
  nivel: number;
  rango: string;
  puntosParaSiguienteNivel: number;
  totalComentarios: number;
  totalLikesDados: number;
}

/** PUT /usuario/editar (ActualizarUsuarioDTO) */
export interface ActualizarUsuarioRequest {
  usuarioId: string;
  nombre: string;
  telefonoPrefijo?: string | null;
  telefonoNumero?: string | null;
}
