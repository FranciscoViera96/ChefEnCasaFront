import { Component, OnInit, inject } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular/standalone';
import { RecordatoriosService } from '../../services/plataforma/recordatorios.service';
import { clipboardOutline, peopleOutline, personOutline, restaurantOutline, sparklesOutline } from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  templateUrl: './tabs.component.html',
  styleUrl: './tabs.component.scss'
})
export class TabsComponent implements OnInit {
  private readonly recordatorios = inject(RecordatoriosService);

  protected readonly iconRecetas = restaurantOutline;
  protected readonly iconRecomendados = sparklesOutline;
  protected readonly iconDespensa = clipboardOutline;
  protected readonly iconComunidad = peopleOutline;
  protected readonly iconPerfil = personOutline;

  /** Al entrar con sesión se reprograman los avisos de vencimiento (solo en la app nativa). */
  ngOnInit(): void {
    void this.recordatorios.sincronizar();
  }
}
