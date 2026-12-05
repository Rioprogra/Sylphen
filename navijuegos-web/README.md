# Navijuegos 🎄

Juegos virales para la cena de Navidad. Cada quien abre la página en su celular, se une a la sala de la familia y **el líder elige el juego**. Se puede proyectar en la tele.

## Juegos

| Sección | Juego | Cómo funciona en la página |
|---|---|---|
| 📱 Con celular | **El Impostor** | Todos reciben la misma palabra navideña menos el impostor (mantén presionado para verla). Pistas, votación en el celular y resultado. |
| 📱 Con celular | **Detén el Timer** | Cronómetro a ciegas: los números se esconden a los 3 s. Gana quien quede más cerca de la meta (5, 10, 15 o 20 s). |
| 🔥 Todos contra todos | **Número en la Frente** | A cada quien le toca un número del 1 al 100. Te pones el celular en la frente y preguntas cosas como "¿podría comprar alcohol?". |
| 🔥 Todos contra todos | **Los Vasos de Colores** | Adivinen el orden secreto de los vasos: la página solo dice cuántos están bien. El líder puede ver el orden para esconderlo con vasos reales. |
| 🏆 Por equipos | **La Encuesta Navideña** | Preguntas de cultura general navideña con las respuestas más populares. El líder es el presentador: destapa respuestas, marca ✗ y da los puntos. |

Además hay **6 juegos sin celular** (Minuto para Ganar, Mímica Navideña, Relevo del Globo…) con materiales, instrucciones y cronómetro.

## Cómo funcionan las salas

- **Crear sala:** el que la crea es el líder 👑 y elige el juego.
- **Unirse:** si alguien abre la página en el mismo Wi-Fi, le sale "¿Quieres unirte a la sesión de Rio? (7 personas)". También se puede entrar con el QR o con el código de 4 letras.
- **Modo tele:** abre `/tv` en la tele o en una compu y escribe el código. Muestra el QR para unirse, el tablero de la encuesta, los resultados, etc.
- Si el líder se sale, el liderazgo pasa a otro jugador. Si se cae el internet, el celular se reconecta solo a la sala.

## Correrla en tu casa (mismo Wi-Fi)

**La forma fácil:** instala [Node.js](https://nodejs.org) (botón LTS) y luego abre **`INICIAR.bat`** (Windows) o **`INICIAR.command`** (Mac). Se abre la página sola y la ventana muestra la dirección para los celulares (`En tu Wi-Fi: http://…`). No cierres esa ventana mientras juegan.

**Desde la terminal:**

Necesitas [Node.js](https://nodejs.org) 18 o más nuevo.

```bash
cd navijuegos-web
npm install
npm start
```

La terminal muestra la dirección para abrir en los celulares, por ejemplo `http://192.168.1.20:3000`. Todos deben estar en el mismo Wi-Fi.

## Publicarla en internet

Es un servidor Node con WebSockets, así que funciona en cualquier hosting de Node que acepte WebSockets (Render, Railway, Fly.io, un VPS…):

- Comando de inicio: `npm start`
- Puerto: usa la variable `PORT` que te dé el hosting.
- Salud: `GET /healthz` responde `ok`.

Las salas viven en memoria: si el servidor se reinicia, se borran (para una noche de juegos no importa). La detección de "salas cerca de ti" usa la IP pública: quienes estén en el mismo Wi-Fi salen con la misma IP.

## Archivos

- `server.js`: servidor HTTP + WebSocket, salas y lógica de los 5 juegos.
- `public/data.js`: juegos, preguntas de la encuesta, palabras del impostor e ideas de preguntas.
- `public/app.js` y `public/app.css`: la página (celular, líder y tele).
