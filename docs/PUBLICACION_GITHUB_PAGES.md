# Preparación para GitHub Pages

El sitio de proyecto se compila con la base `/CalisTrack/`. En desarrollo Vite conserva `/` para que `npm run dev` siga usando la raíz local.

## Rutas de publicación

- Vite antepone `/CalisTrack/` a los bundles, la hoja de estilos, el manifiesto web y el icono.
- Las imágenes aprobadas usan rutas relativas (`./assets/exercises/...`), que resuelven bajo la carpeta del proyecto.
- `start_url` y `scope` del manifiesto quedan relativos al manifiesto en esa carpeta.
- El service worker se genera bajo el scope de la aplicación y Workbox incluye `index.html`, el manifiesto, el shell y las imágenes locales.

## Publicación manual después de la aprobación

1. Tras aprobar y subir los cambios, en el repositorio abre **Settings → Pages** y selecciona **GitHub Actions** como fuente.
2. En **Actions**, ejecuta manualmente `Deploy CalisTrack to GitHub Pages` con **Run workflow**.
3. El workflow instala desde `package-lock.json`, ejecuta typecheck y pruebas, compila `dist/`, carga el artefacto y lo despliega a Pages.

El workflow solo tiene el disparador `workflow_dispatch`: un push a `main` no despliega por sí mismo. Este archivo no activa Pages ni inicia un despliegue. La publicación requiere que Pages esté configurado y que alguien ejecute explícitamente el workflow.
