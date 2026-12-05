import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { searchPosition } from "../src/search.js";

function search(fen, depth = 4) {
  const game = new Chess(fen);
  const result = searchPosition(fen, { depth, timeMs: 2000 });
  assert.ok(result.bestMove, "engine must return a legal move");
  const move = game.move({
    from: result.bestMove.slice(0, 2),
    to: result.bestMove.slice(2, 4),
    promotion: result.bestMove[4] || "q"
  });
  assert.ok(move, `illegal move returned: ${result.bestMove}`);
  return { game, result, move };
}

test("tactic: finds a forced checkmate in one", () => {
  const { game, move } = search("7k/8/5KQ1/8/8/8/8/8 w - - 0 1", 3);
  assert.equal(move.san.includes("#"), true);
  assert.equal(game.isCheckmate(), true);
});

test("tactic: wins an undefended queen with a rook", () => {
  const { result, move } = search("q3k3/8/8/8/8/8/8/R3K3 w - - 0 1", 3);
  assert.equal(result.bestMove, "a1a8");
  assert.equal(move.captured, "q");
});

test("tactic: promotes a passed pawn to a queen", () => {
  const { result, move } = search("7k/P7/8/8/8/8/8/7K w - - 0 1", 3);
  assert.equal(result.bestMove, "a7a8q");
  assert.equal(move.promotion, "q");
});

test("tactic: resolves check by capturing the checking rook", () => {
  const { result, move } = search("4k3/8/8/8/8/8/4r3/4K3 w - - 0 1", 3);
  assert.equal(result.bestMove, "e1e2");
  assert.equal(move.captured, "r");
  assert.equal(move.san.startsWith("K"), true);
});
