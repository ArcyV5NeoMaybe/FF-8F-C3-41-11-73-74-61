import { Chess } from "chess.js";
import { searchPosition as searchCurrent } from "./search.js";
import { searchPosition as searchBaseline } from "./baseline-search.js";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const OPENINGS = [
  { name: "Starting Position", moves: [] },
  { name: "Italian Game", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"] },
  { name: "Sicilian Defense", moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6"] },
  { name: "French Defense", moves: ["e4", "e6", "d4", "d5", "Nc3", "Nf6"] },
  { name: "Queen's Gambit Declined", moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6"] },
  { name: "English Opening", moves: ["c4", "e5", "Nc3", "Nf6", "g3", "d5"] },
  { name: "King's Indian Defense", moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6"] },
  { name: "Ruy Lopez", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"] }
];

function option(name, fallback, min, max) {
  const index = process.argv.indexOf(name);
  const parsed = index < 0 ? fallback : Number(process.argv[index + 1]);
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, Math.floor(parsed))) : fallback;
}

const gamesToPlay = option("--games", 16, 2, 32);
const depth = option("--depth", 3, 1, 8);
const timeMs = option("--time", 150, 50, 2000);
const maxPlies = option("--max-plies", 80, 20, 200);
const versions = [
  { name: "Current", search: searchCurrent },
  { name: "Baseline", search: searchBaseline }
];

function openingPosition(opening) {
  const setup = new Chess(START_FEN);
  for (const san of opening.moves) {
    const move = setup.move(san);
    if (!move) throw new Error(`Invalid opening move "${san}" in ${opening.name}`);
  }
  return setup.fen();
}

const summary = { Current: 0, Baseline: 0, Draw: 0 };
const byOpening = Object.fromEntries(OPENINGS.map(opening => [
  opening.name,
  { Current: 0, Baseline: 0, Draw: 0, games: 0 }
]));
const records = [];

for (let gameNumber = 0; gameNumber < gamesToPlay; gameNumber++) {
  const opening = OPENINGS[gameNumber % OPENINGS.length];
  const openingFen = openingPosition(opening);
  const game = new Chess(openingFen);
  const currentColor = Math.floor(gameNumber / OPENINGS.length) % 2 === 0 ? "w" : "b";
  let plies = 0;
  let termination = "move-limit";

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
    if (!move) {
      throw new Error(`${player.name} returned illegal move ${result.bestMove} in game ${gameNumber + 1}`);
    }
    plies++;
  }

  const resultText = game.isCheckmate()
    ? (game.turn() === "w" ? "0-1" : "1-0")
    : game.isDraw() ? "1/2-1/2" : "1/2-1/2";

  if (!game.isGameOver()) termination = "move-limit-unfinished";

  const winner = resultText === "1-0" ? (currentColor === "w" ? "Current" : "Baseline")
    : resultText === "0-1" ? (currentColor === "b" ? "Current" : "Baseline")
    : "Draw";
  summary[winner]++;
  byOpening[opening.name][winner]++;
  byOpening[opening.name].games++;
  records.push({
    game: gameNumber + 1,
    opening: opening.name,
    openingMoves: opening.moves,
    openingFen,
    currentColor: currentColor === "w" ? "White" : "Black",
    result: resultText,
    winner,
    plies,
    termination,
    pgn: game.pgn()
  });
}

console.log(JSON.stringify({
  setup: {
    games: gamesToPlay,
    openings: OPENINGS.map(({ name }) => name),
    depth,
    timeMs,
    maxPlies,
    baseline: "search.js at commit 44d9c0e"
  },
  summary,
  score: summary.Current + summary.Draw / 2,
  totalGames: gamesToPlay,
  byOpening,
  records
}, null, 2));
console.log("Match results are a development sample, not an Elo rating.");
