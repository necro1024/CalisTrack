# Implementación — Etapa 1: catálogo y rutinas

## Incluido
- Catálogo maestro de 56 ejercicios con sus identificadores y categorías aprobados.
- Búsqueda por nombre o código y filtro por categoría.
- Fichas locales con dificultad, equipamiento aprobado, indicaciones, errores frecuentes, variantes seguras y referencias técnicas.
- Etiquetas secundarias aprobadas para EX013, EX014, EX016 y EX017.
- Filtros por dificultad y grupos secundarios; apertura de fichas desde Biblioteca y Rutinas.
- Manifiesto preparado para los 56 recursos visuales.
- Creación, edición, duplicación y eliminación de rutinas.
- Selección de ejercicios desde el catálogo.
- Configuración editable por ejercicio: modalidad, series, repeticiones o segundos y descanso.
- Persistencia local de rutinas mediante IndexedDB.
- Resumen de cantidad de rutinas y ejercicios configurados en Inicio.

## Decisiones respetadas
- No hay cuenta, backend ni sincronización en la nube.
- Los datos de rutinas permanecen en el dispositivo.
- No se incorporaron imágenes: cada recurso debe revisarse por correspondencia técnica, origen, licencia y atribución.
- Los ejercicios avanzados se identifican como progresiones futuras y cuentan con variantes de menor dificultad.
- La configuración de objetivos en las rutinas continúa siendo manual.

## Pruebas manuales pendientes
1. Crear una rutina con nombre y descripción opcional.
2. Añadir ejercicios de más de una categoría.
3. Cambiar modalidad de repeticiones a tiempo y comprobar que cambia el campo objetivo.
4. Editar series, objetivo y descanso.
5. Guardar, recargar la página y comprobar persistencia.
6. Editar una rutina existente y verificar que no se crea una copia accidental.
7. Duplicar una rutina y comprobar que tiene identificador independiente.
8. Eliminar una rutina y comprobar que desaparece de la lista.
9. Buscar ejercicios por nombre y por código; filtrar por categoría.
10. Probar la interfaz en una pantalla móvil.

## Estado de validación
La instalación limpia, typecheck, build y pruebas automatizadas están verificados. Las pruebas manuales de la interfaz móvil y las imágenes siguen pendientes.
