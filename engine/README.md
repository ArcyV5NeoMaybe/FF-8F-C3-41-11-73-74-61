# Vortex Chess Engine 1.0

Vortex Chess Engine (VCE) is an independent chess-engine project. It combines a legal-move/rules layer (`chess.js`), iterative-deepening negamax with alpha-beta pruning, quiescence search, a transposition table, material/positional evaluation, and optional move ordering from the separately trained Witty Alien R1 ONNX policy.

## Engine identity

- Engine: Vortex Chess Engine
- Version line: Vortex 1.0
- Playing concept: develop Alien Gambit-oriented opening choices while adapting when an opponent does not follow the expected line.
- Witty Alien R1 is the name of the existing policy model, not the engine itself.

## Skill Level (0–20) and FIDE Elo target

The UCI adapters expose a configurable `Skill Level` option from 0 to 20 (default: 20). Lower levels reduce the maximum search depth for the selected position; level 0 searches at depth 1, while level 20 uses the full requested Depth. This is a simple strength-control mechanism, not Stockfish's calibrated playing-strength model.

With the default `Depth=6`, the mapping is:

| Skill Level | Effective search depth | Measured FIDE Elo |
|---:|---:|---:|
| 0–1 | 1 | Not measured |
| 2–5 | 2 | Not measured |
| 6–9 | 3 | Not measured |
| 10–13 | 4 | Not measured |
| 14–17 | 5 | Not measured |
| 18–20 | 6 | Not measured |

### Strength target: 2200 FIDE Elo

The project's reference target is **2200 FIDE Elo**, matching Witty Alien (Volen Dyulgerov)'s reported peak FIDE rating and Candidate Master level. A Chess.com profile feature describes him as a CM with a FIDE rating of 2200; a 2026 report lists his rating at 2181. Sources: [Chess.com: Who is Witty Alien?](https://www.chess.com/blog/Tamara/who-is-witty-alien) and [Times of India, October 4, 2026](https://timesofindia.indiatimes.com/articleshow/134668742.cms).

**Important:** 2200 is Vortex's long-term strength target, not its current rating and not a verified rating for Skill Level 20. No honest Elo number can yet be assigned to any Skill Level. Search depth does not convert directly to FIDE Elo. Each level must be tested in sufficiently large, color-balanced matches against opponents with established ratings before an Elo estimate can be published. The README will be updated with measured results when those tests exist.

To set the level through UCI, send `setoption name Skill Level value 10`. You can also adjust the requested maximum depth with `setoption name Depth value 6`.

## Current scope

- UCI command support: `uci`, `isready`, `ucinewgame`, `position`, `go depth N`, `setoption`, and `quit`.
- Search core supports up to depth 16; the included UCI adapters currently expose depth 1–12 and use a 4-second search budget.
- The ONNX policy is experimental and disabled by default until its input/output names, tensor layout, and move-index mapping are verified against the model itself.
- When explicitly enabled, the policy only reorders legal root moves; the search/evaluation still decides the final move.
- The engine's own legal-move search works without downloading the policy or contacting a model host.
- A narrow Alien Gambit opening-book rule recognizes the exact accepted position after `...h6` and selects the legal `Nxf7` sacrifice. It does not force the sacrifice after Black deviates; those positions return to normal search. The rule can be disabled with `useOpeningBook: false` in the search API.
- This is an early prototype, not Stockfish-strength, and no Elo is claimed. The Vortex 1.0 version line remains active while correctness, search strength, evaluation, and test coverage are improved; internal maintenance commits do not imply a 2.0 release.

## Run locally

```sh
npm install
npm test
npm run build
npm run benchmark -- --depth 4 --time 1500
npm run match -- --games 4 --depth 3 --time 150 --max-plies 80
npm run alien-gambit-test -- --depth 6 --skill 20 --time-ms 1000 --opponent-time-ms 1000 --output alien-gambit-report.json
npm run uci
```

## Alien Gambit diagnostic

`npm run alien-gambit-test` prepares six legal Caro-Kann positions and lets Vortex play White against Stockfish:

1. The main Alien Gambit position after `1.e4 c6 2.d4 d5 3.Nd2 dxe4 4.Nxe4 Nf6 5.Ng5 h6`.
2. The same critical position reached through `3.Nc3`.
3. Black declines the immediate sacrifice with `5...c5`.
4. Black develops with `5...Bf5`.
5. Black avoids `...h6` with `5...Nd7`.
6. Black challenges the center with `5...e6`.

The test records Vortex's first move, whether it chooses `Nxf7` in the two accepted Alien Gambit positions, the final result, termination reason, and PGN. The opening-book rule currently recognizes the exact accepted board position; the two move orders transpose to that same position. It deliberately does not force `Nxf7` in the four deviation scenarios. The prepared moves are intentionally supplied to isolate the critical decision and test responses to deviations; this does **not** yet prove Vortex can independently select the Caro-Kann and reach the gambit from the initial position.

Vortex and Stockfish receive matching per-move time budgets. Stockfish's UCI identity, skill setting, thread count, and hash size are recorded. Games that hit the move limit are marked **unfinished**, not silently counted as draws. The diagnostic is useful for checking opening behavior and adaptation, but it is not an Elo test and cannot establish a FIDE title level.

The private GitHub Actions workflow is named **Private Vortex Alien Gambit Test**. It stores the PGN/report artifact for 7 days in this private repository.

## Development benchmark

`npm run benchmark` runs a fixed set of starting, middlegame, endgame, and mate-in-one positions. It reports the selected move, legality, completed depth, score, node count, elapsed time, and nodes per second. Use `--depth N` and `--time MS` to adjust the requested search depth and per-position time budget. The mate-in-one case is checked as a basic tactical sanity test. Results are intended for comparing Vortex builds on the same machine; they are not an Elo rating or a strength claim.

## Tactical tests

`npm test` also runs dedicated tactical tests covering mate in one, winning an undefended queen, promoting a passed pawn to a queen, and resolving check by capturing the checking rook. These are targeted correctness checks for specific positions, not a complete measure of tactical strength.

`npm run tactics-benchmark` runs a fixed eight-position puzzle benchmark grouped into Beginner, Intermediate, and Advanced levels. Its motifs include checkmate, hanging pieces, knight forks, pins, skewers, discovered attacks, promotion, and defensive check responses. The knight-fork puzzle also verifies a continuation: after the check forces a king move, the engine must be able to take the attacked queen. It checks move legality and the tactical conditions, then reports a pass count by level. Adjust the search with `--depth N` and `--time MS`. This is a small repeatable development suite, not an Elo rating or a comprehensive puzzle rating.

## Rated-opponent Rating Match

`npm run rating-match -- --opponent stockfish --games 30 --depth 4 --skill 20 --time-ms 1000 --output private-rating-results.json` runs Vortex against an installed UCI-compatible engine and saves the report, including PGNs, to a local JSON file. Use `--opponent-elo N` only when you have a defensible reference rating for the exact opponent configuration; otherwise the runner omits the performance estimate. Stockfish does not have a FIDE rating. The opponent command must be installed and available on PATH (or provide its full executable path). Optional command arguments can be supplied as a JSON array with `--opponent-args '["--example"]'`.

The runner plays paired games with colors reversed, cycles through eight fixed openings, rejects illegal moves, and records results and PGNs. With `--output`, the report is written to that local path and only a short summary is printed in the terminal. Without `--output`, the full JSON report is printed to the terminal. The runner reports score percentage. It calculates a provisional performance estimate only if `--opponent-elo` is supplied. Increase `--games` for a more stable sample; the default minimum sample threshold is 30 games. Vortex's `--skill` range is 0–20, `--depth` controls the requested search depth, and `--time-ms` sets Vortex's time budget per move.

**Privacy:** the repository also has a manually triggered GitHub Actions workflow named `Private Vortex vs Stockfish Match`. It runs Stockfish on a GitHub-hosted computer and saves the PGN/report as a private workflow artifact for 7 days. Because this repository is Private, only people with repository access can see its workflow runs and artifacts. To keep the games off GitHub entirely, use the local command and keep the output file on your own computer.

**Rating integrity:** the supplied opponent rating must be independently credible and appropriate to the exact engine version, configuration, time control, and hardware. The output is an engine-match performance estimate, not an official FIDE rating. FIDE ratings belong to rated human competition; an engine-vs-engine result cannot confer a FIDE title or official FIDE rating. Do not label a Vortex Skill Level with an Elo until repeated, balanced tests against multiple reliable reference opponents support that estimate. The 2200 FIDE target is aspirational, not a current strength claim.

## Version match

`npm run match` plays the current search against a frozen Vortex 1.0 baseline snapshot from commit `44d9c0e`. Both sides use the same depth and per-move time budget. The suite covers the starting position, Italian Game, Sicilian Defense, French Defense, Queen's Gambit Declined, English Opening, King's Indian Defense, and Ruy Lopez. Each opening is played twice with colors reversed. The runner records per-opening results, termination reasons, ply counts, opening FENs, and PGNs. Games that reach the move cap without a natural result are recorded as unfinished draws. This is a development regression sample, not an Elo rating or a reliable strength estimate.

## UCI example

```text
uci
isready
position startpos
go depth 4
```

The browser worker adapter is `src/uci-worker.js`. Build it with `npm run build`, create it using `new Worker(url, { type: "module" })`, and send UCI command strings; each response is a UCI line.

The search core can run locally after dependencies are installed. The optional Witty Alien R1 policy requires network access to download ONNX Runtime Web and the model on first use.
