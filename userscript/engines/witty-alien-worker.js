importScripts("https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js");

let session = null;
const PIECES = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };

function encodeBoard(fen) {
    const parts = fen.split(" ");
    const planes = new Float32Array(18 * 8 * 8);
    const rows = parts[0].split("/");
    for (let row = 0; row < 8; row++) {
        let col = 0;
        for (const ch of rows[row]) {
            if (/^[1-8]$/.test(ch)) {
                col += Number(ch);
            } else {
                const lower = ch.toLowerCase();
                const type = PIECES[lower];
                const colorOffset = ch === lower ? 6 : 0;
                if (type !== undefined && col < 8) {
                    planes[(colorOffset + type) * 64 + row * 8 + col] = 1;
                }
                col++;
            }
        }
    }
    const rights = parts[2] || "-";
    if (rights.includes("K")) planes.fill(1, 12 * 64, 13 * 64);
    if (rights.includes("Q")) planes.fill(1, 13 * 64, 14 * 64);
    if (rights.includes("k")) planes.fill(1, 14 * 64, 15 * 64);
    if (rights.includes("q")) planes.fill(1, 15 * 64, 16 * 64);
    if ((parts[1] || "w") === "w") planes.fill(1, 16 * 64, 17 * 64);
    const ep = parts[3] || "-";
    if (ep !== "-") {
        const file = ep.charCodeAt(0) - 97;
        const rank = Number(ep[1]) - 1;
        if (file >= 0 && file < 8 && rank >= 0 && rank < 8) {
            planes[17 * 64 + (7 - rank) * 8 + file] = 1;
        }
    }
    return planes;
}

function squareIndex(square) {
    const file = square.charCodeAt(0) - 97;
    const rank = Number(square[1]) - 1;
    return rank * 8 + file;
}

function moveIndex(move) {
    const from = squareIndex(move.slice(0, 2));
    const to = squareIndex(move.slice(2, 4));
    const promo = { "": 0, q: 1, r: 2, b: 3, n: 4 }[move[4] || ""];
    return promo * 4096 + from * 64 + to;
}

self.onmessage = async event => {
    const data = event.data || {};
    try {
        if (data.type === "init") {
            ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
            session = await ort.InferenceSession.create(data.model, {
                executionProviders: ["wasm"],
                graphOptimizationLevel: "all"
            });
            self.postMessage({ type: "ready" });
            return;
        }
        if (data.type === "predict" && session) {
            const input = new ort.Tensor("float32", encodeBoard(data.fen), [1, 18, 8, 8]);
            const output = await session.run({ board: input });
            const logits = output.move_logits.data;
            let bestMove = null;
            let bestScore = -Infinity;
            for (const move of data.legalMoves || []) {
                if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) continue;
                const score = logits[moveIndex(move)];
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = move;
                }
            }
            if (!bestMove) throw new Error("No legal candidate was scored.");
            self.postMessage({ type: "move", id: data.id, fen: data.fen, move: bestMove });
        }
    } catch (error) {
        self.postMessage({ type: "error", message: error.message || String(error) });
    }
};
