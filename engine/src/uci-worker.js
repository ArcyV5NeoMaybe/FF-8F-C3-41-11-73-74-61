import { Chess } from "chess.js";
import { searchPosition } from "./search.js";
import { loadPolicy, scorePolicy } from "./policy.js";

let fen = new Chess().fen();
let usePolicy = false;
let policySession = null;
let policyStatus = "not-loaded";
let maxDepth = 6;
let skillLevel = 20;

async function initPolicy() {
  if (!usePolicy || policySession || policyStatus === "failed") return;
  try {
    policyStatus = "loading";
    policySession = await loadPolicy();
    policyStatus = "ready";
  } catch (error) {
    policyStatus = "failed";
    postMessage(`info string Vortex: Witty Alien R1 policy unavailable: ${error.message}`);
  }
}

function send(line) { postMessage(line); }

async function handle(command) {
  const parts = command.trim().split(/\s+/);
  if (parts[0] === "uci") {
    send("id name Vortex Chess Engine 1.0");
    send("id author Vortex Engine Project");
    send("option name UsePolicy type check default false");
    send("option name Depth type spin default 6 min 1 max 12");
    send("option name Skill Level type spin default 20 min 0 max 20");
    send("uciok");
  } else if (parts[0] === "isready") {
    await initPolicy();
    send("readyok");
  } else if (parts[0] === "setoption") {
    const nameAt = parts.indexOf("name");
    const valueAt = parts.indexOf("value");
    const name = parts.slice(nameAt + 1, valueAt > -1 ? valueAt : undefined).join(" ");
    const value = valueAt > -1 ? parts.slice(valueAt + 1).join(" ") : "";
    if (name === "UsePolicy") usePolicy = value === "true";
    if (name === "Depth") maxDepth = Math.max(1, Math.min(12, Number(value) || 6));
    if (name === "Skill Level") skillLevel = Math.max(0, Math.min(20, Number(value) || 0));
  } else if (parts[0] === "ucinewgame") {
    fen = new Chess().fen();
  } else if (parts[0] === "position") {
    const start = parts.indexOf("startpos");
    const fenAt = parts.indexOf("fen");
    const movesAt = parts.indexOf("moves");
    if (start > -1) fen = new Chess().fen();
    else if (fenAt > -1) fen = parts.slice(fenAt + 1, movesAt > -1 ? movesAt : undefined).join(" ");
    if (movesAt > -1) {
      const game = new Chess(fen);
      for (const uci of parts.slice(movesAt + 1)) {
        game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" });
      }
      fen = game.fen();
    }
  } else if (parts[0] === "go") {
    await initPolicy();
    const depthAt = parts.indexOf("depth");
    const requestedDepth = depthAt > -1 ? Number(parts[depthAt + 1]) : maxDepth;
    const game = new Chess(fen);
    const legalMoves = game.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ""));
    let policyScores = null;
    if (usePolicy && policySession && legalMoves.length) {
      try { policyScores = await scorePolicy(policySession, fen, legalMoves); }
      catch (error) { send(`info string policy inference failed: ${error.message}`); }
    }
    const result = searchPosition(fen, { depth: requestedDepth || maxDepth, skillLevel, timeMs: 4000, policyScores });
    send(`info depth ${result.depth} nodes ${result.nodes} score cp ${Math.round(result.score)} string policy ${policyStatus}`);
    send(`bestmove ${result.bestMove || "0000"}`);
  } else if (parts[0] === "quit") {
    close();
  }
}

self.onmessage = event => {
  const command = typeof event.data === "string" ? event.data : event.data?.command;
  if (command) handle(command).catch(error => send(`info string engine error: ${error.message}`));
};