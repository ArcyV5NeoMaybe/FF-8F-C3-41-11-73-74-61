const ALIEN_GAMBIT_POSITIONS = new Set([
  "rnbqkb1r/pp2ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/RNBQKB1R w KQkq -",
  "rnbqkb1r/pp2ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/R1BQKBNR w KQkq -"
]);

export function getAlienGambitBookMove(fen, legalMoves = []) {
  const position = fen.split(" ").slice(0, 4).join(" ");
  if (!ALIEN_GAMBIT_POSITIONS.has(position)) return null;
  return legalMoves.includes("g5f7") ? "g5f7" : null;
}
