# aabadmo4.github.io

Portfolio personal de **Adan N. Abad M.** · técnico de sistemas electrónicos de seguridad en Zaragoza.

🌐 https://aabadmo4.github.io

Sitio estático: HTML, CSS y módulos ES, sin build ni dependencias.

## Estructura

En la raíz solo queda lo que GitHub Pages, los buscadores y los modelos de lenguaje esperan encontrar ahí.
Todo lo demás vive en `assets/`, agrupado por tipo y, dentro, por función.

```
index.html                  contenido de la página
404.html                    página de error (estilos propios, autónoma)
robots.txt · sitemap.xml    indexación
llms.txt                    resumen del sitio para modelos de lenguaje (https://llmstxt.org)
google….html                verificación de Search Console
.nojekyll                   evita que GitHub Pages procese el sitio con Jekyll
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

## Probar en local

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

Los módulos de JavaScript necesitan un servidor; no funcionan abriendo `index.html` con doble clic.

## Despliegue

GitHub Pages desde la rama `main`, carpeta raíz. Cada `git push` actualiza la web en 1–2 minutos.

## Datos en vivo

La tabla y el mapa de Obras e Incidencias parten de una instantánea y se actualizan con
`https://obraseincidenciaszaragoza.es/data/incidencias.json`. Si el navegador no puede leerlo, se queda la instantánea.

## Créditos

Paleta basada en [Codely Theme](https://github.com/CodelyTV/vscode-theme). Fuente [Victor Mono](https://rubjo.github.io/victor-mono/) (SIL OFL 1.1).
