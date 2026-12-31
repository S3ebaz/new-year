# Feliz Año Nuevo

Cuenta regresiva para la medianoche. Pide tu nombre, lo recuerda en el navegador y, al llegar a las 00:00, cambia el reloj por un saludo. El cielo de fuegos artificiales está dibujado en canvas, sin librerías externas.

## Qué puedes hacer

- Escribir tu nombre, con una validación sencilla, y cambiarlo después.
- Ver días, horas, minutos y segundos hacia el 1 de enero a las 00:00, según la hora de tu dispositivo.
- Probar el final con el botón discreto **Simular 00:00** y volver a la cuenta real.
- Durante todo el 1 de enero se muestra el saludo. Después empieza la cuenta hacia el año siguiente.

## Archivos

- `index.html` — estructura de la página
- `styles.css` — diseño responsive
- `app.js` — nombre, cuenta regresiva y fuegos artificiales

No hace falta instalar nada ni compilar.

## Publicar en GitHub Pages

1. Abre este repositorio en GitHub.
2. Entra en **Settings → Pages**.
3. En **Build and deployment**, elige **Deploy from a branch**.
4. Rama: **main**. Carpeta: **/ (root)**.
5. Guarda.

En uno o dos minutos el sitio queda en:

https://s3ebaz.github.io/new-year/

El nombre se guarda solo en tu navegador (`localStorage`), no en un servidor.
