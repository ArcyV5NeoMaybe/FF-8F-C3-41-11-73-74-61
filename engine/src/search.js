import { Chess } from "chess.js";

const VALUE = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };
const MATE = 100000;
const INF = 110000;

function keyOf(game) {
  return game.fen().split(" ").slice(0, 5).join(" ");
}

function evaluate(game) {
  const board = game.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (!piece) continue;
      const sign = piece.color === "w" ? 1 : -1;
      const advance = piece.color === "w" ? 6 - r : r - 1;
      const center = 3.5 - (Math.abs(3.5 - f) + Math.abs(3.5 - r)) / 2;
      let positional = 0;
      if (piece.type === "p") positional = advance * 7 + center * 2;
      if (piece.type === "n") positional = center * 9;
      if (piece.type === "b") positional = center * 5;
      if (piece.type === "q") positional = center * 2;
      if (piece.type === "k") positional = -center * 2;
      score += sign * (VALUE[piece.type] + positional);
    }
  }
  return game.turn() === "w" ? score : -score;
}

function moveKey(move) {
  return move.from + move.to + (move.promotion || "");
}

function orderMoves(moves, ttMove, policyScores) {
  return moves.sort((a, b) => {
    const score = move => {
      const uci = moveKey(move);
      if (uci === ttMove) return 1e9;
      let value = policyScores?.get(uci) ?? 0;
      if (move.captured) value += 10000 + VALUE[move.captured] - VALUE[move.piece] / 10;
      if (move.promotion) value += 8000 + VALUE[move.promotion];
      if (move.san?.includes("+")) value += 150;
      if (move.san?.includes("#")) value += 1e8;
      return value;
    };
    return score(b) - score(a);
  });
}

function quiescence(game, alpha, beta, ply, deadline, nodes) {
  if (Date.now() >= deadline) throw new Error("SEARCH_TIMEOUT");
  nodes.count++;
  if (game.isCheckmate()) return -MATE + ply;
  if (game.isDraw()) return 0;
  const inCheck = game.isCheck();
  const stand = inCheck ? -INF : evaluate(game);
  if (!inCheck && stand >= beta) return beta;
  if (!inCheck && stand > alpha) alpha = stand;
  const moves = game.moves({ verbose: true }).filter(m => inCheck || m.captured || m.promotion);
  for (const move of orderMoves(moves, null, null)) {
    game.move(move);
    let score;
    try {
      score = -quiescence(game, -beta, -alpha, ply + 1, deadline, nodes);
    } finally {
      game.undo();
    }
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(game, depth, alpha, beta, ply, deadline, table, nodes) {
  if (Date.now() >= deadline) throw new Error("SEARCH_TIMEOUT");
  nodes.count++;
  if (game.isCheckmate()) return -MATE + ply;
  if (game.isDraw()) return 0;
  if (depth <= 0) return quiescence(game, alpha, beta, ply, deadline, nodes);

  const key = keyOf(game);
  const cached = table.get(key);
  const originalAlpha = alpha;
  const originalBeta = beta;
  if (cached && cached.depth >= depth) {
    if (cached.flag === "exact") return cached.score;
    if (cached.flag === "lower") alpha = Math.max(alpha, cached.score);
    if (cached.flag === "upper") beta = Math.min(beta, cached.score);
    if (alpha >= beta) return cached.score;
  }

  const moves = orderMoves(game.moves({ verbose: true }), cached?.bestMove, null);
  let best = -INF;
  let bestMove = null;
  for (const move of moves) {
    game.move(move);
    let score;
    try {
      score = -negamax(game, depth - 1, -beta, -alpha, ply + 1, deadline, table, nodes);
    } finally {
      game.undo();
    }
    if (score > best) {
      best = score;
      bestMove = moveKey(move);
    }
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  const flag = best <= originalAlpha ? "upper" : best >= originalBeta ? "lower" : "exact";
  table.set(key, { depth, score: best, flag, bestMove });
  if (table.size > 150000) table.clear();
  return best;
}

export function searchPosition(fen, options = {}) {
  const game = new Chess(fen);
  const maxDepth = Math.max(1, Math.min(12, options.depth ?? 4));
  const timeMs = Math.max(50, options.timeMs ?? 1500);
  const deadline = Date.now() + timeMs;
  const table = new Map();
  const nodes = { count: 0 };
  const policyScores = options.policyScores instanceof Map ? options.policyScores : null;
  const legal = game.moves({ verbose: true });
  if (!legal.length) return { bestMove: null, score: game.isCheckmate() ? -MATE : 0, depth: 0, nodes: 0 };

  let bestMove = moveKey(legal[0]);
  let bestScore = -INF;
  let completedDepth = 0;
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      const ordered = orderMoves(game.moves({ verbose: true }), null, policyScores);
      let iterationMove = bestMove;
      let iterationScore = -INF;
      let alpha = -INF;
      for (const move of ordered) {
        game.move(move);
        let score;
        try {
          score = -negamax(game, depth - 1, -INF, -alpha, 1, deadline, table, nodes);
        } finally {
          game.undo();
        }
        if (score > iterationScore) {
          iterationScore = score;
          iterationMove = moveKey(move);
        }
        if (score > alpha) alpha = score;
      }
      bestMove = iterationMove;
      bestScore = iterationScore;
      completedDepth = depth;
    } catch (error) {
      if (error.message !== "SEARCH_TIMEOUT") throw error;
      break;
    }
  }
  return { bestMove, score: bestScore, depth: completedDepth, nodes: nodes.count };
}

export { evaluate };
