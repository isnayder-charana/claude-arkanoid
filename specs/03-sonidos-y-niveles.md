# SPEC 03 — Sonidos, 10 niveles y bola que acelera

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-09
> **Objetivo:** El juego reproduce sonidos al rebotar la bola y al romper ladrillos, y se juega en 10 niveles en los que la bola acelera con cada nivel y con cada ladrillo roto.

---

## Alcance

**Dentro:**

- Sonidos con los mp3 ya existentes:
  - `assets/sounds/ball-bounce.mp3` al rebotar la bola en la pala y en las paredes izquierda, derecha y superior.
  - `assets/sounds/break-sound.mp3` al romper un ladrillo. El golpe a un ladrillo no reproduce `ball-bounce.mp3`.
  - Cada evento reproduce una copia nueva del audio (`cloneNode()`), así varios sonidos se solapan sin cortarse.
  - Si `play()` falla (archivo no cargado o audio bloqueado por el navegador), se captura el rechazo con `console.warn` y el juego sigue.
- Tecla `M` para silenciar y reactivar los sonidos, en cualquier `status`. Con sonido silenciado, el HUD muestra `Mute` bajo el score. No se guarda entre sesiones.
- Niveles del 1 al 10:
  - Todos los niveles usan la misma disposición de 72 ladrillos de SPEC 01.
  - Velocidad base de la bola en cada nivel: `360 × (1 + 0,1 × (nivel − 1))` px/s. Nivel 1 = 360 px/s, nivel 10 = 684 px/s.
  - Cada ladrillo roto suma `1 × nivel` px/s a la velocidad actual de la bola (nivel 1: +1, nivel 10: +10).
  - La velocidad nunca supera 900 px/s.
  - La aceleración se aplica al instante: se reescala `(vx, vy)` a la nueva velocidad sin cambiar la dirección.
  - Perder una vida, pasar de nivel o reiniciar la partida devuelve la bola a la velocidad base del nivel.
  - La velocidad de la pala no cambia.
  - Al romper el último ladrillo de los niveles 1 a 9: nuevo estado `levelclear` con el texto `Nivel N superado — Pulsa Espacio`. `Espacio` carga el nivel siguiente: ladrillos nuevos, bola sobre la pala, estado `serve`.
  - Vidas y puntos se conservan al pasar de nivel, sin bonus.
  - Al romper el último ladrillo del nivel 10: estado `win` con el texto `¡Victoria! Puntos: N — Pulsa Espacio`.
  - Game Over y Victoria reinician en el nivel 1 con 0 puntos y 3 vidas.
  - El HUD muestra `Nivel N/10` centrado arriba.
- La lógica de niveles y velocidad va en un archivo nuevo `levels.js`: `MAX_LEVEL`, `LEVEL_SPEED_STEP`, `BRICK_SPEED_STEP`, `MAX_BALL_SPEED`, `levelBaseSpeed()`, `accelerateBall()` y `nextLevel()`. Es un script clásico (sin ES modules) cargado en `index.html` entre `assets/spritesheet.js` y `game.js`.
- El resto del código nuevo (sonidos, silencio, HUD, mensajes, estado `levelclear` en `updateBall()`) va en `game.js`. La física de la bola sigue en `game.js`.

**Fuera de alcance (para specs futuras):**

- Disposiciones de ladrillos distintas por nivel, ladrillos grises o multigolpe.
- Vida extra al superar un nivel.
- Reintentar el nivel actual tras Game Over.
- Música de fondo y control de volumen.
- Guardar el estado de silencio, el nivel alcanzado o high scores.
- Pantalla de inicio, selección de nivel y pausa.
- Cambios en la velocidad de la pala o en el ángulo de rebote.
- Otras fuentes de aceleración (tiempo en juego, rebotes en la pala).

---

## Modelo de datos

```js
// Constantes nuevas (levels.js)
const MAX_LEVEL = 10;
const LEVEL_SPEED_STEP = 0.1; // +10% de BALL_SPEED por nivel
const BRICK_SPEED_STEP = 1; // px/s por ladrillo roto, multiplicado por el nivel
const MAX_BALL_SPEED = 900; // px/s

// Constantes nuevas (game.js)
const MUTE_KEY = "KeyM";

const SOUNDS = {
  bounce: new Audio("assets/sounds/ball-bounce.mp3"),
  break: new Audio("assets/sounds/break-sound.mp3"),
};

// Estado de la partida — campos nuevos y cambios
const state = {
  status: "serve", // 'serve' | 'playing' | 'levelclear' | 'gameover' | 'win'
  level: 1, // 1..MAX_LEVEL
  muted: false,
  ball: { x: 0, y: 0, vx: 0, vy: 0, speed: BALL_SPEED }, // speed = módulo actual en px/s
  // ...resto de campos de SPEC 01 y SPEC 02 sin cambios
};

// Velocidad base de la bola en el nivel actual, en px/s (levels.js)
function levelBaseSpeed() {
  return BALL_SPEED * (1 + LEVEL_SPEED_STEP * (state.level - 1));
}

// Reproduce una copia nueva del sonido; no hace nada si está silenciado
function playSound(name) {
  /* SOUNDS[name].cloneNode().play().catch(console.warn) */
}
```

Convenciones:

- `BALL_SPEED` (360) sigue siendo la velocidad base del nivel 1.
- `state.ball.speed` es la velocidad actual. `launchBall()` y `bounceOffPaddle()` usan `state.ball.speed` en lugar de `BALL_SPEED`.
- `state.ball.speed = levelBaseSpeed()` en `resetGame()`, en `nextLevel()` y al perder una vida. `placeBallOnPaddle()` no la toca, porque se llama en cada frame de `serve`.
- Al romper un ladrillo: `speed = Math.min(speed + BRICK_SPEED_STEP × level, MAX_BALL_SPEED)`, y `vx`, `vy` se multiplican por `nueva / anterior`.
- `bounceOffWalls()` solo reproduce `bounce` cuando la bola rebota de verdad (rama que corrige `x` o `y`).
- Las rutas de audio son relativas a `index.html`, igual que el spritesheet.

---

## Plan de implementación

1. **Sonidos de rebote y rotura.** Añadir `SOUNDS` y `playSound(name)` (clona el audio, llama a `play()` y captura el rechazo con `console.warn`). Llamar `playSound('bounce')` en cada rebote de `bounceOffWalls()` y en `bounceOffPaddle()`, y `playSound('break')` en `hitBrick()` tras romper el ladrillo. Prueba manual: al lanzar suena el rebote en paredes y pala, y la rotura al romper un ladrillo.
2. **Silencio con `M`.** Añadir `state.muted` y `MUTE_KEY`. En `keydown`, `M` (sin `e.repeat`) alterna `state.muted`. `playSound()` no hace nada si `state.muted`. `renderHud()` dibuja `Mute` (14px) bajo el score si está silenciado. Prueba manual: `M` silencia y muestra `Mute`; otra `M` lo reactiva.
3. **Nivel y velocidad base.** Añadir `MAX_LEVEL`, `LEVEL_SPEED_STEP`, `state.level`, `state.ball.speed` y `levelBaseSpeed()`. Sustituir `BALL_SPEED` por `state.ball.speed` en `launchBall()` y `bounceOffPaddle()`. `resetGame()` pone `level = 1` y `ball.speed = levelBaseSpeed()`; perder una vida también restablece `ball.speed`. `renderHud()` dibuja `Nivel N/10` centrado arriba. Prueba manual: en consola, `state.level = 5; state.ball.speed = levelBaseSpeed()` y lanzar: va más rápida y el HUD dice `Nivel 5/10`.
4. **Aceleración por ladrillo.** Añadir `BRICK_SPEED_STEP` y `MAX_BALL_SPEED`. En `hitBrick()`, tras romper el ladrillo, subir `ball.speed` con el tope y reescalar `vx`, `vy`. Prueba manual: en consola, `state.ball.speed` sube 1 por ladrillo en el nivel 1, y vuelve a 360 al perder una vida.
5. **Transición entre niveles y final.** En `updateBall()`, sin ladrillos vivos: `levelclear` si `level < MAX_LEVEL`, si no `win`. Crear `nextLevel()`: `level += 1`, `ball.speed = levelBaseSpeed()`, ladrillos nuevos, `explosions` vacío, `status = 'serve'`, bola sobre la pala; vidas y puntos intactos. `onSpace()` llama a `nextLevel()` en `levelclear`. `render()` muestra `Nivel N superado — Pulsa Espacio` en `levelclear` y `¡Victoria! Puntos: N — Pulsa Espacio` en `win`. Prueba manual: romper todos los ladrillos del nivel 1 muestra el mensaje y `Espacio` empieza el nivel 2.
6. **Mover la lógica de niveles a `levels.js`.** Crear `levels.js` con `MAX_LEVEL`, `LEVEL_SPEED_STEP`, `BRICK_SPEED_STEP`, `MAX_BALL_SPEED`, `levelBaseSpeed()`, `accelerateBall()` y `nextLevel()`, quitándolos de `game.js` sin cambiar su comportamiento. Añadir `<script src="levels.js"></script>` en `index.html` entre `assets/spritesheet.js` y `game.js`. Prueba manual: el juego se comporta igual que tras el paso 5 y la consola no muestra errores.

---

## Criterios de aceptación

- [x] Servida con `python -m http.server 8000`, `http://localhost:8000/` carga sin errores en la consola.
- [x] La bola suena con `ball-bounce.mp3` al rebotar en la pala.
- [x] La bola suena con `ball-bounce.mp3` al rebotar en las paredes izquierda, derecha y superior.
- [x] Romper un ladrillo suena con `break-sound.mp3` y no con `ball-bounce.mp3`.
- [x] Dos rebotes muy seguidos se oyen los dos; el segundo no corta al primero.
- [x] Perder la bola por abajo no reproduce ningún sonido.
- [x] Si un mp3 no carga, aparece un `console.warn` y el juego sigue jugable.
- [x] `M` silencia todos los sonidos y el HUD muestra `Mute`.
- [x] Una segunda `M` reactiva los sonidos y `Mute` desaparece.
- [x] `M` funciona en `serve`, `playing`, `levelclear`, `gameover` y `win`.
- [x] Al empezar, el HUD muestra `Nivel 1/10` centrado arriba y la bola va a 360 px/s.
- [x] Al empezar el nivel N, la bola va a `360 × (1 + 0,1 × (N − 1))` px/s (nivel 10 = 684 px/s).
- [x] Cada ladrillo roto en el nivel N sube `state.ball.speed` exactamente N px/s.
- [x] Al romper un ladrillo, la dirección de la bola es la misma que daría el rebote sin aceleración; solo cambia el módulo.
- [x] `state.ball.speed` nunca supera 900.
- [x] Rebotar en paredes y pala no cambia `state.ball.speed`.
- [x] Tras perder una vida, el siguiente saque va a la velocidad base del nivel.
- [x] Romper el último ladrillo de los niveles 1 a 9 muestra `Nivel N superado — Pulsa Espacio`.
- [x] `Espacio` en `levelclear` carga 72 ladrillos nuevos, la bola sobre la pala y el HUD con el nivel siguiente.
- [x] Puntos y vidas son los mismos antes y después de pasar de nivel.
- [x] Romper el último ladrillo del nivel 10 muestra `¡Victoria! Puntos: N — Pulsa Espacio` con la puntuación real.
- [x] `Espacio` en Game Over o Victoria reinicia en el nivel 1 con 0 puntos, 3 vidas y 72 ladrillos.
- [x] El sonido silenciado se mantiene tras reiniciar la partida.
- [ ] `levels.js` contiene `MAX_LEVEL`, `LEVEL_SPEED_STEP`, `BRICK_SPEED_STEP`, `MAX_BALL_SPEED`, `levelBaseSpeed()`, `accelerateBall()` y `nextLevel()`, y `game.js` no los define.
- [ ] `index.html` carga `assets/spritesheet.js`, `levels.js` y `game.js` en ese orden.
- [x] El repo no añade dependencias, `package.json` ni paso de build.

---

## Decisiones

- **Sí:** una sola spec para sonidos y niveles. Elegido por el usuario.
- **No:** dividir en dos specs (sonidos / niveles). Propuesto y descartado.
- **Sí:** `ball-bounce.mp3` en pala y paredes; en ladrillos solo `break-sound.mp3`. Un sonido claro por evento.
- **No:** los dos sonidos a la vez al romper un ladrillo, ni rebote solo en la pala.
- **Sí:** `cloneNode()` por evento. Los sonidos se solapan y ningún golpe queda mudo.
- **No:** reiniciar el mismo `Audio` con `currentTime = 0`. Corta el sonido anterior.
- **No:** Web Audio API. Más código sin necesidad para dos efectos cortos.
- **Sí:** `console.warn` si `play()` falla. Deja rastro sin romper el juego.
- **No:** ignorar el fallo sin aviso.
- **Sí:** tecla `M` para silenciar, sin persistencia. Cubre jugar en silencio sin tocar el navegador.
- **No:** guardar el silencio en `localStorage`. Va con la persistencia, en otra spec.
- **Sí:** +10% lineal por nivel (nivel 10 = 684 px/s). Difícil pero jugable.
- **No:** +5% (curva demasiado suave) ni +15% (846 px/s, más riesgo de atravesar ladrillos).
- **Sí:** +1 px/s × nivel por ladrillo roto. La aceleración dentro del nivel también crece con el nivel (nivel 1: 360 → 432; nivel 10 llega al tope en unos 22 ladrillos).
- **No:** +2 px/s × nivel (tope alcanzado ya desde el nivel 4) ni +0,5 px/s × nivel (casi imperceptible en niveles bajos).
- **No:** aceleración en porcentaje compuesto. Más difícil de prever y de verificar.
- **Sí:** tope de 900 px/s. Con `MAX_DT = 1/30` la bola avanza 30 px por frame como máximo, menos que pala + bola (32 px).
- **No:** sin tope. Obligaría a cambiar la colisión a barrido continuo.
- **Sí:** perder una vida vuelve a la velocidad base del nivel. Saque jugable tras un fallo.
- **No:** mantener la velocidad acumulada tras perder una vida.
- **Sí:** aceleración al instante reescalando `(vx, vy)`. Se nota en el mismo golpe y no altera la dirección.
- **No:** aplicarla en el próximo rebote en la pala.
- **Sí:** `state.ball.speed` guarda la velocidad actual. Evita recalcularla desde `(vx, vy)` y queda a cero durante `serve`.
- **Sí:** misma disposición de ladrillos en los 10 niveles. Solo cambia la velocidad.
- **No:** un diseño por nivel. Otra spec.
- **Sí:** estado `levelclear` con mensaje y `Espacio`. Da respiro y el mismo botón que en Game Over y Victoria.
- **No:** paso automático de nivel sin mensaje.
- **Sí:** vidas y puntos se conservan; Game Over y Victoria vuelven al nivel 1. Partida clásica.
- **No:** vida extra por nivel ni reintentar el nivel actual.
- **Sí:** `Nivel N/10` centrado arriba y `Mute` bajo el score. No choca con el score ni con las vidas.
- **Sí:** mensaje final `¡Victoria! Puntos: N — Pulsa Espacio`. Muestra el resultado de la partida completa.
- **Sí:** `nextLevel()` vacía `state.explosions`, igual que `resetGame()`.
- **Sí:** lógica de niveles y velocidad en `levels.js`. Pedido por el usuario tras implementar los pasos 1–5, para separar la progresión del bucle de juego.
- **No:** mover también la física de la bola (rebotes, `updateBall()`) ni crear `ball.js`. El archivo se llama `levels.js` y solo contiene la progresión.
- **Sí:** script clásico con globales, cargado antes de `game.js`. Mismo patrón que `spritesheet.js`; las funciones usan `state`, `createBricks()` y `placeBallOnPaddle()` de `game.js` solo al ejecutarse, no al cargar.
- **Nota:** queda sustituida la decisión de SPEC 01 "No: varios scripts" para la lógica de niveles.
- **Nota:** quedan sustituidos el criterio de SPEC 01 "la velocidad de la bola no cambia durante la partida" (ahora: sube con el nivel y con cada ladrillo roto) y el de SPEC 02 "el juego no reproduce ningún sonido".

---

## Riesgos

| Riesgo                                                                                 | Mitigación                                                                                                                                                    |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El navegador bloquea el audio antes de la primera interacción.                         | El primer sonido llega después de pulsar `Espacio`, que ya es una interacción. Si aun así falla, `console.warn` y el juego sigue.                             |
| A 900 px/s la bola atraviesa ladrillos o la pala.                                      | Con `MAX_DT = 1/30` avanza como máximo 30 px por frame, menos que ladrillo + bola (40 px) y pala + bola (32 px). La colisión AABB sigue detectando el solape. |
| A 900 px/s el solape con la pala es de pocos px y la bola puede entrar por el lateral. | Aceptado: `bounceOffPaddle()` ya recoloca la bola sobre la pala en cualquier solape mientras baja.                                                            |
| Muchos `console.warn` si el audio falla siempre.                                       | Aceptado: solo pasa con el audio roto, y el aviso ayuda a detectarlo.                                                                                         |
| Clones de `Audio` acumulados.                                                          | Cada clon no se guarda en ninguna variable y el navegador lo libera al terminar.                                                                              |

---

## Lo que **no** está en esta spec

- Diseños de ladrillos distintos por nivel y ladrillos especiales.
- Vida extra, reintentar nivel o selección de nivel.
- Música de fondo y volumen.
- Persistencia (silencio, nivel, high score).
- Pantalla de inicio y pausa.

Cada una de esas, si llega, va en su propia spec.
