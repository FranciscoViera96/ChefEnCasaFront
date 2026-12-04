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

## Etapa 7: Seguimiento nutricional
- ⏳ Registrar comidas: automático al completar una receta (calorías por porción) o a mano.
- ⏳ Panel del día: calorías consumidas frente a la meta y al máximo, y macros.
- ⏳ Gráficos semanales, mensuales y anuales de calorías y peso.
- ⏳ API:
  - Resúmenes por rango de fechas, calculados en la **hora local** del usuario (hoy el resumen diario usa el día UTC).
  - Endpoint del historial de peso: la tabla `HistorialPeso` existe, pero no tiene endpoint.

## Etapa 8: App nativa
- ⏳ Capacitor (Android e iOS).
- ⏳ Sesión en almacenamiento seguro.
- ⏳ **Notificaciones locales de vencimiento** ("Tu yogur vence mañana").

## Transversal
- ⏳ API: autenticación JWT real. Hoy el `usuarioId` lo envía el cliente y ningún endpoint valida el token (ver análisis, secciones 9 y 10).
- ⏳ Comunidad: comentarios, valoraciones y recetas destacadas (`/Receta/top`).
