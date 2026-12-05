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
export function performanceRating(opponentElo, score, games) {
  if (!Number.isFinite(opponentElo) || !Number.isFinite(score) || !Number.isFinite(games) || games <= 0) {
    throw new Error("Invalid rating inputs");
  }
  const percentage = Math.max(0.0001, Math.min(0.9999, score / games));
  return Math.round(opponentElo + 400 * Math.log10(percentage / (1 - percentage)));
}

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
  waitFor(test, timeoutMs = 15000) {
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
    this.send("isready");
    await this.waitFor(line => line === "readyok");
  }
  async bestMove(fen, depth) {
    this.send("position fen " + fen);
    this.send("go depth " + depth);
    const line = await this.waitFor(value => value.startsWith("bestmove "), 60000);
    const move = line.split(/\s+/)[1];
    return move && move !== "0000" ? move : null;
  }
  close() {
    if (!this.closed) this.send("quit");
    this.reader.close();
    this.process.kill();
  }
}

const command = arg("--opponent", "");
if (!command) {
  console.error('Usage: npm run rating-match -- --opponent "stockfish" --opponent-elo 2200 --games 30 --depth 4 --skill 20');
  process.exit(2);
}
const opponentEloArg = arg("--opponent-elo", "");
const opponentElo = opponentEloArg === "" ? null : Number(opponentEloArg);
if (opponentElo !== null && (!Number.isFinite(opponentElo) || opponentElo < 100 || opponentElo > 4000)) {
  throw new Error("--opponent-elo must be between 100 and 4000 when supplied");
}
const gamesToPlay = numberArg("--games", 30, 2, 200);
const depth = numberArg("--depth", 4, 1, 12);
const skillLevel = numberArg("--skill", 20, 0, 20);
const maxPlies = numberArg("--max-plies", 160, 20, 300);
const timeMs = numberArg("--time-ms", 1000, 50, 10000);
const minRatedGames = numberArg("--min-rated-games", 30, 2, 200);
const outputPath = arg("--output", "");
let opponentArgs = [];
try { opponentArgs = JSON.parse(arg("--opponent-args", "[]")); }
catch { throw new Error("--opponent-args must be a JSON array, e.g. '[\"--uci\"]'"); }
if (!Array.isArray(opponentArgs) || opponentArgs.some(value => typeof value !== "string")) {
  throw new Error("--opponent-args must be a JSON array of strings");
}

const openings = [
  { name: "Starting Position", moves: [] },
  { name: "Italian Game", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"] },
  { name: "Sicilian Defense", moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6"] },
  { name: "French Defense", moves: ["e4", "e6", "d4", "d5", "Nc3", "Nf6"] },
  { name: "Queen's Gambit Declined", moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6"] },
  { name: "English Opening", moves: ["c4", "e5", "Nc3", "Nf6", "g3", "d5"] },
  { name: "King's Indian Defense", moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6"] },
  { name: "Ruy Lopez", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"] }
];
const opponent = new UciEngine(command, opponentArgs);
const totals = { wins: 0, draws: 0, losses: 0, score: 0 };
const records = [];

try {
  await opponent.initialize();
  for (let index = 0; index < gamesToPlay; index++) {
    const opening = openings[Math.floor(index / 2) % openings.length];
    const game = new Chess();
    for (const san of opening.moves) game.move(san);
    const vortexColor = index % 2 === 0 ? "w" : "b";
    let plies = 0;
    let termination = "move-limit";
    while (!game.isGameOver() && plies < maxPlies) {
      const isVortex = game.turn() === vortexColor;
      const uci = isVortex
        ? searchPosition(game.fen(), { depth, skillLevel, timeMs }).bestMove
        : await opponent.bestMove(game.fen(), depth);
      if (!uci) {
        termination = game.isCheckmate() ? "checkmate" : "no-legal-move";
        break;
      }
      const move = game.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || "q"
      });
      if (!move) throw new Error(`Illegal move from ${isVortex ? "Vortex" : "opponent"}: ${uci}`);
      plies++;
    }
    if (!game.isGameOver()) termination = "move-limit-unfinished";
    const result = game.isCheckmate()
      ? (game.turn() === "w" ? "0-1" : "1-0")
      : "1/2-1/2";
    const vortexResult = result === "1/2-1/2" ? "draw"
      : (result === "1-0") === (vortexColor === "w") ? "win" : "loss";
    totals[vortexResult === "win" ? "wins" : vortexResult === "loss" ? "losses" : "draws"]++;
    totals.score += vortexResult === "win" ? 1 : vortexResult === "draw" ? 0.5 : 0;
    records.push({
      game: index + 1, opening: opening.name,
      vortexColor: vortexColor === "w" ? "White" : "Black",
      result, vortexResult, plies, termination, pgn: game.pgn()
    });
  }
} finally {
  opponent.close();
}

const performance = opponentElo === null ? null : performanceRating(opponentElo, totals.score, gamesToPlay);
const report = {
  opponent: { command, args: opponentArgs, declaredRating: opponentElo, ratingType: "user-supplied reference rating" },
  vortex: { skillLevel, depth, timeMsPerMove: timeMs },
  games: gamesToPlay,
  results: totals,
  scorePercentage: Number((totals.score / gamesToPlay * 100).toFixed(2)),
  provisionalPerformanceRating: performance,
  ratingStatus: opponentElo === null ? "not calculated; no opponent reference rating supplied" : gamesToPlay >= minRatedGames ? "provisional; not an official FIDE rating" : `insufficient sample; run at least ${minRatedGames} games`,
  records
};
const reportJson = JSON.stringify(report, null, 2);
if (outputPath) {
  await writeFile(outputPath, reportJson + "\n", "utf8");
  console.log(`Private match results saved to ${outputPath}`);
  console.log(`Vortex: ${totals.wins} wins, ${totals.draws} draws, ${totals.losses} losses`);
  console.log(`Score: ${(totals.score / gamesToPlay * 100).toFixed(2)}%`);
  if (performance === null) console.log("Performance rating not calculated: no opponent reference rating supplied.");
  else console.log(`Provisional performance estimate: ${performance}`);
} else {
  console.log(reportJson);
}
console.log("This is an engine-vs-engine performance estimate only. It is not an official FIDE rating; opponent rating, engine settings, hardware, and time control affect the result.");
