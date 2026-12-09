# Juego de Arkanoid

Juego de romper ladrillos al estilo Arkanoid hecho con HTML, CSS y JavaScript, sin dependencias: sin npm, sin bundler y sin paso de build. Se juega en el navegador.

## Cómo jugar

1. Sirve la carpeta del proyecto con un servidor estático local:

   ```
   python -m http.server 8000
   ```

2. Abre `http://localhost:8000/`.

No abras `index.html` con `file://`: el spritesheet y los sonidos se cargan por ruta relativa y no funcionarían.

### Controles

| Tecla / acción        | Efecto                                                               |
| --------------------- | -------------------------------------------------------------------- |
| `←` `→` o `A` `D`     | Mover la pala                                                        |
| Ratón sobre el canvas | La pala sigue al cursor                                              |
| `Espacio`             | Lanzar la bola, pasar al nivel siguiente o reiniciar tras terminar   |
| `M`                   | Silenciar / reactivar los sonidos                                    |

### Reglas

- Cada nivel tiene 72 ladrillos en 6 filas de colores. Cada ladrillo vale 10 puntos.
- Empiezas con 3 vidas. Si la bola cae por abajo pierdes una vida; con 0 vidas, Game Over.
- El ángulo de rebote depende de dónde golpea la bola en la pala: en los extremos sale más inclinada.
- Hay 10 niveles. Al romper todos los ladrillos aparece `Nivel N superado — Pulsa Espacio`. Vidas y puntos se conservan entre niveles.
- La bola acelera:
  - Cada nivel empieza un 10% más rápido que el anterior: 360 px/s en el nivel 1 y 684 px/s en el nivel 10.
  - Cada ladrillo roto suma tantos px/s como el número del nivel, hasta un máximo de 900 px/s.
  - Al perder una vida, la bola vuelve a la velocidad base del nivel.
- Al superar el nivel 10 aparece `¡Victoria! Puntos: N — Pulsa Espacio`. Tras Game Over o Victoria, `Espacio` reinicia desde el nivel 1.
- El HUD muestra la puntuación, el nivel (`Nivel N/10`), las vidas como bolas y `Mute` cuando el sonido está silenciado.
- Al romperse, cada ladrillo muestra una animación de explosión de su color y suena un efecto. Los rebotes en pala y paredes también suenan.

## Estructura del proyecto

```
index.html            Página con el canvas de 800x600; carga los scripts
style.css             Centra el canvas
game.js               Estado, entrada, sonidos, física de la bola, ladrillos, HUD y bucle
levels.js             Niveles y velocidad de la bola
assets/
  spritesheet.js      Datos del spritesheet y funciones de dibujo
  spritesheet-breakout.png
  sounds/             ball-bounce.mp3, break-sound.mp3
specs/                Especificaciones de cada funcionalidad
```

Los scripts son clásicos, no ES modules, y comparten variables globales. `index.html` los carga en este orden: `assets/spritesheet.js`, `levels.js` y `game.js`.

## Desarrollo guiado por specs

Cada funcionalidad se define en una spec antes de programarla:

1. `/spec <descripción>` hace preguntas y escribe `specs/NN-slug.md` en estado `Borrador`.
2. Revisas la spec y la cambias a `Aprobado`.
3. `/spec-impl NN-slug` crea la rama `spec-NN-slug` e implementa el plan paso a paso, con revisión de cada paso.
4. Verificas los criterios de aceptación, marcas la spec como `Implementado` y fusionas en `main`.

### Specs

| Spec                                                       | Contenido                                                         | Estado       |
| ---------------------------------------------------------- | ----------------------------------------------------------------- | ------------ |
| [01 — MVP jugable](specs/01-mvp-jugable.md)                | Pala, bola, ladrillos, puntos, vidas, Game Over y Victoria        | Implementado |
| [02 — Explosión de ladrillos](specs/02-explosion-ladrillos.md) | Animación de explosión de 4 frames al romper un ladrillo       | Implementado |
| [03 — Sonidos y niveles](specs/03-sonidos-y-niveles.md)    | Sonidos, tecla de silencio, 10 niveles y bola que acelera         | Implementado |

### Pendiente para futuras specs

- Diseños de ladrillos distintos por nivel, ladrillos grises y power-ups.
- Pantalla de inicio y pausa.
- High scores y persistencia.
- Música de fondo y control de volumen.
- Móvil / táctil y escalado del canvas.
