# Chess engine integration

This repository is the integration workspace for the Chess.com userscript and its local UCI engines.

## Upstream engines

- Drawfish: https://github.com/nmrugg/Drawfish (GPL-3.0)
- Patricia: https://github.com/Adam-Kulju/Patricia (MIT)

## Build

Run **Actions → Build chess engines (WASM) → Run workflow**. The workflow fetches the upstream source trees and builds Emscripten outputs into the `chess-engines-wasm` artifact.

## Integration status

The Emscripten build outputs are only the compilation stage. They are not yet registered in the userscript. The userscript currently expects a browser Worker that accepts UCI strings through `postMessage` and emits UCI output through `onmessage`. A plain Emscripten executable does not provide that transport automatically.

Patricia also uses C++ threads. Its pthread build requires browser SharedArrayBuffer support and cross-origin isolation; ordinary pages such as Chess.com may not provide that. The worker/UCI adapter and single-thread compatibility need to be completed and smoke-tested before these engines can be advertised as working choices.

No engine is marked as working until it passes a browser UCI handshake (`uci` → `uciok`), `isready` → `readyok`, and a real `position` + `go depth` test.

## License notes

Drawfish is GPL-3.0. If its compiled binary is distributed with the userscript, the corresponding source and GPL notices must also be made available. Patricia is MIT-licensed. Keep each engine's license and attribution with its distributed build.
