// Constantes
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

const MAX_DT = 1 / 30; // evita saltos grandes con la pestaña en segundo plano

// Estado de la partida
const state = {
  status: "serve", // 'serve' | 'playing' | 'gameover' | 'win'
  score: 0,
  lives: START_LIVES,
  paddle: { x: (CANVAS_W - PADDLE_W) / 2 }, // y fijo = PADDLE_Y
  ball: { x: 0, y: 0, vx: 0, vy: 0 }, // x, y = esquina superior izquierda
  bricks: [],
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
  if (setKey(e.code, true)) e.preventDefault();
});

window.addEventListener("keyup", (e) => {
  if (setKey(e.code, false)) e.preventDefault();
});

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  state.input.mouseX = e.clientX - rect.left;
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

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

function update(dt) {
  updatePaddle(dt);
}

function render() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawSprite(ctx, "paddle", state.paddle.x, PADDLE_Y, PADDLE_W, PADDLE_H);
}

function loop(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.min((now - lastTime) / 1000, MAX_DT);
  lastTime = now;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

loadSpritesheet(() => {
  requestAnimationFrame(loop);
});
