import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonProgressBar,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController,
  RefresherCustomEvent,
  ViewWillEnter
} from '@ionic/angular/standalone';
import {
  chevronForwardOutline,
  chatbubbleOutline,
  fitnessOutline,
  createOutline,
  heartOutline,
  logOutOutline,
  personCircleOutline,
  refreshOutline,
  starOutline,
  trophyOutline,
  bookOutline
} from 'ionicons/icons';

import { PerfilSalud, PerfilUsuario, ResumenDiario } from '../../../core/models';
import { AuthService } from '../../../core/services/auth/auth.service';
import { DiarioService } from '../../../core/services/diario/diario.service';
import { SaludService } from '../../../core/services/salud/salud.service';
import { UsuarioService } from '../../../core/services/usuario/usuario.service';
import { AuthStore } from '../../../core/store/auth.store';
import { resumirCalorias } from '../../../core/utils/diario';
import { aFechaLocal } from '../../../core/utils/fechas';
import { mensajeDeError } from '../../../core/utils/http-error';
import { categoriaImc, resumirFiltrosSalud } from '../../../core/utils/nutricion';
import { EditarPerfilComponent, ResultadoEditarPerfil } from '../editar-perfil/editar-perfil.component';
import { progresoNivel } from '../perfil.utils';

/** Perfil del usuario: nivel, rango y estadísticas (GET /usuario/perfil/{id}). */
@Component({
  selector: 'app-perfil-detalle',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonIcon,
    IonSpinner,
    IonProgressBar,
    IonRefresher,
    IonRefresherContent
  ],
  templateUrl: './perfil-detalle.component.html',
  styleUrl: './perfil-detalle.component.scss'
})
export class PerfilDetalleComponent implements ViewWillEnter {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly saludService = inject(SaludService);
  private readonly diarioService = inject(DiarioService);
  private readonly authStore = inject(AuthStore);
  private readonly modalCtrl = inject(ModalController);
  private readonly router = inject(Router);

  /** Datos de la sesión: se muestran mientras carga el perfil completo. */
  readonly sesion = this.authStore.usuario;
  readonly perfil = signal<PerfilUsuario | null>(null);
  readonly cargando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly cerrandoSesion = signal(false);

  /** Perfil de salud: undefined mientras carga o si falló, null si aún no existe. */
  readonly salud = signal<PerfilSalud | null | undefined>(undefined);
  readonly categoriaImc = computed(() => {
    const salud = this.salud();
    return salud?.imc ? categoriaImc(salud.imc) : null;
  });
  /** Resumen de los filtros activos, p. ej. "Vegana · Sin gluten · 2 alergias". */
  readonly filtrosSalud = computed(() => {
    const salud = this.salud();
    return salud ? resumirFiltrosSalud(salud) : '';
  });

  /** Resumen de hoy para la tarjeta "Mi diario" (null si no cargó). */
  readonly hoy = signal<ResumenDiario | null>(null);
  readonly caloriasHoy = computed(() => {
    const r = this.hoy();
    return r ? resumirCalorias(r.totalCalorias, r.metaCalorias, r.caloriasMantencion) : null;
  });

  readonly progreso = computed(() => {
    const perfil = this.perfil();
    return perfil ? progresoNivel(perfil.puntosParaSiguienteNivel) : 0;
  });

  protected readonly iconPerfil = personCircleOutline;
  protected readonly iconPuntos = starOutline;
  protected readonly iconRango = trophyOutline;
  protected readonly iconComentarios = chatbubbleOutline;
  protected readonly iconLikes = heartOutline;
  protected readonly iconEditar = createOutline;
  protected readonly iconSalir = logOutOutline;
  protected readonly iconReintentar = refreshOutline;
  protected readonly iconSalud = fitnessOutline;
  protected readonly iconDiario = bookOutline;
  protected readonly iconIr = chevronForwardOutline;

  /** Ionic mantiene viva la pestaña: refrescamos cada vez que se muestra (los puntos cambian al cocinar). */
  ionViewWillEnter(): void {
    this.cargarPerfil();
    this.cargarSalud();
    this.cargarHoy();
  }

  /** Secundario: si falla, la tarjeta muestra solo el acceso al diario. */
  cargarHoy(): void {
    const usuarioId = this.sesion()?.usuarioId;
    if (!usuarioId) return;

    this.diarioService.resumenDiario(usuarioId, aFechaLocal(new Date())).subscribe({
      next: (resumen) => this.hoy.set(resumen),
      error: (err: unknown) => {
        console.warn('No se pudo cargar el resumen de hoy', err);
        this.hoy.set(null);
      }
    });
  }

  abrirDiario(): void {
    this.router.navigate(['/tabs/perfil/diario']);
  }

  /** El perfil de salud es secundario: si falla, la tarjeta simplemente no se muestra. */
  cargarSalud(): void {
    const usuarioId = this.sesion()?.usuarioId;
    if (!usuarioId) return;

    this.saludService.obtenerPerfil(usuarioId).subscribe({
      next: (salud) => this.salud.set(salud),
      error: (err: unknown) => {
        console.warn('No se pudo cargar el perfil de salud', err);
        this.salud.set(undefined);
      }
    });
  }

  abrirSalud(): void {
    this.router.navigate(['/tabs/perfil/salud']);
  }

  refrescar(event: RefresherCustomEvent): void {
    this.cargarSalud();
    this.cargarHoy();
    this.cargarPerfil(event);
  }

  cargarPerfil(event?: RefresherCustomEvent): void {
    const usuarioId = this.sesion()?.usuarioId;
    if (!usuarioId) {
      event?.target.complete();
      return;
    }

    this.cargando.set(true);
    this.mensajeError.set(null);

    this.usuarioService.obtenerPerfil(usuarioId).subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.authStore.actualizarDatos({ nombre: perfil.nombre, puntos: perfil.puntos });
        this.cargando.set(false);
        event?.target.complete();
      },
      error: (err: unknown) => {
        this.mensajeError.set(mensajeDeError(err, 'No pudimos cargar tu perfil.'));
        this.cargando.set(false);
        event?.target.complete();
      }
    });
  }

  async editarPerfil(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: EditarPerfilComponent,
      componentProps: { nombreActual: this.perfil()?.nombre ?? this.sesion()?.nombre ?? '' }
    });
    await modal.present();

    const { data } = await modal.onWillDismiss<ResultadoEditarPerfil>();
    if (data?.actualizado) {
      this.cargarPerfil();
    }
  }

  cerrarSesion(): void {
    this.cerrandoSesion.set(true);
    this.authService.logout().subscribe({
      complete: () => {
        this.cerrandoSesion.set(false);
        this.router.navigate(['/auth/login'], { replaceUrl: true });
      }
    });
  }
}

