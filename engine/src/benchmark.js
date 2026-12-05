import { Chess } from "chess.js";
import { searchPosition } from "./search.js";

const positions = [
  {
    name: "Starting position",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
  },
  {
    name: "Open game middlegame",
    fen: "r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7"
  },
  {
    name: "Queen's pawn middlegame",
    fen: "r2q1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP3PPP/RNBQ1RK1 w - - 0 8"
  },
  {
    name: "King and pawn endgame",
    fen: "8/5pk1/6p1/3P4/3P4/6K1/8/8 w - - 0 1"
  },
  {
    name: "Mate in one",
    fen: "7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
    expectMate: true
  }
];

const arg = (name, fallback) => {
  const index = process.argv.indexOf(name);
  if (index < 0 || !process.argv[index + 1]) return fallback;
  const value = Number(process.argv[index + 1]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

const depth = Math.min(16, Math.floor(arg("--depth", 4)));
const timeMs = Math.max(50, Math.floor(arg("--time", 1500)));
const rows = [];

for (const position of positions) {
  const game = new Chess(position.fen);
  const started = performance.now();
  const result = searchPosition(position.fen, { depth, timeMs });
  const elapsedMs = performance.now() - started;
  let legal = false;
  let mateFound = false;

  if (result.bestMove) {
    const move = game.move({
      from: result.bestMove.slice(0, 2),
      to: result.bestMove.slice(2, 4),
      promotion: result.bestMove[4] || "q"
    });
    legal = Boolean(move);
    mateFound = legal && game.isCheckmate();
  }

  rows.push({
    position: position.name,
    move: result.bestMove ?? "0000",
    legal,
    mateFound,
    depth: result.depth,
    scoreCp: Math.round(result.score),
    nodes: result.nodes,
    timeMs: Math.round(elapsedMs),
    nps: Math.round(result.nodes / Math.max(elapsedMs / 1000, 0.001)),
    expectedMate: Boolean(position.expectMate)
  });
}

console.table(rows);
const legalCount = rows.filter(row => row.legal || row.move === "0000").length;
const mateCases = rows.filter(row => row.expectedMate);
const mateCount = mateCases.filter(row => row.mateFound).length;
const totalNodes = rows.reduce((sum, row) => sum + row.nodes, 0);
const totalTime = rows.reduce((sum, row) => sum + row.timeMs, 0);

console.log(`Positions: ${rows.length}; legal/no-move results: ${legalCount}/${rows.length}`);
console.log(`Mate-in-one found: ${mateCount}/${mateCases.length}`);
console.log(`Total nodes: ${totalNodes}; elapsed: ${totalTime} ms`);
console.log("This is a repeatable development benchmark, not an Elo rating.");
if (legalCount !== rows.length || mateCount !== mateCases.length) process.exitCode = 1;
