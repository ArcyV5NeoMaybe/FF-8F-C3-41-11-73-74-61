const fs = require("node:fs");
const path = require("node:path");

async function main() {
    const engine = process.argv[2];
    if (engine !== "drawfish" && engine !== "patricia") {
        throw new Error("Usage: node scripts/uci-smoke-test.js drawfish|patricia");
    }

    const root = path.resolve(__dirname, "..");
    const factoryPath = path.join(root, "dist", engine + ".js");
    const wasmPath = path.join(root, "dist", engine + ".wasm");
    const outputs = [];

    global.self = global;
    global.self.__uciQueue = [
        "uci",
        "setoption name Hash value 16",
        engine === "patricia" ? "setoption name Skill_Level value 21" : "setoption name Skill Level value 20",
        "ucinewgame",
        "isready",
        "position startpos",
        "go depth 2"
    ];
    global.self.__uciWaiters = [];
    global.self.addEventListener = function () {};
    global.postMessage = function (value) { outputs.push(String(value)); };
    global.self.postMessage = global.postMessage;

    const factory = require(factoryPath);
    if (typeof factory !== "function") throw new Error(engine + ": Emscripten factory was not exported");

    const module = await factory({
        wasmBinary: fs.readFileSync(wasmPath),
        noInitialRun: true,
        print: value => outputs.push(String(value)),
        printErr: value => outputs.push("stderr: " + String(value))
    });

    module.callMain([]);

    const deadline = Date.now() + 15000;
    while (Date.now() < deadline && !outputs.some(line => /^bestmove\s/.test(line))) {
        await new Promise(resolve => setTimeout(resolve, 25));
    }

    const joined = outputs.join("\n");
    for (const expected of ["uciok", "readyok"]) {
        if (!outputs.some(line => line.trim() === expected)) {
            throw new Error(engine + ": missing " + expected + "\n" + joined);
        }
    }
    const bestMove = outputs.find(line => /^bestmove\s/.test(line));
    if (!bestMove) throw new Error(engine + ": no bestmove after go depth 2\n" + joined);

    console.log(engine + " UCI OK — " + bestMove.trim());
    process.exit(0);
}

main().catch(error => {
    console.error(error && error.stack ? error.stack : String(error));
    process.exit(1);
});
