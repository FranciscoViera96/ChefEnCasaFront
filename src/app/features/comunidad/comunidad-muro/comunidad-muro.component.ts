import { Component } from '@angular/core';
import { IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { peopleOutline } from 'ionicons/icons';

/** Muro de la comunidad. TODO: valoraciones, comentarios y reportes (ComunidadController). */
@Component({
  selector: 'app-comunidad-muro',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon],
  templateUrl: './comunidad-muro.component.html',
  styleUrl: './comunidad-muro.component.scss'
})
export class ComunidadMuroComponent {
  protected readonly iconComunidad = peopleOutline;
}
