# aabadmo4.github.io

Portfolio personal de **Adan N. Abad M.** · técnico de sistemas electrónicos de seguridad en Zaragoza.

🌐 https://aabadmo4.github.io

Sitio estático: HTML, CSS y módulos ES, sin dependencias en el navegador.
El único paso de build genera la sección «Publicaciones» desde archivos Markdown.

## Estructura

En la raíz solo queda lo que GitHub Pages, los buscadores y los modelos de lenguaje esperan encontrar ahí.
Todo lo demás vive en `assets/`, agrupado por tipo y, dentro, por función.

```
index.html                  contenido de la página (la sección «Publicaciones» se genera)
404.html                    página de error (estilos propios, autónoma)
robots.txt · sitemap.xml    indexación
llms.txt                    resumen del sitio para modelos de lenguaje (https://llmstxt.org)
google….html                verificación de Search Console
.nojekyll                   evita que GitHub Pages procese el sitio con Jekyll
posts/                      un .md por publicación (_plantilla.md como modelo)
scripts/build.mjs           genera las publicaciones y prepara _site/ para publicar
.github/workflows/          publica la web en cada push a main
package.json                dependencias del build (gray-matter, marked)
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
    ui/
      reveal.js             animación de los bloques de código
    incidents/              widget de Obras e Incidencias
      source.js             descarga y valida el JSON en vivo; instantánea de respaldo
      kinds.js              clasificación común de avisos (corte, obra, otro)
      roads.js              vías con marcador y su posición en el esquema
      map.js                mapa esquemático con los avisos por vía
      table.js              tabla de incidencias por tipo y fuente
  fonts/                    Victor Mono (OFL), alojada en local
  img/
    favicon.svg
    og.png                  imagen al compartir en LinkedIn (1200×630)
```

## Tema claro y oscuro

No hay selector manual: la web sigue la preferencia del sistema (`prefers-color-scheme`).
Los colores de ambos temas están en `assets/css/tokens.css`.

## Publicar un post

1. Copia `posts/_plantilla.md` como `posts/AAAA-MM-DD-nombre-corto.md` y rellena la cabecera y el texto.
   Se puede hacer desde la web de GitHub: *Add file → Create new file*.
2. Haz commit en `main`. GitHub Actions genera el HTML y publica la web en 1–2 minutos.

Los posts se ordenan por fecha, el más reciente arriba. Si la fecha es posterior a la de
`sitemap.xml`, se actualiza sola. Para guardar un post sin publicarlo, pon `borrador: true`.
No edites a mano el HTML entre `<!-- posts:start -->` y `<!-- posts:end -->`: se sobrescribe.

## Probar en local

```bash
npm install         # solo la primera vez
npm run build       # regenera las publicaciones en index.html
python3 -m http.server 8000
# abrir http://localhost:8000
```

Los módulos de JavaScript necesitan un servidor; no funcionan abriendo `index.html` con doble clic.

## Despliegue

GitHub Actions (`.github/workflows/deploy.yml`) construye y publica la web en cada push a `main`.
Solo se publica lo necesario (`index.html`, `404.html`, `assets/`, `robots.txt`, `sitemap.xml`,
`llms.txt` y la verificación de Google); `posts/`, `scripts/` y el resto se quedan en el repo.

Requisito, una sola vez: *Settings → Pages → Build and deployment → Source* = **GitHub Actions**.

## Datos en vivo

La tabla y el mapa de Obras e Incidencias parten de una instantánea y se actualizan con
`https://obraseincidenciaszaragoza.es/data/incidencias.json`. Si el navegador no puede leerlo, se queda la instantánea.

## Créditos

Paleta basada en [Codely Theme](https://github.com/CodelyTV/vscode-theme). Fuente [Victor Mono](https://rubjo.github.io/victor-mono/) (SIL OFL 1.1).
