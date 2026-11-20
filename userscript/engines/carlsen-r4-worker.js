/* SPDX-License-Identifier: AGPL-3.0-only; R4 model inference adapted from eugenecustodio/carlsen-style-maia. */
let priorSession = null;
let rerankerSession = null;
let hiddenOutputName = null;
let active = null;
let loading = false;

function squareIndex(square) {
    const file = square.charCodeAt(0) - 97;
    const rank = Number(square[1]) - 1;
    return rank * 8 + file;
}

function moveIndex(uci, blackToMove) {
    let from = squareIndex(uci.slice(0, 2));
    let to = squareIndex(uci.slice(2, 4));
    if (blackToMove) {
        from ^= 56;
        to ^= 56;
    }
    if (uci.length < 5) return from * 64 + to;
    const promotion = "qrbn".indexOf(uci[4].toLowerCase());
    const fromFile = from & 7;
    const toFile = to & 7;
    return 4096 + fromFile * 32 + toFile * 4 + promotion;
}

function encodePosition(fen) {
    const parts = fen.split(" ");
    const rows = parts[0].split("/");
    const black = parts[1] === "b";
    const planes = new Float32Array(64 * 12);
    for (let row = 0; row < 8; row++) {
        let file = 0;
        for (const ch of rows[row]) {
            if (ch >= "1" && ch <= "8") { file += Number(ch); continue; }
            let square = (7 - row) * 8 + file;
            let isBlack = ch === ch.toLowerCase();
            const type = "pnbrqk".indexOf(ch.toLowerCase());
            if (black) { square ^= 56; isBlack = !isBlack; }
            planes[square * 12 + type + (isBlack ? 6 : 0)] = 1;
            file++;
        }
    }
    return planes;
}

function encodeFen(fen, historyFens = []) {
    const sequence = [fen, ...historyFens.filter(item => item && item !== fen)].slice(0, 8);
    const encoded = sequence.map(encodePosition);
    while (encoded.length < 8) encoded.push(encoded[encoded.length - 1] || encodePosition(fen));
    const tokens = new Float32Array(64 * 96);
    for (let square = 0; square < 64; square++) {
        for (let history = 0; history < 8; history++) {
            const source = square * 12;
            const target = square * 96 + history * 12;
            tokens.set(encoded[history].subarray(source, source + 12), target);
        }
    }
    return tokens;
}

function softmax(values) {
    let max = -Infinity;
    for (const value of values) if (value > max) max = value;
    const out = new Float64Array(values.length);
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
        out[i] = Math.exp(values[i] - max);
        sum += out[i];
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum;
    return out;
}

function sampleMove(ranked, temperature, topP) {
    const adjusted = ranked.map(item => ({
        move: item.move,
        weight: Math.exp(Math.log(Math.max(item.probability, 1e-12)) / temperature)
    }));
    const total = adjusted.reduce((sum, item) => sum + item.weight, 0);
    adjusted.forEach(item => item.weight /= total);
    let cumulative = 0;
    const nucleus = [];
    for (const item of adjusted) {
        if (cumulative >= topP) break;
        nucleus.push(item);
        cumulative += item.weight;
    }
    const mass = nucleus.reduce((sum, item) => sum + item.weight, 0);
    let target = Math.random() * mass;
    for (const item of nucleus) {
        target -= item.weight;
        if (target <= 0) return item.move;
    }
    return nucleus[nucleus.length - 1].move;
}

function lichessExpectation(cp) {
    const bounded = Math.max(-1000, Math.min(1000, cp));
    return 1 / (1 + Math.exp(-0.00368208 * bounded));
}

async function initialize(data) {
    if (loading) return;
    loading = true;
    try {
        importScripts("https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js");
        ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = false;
        const options = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
        priorSession = await ort.InferenceSession.create(new Uint8Array(data.prior), options);
        rerankerSession = await ort.InferenceSession.create(new Uint8Array(data.reranker), options);
        const requiredPriorInputs = ["tokens", "elo_self", "elo_oppo"];
        const requiredPriorOutputs = ["logits_move", "logits_value"];
        const requiredRerankerInputs = ["logits", "legal", "hidden", "cand", "valid", "sf_e", "sf_cp", "sf_rank", "searched", "tc"];
        const missing = [
            ...requiredPriorInputs.filter(name => !priorSession.inputNames.includes(name)),
            ...requiredPriorOutputs.filter(name => !priorSession.outputNames.includes(name)),
            ...requiredRerankerInputs.filter(name => !rerankerSession.inputNames.includes(name))
        ];
        hiddenOutputName = priorSession.outputNames.find(name => !requiredPriorOutputs.includes(name));
        if (missing.length || !hiddenOutputName)
            throw new Error("Incompatible Carlsen R4 ONNX signatures: " + (missing.join(", ") || "hidden output missing"));
        postMessage({
            type: "ready",
            priorInputs: priorSession.inputNames,
            priorOutputs: priorSession.outputNames,
            rerankerInputs: rerankerSession.inputNames,
            rerankerOutputs: rerankerSession.outputNames
        });
    } catch (error) {
        postMessage({ type: "error", message: error && error.message ? error.message : String(error) });
    } finally {
        loading = false;
    }
}

async function predictPrior(data) {
    try {
        const legalMoves = data.legalMoves;
        const black = data.fen.split(" ")[1] === "b";
        const indices = legalMoves.map(move => moveIndex(move, black));
        const legal = new Float32Array(4352);
        for (const index of indices) legal[index] = 1;
        const feeds = {
            tokens: new ort.Tensor("float32", encodeFen(data.fen, data.historyFens || []), [1, 64, 96]),
            elo_self: new ort.Tensor("float32", Float32Array.of(-5), [1]),
            elo_oppo: new ort.Tensor("float32", Float32Array.of(Number(data.oppoElo) || 2700), [1])
        };
        const outputs = await priorSession.run(feeds);
        const logitsTensor = outputs.logits_move;
        const valueTensor = outputs.logits_value;
        const hiddenTensor = outputs[hiddenOutputName];
        const logits = Float32Array.from(logitsTensor.data);
        const order = indices.map((index, position) => ({ index, position, score: logits[index] }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 12);
        const candidates = order.map(item => legalMoves[item.position]);
        const candidateIndices = order.map(item => item.index);
        active = {
            id: data.id,
            fen: data.fen,
            legalMoves,
            indices,
            legal,
            logits,
            value: Float32Array.from(valueTensor.data),
            hidden: Float32Array.from(hiddenTensor.data),
            hiddenDims: hiddenTensor.dims.slice(),
            candidates,
            candidateIndices
        };
        postMessage({ type: "candidates", id: data.id, candidates, candidateIndices });
    } catch (error) {
        postMessage({ type: "error", id: data.id, message: error && error.message ? error.message : String(error) });
    }
}

async function rerank(data) {
    if (!active || active.id !== data.id) return;
    try {
        const K = 12;
        const cand = new BigInt64Array(K);
        cand.fill(-1n);
        const valid = new Float32Array(K);
        const sfE = new Float32Array(K);
        const sfCp = new Float32Array(K);
        const sfRank = new BigInt64Array(K);
        sfRank.fill(-1n);
        const searched = new Float32Array(K);
        for (let i = 0; i < active.candidateIndices.length; i++) {
            cand[i] = BigInt(active.candidateIndices[i]);
            valid[i] = 1;
            sfE[i] = Number(data.sfE[i]) || 0;
            sfCp[i] = Number(data.sfCp[i]) || 0;
            sfRank[i] = BigInt(Number.isFinite(Number(data.sfRank[i])) ? Number(data.sfRank[i]) : -1);
            searched[i] = Number(data.searched[i]) || 0;
        }
        const feeds = {
            logits: new ort.Tensor("float32", active.logits, [1, 4352]),
            legal: new ort.Tensor("float32", active.legal, [1, 4352]),
            hidden: new ort.Tensor("float32", active.hidden, active.hiddenDims),
            cand: new ort.Tensor("int64", cand, [1, K]),
            valid: new ort.Tensor("float32", valid, [1, K]),
            sf_e: new ort.Tensor("float32", sfE, [1, K]),
            sf_cp: new ort.Tensor("float32", sfCp, [1, K]),
            sf_rank: new ort.Tensor("int64", sfRank, [1, K]),
            searched: new ort.Tensor("float32", searched, [1, K]),
            tc: new ort.Tensor("int64", BigInt64Array.of(5n), [1])
        };
        const output = await rerankerSession.run(feeds);
        const delta = output[rerankerSession.outputNames[0]].data;
        const finalLogits = Float64Array.from(active.logits);
        for (let i = 0; i < active.candidateIndices.length; i++)
            finalLogits[active.candidateIndices[i]] += Number(delta[i]) || 0;
        const legalScores = active.indices.map(index => finalLogits[index]);
        const probabilities = softmax(legalScores);
        const ranked = active.legalMoves.map((move, i) => ({ move, probability: probabilities[i] }))
            .sort((a, b) => b.probability - a.probability);
        const bestmove = sampleMove(ranked, 1.15, 0.85);
        const value = softmax(active.value);
        const win = value[2], draw = value[1], loss = value[0];
        const expected = win + draw * 0.5;
        const bounded = Math.max(0.0001, Math.min(0.9999, expected));
        const cp = Math.max(-1500, Math.min(1500, Math.round(Math.log(bounded / (1 - bounded)) / 0.00368208)));
        postMessage({
            type: "bestmove",
            id: data.id,
            move: bestmove,
            cp,
            wdl: [Math.round(win * 1000), Math.round(draw * 1000), Math.round(loss * 1000)],
            model: "Carlsen R4"
        });
        active = null;
    } catch (error) {
        postMessage({ type: "error", id: data.id, message: error && error.message ? error.message : String(error) });
    }
}

onmessage = event => {
    const data = event.data || {};
    if (data.type === "init") initialize(data);
    else if (data.type === "prior" && priorSession) predictPrior(data);
    else if (data.type === "rerank" && rerankerSession) rerank(data);
};
