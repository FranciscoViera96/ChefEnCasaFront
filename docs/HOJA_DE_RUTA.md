# Hoja de ruta

El diferenciador de Chef en Casa es el **control de la despensa para reducir el desperdicio de alimentos en el hogar**.
Las funciones de salud y recetas giran alrededor de eso.

Estado: ✅ hecho · 🚧 en curso · ⏳ pendiente. "API" indica que hace falta trabajo en `chefencasa-back`.

## Etapa 5: Perfil de salud y filtros ✅
- ✅ Pantalla "Mi salud" (`/tabs/perfil/salud`):
  - Datos físicos: sexo, fecha de nacimiento, peso, altura, actividad y meta.
  - Dieta y alergias.
- ✅ IMC, metabolismo basal (Mifflin-St Jeor), calorías diarias (meta y máximo de mantención) y macros:
  - Los calcula la API.
  - El front muestra una vista previa con las mismas fórmulas.
- ✅ El listado de recetas envía el `usuarioId`: la API oculta las que no calzan con la dieta o las alergias. Un aviso indica qué filtros se aplican.
- ✅ API: campos nuevos, cálculo en el servidor, expansión de alergias por palabra completa (sin el falso positivo leche/lechuga) y unidades en plural ([chefencasa-back#1](https://github.com/FranciscoViera96/chefencasa-back/pull/1)).

## Etapa 6: Despensa+ y "Recomendados" (el diferenciador) ✅

### Recomendados: recetas según lo que tienes
- ✅ La API compara la despensa con cada receta **considerando cantidades** y calcula la cobertura (%).
  - *Puedes cocinarlas ya:* cobertura del 100 %.
  - *Te falta poco:* cobertura ≥ X %, donde **X lo define el administrador** (50 % por defecto). Ejemplo: con tomate y huevo, "Tomate con huevo y cilantro" aparece porque solo falta el cilantro.
- ✅ Prioriza las recetas que usan ingredientes por vencer. Respeta la dieta y las alergias del perfil.
- ✅ Pestaña "Para ti", con un botón para agregar a la lista de compras lo que falta (por receta o todo junto).
- ✅ Lista de compras: marcar comprado, quitar y "pasar a la despensa".
- ✅ API: `GET /Receta/recomendadas`, configuración del umbral (`/Admin/configuracion`) y endpoints de la lista de compras.
- ⏳ Pantalla de administración para cambiar el umbral (hoy se cambia con Swagger).
- ⏳ Otros criterios de orden: reputación, me gusta, cantidad de comentarios.

### Gestión de la despensa
- ✅ Secciones *Vencidos* / *Por vencer* / *El resto*, ordenadas por caducidad.
- ✅ Editar cantidad o fecha y eliminar (API + front).
- ✅ API: cocinar y evaluar faltantes ya no usan lotes vencidos.
- ⏳ Consumir a mano una parte de un lote (hoy se hace editando la cantidad).
- ⏳ API + front: marcar como "se botó" para medir el desperdicio evitado, con un panel de "alimentos salvados este mes".

## Etapa 7: Seguimiento nutricional ✅
- ✅ **Mi diario** (`/tabs/perfil/diario`):
  - Calorías del día frente a la meta y al máximo (mantención), y macros frente a sus objetivos.
  - Comidas agrupadas por tipo: desayuno, almuerzo, once, cena y snack.
  - Navegación por días, anotar a mano y quitar comidas.
- ✅ Anotar una receta desde el detalle o al terminar de cocinar. La API calcula calorías y macros desde la receta.
- ✅ **Mi progreso** (`/tabs/perfil/progreso`): calorías y peso de la semana, el mes o el año, con la meta y el máximo como referencia.
- ✅ Registrar peso: actualiza el perfil y recalcula las metas.
- ✅ API:
  - Diario, resúmenes por rango (día o mes) y peso.
  - Todo se agrupa por el **día local** del usuario: el cliente envía su fecha y hora local.
- ✅ Elegir porciones al anotar una receta (hecho en la etapa 8).
- ⏳ Buscar alimentos comunes (plátano, pan…) con calorías conocidas: ver "Ideas premium" más abajo.

## Etapa 8: App nativa y seguridad ✅
- ✅ **"¿Cuántas porciones comiste?"** al terminar de cocinar:
  - Se responde con un toque: 0, 1, 2, 3 … y "Todo" según las porciones de la receta, más el tipo de comida.
  - **0** = la cocinó pero no la comió: no se anota nada.
  - El botón "Anotar en mi diario" del detalle usa el mismo selector (sin el 0).
- ✅ Capacitor 8 con proyecto **Android**. iOS queda documentado: necesita macOS con Xcode.
- ✅ Sesión en almacenamiento seguro del teléfono (Keystore en Android, Keychain en iOS).
- ✅ **Avisos locales de vencimiento** ("Tu yogur vence mañana" / "… vence hoy", 9:00):
  - Se agrupan por día y se reprograman al entrar y al ver la despensa.
  - Al tocar un aviso se abre la despensa.
- ✅ API: **autenticación JWT real** (ver Transversal).
- ⏳ Íconos y pantalla de inicio propios, y publicar en Google Play / App Store.

## Etapa 9: Correcciones ⏳
No estaba planificada antes: se agrega para revisar los detalles que el usuario tiene anotados.
- ⏳ (lista por completar con las notas del usuario)

## Ideas premium (futuro, sin implementar)
**Registrar cualquier alimento, no solo recetas de la app.** Hoy se anota a mano con las calorías escritas por el usuario.
Opciones a evaluar, de menor a mayor complejidad:

| Opción | Cómo funcionaría | A considerar |
|---|---|---|
| Búsqueda por palabra | "plátano" → lista con calorías por porción típica ("1 plátano mediano, 105 kcal") | Necesita una base de alimentos genéricos en español. Candidatas a investigar: una tabla propia con los más comunes, USDA FoodData Central (gratuita, en inglés) y la tabla chilena de composición de alimentos. |
| Código de barras | Escanear con la cámara y traer los datos del envase | Open Food Facts es gratuita y abierta, pero su cobertura en Chile es parcial. Requiere un plugin de escáner. |
| Foto de la etiqueta | Leer la tabla nutricional con OCR | Funciona con productos sin código o que no estén en la base. Hay que validar porciones y unidades. |
| Foto del plato | Estimar el alimento y la cantidad con IA | La más cómoda y la menos precisa; costo por uso. |

- **Alimentos sin etiqueta** (fruta, pan de panadería, comida casera): se cubren con la búsqueda por palabra y porciones típicas.
- Útil en cualquier opción: recientes y favoritos para repetir con un toque.
- El modelo ya tiene `Suscripcion.EstadoPremium` para habilitarlo solo a usuarios premium.

## Transversal
- ✅ API: autenticación JWT real. Cada petición valida el token y un usuario solo accede a sus propios datos (ver análisis, sección 15).
- ⏳ Comunidad: comentarios, valoraciones y recetas destacadas (`/Receta/top`).
