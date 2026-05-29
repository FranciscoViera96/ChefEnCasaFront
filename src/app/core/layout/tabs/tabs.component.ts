import { Component } from '@angular/core';
import { addIcons } from 'ionicons';
import { restaurantOutline, clipboardOutline, peopleOutline, personOutline } from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  standalone: false, // Ojo aquí, debe ser false si usas TabsModule
  templateUrl: './tabs.component.html',
  styleUrls: ['./tabs.component.scss']
})
export class TabsComponent {
  //constructor() {
  //  addIcons({ restaurantOutline, clipboardOutline, peopleOutline, personOutline });
  //}
  constructor() {
    addIcons({
      'restaurant-outline': restaurantOutline,
      'clipboard-outline': clipboardOutline,
      'people-outline': peopleOutline,
      'person-outline': personOutline
    });
  }
}
