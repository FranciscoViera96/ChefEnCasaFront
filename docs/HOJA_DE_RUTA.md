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
- ✅ Anotar una receta: botón "Anotar 1 porción en mi diario" en el detalle y opción al terminar de cocinar. La API calcula calorías y macros desde la receta.
- ✅ **Mi progreso** (`/tabs/perfil/progreso`): calorías y peso de la semana, el mes o el año, con la meta y el máximo como referencia.
- ✅ Registrar peso: actualiza el perfil y recalcula las metas.
- ✅ API:
  - Diario, resúmenes por rango (día o mes) y peso.
  - Todo se agrupa por el **día local** del usuario: el cliente envía su fecha y hora local.
- ⏳ Elegir porciones al anotar una receta (hoy es 1; la API ya acepta `porciones`).
- ⏳ Buscar alimentos comunes (plátano, pan…) con calorías conocidas, para no escribirlas a mano.

## Etapa 8: App nativa
- ⏳ Capacitor (Android e iOS).
- ⏳ Sesión en almacenamiento seguro.
- ⏳ **Notificaciones locales de vencimiento** ("Tu yogur vence mañana").

## Transversal
- ⏳ API: autenticación JWT real. Hoy el `usuarioId` lo envía el cliente y ningún endpoint valida el token (ver análisis, secciones 9 y 10).
- ⏳ Comunidad: comentarios, valoraciones y recetas destacadas (`/Receta/top`).
