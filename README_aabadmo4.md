# aabadmo4.github.io

Portfolio personal de **Adan N. Abad M.** · técnico de sistemas electrónicos de seguridad en Zaragoza.

🌐 https://aabadmo4.github.io

Sitio estático: HTML + CSS + un poco de JS, sin build ni dependencias.

## Estructura

```
index.html          página principal (todo el contenido, CSS y JS)
404.html            página de error
assets/
  fonts/            Victor Mono (OFL) alojada en local, sin Google Fonts
  favicon.svg
  og.png            imagen al compartir en LinkedIn y redes (1200×630)
robots.txt
sitemap.xml
.nojekyll           evita que GitHub Pages procese el sitio con Jekyll
```

## Probar en local

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Despliegue

GitHub Pages desde la rama `main`, carpeta raíz. Cada `git push` actualiza la web en 1–2 minutos.

## Datos en vivo

La tabla de Obras e Incidencias trae una instantánea y se actualiza con
`https://obraseincidenciaszaragoza.es/data/incidencias.json`. Si el navegador no puede leerlo, se queda la instantánea.

## Créditos

Paleta basada en [Codely Theme](https://github.com/CodelyTV/vscode-theme). Fuente [Victor Mono](https://rubjo.github.io/victor-mono/) (SIL OFL 1.1).
