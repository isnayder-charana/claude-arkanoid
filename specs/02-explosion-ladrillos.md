# SPEC 02 — Animación de explosión al romper ladrillos

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-08
> **Objetivo:** Al romper un ladrillo se reproduce en su hueco la animación de explosión de 4 frames de su color, en 150 ms en total.

---

## Alcance

**Dentro:**

- Nuevo array `state.explosions` en `game.js`.
- Al romper un ladrillo en `hitBrick()` se añade una explosión con su posición y color.
- La animación usa solo los sprites de destrucción ya definidos en `assets/spritesheet.js`: `EXPLOSION_FRAMES.<color>`, 4 frames de 32x16 de `assets/spritesheet-breakout.png` (columnas `sx` 256, 288, 320 y 352; una fila por color). No se dibuja nada a mano (formas, partículas ni efectos de canvas) ni se añaden imágenes nuevas.
- La explosión dura `EXPLOSION_DURATION` (150 ms) en total: 4 frames de 37,5 ms.
- Se dibuja con `drawFrame(ctx, frame, x, y, BRICK_W, BRICK_H)`, a 64x24 px, en el hueco del ladrillo.
- Al terminar, la explosión se elimina del array.
- Varias explosiones pueden coexistir.
- Las explosiones se animan en cualquier `status` (`serve`, `playing`, `gameover`, `win`).
- `resetGame()` vacía `state.explosions`.

**Fuera de alcance (para specs futuras):**

- Sonidos (`break-sound.mp3`, `ball-bounce.mp3`) y tecla de silencio.
- Explosiones más grandes que el ladrillo, partículas o temblor de pantalla.
- Ladrillos grises y su animación.
- Cambios en la colisión, la puntuación o la condición de victoria.
- Pausa.

---

## Modelo de datos

```js
// Estado de la partida (game.js) — campo nuevo
const state = {
  // ...campos de SPEC 01 sin cambios
  explosions: [
    /* { x, y, color, elapsed } */
  ],
};
```

- `x`, `y`: esquina superior izquierda del ladrillo roto, en px del canvas.
- `color`: color del ladrillo (`'red'`, `'yellow'`, `'cyan'`, `'magenta'`, `'hotpink'`, `'green'`). Indexa `EXPLOSION_FRAMES`.
- `elapsed`: ms transcurridos desde que se rompió. Empieza en 0.

Convenciones:

- Se reutilizan `EXPLOSION_FRAMES` y `EXPLOSION_DURATION` de `assets/spritesheet.js`. No se crean constantes nuevas para la duración.
- `elapsed` se mide en ms para compararlo directamente con `EXPLOSION_DURATION`. Cada frame suma `dt * 1000`.
- Frame a dibujar: `Math.min(Math.floor(elapsed / (EXPLOSION_DURATION / 4)), 3)`.
- Una explosión se elimina cuando `elapsed >= EXPLOSION_DURATION`.
- Los ladrillos no cambian: siguen siendo `{ x, y, color, alive }`.

---

## Plan de implementación

1. **Estado y ciclo de vida.** Añadir `explosions: []` a `state`. En `hitBrick()`, tras `brick.alive = false`, añadir `{ x: brick.x, y: brick.y, color: brick.color, elapsed: 0 }`. Crear `updateExplosions(dt)`: suma `dt * 1000` a cada `elapsed` y elimina las que llegan a `EXPLOSION_DURATION`. Llamarla en `update(dt)` en todos los estados. `resetGame()` vacía el array. Prueba manual: en consola, `state.explosions.length` sube al romper un ladrillo y vuelve a 0 en menos de un segundo.
2. **Render.** En `render()`, tras dibujar los ladrillos y antes de la pala, dibujar cada explosión con `drawFrame(ctx, EXPLOSION_FRAMES[e.color][frame], e.x, e.y, BRICK_W, BRICK_H)`. Prueba manual: al romper un ladrillo se ve una explosión breve de su color en su hueco.

---

## Criterios de aceptación

- [x] Servida con `python -m http.server 8000`, `http://localhost:8000/` carga sin errores en la consola.
- [x] Al romper un ladrillo se ve en su hueco la explosión del mismo color.
- [x] Cada frame de la explosión se dibuja con `drawFrame` y un elemento de `EXPLOSION_FRAMES[color]`. No se usan otras imágenes ni dibujo procedural.
- [x] La explosión ocupa 64x24 px, alineada con el ladrillo roto.
- [x] La explosión recorre los 4 frames y desaparece unos 150 ms después del golpe.
- [x] La bola atraviesa el hueco de un ladrillo que está explotando sin rebotar.
- [x] Un golpe sigue sumando exactamente 10 puntos, en el mismo frame del impacto.
- [x] Romper dos ladrillos seguidos muestra dos explosiones a la vez.
- [x] Al romper el último ladrillo aparece `¡Victoria! — Pulsa Espacio` en el mismo frame y la explosión termina de animarse.
- [x] Tras `Espacio` en Game Over o Victoria, `state.explosions` está vacío.
- [x] El juego no reproduce ningún sonido.
- [x] El repo no añade dependencias, `package.json` ni paso de build.

---

## Decisiones

- **Sí:** sprites de destrucción del asset (`EXPLOSION_FRAMES` + `drawFrame`). Ya existen, encajan con el estilo de los bloques y no añaden archivos.
- **No:** animación procedural (escalado, fundido o partículas dibujadas en canvas) ni sprites nuevos.
- **Sí:** `EXPLOSION_DURATION` es la duración total (4 frames de 37,5 ms). Respeta el nombre de la constante del asset.
- **No:** 150 ms por frame (600 ms en total).
- **Sí:** el ladrillo deja de colisionar en el golpe (`alive = false` al instante). La explosión es solo visual.
- **No:** colisionar durante la animación. Daría rebotes dobles contra un ladrillo ya roto.
- **Sí:** victoria en el mismo frame del último golpe; las explosiones siguen animándose bajo el texto.
- **No:** esperar a que acaben las explosiones. Añadiría un estado intermedio sin ganancia.
- **Sí:** array separado `state.explosions`. Separa estado visual y lógica de juego; los ladrillos no cambian.
- **No:** campo de animación dentro de cada ladrillo.
- **Sí:** tamaño 64x24, igual que el ladrillo. Mismo hueco, misma escala que el sprite del bloque.
- **No:** explosión más grande y centrada.
- **Sí:** `elapsed` acumulado con delta time. Funciona igual a 60 Hz y a 144 Hz y respeta `MAX_DT`.
- **No:** timestamps absolutos (`performance.now()`). Seguirían corriendo con la pestaña en segundo plano.
- **No:** sonido de rotura en esta spec. Los sonidos van juntos en otra spec.
- **Nota:** el criterio de SPEC 01 "el juego no reproduce ningún sonido ni animación de explosión" queda sustituido en lo que toca a la animación.

---

## Lo que **no** está en esta spec

- Sonidos y tecla de silencio.
- Partículas, temblor de pantalla o explosiones más grandes.
- Ladrillos grises.
- Cambios en colisión, puntuación o victoria.
- Pausa.

Cada una de esas, si llega, va en su propia spec.
