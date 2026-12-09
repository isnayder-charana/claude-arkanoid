// Constantes
const CANVAS_W = 800;
const CANVAS_H = 600;

const PADDLE_W = 120; // sprite 'paddle' escalado desde 162x14
const PADDLE_H = 16;
const PADDLE_Y = 560; // borde superior de la pala
const PADDLE_SPEED = 480; // px/s con teclado

const BALL_SIZE = 16; // sprite 'ball' a tamaño nativo
const BALL_SPEED = 360; // px/s, velocidad base del nivel 1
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

const MAX_LEVEL = 10;
const LEVEL_SPEED_STEP = 0.1; // +10% de BALL_SPEED por nivel
const BRICK_SPEED_STEP = 1; // px/s por ladrillo roto, multiplicado por el nivel
const MAX_BALL_SPEED = 900; // px/s; con MAX_DT avanza <= 30 px/frame (< pala + bola)

const MAX_DT = 1 / 30; // evita saltos grandes con la pestaña en segundo plano

// Sonidos: rutas relativas a index.html
const MUTE_KEY = "KeyM";
const SOUNDS = {
  bounce: new Audio("assets/sounds/ball-bounce.mp3"),
  break: new Audio("assets/sounds/break-sound.mp3"),
};

// Estado de la partida
const state = {
  status: "serve", // 'serve' | 'playing' | 'levelclear' | 'gameover' | 'win'
  score: 0,
  lives: START_LIVES,
  level: 1, // 1..MAX_LEVEL
  muted: false, // no se guarda entre sesiones
  paddle: { x: (CANVAS_W - PADDLE_W) / 2 }, // y fijo = PADDLE_Y
  ball: { x: 0, y: 0, vx: 0, vy: 0, speed: BALL_SPEED }, // x, y = esquina superior izquierda; speed en px/s
  bricks: [],
  explosions: [], // { x, y, color, elapsed } — elapsed en ms
  input: { left: false, right: false, mouseX: null },
};

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let lastTime = null;

// Entrada
const LEFT_KEYS = ["ArrowLeft", "KeyA"];
const RIGHT_KEYS = ["ArrowRight", "KeyD"];

function setKey(code, pressed) {
  if (LEFT_KEYS.includes(code)) state.input.left = pressed;
  else if (RIGHT_KEYS.includes(code)) state.input.right = pressed;
  else return false;
  return true;
}

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) onSpace();
    return;
  }
  if (e.code === MUTE_KEY) {
    if (!e.repeat) state.muted = !state.muted;
    return;
  }
  if (setKey(e.code, true)) e.preventDefault();
});

window.addEventListener("keyup", (e) => {
  if (setKey(e.code, false)) e.preventDefault();
});

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  state.input.mouseX = e.clientX - rect.left;
});

function onSpace() {
  if (state.status === "serve") launchBall();
  else if (state.status === "levelclear") nextLevel();
  else if (state.status === "gameover" || state.status === "win") resetGame();
}

function resetGame() {
  state.score = 0;
  state.lives = START_LIVES;
  state.level = 1;
  state.ball.speed = levelBaseSpeed();
  state.bricks = createBricks();
  state.explosions = [];
  state.status = "serve";
  placeBallOnPaddle();
}

// Cada evento usa una copia nueva para que los sonidos se solapen sin cortarse.
function playSound(name) {
  if (state.muted) return;
  const sound = SOUNDS[name].cloneNode();
  sound.play().catch((err) => console.warn("No se pudo reproducir '" + name + "':", err));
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

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Pala
function updatePaddle(dt) {
  const paddle = state.paddle;
  const input = state.input;

  // El ratón centra la pala en su X; se consume para que el teclado siga funcionando.
  if (input.mouseX !== null) {
    paddle.x = input.mouseX - PADDLE_W / 2;
    input.mouseX = null;
  }

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  paddle.x += dir * PADDLE_SPEED * dt;

  paddle.x = clamp(paddle.x, 0, CANVAS_W - PADDLE_W);
}

// Bola
// Velocidad base de la bola en el nivel actual, en px/s.
function levelBaseSpeed() {
  return BALL_SPEED * (1 + LEVEL_SPEED_STEP * (state.level - 1));
}

// No toca ball.speed: se llama en cada frame de 'serve'.
function placeBallOnPaddle() {
  const ball = state.ball;
  ball.x = state.paddle.x + PADDLE_W / 2 - BALL_SIZE / 2;
  ball.y = PADDLE_Y - BALL_SIZE;
  ball.vx = 0;
  ball.vy = 0;
}

function launchBall() {
  // Ángulo 0°: recta hacia arriba.
  state.ball.vx = 0;
  state.ball.vy = -state.ball.speed;
  state.status = "playing";
}

function bounceOffWalls() {
  const ball = state.ball;

  if (ball.x < 0) {
    ball.x = 0;
    ball.vx = Math.abs(ball.vx);
    playSound("bounce");
  } else if (ball.x + BALL_SIZE > CANVAS_W) {
    ball.x = CANVAS_W - BALL_SIZE;
    ball.vx = -Math.abs(ball.vx);
    playSound("bounce");
  }

  if (ball.y < 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
    playSound("bounce");
  }
}

function bounceOffPaddle() {
  const ball = state.ball;
  const paddleX = state.paddle.x;

  if (ball.vy <= 0) return; // solo si baja

  const overlaps =
    ball.x + BALL_SIZE > paddleX &&
    ball.x < paddleX + PADDLE_W &&
    ball.y + BALL_SIZE > PADDLE_Y &&
    ball.y < PADDLE_Y + PADDLE_H;
  if (!overlaps) return;

  const ballCenter = ball.x + BALL_SIZE / 2;
  const paddleCenter = paddleX + PADDLE_W / 2;
  // Se limita a [-1, 1] porque la bola puede tocar la pala con su centro fuera de ella.
  const offset = clamp((ballCenter - paddleCenter) / (PADDLE_W / 2), -1, 1);
  const angle = offset * MAX_BOUNCE_ANGLE;

  ball.vx = ball.speed * Math.sin(angle);
  ball.vy = -ball.speed * Math.cos(angle); // siempre hacia arriba
  ball.y = PADDLE_Y - BALL_SIZE;
  playSound("bounce");
}

// Ladrillos
function createBricks() {
  const bricks = [];
  for (let row = 0; row < BRICK_ROWS; row++) {
    for (let col = 0; col < BRICK_COLS; col++) {
      bricks.push({
        x: BRICK_OFFSET_X + col * BRICK_W,
        y: BRICK_OFFSET_Y + row * BRICK_H,
        color: ROW_COLORS[row],
        alive: true,
      });
    }
  }
  return bricks;
}

// Como máximo un ladrillo por frame (AABB).
function hitBrick() {
  const ball = state.ball;

  for (const brick of state.bricks) {
    if (!brick.alive) continue;

    const overlapX =
      Math.min(ball.x + BALL_SIZE, brick.x + BRICK_W) - Math.max(ball.x, brick.x);
    const overlapY =
      Math.min(ball.y + BALL_SIZE, brick.y + BRICK_H) - Math.max(ball.y, brick.y);
    if (overlapX <= 0 || overlapY <= 0) continue;

    // Rebote en el eje de menor solapamiento; se saca la bola del ladrillo.
    if (overlapX < overlapY) {
      ball.vx = -ball.vx;
      ball.x += ball.x < brick.x ? -overlapX : overlapX;
    } else {
      ball.vy = -ball.vy;
      ball.y += ball.y < brick.y ? -overlapY : overlapY;
    }

    brick.alive = false;
    state.explosions.push({ x: brick.x, y: brick.y, color: brick.color, elapsed: 0 });
    state.score += BRICK_POINTS;
    playSound("break");
    accelerateBall();
    return;
  }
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

function updateBall(dt) {
  if (state.status === "serve") {
    placeBallOnPaddle();
    return;
  }
  if (state.status !== "playing") return;

  const ball = state.ball;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  bounceOffWalls();
  hitBrick();
  if (state.bricks.every((brick) => !brick.alive)) {
    state.status = state.level < MAX_LEVEL ? "levelclear" : "win";
    return;
  }
  bounceOffPaddle();

  // Bola perdida por abajo: resta una vida.
  if (ball.y > CANVAS_H) {
    state.lives -= 1;
    ball.speed = levelBaseSpeed();
    if (state.lives <= 0) {
      state.status = "gameover";
    } else {
      state.status = "serve";
      placeBallOnPaddle();
    }
  }
}

// Explosiones: solo visuales; se animan en cualquier estado.
function updateExplosions(dt) {
  for (const e of state.explosions) e.elapsed += dt * 1000;
  state.explosions = state.explosions.filter((e) => e.elapsed < EXPLOSION_DURATION);
}

function update(dt) {
  updatePaddle(dt);
  updateBall(dt);
  updateExplosions(dt);
}

function render() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  for (const brick of state.bricks) {
    if (brick.alive) {
      drawSprite(ctx, "block_" + brick.color, brick.x, brick.y, BRICK_W, BRICK_H);
    }
  }

  for (const e of state.explosions) {
    const frame = Math.min(Math.floor(e.elapsed / (EXPLOSION_DURATION / 4)), 3);
    drawFrame(ctx, EXPLOSION_FRAMES[e.color][frame], e.x, e.y, BRICK_W, BRICK_H);
  }

  drawSprite(ctx, "paddle", state.paddle.x, PADDLE_Y, PADDLE_W, PADDLE_H);
  if (state.status === "serve" || state.status === "playing") {
    drawSprite(ctx, "ball", state.ball.x, state.ball.y, BALL_SIZE, BALL_SIZE);
  }

  renderHud();

  if (state.status === "gameover") renderMessage("Game Over — Pulsa Espacio");
  else if (state.status === "levelclear") renderMessage("Nivel " + state.level + " superado — Pulsa Espacio");
  else if (state.status === "win") renderMessage("¡Victoria! Puntos: " + state.score + " — Pulsa Espacio");
}

function renderHud() {
  ctx.fillStyle = "#fff";
  ctx.font = "20px sans-serif";
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillText("Score: " + state.score, 16, 30);

  ctx.textAlign = "center";
  ctx.fillText("Nivel " + state.level + "/" + MAX_LEVEL, CANVAS_W / 2, 30);
  ctx.textAlign = "left";

  if (state.muted) {
    ctx.font = "14px sans-serif";
    ctx.fillText("Mute", 16, 50);
  }

  // Vidas: una bola por vida, alineadas a la derecha.
  const LIFE_ICON = 16;
  const LIFE_GAP = 6;
  const iconsW = state.lives * LIFE_ICON + Math.max(0, state.lives - 1) * LIFE_GAP;
  const iconsX = CANVAS_W - 16 - iconsW;
  for (let i = 0; i < state.lives; i++) {
    drawSprite(ctx, "ball", iconsX + i * (LIFE_ICON + LIFE_GAP), 30 - LIFE_ICON / 2, LIFE_ICON, LIFE_ICON);
  }
}

function renderMessage(text) {
  ctx.fillStyle = "#fff";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, CANVAS_W / 2, CANVAS_H / 2);
}

function loop(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.min((now - lastTime) / 1000, MAX_DT);
  lastTime = now;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

state.bricks = createBricks();

loadSpritesheet(() => {
  requestAnimationFrame(loop);
});
