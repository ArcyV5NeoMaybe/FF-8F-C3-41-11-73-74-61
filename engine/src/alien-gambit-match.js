import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import readline from "node:readline";
import { Chess } from "chess.js";
import { searchPosition } from "./search.js";

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index < 0 ? fallback : process.argv[index + 1];
}
function numberArg(name, fallback, min, max) {
  const value = Number(arg(name, fallback));
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : fallback;
}

const SCENARIOS = [
  {
    name: "Alien Gambit accepted — 3.Nd2 main line",
    moves: ["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "h6"],
    expectsSacrifice: true
  },
  {
    name: "Alien Gambit accepted — 3.Nc3 move order",
    moves: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nf6", "Ng5", "h6"],
    expectsSacrifice: true
  },
  {
    name: "Black declines with 5...c5",
    moves: ["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "c5"],
    expectsSacrifice: false
  },
  {
    name: "Black develops bishop with 5...Bf5",
    moves: ["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "Bf5"],
    expectsSacrifice: false
  },
  {
    name: "Black avoids ...h6 with 5...Nd7",
    moves: ["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "Nbd7"],
    expectsSacrifice: false
  },
  {
    name: "Black challenges the center with 5...e6",
    moves: ["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "e6"],
    expectsSacrifice: false
  }
];

class UciEngine {
  constructor(command, args = []) {
    this.process = spawn(command, args, { stdio: ["pipe", "pipe", "inherit"] });
    this.lines = [];
    this.waiters = [];
    this.closed = false;
    this.reader = readline.createInterface({ input: this.process.stdout });
    this.reader.on("line", line => {
      const index = this.waiters.findIndex(waiter => waiter.test(line));
      if (index >= 0) this.waiters.splice(index, 1)[0].resolve(line);
      else this.lines.push(line);
    });
    this.process.on("exit", code => {
      this.closed = true;
      for (const waiter of this.waiters.splice(0)) waiter.reject(new Error(`Opponent engine exited: ${code}`));
    });
  }
  send(command) {
    if (this.closed) throw new Error("Opponent engine is not running");
    this.process.stdin.write(command + "\n");
  }
  waitFor(test, timeoutMs = 20000) {
    const index = this.lines.findIndex(test);
    if (index >= 0) return Promise.resolve(this.lines.splice(index, 1)[0]);
    return new Promise((resolve, reject) => {
      const waiter = { test, resolve: line => { clearTimeout(timer); resolve(line); }, reject };
      const timer = setTimeout(() => {
        this.waiters = this.waiters.filter(item => item !== waiter);
        reject(new Error("Timed out waiting for UCI engine response"));
      }, timeoutMs);
      this.waiters.push(waiter);
    });
  }
  async initialize() {
    this.send("uci");
    await this.waitFor(line => line === "uciok");
    this.identity = this.lines.filter(line => line.startsWith("id name ") || line.startsWith("id author "));
    this.lines = this.lines.filter(line => !line.startsWith("id "));
    this.send("setoption name Threads value 1");
    this.send("setoption name Hash value 128");
    this.send("setoption name Skill Level value 20");
    this.send("isready");
    await this.waitFor(line => line === "readyok");
  }
  async bestMove(fen, timeMs) {
    this.send("position fen " + fen);
    this.send("go movetime " + timeMs);
    const line = await this.waitFor(value => value.startsWith("bestmove "), timeMs + 30000);
    const move = line.split(/\s+/)[1];
    return move && move !== "0000" ? move : null;
  }
  close() {
    if (!this.closed) this.send("quit");
    this.reader.close();
    this.process.kill();
  }
}

const opponentCommand = arg("--opponent", "stockfish");
const gamesPerScenario = numberArg("--games-per-scenario", 1, 1, 4);
const depth = numberArg("--depth", 6, 1, 12);
const skillLevel = numberArg("--skill", 20, 0, 20);
const timeMs = numberArg("--time-ms", 1000, 100, 10000);
const opponentTimeMs = numberArg("--opponent-time-ms", 1000, 100, 10000);
const maxPlies = numberArg("--max-plies", 120, 40, 300);
const outputPath = arg("--output", "");

const opponent = new UciEngine(opponentCommand);
const totals = { wins: 0, draws: 0, losses: 0, unfinished: 0 };
const records = [];
let sacrificeAttempts = 0;
let sacrificePlayed = 0;

function resultFor(game, vortexColor) {
  if (!game.isGameOver()) return "unfinished";
  if (game.isDraw()) return "draw";
  const whiteWon = game.isCheckmate() && game.turn() === "b";
  const winner = whiteWon ? "w" : "b";
  return winner === vortexColor ? "win" : "loss";
}

try {
  await opponent.initialize();
  for (const scenario of SCENARIOS) {
    for (let repeat = 0; repeat < gamesPerScenario; repeat++) {
      const game = new Chess();
      for (const san of scenario.moves) {
        const move = game.move(san);
        if (!move) throw new Error(`Invalid prepared move "${san}" in ${scenario.name}`);
      }
      if (game.turn() !== "w") throw new Error(`Scenario must leave White to move: ${scenario.name}`);

      const vortexColor = "w";
      const startPly = game.history().length;
      let plies = 0;
      let firstVortexMove = null;

      while (!game.isGameOver() && plies < maxPlies) {
        let uci;
        if (game.turn() === vortexColor) {
          const search = searchPosition(game.fen(), { depth, skillLevel, timeMs });
          uci = search.bestMove;
        } else {
          uci = await opponent.bestMove(game.fen(), opponentTimeMs);
        }
        if (!uci) break;
        const move = game.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4] || "q"
        });
        if (!move) throw new Error(`Illegal move ${uci} in ${scenario.name}`);
        if (game.turn() === "b" && firstVortexMove === null) {
          firstVortexMove = move.from + move.to + (move.promotion || "");
        }
        plies++;
      }

      const outcome = resultFor(game, vortexColor);
      totals[outcome === "loss" ? "losses" : outcome]++;
      const playedSacrifice = firstVortexMove === "g5f7";
      if (scenario.expectsSacrifice) {
        sacrificeAttempts++;
        if (playedSacrifice) sacrificePlayed++;
      }

      const resultHeader = outcome === "win" ? "1-0"
        : outcome === "loss" ? "0-1"
        : outcome === "draw" ? "1/2-1/2" : "*";
      game.header(
        "Event", "Vortex Alien Gambit Diagnostic",
        "Site", "Private GitHub Actions",
        "Date", new Date().toISOString().slice(0, 10).replaceAll("-", "."),
        "Round", `${records.length + 1}`,
        "White", "Vortex",
        "Black", "Stockfish",
        "Result", resultHeader,
        "Opening", scenario.name
      );

      records.push({
        game: records.length + 1,
        scenario: scenario.name,
        preparedMoves: scenario.moves,
        vortexColor: "White",
        firstVortexMove,
        expectedAlienSacrifice: scenario.expectsSacrifice,
        playedAlienSacrifice: scenario.expectsSacrifice ? playedSacrifice : null,
        result: outcome,
        pliesAfterPreparedPosition: plies,
        totalPlies: startPly + plies,
        termination: game.isGameOver() ? game.isCheckmate() ? "checkmate" : "draw-rule" : "move-limit-or-no-move",
        pgn: game.pgn()
      });
    }
  }
} finally {
  opponent.close();
}

const completed = totals.wins + totals.draws + totals.losses;
const score = totals.wins + totals.draws / 2;
const report = {
  test: "Alien Gambit opening diagnostic",
  opponent: { command: opponentCommand, identity: opponent.identity || [], skillLevel: 20, threads: 1, hashMb: 128, timeMsPerMove: opponentTimeMs },
  vortex: { skillLevel, depth, timeMsPerMove: timeMs },
  maxPliesAfterPreparedPosition: maxPlies,
  scenarioCount: SCENARIOS.length,
  gamesPerScenario,
  totals,
  completedGames: completed,
  scorePercentage: completed ? Number((score / completed * 100).toFixed(2)) : null,
  acceptedAlienGambitPositions: sacrificeAttempts,
  sacrificesPlayed: sacrificePlayed,
  sacrificeExecutionRate: sacrificeAttempts ? Number((sacrificePlayed / sacrificeAttempts * 100).toFixed(2)) : null,
  ratingStatus: "diagnostic only; not an Elo or FIDE rating",
  records
};
const json = JSON.stringify(report, null, 2);
if (outputPath) {
  await writeFile(outputPath, json + "\n", "utf8");
  console.log(`Alien Gambit report saved to ${outputPath}`);
}
console.log(JSON.stringify({
  opponent: report.opponent,
  vortex: report.vortex,
  totals,
  completedGames: completed,
  scorePercentage: report.scorePercentage,
  acceptedAlienGambitPositions: sacrificeAttempts,
  sacrificesPlayed: sacrificePlayed,
  sacrificeExecutionRate: report.sacrificeExecutionRate,
  records: records.map(({ game, scenario, firstVortexMove, playedAlienSacrifice, result, termination }) => ({ game, scenario, firstVortexMove, playedAlienSacrifice, result, termination }))
}, null, 2));
