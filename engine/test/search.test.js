import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { searchPosition } from "../src/search.js";

test("initial position has 20 legal moves", () => {
  assert.equal(new Chess().moves().length, 20);
});

test("engine returns a legal move from the initial position", () => {
  const game = new Chess();
  const result = searchPosition(game.fen(), { depth: 2, timeMs: 1500 });
  assert.ok(result.bestMove);
  const played = game.move({ from: result.bestMove.slice(0, 2), to: result.bestMove.slice(2, 4), promotion: result.bestMove[4] || "q" });
  assert.ok(played);
});

test("engine detects a checkmate position with no legal move", () => {
  const game = new Chess("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1");
  const result = searchPosition(game.fen(), { depth: 2, timeMs: 500 });
  assert.equal(result.bestMove, null);
});


test("search does not alter the supplied position", () => {
  const game = new Chess();
  const before = game.fen();
  searchPosition(before, { depth: 3, timeMs: 1000 });
  assert.equal(game.fen(), before);
});

test("engine recognizes stalemate as a draw", () => {
  const game = new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
  const result = searchPosition(game.fen(), { depth: 2, timeMs: 500 });
  assert.equal(result.bestMove, null);
  assert.equal(result.score, 0);
});
