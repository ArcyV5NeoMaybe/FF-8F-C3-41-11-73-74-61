#!/usr/bin/env python3
import argparse
import json
import random
import time
import urllib.request
from pathlib import Path

import chess
import chess.pgn
import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

USERNAME = "witty_alien"
API = "https://api.chess.com/pub/player/witty_alien"
CHANNELS = 18
ACTION_SIZE = 5 * 64 * 64


def request_text(url):
    req = urllib.request.Request(url, headers={
        "User-Agent": "WittyAlienStyleResearch/1.0 (public Chess.com PubAPI client)"
    })
    with urllib.request.urlopen(req, timeout=60) as response:
        return response.read().decode("utf-8", errors="replace")


def download_archives(out_dir, months):
    out_dir.mkdir(parents=True, exist_ok=True)
    index = json.loads(request_text(API + "/games/archives"))
    archives = list(reversed(index.get("archives", [])[-months:]))
    paths = []
    for archive_url in archives:
        year, month = archive_url.rstrip("/").split("/")[-2:]
        target = out_dir / (year + "_" + month + ".pgn")
        if not target.exists():
            target.write_text(
                request_text(archive_url.rstrip("/") + "/pgn"),
                encoding="utf-8"
            )
            time.sleep(0.35)
        paths.append(target)
    return paths


def encode_board(board):
    x = np.zeros((CHANNELS, 8, 8), dtype=np.uint8)
    for square, piece in board.piece_map().items():
        row, col = 7 - chess.square_rank(square), chess.square_file(square)
        channel = (0 if piece.color == chess.WHITE else 6) + piece.piece_type - 1
        x[channel, row, col] = 1
    if board.has_kingside_castling_rights(chess.WHITE): x[12, :, :] = 1
    if board.has_queenside_castling_rights(chess.WHITE): x[13, :, :] = 1
    if board.has_kingside_castling_rights(chess.BLACK): x[14, :, :] = 1
    if board.has_queenside_castling_rights(chess.BLACK): x[15, :, :] = 1
    if board.turn == chess.WHITE: x[16, :, :] = 1
    if board.ep_square is not None:
        x[17, 7 - chess.square_rank(board.ep_square), chess.square_file(board.ep_square)] = 1
    return x


def encode_move(move):
    promo = {
        None: 0, chess.QUEEN: 1, chess.ROOK: 2,
        chess.BISHOP: 3, chess.KNIGHT: 4
    }[move.promotion]
    return promo * 4096 + move.from_square * 64 + move.to_square


def collect_positions(paths, max_games, seed):
    rng = random.Random(seed)
    tx, ty, vx, vy = [], [], [], []
    seen = used = positions = 0
    for path in paths:
        with path.open("r", encoding="utf-8", errors="replace") as handle:
            while True:
                game = chess.pgn.read_game(handle)
                if game is None: break
                seen += 1
                white = game.headers.get("White", "").casefold()
                black = game.headers.get("Black", "").casefold()
                if USERNAME not in (white, black): continue
                if max_games and used >= max_games: break
                if game.headers.get("Variant", "Standard").casefold() not in ("standard", "chess"):
                    continue
                witty_white = white == USERNAME
                board = game.board()
                gx, gy = [], []
                for move in game.mainline_moves():
                    if board.turn == (chess.WHITE if witty_white else chess.BLACK):
                        if move in board.legal_moves:
                            gx.append(encode_board(board))
                            gy.append(encode_move(move))
                    board.push(move)
                if not gx: continue
                used += 1
                positions += len(gx)
                if rng.random() < 0.10:
                    vx.extend(gx); vy.extend(gy)
                else:
                    tx.extend(gx); ty.extend(gy)
            if max_games and used >= max_games: break
    if not tx or not vx:
        raise RuntimeError("Not enough Witty Alien games for train/validation split.")
    print(f"Games parsed: {seen}; Witty games: {used}; positions: {positions}")
    return (np.stack(tx), np.asarray(ty, dtype=np.int64),
            np.stack(vx), np.asarray(vy, dtype=np.int64), used, positions)


class ResidualBlock(nn.Module):
    def __init__(self, width):
        super().__init__()
        self.layers = nn.Sequential(
            nn.Conv2d(width, width, 3, padding=1, bias=False),
            nn.BatchNorm2d(width), nn.ReLU(inplace=True),
            nn.Conv2d(width, width, 3, padding=1, bias=False),
            nn.BatchNorm2d(width)
        )
        self.relu = nn.ReLU(inplace=True)

    def forward(self, x):
        return self.relu(x + self.layers(x))


class WittyPolicy(nn.Module):
    def __init__(self, width=96, blocks=6):
        super().__init__()
        self.stem = nn.Sequential(
            nn.Conv2d(CHANNELS, width, 3, padding=1, bias=False),
            nn.BatchNorm2d(width), nn.ReLU(inplace=True)
        )
        self.trunk = nn.Sequential(*[ResidualBlock(width) for _ in range(blocks)])
        self.policy = nn.Sequential(
            nn.Conv2d(width, 32, 1), nn.ReLU(inplace=True),
            nn.Flatten(), nn.Linear(32 * 8 * 8, ACTION_SIZE)
        )

    def forward(self, x):
        return self.policy(self.trunk(self.stem(x)))


def train(args):
    random.seed(args.seed); np.random.seed(args.seed); torch.manual_seed(args.seed)
    torch.set_num_threads(args.threads)
    root = Path(args.output); pgn_dir = root / "pgn"
    root.mkdir(parents=True, exist_ok=True)
    paths = download_archives(pgn_dir, args.months)
    if not paths: raise RuntimeError("No PGN archives downloaded.")
    train_x, train_y, val_x, val_y, games, positions = collect_positions(
        paths, args.max_games, args.seed
    )
    train_ds = TensorDataset(torch.from_numpy(train_x), torch.from_numpy(train_y))
    val_ds = TensorDataset(torch.from_numpy(val_x), torch.from_numpy(val_y))
    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size)
    device = torch.device("cuda" if torch.cuda.is_available() and not args.cpu else "cpu")
    model = WittyPolicy().to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
    loss_fn = nn.CrossEntropyLoss(label_smoothing=0.02)
    best = 0.0
    for epoch in range(1, args.epochs + 1):
        model.train(); loss_sum = 0.0
        for xb, yb in train_loader:
            xb = xb.to(device=device, dtype=torch.float32); yb = yb.to(device)
            optimizer.zero_grad(set_to_none=True)
            loss = loss_fn(model(xb), yb)
            loss.backward(); optimizer.step()
            loss_sum += loss.item() * len(yb)
        model.eval(); top1 = top5 = count = 0
        with torch.no_grad():
            for xb, yb in val_loader:
                xb = xb.to(device=device, dtype=torch.float32); yb = yb.to(device)
                logits = model(xb)
                top1 += (logits.argmax(1) == yb).sum().item()
                top5 += (logits.topk(5, dim=1).indices == yb[:, None]).any(1).sum().item()
                count += len(yb)
        acc1, acc5 = top1 / count, top5 / count
        print(f"Epoch {epoch}/{args.epochs} loss={loss_sum / len(train_ds):.4f} top1={acc1:.4f} top5={acc5:.4f}", flush=True)
        if acc1 >= best:
            best = acc1
            torch.save(model.state_dict(), root / "witty-alien-policy.pt")
    model.load_state_dict(torch.load(root / "witty-alien-policy.pt", map_location=device, weights_only=True))
    model.eval()
    sample = torch.zeros(1, CHANNELS, 8, 8, dtype=torch.float32, device=device)
    torch.onnx.export(
        model, sample, root / "witty-alien-policy.onnx",
        input_names=["board"], output_names=["move_logits"],
        dynamic_axes={"board": {0: "batch"}, "move_logits": {0: "batch"}},
        opset_version=17, dynamo=False
    )
    metadata = {
        "model": "Witty Alien Policy R1", "source_player": USERNAME,
        "games_used": games, "positions": positions,
        "input_shape": [CHANNELS, 8, 8], "output_actions": ACTION_SIZE,
        "validation_top1": best,
        "note": "Move imitation accuracy is not Elo. PGN does not contain premove timing."
    }
    (root / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print("ONNX export complete:", root / "witty-alien-policy.onnx")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--months", type=int, default=36)
    p.add_argument("--max-games", type=int, default=25000)
    p.add_argument("--epochs", type=int, default=8)
    p.add_argument("--batch-size", type=int, default=128)
    p.add_argument("--lr", type=float, default=0.0003)
    p.add_argument("--threads", type=int, default=4)
    p.add_argument("--seed", type=int, default=42)
    p.add_argument("--cpu", action="store_true")
    p.add_argument("--output", default="artifacts/witty-alien")
    train(p.parse_args())


if __name__ == "__main__":
    main()
