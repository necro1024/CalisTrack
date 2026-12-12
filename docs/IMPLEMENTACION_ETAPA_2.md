# Implementación — Etapa 2: entrenamiento interactivo

## Alcance implementado

- Inicio de sesión desde una rutina guardada.
- Presentación de un ejercicio a la vez.
- Registro manual de repeticiones por serie.
- Temporizador para ejercicios configurados por tiempo.
- Pausa y reanudación basadas en marcas de tiempo del dispositivo, para reducir deriva cuando la pestaña queda suspendida.
- Temporizador de descanso entre series, con pausa, reanudación y finalización manual.
- Avance manual entre ejercicios. No se avanza automáticamente al siguiente ejercicio.
- Finalización anticipada: guarda únicamente las series que ya se registraron.
- Persistencia de sesiones en el almacén `workouts` de IndexedDB.
- Historial detallado con fecha, rutina, duración transcurrida y resultados por serie.
- Totales estadísticos y comparaciones descriptivas por ejercicio cuando existen al menos dos sesiones con medidas de la misma modalidad.
- Copias JSON locales versionadas para rutinas, sesiones, preferencias y sesión activa; importación aditiva validada que conserva valores locales en conflictos.
- Reordenamiento de ejercicios de una rutina, persistido en el campo `order` ya existente.
- Consulta de fichas técnicas desde la lista seleccionada y desde el buscador de ejercicios de rutinas.
- Recuperación de sesión activa desde IndexedDB v2 después de recargar o volver a abrir la PWA.
- Persistencia de ejercicio/serie actual, entrada de repeticiones, resultados y deadline de temporizador.
- Finalización atómica e idempotente; cancelación separada que no escribe historial.

## Datos guardados

Cada sesión guarda identificador, identificador y nombre de la rutina, fecha de inicio, fecha de finalización y resultados agrupados por identificador de ejercicio. Cada resultado registra número de serie y repeticiones o segundos completados.

## Pendiente de validación

Typecheck, compilación de producción, instalación limpia y pruebas automatizadas de recuperación, reloj, migración y finalización están verificados. Las pruebas manuales pendientes incluyen suspensión/reanudación en Android y revisión de persistencia al cerrar/reabrir la PWA.

## Limitaciones actuales

- Las estadísticas describen solo valores guardados; no representan cargas, esfuerzo ni calidad técnica que la aplicación no registra.
- Los datos se guardan localmente en IndexedDB v2. No hay sincronización entre dispositivos ni servicio remoto de respaldo.
- No se incluyen demostraciones visuales todavía. Las fichas textuales ya incluyen referencias y las imágenes solo se mostrarán después de revisar su correspondencia, licencia y atribución.
