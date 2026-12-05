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
    name: "Knight fork: check the king and attack the queen",
    level: "Intermediate",
    theme: "Fork",
    fen: "q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1",
    expectedMove: "b5c7",
    followUp: ["e8d8", "c7a8"],
    verifyLine(line) {
      return line.length === 3 && line[1].color === "b" &&
        line[2].from === "c7" && line[2].to === "a8" && line[2].captured === "q";
    },
    verify(game, move) {
      return move.piece === "n" && game.isCheck() &&
        game.get("a8")?.type === "q" && game.isAttacked("a8", "w");
    }
  },
  {
    name: "Exploit the pinned knight",
    level: "Intermediate",
    theme: "Pin",
    fen: "4k3/4n3/8/8/8/8/4Q3/4R1K1 w - - 0 1",
    expectedMove: "e2e7",
    verify(game, move) {
      return move.piece === "q" && move.captured === "n" && game.isCheck();
    }
  },
  {
    name: "Skewer the king and queen",
    level: "Advanced",
    theme: "Skewer",
    fen: "6q1/5k2/8/8/8/3B4/8/4K3 w - - 0 1",
    expectedMove: "d3c4",
    verify(game, move) {
      return move.piece === "b" && game.isCheck() &&
        game.get("g8")?.type === "q" && game.get("c4")?.type === "b";
    }
  },
  {
    name: "Discovered check with a knight attack",
    level: "Advanced",
    theme: "Discovered attack",
    fen: "4k3/8/2N5/1B3q2/8/8/8/4K3 w - - 0 1",
    expectedMove: "c6d4",
    verify(game, move) {
      return move.piece === "n" && game.isCheck() &&
        game.get("f5")?.type === "q" && game.isAttacked("f5", "w");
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
    theme: "Defensive move",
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
  const uci = result.bestMove;
  let move = null;
  const line = [];

  if (uci) {
    move = game.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4] || "q"
    });
  }

  const legal = Boolean(move);
  if (move) line.push(move);
  const tacticalVerified = legal && puzzle.verify(game, move);
  let continuationLegal = true;
  for (const nextUci of puzzle.followUp || []) {
    const nextMove = game.move({
      from: nextUci.slice(0, 2),
      to: nextUci.slice(2, 4),
      promotion: nextUci[4] || "q"
    });
    if (!nextMove) {
      continuationLegal = false;
      break;
    }
    line.push(nextMove);
  }
  const expectedMoveFound = !puzzle.expectedMove || uci === puzzle.expectedMove;
  const lineVerified = !puzzle.verifyLine || (continuationLegal && puzzle.verifyLine(line));
  const passed = legal && expectedMoveFound && tacticalVerified && lineVerified;

  rows.push({
    level: puzzle.level,
    puzzle: puzzle.name,
    theme: puzzle.theme,
    move: uci ?? "0000",
    legal,
    expectedMoveFound,
    tacticalVerified,
    continuationLegal,
    lineVerified,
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
console.log("This fixed tactical suite checks selected motifs; its score is not an Elo rating or a comprehensive puzzle rating.");

if (passedCount !== rows.length) process.exitCode = 1;
