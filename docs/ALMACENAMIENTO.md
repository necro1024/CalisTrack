# Almacenamiento local y PWA

## Tecnología aprobada
- IndexedDB para rutinas, historial y configuración.
- `idb` como envoltorio tipado para IndexedDB.
- Service Worker para cachear el shell de la aplicación y recursos locales.

## Principios
- No enviar datos personales a servidores.
- Versionar el esquema de IndexedDB y diseñar migraciones no destructivas.
- Guardar imágenes y demostraciones aprobadas dentro de `assets/`.
- No depender de URLs externas para mostrar ejercicios.
- Validar archivos de respaldo antes de importar.
- Mostrar el resumen y solicitar confirmación antes de importar; conservar y omitir claves existentes.

## Modelo inicial
- `routines`: rutinas creadas por el usuario.
- `workouts`: sesiones completadas.
- `settings`: preferencias locales.

Las rutinas ya guardan el orden de sus ejercicios mediante el campo `order`. El reordenamiento utiliza ese campo existente y no requiere cambiar `DB_VERSION` ni transformar los registros guardados.

## Migración de IndexedDB v1 a v2

La versión 2 añade el almacén `activeWorkouts`, con una única entrada `current` que contiene una instantánea local de la rutina, el ejercicio y serie actuales, resultados registrados, repeticiones en edición y temporizador. La migración crea únicamente ese almacén si no existe; no borra, renombra ni reescribe `routines`, `workouts` o `settings`. El historial finalizado conserva sus claves e índices existentes.

Los deadlines de los temporizadores se guardan como marcas de tiempo del dispositivo. Al recuperar la sesión, la aplicación calcula vencimientos desde esos deadlines, actualiza una serie o descanso vencido como máximo una vez y mantiene el avance manual al siguiente ejercicio. Cada actualización aumenta `revision`; se rechazan escrituras antiguas de otra pestaña y una sesión ya finalizada no se puede volver a guardar como activa. Finalizar escribe el historial y elimina la sesión activa en una sola transacción. Cancelar elimina únicamente el borrador activo.

## Copias locales

El respaldo usa JSON con `format: "calistrack-backup"` y `version: 1`. Contiene rutinas, sesiones finalizadas, preferencias y la sesión activa, junto con la fecha de exportación. La importación valida el formato, las fechas, las estructuras y la unicidad de claves antes de escribir. Muestra cantidades antes de solicitar confirmación.

La importación es aditiva y transaccional: agrega solo claves que aún no existen; conserva intactos los registros locales y omite duplicados. No elimina registros. No se requiere una nueva versión de IndexedDB: al abrir la app, el esquema anterior v1 se migra de forma aditiva a v2 antes de exportar o importar.
