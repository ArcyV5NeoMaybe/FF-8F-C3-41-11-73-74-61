import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { searchPosition, effectiveDepthForSkill } from "../src/search.js";

function playResult(game, result) {
  assert.ok(result.bestMove, "engine should return a move");
  const move = game.move({
    from: result.bestMove.slice(0, 2),
    to: result.bestMove.slice(2, 4),
    promotion: result.bestMove[4] || "q"
  });
  assert.ok(move, `engine returned illegal move: ${result.bestMove}`);
  return move;
}

test("initial position has 20 legal moves", () => {
  assert.equal(new Chess().moves().length, 20);
});

test("engine returns a legal move from the initial position", () => {
  const game = new Chess();
  const result = searchPosition(game.fen(), { depth: 2, timeMs: 1500 });
  playResult(game, result);
});

test("engine detects a checkmate position with no legal move", () => {
  const game = new Chess("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1");
  const result = searchPosition(game.fen(), { depth: 2, timeMs: 500 });
  assert.equal(result.bestMove, null);
  assert.ok(result.score < -90000);
});

test("engine recognizes stalemate as a draw", () => {
  const game = new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
  const result = searchPosition(game.fen(), { depth: 2, timeMs: 500 });
  assert.equal(result.bestMove, null);
  assert.equal(result.score, 0);
});

test("engine finds a checkmating move when mate is available in one", () => {
  const game = new Chess("7k/8/5KQ1/8/8/8/8/8 w - - 0 1");
  const result = searchPosition(game.fen(), { depth: 3, timeMs: 1500 });
  playResult(game, result);
  assert.equal(game.isCheckmate(), true);
});

test("engine returns legal moves in representative middlegame positions", () => {
  const positions = [
    "r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7",
    "r2q1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP3PPP/RNBQ1RK1 w - - 0 8",
    "r1bqk2r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4"
  ];

  for (const fen of positions) {
    const game = new Chess(fen);
    const result = searchPosition(fen, { depth: 2, timeMs: 1000 });
    playResult(game, result);
  }
});

test("search does not alter the supplied position", () => {
  const fen = new Chess().fen();
  searchPosition(fen, { depth: 3, timeMs: 1000 });
  assert.equal(new Chess(fen).fen(), fen);
});

test("search restores the position when its time budget expires", () => {
  const fen = new Chess().fen();
  const result = searchPosition(fen, { depth: 16, timeMs: 50 });
  assert.equal(new Chess(fen).fen(), fen);
  if (result.bestMove) {
    const game = new Chess(fen);
    playResult(game, result);
  }
});

test("skill level scales requested search depth from 0 to 20", () => {
  assert.equal(effectiveDepthForSkill(6, 0), 1);
  assert.equal(effectiveDepthForSkill(6, 20), 6);
  assert.equal(effectiveDepthForSkill(6, 10), 4);
  assert.equal(effectiveDepthForSkill(12, 0), 1);
  assert.equal(effectiveDepthForSkill(12, 20), 12);
  assert.equal(effectiveDepthForSkill(6, 99), 6);
  assert.equal(effectiveDepthForSkill(6, -5), 1);
});
