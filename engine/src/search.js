import { getAlienGambitBookMove } from "./opening-book.js";
import { Chess } from "chess.js";

const VALUE = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };
const MATE = 100000;
const INF = 110000;
const MAX_PLY = 96;
const MAX_TT = 150000;

function keyOf(game) {
  return game.fen().split(" ").slice(0, 5).join(" ");
}

function evaluate(game) {
  const board = game.board();
  let score = 0;
  let bishops = { w: 0, b: 0 };
  let rooks = { w: [], b: [] };
  let pawns = { w: Array(8).fill(0), b: Array(8).fill(0) };

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (!piece) continue;
      const sign = piece.color === "w" ? 1 : -1;
      const advance = piece.color === "w" ? 6 - r : r - 1;
      const centerDistance = Math.abs(3.5 - f) + Math.abs(3.5 - r);
      const center = 7 - centerDistance;
      let positional = 0;

      if (piece.type === "p") {
        positional = advance * 7 + center * 1.5;
        pawns[piece.color][f]++;
      }
      if (piece.type === "n") positional = center * 9;
      if (piece.type === "b") {
        positional = center * 5;
        bishops[piece.color]++;
      }
      if (piece.type === "r") {
        rooks[piece.color].push({ file: f, rank: r });
        positional = advance * 1.5;
      }
      if (piece.type === "q") positional = center * 2;
      if (piece.type === "k") {
        const endgame = board.flat().filter(p => p && p.type !== "p" && p.type !== "k").length <= 6;
        positional = endgame ? center * 5 : -center * 2;
      }
      score += sign * (VALUE[piece.type] + positional);
    }
  }

  for (const color of ["w", "b"]) {
    const sign = color === "w" ? 1 : -1;
    if (bishops[color] >= 2) score += sign * 28;

    for (const rook of rooks[color]) {
      const ownPawns = pawns[color][rook.file];
      const enemyPawns = pawns[color === "w" ? "b" : "w"][rook.file];
      if (ownPawns === 0) score += sign * (enemyPawns === 0 ? 22 : 12);
    }

    for (let file = 0; file < 8; file++) {
      if (pawns[color][file] > 1) score -= sign * 12 * (pawns[color][file] - 1);
    }
  }

  return game.turn() === "w" ? score : -score;
}

function moveKey(move) {
  return move.from + move.to + (move.promotion || "");
}

function mateToTable(score, ply) {
  if (score > MATE - MAX_PLY) return score + ply;
  if (score < -MATE + MAX_PLY) return score - ply;
  return score;
}

function mateFromTable(score, ply) {
  if (score > MATE - MAX_PLY) return score - ply;
  if (score < -MATE + MAX_PLY) return score + ply;
  return score;
}

function orderMoves(moves, ttMove, ply, context, policyScores) {
  return moves.sort((a, b) => {
    const score = move => {
      const uci = moveKey(move);
      if (uci === ttMove) return 2e9;
      let value = policyScores?.get(uci) ?? 0;
      if (move.captured) value += 100000 + VALUE[move.captured] * 10 - VALUE[move.piece];
      if (move.promotion) value += 90000 + VALUE[move.promotion];
      if (move.san?.includes("#")) value += 1e8;
      if (!move.captured && !move.promotion) {
        if (context.killers[ply]?.[0] === uci) value += 80000;
        else if (context.killers[ply]?.[1] === uci) value += 70000;
        value += context.history.get(uci) ?? 0;
      }
      return value;
    };
    return score(b) - score(a);
  });
}

function rememberQuiet(move, ply, depth, context) {
  const uci = moveKey(move);
  const killers = context.killers[ply] || (context.killers[ply] = []);
  if (killers[0] !== uci) {
    killers[1] = killers[0];
    killers[0] = uci;
  }
  context.history.set(uci, Math.min(100000, (context.history.get(uci) ?? 0) + depth * depth));
}

function orderQuiescenceMoves(moves) {
  return moves.sort((a, b) => {
    const score = move => {
      let value = 0;
      if (move.captured) value += 100000 + VALUE[move.captured] * 10 - VALUE[move.piece];
      if (move.promotion) value += 90000 + VALUE[move.promotion];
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
  if (ply >= MAX_PLY) return evaluate(game);

  const inCheck = game.isCheck();
  const stand = inCheck ? -INF : evaluate(game);
  if (!inCheck && stand >= beta) return beta;
  if (!inCheck && stand > alpha) alpha = stand;

  const moves = game.moves({ verbose: true }).filter(m => inCheck || m.captured || m.promotion);
  for (const move of orderQuiescenceMoves(moves)) {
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

function negamax(game, depth, alpha, beta, ply, deadline, table, nodes, context) {
  if (Date.now() >= deadline) throw new Error("SEARCH_TIMEOUT");
  nodes.count++;
  if (game.isCheckmate()) return -MATE + ply;
  if (game.isDraw()) return 0;
  if (ply >= MAX_PLY) return evaluate(game);
  if (depth <= 0) return quiescence(game, alpha, beta, ply, deadline, nodes);

  const key = keyOf(game);
  const cached = table.get(key);
  const originalAlpha = alpha;
  const originalBeta = beta;
  if (cached && cached.depth >= depth) {
    const cachedScore = mateFromTable(cached.score, ply);
    if (cached.flag === "exact") return cachedScore;
    if (cached.flag === "lower") alpha = Math.max(alpha, cachedScore);
    if (cached.flag === "upper") beta = Math.min(beta, cachedScore);
    if (alpha >= beta) return cachedScore;
  }

  const moves = orderMoves(game.moves({ verbose: true }), cached?.bestMove, ply, context, null);
  let best = -INF;
  let bestMove = null;
  let searched = 0;

  for (const move of moves) {
    game.move(move);
    let score;
    try {
      if (searched === 0) {
        score = -negamax(game, depth - 1, -beta, -alpha, ply + 1, deadline, table, nodes, context);
      } else {
        score = -negamax(game, depth - 1, -alpha - 1, -alpha, ply + 1, deadline, table, nodes, context);
        if (score > alpha && score < beta) {
          score = -negamax(game, depth - 1, -beta, -alpha, ply + 1, deadline, table, nodes, context);
        }
      }
    } finally {
      game.undo();
    }
    searched++;

    if (score > best) {
      best = score;
      bestMove = moveKey(move);
    }
    if (score > alpha) alpha = score;
    if (alpha >= beta) {
      if (!move.captured && !move.promotion) rememberQuiet(move, ply, depth, context);
      break;
    }
  }

  const flag = best <= originalAlpha ? "upper" : best >= originalBeta ? "lower" : "exact";
  table.set(key, { depth, score: mateToTable(best, ply), flag, bestMove });
  if (table.size > MAX_TT) table.clear();
  return best;
}

export function effectiveDepthForSkill(requestedDepth, skillLevel = 20) {
  const depth = Math.max(1, Math.min(16, Math.floor(Number(requestedDepth) || 4)));
  const skill = Math.max(0, Math.min(20, Math.floor(Number(skillLevel) || 0)));
  return 1 + Math.round((skill / 20) * (depth - 1));
}

export function searchPosition(fen, options = {}) {
  const game = new Chess(fen);
  const maxDepth = effectiveDepthForSkill(options.depth ?? 4, options.skillLevel ?? 20);
  const timeMs = Math.max(50, options.timeMs ?? 1500);
  const deadline = Date.now() + timeMs;
  const table = new Map();
  const nodes = { count: 0 };
  const context = { killers: [], history: new Map() };
  const policyScores = options.policyScores instanceof Map ? options.policyScores : null;
  const legal = game.moves({ verbose: true });
  if (options.useOpeningBook !== false) {
    const bookMove = getAlienGambitBookMove(fen, legal.map(moveKey));
    if (bookMove) return { bestMove: bookMove, score: evaluate(game), depth: 0, nodes: 0, openingBook: "alien-gambit" };
  }
  if (!legal.length) {
    return { bestMove: null, score: game.isCheckmate() ? -MATE : 0, depth: 0, nodes: 0 };
  }

  let bestMove = moveKey(legal[0]);
  let bestScore = -INF;
  let completedDepth = 0;

  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      const window = depth >= 3 && completedDepth > 0 ? 40 : INF;
      let alpha = window === INF ? -INF : Math.max(-INF, bestScore - window);
      let beta = window === INF ? INF : Math.min(INF, bestScore + window);
      let iterationMove = bestMove;
      let iterationScore = -INF;

      const searchRoot = (low, high) => {
        let localMove = bestMove;
        let localScore = -INF;
        let first = true;
        const ordered = orderMoves(game.moves({ verbose: true }), bestMove, 0, context, policyScores);
        for (const move of ordered) {
          game.move(move);
          let score;
          try {
            if (first) {
              score = -negamax(game, depth - 1, -high, -low, 1, deadline, table, nodes, context);
            } else {
              score = -negamax(game, depth - 1, -low - 1, -low, 1, deadline, table, nodes, context);
              if (score > low && score < high) {
                score = -negamax(game, depth - 1, -high, -low, 1, deadline, table, nodes, context);
              }
            }
          } finally {
            game.undo();
          }
          first = false;
          if (score > localScore) {
            localScore = score;
            localMove = moveKey(move);
          }
          if (score > low) low = score;
          if (low >= high) break;
        }
        return { move: localMove, score: localScore };
      };

      let result = searchRoot(alpha, beta);
      if (result.score <= alpha || result.score >= beta) {
        result = searchRoot(-INF, INF);
      }
      iterationMove = result.move;
      iterationScore = result.score;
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
