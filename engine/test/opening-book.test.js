import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { searchPosition } from "../src/search.js";

function positionAfter(moves) {
  const game = new Chess();
  for (const san of moves) assert.ok(game.move(san), "invalid test move: " + san);
  return game;
}

test("Vortex selects Nxf7 in the exact accepted Alien Gambit position", () => {
  const game = positionAfter(["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "h6"]);
  assert.equal(game.fen().split(" ").slice(0, 4).join(" "), "rnbqkb1r/pp2ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/RNBQKB1R w KQkq -");
  const result = searchPosition(game.fen(), { depth: 6, skillLevel: 20, timeMs: 1000 });
  assert.equal(result.bestMove, "g5f7");
  assert.equal(result.openingBook, "alien-gambit");
  assert.ok(game.moves({ verbose: true }).some(move => move.from + move.to === result.bestMove));
});

test("Vortex selects Nxf7 after either accepted move order", () => {
  const game = positionAfter(["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nf6", "Ng5", "h6"]);
  assert.equal(game.fen().split(" ").slice(0, 4).join(" "), "rnbqkb1r/pp2ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/R1BQKBNR w KQkq -");
  const result = searchPosition(game.fen(), { depth: 6, skillLevel: 20, timeMs: 1000 });
  assert.equal(result.bestMove, "g5f7");
  assert.equal(result.openingBook, "alien-gambit");
});

test("Vortex does not force Nxf7 when Black declines the gambit", () => {
  const game = positionAfter(["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "c5"]);
  const result = searchPosition(game.fen(), { depth: 2, timeMs: 500 });
  assert.notEqual(result.openingBook, "alien-gambit");
  assert.notEqual(result.bestMove, "g5f7");
});

test("Alien Gambit opening book can be disabled", () => {
  const game = positionAfter(["e4", "c6", "d4", "d5", "Nd2", "dxe4", "Nxe4", "Nf6", "Ng5", "h6"]);
  const result = searchPosition(game.fen(), { depth: 1, timeMs: 500, useOpeningBook: false });
  assert.notEqual(result.openingBook, "alien-gambit");
});
