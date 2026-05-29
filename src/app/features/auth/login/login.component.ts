import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth/auth.service';
import { AuthStore } from '../../../core/store/auth.store';

// 1. Importamos los íconos
import { personCircleOutline, lockClosedOutline, eyeOutline, eyeOffOutline, logInOutline, alertCircle } from 'ionicons/icons';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  cargando: boolean = false;
  mensajeError: string | null = null;
  verClave: boolean = false;

  private authStore = inject(AuthStore);

  // 2. LA MAGIA: Exponemos los íconos crudos al HTML (Bypass del error de red)
  iconPerson = personCircleOutline;
  iconLock = lockClosedOutline;
  iconEye = eyeOutline;
  iconEyeOff = eyeOffOutline;
  iconLogin = logInOutline;
  iconAlert = alertCircle;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {

    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.authStore.limpiarSesion();
  }

  iniciarSesion() {
    if (this.loginForm.invalid) return;

    this.cargando = true;
    this.mensajeError = null;

    this.authService.login(this.loginForm.value).subscribe({
      next: (res: any) => {
        this.cargando = false;
        console.log('Ingreso autorizado.', res);
        this.router.navigate(['/tabs/recetas']);
      },
      error: (err: any) => {
        this.cargando = false;

        if (err.status === 403) {
          this.mensajeError = 'Cuenta no verificada. Redirigiendo...';
          setTimeout(() => {
            this.router.navigate(['/verificacion'], {
              queryParams: { u: this.loginForm.get('username')?.value }
            });
          }, 1500);
          return;
        }

        this.mensajeError = err.error?.message || 'Credenciales inválidas o servidor desconectado.';
        // Ya NO navegamos a /tabs/recetas en caso de error
      }
    });
  }
}
