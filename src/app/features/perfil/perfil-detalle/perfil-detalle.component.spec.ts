import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of } from 'rxjs';

import { AuthService } from '../../../core/services/auth/auth.service';
import { PerfilDetalleComponent } from './perfil-detalle.component';

describe('PerfilDetalleComponent', () => {
  it('cierra sesión y vuelve al login', () => {
    const logout = vi.fn().mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [PerfilDetalleComponent],
      providers: [provideIonicAngular(), provideRouter([]), { provide: AuthService, useValue: { logout } }]
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(PerfilDetalleComponent);
    fixture.detectChanges();

    fixture.componentInstance.cerrarSesion();

    expect(logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { replaceUrl: true });
    expect(fixture.componentInstance.cerrandoSesion()).toBe(false);
  });
});
