import readline from "node:readline";
import { Chess } from "chess.js";

let game = new Chess();
const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of input) {
  const parts = line.trim().split(/\s+/);
  if (parts[0] === "uci") {
    console.log("id name Vortex Mock UCI Opponent");
    console.log("uciok");
  } else if (parts[0] === "isready") {
    console.log("readyok");
  } else if (parts[0] === "position" && parts[1] === "fen") {
    game = new Chess(parts.slice(2).join(" "));
  } else if (parts[0] === "go") {
    const move = game.moves({ verbose: true })[0];
    console.log(move ? `bestmove ${move.from}${move.to}${move.promotion || ""}` : "bestmove 0000");
  } else if (parts[0] === "quit") {
    process.exit(0);
  }
}
