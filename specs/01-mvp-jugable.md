# SPEC 01 — MVP jugable de Arkanoid

> **Estado:** Implementado
> **Depende de:** —
> **Fecha:** 2026-12-03
> **Objetivo:** Un nivel de Arkanoid jugable en el navegador, con pala, bola, ladrillos, puntos, vidas, Game Over y Victoria.

---

## Alcance

**Dentro:**

- `index.html`, `style.css` y `game.js` en la raíz del repo.
- Canvas fijo de 800x600 px, sin escalado.
- Pala controlada con flechas izquierda/derecha, `A`/`D` y con el ratón.
- Bola que espera sobre la pala hasta pulsar `Espacio`.
- Rebote en paredes izquierda, derecha y superior.
- Rebote en la pala con ángulo según el punto de impacto. Velocidad de la bola constante.
- Un único nivel fijo: 6 filas x 12 columnas de ladrillos de 64x24 px. Cada ladrillo se rompe de un golpe y desaparece al instante.
- Puntuación: 10 puntos por ladrillo. Se muestra en el canvas.
- 3 vidas. Se muestran en el canvas. Perder la bola por abajo resta una vida y vuelve a colocar la bola sobre la pala.
- Game Over con 0 vidas. Victoria al romper todos los ladrillos. `Espacio` reinicia la partida.

**Fuera de alcance (para specs futuras):**

- Sonidos (`ball-bounce.mp3`, `break-sound.mp3`) y tecla de silencio.
- Animación de explosión al romper ladrillos (`EXPLOSION_FRAMES`, `EXPLOSION_DURATION`).
- Pantalla de inicio o menú.
- Pausa.
- Controles táctiles / móvil.
- Escalado del canvas o modo pantalla completa.
- Varios niveles o niveles definidos en datos externos.
- Ladrillos grises multigolpe o indestructibles.
- Aceleración progresiva de la bola.
- High score o cualquier persistencia (localStorage, etc.).
- Power-ups.

---

## Modelo de datos

```js
// Constantes (game.js)
const CANVAS_W = 800;
const CANVAS_H = 600;

const PADDLE_W = 120; // sprite 'paddle' escalado desde 162x14
const PADDLE_H = 16;
const PADDLE_Y = 560; // borde superior de la pala
const PADDLE_SPEED = 480; // px/s con teclado

const BALL_SIZE = 16; // sprite 'ball' a tamaño nativo
const BALL_SPEED = 360; // px/s, constante
const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60° respecto a la vertical

const BRICK_ROWS = 6;
const BRICK_COLS = 12;
const BRICK_W = 64;
const BRICK_H = 24;
const BRICK_OFFSET_X = 16; // 16 + 12*64 + 16 = 800
const BRICK_OFFSET_Y = 60; // deja franja superior para el HUD
const ROW_COLORS = ["red", "yellow", "cyan", "magenta", "hotpink", "green"];
const BRICK_POINTS = 10;
const START_LIVES = 3;

// Estado de la partida
const state = {
  status: "serve", // 'serve' | 'playing' | 'gameover' | 'win'
  score: 0,
  lives: 3,
  paddle: { x: 340 }, // y fijo = PADDLE_Y
  ball: { x: 0, y: 0, vx: 0, vy: 0 }, // x, y = esquina superior izquierda
  bricks: [
    /* { x, y, color, alive: true } */
  ],
  input: { left: false, right: false, mouseX: null },
};
```

Convenciones:

- Coordenadas con origen arriba a la izquierda, en px del canvas.
- Velocidades en px/s. El bucle usa `requestAnimationFrame` con delta time en segundos.
- `status === 'serve'`: la bola se dibuja centrada sobre la pala y la sigue.
- Los valores de `PADDLE_W`, `PADDLE_SPEED`, `BALL_SPEED` y `BRICK_OFFSET_Y` son de partida. Se pueden ajustar al probar sin cambiar la spec.

---

## Plan de implementación

1. **Esqueleto.** Crear `index.html` (canvas `#game` 800x600, carga `assets/spritesheet.js` y después `game.js`), `style.css` (fondo oscuro, canvas centrado) y `game.js` con constantes, `state`, bucle `requestAnimationFrame` con delta time y `loadSpritesheet` antes de arrancar. Prueba manual: con `python -m http.server 8000` la página muestra el canvas negro y la consola no tiene errores.
2. **Pala.** Dibujar la pala con `drawSprite(ctx, 'paddle', …)`. Moverla con flechas y `A`/`D` a `PADDLE_SPEED`. Con `mousemove` sobre el canvas, centrarla en el X del ratón. Limitarla a los bordes del canvas. Prueba manual: la pala se mueve con teclado y ratón y no sale del canvas.
3. **Bola y servicio.** Dibujar la bola con `drawSprite(ctx, 'ball', …)`. En `serve` sigue a la pala. `Espacio` la lanza hacia arriba (ángulo 0°) y pasa a `playing`. Rebote en paredes izquierda, derecha y superior. Rebote en la pala: ángulo = `((centroBola - centroPala) / (PADDLE_W / 2)) * MAX_BOUNCE_ANGLE`, siempre hacia arriba, módulo `BALL_SPEED`. Si sale por abajo, vuelve a `serve` (sin vidas aún). Prueba manual: la bola rebota y el ángulo cambia según dónde golpea la pala.
4. **Ladrillos y puntuación.** Generar los 72 ladrillos según `ROW_COLORS`. Dibujarlos con `drawSprite(ctx, 'block_<color>', …)`. Colisión bola–ladrillo (AABB): como máximo un ladrillo por frame, invertir `vx` o `vy` según el eje de menor solapamiento, marcar `alive = false` y sumar `BRICK_POINTS`. Prueba manual: los ladrillos desaparecen al golpearlos y la bola rebota.
5. **HUD, vidas y fin de partida.** Dibujar `Puntos: N` arriba a la izquierda y `Vidas: N` arriba a la derecha. Bola perdida resta una vida. Con 0 vidas, `status = 'gameover'` y texto centrado `Game Over — Pulsa Espacio`. Sin ladrillos vivos, `status = 'win'` y texto `¡Victoria! — Pulsa Espacio`. En esos estados, `Espacio` restablece puntos, vidas, ladrillos y bola, y vuelve a `serve`. Prueba manual: perder 3 bolas muestra Game Over y `Espacio` reinicia.

---

## Criterios de aceptación

- [x] Servida con `python -m http.server 8000`, `http://localhost:8000/` carga sin errores en la consola.
- [x] El canvas mide 800x600 px y no se escala.
- [x] Flechas izquierda/derecha y `A`/`D` mueven la pala.
- [x] Mover el ratón sobre el canvas centra la pala en el cursor.
- [x] La pala nunca sale de los bordes del canvas.
- [x] Antes de lanzar, la bola está sobre la pala y la sigue.
- [x] `Espacio` lanza la bola hacia arriba.
- [x] La bola rebota en las paredes izquierda, derecha y superior.
- [x] Golpear la bola con el extremo de la pala la desvía más que golpearla con el centro.
- [x] La velocidad de la bola no cambia durante la partida.
- [x] Al empezar hay 72 ladrillos en 6 filas de colores: red, yellow, cyan, magenta, hotpink, green (de arriba abajo).
- [x] Un golpe hace desaparecer el ladrillo en el mismo frame y suma exactamente 10 puntos.
- [x] Puntos y vidas se ven en el canvas durante la partida.
- [x] Perder la bola resta 1 vida y vuelve a colocar la bola sobre la pala.
- [x] Con 0 vidas aparece `Game Over — Pulsa Espacio`.
- [x] Al romper el último ladrillo aparece `¡Victoria! — Pulsa Espacio`.
- [x] `Espacio` en Game Over o Victoria reinicia con 0 puntos, 3 vidas y 72 ladrillos.
- [x] El juego no reproduce ningún sonido ni animación de explosión.
- [x] El repo no añade dependencias, `package.json` ni paso de build.

---

## Decisiones

- **Sí:** `index.html` + `style.css` + `game.js` como scripts clásicos. Encaja con `spritesheet.js`, que expone globales.
- **No:** ES modules. Chocan con el script global de assets sin aportar nada a este tamaño.
- **No:** varios scripts (`paddle.js`, `ball.js`…). Prematuro para un MVP.
- **Sí:** canvas fijo 800x600 sin escalado. Elegido por el usuario por simplicidad.
- **No:** canvas vertical escalado por CSS ni pantalla completa. Quedan para otra spec.
- **Sí:** teclado + ratón. Cubre escritorio sin coste extra.
- **No:** táctil. Otra spec si se apunta a móvil.
- **Sí:** 3 vidas, Game Over y Victoria con reinicio por `Espacio`. Mismo botón que lanza la bola.
- **No:** reinicio con `R` o recargando la página.
- **Sí:** un nivel fijo, todos los ladrillos de un golpe.
- **No:** grises multigolpe ni niveles en datos. Amplían el alcance.
- **Sí:** 10 puntos por ladrillo, valor plano.
- **No:** puntos por fila.
- **Sí:** ángulo de rebote según punto de impacto, velocidad constante. Juego controlable y predecible.
- **No:** aceleración progresiva ni rebote especular simple.
- **No:** animación de explosión en el MVP. El ladrillo desaparece al instante; `EXPLOSION_FRAMES` queda para otra spec.
- **No:** sonidos en el MVP. Los mp3 de `assets/sounds/` quedan para otra spec.
- **No:** pantalla de inicio ni pausa en el MVP.
- **No:** persistencia ni high score.
- **Sí:** velocidades en px/s con delta time. El juego va igual a 60 Hz y a 144 Hz.

---

## Riesgos

| Riesgo                                                                          | Mitigación                                                          |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Abrir `index.html` con `file://` impide cargar el spritesheet.                  | Documentado: usar `python -m http.server 8000`.                     |
| Con dt grande (pestaña en segundo plano) la bola atraviesa ladrillos o la pala. | Limitar dt a un máximo (p. ej. 1/30 s) por frame.                   |
| La bola queda atrapada en un rebote casi horizontal.                            | El rebote en la pala limita el ángulo a 60° respecto a la vertical. |

---

## Lo que **no** está en esta spec

- Sonidos y animación de explosión.
- Pantalla de inicio y pausa.
- Móvil / táctil y escalado del canvas.
- Varios niveles, ladrillos especiales y power-ups.
- Aceleración de la bola.
- High score y persistencia.

Cada una de esas, si llega, va en su propia spec.
