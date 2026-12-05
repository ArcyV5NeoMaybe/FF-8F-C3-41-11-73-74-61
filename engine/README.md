# Vortex Chess Engine 1.0

Vortex Chess Engine (VCE) is an independent chess-engine project. It combines a legal-move/rules layer (`chess.js`), iterative-deepening negamax with alpha-beta pruning, quiescence search, a transposition table, material/positional evaluation, and optional move ordering from the separately trained Witty Alien R1 ONNX policy.

## Engine identity

- Engine: Vortex Chess Engine
- Version line: Vortex 1.0
- Playing concept: develop Alien Gambit-oriented opening choices while adapting when an opponent does not follow the expected line.
- Witty Alien R1 is the name of the existing policy model, not the engine itself.

## Current scope

- UCI command support: `uci`, `isready`, `ucinewgame`, `position`, `go depth N`, `setoption`, and `quit`.
- Search is capped at depth 12 and uses a 4-second search budget in the included adapters.
- The ONNX policy is optional. If it cannot load, the engine continues using its own search and evaluation.
- The policy currently ranks root legal moves; the search/evaluation decides the final move.
- Alien Gambit opening-book logic has not been implemented yet.
- This is an early prototype, not Stockfish-strength, and no Elo is claimed.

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

The search core can run locally after dependencies are installed. The optional Witty Alien R1 policy requires network access to download ONNX Runtime Web and the model on first use.