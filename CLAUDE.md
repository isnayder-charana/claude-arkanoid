# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Language

Always respond to the user in Spanish in this project. Specs, code comments and in-game text are in Spanish too.

## Project

Arkanoid-style brick-breaker game in plain HTML, CSS and JavaScript with **zero dependencies** (no npm, no bundler, no build step, no test framework). Every feature is defined in a spec under `specs/` before it is coded (see "Workflow" below).

## Running

Serve the repo root with a local static server, not `file://`: `assets/spritesheet.js` loads the PNG into an offscreen canvas and the sounds are fetched by relative path.

```
python -m http.server 8000
```

Then open `http://localhost:8000/`. There are no automated tests; verification is manual against each spec's acceptance criteria. `node --check <file>.js` is a quick syntax check.

## Architecture

Classic global scripts (no ES modules), loaded by `index.html` in this order. The order matters:

1. `assets/spritesheet.js` — sprite data and drawing helpers.
2. `levels.js` — level progression and ball speed: `MAX_LEVEL`, `LEVEL_SPEED_STEP`, `BRICK_SPEED_STEP`, `MAX_BALL_SPEED`, `levelBaseSpeed()`, `accelerateBall()`, `nextLevel()`. It uses `state`, `BALL_SPEED`, `createBricks()` and `placeBallOnPaddle()` from `game.js`, but only at call time. Never at load time.
3. `game.js` — everything else: constants, the single `state` object, input, sounds (`SOUNDS`, `playSound()`), paddle, ball physics, bricks, explosions, HUD, `requestAnimationFrame` loop.

`style.css` only centers the fixed 800x600 canvas (no scaling).

Conventions in the code:

- One global `state` object holds all game state. `state.status` is `'serve' | 'playing' | 'levelclear' | 'gameover' | 'win'`. `Espacio` advances between states (`onSpace()`).
- Speeds are in px/s and updates use delta time (`dt` in seconds, capped by `MAX_DT = 1/30`). Explosion timers are in ms to match `EXPLOSION_DURATION`.
- Tunable values are `UPPER_SNAKE_CASE` constants at the top of their file, with a short comment giving the unit or the reason.
- Visual-only effects (explosions) live in their own arrays and never affect collision or scoring.
- New files are added only when a spec says so, as classic scripts loaded before `game.js`.

## Assets (`assets/`)

`assets/spritesheet.js` exposes:

- `SPRITES` — source rects (`sx, sy, sw, sh`) for `paddle`, `ball`, and `blocks.<color>` (colors: gray, red, yellow, cyan, magenta, hotpink, green).
- `EXPLOSION_FRAMES.<color>` — 4-frame brick-break animation per color; `EXPLOSION_DURATION = 150` ms (total, not per frame).
- `loadSpritesheet(cb)` — loads `assets/spritesheet-breakout.png` (path relative to the HTML page, so the page must sit at the repo root) and calls `cb` when ready.
- `drawSprite(ctx, name, x, y, w, h)` — `name` is `'paddle'`, `'ball'`, or `'block_<color>'`. No-op until the sheet is loaded.
- `drawFrame(ctx, frame, x, y, w, h)` — draws one explosion frame.

Sounds: `assets/sounds/ball-bounce.mp3`, `assets/sounds/break-sound.mp3`.

`__MACOSX/` and `.DS_Store` files are zip-extraction junk; ignore them.

## Workflow: spec-driven development

Features go through two project skills. `.claude/skills/` symlinks into `.agents/skills/`, sourced from `Klerith/fernando-skills` per `skills-lock.json`.

- `/spec <feature description>` — asks clarifying questions in blocks, then writes `specs/NN-slug.md` with status `Borrador`. It never writes code.
- `/spec-impl <NN-slug>` — only runs if the spec says `Aprobado`. It needs a clean working tree. It creates the branch `spec-NN-slug`, then implements the plan one step at a time and pauses after each step for diff review.

`specs/.spec-config.yml` sets `AutoCreateBranch: true` and `AutoCommitSteps: false`. Claude never commits: the user commits, merges into `main` and changes spec states.

### Spec states

`Borrador` → `Aprobado` → `Implementado` (also `En revisión`, `Obsoleto`). Only the user moves a spec to `Aprobado` or `Implementado`. The agent never does.

### Spec format

Specs are written in Spanish and follow the structure of the existing ones (`01-mvp-jugable.md`, `02-explosion-ladrillos.md`, `03-sonidos-y-niveles.md`):

```markdown
# SPEC NN — Título corto

> **Estado:** Borrador
> **Depende de:** SPEC 01, SPEC 02 (or `—`)
> **Fecha:** YYYY-MM-DD
> **Objetivo:** One sentence.
```

Sections in this order, separated by `---`:

1. `## Alcance` — `**Dentro:**` and `**Fuera de alcance (para specs futuras):**`.
2. `## Modelo de datos` — real JS with the actual names. Plus `Convenciones:` bullets.
3. `## Plan de implementación` — numbered, bold step titles. Each step leaves the game runnable and ends with `Prueba manual: …`.
4. `## Criterios de aceptación` — boolean `- [ ]` checklist. The user ticks them `- [x]` when verifying.
5. `## Decisiones` — `- **Sí:** …` / `- **No:** …` pairs, each with a short reason. `- **Nota:** …` records criteria or decisions of earlier specs that this one supersedes.
6. `## Riesgos` — table `| Riesgo | Mitigación |`. Optional.
7. `## Lo que **no** está en esta spec` — closing list, ending with "Cada una de esas, si llega, va en su propia spec."

### Rules during implementation

- Implement exactly what the spec says. If something looks suboptimal, say so but do not change it silently.
- If the user asks for a change mid-implementation or after it, update the spec first. Add or adjust the scope, the plan step, the criteria (unticked) and a decision. Then change the code.
- Requests outside the spec's scope go into a future spec, not into the current branch.
- When a spec changes behaviour promised by an earlier spec, record it as a `**Nota:**` in the new spec's `## Decisiones`. Do not edit the old spec.
