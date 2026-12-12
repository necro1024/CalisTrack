# Plan de desarrollo de CalisTrack

## Estado

La carpeta raíz es la fuente activa del proyecto. `CalisTrack/` contiene una copia antigua y no forma parte del trabajo de estas etapas.

Las solicitudes actuales usan una numeración propia: la etapa 3 completó fichas y gestión de rutinas, y la etapa 4 fortalece la sesión activa. Las secciones numeradas más abajo conservan la secuencia original del plan.

- [x] Arquitectura React + TypeScript + Vite + IndexedDB + PWA aprobada.
- [x] Dirección visual oscura y navegación principal aprobadas.
- [x] Catálogo maestro de 56 ejercicios incluido y único.
- [x] Búsqueda y filtro por categoría de la biblioteca.
- [x] Administración local de rutinas: crear, editar, duplicar, eliminar y guardar ejercicios configurados.
- [x] Sesión inicial con un ejercicio a la vez, registro de series, temporizadores, descanso y avance manual.
- [x] Guardado local de sesiones finalizadas e historial básico.
- [x] Instalación reproducible con `npm ci`, typecheck, compilación y pruebas automatizadas de catálogo, filtros y ordenamiento.
- [x] Fichas estructuradas para los 56 ejercicios con dificultad, equipamiento, instrucciones, errores frecuentes, variantes seguras y referencias técnicas.
- [x] Filtros por grupo muscular (incluidas etiquetas secundarias aprobadas) y dificultad; consulta de fichas desde Biblioteca y Rutinas.
- [x] Reordenamiento de ejercicios conservando `order` en IndexedDB y compatibilidad con datos existentes.
- [x] Manifiesto visual con filas para los 56 IDs y recursos locales revisados para 36 ejercicios; 20 permanecen pendientes por correspondencia técnica aún no verificada.
- [x] Recuperación de sesión activa, temporizadores por marcas de tiempo, guardado atómico al finalizar y cancelación diferenciada.
- [x] Migración aditiva a IndexedDB v2 y pruebas automatizadas de recuperación, temporizadores, persistencia, finalización y conservación del historial.
- [x] Historial detallado con duración transcurrida y resultados por serie; estadísticas agregadas y comparaciones por ejercicio basadas en datos registrados.
- [x] Respaldo local JSON versionado con validación previa e importación aditiva; los registros existentes se conservan y las claves duplicadas se omiten.
- [ ] Validar comportamiento de rutinas, sesión, accesibilidad, instalación PWA y uso offline en Android.

La instalación limpia, las pruebas automatizadas, el typecheck y el build están ejecutados. La existencia de configuración PWA no equivale a una validación manual de instalación u offline.

## Etapa 0 — Base técnica (completada como base; validación móvil pendiente)
- Proyecto Vite con React y TypeScript.
- Navegación principal adaptable a móvil.
- Tema oscuro base.
- IndexedDB versionada mediante `idb`.
- Configuración PWA y caché de archivos compilados.
- Documentación inicial y reglas para agentes.

## Etapa 1 — Biblioteca y rutinas (implementada; recursos visuales pendientes)
- Modelar las 56 fichas con IDs estables.
- Filtros por categoría y dificultad implementados; filtro por equipamiento pendiente.
- Detalle de ejercicio con instrucciones, errores comunes, variantes y demostraciones locales revisadas para 36 ejercicios; las fichas sin recurso mantienen un aviso pendiente.
- Metadatos de autor/distribuidor, URL fuente, licencia, atribución y estado de revisión registrados para recursos incorporados; completar solo las filas pendientes al verificar nuevos recursos.
- Situación real: las 56 fichas locales incluyen dificultad, equipamiento aprobado, pasos, errores frecuentes y variantes seguras. Las cuatro etiquetas secundarias coinciden con el catálogo oficial. El manifiesto visual conserva una fila por ejercicio; 36 filas documentan recursos locales con fuente/licencia y 20 están pendientes con el motivo registrado.

## Etapa 2 — Rutinas y sesión inicial (gestión implementada; validación manual pendiente)
- Crear, editar, duplicar y eliminar rutinas.
- Añadir ejercicios desde biblioteca, ordenar y ajustar objetivos y descansos.
- Validar datos y conservar cambios en IndexedDB.
- Iniciar una rutina guardada y mostrar un ejercicio a la vez.
- Registrar series por repeticiones o tiempo; controlar temporizador, descanso y avance manual.
- Guardar sesiones finalizadas en IndexedDB y mostrar historial básico.
- Situación real: la administración, configuración, ordenamiento, persistencia, sesión e historial inicial están en el código. El orden se conserva con el campo existente en IndexedDB v1; no se borra ni transforma el resto de registros. Hay pruebas automatizadas para el algoritmo y compatibilidad con listas antiguas sin `order`. La persistencia de la sesión activa se completó en la etapa 4 solicitada.

## Etapa 3 — Sesión activa (persistencia implementada; validación Android pendiente)
- [x] Mostrar un ejercicio a la vez y mantener avance manual, sin autoavance.
- [x] Registrar series y repeticiones o tiempo; conservar la serie y el campo de repeticiones actual.
- [x] Controlar temporizador de ejercicio y descanso; calcular vencimientos con deadlines persistidos.
- [x] Recuperar la sesión al reabrir y diferenciar finalizar de cancelar.
- [x] No reproducir sonidos ni interrumpir música de otras aplicaciones.
- [ ] Validar suspensión/reanudación en dispositivos Android.

## Etapa 4 solicitada — Persistencia y recuperación (implementada)
- La solicitud actual denomina etapa 4 al fortalecimiento de la sesión y persistencia, cubierto arriba.
- La solicitud actual denomina etapa 5 a historial, estadísticas y respaldos, implementados en las secciones originales de etapas 4 y 5.

## Etapa 4 — Historial y progreso comparativo (implementada; validación móvil pendiente)
- [x] Consultar sesiones finalizadas, duración transcurrida y detalle de resultados.
- [x] Mostrar totales de sesiones, series, repeticiones y segundos cronometrados.
- [x] Comparar valores agregados del mismo ejercicio y modalidad en dos o más sesiones.
- [ ] Validar lectura y accesibilidad del historial en Android.

## Etapa 5 — Respaldo y publicación (respaldo implementado; publicación fuera de alcance)
- [x] Exportar todos los almacenes locales a un JSON versionado.
- [x] Validar estructura antes de importar y mostrar un resumen antes de confirmar.
- [x] Importar solo claves nuevas en una transacción; mantener datos existentes y omitir conflictos.
- [ ] Probar instalación, actualización, caché y funcionamiento offline.
- [ ] Medir el peso real de recursos multimedia.
- Publicar solo después de aprobación del usuario.

## Decisiones pendientes que no deben asumirse
- Si las rutinas tendrán calendario/planificación semanal además de ejecución libre.
- Si se permitirán ejercicios personalizados creados por el usuario.
- Alcance de métricas o gráficos futuros más allá de los totales y comparaciones descriptivas actuales.


## Validación pendiente en dispositivo

- [x] Instalar desde cero con `npm ci` y confirmar la instalación reproducible.
- [x] Ejecutar `npm run typecheck` y `npm run build`.
- [x] Ejecutar pruebas automatizadas del catálogo, filtros, manifiesto visual y ordenamiento.
- [x] Probar persistencia, recuperación tras recarga, temporizadores, descanso, cancelación/finalización e idempotencia mediante pruebas automatizadas.
- [ ] Probar la interfaz de recuperación y persistencia en navegador/Android.
- [ ] Probar suspensión/reanudación en Android; los tiempos se calculan desde marcas de tiempo del dispositivo, pero falta validar ese comportamiento en el dispositivo.
- [ ] Completar pruebas manuales de accesibilidad y funcionamiento offline definidas en `docs/PRUEBAS.md`.

## Fuera del alcance aprobado actualmente

La validación manual en Android y el alcance de visualizaciones estadísticas futuras se mantienen pendientes. La política de importación aprobada conserva datos locales y omite las claves duplicadas. El calendario semanal y los ejercicios personalizados siguen pendientes y no deben asumirse. La publicación en GitHub Pages requiere autorización explícita.
