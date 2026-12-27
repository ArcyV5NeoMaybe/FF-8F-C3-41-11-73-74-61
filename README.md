# Chess engine integration

This repository contains the Chess.com userscript integration and a reproducible Emscripten build for Drawfish and Patricia.

## Engine sources

- Drawfish: https://github.com/nmrugg/Drawfish (GPL-3.0)
- Patricia 5.1: https://github.com/Adam-Kulju/Patricia (MIT)

## Build and publish

Run **Actions → Build chess engines (WASM) → Run workflow**. The workflow fetches upstream source, patches the engines for single-threaded execution, builds the WASM modules, and publishes generated files under `dist/` on the feature branch. The userscript loads the generated JS and WASM from that branch.

Patricia embeds its three NNUE network files in the Emscripten virtual filesystem. The worker adapter batches UCI commands into synchronous Emscripten stdin. It starts a fresh engine instance for each bounded `go` search, then returns the engine output through `postMessage`.


## Addicted Caro Kann

- Source: `engines/addicted-caro-kann/source.cpp.gz.b64` (gzip-compressed C++ source; the WASM workflow expands it before compiling).
- Browser build: `dist/addicted-caro-kann.js` and `dist/addicted-caro-kann.wasm`.
- Userscript engine name: **Addicted Caro Kann — Caro-Kann Specialist**.
- Skill Level range: **1–9**. Level 9 is the maximum and carries a **2200 Elo target**, not a measured or independently verified rating. The source's lower-level Elo values are also target estimates.
- Includes a Caro-Kann opening book and general UCI search outside book lines.

## Browser requirements

Both browser builds are single-threaded and do not require `SharedArrayBuffer`, COOP, COEP, or cross-origin isolation. Searches run synchronously inside the engine worker, so a `stop` command is handled after the current bounded search completes. Each `go` starts a fresh engine instance, so the transposition table does not persist between moves.

## Validation status

The CI workflow runs a Node smoke test for each engine: UCI handshake, option setting, `isready`, a start position, and `go depth 2` with a returned `bestmove`. This verifies the compiled engine and UCI bridge. A final in-browser test on Chess.com is still needed to verify the userscript's download, Worker, and page integration.

## License notes

The original license texts are included in `licenses/`. Drawfish is GPL-3.0; keep its corresponding source and build modifications available when distributing the compiled engine. Patricia is MIT-licensed; retain its license and attribution with the distributed build.
