# Rarámuri: documental educativo en acuarela (3 partes de 1 minuto)

Video **horizontal 16:9 en 4K (3840×2160), 30 fps**, en tres partes de **60 s exactos**, más el documental
completo de 3 minutos. Narración en español con voz neuronal masculina (Jorge, es-MX, tono sobrio) y música
instrumental original y suave (violín, guitarra, tambor de marco, sonajas, flauta dulce y chelos), la misma en las
tres partes.

Está hecho **solo con código**, en el estilo *Watercolor Brush* de
[lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) (fuente 1 de la skill `animar-con-claude`): un cuaderno de
acuarela que se pinta solo, con notas a mano. No usa fotos, video de archivo ni un modelo de video, así que no es
fotorrealista: las tomas "aéreas" son capas de montañas pintadas con paralaje, y las personas son figuras
ilustradas sencillas.

| Archivo | Qué es |
|---|---|
| `raramuri_parte1_4k.mp4` | Parte 1 · Tema 1 Localización geográfica · Tema 2 Número de habitantes |
| `raramuri_parte2_4k.mp4` | Parte 2 · Tema 3 Formas de vida · Tema 4 Tradiciones y costumbres |
| `raramuri_parte3_4k.mp4` | Parte 3 · Tema 5 Cosmología y cierre con fundido a negro |
| `raramuri_completo_4k.mp4` | Las tres partes seguidas (3:00) |
| `subtitulos_parte*_es.srt`, `subtitulos_completo_es.srt` | Subtítulos opcionales (no van quemados en la imagen) |

## Qué pasa en cada parte
**Parte 1 (0:00–1:00).** Toma aérea de la sierra al amanecer con el título → mapa de México que se pinta, Chihuahua
en rojo y acercamiento a la Sierra Tarahumara (parte de la Sierra Madre Occidental) → barrancas, río y bosques de pino
y encino → rancherías dispersas con familias y el dato censal (**91 554 hablantes de rarámuri de 3 años y más, INEGI
2020**) → toma aérea dorada de las montañas de Chihuahua.

**Parte 2 (1:00–2:00).** Familias trabajando la milpa (crecen el maíz y el frijol) → lámina de artesanías y alimentos
(cestería, ollas de barro, tortillas y pinole) → pastoreo de cabras y casa de madera y piedra → celebración comunitaria
al atardecer con danza, violín y tambor → lámina de vestimenta (falda amplia y blusa, pañuelo, koyera, camisa y tagora)
→ abuela que enseña a tejer a una niña → celebración nocturna y la sierra bajo la luna.

**Parte 3 (2:00–3:00).** El sol cruza el cielo sobre el valle y el río; aparecen la tierra, los seres vivos, el sol y la
luna y la comunidad, al ritmo de la narración → ceremonia alrededor del fuego → familias y niños corriendo (nuevas
generaciones) → gran toma aérea al atardecer con la frase final y transición lenta a negro.

Cada parte termina limpia (la música cierra en su acorde), sin créditos ni despedida, para poder ponerlas por separado.

## Antes de usarlo
- La cifra de hablantes viene de tabulados del Censo 2020 citados por terceros (ver `FACTS.md`): conviene confirmarla
  en el sitio del INEGI si se va a presentar.
- La narración es exactamente la del guion (`guion.json`). Para cambiarla, edita ese archivo y vuelve a generar.
- `CREDITS` lista la voz, las muestras de música, los datos del mapa y las tipografías, con sus licencias.

## Volver a generarlo
```sh
LEMO=/ruta/a/lemo-opuscar ./build.sh     # voz → tiempos → música → mezcla → cuadros 4K → 3 partes + completo
```
- `voice.py`: voz con edge-tts (necesita conexión). `tools/timeline.py`: coloca cada frase y genera `timeline.js`.
- `index.html` + `engine.js` + `lib.js` + `film.js`: la película (`index.html?play` para verla en vivo en el navegador).
- `music.py`: partitura y ambiente; `mix.py`: mezcla a −16 LUFS; `render.mjs`: cuadros; `tools/encode.sh`: video.
- Los tiempos de escenas, capítulos y frases están en `timeline.json`.
