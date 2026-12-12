# CalisTrack

Aplicación personal de entrenamiento, local-first y en español, diseñada para Android como PWA instalable. Conserva el tema oscuro y no requiere cuentas, backend ni sincronización en la nube.

## Estado actual

La raíz del proyecto contiene la versión activa. Incluye navegación adaptable entre Inicio, Rutinas, Biblioteca, Progreso y Más; tema oscuro; IndexedDB versionada; configuración PWA; catálogo de 56 ejercicios; administración local de rutinas; sesión recuperable; historial detallado; estadísticas derivadas de sesiones reales; y respaldos JSON locales.

La biblioteca incluye fichas locales para los 56 ejercicios: dificultad, equipamiento, indicaciones, errores frecuentes, variantes seguras y referencias técnicas. Permite buscar y filtrar por grupo muscular (incluidas las etiquetas secundarias aprobadas) y dificultad. Los movimientos avanzados se identifican como progresiones futuras. Hay recursos visuales locales revisados para 36 ejercicios; los otros 20 siguen pendientes cuando no se ha confirmado correspondencia técnica suficiente. El estado, la procedencia, la licencia y la atribución se registran en `docs/RECURSOS_VISUALES.csv`.

Las rutinas se pueden crear, editar, duplicar, eliminar y guardar localmente. Se pueden añadir, configurar y reordenar ejercicios; cada ficha se puede abrir desde la biblioteca o desde una rutina. El orden se guarda en el campo `order` existente y no requiere cambiar el esquema de IndexedDB.

La sesión presenta un ejercicio a la vez, registra series por repeticiones o tiempo, ofrece temporizador y descanso controlables y requiere avance manual. La sesión activa, incluidos el ejercicio, la serie, las repeticiones y los deadlines de temporizador, se guarda localmente y se recupera al volver a abrir la PWA. “Finalizar sesión” guarda las series registradas en el historial; “Cancelar sesión” elimina el estado activo sin crear una entrada.

Progreso muestra el historial con duración transcurrida y detalle por ejercicio/serie. Los totales y comparaciones solo usan resultados almacenados y las comparaciones aparecen cuando existe más de una sesión para ese ejercicio. En Más se puede exportar e importar un JSON versionado con los datos locales; la importación valida y confirma el contenido, agrega claves nuevas y omite duplicados sin modificar ni borrar registros existentes.

IndexedDB v2 añade un almacén para la sesión activa. La actualización conserva rutinas, historial y preferencias existentes.

## Requisitos

- Node.js LTS
- npm

## Desarrollo y validación

Instala las dependencias fijadas en `package-lock.json` y ejecuta la aplicación:

```bash
npm ci
npm run dev
```

Verifica tipos, genera la compilación de producción o sirve esa compilación localmente:

```bash
npm run typecheck
npm run build
npm test
npm run preview
```

## Arquitectura

- React + TypeScript + Vite.
- IndexedDB mediante `idb` para rutinas, sesión activa, historial y preferencias.
- PWA mediante `vite-plugin-pwa`; el service worker se configura para cachear la compilación y permitir navegación offline.
- Lucide React para iconografía.

La instalación, actualización y funcionamiento offline en Android aún requieren validación manual. Los recursos incorporados viven en `public/assets/exercises/` y se precargan con la PWA. Las ilustraciones originadas con IA se revisaron visualmente frente a las fichas, pero no tienen validación profesional de un entrenador; el contenido de las instrucciones locales sigue siendo la referencia técnica.

## Pendiente

Pendiente: localizar recursos visuales 2D verificables para 20 fichas, y completar pruebas manuales de persistencia, accesibilidad e instalación/uso offline en Android.

Queda pendiente la validación manual en Android del historial, las copias y el funcionamiento offline. El calendario, los ejercicios personalizados y las visualizaciones adicionales siguen pendientes; consultar `PLANS.md`.

## Documentación

Antes de desarrollar, consulta `AGENTS.md`, `PLANS.md` y los documentos de `docs/`, especialmente `docs/BIBLIOTECA_EJERCICIOS.md`, `docs/ESPECIFICACIONES.md` y `docs/PRUEBAS.md`.
