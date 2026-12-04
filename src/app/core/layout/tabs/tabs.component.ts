import { Component } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular/standalone';
import { clipboardOutline, peopleOutline, personOutline, restaurantOutline, sparklesOutline } from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  templateUrl: './tabs.component.html',
  styleUrl: './tabs.component.scss'
})
export class TabsComponent {
  protected readonly iconRecetas = restaurantOutline;
  protected readonly iconRecomendados = sparklesOutline;
  protected readonly iconDespensa = clipboardOutline;
  protected readonly iconComunidad = peopleOutline;
  protected readonly iconPerfil = personOutline;
}
