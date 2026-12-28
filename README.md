# aabadmo4.github.io

Portfolio personal de **Adan Nahir Abad Mora** · técnico de sistemas electrónicos de seguridad en Zaragoza.

🌐 https://aabadmo4.github.io

Sitio estático: HTML, CSS y módulos ES, sin dependencias en el navegador.
El único paso de build genera la sección «Publicaciones» desde archivos Markdown.

## Estructura

La raíz es el repositorio: contenido, herramientas y configuración.
Lo que se publica está entero en `site/`, que GitHub Actions sube tal cual a Pages.

```
projects/                     un .md por proyecto, con sus enlaces y apariciones en medios
  visuales/                   HTML de la imagen o esquema de cada proyecto (opcional)
  repositorios.yml            «Más repositorios»: nombre, descripción y enlace de cada uno
posts/                        un .md por publicación (_plantilla.md como modelo)
scripts/build.mjs             genera «Proyectos» y «Publicaciones» en site/index.html
scripts/lib/projects.mjs      lógica de los proyectos (validar y generar HTML), sin efectos
scripts/lib/posts.mjs         lógica de los posts (validar y generar HTML), sin efectos
scripts/lib/shared.mjs        piezas comunes: cabecera YAML, fechas, enlaces, marcas
tests/                        tests automáticos (node:test, sin dependencias)
.github/workflows/deploy.yml  tests + build + publicación de site/ en cada push a main
.github/workflows/tests.yml   tests en cada pull request
package.json                  dependencias del build (gray-matter, js-yaml, marked)
site/                         ← la web publicada
  index.html                  contenido de la página (la sección «Publicaciones» se genera)
  404.html                    página de error (estilos propios, autónoma)
  robots.txt · sitemap.xml    indexación
  llms.txt                    resumen del sitio para modelos de lenguaje (https://llmstxt.org)
  google….html                verificación de Search Console
  assets/
    css/                      se cargan en este orden desde index.html
      tokens.css              colores y tipografía; claro u oscuro según el sistema
      fonts.css               @font-face de Victor Mono
      base.css                elementos, estructura general, accesibilidad
      components.css          piezas reutilizables: ventana de código, enlaces, chips…
      sections/               una hoja por sección de la página
        hero.css · about.css · projects.css · incidents.css · posts.css · contact.css
    js/
      main.js                 punto de entrada: localiza los elementos y conecta los módulos
      ui/reveal.js            animación de los bloques de código
      incidents/              widget de Obras e Incidencias
        source.js             descarga y valida el JSON en vivo
        kinds.js              clasificación común de avisos (corte, obra, otro)
        roads.js              calles que se reconocen (patrón, nombre y posición en el esquema)
        schema.js             esquema de Zaragoza con un círculo por calle con avisos
        streets.js            calles con más avisos, con una barra por tipo
        summary.js            cifras por tipo y por fuente, y hora de los datos
    fonts/                    Victor Mono (OFL), alojada en local
    img/
      favicon.svg
      og.png                  imagen al compartir en LinkedIn (1200×630)
```

## Tema claro y oscuro

No hay selector manual: la web sigue la preferencia del sistema (`prefers-color-scheme`).
Los colores de ambos temas están en `site/assets/css/tokens.css`.

## Añadir un proyecto o una aparición en medios

1. Para un proyecto nuevo, copia `projects/_plantilla.md` como `projects/nombre-corto.md` y rellénalo:
   descripción, cifras, tecnologías, enlaces, un `aviso` opcional (p. ej. «proyecto archivado») y `medios`. El `orden` decide su posición.
2. Para una aparición en medios, añade un elemento a `medios:` del proyecto (fecha AAAA-MM-DD, texto y
   enlace). Se ordenan solos por fecha.
3. Commit en `main`: la web se regenera y se publica. No edites a mano el HTML entre
   `<!-- projects:start -->` y `<!-- projects:end -->` (ni entre las marcas `repos`).

Para «Más repositorios», añade un bloque a `projects/repositorios.yml` (nombre, descripcion, url).

Un proyecto puede llevar un visual propio: un `.html` en `projects/visuales/` al que apunta `visual:`.

## Publicar un post

1. Copia `posts/_plantilla.md` como `posts/AAAA-MM-DD-nombre-corto.md` y rellena la cabecera y el texto.
   Se puede hacer desde la web de GitHub: *Add file → Create new file*.
2. Haz commit en `main`. GitHub Actions genera el HTML y publica la web en 1–2 minutos.

Los posts se ordenan por fecha, el más reciente arriba. Si la fecha es posterior a la de
`site/sitemap.xml`, se actualiza sola. Para guardar un post sin publicarlo, pon `borrador: true`.
No edites a mano el HTML entre `<!-- posts:start -->` y `<!-- posts:end -->`: se sobrescribe.

## Probar en local

```bash
npm install         # solo la primera vez
npm start           # regenera las publicaciones y sirve site/ en http://localhost:8000
```

`npm run build` añade a cada hoja de estilo una huella de su contenido (`?v=…`) para que, al publicar un
cambio, el navegador no use la copia antigua.

Los módulos de JavaScript necesitan un servidor; no funcionan abriendo `index.html` con doble clic.

## Tests

```bash
npm test
```

Usan el runner que trae Node (`node:test`). Comprueban:

- **Proyectos** (`tests/projects.test.mjs`): campos obligatorios, listas de cifras, enlaces y medios,
  fechas, orden, visuales y HTML generado.
- **Posts** (`tests/posts.test.mjs`, `tests/content.test.mjs`): campos obligatorios, fechas solo en
  formato AAAA-MM-DD, enlaces http(s), campos opcionales, orden, borradores, HTML generado y que
  todos los posts y proyectos reales son válidos y `index.html` está al día con ellos.
- **Obras e Incidencias** (`tests/incidents.test.mjs`): clasificación de avisos, recuento por calle
  y por fuente, el panel del HTML y carga del JSON en vivo con respuestas simuladas.
- **Web** (`tests/site.test.mjs`): que existen todos los archivos que enlazan el HTML, el CSS y el JS;
  id únicos, `aria-labelledby` válidos, sin estilos en línea, un solo `h1`, sitemap y robots.

Se ejecutan en cada pull request y antes de cada publicación: si alguno falla, no se publica.

## Despliegue

GitHub Actions (`.github/workflows/deploy.yml`) ejecuta `npm test` y `npm run build`, y publica `site/`
en cada push a `main`. Nada fuera de `site/` llega a la web.

Requisito, una sola vez: *Settings → Pages → Build and deployment → Source* = **GitHub Actions**.

## Datos en vivo

El panel de Obras e Incidencias se rellena al cargar la página con
`https://obraseincidenciaszaragoza.es/data/incidencias.json`. No hay cifras guardadas en el HTML, porque se
quedarían viejas: mientras llegan los datos se ve «Cargando…» y, si no se pueden leer, un aviso con el enlace a la web.

## Créditos

Paleta basada en [Codely Theme](https://github.com/CodelyTV/vscode-theme). Fuente [Victor Mono](https://rubjo.github.io/victor-mono/) (SIL OFL 1.1).
