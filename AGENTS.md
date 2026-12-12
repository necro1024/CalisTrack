# CalisTrack — reglas permanentes para agentes

## Antes de modificar
- Leer `README.md`, `PLANS.md` y todos los documentos relevantes de `docs/`.
- No inventar requisitos ni cerrar decisiones marcadas como pendientes.
- Si una decisión pendiente bloquea el trabajo, preguntar al usuario y explicar por qué.
- Mantener separados los requisitos aprobados, las propuestas y los pendientes.

## Producto aprobado
- Aplicación personal para Android, entregada como PWA instalable.
- Interfaz en español y tema oscuro negro con detalles blancos; no usar rojo como color de marca.
- Local-first: sin cuentas, backend, servicios de pago ni sincronización en la nube.
- Datos persistidos en el dispositivo; se requiere exportación e importación de copias de seguridad.
- Debe funcionar sin conexión después de instalarse y cargar los recursos necesarios.
- Navegación principal: Inicio, Rutinas, Biblioteca, Progreso y Más.
- La biblioteca aprobada contiene 56 ejercicios únicos. Revisar `docs/BIBLIOTECA_EJERCICIOS.md`.
- Demostraciones visuales 2D; se permite variedad de estilos. Priorizar claridad técnica y licencias compatibles.

## Seguridad y calidad
- No presentar movimientos avanzados como adecuados para principiantes por defecto.
- Mostrar instrucciones, errores frecuentes y variantes seguras por ejercicio.
- No incorporar imágenes sin comprobar correspondencia técnica, licencia y atribución.
- No cargar recursos visuales remotos en tiempo de ejecución: los recursos aprobados deben estar en `assets/`.
- No borrar datos locales durante migraciones; versionar el esquema de IndexedDB.
- Añadir pruebas a la lógica de persistencia, temporizadores, registro y exportación/importación.
- Mantener accesibilidad: controles etiquetados, foco visible, contraste suficiente y objetivos táctiles cómodos.

## Flujo de trabajo
- Trabajar por etapas pequeñas y verificables.
- Ejecutar `npm run typecheck` y `npm run build` después de cambios relevantes.
- No afirmar que una prueba pasó si no se ejecutó.
- No publicar en GitHub Pages ni cambiar configuración del repositorio sin autorización explícita.
