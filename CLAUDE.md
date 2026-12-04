# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Language

Always respond to the user in Spanish in this project.

## Project

Arkanoid-style brick-breaker game in plain HTML, CSS and JavaScript with **zero dependencies** (no npm, no bundler, no build step, no test framework). The game is not implemented yet — only assets exist. README is in Spanish; specs may be written in Spanish too.

## Running

Open `index.html` (once it exists) through a local static server rather than `file://`, because `assets/spritesheet.js` loads the PNG into an offscreen canvas and the sound files are fetched by relative path. For example:

```
python -m http.server 8000
```

## Assets (`assets/`)

`assets/spritesheet.js` is a classic global script (no ES modules) that must be loaded before game code. It exposes:

- `SPRITES` — source rects (`sx, sy, sw, sh`) for `paddle`, `ball`, and `blocks.<color>` (colors: gray, red, yellow, cyan, magenta, hotpink, green).
- `EXPLOSION_FRAMES.<color>` — 4-frame brick-break animation per color; `EXPLOSION_DURATION = 150` ms.
- `loadSpritesheet(cb)` — loads `assets/spritesheet-breakout.png` (path relative to the HTML page, so the page must sit at the repo root) and calls `cb` when ready.
- `drawSprite(ctx, name, x, y, w, h)` — `name` is `'paddle'`, `'ball'`, or `'block_<color>'`. No-op until the sheet is loaded.
- `drawFrame(ctx, frame, x, y, w, h)` — draws one explosion frame.

Sounds: `assets/sounds/ball-bounce.mp3`, `assets/sounds/break-sound.mp3`.

`__MACOSX/` and `.DS_Store` files are zip-extraction junk; ignore them.

## Workflow: spec-driven development

Features are designed and implemented through two project skills (`.claude/skills/` symlinks into `.agents/skills/`, sourced from `Klerith/fernando-skills` per `skills-lock.json`):

- `/spec <feature description>` — asks clarifying questions, then writes `specs/NN-slug.md` (two-digit sequential number) with status `Draft`, and seeds `specs/.spec-config.yml` (`AutoCreateBranch`, `AutoCommitSteps`). It never writes code.
- `/spec-impl <NN-slug>` — only proceeds if the spec's status means "Approved" (the human changes it, never the agent). Creates/switches to branch `spec-NN-slug`, then implements step by step with pauses for diff review. With `AutoCommitSteps: true`, commits each step as `spec-NN-step-MM`.

`/spec-impl` depends on git, but the directory is not yet a git repository — `git init` is required first.
