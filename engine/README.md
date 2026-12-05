# Witty Alien Engine R1

Witty Alien Engine is an independent chess-engine project. It combines a legal-move/rules layer (`chess.js`), iterative-deepening negamax with alpha-beta pruning, quiescence search, a transposition table, material/positional evaluation, and optional move ordering from the Witty Alien R1 ONNX policy.

## Current scope

- UCI command support: `uci`, `isready`, `ucinewgame`, `position`, `go depth N`, `setoption`, and `quit`.
- Search is capped at depth 12 and uses a 4-second search budget in the included adapters.
- The ONNX policy is optional. If it cannot load, the engine continues using its own search and evaluation.
- The policy currently ranks root legal moves; the search/evaluation decides the final move.
- This is an early R1 engine, not Stockfish-strength, and no Elo is claimed.

## Run locally

```sh
npm install
npm test
npm run build
npm run uci
```

## UCI example

```text
uci
isready
position startpos
go depth 4
```

The browser worker adapter is `src/uci-worker.js`. Build it with `npm run build`, create it using `new Worker(url, { type: "module" })`, and send UCI command strings; each response is a UCI line.

This engine is intended for offline play, analysis, and learning—not automated moves in live rated games.
