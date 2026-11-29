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

1. Pick one from the pinned **Roadmap** issue or the `good first issue` label.
2. Comment that you want it. We assign it to you so two people don't do the same work.
3. If you go quiet for two weeks, the issue opens up again.
4. For a new idea, open a proposal with the template first.

## Ideas to start with

* English version of the game (see the open translation issue).
* A new district type or a new enemy type.
* Gamepad support.
