# aabadmo4.github.io

Portfolio personal de **Adan N. Abad M.** · técnico de sistemas electrónicos de seguridad en Zaragoza.

🌐 https://aabadmo4.github.io

Sitio estático: HTML, CSS y módulos ES, sin dependencias en el navegador.
El único paso de build genera la sección «Publicaciones» desde archivos Markdown.

## Estructura

La raíz es el repositorio: contenido, herramientas y configuración.
Lo que se publica está entero en `site/`, que GitHub Actions sube tal cual a Pages.

```
posts/                        un .md por publicación (_plantilla.md como modelo)
scripts/build.mjs             genera «Publicaciones» en site/index.html desde posts/
.github/workflows/deploy.yml  build + publicación de site/ en cada push a main
package.json                  dependencias del build (gray-matter, marked)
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
Los colores de ambos temas están en `site/assets/css/tokens.css`.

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

Los módulos de JavaScript necesitan un servidor; no funcionan abriendo `index.html` con doble clic.

## Despliegue

GitHub Actions (`.github/workflows/deploy.yml`) ejecuta `npm run build` y publica `site/`
en cada push a `main`. Nada fuera de `site/` llega a la web.

Requisito, una sola vez: *Settings → Pages → Build and deployment → Source* = **GitHub Actions**.

## Datos en vivo

La tabla y el mapa de Obras e Incidencias parten de una instantánea y se actualizan con
`https://obraseincidenciaszaragoza.es/data/incidencias.json`. Si el navegador no puede leerlo, se queda la instantánea.

## Créditos

Paleta basada en [Codely Theme](https://github.com/CodelyTV/vscode-theme). Fuente [Victor Mono](https://rubjo.github.io/victor-mono/) (SIL OFL 1.1).
