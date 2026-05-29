import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface Receta {
  recetaId: number;
  titulo: string;
  imagenUrl?: string;
  tiempoMinutos: number;
  esVegano?: boolean;
  esVegetariano?: boolean;
  esSinGluten?: boolean;
  esSinLacteos?: boolean;
}

export interface IngredienteReceta {
  ingredienteId: number;
  nombre: string;
  imagenUrl?: string;
  cantidad: number;
  unidadMedida: string;
}

export interface RecetaDetalle extends Receta {
  resumen?: string;
  instrucciones?: string;
  porciones?: number;
  calorias?: number;
  carbohidratos?: number;
  proteinas?: number;
  grasas?: number;
  ingredientes: IngredienteReceta[];
}

export interface RespuestaPaginada<T> {
  data: T[];
  totalPaginas: number;
  paginaActual: number;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class RecetaService {
  private apiUrl = `${environment.apiUrl}/Receta`;

  constructor(private http: HttpClient) { }

  // Recibe la página, tamaño y el texto. Por defecto trae la pag 1 de 20.
  obtenerRecetas(pagina: number = 1, tamanoPagina: number = 20, busqueda: string = ''): Observable<RespuestaPaginada<Receta>> {
    let params = new HttpParams()
      .set('pagina', pagina.toString())
      .set('tamañoPagina', tamanoPagina.toString()); // Ojo, tu Swagger usa 'ñ' en tamañoPagina

    if (busqueda && busqueda.trim() !== '') {
      params = params.set('busqueda', busqueda);
    }

    return this.http.get<RespuestaPaginada<Receta>>(this.apiUrl, { params });
  }

  // Trae el detalle completo de una receta (ingredientes + instrucciones)
  obtenerPorId(id: number): Observable<RecetaDetalle> {
    return this.http.get<RecetaDetalle>(`${this.apiUrl}/${id}`);
  }
}
