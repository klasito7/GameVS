# Gamevs

Portal gamer personal (sin fines de lucro): noticias de portales gamer, calendario de eventos (The Game Awards, Summer Game Fest, gamescom…), mi biblioteca de juegos con puntajes y mis consolas.

- **App:** `index.html` (GitHub Pages, instalable en el celu)
- **Portales:** `fuentes.json` (se pueden agregar desde la app con una clave de GitHub)
- **Eventos:** `data/eventos.json` (cargado a mano, con ganadores y anuncios)
- **Robot:** `robot/noticias.py` + `.github/workflows/noticias.yml`, corre una vez por día a las 00 (hora argentina), lee los feeds RSS/Atom y guarda `data/noticias.json` (titular, resumen, imagen y link a la nota original)
- **Guías:** `data/guias.json` (historia sin spoilers y guía para arrancar de cada juego)
- **Mis datos:** biblioteca, consolas y notas quedan en el celu; copia opcional en `data/mi-biblioteca.json`
