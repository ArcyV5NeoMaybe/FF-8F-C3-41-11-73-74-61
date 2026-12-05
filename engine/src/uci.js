import readline from "node:readline";
import { Chess } from "chess.js";
import { searchPosition } from "./search.js";

let fen = new Chess().fen();
let depth = 6;
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

for await (const line of rl) {
  const p = line.trim().split(/\s+/);
  if (p[0] === "uci") {
    console.log("id name Vortex Chess Engine 1.0");
    console.log("id author Vortex Engine Project");
    console.log("option name Depth type spin default 6 min 1 max 12");
    console.log("uciok");
  } else if (p[0] === "isready") console.log("readyok");
  else if (p[0] === "ucinewgame") fen = new Chess().fen();
  else if (p[0] === "position") {
    const start = p.indexOf("startpos");
    const f = p.indexOf("fen");
    const m = p.indexOf("moves");
    if (start > -1) fen = new Chess().fen();
    else if (f > -1) fen = p.slice(f + 1, m > -1 ? m : undefined).join(" ");
    if (m > -1) {
      const game = new Chess(fen);
      for (const uci of p.slice(m + 1)) game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" });
      fen = game.fen();
    }
  } else if (p[0] === "go") {
    const d = p.indexOf("depth");
    const result = searchPosition(fen, { depth: d > -1 ? Number(p[d + 1]) : depth, timeMs: 4000 });
    console.log(`info depth ${result.depth} nodes ${result.nodes} score cp ${Math.round(result.score)}`);
    console.log(`bestmove ${result.bestMove || "0000"}`);
  } else if (p[0] === "setoption") {
    const d = p.indexOf("value");
    if (p.slice(0, d).join(" ").includes("Depth") && d > -1) depth = Math.max(1, Math.min(12, Number(p[d + 1]) || 6));
  } else if (p[0] === "quit") process.exit(0);
}