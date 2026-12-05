import { Chess } from "chess.js";
import { searchPosition as searchCurrent } from "./search.js";
import { searchPosition as searchBaseline } from "./baseline-search.js";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function option(name, fallback, min, max) {
  const index = process.argv.indexOf(name);
  const parsed = index < 0 ? fallback : Number(process.argv[index + 1]);
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, Math.floor(parsed))) : fallback;
}

const gamesToPlay = option("--games", 2, 2, 20);
const depth = option("--depth", 3, 1, 8);
const timeMs = option("--time", 150, 50, 2000);
const maxPlies = option("--max-plies", 80, 20, 200);
const versions = [
  { name: "Current", search: searchCurrent },
  { name: "Baseline", search: searchBaseline }
];

const summary = { Current: 0, Baseline: 0, Draw: 0 };
const records = [];

for (let gameNumber = 0; gameNumber < gamesToPlay; gameNumber++) {
  const game = new Chess(START_FEN);
  const currentColor = gameNumber % 2 === 0 ? "w" : "b";
  let plies = 0;
  let termination = "move-limit";
  let adjudication = null;

  while (!game.isGameOver() && plies < maxPlies) {
    const side = game.turn();
    const player = side === currentColor ? versions[0] : versions[1];
    const result = player.search(game.fen(), { depth, timeMs });
    if (!result.bestMove) {
      termination = game.isCheckmate() ? "checkmate" : "no-legal-move";
      break;
    }

    const move = game.move({
      from: result.bestMove.slice(0, 2),
      to: result.bestMove.slice(2, 4),
      promotion: result.bestMove[4] || "q"
    });
    if (!move) throw new Error(`${player.name} returned illegal move ${result.bestMove} in game ${gameNumber + 1}`);
    plies++;
  }

  let resultText = game.isCheckmate()
    ? (game.turn() === "w" ? "0-1" : "1-0")
    : game.isDraw() ? "1/2-1/2" : null;

  if (!resultText) {
    const scoreForWhite = game.turn() === "w"
      ? searchCurrent(game.fen(), { depth: Math.min(depth, 4), timeMs }).score
      : -searchCurrent(game.fen(), { depth: Math.min(depth, 4), timeMs }).score;
    adjudication = scoreForWhite > 150 ? "Current" : scoreForWhite < -150 ? "Baseline" : "Draw";
    resultText = adjudication === "Current" ? (currentColor === "w" ? "1-0" : "0-1")
      : adjudication === "Baseline" ? (currentColor === "w" ? "0-1" : "1-0")
      : "1/2-1/2";
    termination = "move-limit-adjudication";
  }

  const winner = resultText === "1-0" ? (currentColor === "w" ? "Current" : "Baseline")
    : resultText === "0-1" ? (currentColor === "b" ? "Current" : "Baseline")
    : "Draw";
  summary[winner]++;
  records.push({
    game: gameNumber + 1,
    currentColor: currentColor === "w" ? "White" : "Black",
    result: resultText,
    winner,
    plies,
    termination,
    adjudication,
    pgn: game.pgn()
  });
}

console.log(JSON.stringify({
  setup: { games: gamesToPlay, depth, timeMs, maxPlies, baseline: "search.js at commit 44d9c0e" },
  summary,
  score: summary.Current + summary.Draw / 2,
  totalGames: gamesToPlay,
  records
}, null, 2));
console.log("Match results are a small development sample, not an Elo rating.");
