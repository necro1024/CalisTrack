# Plan de pruebas

## Base técnica
- [x] Instalar dependencias desde cero con `npm ci`.
- [x] Ejecutar verificación TypeScript.
- [x] Generar build de producción.
- [x] Ejecutar pruebas automatizadas de catálogo, filtros y ordenamiento.
- [ ] Abrir en viewport móvil y escritorio.

## Catálogo y rutinas
- [x] Confirmar 56 IDs únicos entre EX001 y EX060, con EX021, EX023, EX028 y EX042 ausentes.
- [x] Comprobar etiquetas musculares secundarias aprobadas y estado de progresión futura.
- [x] Filtrar por nombre/código, grupo principal o secundario y dificultad.
- [x] Reordenar ejercicios y comprobar que sus objetivos y descansos se conservan.
- [x] Comprobar que el manifiesto contiene 56 filas sin declarar imágenes ni licencias no verificadas.
- [ ] Probar reordenamiento y apertura de fichas en pantalla móvil.

## Persistencia
- [ ] Crear/editar/eliminar rutina y comprobar persistencia tras reiniciar.
- [x] Recuperar sesión activa con ejercicio, serie, entrada de repeticiones y deadline persistidos.
- [x] Completar un temporizador vencido durante suspensión desde su marca de tiempo y no desde el número de intervalos ejecutados.
- [x] Finalizar una sesión de forma idempotente sin duplicar historial.
- [x] Cancelar una sesión sin crear entrada de historial.
- [x] Migrar IndexedDB v1 a v2 sin perder rutinas, historial ni preferencias.
- [ ] Verificar la recuperación al cerrar/reabrir en Android instalado como PWA.

## Entrenamiento
- [ ] Registrar series y repeticiones.
- [ ] Usar ejercicio basado en tiempo.
- [ ] Pausar/reanudar/reiniciar temporizador.
- [x] Suspender y recuperar temporizadores mediante marcas de tiempo en pruebas automatizadas.
- [ ] Suspender y reabrir la app en Android; comprobar tiempo transcurrido.
- [ ] Comprobar que no hay autoavance ni sonidos no solicitados.

## PWA y offline
- [ ] Instalar en Android desde navegador compatible.
- [ ] Abrir tras instalación sin conexión.
- [ ] Consultar biblioteca e imágenes cacheadas offline.
- [ ] Actualizar versión sin dejar recursos inconsistentes.

## Accesibilidad
- [ ] Navegación por teclado.
- [ ] Etiquetas accesibles para botones e iconos.
- [ ] Foco visible y contraste suficiente.
- [ ] Controles táctiles cómodos.

## Respaldo
- [x] Exportar rutinas, historial, preferencias y sesión activa a JSON versionado.
- [x] Importar archivo válido tras mostrar el resumen y confirmar.
- [x] Rechazar JSON corrupto, versión incompatible, estructuras inválidas e IDs duplicados.
- [x] Omitir claves ya existentes y comprobar que no se sobrescriben los datos locales.
- [ ] Probar descarga/subida del archivo en Android instalado como PWA.

## Historial y estadísticas
- [x] Calcular duración desde marcas de tiempo válidas; mostrarla como no disponible si falta información consistente.
- [x] Contar series completadas, repeticiones y segundos registrados sin usar series incompletas.
- [x] Comparar tendencias solo con dos o más sesiones del mismo ejercicio y modalidad.
- [x] Consultar detalle de ejercicios y series de cada sesión.
- [ ] Revisar visualmente el historial y las estadísticas en móvil/Android.

## Pruebas de entrenamiento interactivo

- [ ] Iniciar una rutina con un ejercicio por repeticiones.
- [ ] Registrar cada serie y verificar el contador de progreso.
- [ ] Iniciar, pausar, reanudar y reiniciar un ejercicio por tiempo.
- [ ] Cambiar temporalmente de aplicación y verificar que el tiempo restante se calcula desde la hora del dispositivo al regresar.
- [ ] Iniciar, pausar, reanudar y terminar anticipadamente un descanso.
- [ ] Confirmar que no se avanza automáticamente al siguiente ejercicio.
- [ ] Finalizar la rutina y comprobar que la sesión aparece en Progreso.
- [ ] Finalizar anticipadamente y comprobar que solo se guardan las series registradas.
- [ ] Recargar la aplicación y comprobar que el historial sigue disponible.
- [ ] Repetir las pruebas en Android instalado como PWA.

## Validación de etapa 7 — 12 de diciembre de 2026

### Validado en esta revisión
- [x] `npm ci` terminó correctamente y reinstaló el árbol declarado por el lockfile (369 paquetes añadidos).
- [x] `npm run typecheck` terminó sin errores.
- [x] `npm run build` terminó; Workbox generó el service worker y precacheó 106 archivos (incluye el shell y los recursos locales disponibles).
- [x] `npm test`: 8 archivos y 37 pruebas pasaron. Las pruebas cubren catálogo, filtros, medios, orden, persistencia/recuperación de sesiones, historial/estadísticas y respaldos/importación con claves existentes.
- [x] Revisión estática de navegación: el menú identifica la página actual con `aria-current`; los iconos interactivos tienen nombre accesible; el diálogo de ficha maneja Escape y Tab; las ilustraciones usan texto alternativo; los errores y estados usan regiones `alert`/`status`.
- [x] Se añadió un mínimo CSS de 44 px a botones y controles de formulario y se reforzaron los tonos de texto secundario; se mantiene el indicador textual de estados y el foco `:focus-visible` ya existente.
- [x] El manifiesto local tiene 36 ejercicios con medios revisados y la aplicación muestra un estado explícito de recurso pendiente para ejercicios sin ilustración. No se agregaron ni sustituyeron imágenes.
- [x] La configuración de PWA usa `generateSW`, `navigateFallback` y `autoUpdate`. El build confirma la generación del service worker y su precache; esto no demuestra instalación/offline real en un navegador instalado.

### Pendiente de prueba manual
- [ ] Recorrer la aplicación en viewport móvil y escritorio, revisar overflow en retrato/paisaje y medir los controles en dispositivo.
- [ ] Navegar todos los flujos con teclado y lector de pantalla; confirmar contraste visual de cada pantalla, diálogo y estado dinámico.
- [ ] Completar los flujos de creación/edición/duplicación/eliminación de rutinas, entrenamiento por repeticiones y tiempo, pausa/descanso, recuperación, finalización/cancelación, historial, estadísticas y descarga/importación desde la UI.
- [ ] Instalar desde Chrome en Android; desconectar la red tras la primera carga; abrir fichas e imágenes locales; cerrar/reabrir o suspender; y verificar actualización de PWA sin perder datos locales.
- [ ] Confirmar el comportamiento de descarga/subida del respaldo en Chrome para Android.

Estas comprobaciones requieren una sesión de navegador accesible y, para instalación, suspensión, conectividad Android y cambios de orientación del dispositivo, un Android real. El intento de abrir el servidor local en Edge no llegó a la aplicación en esta sesión; por eso no se marcaron como realizadas las validaciones visuales ni los flujos manuales.

### Dependencias y auditoría
- `npm ci` informó tres vulnerabilidades moderadas en el árbol instalado y una advertencia de obsolescencia para `glob@11.1.0`, dependiente transitivamente de `workbox-build` vía `vite-plugin-pwa`.
- `npm audit` en línea no pudo consultar `registry.npmjs.org` por fallo DNS. `npm audit --offline` no encontró avisos en la caché local; este resultado no sustituye una auditoría actualizada.
- No se ejecutó `npm audit fix` ni se cambió ninguna dependencia: sin el detalle del aviso y la disponibilidad del registro no se puede justificar que una actualización sea segura y compatible.
