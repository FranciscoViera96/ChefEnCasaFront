import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ModalController, provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { PerfilUsuario } from '../../../core/models';
import { AuthService } from '../../../core/services/auth/auth.service';
import { UsuarioService } from '../../../core/services/usuario/usuario.service';
import { AuthStore } from '../../../core/store/auth.store';
import { SESION_PRUEBA } from '../../../core/testing';
import { PerfilDetalleComponent } from './perfil-detalle.component';

const PERFIL: PerfilUsuario = {
  usuarioId: 'u-1',
  nombre: 'Ana María',
  email: 'ana@test.cl',
  puntos: 130,
  nivel: 2,
  rango: 'Asistente',
  puntosParaSiguienteNivel: 70,
  totalComentarios: 4,
  totalLikesDados: 9
};

describe('PerfilDetalleComponent', () => {
  let obtenerPerfil: ReturnType<typeof vi.fn>;
  let logout: ReturnType<typeof vi.fn>;
  let crearModal: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    obtenerPerfil = vi.fn();
    logout = vi.fn().mockReturnValue(of(undefined));
    crearModal = vi.fn();
    TestBed.configureTestingModule({
      imports: [PerfilDetalleComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: UsuarioService, useValue: { obtenerPerfil } },
        { provide: AuthService, useValue: { logout } }
      ]
    });
    TestBed.overrideProvider(ModalController, { useValue: { create: crearModal } });
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
  });

  const crear = () => {
    const fixture = TestBed.createComponent(PerfilDetalleComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('carga el perfil al entrar y sincroniza la sesión', () => {
    obtenerPerfil.mockReturnValue(of(PERFIL));
    const componente = crear();

    componente.ionViewWillEnter();

    expect(obtenerPerfil).toHaveBeenCalledWith('u-1');
    expect(componente.perfil()).toEqual(PERFIL);
    expect(componente.progreso()).toBeCloseTo(0.3);
    expect(TestBed.inject(AuthStore).usuario()).toMatchObject({ nombre: 'Ana María', puntos: 130 });
  });

  it('muestra un error si la API falla', () => {
    obtenerPerfil.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Error al obtener el perfil del usuario.' } })));
    const componente = crear();

    componente.ionViewWillEnter();

    expect(componente.mensajeError()).toBe('Error al obtener el perfil del usuario.');
    expect(componente.cargando()).toBe(false);
  });

  it('recarga el perfil tras editarlo', async () => {
    obtenerPerfil.mockReturnValue(of(PERFIL));
    crearModal.mockResolvedValue({
      present: vi.fn().mockResolvedValue(undefined),
      onWillDismiss: vi.fn().mockResolvedValue({ data: { actualizado: true } })
    });
    const componente = crear();
    componente.ionViewWillEnter();

    await componente.editarPerfil();

    expect(crearModal.mock.calls[0][0].componentProps).toEqual({ nombreActual: 'Ana María' });
    expect(obtenerPerfil).toHaveBeenCalledTimes(2);
  });

  it('cierra sesión y vuelve al login', () => {
    const componente = crear();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    componente.cerrarSesion();

    expect(logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { replaceUrl: true });
    expect(componente.cerrandoSesion()).toBe(false);
  });
});
