import { Chess } from "chess.js";
import { searchPosition } from "./search.js";

const puzzles = [
  {
    name: "Mate in one",
    level: "Beginner",
    theme: "Checkmate",
    fen: "7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
    verify(game, move) {
      return game.isCheckmate() && move.san.includes("#");
    }
  },
  {
    name: "Win the undefended queen",
    level: "Beginner",
    theme: "Hanging piece",
    fen: "q3k3/8/8/8/8/8/8/R3K3 w - - 0 1",
    expectedMove: "a1a8",
    verify(game, move) {
      return move.captured === "q";
    }
  },
  {
    name: "Promote the passed pawn",
    level: "Intermediate",
    theme: "Promotion",
    fen: "7k/P7/8/8/8/8/8/7K w - - 0 1",
    expectedMove: "a7a8q",
    verify(game, move) {
      return move.promotion === "q";
    }
  },
  {
    name: "Capture the checking rook",
    level: "Advanced",
    theme: "King safety",
    fen: "4k3/8/8/8/8/8/4r3/4K3 w - - 0 1",
    expectedMove: "e1e2",
    verify(game, move) {
      return move.captured === "r" && move.piece === "k";
    }
  }
];

function option(name, fallback, min, max) {
  const index = process.argv.indexOf(name);
  const parsed = index < 0 ? fallback : Number(process.argv[index + 1]);
  return Number.isFinite(parsed)
    ? Math.max(min, Math.min(max, Math.floor(parsed)))
    : fallback;
}

const depth = option("--depth", 4, 1, 12);
const timeMs = option("--time", 1500, 50, 10000);
const rows = [];

for (const puzzle of puzzles) {
  const game = new Chess(puzzle.fen);
  const started = performance.now();
  const result = searchPosition(puzzle.fen, { depth, timeMs });
  const elapsedMs = Math.round(performance.now() - started);
  let move = null;
  let uci = result.bestMove;

  if (uci) {
    move = game.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4] || "q"
    });
  }

  const legal = Boolean(move);
  const expectedMoveFound = !puzzle.expectedMove || uci === puzzle.expectedMove;
  const passed = legal && expectedMoveFound && puzzle.verify(game, move);

  rows.push({
    level: puzzle.level,
    puzzle: puzzle.name,
    theme: puzzle.theme,
    move: uci ?? "0000",
    legal,
    expectedMoveFound,
    passed,
    depth: result.depth,
    scoreCp: Math.round(result.score),
    nodes: result.nodes,
    timeMs: elapsedMs
  });
}

console.table(rows);
for (const level of ["Beginner", "Intermediate", "Advanced"]) {
  const group = rows.filter(row => row.level === level);
  const passed = group.filter(row => row.passed).length;
  console.log(`${level}: ${passed}/${group.length} passed`);
}

const passedCount = rows.filter(row => row.passed).length;
console.log(`Tactical score: ${passedCount}/${rows.length}`);
console.log("This small fixed suite checks selected tactical patterns; it is not an Elo rating or a comprehensive puzzle rating.");

if (passedCount !== rows.length) process.exitCode = 1;
