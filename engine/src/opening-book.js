const ALIEN_GAMBIT_POSITION = "rnbqkbnr/ppp1ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/RNBQKBNR w KQkq -";

export function getAlienGambitBookMove(fen, legalMoves = []) {
  const position = fen.split(" ").slice(0, 4).join(" ");
  if (position !== ALIEN_GAMBIT_POSITION) return null;
  return legalMoves.includes("g5f7") ? "g5f7" : null;
}
