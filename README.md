# ارسم وتذكّر: Draw & Remember

A fast-paced "draw and remember" party game for groups: memorize a set of words, draw them from memory, then get quizzed on what you drew. Arabic-first, fully trilingual. A single static site, no backend, no build step, no account needed.

**Live:** https://draw.malto.icu

## Features

- Trilingual UI and word bank: Arabic (default, RTL), French, English
- Two play modes: **Sequential** (one word revealed at a time, on a timer) and **Classic** (study all words together, then draw blind)
- Auto-scored recall quiz at the end, with a per-browser leaderboard
- Optional spoken-word narration (Web Speech API), off by default, toggled independently from sound effects
- **Judge mode**: one person controls the screen and reads words aloud to the group; they see the full, in-order answer list and record a simple Correct/Wrong call instead of guessing from a picker
- Full keyboard control (see the in-app rules/shortcuts panel, press `?`)
- Dark mode follows system preference

## Running locally

No build step, plain HTML/CSS/JS using native ES modules.

```bash
git clone https://github.com/MALTOisHERE/draw.git
cd draw
python -m http.server 8080
# open http://localhost:8080
```

## Project structure

```
index.html       markup only
css/style.css     all styles
js/
  i18n.js         strings + word banks
  state.js        persisted game state (localStorage)
  audio.js         beep sound effects
  speech.js        word narration (Web Speech API)
  helpers.js       shared utilities, countdown timer
  screens.js       setup / play / quiz / results screens
  main.js          bootstrap, masthead, keyboard shortcuts
```

## Deployment

Ships as a container image (`nginx:alpine` serving the static files), built and pushed to `ghcr.io/maltoishere/draw` by the `Build and Publish Image` GitHub Action. The VPS pulls that image and runs it via `docker-compose.yml`:

```bash
docker compose pull
docker compose up -d
```

Build the image locally instead of pulling it with `docker build -t draw . && docker run -p 8080:80 draw`.

All game state lives in each visitor's own browser `localStorage`. There's no backend and no shared database, so every visitor automatically gets their own private, isolated game with nothing to configure.
