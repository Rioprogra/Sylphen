---
name: animar-con-claude
description: Las 8 mejores fuentes gratis en GitHub para animar y hacer videos con Claude (Claude Opus 5.5 + Claude Code), según la guía de Dongee. Úsala cuando el usuario quiera hacer una animación, película, videoclip, motion graphics, animar personajes o un video hecho con código usando Claude; cuando pida estilos, prompts o ejemplos de videos hechos con Claude; o cuando pregunte qué necesita instalar, por dónde empezar o qué licencias revisar antes de usar estos repos.
---

# Las 8 mejores fuentes gratis para animar con Claude

> Fuente: **Guía de Dongee** — "Las 8 mejores fuentes gratis para animar con Claude".
> 2 min de lectura · Actualizada el 3 de diciembre de 2026.

Con el mismo Claude, unos sacan una película y otros, palitos. La diferencia casi
nunca es el prompt: es arrancar con un estilo que ya funciona. Estas son ocho
fuentes gratis en GitHub para animar con Claude Opus 5.5, cada una con su enlace.

---

## Lo que necesitas

- **Claude Code** (o un agente de código parecido) con **Claude Opus 5.5**.
- **Node.js**, **ffmpeg** y **Chrome** instalados para renderizar. Cada repo trae sus pasos en el README.

Los repos son gratis; Claude Code necesita un plan de pago de Claude o crédito de API.

---

## Las ocho fuentes

| # | Fuente | Qué es | Enlace |
|---|--------|--------|--------|
| 1 | **lemo-opuscar** | 99 estilos de película en 15 categorías. Eliges uno, le cuentas tu historia y Claude hace la película entera en código, sin modelo de video. | https://github.com/lemomo-ai/lemo-opuscar |
| 2 | **mg-styles-15** | Quince estilos de motion graphics, cada uno con su película de diez segundos y el prompt para hacerla. | https://github.com/Vincentwei1021/mg-styles-15 |
| 3 | **ClaudeAnimationBase** | Un kit para animar personajes, con 31 emociones actuadas y una guía para el modelo. | https://github.com/JohnHeibel/ClaudeAnimationBase |
| 4 | **opus-video-prompts** | 18 prompts completos y 54 casos públicos para copiar y adaptar. | https://github.com/joeseesun/opus-video-prompts |
| 5 | **awesome-opus5-5-videos** | Los videos virales hechos con Claude Opus 5.5, cada uno con el prompt que compartió su creador. Más de 700 prompts. | https://github.com/yihui-dev/awesome-opus5-5-videos |
| 6 | **awesome-claude-5-5-videos** | Más que una lista de enlaces, una guía de campo para hacer videos con Claude. | https://github.com/athemeroy/awesome-claude-5-5-videos |
| 7 | **pdoom-video** | Un videoclip hecho solo con código, con la letra sincronizada tipo karaoke y render real en 4K. Míralo terminado en YouTube: https://www.youtube.com/watch?v=5EoO5413dBY | https://github.com/mexicat/pdoom-video |
| 8 | **PDoomVideo** | Otro videoclip de la misma canción, donde todo lo generó el modelo. | https://github.com/JohnHeibel/PDoomVideo |

### Detalle por fuente

1. **lemo-opuscar** — 99 estilos de película en 15 categorías. Eliges uno, le cuentas
   tu historia y Claude hace la película entera en código, sin modelo de video.
   https://github.com/lemomo-ai/lemo-opuscar
2. **mg-styles-15** — quince estilos de motion graphics, cada uno con su película de
   diez segundos y el prompt para hacerla.
   https://github.com/Vincentwei1021/mg-styles-15
3. **ClaudeAnimationBase** — un kit para animar personajes, con 31 emociones actuadas
   y una guía para el modelo.
   https://github.com/JohnHeibel/ClaudeAnimationBase
4. **opus-video-prompts** — 18 prompts completos y 54 casos públicos para copiar y
   adaptar.
   https://github.com/joeseesun/opus-video-prompts
5. **awesome-opus5-5-videos** — los videos virales hechos con Claude Opus 5.5, cada
   uno con el prompt que compartió su creador. Más de 700 prompts.
   https://github.com/yihui-dev/awesome-opus5-5-videos
6. **awesome-claude-5-5-videos** — más que una lista de enlaces, una guía de campo
   para hacer videos con Claude.
   https://github.com/athemeroy/awesome-claude-5-5-videos
7. **pdoom-video** — un videoclip hecho solo con código, con la letra sincronizada
   tipo karaoke y render real en 4K.
   https://github.com/mexicat/pdoom-video
   Míralo terminado en YouTube: https://www.youtube.com/watch?v=5EoO5413dBY
8. **PDoomVideo** — otro videoclip de la misma canción, donde todo lo generó el
   modelo.
   https://github.com/JohnHeibel/PDoomVideo

---

## Por dónde empezar

- Si es tu primera vez, prueba los dos primeros: **lemo-opuscar** para escoger un
  estilo de película y **mg-styles-15** para motion graphics cortos.
- ¿Lo vas a montar en un servidor? En Dongee tienes un servidor estándar para tus
  agentes: https://www.dongee.com/ai/agents
- Antes de usarlo en un trabajo pagado, **revisa la licencia de cada repo**: dos no
  tienen licencia, y lemo-opuscar deja usar sus prompts en tus propias películas,
  incluso comerciales y para clientes, pero no compartirlos ni venderlos aparte.
- Abre la carpeta con Claude Code y sigue el README de cada repo.
- Guía completa paso a paso (enlace en el PDF original de Dongee; el PDF no muestra la URL).

---

## Sobre Dongee

Esta guía la preparó el equipo de Dongee.

- **Servidor estándar para tus agentes** — dongee.com/ai/agents (https://www.dongee.com/ai/agents)
- **Hosting para tu web, con soporte de personas** — dongee.com/hosting
- **Dongee Podcast** — Las 5 noticias tech de cada mañana, en unos minutos, para
  estar al día. Escuchar el podcast: dongee.com/podcast

© 2026 Dongee. Todos los derechos reservados. www.dongee.com

---

## Cómo usar esta skill (instrucciones para Claude)

Cuando el usuario quiera animar o hacer un video con Claude:

1. **Comprueba los requisitos** antes de empezar: Claude Code (o agente parecido)
   con Claude Opus 5.5, y Node.js, ffmpeg y Chrome para renderizar
   (`node -v`, `ffmpeg -version`, y Chrome/Chromium disponible).
2. **Elige la fuente según lo que pide**:
   - Película con un estilo definido → **lemo-opuscar**.
   - Motion graphics cortos (≈10 s) → **mg-styles-15**.
   - Animar personajes con emociones → **ClaudeAnimationBase**.
   - Prompts listos para copiar y adaptar → **opus-video-prompts** o
     **awesome-opus5-5-videos** (más de 700 prompts).
   - Aprender el proceso / guía de campo → **awesome-claude-5-5-videos**.
   - Videoclip musical con letra sincronizada tipo karaoke en 4K → **pdoom-video**
     (y **PDoomVideo** como variante 100 % generada por el modelo).
   - Si es su primera vez → recomienda empezar por **lemo-opuscar** y **mg-styles-15**.
3. **Clona el repo elegido** (`git clone <url>`), ábrelo con Claude Code y **sigue su
   README**: cada repo trae sus propios pasos de instalación y render.
4. **Advierte sobre licencias** si el uso es comercial o para clientes: dos repos no
   tienen licencia, y los prompts de lemo-opuscar se pueden usar en películas propias
   (incluso comerciales y para clientes) pero no compartirse ni venderse aparte.
   Verifica el archivo LICENSE de cada repo antes de un trabajo pagado.
5. Los datos (número de estilos, prompts, emociones, enlaces) son los de la guía
   actualizada el 3 de diciembre de 2026; si algo no cuadra con el repo actual,
   confía en el repo.
