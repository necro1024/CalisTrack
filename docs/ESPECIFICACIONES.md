# Especificaciones funcionales

## Aprobado
- Uso personal, interfaz en español y orientación Android.
- PWA instalable; no requiere Play Store.
- Sin cuentas, backend, pagos ni sincronización cloud.
- Datos almacenados localmente en el dispositivo.
- Operación offline tras instalar y almacenar los recursos necesarios.
- Tema oscuro: negro con detalles blancos; evitar rojo como color de marca.
- Navegación: Inicio, Rutinas, Biblioteca, Progreso y Más.
- Rutinas editables, duplicables y construidas desde la biblioteca oficial.
- Sesión: un ejercicio a la vez; avance manual; registro de series/repeticiones o tiempo; descanso controlable.
- El temporizador debe recuperar el tiempo correcto tras suspensión, sin depender de que JavaScript permanezca activo.
- Sin autoavance, sonidos ni interrupción intencional de música externa por defecto.
- Historial de entrenamientos y comparación de resultados.
- Exportación e importación de respaldos locales.
- Biblioteca oficial de 56 ejercicios; revisar catálogo.
- Demostraciones 2D, estilos variados permitidos.

## No aprobado / pendiente
- Calendario o planificación semanal.
- Ejercicios personalizados.
- Visualizaciones adicionales o métricas más allá de los totales registrados y comparaciones descriptivas implementados.

## Decisiones aprobadas para historial y respaldos
- Historial con duración transcurrida derivada de inicio/finalización y detalle de las series realmente registradas.
- Totales de sesiones, series completadas, repeticiones y segundos cronometrados; comparaciones por ejercicio solo con al menos dos sesiones comparables.
- Respaldo JSON versionado local con rutinas, historial, preferencias y sesión activa.
- Importación validada, con resumen y confirmación, aditiva y sin sobrescribir ni borrar registros existentes; las claves duplicadas se omiten.

## Criterios de aceptación generales
- La aplicación no depende de red para consultar datos ya almacenados.
- Los cambios sobreviven al cierre y reapertura de la aplicación.
- La interfaz funciona en pantallas móviles y escritorio.
- Las operaciones destructivas solicitan confirmación.
- El usuario puede comprender qué datos se guardan localmente y cómo respaldarlos.
