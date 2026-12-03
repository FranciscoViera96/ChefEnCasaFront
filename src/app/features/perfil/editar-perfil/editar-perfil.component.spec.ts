import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ModalController, provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { UsuarioService } from '../../../core/services/usuario/usuario.service';
import { AuthStore } from '../../../core/store/auth.store';
import { SESION_PRUEBA } from '../../../core/testing';
import { EditarPerfilComponent } from './editar-perfil.component';

describe('EditarPerfilComponent', () => {
  let editarPerfil: ReturnType<typeof vi.fn>;
  let dismiss: ReturnType<typeof vi.fn>;
  let notificacion: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    editarPerfil = vi.fn();
    dismiss = vi.fn();
    notificacion = { exito: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      imports: [EditarPerfilComponent],
      providers: [
        provideIonicAngular(),
        { provide: UsuarioService, useValue: { editarPerfil } },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
    TestBed.overrideProvider(ModalController, { useValue: { dismiss } });
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
  });

  const crear = () => {
    const fixture = TestBed.createComponent(EditarPerfilComponent);
    fixture.componentInstance.nombreActual = 'Ana';
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('precarga el nombre actual', () => {
    expect(crear().form.controls.nombre.value).toBe('Ana');
  });

  it('guarda, actualiza la sesión y cierra el modal', () => {
    editarPerfil.mockReturnValue(of({ message: 'Datos actualizados correctamente.' }));
    const componente = crear();

    componente.form.setValue({ nombre: ' Ana María ', telefonoPrefijo: '+56', telefonoNumero: '912345678' });
    componente.guardar();

    expect(editarPerfil).toHaveBeenCalledWith({
      usuarioId: 'u-1',
      nombre: 'Ana María',
      telefonoPrefijo: '+56',
      telefonoNumero: '912345678'
    });
    expect(TestBed.inject(AuthStore).usuario()?.nombre).toBe('Ana María');
    expect(dismiss).toHaveBeenCalledWith({ actualizado: true });
  });

  it('no guarda con el nombre vacío', () => {
    const componente = crear();
    componente.form.controls.nombre.setValue('');
    componente.guardar();
    expect(editarPerfil).not.toHaveBeenCalled();
  });

  it('avisa el error y mantiene el modal abierto', () => {
    editarPerfil.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Error al actualizar el perfil.' } })));
    const componente = crear();

    componente.guardar();

    expect(notificacion.error).toHaveBeenCalledWith('Error al actualizar el perfil.');
    expect(dismiss).not.toHaveBeenCalled();
    expect(componente.guardando()).toBe(false);
  });
});
