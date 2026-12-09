// Niveles y velocidad de la bola.
// Script clásico: se carga después de assets/spritesheet.js y antes de game.js.
// Usa state, BALL_SPEED, createBricks() y placeBallOnPaddle() de game.js solo al ejecutarse.

const MAX_LEVEL = 10;
const LEVEL_SPEED_STEP = 0.1; // +10% de BALL_SPEED por nivel
const BRICK_SPEED_STEP = 1; // px/s por ladrillo roto, multiplicado por el nivel
const MAX_BALL_SPEED = 900; // px/s; con MAX_DT avanza <= 30 px/frame (< pala + bola)

// Velocidad base de la bola en el nivel actual, en px/s.
function levelBaseSpeed() {
  return BALL_SPEED * (1 + LEVEL_SPEED_STEP * (state.level - 1));
}

// Sube la velocidad tras romper un ladrillo; reescala (vx, vy) sin cambiar la dirección.
function accelerateBall() {
  const ball = state.ball;
  const newSpeed = Math.min(ball.speed + BRICK_SPEED_STEP * state.level, MAX_BALL_SPEED);
  const scale = newSpeed / ball.speed;
  ball.vx *= scale;
  ball.vy *= scale;
  ball.speed = newSpeed;
}

// Carga el nivel siguiente; vidas y puntos se conservan.
function nextLevel() {
  state.level += 1;
  state.ball.speed = levelBaseSpeed();
  state.bricks = createBricks();
  state.explosions = [];
  state.status = "serve";
  placeBallOnPaddle();
}
