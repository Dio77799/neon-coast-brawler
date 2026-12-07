# Contributing

Thanks for helping. A few rules keep the game small and easy to review:

1. **No dependencies and no build step.** Plain HTML, CSS and classic scripts loaded in order from `index.html`,
   so the game still opens with a double click. If something truly needs a library, open an issue first.
2. **Nothing leaves the device.** No analytics, no remote fonts, no uploads. The Content Security Policy in
   `index.html` blocks every connection; keep it that way.
3. **Everything is drawn with code.** No image, font or audio files: characters go in `motor/dibujo.js`, sounds and
   music in `motor/base.js`.
4. **Content goes in `config.js` and `distritos.js`**, not in the engine. A new level type is the exception.
5. Scripts share the global scope: a top level name can't repeat across files.
6. Small pull requests, one change each. Say how you tested it (keyboard, mouse or phone).

## How to take an issue

First time contributing? You are welcome here. Small steps are fine, and we will help you get to the finish.

1. An issue labeled `good first issue` or `help wanted` is open to anyone. Comment that you are taking it and start,
   no need to wait for approval.
2. If you go quiet for two weeks, someone else can pick it up.
3. A new idea starts with an issue, so we agree on the approach before you write code.

## Ideas to start with

* English version of the game (see the open translation issue).
* A new district type or a new enemy type.
* Gamepad support.
