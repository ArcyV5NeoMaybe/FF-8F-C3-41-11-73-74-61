# Witty Alien Policy R1 training

This folder builds a move-imitation model from Witty Alien's public Chess.com games. It is a training pipeline, not a pre-trained model. The ONNX file is created only after the script downloads PGNs, parses enough games, trains, validates, and exports.

## Data source

The script uses Chess.com's documented read-only Published Data API:

- Archive index: https://api.chess.com/pub/player/witty_alien/games/archives
- Monthly PGN: https://api.chess.com/pub/player/witty_alien/games/YYYY/MM/pgn

Requests are sequential and rate-limited. Only publicly available games are used.

## Run locally

Python 3.10+ is recommended.

    python -m venv .venv
    source .venv/bin/activate
    pip install -r training/witty_alien/requirements.txt
    python training/witty_alien/train_witty_alien.py --months 36 --max-games 25000 --epochs 8

On Windows, activate with .venv\\Scripts\\activate.

Outputs:

- artifacts/witty-alien/witty-alien-policy.pt
- artifacts/witty-alien/witty-alien-policy.onnx
- artifacts/witty-alien/metadata.json
- Downloaded monthly PGNs under artifacts/witty-alien/pgn/

The network receives 18 board planes and predicts a 20,480-class from/to/promotion policy. It trains only on Witty Alien's moves, whether he played White or Black. Validation games are held out by game, not by individual position.

## Important limitations

- This is supervised move imitation. Top-1/top-5 validation accuracy measures how often the model predicts his recorded move; it is not Elo, playing strength, or proof that a move is objectively best.
- Positions include actual opponent deviations, so the policy can learn how he responded in those positions. It cannot guarantee strong play in unseen positions.
- PGN records moves, not premove clicks or clock timing. Premove behavior is not learned here.
- The ONNX artifact is not wired into the browser userscript yet. Runtime integration still needs a legal-move mask, ONNX Runtime Web inference, and Stockfish fallback.
- Do not present this as an official Witty Alien engine or imply endorsement.
