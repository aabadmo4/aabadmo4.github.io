# aabadmo4.github.io

Portfolio personal de **Adan N. Abad M.** · técnico de sistemas electrónicos de seguridad en Zaragoza.

🌐 https://aabadmo4.github.io

Sitio estático: HTML, CSS y módulos ES, sin build ni dependencias.

## Estructura

```
index.html                  contenido de la página
404.html                    página de error
assets/
  css/styles.css            estilos (variables de color al inicio)
  js/
    main.js                 punto de entrada: localiza los elementos y conecta los módulos
    reveal.js               animación de los bloques de código
    incidents-source.js     descarga y valida el JSON en vivo; instantánea de respaldo
    incident-kinds.js       clasificación común de avisos (corte, obra, otro)
    roads.js                vías con marcador y su posición en el esquema
    incidents-map.js        mapa esquemático con los avisos por vía
    incidents-table.js      tabla de incidencias por tipo y fuente
  fonts/                    Victor Mono (OFL), alojada en local
  favicon.svg
  og.png                    imagen al compartir en LinkedIn (1200×630)
robots.txt
sitemap.xml
llms.txt                   resumen del sitio para modelos de lenguaje (https://llmstxt.org)
.nojekyll                   evita que GitHub Pages procese el sitio con Jekyll
.editorconfig
```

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
