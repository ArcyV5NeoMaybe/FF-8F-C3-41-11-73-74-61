const MODEL_URL = "https://github.com/ArcyV5NeoMaybe/-/releases/download/witty-alien-r1/witty-alien-policy.onnx";
const PIECES = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };

function encodeBoard(fen) {
  const parts = fen.split(" ");
  const planes = new Float32Array(18 * 64);
  const rows = parts[0].split("/");
  for (let row = 0; row < 8; row++) {
    let col = 0;
    for (const ch of rows[row]) {
      if (/^[1-8]$/.test(ch)) col += Number(ch);
      else {
        const type = PIECES[ch.toLowerCase()];
        const offset = ch === ch.toLowerCase() ? 6 : 0;
        if (type !== undefined && col < 8) planes[(offset + type) * 64 + row * 8 + col] = 1;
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
    if (file >= 0 && file < 8 && rank >= 0 && rank < 8) planes[17 * 64 + (7 - rank) * 8 + file] = 1;
  }
  return planes;
}

function moveIndex(uci) {
  const from = (Number(uci[1]) - 1) * 8 + uci.charCodeAt(0) - 97;
  const to = (Number(uci[3]) - 1) * 8 + uci.charCodeAt(2) - 97;
  const promo = { "": 0, q: 1, r: 2, b: 3, n: 4 }[uci[4] || ""];
  return promo * 4096 + from * 64 + to;
}

export async function loadPolicy() {
  const ort = await import("https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.mjs");
  ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error(`Witty Alien R1 download failed: ${response.status}`);
  const model = await response.arrayBuffer();
  return ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
}

export async function scorePolicy(session, fen, legalMoves) {
  const ort = await import("https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.mjs");
  const tensor = new ort.Tensor("float32", encodeBoard(fen), [1, 18, 8, 8]);
  const result = await session.run({ board: tensor });
  const logits = result.move_logits.data;
  const scores = new Map();
  for (const move of legalMoves) scores.set(move, logits[moveIndex(move)]);
  return scores;
}
