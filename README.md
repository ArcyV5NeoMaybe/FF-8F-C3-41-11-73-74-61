# Chess engine integration

This repository contains the Chess.com userscript integration and a reproducible Emscripten build for Drawfish and Patricia.

## Engine sources

- Drawfish: https://github.com/nmrugg/Drawfish (GPL-3.0)
- Patricia 5.1: https://github.com/Adam-Kulju/Patricia (MIT)

## Build and publish

Run **Actions → Build chess engines (WASM) → Run workflow**. The workflow fetches upstream source, patches the UCI input loop for browser-worker message queues, builds the WASM modules, and publishes generated files under `dist/` on the feature branch. The userscript loads the generated JS and WASM from that branch.

Patricia embeds its three NNUE network files in the Emscripten virtual filesystem. The worker adapter forwards UCI commands from `postMessage` into the asynchronous C++ input queue and returns engine output through `postMessage`.

## Browser requirements

Both builds use Emscripten pthreads. The browser must provide `SharedArrayBuffer` and cross-origin isolation (`crossOriginIsolated === true`). The userscript checks this before starting either engine and reports an error if the page does not meet the requirement.

## Validation status

The engine choices and per-engine UCI settings are wired into the userscript. A successful compile is not by itself proof of a working engine: each build still needs a browser test of `uci` → `uciok`, `isready` → `readyok`, and `position` + `go depth`. Do not treat an engine as verified until those tests pass.

## License notes

The original license texts are included in `licenses/`. Drawfish is GPL-3.0; keep its corresponding source and build modifications available when distributing the compiled engine. Patricia is MIT-licensed; retain its license and attribution with the distributed build.
