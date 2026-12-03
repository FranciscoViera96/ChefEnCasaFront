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

## Etapa 6: Despensa+ y "Recomendados" (el diferenciador)

### Recomendados: recetas según lo que tienes
Es la funcionalidad estrella del proyecto original.
- Compara la despensa con cada receta **considerando cantidades** y calcula un porcentaje de cobertura:
  - *Tienes todo:* cobertura del 100 %.
  - *Te falta poco:* cobertura ≥ X %, donde **X lo define el administrador**. Ejemplo: con tomate y huevo, "Tomate con huevo y cilantro" aparece porque solo falta el cilantro.
- Un botón **"Agregar faltantes a la lista de compras"** genera la lista para las recetas a las que les falta poco.
- **Prioriza lo que vence antes**, para reducir el desperdicio.
- Más adelante, otros criterios de orden: reputación, me gusta, cantidad de comentarios.

Trabajo en la API ⏳:
- Endpoint `GET /Receta/recomendadas?usuarioId=` que devuelva, por receta, la cobertura (%), los faltantes con cantidad y si usa ingredientes por vencer. Debe respetar los filtros de salud.
- Parámetro configurable del umbral (tabla de configuración o `appsettings`) y un endpoint de administración para cambiarlo.
- `GET /ListaCompra/{usuarioId}`: hoy solo existe `POST /ListaCompra/agregar-faltantes`.

Front ⏳: pestaña o sección "Recomendados" con grupos *Puedes cocinarlas* / *Te falta poco*, el detalle de faltantes y la pantalla de lista de compras.

### Gestión de la despensa
- ⏳ Front: sección "Por vencer" al inicio, orden por caducidad y agrupar por categoría.
- ⏳ API + front: editar cantidad o fecha, consumir a mano y eliminar.
- ⏳ API + front: marcar como "se botó" para medir el desperdicio evitado, con un panel de "alimentos salvados este mes".
- ⏳ API: no consumir lotes vencidos al cocinar, o avisar (ver análisis, sección 11).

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
